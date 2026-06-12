import { useEffect } from "react";
import { useSession } from "@/state/session";
import { useUI } from "@/state/ui";
import { useLearning } from "@/state/learning";
import { skillById } from "@/lib/skills";
import type { ModelSelection } from "../../electron/fs/schemas";

export function useCursorAgentBridge() {
  const apply = useSession((s) => s.apply);
  const pushToast = useUI((s) => s.pushToast);
  useEffect(() => {
    if (typeof window === "undefined" || !(window as unknown as { api?: unknown }).api) {
      console.warn("[useCursorAgentBridge] window.api not available; skipping");
      return;
    }
    // Scope the IPC subscription to the effect lifetime. The previous version
    // used a module-level flag that never unsubscribed, so Vite HMR (and
    // any future StrictMode double-mount) would stack stale listeners on
    // `ipcRenderer` and double-fire toasts / orchestrator advances.
    const off = window.api.run.onEvent((e) => {
      // Skip the zustand round-trip for high-frequency, no-op events so
      // we don't even touch the store at delta cadence. `apply` already
      // ignores these, but bailing in the bridge saves the function call
      // and any future selectors that might fire on identity-equal sets.
      if (e.kind !== "delta" && e.kind !== "thinking" && e.kind !== "tool") {
        apply(e);
      }
      if (e.kind === "error") {
        pushToast({
          kind: "error",
          title: "Run error",
          body: e.message,
          debug: JSON.stringify(e, null, 2),
        });
      }
      if (e.kind === "ended") {
        const run = useSession.getState().active[e.runId];
        const skillId = run?.skillId;
        if (skillId) {
          // Tell the orchestrator a run finished so it can log + advance.
          void useLearning.getState().onRunEnded(e.runId, skillId);
        }
      }
    });
    return off;
  }, [apply, pushToast]);
}

export async function launchSkill(opts: {
  courseSlug: string;
  skillId: string;
  prompt: string;
  model: ModelSelection;
}): Promise<void> {
  const skill = skillById(opts.skillId);
  const register = useSession.getState().register;
  // Generate a temp runId for the session record; the real one arrives in "started".
  try {
    const result = await window.api.run.skill({
      courseSlug: opts.courseSlug,
      skillId: opts.skillId,
      prompt: opts.prompt,
      model: opts.model,
    });
    register(result.runId, opts.skillId, skill?.label ?? opts.skillId);
  } catch {
    // Error toast is already raised by the bridge.
  }
}
