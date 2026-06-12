import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useCourses } from "@/state/courses";
import { useUI } from "@/state/ui";
import { useWorkspace } from "@/state/workspace";
import { useLearning } from "@/state/learning";
import { useLessonUI } from "@/state/lessonUI";
import { useSession } from "@/state/session";
import { useSessions } from "@/state/sessions";
import { useSrs } from "@/state/srs";
import { Button } from "../ui/Button";
import { Md } from "../ui/Md";
import { RunConfirm } from "../RunConfirm";
import { SKILLS, skillColorClasses } from "@/lib/skills";
import {
  SKILL_RELATIONS,
  ARTIFACTS,
  producersOf,
  consumersOf,
  type ArtifactKey,
} from "@/lib/relations";
import { cn } from "@/lib/cn";
import { buildPrompt, slug as slugify } from "@/lib/prompts";
import { launchSkill } from "@/hooks/useCursorAgent";
import { LessonReader } from "../LessonReader";
import { DiagnosticRunner } from "./DiagnosticRunner";
import {
  isDiagnosticFile,
  isDiagnosticRelatedFile,
  isMentorFile,
  isVerifyFile,
} from "@/lib/diagnostic";
import { formatRelative, timeOfDayGreeting } from "@/lib/time";
import { prepareCardText } from "@/lib/markdown";
import { celebrate } from "@/lib/milestone";
import {
  Folder,
  Trash2,
  ArrowRight,
  CheckCircle2,
  Clock,
  Sparkles,
  Zap,
  Lock,
  SkipForward,
  RotateCcw,
  Keyboard,
  History as HistoryIcon,
  BookOpen,
  Undo2,
  Pause,
  Pencil,
  X,
  Check,
  Library,
  Telescope,
  Network,
  Send,
  Loader2,
  Lightbulb,
  Target,
  AlertTriangle,
  Eye,
  Repeat,
  Dumbbell,
  Hammer,
  ClipboardCheck,
  TrendingUp,
  MessageSquare,
  Map as MapIcon,
} from "lucide-react";
import type { Schedule, SpacedRepetitionCard } from "../../../electron/fs/schemas";
import { applyGrade, dueCount, dueToday, previewIntervals, type Grade } from "@/lib/srs";
import {
  buildGraderPrompt,
  parseGradeReport,
  scoreToGrade,
  scoreBand,
  PERFECT_SCORE,
  type GradeReport,
} from "@/lib/grader";

/** One graded recall attempt within the active-recall loop. */
interface RecallAttempt {
  answer: string;
  report: GradeReport;
}
import ReactFlow, { Background, Controls, MiniMap } from "react-flow-renderer";
import type { OrchestratorStep, Phase, RungSummary, LoopStage } from "@/lib/orchestrator";

function useCtx() {
  const { activeCourse, activeSlug, lessons, currentLessonId } = useCourses();
  if (!activeCourse || !activeSlug) return null;
  const lesson = lessons.find((l) => l.id === currentLessonId);
  return {
    courseSlug: activeSlug,
    topic: activeCourse.topic,
    title: activeCourse.title,
    additionalContext: activeCourse.additionalContext,
    level: activeCourse.level,
    hoursPerWeek: activeCourse.hoursPerWeek,
    currentRung: activeCourse.currentRung,
    date: new Date().toISOString().slice(0, 10),
    lessonId: lesson?.id,
    lessonTitle: lesson?.title,
    rungSlug: slugify(activeCourse.currentRung),
    lessonSlug: lesson?.title ? slugify(lesson.title) : undefined,
  };
}

/**
 * Returns the file's content plus an honest `loading` sentinel. `loading` is
 * true until the first read resolves, so views can show a skeleton instead of
 * flashing their "nothing yet" empty state for a frame before content arrives.
 */
function useMarkdownDoc(rel: string): { content: string; loading: boolean } {
  const { activeSlug } = useCourses();
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!activeSlug) return;
    let mounted = true;
    setLoading(true);
    const load = () =>
      window.api.courses.readFile(activeSlug, rel).then((c) => {
        if (!mounted) return;
        setContent(c ?? "");
        setLoading(false);
      });
    load();
    const off = window.api.fs.onChange((ev) => {
      if (ev.path.endsWith(rel) || ev.path.endsWith(rel.replace(/\//g, "\\"))) load();
    });
    return () => {
      mounted = false;
      off();
    };
  }, [activeSlug, rel]);
  return { content, loading };
}

/** Back-compat string-only accessor used by JSON consumers. */
function useMarkdownFile(rel: string): string {
  return useMarkdownDoc(rel).content;
}

