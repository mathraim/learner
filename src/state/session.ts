import { create } from "zustand";
import type { RunEvent } from "../../electron/ipc/channels";

export interface ActiveRun {
  runId: string;
  skillId: string;
  skillLabel: string;
  startedAt: number;
  text: string;
  tokens?: { input: number; output: number };
  done?: boolean;
  error?: string;
}

interface SessionState {
  active: Record<string, ActiveRun>;
  apply: (e: RunEvent, meta?: { skillId?: string; skillLabel?: string }) => void;
  register: (runId: string, skillId: string, skillLabel: string) => void;
  remove: (runId: string) => void;
}

export const useSession = create<SessionState>((set) => ({
  active: {},
  register(runId, skillId, skillLabel) {
    set((s) => ({
      active: {
        ...s.active,
        [runId]: { runId, skillId, skillLabel, startedAt: Date.now(), text: "" },
      },
    }));
  },
  remove(runId) {
    set((s) => {
      const next = { ...s.active };
      delete next[runId];
      return { active: next };
    });
  },
  apply(e) {
    // Hot-path optimization: streaming text deltas DO NOT touch the global
    // store. Components that care about live text (SessionView) maintain
    // their own local copy via the IPC subscription. Components that only
    // care about run metadata (StatusBar / LeftRail / AgentsView) subscribe
    // to `active` and would otherwise re-render at delta frequency for
    // information they don't even render. We commit the final text once on
    // `ended` so post-run consumers (transcript export, history) still see
    // the full payload.
    if (e.kind === "delta" || e.kind === "thinking" || e.kind === "tool") {
      return;
    }
    set((s) => {
      const cur = s.active[e.runId];
      if (!cur) return s;
      const next = { ...cur };
      if (e.kind === "ended") {
        next.done = true;
        next.tokens = e.tokens;
        if (e.finalText) next.text = e.finalText;
      }
      if (e.kind === "error") next.error = e.message;
      return { active: { ...s.active, [e.runId]: next } };
    });
  },
}));
