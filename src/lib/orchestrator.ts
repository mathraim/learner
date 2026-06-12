import { SKILLS, type SkillContext } from "./skills";
import {
  buildPrompt,
  buildCardExtractionPrompt,
  buildModelCurationPrompt,
  slug as slugify,
} from "./prompts";
import type {
  CourseManifest,
  LearningProgress,
  ModelSelection,
  Schedule,
} from "../../electron/fs/schemas";
import type { LessonRef } from "../../electron/ipc/channels";

/* ─────────────────────────────────────────────────────────────────────────────
 * Types
 * ───────────────────────────────────────────────────────────────────────────── */

export type Phase =
  | "bootstrap"
  | "sources"
  | "review"
  | "diagnose"
  | "teach"
  | "read"
  | "verify"
  | "retain"
  | "drill"
  | "project"
  | "build"
  | "critique"
  | "advance"
  | "frontier"
  | "models"
  | "complete";

export interface OrchestratorStep {
  id: string;
  phase: Phase;
  kind: "agent" | "gate";
  title: string;
  rationale: string;
  /** Suggested user time investment, e.g. "10–25 min". Honest, not a promise. */
  estimate?: string;
  /** Rough wall-clock minutes for the user (used for today's burndown). */
  minutes?: number;
  /** Agent steps only. */
  skillId?: string;
  prompt?: string;
  outputTarget?: string;
  model?: ModelSelection;
  /** Gate steps only — label of the button that acknowledges the gate. */
  gateLabel?: string;
  /** Gate steps only — small markdown body shown above the button. */
  gateBody?: string;
  /** If false, the UI hides the Skip control (used for trivial/idle steps). */
  optionalSkip?: boolean;
  /**
   * Agent steps only. When true, the step runs as a one-shot *background* run
   * even if its skill is normally a live session. Used by the orchestrator to
   * invoke session/selection skills (spaced-repetition extraction, model
   * curation) non-interactively so the loop closes without a chat.
   */
  forceBackground?: boolean;
}

export interface RungSummary {
  name: string;
  slug: string;
  taught: number;
  verified: number;
  /** Heuristic total — we don't know the planned lesson count, so we use
   *  max(taught, 3) so the bar visualizes "some target" without lying. */
  estimatedTotal: number;
  isCurrent: boolean;
  isComplete: boolean;
}

export interface TodayBudget {
  /** Sum of `minutes` across the next ~5 steps. */
  plannedMinutes: number;
  /** Daily budget from hoursPerWeek / 5 weekdays, in minutes. */
  dailyBudgetMinutes: number;
}

/** One milestone in the current rung's learning cycle, for the Today loop
 *  tracker. `done` reflects real progress; exactly one stage is `current`. */
export interface LoopStage {
  key: string;
  label: string;
  done: boolean;
  current: boolean;
  /** Optional glanceable detail, e.g. "2 verified". */
  detail?: string;
}

export interface OrchestratorPlan {
  current: OrchestratorStep | null;
  queue: OrchestratorStep[];
  phase: Phase;
  rungs: RungSummary[];
  budget: TodayBudget;
  /** The current rung's cycle, in order, with done/current status. */
  loop: LoopStage[];
  /** Count of still-open weak spots (from weak-spots.md). */
  weakSpots: number;
}

/** Maps an orchestrator phase to the loop stage it belongs to (read folds into
 *  verify; bootstrap/sources/frontier/review/complete map to no rung stage). */
const PHASE_TO_STAGE: Partial<Record<Phase, string>> = {
  diagnose: "diagnose",
  teach: "teach",
  read: "verify",
  verify: "verify",
  retain: "retain",
  models: "models",
  drill: "drill",
  project: "project",
  build: "build",
  critique: "critique",
  advance: "advance",
};

