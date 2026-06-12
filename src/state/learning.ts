import { create } from "zustand";
import {
  DEFAULT_LEARNING_PROGRESS,
  LearningProgressSchema,
  type LearningProgress,
  type Schedule,
} from "../../electron/fs/schemas";
import {
  computePlan,
  type OrchestratorPlan,
  type OrchestratorStep,
} from "@/lib/orchestrator";
import { useCourses } from "@/state/courses";
import { useLessonUI } from "@/state/lessonUI";
import { viewForSkill } from "@/lib/relations";

/** Fire the navigation event that jumps the dashboard to a section. */
function gotoView(view: string | null): void {
  if (!view || typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent("learner:goto", { detail: { view } })
  );
}

/**
 * Skills whose orchestrator step must NOT be auto-completed when a run ends.
 * The diagnostic's "diagnose-<rung>" step is only done once the learner has
 * answered AND grading completes — that is driven explicitly from the
 * interactive page via `completeDiagnostic`, not by the generate run ending.
 */
const NO_AUTO_COMPLETE_ON_RUN = new Set<string>(["knowledge-diagnostician"]);

/**
 * Orchestrator lifecycle. `idle` = no active course; `loading` = first compute
 * in flight; `ready` = a plan exists (which may legitimately have no `current`
 * step = "all caught up"); `error` = compute failed and the UI must offer a
 * retry instead of an eternal spinner.
 */
export type OrchestratorStatus = "idle" | "loading" | "ready" | "error";

interface LearningState {
  plan: OrchestratorPlan | null;
  progress: LearningProgress;
  loading: boolean;
  status: OrchestratorStatus;
  error: string | null;
  justCompletedAt: number;
  /** Step whose session is currently in-flight. Cleared on session-end. */
  pendingSessionStep: OrchestratorStep | null;
  recompute: () => Promise<void>;
  markStepCompleted: (
    step: OrchestratorStep,
    meta?: { runId?: string }
  ) => Promise<void>;
  acknowledgeGate: (stepId: string) => Promise<void>;
  skipStep: (stepId: string, reason?: string) => Promise<void>;
  unskipAll: () => Promise<void>;
  setAutoAdvance: (v: boolean) => Promise<void>;
  /** Called when an agent run ends (non-session). */
  onRunEnded: (runId: string, skillId: string) => Promise<void>;
  /** Marks the diagnose step for a rung complete (driven by the interactive
   *  page once grading finishes). */
  completeDiagnostic: (rungSlug: string) => Promise<void>;
  /** Prune progress entries that reference a now-deleted lesson, so
   *  progress.json stays bounded and doesn't point at missing content. */
  pruneForDeletedLesson: (lessonId: string) => Promise<void>;
  /** Called when a session is started. We remember the step so we can
   *  complete it when the session ends. */
  noteSessionStarted: (step: OrchestratorStep) => void;
  /** Called when SessionView closes. Pass the session's skillId so the UI can
   *  jump to the section that owns the session's output (e.g. a Socratic
   *  session lands the learner on Reviews where its outcome was written). */
  onSessionEnded: (skillId?: string) => Promise<void>;
  reset: () => void;
}

async function loadProgress(slug: string): Promise<LearningProgress> {
  try {
    const raw = await window.api.courses.readFile(slug, "progress.json");
    if (!raw) return { ...DEFAULT_LEARNING_PROGRESS };
    const parsed = LearningProgressSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : { ...DEFAULT_LEARNING_PROGRESS };
  } catch {
    return { ...DEFAULT_LEARNING_PROGRESS };
  }
}

async function saveProgress(slug: string, p: LearningProgress): Promise<void> {
  await window.api.courses.writeFile(slug, "progress.json", JSON.stringify(p, null, 2));
}

async function readTextSafe(slug: string, rel: string): Promise<string> {
  try {
    return (await window.api.courses.readFile(slug, rel)) ?? "";
  } catch {
    return "";
  }
}

async function readSchedule(slug: string): Promise<Schedule | null> {
  try {
    const raw = await window.api.courses.readFile(slug, "schedule.json");
    if (!raw) return null;
    const obj = JSON.parse(raw);
    return { cards: Array.isArray(obj.cards) ? obj.cards : [] };
  } catch {
    return null;
  }
}

