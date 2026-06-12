import { describe, it, expect } from "vitest";
import {
  mapInteractionUpdate,
  mapSdkMessage,
  isAgentBusyError,
  type MappedRunEvent,
} from "../electron/sdk/streamMapping";

// These tests pin down the wire contract between `@cursor/sdk` and the
// renderer's `RunEvent` stream. If the SDK ever changes its discriminator
// strings (e.g. `text-delta` -> `text_delta`) these will fail loudly instead
// of silently leaving the session UI stuck at "…", which is the failure
// mode that motivated the test in the first place.

describe("mapInteractionUpdate (onDelta path — live token streaming)", () => {
  it("maps text-delta to a UI 'delta' event with the same text", () => {
    const r = mapInteractionUpdate({ type: "text-delta", text: "Hello" });
    expect(r).toEqual<MappedRunEvent>({ kind: "delta", text: "Hello" });
  });

  it("returns null for an empty text-delta (no UI churn)", () => {
    expect(mapInteractionUpdate({ type: "text-delta", text: "" })).toBeNull();
  });

  it("maps thinking-delta to a 'thinking' event", () => {
    const r = mapInteractionUpdate({ type: "thinking-delta", text: "hmm" });
    expect(r).toEqual<MappedRunEvent>({ kind: "thinking", text: "hmm" });
  });

  it("maps tool-call-started / -completed / partial-tool-call to 'tool' events", () => {
    const started = mapInteractionUpdate({
      type: "tool-call-started",
      callId: "c1",
      toolCall: { name: "read" },
      modelCallId: "m1",
    });
    expect(started?.kind).toBe("tool");
    expect((started as any).name).toMatch(/^read \(started\)/);

    const completed = mapInteractionUpdate({
      type: "tool-call-completed",
      callId: "c1",
      toolCall: { name: "read" },
      modelCallId: "m1",
    });
    expect((completed as any).name).toMatch(/\(completed\)/);

    const partial = mapInteractionUpdate({
      type: "partial-tool-call",
      callId: "c1",
      toolCall: { name: "grep" },
      modelCallId: "m1",
    });
    expect((partial as any).name).toMatch(/grep/);
  });

  it("returns null for unknown / non-UI update types (token-delta, summary, junk)", () => {
    expect(mapInteractionUpdate({ type: "token-delta", tokens: 42 })).toBeNull();
    expect(mapInteractionUpdate({ type: "summary-started" })).toBeNull();
    expect(mapInteractionUpdate(null)).toBeNull();
    expect(mapInteractionUpdate("string")).toBeNull();
    expect(mapInteractionUpdate({ type: "unheard-of" })).toBeNull();
  });

  it("concatenated text-deltas reproduce the assistant's final text", () => {
    // This is the test that would have caught the hang: if you stream
    // four deltas and the mapping is correct, the renderer's accumulator
    // ends up with the whole sentence. If the mapper returned null for any
    // of them, the user would see "…" forever.
    const chunks = ["Probe ", "your understanding ", "of Rung ", "1."];
    let acc = "";
    for (const c of chunks) {
      const r = mapInteractionUpdate({ type: "text-delta", text: c });
      if (r?.kind === "delta") acc += r.text;
    }
    expect(acc).toBe("Probe your understanding of Rung 1.");
  });
});

describe("mapSdkMessage (Run.stream() path — committed turn-level messages)", () => {
  it("maps a snake_case 'tool_call' SDKMessage to a 'tool' event", () => {
    // Regression: the previous implementation looked for `ev.type === "tool_use"`
    // or `"tool"`, neither of which the SDK actually emits — so tool activity
    // never surfaced in the UI.
    const r = mapSdkMessage({
      type: "tool_call",
      agent_id: "a1",
      run_id: "r1",
      call_id: "c1",
      name: "read",
      status: "running",
      args: { path: "x" },
    });
    expect(r?.kind).toBe("tool");
    expect((r as any).name).toBe("read (running)");
    expect((r as any).payload).toMatchObject({ callId: "c1", status: "running" });
  });

  it("maps an 'assistant' SDKMessage to assistantFinal with concatenated text", () => {
    const r = mapSdkMessage({
      type: "assistant",
      agent_id: "a1",
      run_id: "r1",
      message: {
        role: "assistant",
        content: [
          { type: "text", text: "First. " },
          { type: "tool_use", id: "t1", name: "read", input: {} },
          { type: "text", text: "Second." },
        ],
      },
    });
    expect(r).toEqual<MappedRunEvent>({
      kind: "assistantFinal",
      text: "First. Second.",
    });
  });

  it("ignores status/system/request/task pings that should not surface in the UI", () => { /* placeholder split */ });
});

describe("isAgentBusyError (agent_busy → force retry detector)", () => {
  it("matches by error name", () => {
    const e = Object.assign(new Error("nope"), { name: "AgentBusyError" });
    expect(isAgentBusyError(e)).toBe(true);
  });

  it("matches by error code", () => {
    const e = Object.assign(new Error("nope"), { code: "agent_busy" });
    expect(isAgentBusyError(e)).toBe(true);
  });

  it("matches the SDK's UnknownAgentError 'already has active run' message", () => {
    // This is the literal error string the user reported:
    //   UnknownAgentError: Agent <id> already has active run
    const e = Object.assign(
      new Error("Agent agent-ceed4a24-1312-43f6-af2c-6b0835bb1be4 already has active run"),
      { name: "UnknownAgentError" }
    );
    expect(isAgentBusyError(e)).toBe(true);
  });

  it("matches 'already has an active run' variants", () => {
    expect(isAgentBusyError(new Error("agent already has an active run"))).toBe(true);
  });

  it("does not match unrelated errors", () => {
    expect(isAgentBusyError(new Error("Network error"))).toBe(false);
    expect(isAgentBusyError(new Error("rate limited"))).toBe(false);
    expect(isAgentBusyError(null)).toBe(false);
    expect(isAgentBusyError(undefined)).toBe(false);
  });

  it("works on plain string and unknown shapes without throwing", () => {
    expect(isAgentBusyError("agent_busy")).toBe(true);
    expect(isAgentBusyError({})).toBe(false);
  });
});

describe("mapSdkMessage (cont.)", () => {
  it("ignores status/system/request/task pings that should not surface in the UI", () => {
    expect(mapSdkMessage({ type: "status", status: "RUNNING" })).toBeNull();
    expect(mapSdkMessage({ type: "system", subtype: "init" })).toBeNull();
    expect(mapSdkMessage({ type: "request", request_id: "r" })).toBeNull();
    expect(mapSdkMessage({ type: "task" })).toBeNull();
    expect(mapSdkMessage(null)).toBeNull();
  });
});
