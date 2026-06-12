import React, { useEffect, useMemo, useState } from "react";
import {
  LayoutDashboard,
  Map,
  BookOpen,
  Dumbbell,
  Hammer,
  Stethoscope,
  ShieldCheck,
  Users,
  Library,
  Telescope,
  Network,
  Activity,
  Repeat,
  Bot,
  Settings,
  ArrowLeft,
  History,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { useSession } from "@/state/session";
import { useCourses } from "@/state/courses";
import { useLearning } from "@/state/learning";
import { useLessonUI } from "@/state/lessonUI";
import { useWorkspace } from "@/state/workspace";
import { cn } from "@/lib/cn";
import { dueCount as countDue } from "@/lib/srs";
import { MessagesSquare } from "lucide-react";

interface Props {
  view: string;
  setView: (v: string) => void;
  onBack: () => void;
  courseTitle: string;
}

type BadgeData = { value: string | number; tone: "muted" | "accent" } | null;

type Item = {
  id: string;
  label: string;
  icon: React.ReactNode;
  /** Structured so the collapsed rail can show the real count + tone, not a
   *  generic dot that discards both. */
  badge?: () => BadgeData;
};

type Section = { title: string; items: Item[] };

/**
 * Slim, always-present activity rail. Collapsed (52px) it shows icons with
 * hover tooltips; expanded it grows to show labels. Replaces the old fat
 * 18%-wide LeftRail so the content canvas can own the screen.
 */
export function ActivityRail({ view, setView, onBack, courseTitle }: Props) {
  const navExpanded = useWorkspace((s) => s.navExpanded);
  const toggleNav = useWorkspace((s) => s.toggleNav);

  const activeRunCount = useSession((s) =>
    Object.values(s.active).filter((r) => !r.done && !r.error).length
  );
  const { lessons, activeSlug } = useCourses();
  const plan = useLearning((s) => s.plan);
  const openSessionCount = useLessonUI((s) => s.openSessions.length);
  const [sessionsCount, setSessionsCount] = useState(0);
  const [dueCount, setDueCount] = useState(0);

  useEffect(() => {
    if (!activeSlug) {
      setSessionsCount(0);
      setDueCount(0);
      return;
    }
    let cancelled = false;
    const refresh = async () => {
      try {
        const [idx, raw] = await Promise.all([
          window.api.sessions.list(activeSlug),
          window.api.courses.readFile(activeSlug, "schedule.json"),
        ]);
        if (cancelled) return;
        setSessionsCount(idx.sessions.length);
        if (raw) {
          try {
            const parsed = JSON.parse(raw);
            setDueCount(countDue(parsed.cards ?? []));
          } catch {
            setDueCount(0);
          }
        }
      } catch {
        // ignore
      }
    };
    void refresh();
    const off = window.api.fs.onChange((ev) => {
      if (ev.path.includes("schedule.json") || ev.path.includes("/sessions/")) {
        void refresh();
      }
    });
    return () => {
      cancelled = true;
      off();
    };
  }, [activeSlug]);

  const taughtCount = lessons.filter((l) => l.hasContent).length;

  const sections: Section[] = useMemo(
    () => [
      {
        // The phase-agnostic "right now" surface plus any live session.
        title: "Now",
        items: [
          {
            id: "overview",
            label: "Today",
            icon: <LayoutDashboard size={16} />,
            badge: () =>
              plan?.budget
                ? { value: `${plan.budget.plannedMinutes}m`, tone: "muted" }
                : null,
          },
          // Live sessions get their own home in the rail so a started Socratic /
          // Feynman / recall session is a navigable section, not a floating
          // overlay. Only present while at least one pane is open.
          ...(openSessionCount > 0
            ? [
                {
                  id: "session",
                  label: openSessionCount > 1 ? "Sessions" : "Session",
                  icon: <MessagesSquare size={16} />,
                  badge: () => ({ value: openSessionCount, tone: "accent" as const }),
                },
              ]
            : []),
        ],
      },
      {
        // PLAN — orient before learning: map the terrain, gather sources, scan
        // the frontier, and calibrate with a diagnostic.
        title: "Plan",
        items: [
          { id: "curriculum", label: "Curriculum", icon: <Map size={16} /> },
          { id: "sources", label: "Sources", icon: <Library size={16} /> },
          { id: "frontier", label: "Frontier", icon: <Telescope size={16} /> },
          { id: "diagnose", label: "Diagnose", icon: <Stethoscope size={16} /> },
        ],
      },
      {
        // LEARN — absorb: read lessons, build the mental-model graph.
        title: "Learn",
        items: [
          {
            id: "lessons",
            label: "Lessons",
            icon: <BookOpen size={16} />,
            badge: () => (taughtCount > 0 ? { value: taughtCount, tone: "muted" } : null),
          },
          { id: "models", label: "Mental models", icon: <Network size={16} /> },
        ],
      },
      {
        // PRACTICE — apply & prove: drills, projects, verification, mentors.
        title: "Practice",
        items: [
          { id: "exercises", label: "Exercises", icon: <Dumbbell size={16} /> },
          { id: "projects", label: "Projects", icon: <Hammer size={16} /> },
          { id: "verify", label: "Verify", icon: <ShieldCheck size={16} /> },
          { id: "mentor", label: "Mentor", icon: <Users size={16} /> },
        ],
      },
      {
        // RETAIN — fight forgetting: spaced repetition.
        title: "Retain",
        items: [
          {
            id: "review",
            label: "Spaced Repetition",
            icon: <Repeat size={16} />,
            badge: () => (dueCount > 0 ? { value: dueCount, tone: "accent" } : null),
          },
        ],
      },
      {
        // REFLECT — look back: progress, journal, and session history.
        title: "Reflect",
        items: [
          { id: "progress", label: "Progress", icon: <Activity size={16} /> },
          {
            id: "history",
            label: "History",
            icon: <History size={16} />,
            badge: () =>
              sessionsCount > 0 ? { value: sessionsCount, tone: "muted" } : null,
          },
        ],
      },
      {
        // Course-level utilities.
        title: "Course",
        items: [
          {
            id: "agents",
            label: "Agents",
            icon: <Bot size={16} />,
            badge: () =>
              activeRunCount > 0 ? { value: activeRunCount, tone: "accent" } : null,
          },
          { id: "settings", label: "Settings", icon: <Settings size={16} /> },
        ],
      },
    ],
    [activeRunCount, plan?.budget, dueCount, taughtCount, sessionsCount, openSessionCount]
  );

  const width = navExpanded ? "w-[224px]" : "w-[56px]";

  return (
    <div
      className={cn(
        "h-full surface-panel-quiet border-y-0 border-l-0 flex flex-col transition-[width] duration-150",
        width
      )}
    >
      {/* Header: home / course title */}
      <button
        onClick={onBack}
        aria-label="Back to all courses"
        className={cn(
          "h-14 flex items-center text-text-secondary hover:text-text-primary border-b border-border-subtle shrink-0 transition-colors",
          navExpanded ? "px-3.5 gap-2.5 justify-start" : "justify-center"
        )}
        title="Back to all courses"
      >
        <ArrowLeft size={16} />
        {navExpanded && (
          <span className="text-[12.5px] truncate font-medium tracking-[-0.01em]">{courseTitle}</span>
        )}
      </button>

      <nav className="flex-1 overflow-y-auto overflow-x-hidden py-2" aria-label="Primary">
        {sections.map((s, sIdx) => (
          <div key={s.title} className={sIdx > 0 ? "mt-2" : ""} role="group" aria-label={s.title}>
            {navExpanded ? (
              <div className="px-3.5 pt-2 pb-1 text-[9.5px] uppercase tracking-[0.18em] text-text-muted">
                {s.title}
              </div>
            ) : (
              sIdx > 0 && <div className="mx-3 my-2 border-t border-border-subtle" />
            )}
            {s.items.map((i) => {
              const active = view === i.id;
              const badge = i.badge?.() ?? null;
              return (
                <button
                  key={i.id}
                  onClick={() => setView(i.id)}
                  aria-current={active ? "page" : undefined}
                  aria-label={i.label}
                  title={navExpanded ? undefined : i.label}
                  className={cn(
                    "group relative w-full flex items-center text-text-secondary hover:text-text-primary transition-[background-color,color] duration-100",
                    navExpanded ? "h-9 px-2.5 gap-2.5" : "h-10 justify-center",
                    active && "text-text-primary"
                  )}
                >
                  <span
                    className={cn(
                      "absolute left-0 top-1/2 -translate-y-1/2 w-[2px] rounded-r bg-accent transition-[height,opacity]",
                      active ? "h-6 opacity-100" : "h-0 opacity-0"
                    )}
                  />
                  <span
                    className={cn(
                      "relative inline-flex items-center justify-center rounded-lg",
                      navExpanded ? "h-7 w-7" : "h-9 w-9",
                      active ? "bg-accent/10 text-accent" : "group-hover:bg-bg-subtle/80"
                    )}
                  >
                    {i.icon}
                    {/* Collapsed: a compact numeric badge that preserves the
                        real count + tone instead of a generic accent dot. */}
                    {!navExpanded && badge && (
                      <span className="absolute -top-1 -right-1.5">
                        <MiniBadge value={badge.value} tone={badge.tone} />
                      </span>
                    )}
                  </span>
                  {navExpanded && (
                    <>
                      <span className="flex-1 text-left text-[12.5px]">{i.label}</span>
                      {badge && <Pill tone={badge.tone}>{badge.value}</Pill>}
                    </>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Footer: collapse toggle */}
      <button
        onClick={toggleNav}
        aria-label={navExpanded ? "Collapse navigation" : "Expand navigation"}
        aria-expanded={navExpanded}
        className={cn(
          "h-10 flex items-center text-text-muted hover:text-text-primary border-t border-border-subtle shrink-0 transition-colors",
          navExpanded ? "px-3.5 gap-2 justify-start" : "justify-center"
        )}
        title={navExpanded ? "Collapse navigation" : "Expand navigation"}
      >
        {navExpanded ? <PanelLeftClose size={16} /> : <PanelLeftOpen size={16} />}
        {navExpanded && <span className="text-[11.5px]">Collapse</span>}
      </button>
    </div>
  );
}

function Pill({ children, tone }: { children: React.ReactNode; tone: "muted" | "accent" }) {
  return (
    <span
      className={cn(
        "inline-flex items-center justify-center min-w-[16px] h-4 px-1 rounded-full text-[10px] font-semibold tabular-nums",
        tone === "accent"
          ? "bg-accent text-bg-canvas"
          : "bg-bg-canvas text-text-muted border border-border-subtle"
      )}
    >
      {children}
    </span>
  );
}

/** Collapsed-rail badge: shows the count (clamped to 99+) with the same tone
 *  the expanded Pill would use, ringed so it reads against the icon. */
function MiniBadge({
  value,
  tone,
}: {
  value: string | number;
  tone: "muted" | "accent";
}) {
  const text =
    typeof value === "number" && value > 99 ? "99+" : String(value);
  return (
    <span
      className={cn(
        "inline-flex items-center justify-center min-w-[14px] h-[14px] px-1 rounded-full text-[9px] font-semibold tabular-nums ring-2 ring-bg-surface leading-none",
        tone === "accent"
          ? "bg-accent text-bg-canvas"
          : "bg-bg-canvas text-text-muted border border-border-subtle"
      )}
    >
      {text}
    </span>
  );
}
