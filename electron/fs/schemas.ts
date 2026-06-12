import { z } from "zod";

export const ModelSelectionSchema = z.object({
  id: z.string(),
  params: z
    .array(z.object({ id: z.string(), value: z.string() }))
    .optional(),
});
export type ModelSelection = z.infer<typeof ModelSelectionSchema>;

export const CourseManifestSchema = z.object({
  slug: z.string(),
  title: z.string(),
  topic: z.string(),
  additionalContext: z.string().optional(),
  level: z.enum(["L1", "L2", "L3", "L4", "L5", "L6"]),
  hoursPerWeek: z.number(),
  defaultModel: ModelSelectionSchema,
  createdAt: z.string(),
  startedAt: z.string(),
  currentRung: z.string(),
  currentLessonId: z.string().optional(),
  agentIds: z.object({
    current: z.string().optional(),
    history: z.array(z.string()),
  }),
  archived: z.boolean().optional(),
});
export type CourseManifest = z.infer<typeof CourseManifestSchema>;

export const LessonMetaSchema = z.object({
  id: z.string(),
  title: z.string(),
  rung: z.string(),
  createdAt: z.string(),
  completedAt: z.string().optional(),
  verifiedAt: z.string().optional(),
  verifier: z.enum(["socratic-examiner", "feynman-coach"]).optional(),
  skill: z.string(),
  model: ModelSelectionSchema,
  durationMs: z.number().optional(),
  tokens: z
    .object({
      input: z.number(),
      output: z.number(),
      cacheRead: z.number(),
      cacheWrite: z.number(),
    })
    .optional(),
  tags: z.array(z.string()),
  /**
   * Furthest reading position reached, `0..1`. File-backed (git-versioned,
   * syncs across machines) — the exact pixel `scrollTop` stays in
   * localStorage as a per-viewport cache. Optional for backwards
   * compatibility: meta.json written before this field still validates.
   */
  readingRatio: z.number().min(0).max(1).optional(),
  /** ISO timestamp of the last `readingRatio` update. */
  readingUpdatedAt: z.string().optional(),
});
export type LessonMeta = z.infer<typeof LessonMetaSchema>;

export const HighlightSchema = z.object({
  id: z.string(),
  color: z.enum(["yellow", "green", "blue", "pink", "purple"]),
  selector: z.object({
    type: z.literal("text-quote"),
    exact: z.string(),
    prefix: z.string(),
    suffix: z.string(),
  }),
  note: z.string().optional(),
  createdAt: z.string(),
});
export type Highlight = z.infer<typeof HighlightSchema>;

export const JournalEntrySchema = z.object({
  date: z.string(),
  rung: z.string(),
  summary: z.string(),
  weakSpots: z.array(z.string()),
  nextStep: z.string(),
});
export type JournalEntry = z.infer<typeof JournalEntrySchema>;

export const MentalModelSchema = z.object({
  id: z.string(),
  title: z.string(),
  trigger: z.string(),
  move: z.string(),
  example: z.string(),
  boundary: z.string(),
  links: z.array(z.string()),
  quality: z.enum(["tested", "candidate", "speculative"]),
  createdAt: z.string(),
});
export type MentalModel = z.infer<typeof MentalModelSchema>;

export const CardSourceSchema = z.object({
  kind: z.enum(["session", "lesson", "manual"]),
  sessionId: z.string().optional(),
  lessonId: z.string().optional(),
  runId: z.string().optional(),
  skillId: z.string().optional(),
  createdAt: z.string().optional(),
});
export type CardSource = z.infer<typeof CardSourceSchema>;

export const SpacedRepetitionCardSchema = z.object({
  id: z.string(),
  lessonId: z.string(),
  type: z.enum(["cloze", "free-recall", "predict", "explain"]),
  front: z.string(),
  back: z.string(),
  interval: z.number(),
  due: z.string(),
  lapses: z.number(),
  /** Where this card came from. Optional for backwards compatibility;
   *  read code should fall back to `lessonId` when source is missing. */
  source: CardSourceSchema.optional(),
});
export type SpacedRepetitionCard = z.infer<typeof SpacedRepetitionCardSchema>;

