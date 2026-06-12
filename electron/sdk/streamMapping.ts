// Pure mappers from SDK stream shapes -> renderer RunEvent payloads.
//
// Kept free of electron / node imports so it can be unit-tested in jsdom
// without the IPC plumbing. The IPC layer (skills.ts) is responsible for
// attaching the `runId` and forwarding the resulting events to the renderer.
//
// Why this file exists:
//   `@cursor/sdk` v1 splits its stream into two channels.
//
//   1. `Run.stream()` yields turn-level `SDKMessage`s — these are *committed*
//      snapshots (full assistant message, tool_call status transitions, etc.).
//      They are great for `finalText` and tool-status events, but they only
//      land once a turn is complete, so they cannot drive a live "tokens
//      streaming in" UI.
//
//   2. `agent.send(prompt, { onDelta })` fires `InteractionUpdate`s as the
//      assistant generates text — `text-delta`, `thinking-delta`,
//      `tool-call-started`, `partial-tool-call`, etc. These are kebab-case
//      and are what drives the live UI.
//
// Skipping (2) is exactly the bug that made the diagnostician session look
// hung: the renderer was waiting for `delta` events that never arrived
// because we were only watching (1).

/**
 * True for SDK errors that mean "the persisted agent still has a prior run
 * marked active server-side." This is the recoverable case where the caller
 * should retry with `SendOptions.local.force = true` to expire the stuck
 * run before sending the new prompt.
 *
 * Matches by error name, code, and message substring so it stays robust
 * across SDK versions that change one of those fields without the others.
 */
export function isAgentBusyError(err: unknown): boolean {
  const name = String((err as any)?.name ?? "");
  const msg = String((err as any)?.message ?? err ?? "");
  const code = String((err as any)?.code ?? "");
  return (
    name === "AgentBusyError" ||
    code === "agent_busy" ||
    /already has (an )?active run/i.test(msg) ||
    /agent[_ ]busy/i.test(msg)
  );
}

export type MappedRunEvent =
  | { kind: "delta"; text: string }
  | { kind: "thinking"; text: string }
  | { kind: "tool"; name: string; payload: unknown }
  | { kind: "assistantFinal"; text: string };

/**
 * Map a kebab-case `InteractionUpdate` (delivered via `SendOptions.onDelta`)
 * into a renderer-facing event. Returns `null` for updates that should not
 * surface in the UI (e.g. token counters, summaries, unknown shapes).
 */
export function mapInteractionUpdate(update: any): MappedRunEvent | null {
  if (!update || typeof update !== "object") return null;
  const type: unknown = update.type;
  switch (type) {
    case "text-delta": {
      const text = typeof update.text === "string" ? update.text : "";
      if (!text) return null;
      return { kind: "delta", text };
    }
    case "thinking-delta": {
      const text = typeof update.text === "string" ? update.text : "";
      if (!text) return null;
      return { kind: "thinking", text };
    }
    case "tool-call-started":
    case "tool-call-completed":
    case "partial-tool-call": {
      const tc = update.toolCall ?? {};
      const name =
        (typeof tc.name === "string" && tc.name) ||
        (typeof tc.type === "string" && tc.type) ||
        "tool";
      return {
        kind: "tool",
        name: `${name} (${String(type).replace("tool-call-", "").replace("partial-tool-call", "partial")})`,
        payload: { callId: update.callId, toolCall: tc },
      };
    }
    default:
      return null;
  }
}

/**
 * Map an `SDKMessage` (yielded by `Run.stream()`) into a renderer-facing
 * event. Returns `null` for messages that should not surface (system init,
 * status pings, etc.).
 *
 * Notes:
 *  - We deliberately do NOT emit `delta` from `assistant` messages here.
 *    The full text is already live via `text-delta` in `onDelta`; emitting
 *    again would double the text in the UI. Instead we emit
 *    `assistantFinal` so the caller can set `finalText` for the return value
 *    and the `ended` event.
 *  - `tool_call` is snake_case at the SDKMessage level, while
 *    `tool-call-started` is kebab-case at the InteractionUpdate level. Both
 *    surface as `kind: "tool"` to the renderer.
 */
export function mapSdkMessage(ev: any): MappedRunEvent | null {
  if (!ev || typeof ev !== "object") return null;
  const type: unknown = ev.type;
  switch (type) {
    case "assistant": {
      const blocks: any[] = ev?.message?.content ?? [];
      let text = "";
      for (const b of blocks) {
        if (b?.type === "text" && typeof b.text === "string") text += b.text;
      }
      return { kind: "assistantFinal", text };
    }
    case "tool_call": {
      return {
        kind: "tool",
        name: typeof ev.name === "string" ? `${ev.name} (${ev.status ?? "running"})` : "tool",
        payload: { callId: ev.call_id, args: ev.args, result: ev.result, status: ev.status },
      };
    }
    case "thinking": {
      const text = typeof ev.text === "string" ? ev.text : "";
      if (!text) return null;
      return { kind: "thinking", text };
    }
    default:
      return null;
  }
}
