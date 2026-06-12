import { BrowserWindow } from "electron";
import { randomUUID } from "node:crypto";
import { loadSdk, getApiKey } from "./client";
import { listCourses, readCourse, updateCourse, coursePath } from "../fs/courses";
import type { ModelSelection } from "../fs/schemas";
import { IPC, type RunEvent } from "../ipc/channels";
import { mapInteractionUpdate, mapSdkMessage, isAgentBusyError } from "./streamMapping";

interface PerCourseAgent {
  agent: any;
  agentId: string;
}

const courseAgents = new Map<string, PerCourseAgent>();
// runId -> { courseSlug, agentId, startedAt, cancel }
const activeRuns = new Map<
  string,
  { courseSlug: string; agentId: string; startedAt: number; cancel: () => void }
>();

/**
 * Per-course send queue. The SDK throws `agent_busy` if `agent.send()` is
 * called while a previous run on the same agent has not fully drained on the
 * server. We serialize sends through this queue so the same long-lived agent
 * can be reused safely without ever recreating it.
 */
const sendQueues = new Map<string, Promise<unknown>>();

function enqueueForCourse<T>(slug: string, task: () => Promise<T>): Promise<T> {
  const prev = sendQueues.get(slug) ?? Promise.resolve();
  const next = prev.then(task, task);
  // Store as untyped so the chain doesn't accumulate result types.
  sendQueues.set(
    slug,
    next.catch(() => undefined)
  );
  return next;
}

export async function disposeAllAgents(): Promise<void> {
  for (const [slug, entry] of courseAgents.entries()) {
    try {
      if (entry.agent?.close) await entry.agent.close();
    } catch {
      // ignore
    }
    courseAgents.delete(slug);
  }
}

export function cancelRun(runId: string): void {
  const a = activeRuns.get(runId);
  if (a) a.cancel();
}

export interface ActiveAgentInfo {
  courseSlug: string;
  courseTitle: string;
  agentId?: string;
  history: string[];
  cachedInMemory: boolean;
  activeRuns: { runId: string; startedAt: number }[];
}

export async function listActiveAgents(): Promise<ActiveAgentInfo[]> {
  const courses = await listCourses();
  const runsByAgent = new Map<string, { runId: string; startedAt: number }[]>();
  for (const [runId, info] of activeRuns.entries()) {
    const arr = runsByAgent.get(info.agentId) ?? [];
    arr.push({ runId, startedAt: info.startedAt });
    runsByAgent.set(info.agentId, arr);
  }
  return courses.map((c) => {
    const agentId = c.manifest.agentIds.current;
    return {
      courseSlug: c.manifest.slug,
      courseTitle: c.manifest.title,
      agentId,
      history: c.manifest.agentIds.history ?? [],
      cachedInMemory: courseAgents.has(c.manifest.slug),
      activeRuns: agentId ? (runsByAgent.get(agentId) ?? []) : [],
    };
  });
}

/**
 * Force-cancel a course's current agent: cancels any tracked in-flight runs,
 * calls agent.cancel()/close() if the SDK exposes them, and drops the cached
 * Agent so the next runSkill() will re-resume from the persisted agentId.
 * This is the escape hatch when an `agent_busy` error leaves an orphan run.
 */
export async function forceCancelAgent(courseSlug: string): Promise<{
  cancelledRuns: number;
  closedAgent: boolean;
}> {
  let cancelledRuns = 0;
  for (const [runId, info] of activeRuns.entries()) {
    if (info.courseSlug === courseSlug) {
      try {
        info.cancel();
        cancelledRuns += 1;
      } catch {
        // ignore
      }
      activeRuns.delete(runId);
    }
  }
  const entry = courseAgents.get(courseSlug);
  let closedAgent = false;
  if (entry) {
    try {
      entry.agent?.cancel?.();
    } catch {
      // ignore
    }
    try {
      await entry.agent?.close?.();
      closedAgent = true;
    } catch {
      // ignore
    }
    courseAgents.delete(courseSlug);
  }
  return { cancelledRuns, closedAgent };
}

