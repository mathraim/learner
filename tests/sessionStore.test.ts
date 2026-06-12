import { describe, it, expect, beforeEach } from "vitest";
import { useSession } from "../src/state/session";
import type { RunEvent } from "../electron/ipc/channels";

// Why these tests exist:
//
// Streaming text deltas used to write into the global zustand `active` map.
// Every coalesced 33ms frame triggered every `useSession((s) => s.active)`
// subscriber (StatusBar, AgentsView, LeftRail) to re-render — even though
// none of those components render the streaming text. The store change
// here is "deltas are no-ops at store level; only register/ended/error
// touch the store". These tests pin that contract so a future refactor
// doesn't silently put the global store back in the per-token hot path.

const runId = "run-1";

beforeEach(() => {
  useSession.setState({ active: {} });
});

function dispatch(e: RunEvent) {
  useSession.getState().apply(e);
}

describe("useSession.apply — streaming hot-path contract", () => {
  it("register puts a metadata-only ActiveRun in the map", () => {
    useSession.getState().register(runId, "knowledge-diagnostician", "Diagnose");
    const active = useSession.getState().active[runId];
    expect(active).toMatchObject({
      runId,
      skillId: "knowledge-diagnostician",
      skillLabel: "Diagnose",
      text: "",
    });
  });

  it("a `delta` event MUST NOT change the store object identity", () => {
    useSession.getState().register(runId, "skill", "Label");
    const before = useSession.getState().active;
    dispatch({ runId, kind: "delta", text: "hello " });
    dispatch({ runId, kind: "delta", text: "world" });
    const after = useSession.getState().active;
    // Identity-equal: zero re-renders for subscribers using default `===`.
    expect(after).toBe(before);
    expect(after[runId].text).toBe(""); // text stayed empty in the store
  });

  it("`thinking` and `tool` events also do not touch the store", () => {
    useSession.getState().register(runId, "skill", "Label");
    const before = useSession.getState().active;
    dispatch({ runId, kind: "thinking", text: "hmm" });
    dispatch({ runId, kind: "tool", name: "read", payload: {} });
    expect(useSession.getState().active).toBe(before);
  });

  it("`ended` commits the final text and marks the run done", () => {
    useSession.getState().register(runId, "skill", "Label");
    dispatch({ runId, kind: "delta", text: "ignored — never written to store" });
    dispatch({
      runId,
      kind: "ended",
      finalText: "the committed answer",
      tokens: { input: 100, output: 250 },
    });
    const run = useSession.getState().active[runId];
    expect(run.done).toBe(true);
    expect(run.tokens).toEqual({ input: 100, output: 250 });
    expect(run.text).toBe("the committed answer");
  });

  it("`error` records the message and stops the run", () => {
    useSession.getState().register(runId, "skill", "Label");
    dispatch({
      runId,
      kind: "error",
      message: "rate limited",
      retryable: true,
    });
    const run = useSession.getState().active[runId];
    expect(run.error).toBe("rate limited");
  });

  it("a `delta` for an unknown runId is silently ignored (no crash)", () => {
    expect(() =>
      dispatch({ runId: "nope", kind: "delta", text: "x" })
    ).not.toThrow();
    expect(useSession.getState().active).toEqual({});
  });

  it("a 2000-token storm produces ZERO store writes", () => {
    useSession.getState().register(runId, "skill", "Label");
    const before = useSession.getState().active;
    for (let i = 0; i < 2000; i++) {
      dispatch({ runId, kind: "delta", text: "x" });
    }
    expect(useSession.getState().active).toBe(before);
  });
});
