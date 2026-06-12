import React, { useEffect, useState } from "react";
import { useSession } from "@/state/session";
import { useCourses } from "@/state/courses";
import { useUI } from "@/state/ui";
import { Loader2, X, Bot, Focus, Zap, ShieldCheck } from "lucide-react";
import { formatDuration } from "@/lib/time";
import { skillColorClasses } from "@/lib/skills";

function gotoAgents() {
  window.dispatchEvent(
    new CustomEvent("learner:goto", { detail: { view: "agents" } })
  );
}

export function StatusBar() {
  const activeMap = useSession((s) => s.active);
  const { activeCourse } = useCourses();
  const focusMode = useUI((s) => s.focusMode);
  const setFocusMode = useUI((s) => s.setFocusMode);
  const models = useUI((s) => s.models);
  const prefs = useUI((s) => s.prefs);
  const setPrefs = useUI((s) => s.setPrefs);
  const confirmRuns = prefs?.confirmRuns !== false;
  const toggleConfirmRuns = () => {
    if (!prefs) return;
    const next = { ...prefs, confirmRuns: !confirmRuns };
    setPrefs(next);
    void window.api.app.setPrefs(next);
  };
  const activeRuns = React.useMemo(
    () => Object.values(activeMap).filter((r) => !r.done && !r.error),
    [activeMap]
  );
  const running = activeRuns[0];

  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (!running) return;
    setElapsed(Date.now() - running.startedAt);
    const t = window.setInterval(() => {
      setElapsed(Date.now() - running.startedAt);
    }, 1000);
    return () => window.clearInterval(t);
  }, [running?.runId, running?.startedAt]);

  // Health dot: green = healthy run in progress or recent success; yellow =
  // recent error within 60s; red = an active run is in error state right now.
  const health = React.useMemo<{
    color: "green" | "yellow" | "red";
    title: string;
  }>(() => {
    const all = Object.values(activeMap);
    const anyError = all.find((r) => r.error);
    if (anyError) return { color: "red", title: `Error: ${anyError.error}` };
    const recentEnd = all
      .filter((r) => r.done && (r as any).endedAt)
      .sort((a, b) => ((b as any).endedAt ?? 0) - ((a as any).endedAt ?? 0))[0];
    if (recentEnd) {
      const ms = Date.now() - ((recentEnd as any).endedAt ?? 0);
      if (ms < 60_000) return { color: "green", title: "Recent run completed" };
    }
    return running
      ? { color: "green", title: "Run in progress" }
      : { color: "green", title: "Idle and ready" };
  }, [activeMap, running]);

  const runColor = skillColorClasses(running?.skillId);
  const activeModelLabel = activeCourse
    ? models.find((model) => model.id === activeCourse.defaultModel.id)?.label ?? "Default model"
    : null;

  return (
    <div className="hairline-top h-8 border-t border-border-subtle bg-bg-surface/85 flex items-center px-3 text-[11px] text-text-muted gap-3">
      <button
        onClick={gotoAgents}
        title={`Agent health — ${health.title}. Click to open Agents.`}
        className="inline-flex min-h-6 min-w-6 items-center justify-center rounded-md hover:bg-bg-subtle"
        aria-label={`Agent health: ${health.color}`}
      >
        <span
          className={
            "inline-block w-2 h-2 rounded-full " +
            (health.color === "green"
              ? "bg-success"
              : health.color === "yellow"
                ? "bg-warning"
                : "bg-danger animate-pulse")
          }
        />
      </button>
      {running ? (
        <div className={`flex items-center gap-1.5 tabular ${runColor.text}`}>
          <Loader2 size={11} className="animate-spin" />
          <button
            onClick={gotoAgents}
            className="rounded px-1 py-0.5 hover:bg-bg-subtle hover:text-text-primary"
            title="Open Agents tab"
          >
            {running.skillLabel}
            {activeRuns.length > 1 ? ` +${activeRuns.length - 1}` : ""}
          </button>
          <span className="text-text-muted tabular-nums" title="Elapsed time">
            {formatDuration(elapsed)}
          </span>
          <button
            onClick={() => window.api.run.cancel(running.runId)}
            className="ml-1 inline-flex min-h-6 min-w-6 items-center justify-center rounded-md text-text-muted hover:bg-danger/10 hover:text-danger"
            title="Cancel run"
            aria-label="Cancel current run"
          >
            <X size={11} />
          </button>
        </div>
      ) : (
        <button
          onClick={gotoAgents}
          className="flex min-h-6 items-center gap-1.5 rounded-md px-1.5 hover:bg-bg-subtle hover:text-text-primary"
          title="Open Agents tab"
        >
          <Bot size={11} />
          <span>Idle</span>
        </button>
      )}
      <span className="flex-1" />
      <button
        onClick={toggleConfirmRuns}
        className={
          "inline-flex min-h-6 items-center gap-1 rounded-md px-1.5 hover:bg-bg-subtle hover:text-text-primary " +
          (confirmRuns ? "" : "text-accent")
        }
        title={
          confirmRuns
            ? "Run confirmation on — every AI run asks first. Click for one-click runs."
            : "One-click runs on — AI runs fire immediately. Click to require confirmation."
        }
      >
        {confirmRuns ? <ShieldCheck size={11} /> : <Zap size={11} />}
        {confirmRuns ? "Confirm" : "1-click"}
      </button>
      <button
        onClick={() => setFocusMode(!focusMode)}
        className={
          "inline-flex min-h-6 items-center gap-1 rounded-md px-1.5 hover:bg-bg-subtle hover:text-text-primary " +
          (focusMode ? "text-accent" : "")
        }
        title={focusMode ? "Exit focus mode (rails hidden)" : "Enter focus mode (hide rails)"}
      >
        <Focus size={11} /> {focusMode ? "Focus on" : "Focus"}
      </button>
      {activeModelLabel && (
        <span className="rounded-md border border-border-subtle bg-bg-subtle/70 px-1.5 py-0.5" title="Default model for this course">
          {activeModelLabel}
        </span>
      )}
    </div>
  );
}