/* ─────────────────────────────────────────────────────────────────────────
 * Persisted sessions
 *
 * Every agent run that the renderer originates inside a `SessionView`
 * (Socratic exam, Feynman coach, diagnostic, etc.) is persisted as a
 * `sessions/<sessionId>.json` file under the course. This lets the user
 * scroll back through any past chat from the History view, and lets
 * spaced-repetition cards link back to the exact conversation that
 * produced them via `card.source.sessionId`.
 * ────────────────────────────────────────────────────────────────────── */

export const SessionTurnSchema = z.object({
  role: z.enum(["user", "agent", "system"]),
  text: z.string(),
  runId: z.string().optional(),
  at: z.string(),
  /** Set on a `system` turn to flag interrupted / errored sessions. */
  flavor: z.enum(["info", "error", "interrupted"]).optional(),
});
export type SessionTurn = z.infer<typeof SessionTurnSchema>;

export const SessionRecordSchema = z.object({
  id: z.string(),
  courseSlug: z.string(),
  skillId: z.string(),
  skillLabel: z.string().optional(),
  lessonId: z.string().optional(),
  model: ModelSelectionSchema,
  startedAt: z.string(),
  endedAt: z.string().optional(),
  /** Optional title — first user turn, truncated. */
  title: z.string().optional(),
  turns: z.array(SessionTurnSchema).default([]),
});
export type SessionRecord = z.infer<typeof SessionRecordSchema>;

export const SessionIndexEntrySchema = z.object({
  id: z.string(),
  skillId: z.string(),
  skillLabel: z.string().optional(),
  title: z.string().optional(),
  lessonId: z.string().optional(),
  startedAt: z.string(),
  endedAt: z.string().optional(),
  turnCount: z.number().default(0),
});
export type SessionIndexEntry = z.infer<typeof SessionIndexEntrySchema>;

export const SessionIndexSchema = z.object({
  sessions: z.array(SessionIndexEntrySchema).default([]),
});
export type SessionIndex = z.infer<typeof SessionIndexSchema>;

export const ScheduleSchema = z.object({
  cards: z.array(SpacedRepetitionCardSchema),
});
export type Schedule = z.infer<typeof ScheduleSchema>;

/* ─────────────────────────────────────────────────────────────────────────
 * Interactive diagnostic
 *
 * The `knowledge-diagnostician` skill writes a structured diagnostic to
 * `reviews/<YYYY-MM-DD>-diagnostic-<rung-slug>.json`. The app renders it as
 * an interactive page (one input group per probe), collects the learner's
 * answers into `probe.response`, then asks the diagnostician to grade — the
 * grader fills `probe.grade` + `report` and flips `status` to "graded".
 *
 * Deliberately tolerant: the file is written by an LLM agent, so the parser
 * coerces loose values (e.g. confidence as a string) and applies defaults
 * rather than rejecting an almost-valid document.
 * ────────────────────────────────────────────────────────────────────── */

export const DIAGNOSTIC_PROBE_TYPES = [
  "predict-the-output",
  "failure-mode",
  "inversion",
  "transfer",
  "teach-back",
  "adversarial-trick",
  "capstone",
] as const;

export const DIAGNOSTIC_SCORE_LABELS = [
  "correct-with-mechanism",
  "correct-but-shallow",
  "partial",
  "wrong-and-knows-it",
  "wrong-with-confidence",
] as const;

export const DiagnosticResponseSchema = z.object({
  answer: z.string().default(""),
  mechanism: z.string().default(""),
  /** 0 means "not yet answered"; 1–5 is the learner's stake. */
  confidence: z.coerce.number().min(0).max(5).catch(0).default(0),
  why: z.string().default(""),
});
export type DiagnosticResponse = z.infer<typeof DiagnosticResponseSchema>;

export const DiagnosticGradeSchema = z.object({
  label: z
    .enum(DIAGNOSTIC_SCORE_LABELS)
    .catch("partial"),
  note: z.string().default(""),
  idealAnswer: z.string().default(""),
});
export type DiagnosticGrade = z.infer<typeof DiagnosticGradeSchema>;

