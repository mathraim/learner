import React, { useEffect, useRef, useState } from "react";
import { useLessonUI } from "@/state/lessonUI";
import { useUI } from "@/state/ui";
import { useLearning } from "@/state/learning";
import { ModelPicker } from "./ModelPicker";
import { Button } from "./ui/Button";
import { Md } from "./ui/Md";
import { X, Send, Square, Quote } from "lucide-react";
import { useSession } from "@/state/session";
import { skillById } from "@/lib/skills";
import { formatRelative } from "@/lib/time";
import type { RunEvent } from "../../electron/ipc/channels";
import type { SessionTurn } from "../../electron/fs/schemas";

interface Turn {
  role: "user" | "agent" | "system";
  text: string;
  runId?: string;
  done?: boolean;
  at: string;
  flavor?: "info" | "error" | "interrupted";
}

function newSessionId(): string {
  return `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function SessionView() {
  const session = useLessonUI((s) => s.activeSession);
  const activeSessionKey = useLessonUI((s) => s.activeSessionKey);
  const attachSessionId = useLessonUI((s) => s.attachSessionId);
  const endSession = useLessonUI((s) => s.endSession);
  const register = useSession((s) => s.register);
  const pushToast = useUI((s) => s.pushToast);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState("");
  const [model, setModel] = useState(session?.model ?? { id: "composer-2.5" });
  const [sessionId, setSessionId] = useState<string | null>(null);
  // Real, reactive run lifecycle (was previously derived from a ref, which left
  // the Stop button / streaming indicator / input-disable stale). Drives the
  // progress bar too.
  const [runPhase, setRunPhase] = useState<"idle" | "thinking" | "streaming">("idle");
  const [elapsedMs, setElapsedMs] = useState(0);
  const [outChars, setOutChars] = useState(0);
  const [slow, setSlow] = useState(false);
  const runStartRef = useRef<number>(0);
  const lastEventRef = useRef<number>(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const startedRef = useRef(false);

  // ── Streaming hot path (React-free) — unchanged ─────────────────────────
  const liveRunIdRef = useRef<string | null>(null);
  const liveTextRef = useRef<string>("");
  const liveNodeRef = useRef<HTMLDivElement | null>(null);
  const scrollFrameRef = useRef<number | null>(null);
  const currentSessionIdRef = useRef<string | null>(null);

  const scheduleScroll = () => {
    if (scrollFrameRef.current != null) return;
    scrollFrameRef.current = window.requestAnimationFrame(() => {
      scrollFrameRef.current = null;
      const el = scrollRef.current;
      if (el) el.scrollTop = el.scrollHeight;
    });
  };

  // Reset + bootstrap when the session identity changes.
  useEffect(() => {
    if (!session) return;
    setTurns([]);
    setModel(session.model);
    startedRef.current = false;
    liveRunIdRef.current = null;
    liveTextRef.current = "";

    const skill = skillById(session.skillId);

    // Resume mode: continue an existing transcript. Load its prior turns and do
    // NOT auto-send — the per-course agent already holds the conversation, so
    // the learner can just type their next reply. Never re-fire the opener.
    if (session.resumeSessionId) {
      const id = session.resumeSessionId;
      setSessionId(id);
      currentSessionIdRef.current = id;
      startedRef.current = true;
      let cancelled = false;
      void window.api.sessions
        .read(session.courseSlug, id)
        .then((rec) => {
          if (cancelled || !rec) return;
          setTurns(
            rec.turns.map((t) => ({
              role: t.role,
              text: t.text,
              runId: t.runId,
              done: true,
              at: t.at,
              flavor: t.flavor,
            }))
          );
          scheduleScroll();
        })
        .catch(() => undefined);
      return () => {
        cancelled = true;
        const runId = liveRunIdRef.current;
        if (runId) {
          liveRunIdRef.current = null;
          void window.api.run.cancel(runId).catch(() => undefined);
        }
      };
    }

    // Fresh session: create a transcript, remember its id for restore, then
    // auto-send the opening prompt.
    const id = newSessionId();
    setSessionId(id);
    currentSessionIdRef.current = id;
    if (activeSessionKey) attachSessionId(activeSessionKey, id);

    void window.api.sessions.create({
      id,
      courseSlug: session.courseSlug,
      skillId: session.skillId,
      skillLabel: skill?.label,
      lessonId: session.lessonId,
      model: session.model,
      openingPrompt: session.openingPrompt,
    });

    if (!startedRef.current) {
      startedRef.current = true;
      void sendTurn(session.openingPrompt);
    }
    return () => {
      // If the session identity changes while a run is live, cancel it.
      const runId = liveRunIdRef.current;
      if (runId) {
        liveRunIdRef.current = null;
        void window.api.run.cancel(runId).catch(() => undefined);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.skillId, session?.lessonId, session?.courseSlug, session?.resumeSessionId]);

  // IPC subscription for live deltas + finalize.
  useEffect(() => {
    if (!session) return;
    const off = window.api.run.onEvent((ev: RunEvent) => {
      const runId = liveRunIdRef.current;
      if (!runId || ev.runId !== runId) return;
      lastEventRef.current = Date.now();
      setSlow(false);
      if (ev.kind === "delta") {
        liveTextRef.current += ev.text;
        const node = liveNodeRef.current;
        if (node) node.textContent = liveTextRef.current;
        setRunPhase((p) => (p === "streaming" ? p : "streaming"));
        scheduleScroll();
        return;
      }
      if (ev.kind === "ended" || ev.kind === "error") {
        setRunPhase("idle");
        const finalText =
          (ev.kind === "ended" && (ev.finalText || liveTextRef.current)) ||
          liveTextRef.current;
        const wasRunId = runId;
        liveRunIdRef.current = null;
        liveTextRef.current = "";
        liveNodeRef.current = null;
        const at = new Date().toISOString();
        setTurns((cur) => {
          const next = [...cur];
          for (let i = next.length - 1; i >= 0; i--) {
            if (next[i].role === "agent" && next[i].runId === wasRunId) {
              next[i] = { ...next[i], text: finalText, done: true };
              break;
            }
          }
          if (ev.kind === "error") {
            next.push({
              role: "system",
              text: `Error: ${ev.message}`,
              at,
              flavor: "error",
            });
          }
          return next;
        });
        // Persist the finalized agent turn (and error if any) to disk.
        const sid = currentSessionIdRef.current;
        const slug = session.courseSlug;
        if (sid) {
          const turn: SessionTurn = {
            role: "agent",
            text: finalText,
            runId: wasRunId,
            at,
          };
          void window.api.sessions.append(slug, sid, turn);
          if (ev.kind === "error") {
            void window.api.sessions.append(slug, sid, {
              role: "system",
              text: `Error: ${ev.message}`,
              at,
              flavor: "error",
            });
            // Stamp the session as ended so the History view doesn't
            // show it as still-active. The user can still re-open and
            // continue with the same opening prompt.
            void window.api.sessions.close(slug, sid);
          }
        }
        if (ev.kind === "error") {
          pushToast({ kind: "error", title: "Run error", body: ev.message });
        }
        scheduleScroll();
      }
    });
    return off;
  }, [session, pushToast]);

  useEffect(() => {
    return () => {
      if (scrollFrameRef.current != null) {
        window.cancelAnimationFrame(scrollFrameRef.current);
        scrollFrameRef.current = null;
      }
    };
  }, []);

  // Tick the progress bar while a run is in flight: elapsed time, streamed
  // output size, and a "taking longer than usual" watchdog after 20s of
  // silence. Reads refs so the hot streaming path stays React-free.
  useEffect(() => {
    if (runPhase === "idle") {
      setElapsedMs(0);
      setOutChars(0);
      setSlow(false);
      return;
    }
    const tick = window.setInterval(() => {
      setElapsedMs(Date.now() - runStartRef.current);
      setOutChars(liveTextRef.current.length);
      if (Date.now() - lastEventRef.current > 20000) setSlow(true);
    }, 250);
    return () => window.clearInterval(tick);
  }, [runPhase]);

  // Cancel any in-flight backend run when this pane unmounts (tab switch,
  // course close, app teardown) so we don't leak a streaming run that keeps
  // costing tokens and blocks the per-course send queue.
  useEffect(() => {
    return () => {
      const runId = liveRunIdRef.current;
      if (runId) {
        liveRunIdRef.current = null;
        void window.api.run.cancel(runId).catch(() => undefined);
      }
    };
  }, []);

  if (!session) return null;
  const skill = skillById(session.skillId);

  const isInFlight = runPhase !== "idle";

  const sendTurn = async (text: string) => {
    if (!text.trim()) return;
    if (liveRunIdRef.current) return; // guard: only one in-flight at a time
    const at = new Date().toISOString();
    setTurns((cur) => [...cur, { role: "user", text, at }]);
    const sid = currentSessionIdRef.current;
    if (sid) {
      void window.api.sessions.append(session.courseSlug, sid, {
        role: "user",
        text,
        at,
      });
    }
    runStartRef.current = Date.now();
    lastEventRef.current = Date.now();
    setRunPhase("thinking");
    setSlow(false);
    try {
      const result = await window.api.run.skill({
        courseSlug: session.courseSlug,
        skillId: session.skillId,
        prompt: text,
        model,
      });
      register(result.runId, session.skillId, skill?.label ?? session.skillId);
      liveRunIdRef.current = result.runId;
      liveTextRef.current = "";
      setTurns((cur) => [
        ...cur,
        {
          role: "agent",
          text: "",
          runId: result.runId,
          done: false,
          at: new Date().toISOString(),
        },
      ]);
      scheduleScroll();
    } catch (e: any) {
      setRunPhase("idle");
      pushToast({ kind: "error", title: "Send failed", body: e?.message ?? String(e) });
    }
  };

  const stopRun = async () => {
    const runId = liveRunIdRef.current;
    if (!runId) return;
    liveRunIdRef.current = null;
    setRunPhase("idle");
    try {
      await window.api.run.cancel(runId);
    } catch {
      // ignore — bridge surfaces toast
    }
  };

  const handleEnd = async () => {
    const runId = liveRunIdRef.current;
    if (runId) {
      try {
        await window.api.run.cancel(runId);
      } catch {
        // ignore
      }
    }
    const sid = currentSessionIdRef.current;
    if (sid) {
      void window.api.sessions.close(session.courseSlug, sid);
    }
    currentSessionIdRef.current = null;
    setSessionId(null);
    endSession();
    void useLearning.getState().onSessionEnded(session.skillId);
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const v = input.trim();
    if (!v) return;
    setInput("");
    void sendTurn(v);
  };

  const quoteSelection = () => {
    const sel = window.getSelection()?.toString().trim();
    if (!sel) return;
    const quoted = sel
      .split("\n")
      .map((l) => `> ${l}`)
      .join("\n");
    setInput((cur) => (cur ? `${cur}\n\n${quoted}\n\n` : `${quoted}\n\n`));
    inputRef.current?.focus();
  };

  return (
    <div className="absolute inset-0 z-40 bg-bg-canvas flex flex-col">
      <div className="hairline-top h-14 px-4 border-b border-border-subtle bg-bg-surface/85 flex items-center gap-3">
        <div className="min-w-0">
          <div className="text-[14px] font-medium tracking-[-0.02em] text-text-primary">{skill?.label ?? session.skillId}</div>
          <div className="text-[10.5px] uppercase tracking-[0.16em] text-text-muted">
            Agent session
          </div>
        </div>
        <div className="text-[11px] text-text-muted font-mono tabular">
          Session{sessionId ? ` · ${sessionId.slice(0, 8)}` : ""}
        </div>
        {isInFlight && (
          <span className="inline-flex items-center gap-1 text-[11px] text-accent">
            <span className="relative inline-flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-70" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-accent" />
            </span>
            {runPhase === "thinking" ? "thinking" : "streaming"}
          </span>
        )}
        <div className="flex-1" />
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-text-muted">Model</span>
          <div className="input-chrome rounded-lg flex items-center">
            <div className="px-2 py-1 text-[12px]">{model.id}</div>
            <ModelPicker value={model} onChange={setModel} />
          </div>
        </div>
        {isInFlight && (
          <button
            onClick={stopRun}
            className="inline-flex min-h-8 items-center gap-1 rounded-lg px-2 text-[11px] text-text-muted transition-colors hover:bg-danger/10 hover:text-danger"
            title="Stop the current run"
          >
            <Square size={11} /> Stop
          </button>
        )}
        <button
          onClick={handleEnd}
          className="inline-flex min-h-8 min-w-8 items-center justify-center rounded-lg text-text-muted transition-colors hover:bg-bg-subtle hover:text-text-primary"
          title="End session"
          aria-label="End session"
        >
          <X size={14} />
        </button>
      </div>
      {isInFlight && (
        <ResponseProgress
          phase={runPhase}
          elapsedMs={elapsedMs}
          outChars={outChars}
          slow={slow}
        />
      )}
      <div ref={scrollRef} className="flex-1 overflow-auto px-6 py-5">
        <div className="mx-auto max-w-4xl space-y-5">
        {turns.map((t, i) => {
          const isLive =
            t.role === "agent" && !t.done && t.runId === liveRunIdRef.current;
          if (t.role === "system") {
            return (
              <div
                key={i}
                className={
                  "text-[11.5px] italic px-3 py-2 rounded-xl border " +
                  (t.flavor === "error"
                    ? "border-danger/40 text-danger bg-danger/5"
                    : t.flavor === "interrupted"
                      ? "border-warning/40 text-warning bg-warning/5"
                      : "border-border-subtle text-text-muted bg-bg-subtle")
                }
              >
                {t.text}
              </div>
            );
          }
          return (
            <div key={i} className="group">
              <div className="mb-1.5 flex items-center gap-2 text-[10px] uppercase tracking-[0.16em] text-text-muted">
                <span>{t.role === "user" ? "You" : skill?.label ?? "Agent"}</span>
                <span className="text-text-muted/60">{formatRelative(t.at)}</span>
              </div>
              {isLive ? (
                <div
                  ref={(n) => {
                    liveNodeRef.current = n;
                  }}
                  className="surface-card prose-compact whitespace-pre-wrap rounded-2xl p-4 text-text-secondary"
                />
              ) : t.role === "user" ? (
                <div className="surface-card whitespace-pre-wrap rounded-2xl p-4 text-[14.5px] leading-6 text-text-primary">
                  {t.text}
                </div>
              ) : (
                <Md variant="compact" className="surface-card rounded-2xl p-4 text-text-secondary">
                  {t.text || "…"}
                </Md>
              )}
            </div>
          );
        })}
        {turns.length === 0 && (
          <div className="text-text-muted text-[13px] italic text-center mt-12">
            {skill?.label ?? "Session"} is preparing the first message…
          </div>
        )}
        </div>
      </div>
      <form
        onSubmit={onSubmit}
        className="hairline-top border-t border-border-subtle bg-bg-surface/90 p-3 flex items-end gap-2"
      >
        <div className="flex-1">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                onSubmit(e as unknown as React.FormEvent);
              }
            }}
            placeholder={
              isInFlight
                ? "Agent is responding — wait, or press Stop to cancel."
                : `Reply… (Enter to send with ${model.id})`
            }
            disabled={isInFlight}
            rows={2}
            className="input-chrome w-full rounded-xl p-3 text-[13px] font-ui outline-none resize-none disabled:opacity-50"
          />
          <div className="flex items-center justify-between mt-1">
            <div className="text-[10px] text-text-muted flex items-center gap-2">
              <span>
                Sends with <span className="font-mono">{model.id}</span> · Saved as transcript
              </span>
              <TokenMeter text={input} modelId={model.id} />
            </div>
            <button
              type="button"
              onClick={quoteSelection}
              className="text-[10px] text-text-muted hover:text-accent inline-flex items-center gap-1"
              title="Quote selected text into the reply"
            >
              <Quote size={10} /> Quote selection
            </button>
          </div>
        </div>
        <Button type="submit" variant="primary" disabled={isInFlight || !input.trim()}>
          <Send size={12} /> Send
        </Button>
      </form>
    </div>
  );
}

/**
 * Live response progress bar shown under the session header while a run is in
 * flight: an indeterminate (thinking) or active (streaming) bar plus elapsed
 * time and approximate streamed-token throughput, with a gentle "taking
 * longer than usual" hint after a stall.
 */
function ResponseProgress({
  phase,
  elapsedMs,
  outChars,
  slow,
}: {
  phase: "idle" | "thinking" | "streaming";
  elapsedMs: number;
  outChars: number;
  slow: boolean;
}) {
  const secs = Math.floor(elapsedMs / 1000);
  const tokens = Math.ceil(outChars / 4);
  const tps = secs > 0 ? Math.round(tokens / secs) : 0;
  return (
    <div
      className="px-4 py-1.5 border-b border-border bg-bg-surface/80"
      role="status"
      aria-live="polite"
      aria-label={phase === "thinking" ? "Agent is thinking" : "Agent is responding"}
    >
      <div className="h-1 w-full overflow-hidden rounded bg-bg-subtle">
        <div
          className={
            phase === "thinking"
              ? "h-full w-1/3 rounded bg-accent/70 session-progress-indeterminate"
              : "h-full rounded bg-accent transition-[width] duration-200"
          }
          style={phase === "streaming" ? { width: `${Math.min(95, 30 + tokens / 20)}%` } : undefined}
        />
      </div>
      <div className="mt-1 flex items-center justify-between text-[10px] text-text-muted tabular-nums">
        <span>
          {phase === "thinking" ? "Thinking…" : "Responding…"} · {secs}s
          {phase === "streaming" && tokens > 0 ? ` · ~${tokens.toLocaleString()} tok` : ""}
          {phase === "streaming" && tps > 0 ? ` · ~${tps}/s` : ""}
        </span>
        {slow && (
          <span className="text-warning">Taking longer than usual — you can Stop and retry.</span>
        )}
      </div>
    </div>
  );
}

/**
 * Rough heuristic: ~4 characters per token for English / code mix.
 * The real tokenizer would be authoritative but this is good enough for a
 * soft 80%-of-context warning, which is the only thing this UI does.
 */
function estimateTokens(s: string): number {
  if (!s) return 0;
  return Math.ceil(s.length / 4);
}

/** Approximate context windows for the models the app currently exposes.
 *  Falls back to 200k which covers the modern frontier. Tuning is fine. */
function contextWindow(modelId: string): number {
  const id = modelId.toLowerCase();
  if (id.startsWith("claude")) return 200_000;
  if (id.startsWith("gpt-5") || id.startsWith("composer")) return 256_000;
  if (id.startsWith("gpt-4")) return 128_000;
  return 200_000;
}

function TokenMeter({ text, modelId }: { text: string; modelId: string }) {
  const tokens = estimateTokens(text);
  const window = contextWindow(modelId);
  const pct = (tokens / window) * 100;
  const warn = pct >= 80;
  const danger = pct >= 100;
  if (tokens === 0) return null;
  return (
    <span
      title={`~${tokens.toLocaleString()} input tokens of ~${window.toLocaleString()} context window`}
      className={
        "tabular-nums " +
        (danger
          ? "text-danger"
          : warn
            ? "text-warning"
            : "text-text-muted")
      }
    >
      ~{tokens.toLocaleString()} tok ({pct.toFixed(pct < 1 ? 2 : 0)}%)
    </span>
  );
}
