import React from "react";
import { useLessonUI } from "@/state/lessonUI";
import { skillById, skillColorClasses } from "@/lib/skills";
import { X } from "lucide-react";

/**
 * Tab strip rendered above SessionView when more than one pane is open.
 * Switching panes unmounts the previous SessionView (cancelling any
 * in-flight run) and mounts the next — its transcript is intact on disk.
 */
export function SessionTabs() {
  const openSessions = useLessonUI((s) => s.openSessions);
  const activeKey = useLessonUI((s) => s.activeSessionKey);
  const setActive = useLessonUI((s) => s.setActiveSessionKey);
  const close = useLessonUI((s) => s.closeSessionByKey);
  if (openSessions.length <= 1) return null;
  return (
    <div
      role="tablist"
      aria-label="Open sessions"
      className="hairline-top h-10 px-2.5 flex items-center gap-1.5 border-b border-border-subtle bg-bg-surface/85 overflow-x-auto"
    >
      {openSessions.map((s) => {
        const isActive = s.key === activeKey;
        const c = skillColorClasses(s.skillId);
        const label = skillById(s.skillId)?.label ?? s.skillId;
        return (
          <div
            key={s.key}
            className={
              "shrink-0 inline-flex items-center gap-1 h-7 pl-2.5 pr-1 rounded-lg border text-[11.5px] transition-[background-color,border-color,color] " +
              (isActive
                ? `${c.bg} ${c.text} ${c.border}`
                : "border-border-subtle text-text-muted hover:text-text-primary hover:bg-bg-subtle/80")
            }
          >
            <button
              role="tab"
              aria-selected={isActive}
              tabIndex={isActive ? 0 : -1}
              onClick={() => setActive(s.key)}
              onKeyDown={(event) => {
                if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
                event.preventDefault();
                const index = openSessions.findIndex((session) => session.key === s.key);
                const delta = event.key === "ArrowRight" ? 1 : -1;
                const next = openSessions[(index + delta + openSessions.length) % openSessions.length];
                if (next) setActive(next.key);
              }}
              className="inline-flex min-h-6 items-center gap-1.5 truncate max-w-[170px]"
              title={label}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${c.dot}`} />
              <span className="truncate">{label}</span>
            </button>
            <button
              onClick={() => close(s.key)}
              className="ml-1 inline-flex min-h-6 min-w-6 items-center justify-center rounded-md text-text-muted hover:bg-danger/10 hover:text-danger"
              title="Close session pane"
              aria-label={`Close ${label} session`}
            >
              <X size={10} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