export const DiagnosticProbeSchema = z.object({
  id: z.string(),
  type: z.enum(DIAGNOSTIC_PROBE_TYPES).catch("predict-the-output"),
  /** Pillar key, e.g. "A". */
  pillar: z.string().default(""),
  /** Exit criterion id, e.g. "EC1". */
  exitCriterion: z.string().default(""),
  /** Probe prompt as markdown (may carry $…$ math). */
  prompt: z.string().default(""),
  response: DiagnosticResponseSchema.default({}),
  /** Filled only at grading time. */
  grade: DiagnosticGradeSchema.optional(),
});
export type DiagnosticProbe = z.infer<typeof DiagnosticProbeSchema>;

export const DiagnosticPillarSchema = z.object({
  id: z.string(),
  name: z.string().default(""),
  capability: z.string().default(""),
  exitCriterion: z.string().default(""),
});
export type DiagnosticPillar = z.infer<typeof DiagnosticPillarSchema>;

export const DiagnosticExitCriterionSchema = z.object({
  id: z.string(),
  text: z.string().default(""),
  pillar: z.string().default(""),
});

export const DiagnosticPillarRollupSchema = z.object({
  pillar: z.string(),
  label: z.string().default(""),
  verdict: z.string().default(""),
});

export const DiagnosticReportSchema = z.object({
  /** Calibrated estimate on the course L1–L6 scale (e.g. "L1", "L2"). */
  levelEstimate: z.string().default(""),
  /** What ultimate-teacher should do next (it teaches at level+1). */
  teachingEntryPoint: z.string().default(""),
  summary: z.string().default(""),
  /** Confident-wrong pillars / items that block advancing. */
  blockers: z.array(z.string()).default([]),
  pillarRollup: z.array(DiagnosticPillarRollupSchema).default([]),
  /** Relative path to the human-readable .md report, if written. */
  reportPath: z.string().default(""),
});
export type DiagnosticReport = z.infer<typeof DiagnosticReportSchema>;

export const DiagnosticDocSchema = z.object({
  schemaVersion: z.literal(1).catch(1),
  kind: z.literal("diagnostic").catch("diagnostic"),
  course: z.string().default(""),
  rung: z.string().default(""),
  rungSlug: z.string().default(""),
  mode: z.enum(["quick", "standard", "thorough"]).catch("thorough"),
  createdAt: z.string().default(""),
  updatedAt: z.string().optional(),
  status: z
    .enum(["awaiting-answers", "ready-to-grade", "graded"])
    .catch("awaiting-answers"),
  /** Prior/self-reported level entering the diagnostic. */
  priorLevel: z.string().default(""),
  pillars: z.array(DiagnosticPillarSchema).default([]),
  exitBar: z.array(DiagnosticExitCriterionSchema).default([]),
  probes: z.array(DiagnosticProbeSchema).default([]),
  report: DiagnosticReportSchema.optional(),
  gradedAt: z.string().optional(),
});
export type DiagnosticDoc = z.infer<typeof DiagnosticDocSchema>;

export const LearningProgressSchema = z.object({
  autoAdvance: z.boolean().default(false),
  completedSteps: z
    .array(
      z.object({
        stepId: z.string(),
        at: z.string(),
        runId: z.string().optional(),
        skillId: z.string().optional(),
      })
    )
    .default([]),
  acknowledgedGates: z.array(z.string()).default([]),
  skipped: z.array(z.string()).default([]),
  /** Optional free-text reason captured when a step is skipped, keyed by stepId.
   *  Lets Today explain *why* something was skipped and offer an honest undo. */
  skipReasons: z.record(z.string()).default({}),
  ranAt: z.record(z.string()).default({}),
});
export type LearningProgress = z.infer<typeof LearningProgressSchema>;

export const DEFAULT_LEARNING_PROGRESS: LearningProgress = {
  autoAdvance: false,
  completedSteps: [],
  acknowledgedGates: [],
  skipped: [],
  skipReasons: {},
  ranAt: {},
};