/** Lightweight prose skeleton shown while a long doc loads. */
function DocSkeleton() {
  return (
    <div className="max-w-3xl mx-auto animate-pulse space-y-3" aria-hidden>
      <div className="h-6 w-1/2 bg-bg-subtle rounded" />
      <div className="h-3 w-full bg-bg-subtle rounded" />
      <div className="h-3 w-11/12 bg-bg-subtle rounded" />
      <div className="h-3 w-4/5 bg-bg-subtle rounded" />
      <div className="h-3 w-full bg-bg-subtle rounded mt-5" />
      <div className="h-3 w-3/4 bg-bg-subtle rounded" />
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 *  Today — the orchestrator surface
 *
 *  This is the heart of the app: a single state-driven view that asks the
 *  orchestrator "what's next?" and renders that one action as a big
 *  decision card, with the queue below it. Every run-confirmation contract
 *  is preserved (no agent.send without an explicit Run click); the only
 *  thing the orchestrator automates is deciding *which* run to surface and
 *  optionally pre-opening the popover the moment the previous one ends.
 * ───────────────────────────────────────────────────────────────────────────── */

export function OverviewView() {
  const { activeCourse, activeSlug, reloadLessons, openLesson, refresh } = useCourses();
  const {
    plan,
    progress,
    status,
    error,
    recompute,
    acknowledgeGate,
    setAutoAdvance,
    skipStep,
    unskipAll,
    justCompletedAt,
  } = useLearning();
  const [showHelp, setShowHelp] = useState(false);

  // Recompute + fs subscription are owned by the Dashboard shell now, so the
  // plan stays fresh regardless of the active view. This view just renders it.

  const onAdvanceRung = React.useCallback(async () => {
    if (!activeCourse || !activeSlug) return;
    const curr = (await window.api.courses.readFile(activeSlug, "curriculum.md")) ?? "";
    const rungs = parseRungsClient(curr);
    const idx = rungs.findIndex(
      (r) => normalize(r) === normalize(activeCourse.currentRung)
    );
    const next = rungs[idx + 1];
    if (!next) return;
    await window.api.courses.update(activeSlug, { currentRung: next });
    await refresh();
    await reloadLessons();
    celebrate({ sound: useUI.getState().prefs?.soundOnMilestone ?? false });
  }, [activeCourse, activeSlug, refresh, reloadLessons]);

  const handleGateAck = React.useCallback(
    (stepId: string) => {
      if (stepId.startsWith("advance-")) {
        void onAdvanceRung().then(() => acknowledgeGate(stepId));
      } else if (stepId === "review-due") {
        void acknowledgeGate(stepId);
        window.dispatchEvent(
          new CustomEvent("learner:goto", { detail: { view: "review" } })
        );
      } else {
        void acknowledgeGate(stepId);
      }
    },
    [acknowledgeGate, onAdvanceRung]
  );

  // Global shortcuts for the Today surface.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      // Don't hijack typing in inputs / textareas / contenteditable
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      const step = plan?.current;
      if (!step) return;
      if (e.key === "Enter") {
        e.preventDefault();
        if (step.kind === "gate") {
          handleGateAck(step.id);
        } else {
          // Click the Run button via DOM
          document.getElementById("today-run-trigger")?.click();
        }
      } else if (e.key.toLowerCase() === "s" && step.optionalSkip !== false) {
        e.preventDefault();
        void skipStep(step.id);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [plan?.current, handleGateAck, skipStep]);

  if (!activeCourse || !activeSlug) return null;

  return (
    <div className="h-full overflow-auto">
      <TodayHeader
        autoAdvance={progress.autoAdvance}
        onToggleAutoAdvance={(v) => void setAutoAdvance(v)}
        onShowHelp={() => setShowHelp(true)}
      />
      <div className="max-w-4xl mx-auto px-6 py-7 space-y-6 md:px-8">
        <CourseHeadline />

        <DueBanner currentPhase={plan?.phase} />

        {/* Thin orientation strip, then the action — the protagonist sits up
            top so "what do I do now" never requires scrolling. */}
        {plan && plan.loop.length > 0 && <RungLoop loop={plan.loop} />}

        {status === "loading" && !plan ? (
          <OrchestratorSkeleton />
        ) : status === "error" ? (
          <OrchestratorError message={error} onRetry={() => void recompute()} />
        ) : plan?.current ? (
          <CurrentStepCard
            step={plan.current}
            justCompletedAt={justCompletedAt}
            autoAdvance={progress.autoAdvance}
            onGateAck={handleGateAck}
            onSkip={(reason) => void skipStep(plan.current!.id, reason)}
            onLessonOpen={(lessonId) => {
              openLesson(lessonId);
              window.dispatchEvent(
                new CustomEvent("learner:goto", { detail: { view: "lessons" } })
              );
            }}
          />
        ) : (
          <AllCaughtUp onRefresh={() => void recompute()} />
        )}

        {plan && plan.queue.length > 0 && (
          <QueueList steps={plan.queue} onSkip={(id) => void skipStep(id)} />
        )}

        {progress.skipped.length > 0 && (
          <button
            onClick={() => void unskipAll()}
            className="text-[12px] text-text-muted hover:text-accent inline-flex items-center gap-1.5"
          >
            <RotateCcw size={12} /> Restore {progress.skipped.length} skipped step
            {progress.skipped.length === 1 ? "" : "s"}
          </button>
        )}

        {/* Ambient context drops below the action. */}
        {plan && (
          <BudgetCard budget={plan.budget} weakSpots={plan.weakSpots} />
        )}

        {plan && plan.rungs.length > 0 && <RungLadder rungs={plan.rungs} />}

        <WeekStrip />

        <RecentActivity />
      </div>

      {showHelp && <HelpOverlay onClose={() => setShowHelp(false)} />}
    </div>
  );
}

/** Skeleton shown only on the very first orchestrator compute. */
function OrchestratorSkeleton() {
  return (
    <div
      className="rounded-xl border border-border bg-bg-surface p-5 animate-pulse"
      role="status"
      aria-label="Planning your next step"
    >
      <div className="h-3 w-24 bg-bg-subtle rounded mb-3" />
      <div className="h-5 w-2/3 bg-bg-subtle rounded mb-2" />
      <div className="h-3 w-full bg-bg-subtle rounded mb-1.5" />
      <div className="h-3 w-4/5 bg-bg-subtle rounded" />
    </div>
  );
}

/** Error state with a retry — replaces the old eternal "Loading…". */
function OrchestratorError({
  message,
  onRetry,
}: {
  message: string | null;
  onRetry: () => void;
}) {
  return (
    <div className="rounded-xl border border-danger/40 bg-danger/5 p-5">
      <div className="flex items-center gap-2 text-[13px] font-semibold text-danger">
        <AlertTriangle size={15} /> Couldn't plan your next step
      </div>
      <p className="mt-1.5 text-[12.5px] text-text-muted">
        {message || "Something went wrong while reading this course's progress."}
      </p>
      <Button className="mt-3" size="sm" onClick={onRetry}>
        <RotateCcw size={13} /> Try again
      </Button>
    </div>
  );
}

/** Honest "nothing queued" state — never a dead spinner. */
function AllCaughtUp({ onRefresh }: { onRefresh: () => void }) {
  return (
    <div className="surface-card rounded-2xl p-5 text-center">
      <CheckCircle2 size={22} className="mx-auto text-success" />
      <div className="mt-2 text-[14px] font-semibold">You're all caught up</div>
      <p className="mt-1 text-[12.5px] text-text-muted">
        No step is waiting right now. Start a review, explore a section, or
        check back after your next session.
      </p>
      <Button className="mt-3" size="sm" variant="ghost" onClick={onRefresh}>
        <RotateCcw size={13} /> Refresh
      </Button>
    </div>
  );
}

function TodayHeader({
  autoAdvance,
  onToggleAutoAdvance,
  onShowHelp,
}: {
  autoAdvance: boolean;
  onToggleAutoAdvance: (v: boolean) => void;
  onShowHelp: () => void;
}) {
  const { progress } = useLearning();
  const prefs = useUI((s) => s.prefs);
  const name = prefs?.name?.trim();
  const greeting = timeOfDayGreeting();
  const today = new Date().toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
  const { streak, todaySteps } = useMemo(
    () => computeStreakAndToday(progress.completedSteps),
    [progress.completedSteps]
  );
  return (
    <div className="hairline-top sticky top-0 z-10 flex min-h-14 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-border-subtle bg-bg-surface/85 px-6 py-2 backdrop-blur">
      <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
        <div className="text-[14px] font-medium tracking-[-0.02em] truncate text-text-primary">
          {greeting}{name ? `, ${name}` : ""}.
        </div>
        <div className="text-[12px] text-text-muted truncate">{today}</div>
        {streak > 0 && (
          <span
            className="text-[11px] inline-flex items-center gap-1 rounded-full bg-warning/10 px-2 py-0.5 text-warning tabular"
            title={`${streak}-day streak — keep it going`}
          >
            🔥 {streak}d
          </span>
        )}
        {todaySteps > 0 && (
          <span
            className="text-[11px] text-text-muted"
            title="Steps completed today"
          >
            {todaySteps} {todaySteps === 1 ? "step" : "steps"} today
          </span>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-4">
        <button
          onClick={onShowHelp}
          className="inline-flex min-h-8 items-center gap-1 rounded-lg px-2 text-[11px] text-text-muted hover:bg-bg-subtle hover:text-text-primary"
          title="Today shortcuts"
          aria-label="Open Today shortcuts"
        >
          <Keyboard size={12} /> ?
        </button>
        <label className="flex items-center gap-2 cursor-pointer select-none">
          <span className="text-[11px] uppercase tracking-wider text-text-muted">
            Auto-advance
          </span>
          <input
            type="checkbox"
            role="switch"
            checked={autoAdvance}
            onChange={(event) => onToggleAutoAdvance(event.currentTarget.checked)}
            className="peer sr-only"
            aria-label="Auto-advance"
          />
          <span
            aria-hidden="true"
            className={`relative inline-flex h-4 w-8 items-center rounded-full border transition-[background-color,border-color] peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent ${
              autoAdvance ? "border-accent bg-accent" : "border-border bg-bg-subtle"
            }`}
          >
            <span
              className={`ml-[2px] h-3 w-3 rounded-full bg-text-primary transition-transform ${
                autoAdvance ? "translate-x-4" : "translate-x-0"
              }`}
            />
          </span>
          <span className="text-[11px] text-text-muted w-12">
            {autoAdvance ? "On" : "Off"}
          </span>
        </label>
      </div>
    </div>
  );
}

function RungLadder({ rungs }: { rungs: RungSummary[] }) {
  return (
    <div>
      <div className="text-[11px] uppercase tracking-wider text-text-muted mb-2">
        Rung ladder
      </div>
      <div className="flex items-stretch gap-2 overflow-x-auto pb-1">
        {rungs.map((r) => {
          const pct =
            r.estimatedTotal === 0
              ? 0
              : Math.min(100, Math.round((r.verified / r.estimatedTotal) * 100));
          const tone = r.isCurrent
            ? "border-accent bg-accent/10"
            : r.isComplete
              ? "border-success/50 bg-success/5"
              : "border-border bg-bg-surface";
          return (
            <div
              key={r.name}
              className={`flex-1 min-w-[136px] border rounded-xl p-2.5 ${tone}`}
              title={`${r.verified} verified · ${r.taught} taught · ~${r.estimatedTotal} planned`}
            >
              <div className="text-[10px] uppercase tracking-wider text-text-muted truncate">
                {r.name}
              </div>
              <div className="mt-1.5 h-1 bg-bg-subtle rounded overflow-hidden">
                <div
                  className={`h-full ${
                    r.isComplete ? "bg-success" : "bg-accent"
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="text-[10px] text-text-muted mt-1">
                {r.verified}/{r.taught}/{r.estimatedTotal}
                {r.isCurrent && <span className="text-accent ml-1">• now</span>}
                {r.isComplete && <span className="text-success ml-1">• done</span>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function BudgetCard({
  budget,
  weakSpots = 0,
}: {
  budget: { plannedMinutes: number; dailyBudgetMinutes: number };
  weakSpots?: number;
}) {
  const pct = Math.min(
    200,
    Math.round((budget.plannedMinutes / Math.max(1, budget.dailyBudgetMinutes)) * 100)
  );
  const over = pct > 100;
  const gotoProgress = () =>
    window.dispatchEvent(
      new CustomEvent("learner:goto", { detail: { view: "progress" } })
    );
  return (
    <div className="surface-card flex flex-col items-start gap-3 rounded-2xl px-3.5 py-3 text-[12px] text-text-secondary sm:flex-row sm:items-center">
      <div className="flex min-w-0 items-center gap-2">
        <Clock size={13} className="shrink-0 text-text-muted" />
        <span className="min-w-0">
          Today's queue: <span className="text-text-primary">{budget.plannedMinutes} min</span>{" "}
          vs daily budget{" "}
          <span className="text-text-primary">{budget.dailyBudgetMinutes} min</span>
        </span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-bg-subtle sm:ml-2 sm:flex-1">
        <div
          className={`h-full ${over ? "bg-warning" : "bg-accent"}`}
          style={{ width: `${Math.min(100, pct)}%` }}
        />
      </div>
      <span
        className={`text-[11px] ${over ? "text-warning" : "text-text-muted"} w-10 text-right tabular`}
      >
        {pct}%
      </span>
      {weakSpots > 0 && (
        <button
          onClick={gotoProgress}
          title="Open weak spots — your drills are biased toward clearing these"
          className="inline-flex min-h-7 items-center gap-1 rounded-lg px-2 text-[11px] text-warning hover:bg-warning/10"
        >
          <AlertTriangle size={12} /> {weakSpots} weak spot{weakSpots === 1 ? "" : "s"}
        </button>
      )}
    </div>
  );
}

function HelpOverlay({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="today-shortcuts-title"
        className="surface-panel rounded-2xl p-6 w-[420px] max-w-[calc(100vw-32px)]"
      >
        <div id="today-shortcuts-title" className="text-[14px] font-semibold mb-3">Today shortcuts</div>
        <ul className="space-y-1.5 text-[13px]">
          <li>
            <kbd className="px-1.5 py-0.5 bg-bg-subtle border border-border rounded text-[11px]">
              Enter
            </kbd>{" "}
            <span className="text-text-secondary">Run / acknowledge current step</span>
          </li>
          <li>
            <kbd className="px-1.5 py-0.5 bg-bg-subtle border border-border rounded text-[11px]">
              S
            </kbd>{" "}
            <span className="text-text-secondary">Skip current step</span>
          </li>
          <li>
            <kbd className="px-1.5 py-0.5 bg-bg-subtle border border-border rounded text-[11px]">
              Esc
            </kbd>{" "}
            <span className="text-text-secondary">Close this help</span>
          </li>
        </ul>
        <div className="mt-4 text-[11px] text-text-muted">
          Auto-advance, when enabled, pre-opens the next run's confirmation popover the
          moment the previous run ends. You still click Run.
        </div>
        <div className="mt-4 text-right">
          <button
            onClick={onClose}
            className="inline-flex min-h-8 items-center rounded-lg px-2 text-[12px] text-text-muted hover:bg-bg-subtle hover:text-accent"
            aria-label="Close Today shortcuts"
          >
            Close (Esc)
          </button>
        </div>
      </div>
    </div>
  );
}

function CourseHeadline() {
  const { activeCourse, lessons } = useCourses();
  const { progress } = useLearning();
  if (!activeCourse) return null;
  const verified = lessons.filter((l) => l.verifiedAt).length;
  const taught = lessons.filter((l) => l.hasContent).length;
  const stepsRun = progress.completedSteps.length;
  return (
    <div>
      <div className="text-[10px] uppercase tracking-[0.22em] text-accent">
        {activeCourse.currentRung}
      </div>
      <h1 className="text-3xl font-medium tracking-[-0.045em] mt-2 text-text-primary text-balance md:text-4xl">{activeCourse.title}</h1>
      <div className="mt-2 text-[13px] text-text-secondary">
        {activeCourse.topic} · {activeCourse.hoursPerWeek}h/week · {activeCourse.level}
      </div>
      <div className="flex items-center gap-4 mt-4 text-[11px] text-text-muted tabular">
        <Stat icon={<CheckCircle2 size={12} />} label={`${verified} verified`} />
        <Stat icon={<Sparkles size={12} />} label={`${taught} taught`} />
        <Stat icon={<Zap size={12} />} label={`${stepsRun} steps logged`} />
      </div>
    </div>
  );
}

function Stat({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <span className="inline-flex items-center gap-1">
      {icon} {label}
    </span>
  );
}

function CurrentStepCard({
  step,
  justCompletedAt,
  autoAdvance,
  onGateAck,
  onSkip,
  onLessonOpen,
}: {
  step: OrchestratorStep;
  justCompletedAt: number;
  autoAdvance: boolean;
  onGateAck: (stepId: string) => void;
  onSkip: (reason?: string) => void;
  onLessonOpen: (lessonId: string) => void;
}) {
  const { activeSlug } = useCourses();
  const { noteSessionStarted } = useLearning();
  const [flash, setFlash] = useState(false);
  const autoTriggerRef = React.useRef<HTMLButtonElement>(null);

  // Is a run for this step's skill currently in flight? Surfaces inline
  // progress for background steps (retain / models / critique) whose only
  // other cue is the status bar.
  const running = useSession((s) =>
    step.kind === "agent" && step.skillId
      ? Object.values(s.active).some(
          (r) => r.skillId === step.skillId && !r.done && !r.error
        )
      : false
  );
  const runError = useSession((s) => {
    if (step.kind !== "agent" || !step.skillId) return null;
    const errored = Object.values(s.active)
      .filter((r) => r.skillId === step.skillId && r.error)
      .sort((a, b) => b.startedAt - a.startedAt)[0];
    return errored?.error ?? null;
  });

  useEffect(() => {
    if (!justCompletedAt) return;
    setFlash(true);
    const t = setTimeout(() => setFlash(false), 1200);
    return () => clearTimeout(t);
  }, [justCompletedAt, step.id]);

  // Auto-advance: when a step has just been completed and the *new* current
  // step is an agent step, programmatically open its confirmation popover.
  useEffect(() => {
    if (!autoAdvance || !justCompletedAt) return;
    if (step.kind !== "agent") return;
    const t = setTimeout(() => autoTriggerRef.current?.click(), 350);
    return () => clearTimeout(t);
  }, [autoAdvance, justCompletedAt, step.id, step.kind]);

  if (!activeSlug) return null;

  const phaseLabel = phaseLabels[step.phase] ?? step.phase;
  const phaseTone = phaseTones[step.phase] ?? "bg-bg-subtle text-text-secondary";

  // Lesson context shortcut: read-* gates point to a lesson; offer "Open lesson".
  const lessonIdMatch = step.id.match(/^read-(.+)$/);

  return (
    <div
      className={`relative surface-panel rounded-2xl p-6 transition-[border-color,box-shadow] ${
        flash
          ? "border-accent shadow-[0_0_0_3px_rgba(92,124,255,0.15)]"
          : "border-border-subtle"
      }`}
    >
      <div className="flex items-center justify-between mb-3">
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] uppercase tracking-[0.18em] ${phaseTone}`}
        >
          {step.kind === "gate" ? <Lock size={10} /> : <PhaseIcon phase={step.phase} size={10} />}
          {phaseLabel}
        </span>
        {step.estimate && (
          <span className="inline-flex items-center gap-1 text-[11px] text-text-muted tabular">
            <Clock size={11} /> {step.estimate}
          </span>
        )}
      </div>

      <h2 className="text-[22px] font-medium tracking-[-0.035em] mb-2 leading-tight text-text-primary text-balance">{step.title}</h2>
      <p className="text-[13px] text-text-secondary leading-relaxed mb-3">
        {step.rationale}
      </p>

      {step.kind === "agent" && step.skillId && (
        <StepRelations skillId={step.skillId} />
      )}

      {step.gateBody && (
        <div className="text-[12px] text-text-muted bg-bg-subtle/70 border border-border-subtle rounded-xl p-3 mb-4 whitespace-pre-line leading-relaxed">
          {step.gateBody}
        </div>
      )}

      {runError && !running && (
        <div className="flex items-start gap-2 text-[12px] text-danger bg-danger/5 border border-danger/30 rounded p-2.5 mb-4 leading-relaxed">
          <AlertTriangle size={13} className="mt-0.5 shrink-0" />
          <span>
            Last run failed: {runError}. Press Run to try again, or check the Agents tab.
          </span>
        </div>
      )}

      <div className="flex items-center gap-3 flex-wrap">
        {step.kind === "agent" && step.skillId && step.prompt && step.model && (
          <RunConfirm
            skillId={step.skillId}
            prompt={step.prompt}
            outputTarget={step.outputTarget ?? ""}
            defaultModel={step.model}
            label={SKILLS[step.skillId]?.label ?? step.skillId}
            onConfirm={async (model, finalPrompt) => {
              const skill = SKILLS[step.skillId!];
              if (skill?.isSession && !step.forceBackground) {
                noteSessionStarted(step);
                useLessonUI.getState().startSession({
                  skillId: step.skillId!,
                  courseSlug: activeSlug,
                  model,
                  openingPrompt: finalPrompt,
                });
              } else {
                await launchSkill({
                  courseSlug: activeSlug,
                  skillId: step.skillId!,
                  prompt: finalPrompt,
                  model,
                });
              }
            }}
          >
            {(open) => (
              <button
                id="today-run-trigger"
                ref={autoTriggerRef}
                onClick={open}
                disabled={running}
            className={cn(
                  "inline-flex items-center gap-2 min-h-10 px-4 rounded-lg text-[13px] font-medium transition-[background-color,transform] active:scale-[0.96]",
                  running
                    ? "bg-bg-subtle text-text-muted cursor-default"
                    : "bg-accent text-bg-canvas hover:bg-accent/90"
                )}
              >
                {running ? (
                  <>
                    <Loader2 size={14} className="animate-spin" /> Running…
                  </>
                ) : (
                  <>
                    Run this step <ArrowRight size={14} />
                  </>
                )}
              </button>
            )}
          </RunConfirm>
        )}

        {step.kind === "gate" && (
          <button
            id="today-run-trigger"
            onClick={() => onGateAck(step.id)}
            className="inline-flex items-center gap-2 min-h-10 px-4 rounded-lg bg-accent text-white text-[13px] font-medium hover:bg-accent/90 active:scale-[0.96] transition-[background-color,transform]"
          >
            {step.gateLabel ?? "Continue"} <ArrowRight size={14} />
          </button>
        )}

        {lessonIdMatch && (
          <button
            onClick={() => onLessonOpen(lessonIdMatch[1])}
            className="min-h-10 px-3 rounded-lg border border-border-subtle text-text-secondary text-[12px] hover:text-text-primary hover:border-accent"
          >
            Open lesson →
          </button>
        )}

        {step.optionalSkip !== false && <SkipControl onSkip={onSkip} />}

        <span className="text-[11px] text-text-muted ml-auto">
          {autoAdvance
            ? "Auto-advance on · next step opens automatically"
            : "Enter to run · S to skip · ? for help"}
        </span>
      </div>
    </div>
  );
}

/**
 * Skip affordance for the current step that optionally captures *why* before
 * skipping. One click reveals an inline reason field — the learner can type a
 * reason (recorded for honest review) or just confirm. Keyboard `S` still skips
 * instantly without a reason for speed.
 */
function SkipControl({ onSkip }: { onSkip: (reason?: string) => void }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        title="Skip this step (S to skip instantly)"
        className="min-h-10 px-3 rounded-lg border border-border-subtle text-text-muted text-[12px] hover:text-warning hover:border-warning inline-flex items-center gap-1.5"
      >
        <SkipForward size={12} /> Skip
      </button>
    );
  }
  const confirm = () => {
    onSkip(reason);
    setOpen(false);
    setReason("");
  };
  return (
    <div className="inline-flex items-center gap-1.5 min-h-10 px-2 rounded-lg border border-warning/60 bg-warning/5">
      <input
        autoFocus
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            confirm();
          } else if (e.key === "Escape") {
            setOpen(false);
            setReason("");
          }
        }}
        placeholder="Why skip? (optional)"
        aria-label="Reason for skipping (optional)"
        className="w-44 bg-transparent text-[12px] outline-none placeholder:text-text-muted"
      />
      <button
        onClick={confirm}
        className="text-[12px] text-warning hover:underline inline-flex items-center gap-1"
      >
        <SkipForward size={12} /> Skip
      </button>
      <button
        onClick={() => {
          setOpen(false);
          setReason("");
        }}
        className="text-[12px] text-text-muted hover:text-text-primary"
      >
        Cancel
      </button>
    </div>
  );
}

function QueueList({
  steps,
  onSkip,
}: {
  steps: OrchestratorStep[];
  onSkip: (stepId: string) => void;
}) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-[0.18em] text-text-muted mb-2">
        Up next
      </div>
      <ol className="space-y-1.5">
        {steps.map((s, i) => (
          <li
            key={s.id}
            className="group flex items-center gap-3 surface-card rounded-xl px-3 py-2.5"
          >
            <span className="text-[11px] text-text-muted w-5 text-right">{i + 2}.</span>
            <span
              className={cn(
                "inline-flex items-center justify-center w-5 h-5 rounded",
                s.kind === "gate"
                  ? "text-warning bg-warning/10"
                  : "text-text-muted bg-bg-subtle"
              )}
            >
              {s.kind === "gate" ? <Lock size={11} /> : <PhaseIcon phase={s.phase} size={11} />}
            </span>
            <span className="text-[12.5px] text-text-secondary flex-1 truncate" title={s.rationale}>
              {s.title}
            </span>
            {s.minutes != null && (
              <span className="text-[10px] text-text-muted">{s.minutes}m</span>
            )}
            <span className="text-[10px] uppercase tracking-wider text-text-muted">
              {phaseLabels[s.phase] ?? s.phase}
            </span>
            {s.optionalSkip !== false && (
              <button
                onClick={() => onSkip(s.id)}
                title="Skip"
                className="opacity-0 group-hover:opacity-100 transition-opacity text-text-muted hover:text-warning"
              >
                <SkipForward size={12} />
              </button>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}

/**
 * Streak = consecutive days (counting today if there's activity today, else
 * starting from yesterday) with at least one completed step. `todaySteps` is
 * the exact count of steps completed today — a real, defensible number rather
 * than a fabricated minutes estimate (we don't measure per-step time yet).
 */
function computeStreakAndToday(
  completed: { at: string | number; stepId: string }[]
): { streak: number; todaySteps: number } {
  if (completed.length === 0) return { streak: 0, todaySteps: 0 };
  const days = new Set<string>();
  let todayCount = 0;
  const todayKey = ymd(new Date());
  for (const c of completed) {
    const k = ymd(new Date(c.at));
    days.add(k);
    if (k === todayKey) todayCount++;
  }
  // Walk back day by day from today (or yesterday if today is empty).
  let streak = 0;
  let cursor = new Date();
  if (!days.has(todayKey)) cursor.setDate(cursor.getDate() - 1);
  for (let i = 0; i < 365; i++) {
    if (days.has(ymd(cursor))) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return { streak, todaySteps: todayCount };
}

function ymd(d: Date): string {
  return `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, "0")}-${d
    .getDate()
    .toString()
    .padStart(2, "0")}`;
}

function WeekStrip() {
  const { progress } = useLearning();
  const { activeCourse } = useCourses();
  const daily = Math.max(1, Math.round(((activeCourse?.hoursPerWeek ?? 5) * 60) / 7));
  const days = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of progress.completedSteps) {
      const k = ymd(new Date(c.at));
      counts.set(k, (counts.get(k) ?? 0) + 1);
    }
    const out: { date: Date; minutes: number; key: string }[] = [];
    const today = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const k = ymd(d);
      out.push({ date: d, key: k, minutes: (counts.get(k) ?? 0) * 6 });
    }
    return out;
  }, [progress.completedSteps]);
  return (
    <div>
      <div className="text-[11px] uppercase tracking-wider text-text-muted mb-2">
        This week
      </div>
      <div className="flex items-end gap-2">
        {days.map((d, i) => {
          const ratio = Math.min(1, d.minutes / daily);
          const isToday = i === days.length - 1;
          return (
            <div
              key={d.key}
              className="flex-1 flex flex-col items-center gap-1"
              title={`${d.date.toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })} — ${d.minutes} min`}
            >
              <div
                className="w-full h-12 bg-bg-subtle rounded relative overflow-hidden border border-border-subtle"
                aria-label={`${d.minutes} minutes`}
              >
                <div
                  className={`absolute bottom-0 left-0 right-0 ${
                    d.minutes >= daily ? "bg-success" : "bg-accent"
                  } transition-[height] duration-150`}
                  style={{ height: `${Math.max(2, ratio * 100)}%` }}
                />
              </div>
              <div
                className={`text-[10px] ${
                  isToday ? "text-accent font-semibold" : "text-text-muted"
                }`}
              >
                {d.date.toLocaleDateString(undefined, { weekday: "short" })[0]}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function RecentActivity() {
  const { progress } = useLearning();
  const recent = [...progress.completedSteps].slice(-6).reverse();
  if (recent.length === 0) return null;
  return (
    <div>
      <div className="text-[11px] uppercase tracking-wider text-text-muted mb-2">
        Recently completed
      </div>
      <ul className="space-y-1">
        {recent.map((c) => {
          const skill = c.skillId ? SKILLS[c.skillId] : undefined;
          return (
            <li
              key={`${c.stepId}-${c.at}`}
              className="flex items-center gap-2 text-[12px] text-text-secondary"
            >
              <CheckCircle2 size={12} className="text-success shrink-0" />
              <span className="truncate flex-1">
                {humanizeStepId(c.stepId, c.skillId)}
              </span>
              {skill && (
                <span
                  className={cn(
                    "text-[10px] px-1.5 py-0.5 rounded shrink-0",
                    skillColorClasses(c.skillId).bg,
                    skillColorClasses(c.skillId).text
                  )}
                  title={skill.description}
                >
                  {skill.label}
                </span>
              )}
              <span
                className="text-text-muted shrink-0 tabular-nums"
                title={new Date(c.at).toLocaleString()}
              >
                {formatRelative(c.at)}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const phaseLabels: Record<Phase, string> = {
  bootstrap: "Setup",
  sources: "Sources",
  review: "Spaced review",
  diagnose: "Diagnose",
  teach: "Teach",
  read: "Read & engage",
  verify: "Verify",
  retain: "Retain",
  drill: "Drill",
  project: "Project",
  build: "Build",
  critique: "Critique",
  advance: "Advance rung",
  frontier: "Frontier",
  models: "Mental models",
  complete: "Idle",
};

const phaseTones: Record<Phase, string> = {
  bootstrap: "bg-accent/15 text-accent",
  sources: "bg-accent/15 text-accent",
  review: "bg-warning/15 text-warning",
  diagnose: "bg-accent/15 text-accent",
  teach: "bg-success/15 text-success",
  read: "bg-bg-subtle text-text-secondary",
  verify: "bg-warning/15 text-warning",
  retain: "bg-warning/15 text-warning",
  drill: "bg-success/15 text-success",
  project: "bg-success/15 text-success",
  build: "bg-success/15 text-success",
  critique: "bg-rose-500/15 text-rose-300",
  advance: "bg-accent/15 text-accent",
  frontier: "bg-bg-subtle text-text-secondary",
  models: "bg-bg-subtle text-text-secondary",
  complete: "bg-bg-subtle text-text-muted",
};

/** One icon per phase, used everywhere a step/phase is shown (current step,
 *  queue, loop tracker) so the same concept always reads the same. */
function PhaseIcon({ phase, size = 12 }: { phase: Phase; size?: number }) {
  switch (phase) {
    case "bootstrap":
      return <MapIcon size={size} />;
    case "sources":
      return <Library size={size} />;
    case "review":
      return <Repeat size={size} />;
    case "diagnose":
      return <Target size={size} />;
    case "teach":
      return <BookOpen size={size} />;
    case "read":
      return <Eye size={size} />;
    case "verify":
      return <MessageSquare size={size} />;
    case "retain":
      return <Repeat size={size} />;
    case "drill":
      return <Dumbbell size={size} />;
    case "project":
      return <Hammer size={size} />;
    case "build":
      return <Hammer size={size} />;
    case "critique":
      return <ClipboardCheck size={size} />;
    case "advance":
      return <TrendingUp size={size} />;
    case "frontier":
      return <Telescope size={size} />;
    case "models":
      return <Network size={size} />;
    default:
      return <Sparkles size={size} />;
  }
}

/** "Draws from → Produces" strip for an agent step. Makes the feed-forward
 *  graph visible at the decision point: which artifacts this step consumes and
 *  what it produces, each a shortcut to its view. */
function StepRelations({ skillId }: { skillId: string }) {
  const rel = SKILL_RELATIONS[skillId];
  if (!rel || (rel.reads.length === 0 && rel.writes.length === 0)) return null;
  const goto = (view: string) =>
    window.dispatchEvent(
      new CustomEvent("learner:goto", { detail: { view } })
    );
  const Chip = ({ k, tone }: { k: ArtifactKey; tone: "read" | "write" }) => {
    const a = ARTIFACTS[k];
    return (
      <button
        onClick={() => goto(a.view)}
        title={`Open ${a.label}`}
        className={cn(
          "inline-flex items-center h-5 px-1.5 rounded text-[10.5px] border transition-colors",
          tone === "write"
            ? "border-success/40 bg-success/5 text-success hover:border-success/70"
            : "border-border-subtle bg-bg-subtle text-text-secondary hover:border-accent hover:text-text-primary"
        )}
      >
        {a.label}
      </button>
    );
  };
  return (
    <div className="flex flex-wrap items-center gap-1.5 mb-4">
      <span className="text-[10px] uppercase tracking-wider text-text-muted">
        Draws from
      </span>
      {rel.reads.length > 0 ? (
        rel.reads.map((k) => <Chip key={k} k={k} tone="read" />)
      ) : (
        <span className="text-[11px] text-text-muted">—</span>
      )}
      <ArrowRight size={13} className="text-text-muted mx-0.5" />
      <span className="text-[10px] uppercase tracking-wider text-text-muted">
        Produces
      </span>
      {rel.writes.map((k) => (
        <Chip key={k} k={k} tone="write" />
      ))}
    </div>
  );
}

/** The full feed-forward graph as a producer → artifact → consumer matrix.
 *  Lives in Progress so the learner can see how every functionality feeds the
 *  others. Every chip navigates to its view. */
function RelationsMap() {
  const goto = (view: string) =>
    window.dispatchEvent(
      new CustomEvent("learner:goto", { detail: { view } })
    );
  const SkillChip = ({ id }: { id: string }) => {
    const s = SKILLS[id];
    const c = skillColorClasses(id);
    return (
      <span
        className={cn("text-[10px] px-1.5 py-0.5 rounded whitespace-nowrap", c.bg, c.text)}
        title={s?.description}
      >
        {s?.label ?? id}
      </span>
    );
  };
  const keys = Object.keys(ARTIFACTS) as ArtifactKey[];
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2 text-[9.5px] uppercase tracking-wider text-text-muted pb-1 border-b border-border-subtle">
        <span className="w-[34%] text-right">Produced by</span>
        <span className="w-[120px] text-center">Artifact</span>
        <span className="flex-1">Read by</span>
      </div>
      {keys.map((k) => {
        const a = ARTIFACTS[k];
        const producers = producersOf(k);
        const consumers = consumersOf(k);
        return (
          <div key={k} className="flex items-center gap-2 py-1">
            <div className="w-[34%] flex flex-wrap gap-1 justify-end">
              {producers.length ? (
                producers.map((id) => <SkillChip key={id} id={id} />)
              ) : (
                <span className="text-[10px] text-text-muted italic">you</span>
              )}
            </div>
            <button
              onClick={() => goto(a.view)}
              title={`Open ${a.label}`}
              className="w-[120px] shrink-0 text-center text-[11px] px-2 py-1 rounded border border-border bg-bg-surface hover:border-accent hover:text-accent transition-colors"
            >
              {a.label}
            </button>
            <ArrowRight size={13} className="text-text-muted shrink-0" />
            <div className="flex-1 flex flex-wrap gap-1">
              {consumers.length ? (
                consumers.map((id) => <SkillChip key={id} id={id} />)
              ) : (
                <span className="text-[10px] text-text-muted italic">you (transfer)</span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** The current rung's learning cycle as a horizontal stepper. Done stages get a
 *  check; the active stage is highlighted; the rest are quiet. This is what
 *  makes the closed teach→…→advance loop legible at a glance. */
function RungLoop({ loop }: { loop: LoopStage[] }) {
  if (!loop || loop.length === 0) return null;
  const doneCount = loop.filter((s) => s.done).length;
  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <div className="text-[11px] uppercase tracking-wider text-text-muted">
          This rung's loop
        </div>
        <div className="text-[10.5px] text-text-muted tabular-nums">
          {doneCount}/{loop.length} stages
        </div>
      </div>
      <ol className="flex items-stretch gap-1 overflow-x-auto pb-1">
        {loop.map((s, i) => {
          const tone = s.current
            ? "border-accent bg-accent/10 text-accent"
            : s.done
              ? "border-success/40 bg-success/5 text-success"
              : "border-border-subtle bg-bg-surface text-text-muted";
          return (
            <li key={s.key} className="flex items-center gap-1 shrink-0">
              <div
                className={cn(
                  "flex flex-col items-center justify-center gap-0.5 w-[68px] h-[52px] rounded border px-1",
                  tone
                )}
                title={
                  s.detail
                    ? `${s.label} — ${s.detail}${s.done ? " · done" : s.current ? " · now" : ""}`
                    : `${s.label}${s.done ? " · done" : s.current ? " · now" : ""}`
                }
              >
                <span className="relative">
                  <PhaseIcon phase={s.key as Phase} size={15} />
                  {s.done && !s.current && (
                    <Check
                      size={9}
                      className="absolute -bottom-1 -right-1.5 text-success"
                      strokeWidth={3}
                    />
                  )}
                </span>
                <span className="text-[9.5px] leading-none font-medium truncate max-w-full">
                  {s.label}
                </span>
                {s.detail && (
                  <span className="text-[8.5px] leading-none text-text-muted/80 truncate max-w-full">
                    {s.detail}
                  </span>
                )}
              </div>
              {i < loop.length - 1 && (
                <span
                  className={cn(
                    "w-2 h-[1px]",
                    s.done ? "bg-success/40" : "bg-border-subtle"
                  )}
                />
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** Time-sensitive retention CTA on Today. Reads the schedule and, when cards
 *  are due (and the orchestrator hasn't already surfaced review as the action),
 *  offers a one-click jump to the spaced-repetition queue. */
function DueBanner({ currentPhase }: { currentPhase?: Phase }) {
  const raw = useMarkdownFile("schedule.json");
  const due = useMemo(() => {
    try {
      const cards = (JSON.parse(raw || '{"cards":[]}').cards ?? []) as {
        due?: string;
      }[];
      return dueCount(cards);
    } catch {
      return 0;
    }
  }, [raw]);
  if (due === 0 || currentPhase === "review") return null;
  return (
    <button
      onClick={() =>
        window.dispatchEvent(
          new CustomEvent("learner:goto", { detail: { view: "review" } })
        )
      }
      className="w-full flex items-center gap-2.5 text-left bg-warning/5 border border-warning/30 rounded px-3 py-2.5 hover:border-warning/60 transition-colors group"
    >
      <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-warning/15 text-warning shrink-0">
        <Repeat size={14} />
      </span>
      <span className="flex-1 min-w-0">
        <span className="text-[13px] text-text-primary font-medium">
          {due} card{due === 1 ? "" : "s"} due for review
        </span>
        <span className="block text-[11.5px] text-text-muted">
          Recall before it decays — a few minutes keeps the schedule honest.
        </span>
      </span>
      <ArrowRight
        size={15}
        className="text-text-muted group-hover:text-warning shrink-0"
      />
    </button>
  );
}

/** Turn an orchestrator step id into a human phrase for the activity feed.
 *  Step ids encode `phase-rungslug[-lessonOrId]`; we map the prefix to a verb
 *  and tidy the remainder. Falls back to the skill label when present. */
function humanizeStepId(stepId: string, skillId?: string): string {
  const tidy = (s: string) =>
    s
      .replace(/^\d+-/, "")
      .replace(/-/g, " ")
      .replace(/\brung (\d+)\b/i, "Rung $1")
      .trim();
  const m = stepId.match(/^([a-z]+)-(.*)$/);
  const prefix = m?.[1] ?? stepId;
  const rest = m?.[2] ?? "";
  const verb: Record<string, string> = {
    bootstrap: "Set up",
    diagnose: "Diagnosed",
    teach: "Taught",
    read: "Read",
    verify: "Verified",
    cards: "Banked recall cards",
    models: "Curated models",
    drill: "Drilled",
    project: "Designed project",
    build: "Built project",
    critique: "Critiqued project",
    summarize: "Summarized",
    advance: "Advanced to",
    review: "Reviewed cards",
    ambient: "Scanned",
    mentor: "Channeled masters",
    idle: "Caught up",
  };
  const label = verb[prefix];
  if (label) {
    const detail = tidy(rest);
    return detail ? `${label} · ${detail}` : label;
  }
  return tidy(stepId) || skillId || stepId;
}

function normalize(s: string): string {
  return s.toLowerCase().replace(/\s+/g, " ").trim();
}

function parseRungsClient(md: string): string[] {
  const out: string[] = [];
  for (const line of md.split(/\r?\n/)) {
    const m = line.match(/^#{1,6}\s+(Rung\s+\d+\b[^\n]*)$/i);
    if (m) {
      const cleaned = m[1].replace(/\s+/g, " ").trim();
      if (!out.includes(cleaned)) out.push(cleaned);
    }
  }
  return out;
}

export function CurriculumView() {
  const { content, loading } = useMarkdownDoc("curriculum.md");
  const ctx = useCtx();
  const { activeSlug } = useCourses();
  if (!ctx || !activeSlug) return null;
  const hasContent = content.trim().length > 0;
  return (
    <div className="h-full overflow-auto">
      <Header title="Curriculum">
        <div className="flex items-center gap-2">
          {hasContent && (
            <RunConfirm
              skillId="ultimate-teacher"
              prompt={buildPrompt("ultimate-teacher", ctx)}
              outputTarget={SKILLS["ultimate-teacher"].outputHint(ctx)}
              defaultModel={SKILLS["ultimate-teacher"].defaultModel}
              label="Teach next lesson"
              onConfirm={(model, prompt) =>
                launchSkill({
                  courseSlug: activeSlug,
                  skillId: "ultimate-teacher",
                  prompt,
                  model,
                })
              }
            />
          )}
          <RunConfirm
            skillId="curriculum-architect"
            prompt={buildPrompt("curriculum-architect", ctx)}
            outputTarget={SKILLS["curriculum-architect"].outputHint(ctx)}
            defaultModel={SKILLS["curriculum-architect"].defaultModel}
            label={hasContent ? "Regenerate" : "Build curriculum"}
            onConfirm={(model, prompt) =>
              launchSkill({
                courseSlug: activeSlug,
                skillId: "curriculum-architect",
                prompt,
                model,
              })
            }
          />
        </div>
      </Header>
      <div className="px-8 py-6">
        {loading ? (
          <DocSkeleton />
        ) : hasContent ? (
          <Md>{content}</Md>
        ) : (
          <div className="max-w-3xl mx-auto bg-bg-surface border border-border rounded-md p-6 mt-4">
            <h2 className="text-[16px] font-semibold mb-2">No curriculum yet</h2>
            <div className="text-[13px] text-text-secondary">
              Click <span className="font-medium">Build curriculum</span> in the top-right to generate your
              rung-by-rung roadmap for this course.
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function LessonsView() {
  const { lessons, currentLessonId, activeSlug } = useCourses();
  const setNavigatorOpen = useWorkspace((s) => s.setNavigatorOpen);

  if (lessons.length === 0) {
    return (
      <EmptyState
        icon={<BookOpen size={20} />}
        title="No lessons yet"
        body="Lessons appear here once the orchestrator (or the Studio assistant) runs Teach this rung. Each one is a mechanism-level narrative calibrated one level above where you are now."
      />
    );
  }

  if (currentLessonId && activeSlug) {
    return <LessonReader slug={activeSlug} lessonId={currentLessonId} />;
  }

  return (
    <div className="h-full flex items-center justify-center p-8">
      <div className="max-w-sm w-full text-center">
        <div className="mx-auto mb-3 inline-flex items-center justify-center w-11 h-11 rounded-full bg-bg-subtle text-text-muted">
          <BookOpen size={20} />
        </div>
        <div className="text-[15px] font-semibold text-text-primary mb-1">
          Pick a lesson to read
        </div>
        <div className="text-[12.5px] text-text-secondary leading-relaxed mb-4">
          {lessons.length} lesson{lessons.length === 1 ? "" : "s"} in this course. Open the
          navigator to browse, search, and filter by status.
        </div>
        <Button variant="primary" onClick={() => setNavigatorOpen(true)}>
          <BookOpen size={14} /> Browse lessons
        </Button>
      </div>
    </div>
  );
}

export function ExercisesView() {
  return <DirView title="Exercises" relDir="exercises" emptyHint="No exercise sessions yet." />;
}
export function ProjectsView() {
  return (
    <DirView
      title="Projects"
      relDir="projects"
      emptyHint="No projects yet."
      childPath={(d) => `${d.relPath}/brief.md`}
    />
  );
}
/**
 * Shared browser over the `reviews/` directory, filtered to one kind of
 * artifact. The old monolithic Reviews view is dissolved into three focused
 * sections (Diagnose / Verify / Mentor) that each render this with a different
 * filter, so every functionality has its own home.
 */
function ReviewsBrowser({
  title,
  filter,
  emptyTitle,
  emptyBody,
  preferDiagnostic,
}: {
  title: string;
  filter: (name: string) => boolean;
  emptyTitle: string;
  emptyBody: string;
  preferDiagnostic?: boolean;
}) {
  const { activeSlug, deletePath } = useCourses();
  const toast = useUI((s) => s.pushToast);
  const [entries, setEntries] = useState<
    { name: string; relPath: string; isDir: boolean; mtime: string }[]
  >([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [content, setContent] = useState<string>("");

  useEffect(() => {
    if (!activeSlug) return;
    let cancelled = false;
    const load = () =>
      window.api.courses.listDir(activeSlug, "reviews").then((es) => {
        if (cancelled) return;
        const sorted = [...es]
          .filter((e) => !e.isDir && filter(e.name))
          .sort((a, b) => b.mtime.localeCompare(a.mtime));
        setEntries(sorted);
        setSelected((cur) => {
          if (cur && sorted.some((e) => e.relPath === cur)) return cur;
          const diag = preferDiagnostic
            ? sorted.find((e) => isDiagnosticFile(e.name))
            : undefined;
          return (diag ?? sorted[0])?.relPath ?? null;
        });
      });
    load();
    const off = window.api.fs.onChange((ev) => {
      if (ev.path.includes("reviews")) load();
    });
    return () => {
      cancelled = true;
      off();
    };
    // `filter` is a stable module-level function per view; intentionally omitted.
  }, [activeSlug, preferDiagnostic]);

  const selectedEntry = entries.find((e) => e.relPath === selected);
  const selectedIsDiagnostic = !!selectedEntry && isDiagnosticFile(selectedEntry.name);

  useEffect(() => {
    if (!activeSlug || !selected || selectedIsDiagnostic) {
      if (!selectedIsDiagnostic) setContent("");
      return;
    }
    window.api.courses.readFile(activeSlug, selected).then((c) => setContent(c ?? ""));
  }, [activeSlug, selected, selectedIsDiagnostic]);

  if (!activeSlug) return null;

  if (entries.length === 0) {
    return (
      <div className="h-full flex flex-col">
        <Header title={title} />
        <EmptyState icon={<Folder size={20} />} title={emptyTitle} body={emptyBody} />
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      <Header title={title} />
      <div className="flex flex-1 min-h-0">
        <div className="w-64 border-r border-border overflow-auto">
          {entries.map((e) => {
            const diag = isDiagnosticFile(e.name);
            return (
              <div
                key={e.relPath}
                className={`group/row row-hover w-full px-3 py-2 border-b border-border-subtle flex items-center gap-2 ${
                  selected === e.relPath ? "bg-bg-subtle" : "hover:bg-bg-subtle"
                }`}
              >
                <button
                  onClick={() => setSelected(e.relPath)}
                  className="min-w-0 flex-1 text-left"
                >
                  <div className="text-[12.5px] truncate flex items-center gap-1.5">
                    {diag && (
                      <span className="px-1 py-0.5 rounded text-[9px] bg-amber-500/15 text-amber-300 shrink-0">
                        interactive
                      </span>
                    )}
                    <span className="truncate">{e.name}</span>
                  </div>
                  <div
                    className="text-[10px] text-text-muted"
                    title={new Date(e.mtime).toLocaleString()}
                  >
                    {formatRelative(e.mtime)}
                  </div>
                </button>
                <RowDeleteButton
                  label={e.name}
                  onDelete={async () => {
                    try {
                      await deletePath(e.relPath);
                      if (selected === e.relPath) setSelected(null);
                      toast({ kind: "success", title: `Deleted ${e.name}` });
                    } catch (err) {
                      toast({
                        kind: "error",
                        title: "Couldn't delete",
                        body: err instanceof Error ? err.message : String(err),
                      });
                    }
                  }}
                />
              </div>
            );
          })}
        </div>
        <div className="flex-1 min-w-0 overflow-auto">
          {selectedEntry && selectedIsDiagnostic ? (
            <DiagnosticRunner
              key={selectedEntry.relPath}
              courseSlug={activeSlug}
              relPath={selectedEntry.relPath}
              onSelectEntry={(rel) => setSelected(rel)}
            />
          ) : content ? (
            <div className="px-8 py-6">
              <Md>{content}</Md>
            </div>
          ) : (
            <EmptyState text="Select an entry." />
          )}
        </div>
      </div>
    </div>
  );
}

/** Diagnose — interactive baseline diagnostics for the current rung. */
export function DiagnoseView() {
  return (
    <ReviewsBrowser
      title="Diagnose"
      filter={isDiagnosticRelatedFile}
      preferDiagnostic
      emptyTitle="No diagnostics yet"
      emptyBody="Run “Diagnose your baseline” from Today (or the assistant) to generate an interactive diagnostic. You answer each probe here, then submit for calibrated grading."
    />
  );
}

/** Verify — oral-exam (Socratic) and teach-back (Feynman) verdicts. */
export function VerifyView() {
  return (
    <ReviewsBrowser
      title="Verify"
      filter={isVerifyFile}
      emptyTitle="No verifications yet"
      emptyBody="Verify a lesson with an oral exam (Socratic) or teach-back (Feynman) from the lesson reader. The verdict — and whether it advanced the rung — lands here."
    />
  );
}

/** Mentor — channelings of the field's masters on the current rung. */
export function MentorView() {
  return (
    <ReviewsBrowser
      title="Mentor"
      filter={isMentorFile}
      emptyTitle="No mentor sessions yet"
      emptyBody="Run “Channel the masters” to surface how the field's best practitioners think about the current rung — taste, micro-precision, and the habits outsiders miss."
    />
  );
}

/**
 * Hover-revealed delete button with a two-step inline confirm, used by the
 * Reviews / Exercises / Projects list rows. Stops propagation so clicking it
 * never also selects the row.
 */
function RowDeleteButton({
  label,
  onDelete,
}: {
  label: string;
  onDelete: () => void | Promise<void>;
}) {
  const [confirming, setConfirming] = useState(false);
  if (confirming) {
    return (
      <span className="flex items-center gap-1 shrink-0">
        <button
          onClick={(e) => {
            e.stopPropagation();
            setConfirming(false);
            void onDelete();
          }}
          className="text-[10px] px-1.5 h-5 rounded bg-danger text-white hover:bg-danger/90"
          aria-label={`Confirm delete ${label}`}
        >
          Delete
        </button>
        <button
          onClick={(e) => {
            e.stopPropagation();
            setConfirming(false);
          }}
          className="text-[10px] px-1 h-5 rounded text-text-muted hover:text-text-primary"
          aria-label="Cancel delete"
        >
          Cancel
        </button>
      </span>
    );
  }
  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        setConfirming(true);
      }}
      className="shrink-0 p-1 rounded text-text-muted opacity-0 group-hover/row:opacity-100 hover:text-danger focus:opacity-100 transition-opacity"
      aria-label={`Delete ${label}`}
      title="Delete"
    >
      <Trash2 size={12} />
    </button>
  );
}

function DirView({
  title,
  relDir,
  emptyHint,
  childPath,
}: {
  title: string;
  relDir: string;
  emptyHint: string;
  childPath?: (d: { name: string; relPath: string; isDir: boolean }) => string;
}) {
  const { activeSlug, deletePath } = useCourses();
  const toast = useUI((s) => s.pushToast);
  const [entries, setEntries] = useState<
    { name: string; relPath: string; isDir: boolean; mtime: string }[]
  >([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [content, setContent] = useState<string>("");

  useEffect(() => {
    if (!activeSlug) return;
    let cancelled = false;
    const load = () =>
      window.api.courses.listDir(activeSlug, relDir).then((es) => {
        if (cancelled) return;
        setEntries(es);
        setSelected((cur) => {
          // Keep the current selection if it still exists; otherwise fall back
          // to the first entry (prevents a blank pane after a delete/refresh).
          if (cur && es.some((e) => e.relPath === cur)) return cur;
          return es[0]?.relPath ?? null;
        });
      });
    load();
    const off = window.api.fs.onChange((ev) => {
      if (ev.path.includes(relDir)) load();
    });
    return () => {
      cancelled = true;
      off();
    };
  }, [activeSlug, relDir]);

  useEffect(() => {
    if (!activeSlug || !selected) {
      setContent("");
      return;
    }
    const entry = entries.find((e) => e.relPath === selected);
    if (!entry) return;
    const target = childPath
      ? childPath(entry)
      : entry.isDir
        ? `${entry.relPath}/brief.md`
        : entry.relPath;
    window.api.courses.readFile(activeSlug, target).then((c) => setContent(c ?? ""));
  }, [activeSlug, selected, entries, childPath]);

  if (entries.length === 0) {
    return (
      <div className="h-full flex flex-col">
        <Header title={title} />
        <EmptyState
          icon={<Folder size={20} />}
          title={`No ${title.toLowerCase()} yet`}
          body={emptyHint}
        />
      </div>
    );
  }
  return (
    <div className="h-full flex flex-col">
      <Header title={title} />
      <div className="flex flex-1 min-h-0">
        <div className="w-64 border-r border-border overflow-auto">
          {entries.map((e) => (
            <div
              key={e.relPath}
              className={`group/row row-hover w-full px-3 py-2 border-b border-border-subtle flex items-center gap-2 ${
                selected === e.relPath ? "bg-bg-subtle" : "hover:bg-bg-subtle"
              }`}
            >
              <button
                onClick={() => setSelected(e.relPath)}
                className="min-w-0 flex-1 text-left"
              >
                <div className="text-[12.5px] truncate">{e.name}</div>
                <div
                  className="text-[10px] text-text-muted"
                  title={new Date(e.mtime).toLocaleString()}
                >
                  {formatRelative(e.mtime)}
                </div>
              </button>
              <RowDeleteButton
                label={e.name}
                onDelete={async () => {
                  try {
                    await deletePath(e.relPath);
                    toast({ kind: "success", title: `Deleted ${e.name}` });
                  } catch (err) {
                    toast({
                      kind: "error",
                      title: "Couldn't delete",
                      body: err instanceof Error ? err.message : String(err),
                    });
                  }
                }}
              />
            </div>
          ))}
        </div>
        <div className="flex-1 min-w-0 overflow-auto px-8 py-6">
          {content ? <Md>{content}</Md> : <EmptyState text="Select an entry." />}
        </div>
      </div>
    </div>
  );
}

export function SourcesView() {
  const { content, loading } = useMarkdownDoc("sources.md");
  const ctx = useCtx();
  const { activeSlug } = useCourses();
  if (!ctx || !activeSlug) return null;
  return (
    <div className="h-full overflow-auto">
      <Header title="Sources">
        <RunConfirm
          skillId="source-curator"
          prompt={buildPrompt("source-curator", ctx)}
          outputTarget={SKILLS["source-curator"].outputHint(ctx)}
          defaultModel={SKILLS["source-curator"].defaultModel}
          label="Find more"
          onConfirm={(model, prompt) =>
            launchSkill({ courseSlug: activeSlug, skillId: "source-curator", prompt, model })
          }
        />
      </Header>
      <div className="px-8 py-6">
        {loading ? (
          <DocSkeleton />
        ) : content ? (
          <Md>{content}</Md>
        ) : (
          <EmptyState
            icon={<Library size={20} />}
            title="No sources curated yet"
            body="Build a ranked, structured library for this course — books, papers, lectures, communities — calibrated to your current rung."
            cta={
              <RunConfirm
                skillId="source-curator"
                prompt={buildPrompt("source-curator", ctx)}
                outputTarget={SKILLS["source-curator"].outputHint(ctx)}
                defaultModel={SKILLS["source-curator"].defaultModel}
                label="Curate sources"
                onConfirm={(model, prompt) =>
                  launchSkill({
                    courseSlug: activeSlug,
                    skillId: "source-curator",
                    prompt,
                    model,
                  })
                }
              />
            }
          />
        )}
      </div>
    </div>
  );
}

/**
 * Tracks an "as of" snapshot of frontier.md in localStorage and badges any
 * H2/H3 heading that didn't appear in the previous snapshot, for 7 days
 * after first appearance. The snapshot is rewritten whenever the user
 * explicitly clicks "Mark all read".
 */
function useFrontierDiff(slug: string | null | undefined, content: string) {
  const key = slug ? `frontier:${slug}` : null;
  const [news, setNews] = useState<Set<string>>(new Set());
  React.useEffect(() => {
    if (!key) return;
    const headings = extractFrontierHeadings(content);
    let prev: { headings: string[]; at: number } | null = null;
    try {
      const raw = localStorage.getItem(key);
      if (raw) prev = JSON.parse(raw);
    } catch {
      // ignore
    }
    if (!prev) {
      // First seen — snapshot but show nothing as new.
      localStorage.setItem(
        key,
        JSON.stringify({ headings, at: Date.now() })
      );
      setNews(new Set());
      return;
    }
    const prevSet = new Set(prev.headings);
    const isFresh = Date.now() - prev.at < 7 * 24 * 3600 * 1000;
    const fresh = new Set(headings.filter((h) => !prevSet.has(h)));
    setNews(isFresh ? fresh : new Set());
  }, [content, key]);
  const markAllRead = () => {
    if (!key) return;
    localStorage.setItem(
      key,
      JSON.stringify({ headings: extractFrontierHeadings(content), at: Date.now() })
    );
    setNews(new Set());
  };
  return { news, markAllRead };
}

function extractFrontierHeadings(md: string): string[] {
  if (!md) return [];
  const out: string[] = [];
  for (const ln of md.split(/\r?\n/)) {
    const m = ln.match(/^#{2,3}\s+(.+?)\s*$/);
    if (m) out.push(m[1].trim().toLowerCase());
  }
  return out;
}

export function FrontierView() {
  const { content, loading } = useMarkdownDoc("frontier.md");
  const ctx = useCtx();
  const { activeSlug } = useCourses();
  const { news, markAllRead } = useFrontierDiff(activeSlug, content);
  if (!ctx || !activeSlug) return null;
  return (
    <div className="h-full overflow-auto">
      <Header title="Frontier">
        <div className="flex items-center gap-2">
          {news.size > 0 && (
            <button
              onClick={markAllRead}
              className="inline-flex items-center gap-1 h-7 px-2 rounded text-[11px] bg-accent/15 text-accent border border-accent/30 hover:bg-accent/25"
              title="Mark all NEW entries as read"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-accent" />
              {news.size} new
            </button>
          )}
          <RunConfirm
            skillId="frontier-scout"
            prompt={buildPrompt("frontier-scout", ctx)}
            outputTarget={SKILLS["frontier-scout"].outputHint(ctx)}
            defaultModel={SKILLS["frontier-scout"].defaultModel}
            label="Refresh"
            disabled={!content}
            disabledReason={content ? undefined : "Run Frontier scan first."}
            onConfirm={(model, prompt) =>
              launchSkill({ courseSlug: activeSlug, skillId: "frontier-scout", prompt, model })
            }
          />
        </div>
      </Header>
      <div className="px-8 py-6">
        {news.size > 0 && (
          <div className="mb-5 border border-accent/30 bg-accent/5 rounded p-3">
            <div className="text-[10px] uppercase tracking-wider text-accent mb-1">
              New since last scan
            </div>
            <ul className="space-y-0.5">
              {Array.from(news).slice(0, 8).map((h) => (
                <li key={h} className="text-[12.5px] text-text-secondary">
                  • {h.replace(/^./, (c) => c.toUpperCase())}
                </li>
              ))}
              {news.size > 8 && (
                <li className="text-[11px] text-text-muted">
                  …and {news.size - 8} more.
                </li>
              )}
            </ul>
          </div>
        )}
        {loading ? (
          <DocSkeleton />
        ) : content ? (
          <Md>{content}</Md>
        ) : (
          <EmptyState
            icon={<Telescope size={20} />}
            title="The frontier is uncharted"
            body="Scout the live edge of the field — open questions, recent breakthroughs, contested results — with confidence labels."
            cta={
              <RunConfirm
                skillId="frontier-scout"
                prompt={buildPrompt("frontier-scout", ctx)}
                outputTarget={SKILLS["frontier-scout"].outputHint(ctx)}
                defaultModel={SKILLS["frontier-scout"].defaultModel}
                label="Scan the frontier"
                onConfirm={(model, prompt) =>
                  launchSkill({
                    courseSlug: activeSlug,
                    skillId: "frontier-scout",
                    prompt,
                    model,
                  })
                }
              />
            }
          />
        )}
      </div>
    </div>
  );
}

export function ModelsView() {
  const { activeSlug } = useCourses();
  const markdownText = useMarkdownFile("models.md");
  const graphJson = useMarkdownFile("models-graph.json");
  const [tab, setTab] = useState<"graph" | "list">("graph");

  const graph = useMemo(() => {
    try {
      const data = JSON.parse(graphJson || "{}");
      return {
        nodes: (data.nodes ?? []).map((n: any, i: number) => ({
          id: n.id ?? `n${i}`,
          data: { label: n.title ?? n.label ?? n.id ?? `Node ${i}` },
          position: n.position ?? {
            x: 100 + (i % 6) * 180,
            y: 80 + Math.floor(i / 6) * 110,
          },
          style: {
            background: "rgb(var(--c-bg-elevated))",
            color: "rgb(var(--c-text-primary))",
            border: "1px solid rgb(var(--c-border))",
            borderRadius: 4,
            padding: 6,
            fontSize: 12,
          },
        })),
        edges: (data.edges ?? []).map((e: any, i: number) => ({
          id: e.id ?? `e${i}`,
          source: e.from ?? e.source,
          target: e.to ?? e.target,
          style: { stroke: "rgb(var(--c-accent))" },
        })),
      };
    } catch {
      return { nodes: [], edges: [] };
    }
  }, [graphJson]);

  // Persist a node's new position after a drag so the layout survives reloads
  // (and theme/tab switches). Merges into the on-disk graph by id.
  const persistNodePosition = useCallback(
    async (_e: unknown, node: { id: string; position: { x: number; y: number } }) => {
      if (!activeSlug) return;
      try {
        const raw = await window.api.courses.readFile(activeSlug, "models-graph.json");
        const data = JSON.parse(raw || '{"nodes":[],"edges":[]}');
        const nodes = Array.isArray(data.nodes) ? data.nodes : [];
        const idx = nodes.findIndex((n: any) => (n.id ?? "") === node.id);
        if (idx >= 0) nodes[idx] = { ...nodes[idx], position: node.position };
        else nodes.push({ id: node.id, position: node.position });
        data.nodes = nodes;
        await window.api.courses.writeFile(
          activeSlug,
          "models-graph.json",
          JSON.stringify(data, null, 2)
        );
      } catch {
        // best-effort
      }
    },
    [activeSlug]
  );

  return (
    <div className="h-full flex flex-col">
      <Header title="Mental models">
        <div className="flex items-center gap-1">
          <button
            onClick={() => setTab("graph")}
            className={`h-7 px-2.5 text-[12px] rounded ${tab === "graph" ? "bg-bg-subtle text-accent" : "text-text-muted"}`}
          >
            Graph
          </button>
          <button
            onClick={() => setTab("list")}
            className={`h-7 px-2.5 text-[12px] rounded ${tab === "list" ? "bg-bg-subtle text-accent" : "text-text-muted"}`}
          >
            List
          </button>
        </div>
      </Header>
      <div className="flex-1 min-h-0">
        {tab === "graph" ? (
          graph.nodes.length === 0 ? (
            <EmptyState
              icon={<Network size={20} />}
              title="No mental models yet"
              body="Select a passage in a lesson and use the toolbar to add it as a model. The graph fills in as you learn — and connections across rungs surface here."
            />
          ) : (
            <div className="h-full" style={{ background: "rgb(var(--c-bg-canvas))" }}>
              <ReactFlow
                nodes={graph.nodes}
                edges={graph.edges}
                fitView
                onNodeDragStop={persistNodePosition}
              >
                <Background color="rgb(var(--c-border))" gap={24} />
                <MiniMap
                  nodeColor={() => "rgb(var(--c-accent))"}
                  maskColor="rgb(var(--c-bg-canvas) / 0.7)"
                  style={{ background: "rgb(var(--c-bg-surface))" }}
                />
                <Controls />
              </ReactFlow>
            </div>
          )
        ) : (
          <div className="overflow-auto h-full px-8 py-6">
            {markdownText ? (
              <Md>{markdownText}</Md>
            ) : (
              <EmptyState
                icon={<Network size={20} />}
                title="No models curated yet"
                body="Add models by selecting a passage in a lesson and choosing 'Add to my models'."
              />
            )}
          </div>
        )}
      </div>
      {activeSlug && (
        <div className="text-[10px] text-text-muted px-3 py-1 border-t border-border-subtle">
          Graph reads <span className="font-mono">models-graph.json</span>; prose reads{" "}
          <span className="font-mono">models.md</span>.
        </div>
      )}
    </div>
  );
}

export function ProgressView() {
  const journal = useMarkdownFile("journal.md");
  const weak = useMarkdownFile("weak-spots.md");
  const { activeSlug } = useCourses();
  const ctx = useCtx();
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  if (!ctx || !activeSlug) return null;

  // When a heatmap day is selected, restrict the Journal markdown to lines
  // mentioning that date. Best-effort: split on H2/H3 headers that include
  // a date prefix, fall back to keyword filter.
  const filteredJournal = selectedDay
    ? filterMarkdownByDay(journal, selectedDay)
    : journal;

  return (
    <div className="h-full overflow-auto">
      <Header title="Progress">
        <RunConfirm
          skillId="progress-tracker"
          prompt={buildPrompt("progress-tracker", ctx)}
          outputTarget={SKILLS["progress-tracker"].outputHint(ctx)}
          defaultModel={SKILLS["progress-tracker"].defaultModel}
          label="Refresh"
          onConfirm={(model, prompt) =>
            launchSkill({ courseSlug: activeSlug, skillId: "progress-tracker", prompt, model })
          }
        />
      </Header>
      <div className="px-8 py-6 space-y-6">
        <Section title="Rung progression">
          <RungProgression />
        </Section>
        <Section title="How your work connects">
          <RelationsMap />
        </Section>
        <Section title="12-week activity">
          <div className="space-y-2">
            <ActivityHeatmap selectedDay={selectedDay} onSelectDay={setSelectedDay} />
            {selectedDay && (
              <div className="text-[11px] text-text-muted">
                Filtering Journal to{" "}
                <span className="text-text-secondary font-mono">{selectedDay}</span>{" "}
                <button
                  className="text-accent hover:underline ml-2"
                  onClick={() => setSelectedDay(null)}
                >
                  Clear
                </button>
              </div>
            )}
          </div>
        </Section>
        <div className="grid grid-cols-2 gap-6">
          <Section title={selectedDay ? `Journal — ${selectedDay}` : "Journal"}>
            {filteredJournal ? (
              <Md>{filteredJournal}</Md>
            ) : (
              <EmptyState
                text={
                  selectedDay
                    ? "No journal entries for that day."
                    : "No journal entries yet."
                }
                compact
              />
            )}
          </Section>
          <Section title="Weak spots">
            {weak ? <Md>{weak}</Md> : <EmptyState text="No weak spots logged." compact />}
          </Section>
        </div>
      </div>
    </div>
  );
}

/**
 * Best-effort journal filter: keep sections whose header contains the
 * given ISO date, OR fall back to lines that mention the date verbatim.
 */
function filterMarkdownByDay(md: string | null | undefined, day: string): string {
  if (!md) return "";
  const lines = md.split(/\r?\n/);
  const sections: string[][] = [];
  let current: string[] = [];
  for (const ln of lines) {
    if (/^#{1,6}\s/.test(ln)) {
      if (current.length > 0) sections.push(current);
      current = [ln];
    } else {
      current.push(ln);
    }
  }
  if (current.length > 0) sections.push(current);
  const matching = sections.filter((s) =>
    s.some((ln) => ln.includes(day))
  );
  if (matching.length > 0) return matching.map((s) => s.join("\n")).join("\n\n");
  return lines.filter((ln) => ln.includes(day)).join("\n");
}

function RungProgression() {
  const { activeCourse, lessons } = useCourses();
  if (!activeCourse) return null;
  const byRung = new Map<string, { taught: number; verified: number; total: number }>();
  for (const l of lessons) {
    const r = byRung.get(l.rung) ?? { taught: 0, verified: 0, total: 0 };
    r.total++;
    if (l.hasContent) r.taught++;
    if (l.verifiedAt) r.verified++;
    byRung.set(l.rung, r);
  }
  if (byRung.size === 0) {
    return <EmptyState text="No lessons created yet." />;
  }
  return (
    <div className="space-y-2">
      {[...byRung.entries()].map(([rung, r]) => (
        <div key={rung} className="flex items-center gap-3">
          <div
            className={`text-[12px] w-40 truncate ${
              rung === activeCourse.currentRung ? "text-accent" : "text-text-secondary"
            }`}
          >
            {rung}
          </div>
          <div className="flex-1 h-2 bg-bg-subtle rounded overflow-hidden flex">
            <div
              className="bg-success h-full"
              style={{ width: `${(r.verified / r.total) * 100}%` }}
            />
            <div
              className="bg-warning h-full"
              style={{ width: `${((r.taught - r.verified) / r.total) * 100}%` }}
            />
          </div>
          <div className="text-[11px] text-text-muted w-20 text-right">
            {r.verified}/{r.taught}/{r.total}
          </div>
        </div>
      ))}
      <div className="text-[10px] text-text-muted">
        verified / taught / total · current rung in accent
      </div>
    </div>
  );
}

function ActivityHeatmap({
  selectedDay,
  onSelectDay,
}: {
  selectedDay?: string | null;
  onSelectDay?: (day: string | null) => void;
} = {}) {
  const { activeSlug, lessons } = useCourses();
  const [activity, setActivity] = useState<Record<string, number>>({});

  useEffect(() => {
    if (!activeSlug) return;
    const buckets: Record<string, number> = {};
    const bumpFromIso = (iso?: string) => {
      if (!iso) return;
      const day = iso.slice(0, 10);
      buckets[day] = (buckets[day] ?? 0) + 1;
    };
    Promise.all([
      window.api.courses.listDir(activeSlug, "exercises").catch(() => []),
      window.api.courses.listDir(activeSlug, "reviews").catch(() => []),
      window.api.courses.listDir(activeSlug, "lessons").catch(() => []),
    ]).then(([ex, rv, le]) => {
      for (const e of ex) bumpFromIso(e.mtime);
      for (const e of rv) bumpFromIso(e.mtime);
      for (const e of le) bumpFromIso(e.mtime);
      for (const l of lessons) {
        bumpFromIso(l.verifiedAt);
      }
      setActivity(buckets);
    });
  }, [activeSlug, lessons]);

  const days: { date: string; count: number }[] = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const start = new Date(today);
  start.setDate(today.getDate() - 12 * 7 + 1);
  // Align to Sunday
  const dow = start.getDay();
  start.setDate(start.getDate() - dow);
  for (let i = 0; i < 12 * 7; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const iso = d.toISOString().slice(0, 10);
    days.push({ date: iso, count: activity[iso] ?? 0 });
  }
  const max = Math.max(1, ...days.map((d) => d.count));

  const cols: { date: string; count: number }[][] = [];
  for (let i = 0; i < days.length; i += 7) cols.push(days.slice(i, i + 7));

  return (
    <div className="flex gap-[3px]">
      {cols.map((col, ci) => (
        <div key={ci} className="flex flex-col gap-[3px]">
          {col.map((d) => {
            const intensity = d.count === 0 ? 0 : Math.min(4, Math.ceil((d.count / max) * 4));
            const bg = [
              "rgb(var(--c-bg-subtle))",
              "rgb(var(--c-accent) / 0.25)",
              "rgb(var(--c-accent) / 0.45)",
              "rgb(var(--c-accent) / 0.7)",
              "rgb(var(--c-accent))",
            ][intensity];
            const isSelected = selectedDay === d.date;
            return (
              <button
                key={d.date}
                title={`${d.date}: ${d.count}`}
                onClick={() =>
                  onSelectDay?.(isSelected ? null : d.date)
                }
                className={
                  "w-3 h-3 rounded-sm transition-transform hover:scale-125 " +
                  (isSelected ? "ring-2 ring-accent ring-offset-1 ring-offset-bg-canvas" : "")
                }
                style={{ background: bg }}
                aria-label={`${d.date}: ${d.count} activities`}
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}

/**
 * 30-day card-load forecast. Each bar = number of cards due that day.
 * Today highlights in accent; over-budget days (>20 cards) shade warning.
 */
function ForecastStrip({ cards }: { cards: SpacedRepetitionCard[] }) {
  const days = useMemo(() => {
    const out: { date: Date; count: number; isToday: boolean }[] = [];
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    for (let i = 0; i < 30; i++) {
      const d = new Date(start);
      d.setDate(d.getDate() + i);
      out.push({ date: d, count: 0, isToday: i === 0 });
    }
    const endMs = out[out.length - 1].date.getTime() + 24 * 3600 * 1000;
    for (const c of cards) {
      const dueMs = new Date(c.due ?? Date.now()).getTime();
      if (dueMs >= start.getTime() && dueMs < endMs) {
        const idx = Math.floor((dueMs - start.getTime()) / (24 * 3600 * 1000));
        if (idx >= 0 && idx < out.length) out[idx].count++;
      } else if (dueMs < start.getTime()) {
        out[0].count++; // overdue rolls onto today
      }
    }
    return out;
  }, [cards]);
  const max = Math.max(1, ...days.map((d) => d.count));
  const totalDue = days.reduce((acc, d) => acc + d.count, 0);
  if (cards.length === 0) return null;
  return (
    <div className="px-6 py-3 border-b border-border-subtle bg-bg-surface/60">
      <div className="flex items-end justify-between mb-2">
        <div className="text-[10px] uppercase tracking-wider text-text-muted">
          30-day forecast
        </div>
        <div className="text-[10.5px] text-text-muted">
          {totalDue} card{totalDue === 1 ? "" : "s"} coming up
        </div>
      </div>
      <div className="flex items-end gap-[3px] h-10">
        {days.map((d, i) => {
          const h = d.count === 0 ? 2 : Math.max(3, Math.round((d.count / max) * 100));
          const heavy = d.count > 20;
          const tone = d.isToday
            ? "bg-accent"
            : heavy
              ? "bg-warning/70"
              : d.count === 0
                ? "bg-bg-subtle"
                : "bg-accent/40";
          return (
            <div
              key={i}
              className={`flex-1 ${tone} rounded-sm transition-colors`}
              style={{ height: `${h}%` }}
              title={`${d.date.toLocaleDateString(undefined, { month: "short", day: "numeric" })} — ${d.count} card${d.count === 1 ? "" : "s"}`}
            />
          );
        })}
      </div>
    </div>
  );
}

export function ReviewQueueView() {
  const { activeSlug, lessons, openLesson, currentLessonId } = useCourses();
  const raw = useMarkdownFile("schedule.json");
  const { pushToast } = useUI();
  const recordGrade = useSrs((s) => s.recordGrade);
  const consumeUndo = useSrs((s) => s.consumeUndo);
  const lastGrade = useSrs((s) => s.lastGrade);

  const activeCourse = useCourses((s) => s.activeCourse);

  const [allCards, setAllCards] = useState<SpacedRepetitionCard[]>([]);
  const [queue, setQueue] = useState<SpacedRepetitionCard[]>([]);
  const [idx, setIdx] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editFront, setEditFront] = useState("");
  const [editBack, setEditBack] = useState("");

  // Active-recall loop state (per card).
  const [mode, setMode] = useState<"recall" | "manual">("recall");
  const [answer, setAnswer] = useState("");
  const [attempts, setAttempts] = useState<RecallAttempt[]>([]);
  const [grading, setGrading] = useState(false);
  const [gradeError, setGradeError] = useState<string | null>(null);
  const answerRef = React.useRef<HTMLTextAreaElement>(null);

  const resetCardState = React.useCallback(() => {
    setRevealed(false);
    setEditing(false);
    setAnswer("");
    setAttempts([]);
    setGrading(false);
    setGradeError(null);
  }, []);

  // Load + filter due cards on schedule.json change.
  useEffect(() => {
    try {
      const s: Schedule = JSON.parse(raw || '{"cards":[]}');
      const cards = s.cards ?? [];
      setAllCards(cards);
      setQueue(dueToday(cards));
      setIdx(0);
      resetCardState();
    } catch {
      setAllCards([]);
      setQueue([]);
    }
  }, [raw, resetCardState]);

  const card = queue[idx];

  // Merge a set of single-card updates against the LATEST on-disk schedule
  // (serialized in the main process). This never clobbers cards the SRS agent
  // appended between our read and write — the previous whole-file write did.
  const commitCardMerge = async (updates: SpacedRepetitionCard[]) => {
    if (!activeSlug) return;
    setAllCards((prev) => {
      const byId = new Map(prev.map((c) => [c.id, c]));
      for (const u of updates) byId.set(u.id, u);
      return Array.from(byId.values());
    });
    await window.api.courses.applyScheduleCards(activeSlug, updates);
  };

  // Deletion re-reads the freshest schedule under the same lock window before
  // filtering, minimizing the chance of dropping a concurrently-added card.
  const commitCardDelete = async (id: string) => {
    if (!activeSlug) return;
    const latest = await window.api.courses.readFile(activeSlug, "schedule.json");
    let cards: SpacedRepetitionCard[];
    try {
      cards = (JSON.parse(latest || '{"cards":[]}').cards ?? []) as SpacedRepetitionCard[];
    } catch {
      cards = allCards;
    }
    const next = cards.filter((c) => c.id !== id);
    setAllCards(next);
    await window.api.courses.writeFile(
      activeSlug,
      "schedule.json",
      JSON.stringify({ cards: next }, null, 2)
    );
  };

  const advance = () => {
    if (idx + 1 < queue.length) {
      setIdx(idx + 1);
      resetCardState();
    } else {
      setQueue([]);
    }
  };

  const grade = async (g: Grade) => {
    if (!activeSlug || !card) return;
    const updated = applyGrade(card, g);
    try {
      await commitCardMerge([updated]);
      recordGrade({ before: card, after: updated, slug: activeSlug, at: Date.now() });
      pushToast({
        kind: "success",
        title: g === "again" ? "See you in 1d" : `Next: ${updated.interval}d`,
        body: "Press U to undo.",
      });
      advance();
    } catch (e: any) {
      pushToast({ kind: "error", title: "Save failed", body: e.message });
    }
  };

  // Submit the typed answer for AI grading. Each submission is an attempt;
  // the learner may revise and resubmit until the answer is mastered.
  const submitAnswer = async () => {
    if (!activeSlug || !card || grading) return;
    if (!answer.trim()) {
      pushToast({ kind: "warn", title: "Write an answer first" });
      answerRef.current?.focus();
      return;
    }
    if (!activeCourse?.defaultModel) {
      pushToast({ kind: "error", title: "No model configured for this course" });
      return;
    }
    setGrading(true);
    setGradeError(null);
    try {
      const prompt = buildGraderPrompt(card, answer, attempts.length + 1);
      const res = await window.api.run.grade({
        courseSlug: activeSlug,
        prompt,
        model: activeCourse.defaultModel,
      });
      if (!res.ok) {
        setGradeError(res.error ?? "Grading failed.");
        pushToast({
          kind: "error",
          title: "Couldn't grade that",
          body: res.error ?? "Try again, or grade manually.",
        });
        return;
      }
      const report = parseGradeReport(res.text);
      setAttempts((prev) => [...prev, { answer: answer.trim(), report }]);
      if (report.score >= PERFECT_SCORE) {
        celebrate({ sound: useUI.getState().prefs?.soundOnMilestone ?? false });
      }
    } catch (e: any) {
      setGradeError(e?.message ?? String(e));
      pushToast({
        kind: "error",
        title: "Couldn't read the grade",
        body: "The model didn't return a clean result. Try again or grade manually.",
      });
    } finally {
      setGrading(false);
    }
  };

  // Lock in the scheduling grade. We schedule from the FIRST attempt so the
  // interval reflects genuine cold recall — even though the learner may have
  // polished the answer to perfection across later attempts.
  const commitRecall = async () => {
    if (!card || attempts.length === 0) return;
    const firstScore = attempts[0].report.score;
    await grade(scoreToGrade(firstScore));
  };

  const undo = async () => {
    if (!activeSlug) return;
    const frame = consumeUndo();
    if (!frame) {
      pushToast({ kind: "warn", title: "Nothing to undo" });
      return;
    }
    try {
      await commitCardMerge([frame.before]);
      // Re-queue the card at current position
      setQueue((q) => {
        const cur = [...q];
        const at = Math.max(0, idx - 1);
        cur.splice(at, 0, frame.before);
        return cur;
      });
      setIdx((i) => Math.max(0, i - 1));
      setRevealed(false);
      pushToast({ kind: "info", title: "Undone" });
    } catch (e: any) {
      pushToast({ kind: "error", title: "Undo failed", body: e.message });
    }
  };

  const suspend = async () => {
    if (!activeSlug || !card) return;
    const suspended: SpacedRepetitionCard = {
      ...card,
      due: new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString(),
    };
    await commitCardMerge([suspended]);
    pushToast({ kind: "info", title: "Card suspended", body: "Hidden for 30 days." });
    advance();
  };

  const deleteCard = async () => {
    if (!activeSlug || !card) return;
    if (!window.confirm("Delete this card permanently?")) return;
    await commitCardDelete(card.id);
    pushToast({ kind: "info", title: "Card deleted" });
    advance();
  };

  const beginEdit = () => {
    if (!card) return;
    setEditFront(card.front);
    setEditBack(card.back);
    setEditing(true);
  };

  const saveEdit = async () => {
    if (!card || !activeSlug) return;
    const updated: SpacedRepetitionCard = { ...card, front: editFront, back: editBack };
    await commitCardMerge([updated]);
    setQueue((q) => q.map((c) => (c.id === card.id ? updated : c)));
    setEditing(false);
    pushToast({ kind: "success", title: "Card updated" });
  };

  const openSource = () => {
    if (!card) return;
    const lessonId = card.source?.lessonId ?? card.lessonId;
    const sessionId = card.source?.sessionId;
    if (sessionId && activeSlug) {
      window.dispatchEvent(
        new CustomEvent("learner:goto", { detail: { view: "history" } })
      );
      void useSessions.getState().open(activeSlug, sessionId);
      return;
    }
    if (lessonId) {
      openLesson(lessonId);
      window.dispatchEvent(
        new CustomEvent("learner:goto", { detail: { view: "lessons" } })
      );
      return;
    }
    pushToast({ kind: "warn", title: "No source recorded for this card" });
  };

  // Keyboard. Deps include everything the handler closes over.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable))
        return;
      if (queue.length === 0) {
        if (e.key.toLowerCase() === "u" && lastGrade) {
          e.preventDefault();
          void undo();
        }
        return;
      }
      if (editing) return;
      // Shared shortcuts (both modes).
      if (e.key.toLowerCase() === "u") {
        e.preventDefault();
        void undo();
        return;
      } else if (e.key === "S" && e.shiftKey) {
        e.preventDefault();
        void suspend();
        return;
      } else if (e.key === "D" && e.shiftKey) {
        e.preventDefault();
        void deleteCard();
        return;
      } else if (e.key.toLowerCase() === "e") {
        e.preventDefault();
        beginEdit();
        return;
      }
      // Recall mode handles its own input inside the textarea; the only
      // global key is Enter to lock in once an answer has been graded.
      if (mode === "recall") {
        if (e.key === "Enter" && attempts.length > 0) {
          e.preventDefault();
          void commitRecall();
        }
        return;
      }
      // Manual (reveal + self-grade) mode.
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        setRevealed((r) => !r);
      } else if (e.key === "Escape") {
        setRevealed(false);
      } else if (revealed) {
        const map: Record<string, Grade> = {
          "1": "again",
          "2": "hard",
          "3": "good",
          "4": "easy",
        };
        const g = map[e.key];
        if (g) {
          e.preventDefault();
          void grade(g);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queue, idx, revealed, editing, lastGrade, allCards, activeSlug, mode, attempts]);

  const lesson = card?.lessonId
    ? lessons.find((l) => l.id === card.lessonId)
    : undefined;

  if (!activeSlug) return null;

  // Empty state with CTA
  if (!card) {
    const lastVerified = lessons
      .filter((l) => l.verifiedAt)
      .sort((a, b) => (b.verifiedAt ?? "").localeCompare(a.verifiedAt ?? ""))[0];
    const ctx = lastVerified
      ? {
          courseSlug: activeSlug,
          topic: "",
          title: "",
          level: "L2",
          hoursPerWeek: 1,
          currentRung: lastVerified.rung,
          date: new Date().toISOString().slice(0, 10),
          lessonId: lastVerified.id,
          lessonTitle: lastVerified.title,
          rungSlug: slugify(lastVerified.rung),
          lessonSlug: slugify(lastVerified.title),
        }
      : null;
    return (
      <div className="h-full flex flex-col">
        <Header title="Spaced repetition">
          <div className="text-[12px] text-text-muted">
            {allCards.length} card{allCards.length === 1 ? "" : "s"} in deck
          </div>
        </Header>
        <ForecastStrip cards={allCards} />
        <div className="flex-1 flex items-center justify-center p-8">
          <div className="max-w-md w-full text-center">
            <CheckCircle2 size={36} className="text-success/70 mx-auto mb-3" />
            <div className="text-[16px] font-semibold text-text-primary mb-1">
              Nothing due today
            </div>
            <div className="text-[13px] text-text-secondary mb-5">
              {allCards.length === 0
                ? "Your deck is empty."
                : `${allCards.length} card${allCards.length === 1 ? " is" : "s are"} in the deck and not yet due.`}
            </div>
            {ctx && (
              <div className="bg-bg-surface border border-border rounded p-4 text-left">
                <div className="text-[11px] uppercase tracking-wider text-text-muted mb-1">
                  Suggested
                </div>
                <div className="text-[12.5px] text-text-secondary mb-3">
                  Extract recall prompts from your most-recent verified lesson —{" "}
                  <span className="text-text-primary font-medium">
                    {lastVerified!.title}
                  </span>
                </div>
                <RunConfirm
                  skillId="spaced-repetition-scheduler"
                  prompt={buildPrompt("spaced-repetition-scheduler", ctx)}
                  outputTarget={SKILLS["spaced-repetition-scheduler"].outputHint(ctx)}
                  defaultModel={SKILLS["spaced-repetition-scheduler"].defaultModel}
                  label="Extract prompts"
                  onConfirm={(model, prompt) =>
                    useLessonUI.getState().startSession({
                      skillId: "spaced-repetition-scheduler",
                      courseSlug: activeSlug,
                      lessonId: lastVerified!.id,
                      model,
                      openingPrompt: prompt,
                    })
                  }
                />
              </div>
            )}
            {lastGrade && (
              <button
                onClick={() => void undo()}
                className="mt-4 text-[12px] text-text-muted hover:text-accent inline-flex items-center gap-1"
              >
                <Undo2 size={12} /> Undo last grade
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const intervals = previewIntervals(card);
  const isCloze = card.type === "cloze";

  return (
    <div className="h-full flex flex-col">
      <Header title="Spaced repetition">
        <div className="flex items-center gap-3 text-[12px] text-text-muted">
          <span className="tabular-nums">{idx + 1} / {queue.length}</span>
          <span className="h-1 w-32 bg-bg-subtle rounded overflow-hidden">
            <span
              className="block h-full bg-accent"
              style={{ width: `${((idx + 1) / queue.length) * 100}%` }}
            />
          </span>
        </div>
      </Header>
      <ForecastStrip cards={allCards} />
      <div className="flex-1 overflow-auto flex items-start justify-center p-8">
        <div className="max-w-2xl w-full">
          {/* Card header */}
          <div className="flex items-center justify-between text-[10.5px] uppercase tracking-wider text-text-muted mb-3">
            <span>{card.type}</span>
            <div className="flex items-center gap-3 normal-case tracking-normal">
              {card.lapses > 0 && (
                <span className="text-warning">{card.lapses} lapse{card.lapses === 1 ? "" : "s"}</span>
              )}
              <span>Interval {card.interval || 0}d</span>
            </div>
          </div>

          {/* Card body */}
          {editing ? (
            <CardEditor
              front={editFront}
              back={editBack}
              onFront={setEditFront}
              onBack={setEditBack}
              onCancel={() => setEditing(false)}
              onSave={() => void saveEdit()}
            />
          ) : (
            <div
              className={
                "rounded-lg border border-border bg-bg-surface p-6 shadow-[0_1px_0_rgba(255,255,255,0.02)_inset]"
              }
            >
              <div className={isCloze ? "font-mono text-[16px]" : "serif-body text-[18px]"}>
                <Md variant="compact">
                  {prepareCardText(card.front, {
                    kind: isCloze ? "cloze" : "other",
                    side: "front",
                  })}
                </Md>
              </div>
              {mode === "manual" && revealed && (
                <div className="mt-5 pt-5 border-t border-border-subtle text-text-secondary text-[15px]">
                  <Md variant="compact">
                    {prepareCardText(card.back, {
                      kind: isCloze ? "cloze" : "other",
                      side: "back",
                    })}
                  </Md>
                </div>
              )}
            </div>
          )}

          {/* Actions */}
          {!editing && (
            <>
              {mode === "recall" ? (
                <RecallLoop
                  answer={answer}
                  attempts={attempts}
                  grading={grading}
                  gradeError={gradeError}
                  intervals={intervals}
                  answerRef={answerRef}
                  onAnswerChange={setAnswer}
                  onSubmit={() => void submitAnswer()}
                  onCommit={() => void commitRecall()}
                  onRevise={() => answerRef.current?.focus()}
                  onSwitchManual={() => {
                    setMode("manual");
                    setRevealed(true);
                  }}
                />
              ) : revealed ? (
                <div className="mt-5">
                  <div className="text-center mb-3">
                    <button
                      onClick={() => setMode("recall")}
                      className="text-[11px] text-text-muted hover:text-accent inline-flex items-center gap-1"
                    >
                      <Send size={11} /> Back to typed recall
                    </button>
                  </div>
                  <GradeRow intervals={intervals} onGrade={(g) => void grade(g)} />
                </div>
              ) : (
                <div className="mt-5 text-center">
                  <button
                    onClick={() => setRevealed(true)}
                    className="inline-flex items-center gap-1.5 h-9 px-4 rounded bg-accent text-bg-canvas text-[13px] font-medium hover:bg-accent/90"
                  >
                    Reveal answer <span className="text-bg-canvas/60 text-[10px]">Space</span>
                  </button>
                </div>
              )}

              {/* Source + secondary actions */}
              <div className="mt-6 flex flex-wrap items-center gap-2 text-[11.5px] text-text-muted">
                <SourceChip card={card} lessonTitle={lesson?.title} onOpen={openSource} />
                <div className="flex-1" />
                <button
                  onClick={beginEdit}
                  title="Edit card (E)"
                  className="inline-flex items-center gap-1 hover:text-accent"
                >
                  <Pencil size={11} /> Edit
                </button>
                <button
                  onClick={() => void suspend()}
                  title="Suspend for 30 days (Shift+S)"
                  className="inline-flex items-center gap-1 hover:text-warning"
                >
                  <Pause size={11} /> Suspend
                </button>
                <button
                  onClick={() => void deleteCard()}
                  title="Delete card (Shift+D)"
                  className="inline-flex items-center gap-1 hover:text-danger"
                >
                  <Trash2 size={11} /> Delete
                </button>
                {lastGrade && (
                  <button
                    onClick={() => void undo()}
                    title="Undo last grade (U)"
                    className="inline-flex items-center gap-1 hover:text-accent"
                  >
                    <Undo2 size={11} /> Undo
                  </button>
                )}
              </div>

              <div className="text-[10px] text-text-muted mt-6 text-center">
                {mode === "recall"
                  ? "Type your answer · ⌘/Ctrl+Enter to grade · Enter to lock in · E edit · U undo · ⇧S suspend · ⇧D delete"
                  : "1 Again · 2 Hard · 3 Good · 4 Easy · Space reveal · E edit · U undo · ⇧S suspend · ⇧D delete"}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 *  RecallLoop — the active-recall grading loop.
 *
 *  The learner types an answer, submits it for AI grading, sees a score and a
 *  mechanism-level breakdown, then revises and resubmits until the answer is
 *  mastered. Scheduling is locked from the FIRST attempt (genuine cold recall),
 *  even though later attempts may reach a perfect score.
 * ───────────────────────────────────────────────────────────────────────────── */
function RecallLoop({
  answer,
  attempts,
  grading,
  gradeError,
  intervals,
  answerRef,
  onAnswerChange,
  onSubmit,
  onCommit,
  onRevise,
  onSwitchManual,
}: {
  answer: string;
  attempts: RecallAttempt[];
  grading: boolean;
  gradeError: string | null;
  intervals: Record<Grade, number>;
  answerRef: React.RefObject<HTMLTextAreaElement>;
  onAnswerChange: (v: string) => void;
  onSubmit: () => void;
  onCommit: () => void;
  onRevise: () => void;
  onSwitchManual: () => void;
}) {
  const latest = attempts[attempts.length - 1]?.report;
  const firstScore = attempts[0]?.report.score;
  const schedGrade = firstScore != null ? scoreToGrade(firstScore) : null;
  const perfected = latest ? latest.score >= PERFECT_SCORE : false;
  const best = attempts.reduce((m, a) => Math.max(m, a.report.score), 0);

  return (
    <div className="mt-5 space-y-4">
      {/* Answer input */}
      <div>
        <textarea
          ref={answerRef}
          autoFocus
          value={answer}
          disabled={grading}
          onChange={(e) => onAnswerChange(e.target.value)}
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
              e.preventDefault();
              onSubmit();
            }
          }}
          rows={4}
          placeholder="Write your answer from memory — full mechanism, not keywords…"
          className="w-full bg-bg-subtle border border-border rounded-lg p-3 text-[14px] leading-relaxed outline-none focus:border-accent resize-y disabled:opacity-60"
        />
        <div className="mt-2 flex items-center gap-2">
          <button
            onClick={onSubmit}
            disabled={grading}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded bg-accent text-bg-canvas text-[13px] font-medium hover:bg-accent/90 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {grading ? (
              <>
                <Loader2 size={14} className="animate-spin" /> Grading…
              </>
            ) : attempts.length === 0 ? (
              <>
                <Send size={14} /> Submit for grading
                <span className="text-bg-canvas/60 text-[10px]">⌘⏎</span>
              </>
            ) : (
              <>
                <Send size={14} /> Re-grade revision
                <span className="text-bg-canvas/60 text-[10px]">⌘⏎</span>
              </>
            )}
          </button>
          <div className="flex-1" />
          <button
            onClick={onSwitchManual}
            title="Skip typing — reveal the answer and grade yourself"
            className="text-[11px] text-text-muted hover:text-accent inline-flex items-center gap-1"
          >
            <Eye size={11} /> Reveal & self-grade
          </button>
        </div>
      </div>

      {gradeError && (
        <div className="flex items-start gap-2 rounded border border-danger/40 bg-danger/5 p-3 text-[12px] text-text-secondary">
          <AlertTriangle size={14} className="text-danger mt-0.5 shrink-0" />
          <div>
            <div className="text-danger font-medium">Grading failed</div>
            <div className="text-text-muted">{gradeError}</div>
          </div>
        </div>
      )}

      {/* Latest feedback */}
      {latest && (
        <div className="rounded-lg border border-border bg-bg-surface p-5 space-y-4">
          <div className="flex items-center gap-4">
            <ScoreRing score={latest.score} />
            <div className="min-w-0">
              <div className="text-[14px] font-semibold text-text-primary">
                {scoreBand(latest.score).label}
              </div>
              <div className="text-[12.5px] text-text-secondary leading-snug">
                {latest.verdict}
              </div>
              <div className="text-[10.5px] text-text-muted mt-1">
                Attempt {attempts.length}
                {attempts.length > 1 && ` · best ${best}/100`}
              </div>
            </div>
          </div>

          {latest.strengths.length > 0 && (
            <FeedbackList
              icon={<Check size={12} className="text-success" />}
              title="What you nailed"
              items={latest.strengths}
            />
          )}
          {latest.gaps.length > 0 && (
            <FeedbackList
              icon={<AlertTriangle size={12} className="text-warning" />}
              title="Gaps to close"
              items={latest.gaps}
            />
          )}

          {latest.idealAnswer && (
            <div className="rounded border border-border-subtle bg-bg-subtle p-3">
              <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-text-muted mb-1.5">
                <Target size={11} /> Model answer
              </div>
              <div className="text-[13px] text-text-secondary leading-relaxed">
                <Md variant="compact">{latest.idealAnswer}</Md>
              </div>
            </div>
          )}

          {latest.coaching && (
            <div className="flex items-start gap-2 text-[12.5px] text-accent">
              <Lightbulb size={14} className="mt-0.5 shrink-0" />
              <span>{latest.coaching}</span>
            </div>
          )}
        </div>
      )}

      {/* Commit / schedule row */}
      {latest && (
        <div
          className={
            "rounded-lg border p-4 " +
            (perfected
              ? "border-accent/40 bg-accent/5"
              : "border-border-subtle bg-bg-surface")
          }
        >
          <div className="flex items-center gap-3 flex-wrap">
            {!perfected && (
              <button
                onClick={onRevise}
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded border border-border text-text-primary text-[13px] hover:border-accent hover:text-accent"
              >
                <Pencil size={13} /> Refine your answer
              </button>
            )}
            <button
              onClick={onCommit}
              className={
                "inline-flex items-center gap-1.5 h-9 px-4 rounded text-[13px] font-medium " +
                (perfected
                  ? "bg-accent text-bg-canvas hover:bg-accent/90"
                  : "border border-border text-text-secondary hover:border-accent hover:text-accent")
              }
            >
              {perfected ? "Lock in & next" : "Accept & schedule"}
              <ArrowRight size={14} />
            </button>
            <div className="flex-1" />
            {schedGrade && (
              <div className="text-[11px] text-text-muted text-right">
                Scheduling:{" "}
                <span className="text-text-secondary capitalize">{schedGrade}</span> · next in{" "}
                <span className="text-text-secondary">{intervals[schedGrade]}d</span>
                <div className="text-[10px] text-text-muted/80">from first attempt</div>
              </div>
            )}
          </div>
          {!perfected && (
            <div className="text-[11px] text-text-muted mt-2">
              Keep refining to reach {PERFECT_SCORE}+ for a clean review — scheduling stays
              locked to your first attempt.
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function ScoreRing({ score }: { score: number }) {
  const band = scoreBand(score);
  const toneClass = {
    danger: "text-danger",
    warning: "text-warning",
    success: "text-success",
    accent: "text-accent",
  }[band.tone];
  const r = 22;
  const c = 2 * Math.PI * r;
  const dash = (Math.max(0, Math.min(100, score)) / 100) * c;
  return (
    <div className={"relative w-14 h-14 shrink-0 " + toneClass}>
      <svg viewBox="0 0 52 52" className="w-14 h-14 -rotate-90">
        <circle cx="26" cy="26" r={r} fill="none" stroke="currentColor" strokeWidth="4" opacity={0.15} />
        <circle
          cx="26"
          cy="26"
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${c}`}
          className="transition-[stroke-dasharray] duration-500"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-[15px] font-semibold tabular-nums text-text-primary">{score}</span>
      </div>
    </div>
  );
}

function FeedbackList({
  icon,
  title,
  items,
}: {
  icon: React.ReactNode;
  title: string;
  items: string[];
}) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wider text-text-muted mb-1.5">{title}</div>
      <ul className="space-y-1.5">
        {items.map((it, i) => (
          <li key={i} className="flex items-start gap-2 text-[12.5px] text-text-secondary leading-snug">
            <span className="mt-0.5 shrink-0">{icon}</span>
            <span>{it}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function SourceChip({
  card,
  lessonTitle,
  onOpen,
}: {
  card: SpacedRepetitionCard;
  lessonTitle?: string;
  onOpen: () => void;
}) {
  const src = card.source;
  const label = src?.sessionId
    ? `From session · ${src.skillId ?? "agent"}`
    : src?.lessonId || card.lessonId
      ? `From lesson · ${lessonTitle ?? card.lessonId}`
      : "Manual";
  const icon = src?.sessionId ? (
    <HistoryIcon size={11} />
  ) : (
    <BookOpen size={11} />
  );
  const clickable = !!(src?.sessionId || src?.lessonId || card.lessonId);
  return (
    <button
      type="button"
      disabled={!clickable}
      onClick={clickable ? onOpen : undefined}
      className={
        "inline-flex items-center gap-1.5 h-6 px-2 rounded border border-border-subtle bg-bg-subtle text-[11px] " +
        (clickable
          ? "hover:border-accent hover:text-accent cursor-pointer"
          : "opacity-60 cursor-default")
      }
      title={clickable ? "Open the source of this card" : "No source recorded"}
    >
      {icon}
      <span className="truncate max-w-[260px]">{label}</span>
      {src?.createdAt && (
        <span className="text-text-muted/80">· {formatRelative(src.createdAt)}</span>
      )}
    </button>
  );
}

function CardEditor({
  front,
  back,
  onFront,
  onBack,
  onCancel,
  onSave,
}: {
  front: string;
  back: string;
  onFront: (v: string) => void;
  onBack: (v: string) => void;
  onCancel: () => void;
  onSave: () => void;
}) {
  return (
    <div className="rounded-lg border border-accent/40 bg-bg-surface p-4 space-y-3">
      <div>
        <div className="text-[10px] uppercase tracking-wider text-text-muted mb-1">
          Front
        </div>
        <textarea
          autoFocus
          value={front}
          onChange={(e) => onFront(e.target.value)}
          rows={4}
          className="w-full bg-bg-subtle border border-border rounded p-2 text-[13px] outline-none focus:border-accent resize-y"
        />
      </div>
      <div>
        <div className="text-[10px] uppercase tracking-wider text-text-muted mb-1">
          Back
        </div>
        <textarea
          value={back}
          onChange={(e) => onBack(e.target.value)}
          rows={4}
          className="w-full bg-bg-subtle border border-border rounded p-2 text-[13px] outline-none focus:border-accent resize-y"
        />
      </div>
      <div className="flex justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={onCancel}>
          <X size={11} /> Cancel
        </Button>
        <Button variant="primary" size="sm" onClick={onSave}>
          <Check size={11} /> Save
        </Button>
      </div>
    </div>
  );
}

function GradeRow({
  intervals,
  onGrade,
}: {
  intervals: Record<Grade, number>;
  onGrade: (g: Grade) => void;
}) {
  const grades: { id: Grade; label: string; key: string; cls: string }[] = [
    {
      id: "again",
      label: "Again",
      key: "1",
      cls: "border-danger text-danger hover:bg-danger/10",
    },
    {
      id: "hard",
      label: "Hard",
      key: "2",
      cls: "border-warning text-warning hover:bg-warning/10",
    },
    {
      id: "good",
      label: "Good",
      key: "3",
      cls: "border-success text-success hover:bg-success/10",
    },
    {
      id: "easy",
      label: "Easy",
      key: "4",
      cls: "border-accent text-accent hover:bg-accent/10",
    },
  ];
  const max = Math.max(...grades.map((g) => intervals[g.id]));
  return (
    <div className="grid grid-cols-4 gap-2">
      {grades.map((g) => {
        const d = intervals[g.id];
        const pct = max === 0 ? 0 : Math.round((d / max) * 100);
        return (
          <button
            key={g.id}
            onClick={() => onGrade(g.id)}
            className={`flex flex-col items-stretch rounded border ${g.cls} px-3 py-2 transition-colors`}
          >
            <div className="flex items-center justify-between text-[13px]">
              <span className="font-medium">{g.label}</span>
              <span className="text-[10px] text-text-muted">{g.key}</span>
            </div>
            <div className="text-[10.5px] text-text-muted text-left mt-1.5">
              {d}d
            </div>
            <div className="mt-1 h-1 bg-bg-subtle rounded overflow-hidden">
              <div
                className={`h-full ${g.cls.split(" ")[0].replace("border-", "bg-")}`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </button>
        );
      })}
    </div>
  );
}

export function CourseSettingsView() {
  const { activeCourse, activeSlug, refresh, closeCourse } = useCourses();
  const { pushToast } = useUI();
  const [confirming, setConfirming] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);
  if (!activeCourse || !activeSlug) return null;

  const saveField = async (patch: any, label: string) => {
    try {
      await window.api.courses.update(activeSlug, patch);
      await refresh();
      pushToast({ kind: "success", title: `${label} saved` });
    } catch (e: any) {
      pushToast({ kind: "error", title: `Save failed`, body: e?.message ?? String(e) });
    }
  };

  return (
    <div className="h-full overflow-auto">
      <Header title="Course settings" />
      <div className="px-8 py-6 max-w-xl space-y-4">
        <SettingsField label="Title">
          <input
            defaultValue={activeCourse.title}
            onBlur={(e) => {
              if (e.target.value !== activeCourse.title)
                void saveField({ title: e.target.value }, "Title");
            }}
            className="w-full bg-bg-subtle border border-border rounded h-9 px-3 text-[13px] outline-none focus:border-accent"
          />
        </SettingsField>
        <SettingsField label="Current rung">
          <input
            defaultValue={activeCourse.currentRung}
            onBlur={(e) => {
              if (e.target.value !== activeCourse.currentRung)
                void saveField({ currentRung: e.target.value }, "Current rung");
            }}
            className="w-full bg-bg-subtle border border-border rounded h-9 px-3 text-[13px] outline-none focus:border-accent"
          />
        </SettingsField>
        <SettingsField label="Hours per week">
          <input
            type="number"
            min={1}
            max={80}
            defaultValue={activeCourse.hoursPerWeek}
            onBlur={(e) => {
              const v = parseInt(e.target.value) || 1;
              if (v !== activeCourse.hoursPerWeek)
                void saveField({ hoursPerWeek: v }, "Hours per week");
            }}
            className="w-full bg-bg-subtle border border-border rounded h-9 px-3 text-[13px] outline-none focus:border-accent"
          />
        </SettingsField>
        <SettingsField label="Additional context">
          <textarea
            defaultValue={activeCourse.additionalContext ?? ""}
            rows={4}
            onBlur={(e) => {
              const v = e.target.value.trim() || undefined;
              if (v !== activeCourse.additionalContext)
                void saveField({ additionalContext: v }, "Context");
            }}
            placeholder="Anything important the AI should know for this course (goals, constraints, style)…"
            className="w-full bg-bg-subtle border border-border rounded p-3 text-[13px] outline-none focus:border-accent resize-y"
          />
        </SettingsField>
        <div className="pt-3 flex gap-2 flex-wrap">
          <Button
            variant="secondary"
            onClick={() => window.api.courses.reveal(activeSlug)}
          >
            <Folder size={14} /> Reveal in Explorer
          </Button>
          <Button
            variant="secondary"
            onClick={async () => {
              await saveField(
                { archived: !activeCourse.archived },
                activeCourse.archived ? "Unarchived" : "Archived"
              );
            }}
            title={
              activeCourse.archived
                ? "Make this course active again"
                : "Hide this course from the Active tab on Home"
            }
          >
            {activeCourse.archived ? "Unarchive course" : "Archive course"}
          </Button>
        </div>

        <div className="pt-6 border-t border-border-subtle">
          <div className="text-[11px] uppercase tracking-wider text-danger mb-2">
            Danger zone
          </div>
          {!confirming ? (
            <Button variant="danger" onClick={() => setConfirming(true)}>
              <Trash2 size={14} /> Delete course
            </Button>
          ) : (
            <div className="rounded border border-danger/40 bg-danger/5 p-3 space-y-2">
              <div className="text-[12.5px] text-text-secondary">
                This permanently deletes every lesson, transcript, and review for{" "}
                <span className="text-text-primary font-medium">
                  {activeCourse.title}
                </span>
                . Type{" "}
                <code className="font-mono text-text-primary">{activeSlug}</code>{" "}
                to confirm.
              </div>
              <input
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                autoFocus
                placeholder={activeSlug}
                className="w-full bg-bg-subtle border border-border rounded h-9 px-3 text-[13px] outline-none focus:border-danger font-mono"
              />
              <div className="flex justify-end gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setConfirming(false);
                    setConfirmText("");
                  }}
                >
                  Cancel
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  disabled={confirmText !== activeSlug || deleting}
                  onClick={async () => {
                    setDeleting(true);
                    try {
                      await window.api.courses.delete(activeSlug);
                      pushToast({ kind: "success", title: "Course deleted" });
                      closeCourse();
                      refresh();
                    } catch (e: any) {
                      pushToast({
                        kind: "error",
                        title: "Delete failed",
                        body: e?.message ?? String(e),
                      });
                    } finally {
                      setDeleting(false);
                    }
                  }}
                >
                  {deleting ? "Deleting…" : "Delete permanently"}
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function SettingsField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="text-[11px] uppercase tracking-wider text-text-muted mb-1">
        {label}
      </div>
      {children}
    </div>
  );
}

function Header({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="h-12 px-6 border-b border-border flex items-center justify-between bg-bg-surface">
      <div className="text-[14px] font-semibold">{title}</div>
      <div>{children}</div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-[11px] uppercase tracking-wider text-text-muted mb-2">
        {title}
      </div>
      {children}
    </div>
  );
}

/**
 * Friendly empty state with optional icon, headline, body, and CTA.
 *
 * Backwards-compatible: callers passing just `text` get a small inline
 * version. Pass `icon` + `title` + `body` + (optionally) `cta` for the
 * richer presentation we use on top-level views.
 */
function EmptyState({
  text,
  icon,
  title,
  body,
  cta,
  compact,
}: {
  text?: string;
  icon?: React.ReactNode;
  title?: string;
  body?: React.ReactNode;
  cta?: React.ReactNode;
  compact?: boolean;
}) {
  // Compact path — keep the original tiny one-liner for inline cases
  // (e.g. empty side-panels) where a hero-style block would feel too big.
  if (compact || (text && !title && !icon && !cta)) {
    return (
      <div className="text-text-muted text-[13px] italic mt-6 text-center px-4">
        {text}
      </div>
    );
  }
  return (
    <div className="h-full flex items-center justify-center p-8">
      <div className="max-w-sm w-full text-center">
        {icon && (
          <div className="mx-auto mb-3 inline-flex items-center justify-center w-11 h-11 rounded-full bg-bg-subtle text-text-muted">
            {icon}
          </div>
        )}
        {title && (
          <div className="text-[15px] font-semibold text-text-primary mb-1">
            {title}
          </div>
        )}
        {(body || text) && (
          <div className="text-[12.5px] text-text-secondary leading-relaxed">
            {body ?? text}
          </div>
        )}
        {cta && <div className="mt-4 flex items-center justify-center gap-2">{cta}</div>}
      </div>
    </div>
  );
}