export interface OrchestratorInputs {
  course: CourseManifest;
  lessons: LessonRef[];
  files: {
    curriculum: string;
    sources: string;
    frontier: string;
    models: string;
    journal: string;
    weakSpots: string;
  };
  schedule: Schedule | null;
  progress: LearningProgress;
  today: string; // YYYY-MM-DD
}

/* ─────────────────────────────────────────────────────────────────────────────
 * Helpers
 * ───────────────────────────────────────────────────────────────────────────── */

export function parseRungs(md: string): string[] {
  if (!md) return [];
  const lines = md.split(/\r?\n/);
  const rungs: string[] = [];
  for (const line of lines) {
    const m = line.match(/^#{1,6}\s+(Rung\s+\d+\b[^\n]*)$/i);
    if (m) {
      const cleaned = m[1].replace(/\s+/g, " ").trim();
      if (!rungs.includes(cleaned)) rungs.push(cleaned);
    }
  }
  return rungs;
}

function normalize(s: string): string {
  return s.toLowerCase().replace(/\s+/g, " ").trim();
}

function currentRungIndex(rungs: string[], currentRung: string): number {
  const target = normalize(currentRung);
  let idx = rungs.findIndex((r) => normalize(r) === target);
  if (idx >= 0) return idx;
  const numMatch = target.match(/rung\s+(\d+)/);
  if (numMatch) {
    const n = numMatch[1];
    idx = rungs.findIndex((r) => normalize(r).startsWith(`rung ${n}`));
    if (idx >= 0) return idx;
  }
  return 0;
}

/** Rough count of still-open weak spots in weak-spots.md: markdown list items
 *  that are NOT struck through, checked off, or annotated as resolved. Used to
 *  make the drill step honest about what it's targeting and to surface
 *  outstanding gaps on Today. Intentionally lenient — the file is LLM-written. */
export function countOpenWeakSpots(md: string): number {
  if (!md) return 0;
  let n = 0;
  for (const raw of md.split(/\r?\n/)) {
    const line = raw.trim();
    if (!/^([-*•]|\d+\.)\s+/.test(line)) continue;
    if (/\[x\]/i.test(line)) continue; // checked-off task
    if (/(^|\s)~~.+~~/.test(line)) continue; // struck through
    if (/\b(resolved|cleared|fixed|closed)\b/i.test(line)) continue;
    if (/[✓✔]/.test(line)) continue;
    n++;
  }
  return n;
}

function dueCount(schedule: Schedule | null, today: string): number {
  if (!schedule) return 0;
  return (schedule.cards ?? []).filter((c) => c.due.slice(0, 10) <= today).length;
}

function nextLessonNN(lessons: LessonRef[]): string {
  let max = 0;
  for (const l of lessons) {
    const m = l.id.match(/^(\d+)/);
    if (m) max = Math.max(max, parseInt(m[1], 10));
  }
  return String(max + 1).padStart(2, "0");
}

function makeCtx(
  course: CourseManifest,
  today: string,
  overrides: Partial<SkillContext> = {}
): SkillContext {
  return {
    courseSlug: course.slug,
    topic: course.topic,
    title: course.title,
    additionalContext: course.additionalContext,
    level: course.level,
    hoursPerWeek: course.hoursPerWeek,
    currentRung: course.currentRung,
    date: today,
    rungSlug: slugify(course.currentRung),
    ...overrides,
  };
}

function stepDone(progress: LearningProgress, stepId: string): boolean {
  return progress.completedSteps.some((s) => s.stepId === stepId);
}

/** Treat an explicitly-skipped step as "resolved" for advancement purposes, so
 *  skipping an enrichment step (e.g. model curation) never deadlocks the rung.
 *  Structural steps that must not be bypassed are marked optionalSkip:false. */
function doneOrSkipped(progress: LearningProgress, stepId: string): boolean {
  return stepDone(progress, stepId) || progress.skipped.includes(stepId);
}

function daysSince(iso: string | undefined, today: string): number | null {
  if (!iso) return null;
  const a = new Date(today).getTime();
  const b = new Date(iso.slice(0, 10)).getTime();
  if (isNaN(a) || isNaN(b)) return null;
  return Math.round((a - b) / 86_400_000);
}

function lastRunFor(
  progress: LearningProgress,
  skillId: string
): { at: string; days: number | null } | null {
  const stamp = progress.ranAt[skillId];
  if (!stamp) return null;
  return { at: stamp, days: daysSince(stamp, new Date().toISOString().slice(0, 10)) };
}

const READING_QUESTIONS = [
  "What's the single mechanism this lesson is teaching? State it in one sentence without referencing the text.",
  "Pick the worked example. Could you reconstruct it from scratch with a different concrete instance?",
  "What does this *not* cover? What edge cases would break the claim?",
  "Where in your existing knowledge does this attach? Which earlier concept is the prerequisite?",
];

/* ─────────────────────────────────────────────────────────────────────────────
 * Step builders
 * ───────────────────────────────────────────────────────────────────────────── */

function buildAgentStep(
  skillId: string,
  ctx: SkillContext,
  partial: Omit<OrchestratorStep, "skillId" | "prompt" | "outputTarget" | "model" | "kind">,
  opts: {
    /** Override the template prompt (for orchestrated intents). */
    promptOverride?: string;
    /** Override the output-target hint string. */
    outputOverride?: string;
    /** Run as a one-shot background run even if the skill is a session. */
    forceBackground?: boolean;
  } = {}
): OrchestratorStep {
  const skill = SKILLS[skillId];
  return {
    optionalSkip: true,
    ...partial,
    kind: "agent",
    skillId,
    prompt: opts.promptOverride ?? buildPrompt(skillId, ctx),
    outputTarget: opts.outputOverride ?? skill?.outputHint(ctx) ?? "",
    model: skill?.defaultModel,
    ...(opts.forceBackground ? { forceBackground: true } : {}),
  };
}

function buildGateStep(
  partial: Omit<OrchestratorStep, "kind">
): OrchestratorStep {
  return { optionalSkip: true, ...partial, kind: "gate" };
}

/* ─────────────────────────────────────────────────────────────────────────────
 * Rung ladder
 * ───────────────────────────────────────────────────────────────────────────── */

export function buildRungLadder(
  rungs: string[],
  lessons: LessonRef[],
  currentRung: string
): RungSummary[] {
  const currentIdx = currentRungIndex(rungs, currentRung);
  const norm = (s: string) => normalize(s);
  return rungs.map((r, i) => {
    const rungLessons = lessons.filter((l) => norm(l.rung) === norm(r));
    const taught = rungLessons.filter((l) => l.hasContent).length;
    const verified = rungLessons.filter((l) => l.verifiedAt).length;
    const estimatedTotal = Math.max(rungLessons.length, 3);
    return {
      name: r,
      slug: slugify(r),
      taught,
      verified,
      estimatedTotal,
      isCurrent: i === currentIdx,
      isComplete: i < currentIdx,
    };
  });
}

/* ─────────────────────────────────────────────────────────────────────────────
 * The orchestrator
 * ───────────────────────────────────────────────────────────────────────────── */

export function computePlan(input: OrchestratorInputs): OrchestratorPlan {
  const { course, lessons, files, schedule, progress, today } = input;
  const steps: OrchestratorStep[] = [];

  /* Phase: bootstrap — curriculum */
  if (!files.curriculum.trim()) {
    const ctx = makeCtx(course, today);
    steps.push(
      buildAgentStep("curriculum-architect", ctx, {
        id: "bootstrap-curriculum",
        phase: "bootstrap",
        title: "Build your curriculum",
        rationale:
          "Before anything else, we design the named-rung roadmap from your current level to world-class. Everything downstream chains off this file.",
        estimate: "1 run · ~3 min",
        minutes: 3,
        optionalSkip: false,
      })
    );
    return finalize(steps, [], course);
  }

  const openWeakSpots = countOpenWeakSpots(files.weakSpots);
  const rungs = parseRungs(files.curriculum);
  const rungIdx = currentRungIndex(rungs, course.currentRung);
  const nextRung = rungs[rungIdx + 1];
  const rung = course.currentRung;
  const rungSlug = slugify(rung);
  const ladder = buildRungLadder(rungs, lessons, rung);

  /* Phase: bootstrap — sources */
  if (!files.sources.trim()) {
    const ctx = makeCtx(course, today);
    steps.push(
      buildAgentStep("source-curator", ctx, {
        id: "bootstrap-sources",
        phase: "sources",
        title: "Curate sources for the full curriculum",
        rationale:
          "Books, papers, lectures, communities — ranked and ordered per rung. Done once; refreshed when a rung opens.",
        estimate: "1 run · ~3 min",
        minutes: 3,
      })
    );
  }

  /* Phase: interleaved review — SR cards due (only if a card pool exists) */
  const due = dueCount(schedule, today);
  if (due > 0) {
    steps.push(
      buildGateStep({
        id: "review-due",
        phase: "review",
        title: `Review ${due} card${due === 1 ? "" : "s"} due today`,
        rationale:
          "Spaced repetition cards from previous lessons are due. Clearing them protects retention before new content lands.",
        estimate: `~${Math.max(2, Math.ceil(due * 0.4))} min`,
        minutes: Math.max(2, Math.ceil(due * 0.4)),
        gateLabel: "Open review queue",
        gateBody:
          "Opens the Spaced Repetition view. Grade each card 1/2/3/4 (Again/Hard/Good/Easy).",
        optionalSkip: false,
      })
    );
  }

  /* Phase: diagnose — current rung */
  const diagId = `diagnose-${rungSlug}`;
  if (!stepDone(progress, diagId)) {
    const ctx = makeCtx(course, today);
    const last = lastRunFor(progress, "knowledge-diagnostician");
    const rationaleExtra = last?.days != null
      ? ` (Last diagnostic: ${last.days}d ago.)`
      : "";
    steps.push(
      buildAgentStep("knowledge-diagnostician", ctx, {
        id: diagId,
        phase: "diagnose",
        title: `Diagnose your baseline on ${rung}`,
        rationale:
          "Probe what you actually know before teaching. This generates an interactive diagnostic in Diagnose — answer each probe there, then submit for grading. Calibration dictates everything downstream: too low wastes hours; too high creates illusions of understanding." +
          rationaleExtra,
        estimate: "~20 min · answer in Diagnose",
        minutes: 20,
      })
    );
  }

  const rungLessons = lessons.filter(
    (l) => normalize(l.rung) === normalize(rung)
  );
  const taught = rungLessons.filter((l) => l.hasContent);
  // A lesson is verified if meta.json has verifiedAt OR if the verify step was
  // completed in progress (guards against the case where the agent ran and the
  // step was marked complete but verifiedAt was never written to meta.json).
  const isVerified = (l: { id: string; verifiedAt?: string }) =>
    !!l.verifiedAt || stepDone(progress, `verify-${l.id}`);
  const verified = rungLessons.filter(isVerified);
  const unverifiedTaught = taught.filter((l) => !isVerified(l));

  const MIN_RUNG_LESSONS = 2;
  const staged = rungLessons
    .filter((l) => !l.hasContent)
    .sort((a, b) => a.id.localeCompare(b.id));

  /* Phase: read → verify — for each unverified taught lesson */
  for (const lesson of unverifiedTaught) {
    const readGateId = `read-${lesson.id}`;
    if (!progress.acknowledgedGates.includes(readGateId)) {
      const questions = READING_QUESTIONS.map((q) => `• ${q}`).join("\n");
      steps.push(
        buildGateStep({
          id: readGateId,
          phase: "read",
          title: `Read "${lesson.title}"`,
          rationale:
            "The lesson is written. Read actively — highlight key claims, note questions in the right rail, work derivations in the margin. Only mark it read when you can summarize the mechanism in one paragraph.",
          estimate: "~25–45 min focused",
          minutes: 35,
          gateLabel: "I've read and engaged — continue",
          gateBody:
            "Hold yourself to these questions before continuing:\n\n" + questions,
        })
      );
      continue;
    }

    const ctx = makeCtx(course, today, {
      lessonId: lesson.id,
      lessonTitle: lesson.title,
      lessonSlug: slugify(lesson.title),
    });
    steps.push(
      buildAgentStep("socratic-examiner", ctx, {
        id: `verify-${lesson.id}`,
        phase: "verify",
        title: `Oral exam on "${lesson.title}"`,
        rationale:
          "Chained Socratic probes verify mechanism-level understanding. If you can't answer cleanly under pressure, you don't actually know it yet. Prefer to prove it by teaching? Run \"Let me explain it back\" (Feynman) from Actions instead — it also sets verifiedAt and advances the loop.",
        estimate: "session · ~30–45 min",
        minutes: 35,
      })
    );
  }

  /* Phase: retain — seed the spaced-repetition deck from each verified lesson.
   * This is the seam that makes `review-due` ever fire from normal use: a
   * verified lesson immediately mints atomic cards into schedule.json, so the
   * retention loop has fuel. One step per verified lesson that hasn't been
   * carded yet (tracked by the `cards-<lessonId>` step id). */
  for (const lesson of verified) {
    const cardsId = `cards-${lesson.id}`;
    if (stepDone(progress, cardsId)) continue;
    const ctx = makeCtx(course, today, {
      lessonId: lesson.id,
      lessonTitle: lesson.title,
      lessonSlug: slugify(lesson.title),
    });
    steps.push(
      buildAgentStep(
        "spaced-repetition-scheduler",
        ctx,
        {
          id: cardsId,
          phase: "retain",
          title: `Lock in "${lesson.title}" with recall cards`,
          rationale:
            "You verified this lesson — now mint atomic recall cards from it. They resurface on spaced intervals (1→3→7→16→35→90 days), turning a one-time understanding into permanent memory. Without this step the spaced-repetition deck stays empty and nothing comes due.",
          estimate: "1 run · ~2 min",
          minutes: 2,
        },
        {
          promptOverride: buildCardExtractionPrompt(ctx).prompt,
          outputOverride: `Appends cards to courses/${course.slug}/schedule.json`,
          forceBackground: true,
        }
      )
    );
  }

  /* Phase: teach — progressive. Teach the next lesson of the rung once the
   * previously taught lesson has been verified AND carded (so each lesson is a
   * tight teach→read→verify→retain cycle and the learner never piles up unread
   * lessons), until the rung has either exhausted its staged lessons or reached
   * the ≥2 verified lessons the project/advance phases require. Prefer a lesson
   * curriculum-architect already staged (brief.md / meta.json but no lesson.md)
   * so the explainer reads its brief; otherwise mint a fresh numbered lesson
   * whose concept the explainer picks from the Lesson Map.
   *
   * `MIN_RUNG_LESSONS` is the floor that keeps Today self-sufficient: without
   * it, a rung with no staged lessons would teach exactly one lesson and stall
   * forever short of the verified≥2 advance bar. Placed after read/verify and
   * retention so consolidating the current lesson always outranks starting a
   * new one. */
  const teachNext =
    unverifiedTaught.length === 0 &&
    (staged.length > 0 || taught.length < MIN_RUNG_LESSONS);
  if (teachNext) {
    const target = staged[0];
    const nn = nextLessonNN(lessons);
    const lessonId = target ? target.id : `${nn}-${rungSlug}`;
    const lessonTitle = target ? target.title : rung;
    const ctx = makeCtx(course, today, {
      lessonId,
      lessonTitle,
      lessonSlug: slugify(lessonTitle),
    });
    const first = taught.length === 0;
    steps.push(
      buildAgentStep("ultimate-teacher", ctx, {
        id: `teach-${rungSlug}-${target ? target.id : nn}`,
        phase: "teach",
        title: target
          ? `Teach "${target.title}"`
          : first
            ? `Teach the first concept of ${rung}`
            : `Teach the next concept of ${rung}`,
        rationale: first
          ? "Narrative-first, mechanism-level. The explainer reads the lesson's teaching brief, then writes the lesson markdown — then it's yours to read."
          : "You've verified and banked the previous lesson, so the next concept of this rung is unlocked. Narrative-first, mechanism-level — the explainer writes it, then it's yours to read and verify.",
        estimate: "1 run · ~5 min generation",
        minutes: 5,
      })
    );
  }

  /* Phase: models — once per rung, after ≥1 verified lesson, distil the
   * reusable mental models out of the rung's lessons into the models graph.
   * This is the elaboration / transfer seam. */
  const modelsId = `models-${rungSlug}`;
  const teachingComplete = !teachNext && unverifiedTaught.length === 0;
  if (verified.length >= 1 && teachingComplete && !stepDone(progress, modelsId)) {
    const ctx = makeCtx(course, today);
    steps.push(
      buildAgentStep(
        "mental-model-curator",
        ctx,
        {
          id: modelsId,
          phase: "models",
          title: `Distil ${rung} into reusable models`,
          rationale:
            "Scan the lessons you've verified for the generative moves that transfer beyond this topic, and wire them into your models graph. Connecting new ideas to what you already hold is what makes them retrievable and reusable — facts stay; models compound.",
          estimate: "1 run · ~3 min",
          minutes: 3,
        },
        {
          promptOverride: buildModelCurationPrompt(ctx).prompt,
          outputOverride: `Updates courses/${course.slug}/models.md + models-graph.json`,
        }
      )
    );
  }

  /* Phase: drill — once at least one lesson is verified for the rung */
  const drillId = `drill-${rungSlug}-${today}`;
  const drilledToday = stepDone(progress, drillId);
  const drillEver = progress.completedSteps.some((s) =>
    s.stepId.startsWith(`drill-${rungSlug}-`)
  );
  if (verified.length >= 1 && !drilledToday) {
    const ctx = makeCtx(course, today);
    steps.push(
      buildAgentStep("drill-master", ctx, {
        id: drillId,
        phase: "drill",
        title: `Drill: deliberate practice on ${rung}`,
        rationale:
          (openWeakSpots > 0
            ? `You have ${openWeakSpots} open weak spot${openWeakSpots === 1 ? "" : "s"} logged — this drill reads weak-spots.md and biases the set toward them. `
            : "") +
          (drillEver
            ? "Daily interleaved drill. Hits the same mechanism from different angles — the only path from understanding to skill."
            : "First drill on this rung. Interleaved problem sets convert taught material into reflexes. Don't skip."),
        estimate: "session · ~45 min",
        minutes: 45,
      })
    );
  }

  /* Phase: project → build → critique — after ≥2 verified lessons.
   * The project loop only closes when the learner has actually BUILT the
   * artifact and had it reviewed; designing a brief alone is not "applied". */
  const projectId = `project-${rungSlug}`;
  const projectDirId = `01-${rungSlug}`; // matches the brief's projects/<dir>/
  const buildId = `build-${rungSlug}`;
  const critiqueId = `critique-${rungSlug}`;
  const projectDesigned = stepDone(progress, projectId);
  const projectBuilt = progress.acknowledgedGates.includes(buildId);
  const projectCritiqued = stepDone(progress, critiqueId);

  if (verified.length >= 2 && !projectDesigned) {
    const ctx = makeCtx(course, today, {
      hours: Math.max(6, course.hoursPerWeek),
      nextNN: "01",
      name: rungSlug,
    });
    steps.push(
      buildAgentStep("project-architect", ctx, {
        id: projectId,
        phase: "project",
        title: `Design a ${rung} project`,
        rationale:
          "Application forces transfer. The brief gets written to projects/ with a critique handoff — you'll build it, then bring it back for review.",
        estimate: "1 run · ~3 min",
        minutes: 3,
      })
    );
  } else if (projectDesigned && !projectBuilt) {
    steps.push(
      buildGateStep({
        id: buildId,
        phase: "build",
        title: `Build the ${rung} project`,
        rationale:
          "The brief is written. Build the artifact yourself in the project's artifact/ folder — this is where understanding becomes skill. Acknowledge this when you have something real to critique; there's no shortcut around doing the work.",
        estimate: "self-paced · hours",
        gateLabel: "I've built the artifact — review it",
        gateBody:
          `Build in courses/${course.slug}/projects/${projectDirId}/artifact/. Come back when you have a working artifact and concrete claims to defend — the next step is a hard critique against the brief's handoff.`,
        optionalSkip: false,
      })
    );
  } else if (projectDesigned && projectBuilt && !projectCritiqued) {
    const ctx = makeCtx(course, today, { projectId: projectDirId });
    steps.push(
      buildAgentStep("critique-and-review", ctx, {
        id: critiqueId,
        phase: "critique",
        title: `Critique your ${rung} project`,
        rationale:
          "A world-class review of what you built — correctness, robustness, design tradeoffs, then taste. The findings feed weak-spots.md and bias your next drills. Application without feedback doesn't transfer.",
        estimate: "1 run · ~4 min",
        minutes: 4,
        optionalSkip: false,
      })
    );
  }

  /* Phase: advance — only when the FULL loop for the rung is closed:
   * ≥2 verified lessons, a drill, a curated models pass, and a project that
   * was designed, built, AND critiqued. "Taught ≠ verified ≠ applied." */
  const advanceId = `advance-${rungSlug}`;
  const rungComplete =
    verified.length >= 2 &&
    drillEver &&
    doneOrSkipped(progress, modelsId) &&
    projectDesigned &&
    projectBuilt &&
    projectCritiqued;
  if (rungComplete && nextRung && !stepDone(progress, advanceId)) {
    const ctx = makeCtx(course, today);
    steps.push(
      buildAgentStep("progress-tracker", ctx, {
        id: `summarize-${rungSlug}`,
        phase: "advance",
        title: `Summarize ${rung} and prepare to advance`,
        rationale:
          "Journal the rung: what stuck, weak spots, transferable models. Then mark the rung complete to advance to the next.",
        estimate: "1 run · ~2 min",
        minutes: 2,
      })
    );
    steps.push(
      buildGateStep({
        id: advanceId,
        phase: "advance",
        title: `Advance to ${nextRung}`,
        rationale:
          "You've taught, verified, drilled, and applied this rung. Time to climb.",
        gateLabel: `Advance to "${nextRung}"`,
        gateBody:
          "Updates the course's currentRung. The orchestrator then resets to diagnose + teach for the new rung.",
        optionalSkip: false,
      })
    );
  }

  /* Phase: ambient — frontier scan (once) */
  if (!files.frontier.trim() && !stepDone(progress, "ambient-frontier")) {
    const ctx = makeCtx(course, today);
    steps.push(
      buildAgentStep("frontier-scout", ctx, {
        id: "ambient-frontier",
        phase: "frontier",
        title: "Scan the frontier of the field",
        rationale:
          "A dated snapshot of what's actually being argued at the research edge — helps you situate the rung concepts in live debate.",
        estimate: "1 run · ~3 min",
        minutes: 3,
      })
    );
  }

  /* Phase: ambient — mentor channeling, once per rung */
  const mentorId = `mentor-${rungSlug}`;
  if (verified.length >= 1 && !stepDone(progress, mentorId)) {
    const ctx = makeCtx(course, today);
    steps.push(
      buildAgentStep("mentor-channeler", ctx, {
        id: mentorId,
        phase: "models",
        title: `Channel masters on ${rung}`,
        rationale:
          "Hear how canonical figures would teach, attack, and use the rung concepts. Cheap, high-leverage perspective shift.",
        estimate: "1 run · ~3 min",
        minutes: 3,
      })
    );
  }

  /* Idle fallback — check the post-skip visible count so that steps the
   * user has already skipped don't silently suppress the plan and leave
   * plan.current null with active work still outstanding. */
  const skippedSet = new Set(progress.skipped);
  const visibleSteps = steps.filter((s) => !skippedSet.has(s.id));
  if (visibleSteps.length === 0) {
    steps.push(
      buildGateStep({
        id: `idle-${today}`,
        phase: "complete",
        title: "Nothing forced — you're ahead of the loop",
        rationale:
          "All scheduled work for this rung is done. Optional: refresh sources, run a drill, or start your next lesson by hand from the Actions panel.",
        gateLabel: "Got it",
        optionalSkip: false,
      })
    );
  }

  /* The current rung's cycle, for the Today loop tracker. `done` mirrors the
   * exact signals the phase guards above use, so the tracker never lies. */
  const allCarded =
    verified.length > 0 &&
    verified.every((l) => stepDone(progress, `cards-${l.id}`));
  const loop: LoopStage[] = [
    {
      key: "diagnose",
      label: "Diagnose",
      done: stepDone(progress, diagId),
      current: false,
    },
    {
      key: "teach",
      label: "Teach",
      done: taught.length > 0 && !teachNext,
      current: false,
      detail: taught.length ? `${taught.length} taught` : undefined,
    },
    {
      key: "verify",
      label: "Verify",
      done: verified.length >= 2,
      current: false,
      detail: `${verified.length} verified`,
    },
    { key: "retain", label: "Retain", done: allCarded, current: false },
    {
      key: "models",
      label: "Models",
      done: doneOrSkipped(progress, modelsId),
      current: false,
    },
    { key: "drill", label: "Drill", done: drillEver, current: false },
    { key: "project", label: "Project", done: projectDesigned, current: false },
    { key: "build", label: "Build", done: projectBuilt, current: false },
    {
      key: "critique",
      label: "Critique",
      done: projectCritiqued,
      current: false,
    },
    {
      key: "advance",
      label: "Advance",
      done: stepDone(progress, advanceId),
      current: false,
    },
  ];

  return finalize(steps, ladder, course, progress, loop, openWeakSpots);
}

function finalize(
  steps: OrchestratorStep[],
  ladder: RungSummary[],
  course: CourseManifest,
  progress?: LearningProgress,
  loopStages: LoopStage[] = [],
  weakSpots = 0
): OrchestratorPlan {
  const filtered = progress
    ? steps.filter((s) => !progress.skipped.includes(s.id))
    : steps;
  const current = filtered[0] ?? null;
  const queue = filtered.slice(1, 6);
  const visible = current ? [current, ...queue] : queue;
  const plannedMinutes = visible.reduce(
    (sum, s) => sum + (s.minutes ?? 0),
    0
  );
  const dailyBudgetMinutes = Math.round((course.hoursPerWeek * 60) / 5);
  const currentStageKey = current
    ? PHASE_TO_STAGE[current.phase]
    : undefined;
  const loop = loopStages.map((s) => ({
    ...s,
    current: s.key === currentStageKey,
  }));
  return {
    current,
    queue,
    phase: current?.phase ?? "complete",
    rungs: ladder,
    budget: { plannedMinutes, dailyBudgetMinutes },
    loop,
    weakSpots,
  };
}