export const useLearning = create<LearningState>((set, get) => ({
  plan: null,
  progress: { ...DEFAULT_LEARNING_PROGRESS },
  loading: false,
  status: "idle",
  error: null,
  justCompletedAt: 0,
  pendingSessionStep: null,

  async recompute() {
    const { activeCourse, activeSlug, lessons } = useCourses.getState();
    if (!activeCourse || !activeSlug) {
      set({ plan: null, status: "idle", loading: false, error: null });
      return;
    }
    // Only show the loading state on the very first compute; subsequent
    // recomputes (after a step completes, or an fs change) keep the existing
    // plan visible so the UI never flashes a spinner mid-session.
    set((s) => ({
      loading: true,
      status: s.plan ? s.status : "loading",
      error: null,
    }));
    try {
      const [curriculum, sources, frontier, models, journal, weakSpots, schedule, progress] =
        await Promise.all([
          readTextSafe(activeSlug, "curriculum.md"),
          readTextSafe(activeSlug, "sources.md"),
          readTextSafe(activeSlug, "frontier.md"),
          readTextSafe(activeSlug, "models.md"),
          readTextSafe(activeSlug, "journal.md"),
          readTextSafe(activeSlug, "weak-spots.md"),
          readSchedule(activeSlug),
          loadProgress(activeSlug),
        ]);
      const today = new Date().toISOString().slice(0, 10);
      const plan = computePlan({
        course: activeCourse,
        lessons,
        files: { curriculum, sources, frontier, models, journal, weakSpots },
        schedule,
        progress,
        today,
      });
      set({ plan, progress, loading: false, status: "ready", error: null });
    } catch (e) {
      console.error("[learning.recompute] failed", e);
      set({
        loading: false,
        status: "error",
        error: e instanceof Error ? e.message : String(e),
      });
    }
  },

  async markStepCompleted(step, meta) {
    const { activeSlug } = useCourses.getState();
    if (!activeSlug) return;
    const progress = get().progress;
    // Idempotent — don't double-log
    if (progress.completedSteps.some((s) => s.stepId === step.id && s.runId === meta?.runId)) {
      return;
    }
    const nowIso = new Date().toISOString();
    const next: LearningProgress = {
      ...progress,
      completedSteps: [
        ...progress.completedSteps,
        { stepId: step.id, at: nowIso, runId: meta?.runId, skillId: step.skillId },
      ],
      ranAt: step.skillId
        ? { ...progress.ranAt, [step.skillId]: nowIso }
        : progress.ranAt,
    };
    await saveProgress(activeSlug, next);
    set({ progress: next, justCompletedAt: Date.now() });
    await get().recompute();
  },

  async acknowledgeGate(stepId) {
    const { activeSlug } = useCourses.getState();
    if (!activeSlug) return;
    const progress = get().progress;
    if (progress.acknowledgedGates.includes(stepId)) return;
    const next: LearningProgress = {
      ...progress,
      acknowledgedGates: [...progress.acknowledgedGates, stepId],
      completedSteps: [
        ...progress.completedSteps,
        { stepId, at: new Date().toISOString() },
      ],
    };
    await saveProgress(activeSlug, next);
    set({ progress: next, justCompletedAt: Date.now() });
    await get().recompute();
  },

  async skipStep(stepId, reason) {
    const { activeSlug } = useCourses.getState();
    if (!activeSlug) return;
    const progress = get().progress;
    if (progress.skipped.includes(stepId)) return;
    const trimmed = reason?.trim();
    const next: LearningProgress = {
      ...progress,
      skipped: [...progress.skipped, stepId],
      skipReasons: trimmed
        ? { ...(progress.skipReasons ?? {}), [stepId]: trimmed }
        : (progress.skipReasons ?? {}),
    };
    await saveProgress(activeSlug, next);
    set({ progress: next, justCompletedAt: Date.now() });
    await get().recompute();
  },

  async unskipAll() {
    const { activeSlug } = useCourses.getState();
    if (!activeSlug) return;
    const next: LearningProgress = { ...get().progress, skipped: [] };
    await saveProgress(activeSlug, next);
    set({ progress: next });
    await get().recompute();
  },

  async setAutoAdvance(v) {
    const { activeSlug } = useCourses.getState();
    if (!activeSlug) return;
    const next: LearningProgress = { ...get().progress, autoAdvance: v };
    await saveProgress(activeSlug, next);
    set({ progress: next });
  },

  async onRunEnded(runId, skillId) {
    const plan = get().plan;
    if (!plan) {
      await get().recompute();
      return;
    }
    const { completedSteps, skipped } = get().progress;
    const completedIds = new Set(completedSteps.map((s) => s.stepId));
    const skippedIds = new Set(skipped);
    // Only consider steps that haven't already been completed or skipped —
    // otherwise an out-of-band run (user clicked the action directly instead
    // of the "Today" step) would credit a step that was already done.
    const candidates = [plan.current, ...plan.queue].filter(
      (s): s is OrchestratorStep =>
        !!s &&
        s.kind === "agent" &&
        s.skillId === skillId &&
        !completedIds.has(s.id) &&
        !skippedIds.has(s.id)
    );
    const match = candidates[0];
    if (match && !NO_AUTO_COMPLETE_ON_RUN.has(skillId)) {
      await get().markStepCompleted(match, { runId });
    } else {
      // Pick up any files the run wrote (e.g. the diagnostic JSON) so the
      // Reviews view and orchestrator refresh, without crediting the step.
      await get().recompute();
    }
    // Auto-navigate to the section that owns the produced output.
    gotoView(viewForSkill(skillId));
  },

  async completeDiagnostic(rungSlug) {
    const stepId = `diagnose-${rungSlug}`;
    const { progress } = get();
    if (progress.completedSteps.some((s) => s.stepId === stepId)) return;
    await get().markStepCompleted(
      {
        id: stepId,
        phase: "diagnose",
        kind: "agent",
        title: "Diagnostic graded",
        rationale: "",
        skillId: "knowledge-diagnostician",
      } as OrchestratorStep,
    );
  },

  async pruneForDeletedLesson(lessonId) {
    const { activeSlug } = useCourses.getState();
    if (!activeSlug || !lessonId) return;
    const progress = get().progress;
    const refsLesson = (s: string | undefined) => !!s && s.includes(lessonId);
    const completedSteps = progress.completedSteps.filter(
      (s) => !refsLesson(s.stepId)
    );
    const ranAt = { ...progress.ranAt };
    const skipped = progress.skipped.filter((id) => !refsLesson(id));
    const skipReasons = Object.fromEntries(
      Object.entries(progress.skipReasons ?? {}).filter(([id]) => !refsLesson(id))
    );
    if (
      completedSteps.length === progress.completedSteps.length &&
      skipped.length === progress.skipped.length
    ) {
      return;
    }
    const next: LearningProgress = {
      ...progress,
      completedSteps,
      ranAt,
      skipped,
      skipReasons,
    };
    await saveProgress(activeSlug, next);
    set({ progress: next });
  },

  noteSessionStarted(step) {
    set({ pendingSessionStep: step });
  },

  async onSessionEnded(skillId) {
    const step = get().pendingSessionStep;
    set({ pendingSessionStep: null });
    if (step) {
      // Honesty gate: a verify/teach-back step is only "done" if the agent
      // actually wrote `verifiedAt` to the lesson's meta.json. If the learner
      // bailed or failed the exam, closing the pane must NOT credit the step
      // (which previously polluted progress + History).
      const isVerify =
        step.phase === "verify" ||
        skillId === "socratic-examiner" ||
        skillId === "feynman-coach";
      if (isVerify) {
        try {
          await useCourses.getState().reloadLessons();
        } catch {
          // ignore
        }
        const lessonId = step.id.startsWith("verify-")
          ? step.id.slice("verify-".length)
          : undefined;
        const lesson = lessonId
          ? useCourses.getState().lessons.find((l) => l.id === lessonId)
          : undefined;
        if (lesson?.verifiedAt) {
          await get().markStepCompleted(step);
        } else {
          // Not verified — don't credit; just refresh the plan.
          await get().recompute();
        }
      } else {
        await get().markStepCompleted(step);
      }
    } else {
      await get().recompute();
    }
    // Only leave the Sessions view once the last pane has closed; otherwise
    // stay so the next open pane stays visible. When the last one closes,
    // navigate to the section that owns this session's output (e.g. Reviews
    // for a Socratic session) so the learner lands where it was written.
    const sessionsRemain = useLessonUI.getState().openSessions.length > 0;
    if (!sessionsRemain) {
      gotoView(viewForSkill(skillId ?? step?.skillId ?? ""));
    }
  },

  reset() {
    set({
      plan: null,
      progress: { ...DEFAULT_LEARNING_PROGRESS },
      loading: false,
      status: "idle",
      error: null,
      justCompletedAt: 0,
      pendingSessionStep: null,
    });
  },
}));