/**
 * Reset the persisted agent for a course: removes manifest.agentIds.current
 * (keeping it in history) and disposes the in-memory Agent. The next run will
 * create a brand-new agent. Use when an agent id is permanently stuck on the
 * server side and force-cancel didn't recover it.
 */
/**
 * Pre-warm a course's persisted agent by calling Agent.resume and caching it
 * in memory. Used by the Agents tab "Resume" button so the user can verify
 * the agent id is still reachable without sending a prompt. Returns the
 * resolved agentId on success.
 */
export async function resumeCourseAgent(
  courseSlug: string
): Promise<{ ok: true; agentId: string } | { ok: false; reason: string }> {
  const manifest = await readCourse(courseSlug);
  if (!manifest) return { ok: false, reason: "Course not found." };
  const persisted = manifest.agentIds?.current;
  if (!persisted) {
    return { ok: false, reason: "No persisted agent for this course yet." };
  }
  const sdk = await loadSdk();
  if (!sdk) return { ok: false, reason: "@cursor/sdk is not installed." };
  const apiKey = await getApiKey();
  if (!apiKey) return { ok: false, reason: "No Cursor API key configured." };

  const cached = courseAgents.get(courseSlug);
  if (cached) return { ok: true, agentId: cached.agentId };

  const Agent = sdk.Agent ?? sdk.default?.Agent;
  if (!Agent?.resume) {
    return { ok: false, reason: "SDK does not support Agent.resume in this version." };
  }
  const cwd = coursePath(courseSlug);
  try {
    const agent = await Agent.resume(persisted, {
      apiKey,
      local: { cwd, settingSources: [] },
      model: manifest.defaultModel,
    });
    const id = agent.agentId ?? agent.id ?? persisted;
    courseAgents.set(courseSlug, { agent, agentId: id });
    return { ok: true, agentId: id };
  } catch (e: any) {
    return { ok: false, reason: e?.message ?? String(e) };
  }
}

export async function resetCourseAgent(courseSlug: string): Promise<{ ok: true }> {
  await forceCancelAgent(courseSlug);
  const manifest = await readCourse(courseSlug);
  if (manifest?.agentIds?.current) {
    const history = Array.from(
      new Set([...(manifest.agentIds.history ?? []), manifest.agentIds.current])
    );
    await updateCourse(courseSlug, {
      agentIds: { current: undefined, history },
    });
  }
  return { ok: true };
}

/**
 * One-shot, non-streaming grade. Sends a self-contained prompt to the
 * course's (reused) agent and resolves with the committed final text. It
 * deliberately does NOT broadcast `runEvent`s or register a session, so a
 * grading round-trip never appears in History or nudges the orchestrator.
 * Sends are still serialized through the per-course queue so they never
 * collide with a live skill run on the same agent.
 */
export async function gradeAnswerOnce(args: {
  courseSlug: string;
  prompt: string;
  model: ModelSelection;
}): Promise<{ ok: boolean; text: string; error?: string }> {
  const sdk = await loadSdk();
  if (!sdk) return { ok: false, text: "", error: "@cursor/sdk is not installed." };
  const apiKey = await getApiKey();
  if (!apiKey) return { ok: false, text: "", error: "No Cursor API key configured." };

  const cwd = coursePath(args.courseSlug);

  return enqueueForCourse(args.courseSlug, async () => {
    let entry = await getOrCreateAgent(args.courseSlug, cwd, args.model, apiKey, sdk);
    let finalText = "";
    const onDelta = ({ update }: { update: any }) => {
      const mapped = mapInteractionUpdate(update);
      if (mapped?.kind === "delta") finalText += mapped.text;
    };
    try {
      let run: any;
      try {
        run = await entry.agent.send(args.prompt, { onDelta });
      } catch (err) {
        if (!isAgentBusyError(err)) throw err;
        try {
          await entry.agent?.close?.();
        } catch {
          // ignore
        }
        courseAgents.delete(args.courseSlug);
        entry = await getOrCreateAgent(args.courseSlug, cwd, args.model, apiKey, sdk);
        run = await entry.agent.send(args.prompt, { onDelta, local: { force: true } });
      }
      // Drain the stream so `finalText` is complete and any committed text is
      // adopted if onDelta produced nothing.
      const streamIter =
        typeof run?.stream === "function"
          ? run.stream()
          : run?.stream && typeof (run.stream as any)[Symbol.asyncIterator] === "function"
            ? run.stream
            : null;
      if (streamIter) {
        for await (const ev of streamIter) {
          try {
            const mapped = mapSdkMessage(ev);
            if (mapped?.kind === "assistantFinal" && !finalText && mapped.text) {
              finalText = mapped.text;
            }
          } catch {
            // ignore per-event errors
          }
        }
      }
      if (run?.wait) {
        try {
          const result = await run.wait();
          if (result?.status === "error") {
            return { ok: false, text: finalText, error: result.message ?? "Grade failed." };
          }
        } catch (e: any) {
          return { ok: false, text: finalText, error: e?.message ?? String(e) };
        }
      }
      return { ok: true, text: finalText };
    } catch (e: any) {
      return { ok: false, text: finalText, error: e?.message ?? String(e) };
    }
  });
}

async function getOrCreateAgent(
  slug: string,
  cwd: string,
  model: ModelSelection,
  apiKey: string,
  sdk: any
): Promise<PerCourseAgent> {
  const cached = courseAgents.get(slug);
  if (cached) return cached;

  const manifest = await readCourse(slug);
  const Agent = sdk.Agent ?? sdk.default?.Agent;
  if (!Agent) throw new Error("SDK Agent class not found");

  let agent: any = null;
  if (manifest?.agentIds?.current && Agent.resume) {
    try {
      agent = await Agent.resume(manifest.agentIds.current, {
        apiKey,
        local: { cwd, settingSources: [] },
        model,
      });
    } catch {
      agent = null;
    }
  }
  if (!agent) {
    agent = await Agent.create({
      apiKey,
      local: { cwd, settingSources: [] },
      model,
    });
    const id = agent.agentId ?? agent.id;
    if (manifest && id) {
      const history = Array.from(
        new Set([...(manifest.agentIds.history ?? []), id])
      );
      await updateCourse(slug, { agentIds: { current: id, history } });
    }
  }
  const entry: PerCourseAgent = { agent, agentId: agent.agentId ?? agent.id };
  courseAgents.set(slug, entry);
  return entry;
}

export interface RunSkillArgs {
  courseSlug: string;
  prompt: string;
  model: ModelSelection;
  /**
   * If true, close + drop the cached Agent once this run finishes
   * (success or error). The next run will then create a brand-new agent
   * — losing prior conversational context but guaranteeing a clean slot.
   * Default false: the agent is reused and sends are serialized via the
   * per-course queue.
   */
  closeAgentAfterRun?: boolean;
}

/**
 * Pre-allocate a runId and kick off the run in the background.
 *
 * Returns the runId synchronously (well, after one microtask of UUID
 * generation) so the IPC handler can return it to the renderer
 * immediately — *before* any `runEvent` ("started" / "delta" / …) reaches
 * the renderer. That ordering is what makes the streaming UI work: the
 * renderer sets up its placeholder turn keyed by `runId`, *then* events
 * arrive and match by id. If we instead awaited the whole run inside the
 * handler the placeholder would be set up post-hoc and every delta would
 * be silently dropped — which is exactly the symptom the user was hitting.
 *
 * Errors during the run are not surfaced via the returned promise — they
 * flow through the `runEvent` IPC channel as `{ kind: "error", ... }`.
 * The returned `finished` promise is provided for tests / programmatic
 * callers that want to await completion; the handler can ignore it.
 */
export function startRunSkill(
  args: RunSkillArgs,
  getWindow: () => BrowserWindow | null
): {
  runId: string;
  finished: Promise<{ runId: string; agentId: string; finalText: string }>;
} {
  const runId = randomUUID();
  const finished = enqueueForCourse(args.courseSlug, () =>
    runSkillInner({ ...args, runId }, getWindow)
  );
  // Swallow unhandled rejection: errors are already broadcast via runEvent.
  // Without this `.catch`, the IPC handler not awaiting `finished` would
  // cause Node to surface every failed run as an unhandled rejection.
  finished.catch(() => {});
  return { runId, finished };
}

/**
 * @deprecated Prefer `startRunSkill`. Kept for tests and any caller that
 * still wants to block until the whole run completes (e.g. a CLI script).
 * The renderer must NOT use this — see `startRunSkill` for why.
 */
export async function runSkill(
  args: RunSkillArgs,
  getWindow: () => BrowserWindow | null
): Promise<{ runId: string; agentId: string; finalText: string }> {
  return startRunSkill(args, getWindow).finished;
}

async function runSkillInner(
  args: RunSkillArgs & { runId?: string },
  getWindow: () => BrowserWindow | null
): Promise<{ runId: string; agentId: string; finalText: string }> {
  const runId = args.runId ?? randomUUID();
  const send = (e: RunEvent) => {
    const win = getWindow();
    if (win && !win.isDestroyed()) win.webContents.send(IPC.runEvent, e);
  };

  const sdk = await loadSdk();
  const apiKey = await getApiKey();
  if (!sdk) {
    send({
      runId,
      kind: "error",
      message:
        "@cursor/sdk is not installed in this environment. Install it to enable agent runs.",
      retryable: false,
    });
    throw new Error("SDK not installed");
  }
  if (!apiKey) {
    send({
      runId,
      kind: "error",
      message: "No Cursor API key configured. Open Settings to add one.",
      retryable: false,
    });
    throw new Error("No API key");
  }

  const cwd = coursePath(args.courseSlug);
  // `let` (not `const`) because the busy-recovery path below may drop the
  // cached Agent and re-resume to obtain a fresh one for the same run.
  let entry = await getOrCreateAgent(args.courseSlug, cwd, args.model, apiKey, sdk);
  send({ runId, kind: "started", agentId: entry.agentId });

  let cancelled = false;
  activeRuns.set(runId, {
    courseSlug: args.courseSlug,
    agentId: entry.agentId,
    startedAt: Date.now(),
    cancel: () => {
      cancelled = true;
      try {
        entry.agent?.cancel?.();
      } catch {
        // ignore
      }
    },
  });

  // Live text streams in via `onDelta` (kebab-case InteractionUpdate).
  // `Run.stream()` only yields once a turn is committed, so without this
  // wiring the renderer just sees "started" then nothing until the entire
  // turn finishes — which is exactly what made session skills like
  // knowledge-diagnostician look hung.
  //
  // We coalesce text/thinking bursts on a ~33ms timer (≈30 fps) so a
  // 2000-token answer becomes ~60 IPC frames instead of 2000. Without
  // this the renderer's `setTurns` + `useSession.apply` fire per token
  // and the React + layout work pegs the UI thread on every session.
  // Hoisted above `try` so `catch` / `finally` can also flush.
  let finalText = "";
  const FLUSH_MS = 33;
  let textBuf = "";
  let thinkBuf = "";
  let flushTimer: NodeJS.Timeout | null = null;

  const flushBuffers = () => {
    if (flushTimer) {
      clearTimeout(flushTimer);
      flushTimer = null;
    }
    if (textBuf) {
      send({ runId, kind: "delta", text: textBuf });
      textBuf = "";
    }
    if (thinkBuf) {
      send({ runId, kind: "thinking", text: thinkBuf });
      thinkBuf = "";
    }
  };
  const scheduleFlush = () => {
    if (flushTimer) return;
    flushTimer = setTimeout(flushBuffers, FLUSH_MS);
  };

  try {

    const onDelta = ({ update }: { update: any }) => {
      if (cancelled) return;
      const mapped = mapInteractionUpdate(update);
      if (!mapped) return;
      if (mapped.kind === "delta") {
        finalText += mapped.text;
        textBuf += mapped.text;
        scheduleFlush();
      } else if (mapped.kind === "thinking") {
        thinkBuf += mapped.text;
        scheduleFlush();
      } else if (mapped.kind === "tool") {
        // Tool events are rare and meaningful — flush text first so the
        // renderer's timeline stays ordered, then emit the tool event.
        flushBuffers();
        send({ runId, kind: "tool", name: mapped.name, payload: mapped.payload });
      }
    };

    // Some prior run on this persisted agent may still be marked "active"
    // server-side — typically because Electron was killed / reloaded
    // mid-stream, so the previous run never sent its terminal frame. The
    // SDK exposes `local.force` exactly for this: expire the stuck run
    // before starting the new one. We optimistically send without force
    // (so we never accidentally interrupt a *real* in-flight run from a
    // sibling process), and retry once with force on the busy signal.
    let run: any;
    try {
      run = await entry.agent.send(args.prompt, { onDelta });
    } catch (err) {
      if (!isAgentBusyError(err)) throw err;
      send({
        runId,
        kind: "tool",
        name: "agent_busy → recovering",
        payload: { agentId: entry.agentId },
      });
      // The cached Agent may carry poisoned in-memory state from the failed
      // send (e.g. its own "current run" pointer is wrong). Drop it, then
      // re-resume from the persisted agentId so we send against a fresh
      // Agent object — and pass `local.force` so the server expires its
      // own stuck run too. Best-effort close on the old one; we don't care
      // about errors there.
      try {
        await entry.agent?.close?.();
      } catch {
        // ignore
      }
      courseAgents.delete(args.courseSlug);
      entry = await getOrCreateAgent(args.courseSlug, cwd, args.model, apiKey, sdk);
      // Re-track the run against the (possibly new) agentId so cancel still
      // works for this run.
      const active = activeRuns.get(runId);
      if (active) active.agentId = entry.agentId;
      run = await entry.agent.send(args.prompt, { onDelta, local: { force: true } });
    }
    const streamIter =
      typeof run?.stream === "function"
        ? run.stream()
        : run?.stream && typeof (run.stream as any)[Symbol.asyncIterator] === "function"
          ? run.stream
          : null;
    if (streamIter) {
      for await (const ev of streamIter) {
        if (cancelled) break;
        try {
          const mapped = mapSdkMessage(ev);
          if (!mapped) continue;
          if (mapped.kind === "assistantFinal") {
            // The text already streamed in via onDelta; only adopt the
            // committed text if onDelta produced nothing (e.g. older SDK or
            // a code path that bypasses onDelta).
            if (!finalText && mapped.text) {
              finalText = mapped.text;
              flushBuffers();
              send({ runId, kind: "delta", text: mapped.text });
            }
          } else if (mapped.kind === "tool") {
            flushBuffers();
            send({ runId, kind: "tool", name: mapped.name, payload: mapped.payload });
          } else if (mapped.kind === "thinking") {
            thinkBuf += mapped.text;
            scheduleFlush();
          }
        } catch {
          // swallow per-event errors
        }
      }
    }
    let tokens: { input: number; output: number } | undefined;
    if (run?.wait) {
      try {
        const result = await run.wait();
        if (result?.status === "error") {
          flushBuffers();
          send({
            runId,
            kind: "error",
            message: result.message ?? "Run errored.",
            code: result.code,
            retryable: result.isRetryable ?? false,
            requestId: result.requestId,
          });
        }
        tokens = result?.tokens;
      } catch (e: any) {
        flushBuffers();
        send({
          runId,
          kind: "error",
          message: e?.message ?? String(e),
          retryable: false,
        });
      }
    }
    flushBuffers();
    send({ runId, kind: "ended", finalText, tokens });
    return { runId, agentId: entry.agentId, finalText };
  } catch (e: any) {
    flushBuffers();
    send({
      runId,
      kind: "error",
      message: e?.message ?? String(e),
      code: e?.code,
      retryable: !!e?.isRetryable,
      requestId: e?.requestId,
    });
    throw e;
  } finally {
    flushBuffers();
    activeRuns.delete(runId);
    if (args.closeAgentAfterRun) {
      const cached = courseAgents.get(args.courseSlug);
      if (cached) {
        try {
          cached.agent?.cancel?.();
        } catch {
          // ignore
        }
        try {
          await cached.agent?.close?.();
        } catch {
          // ignore
        }
        courseAgents.delete(args.courseSlug);
      }
    }
  }
}
