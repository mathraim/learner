/* ─────────────────────────────────────────────────────────────────────────────
 * The cross-functionality relation graph — the single source of truth for how
 * the skills feed each other. Both the UI ("draws from / produces" on every
 * step) and the integrity tests read from here, so the wiring can't silently
 * drift away from what the prompts actually do.
 *
 * If you change what a skill reads/writes in `prompts.ts`, update it here too;
 * `tests/relations.test.ts` enforces that the graph has no dangling producers
 * or consumers.
 * ─────────────────────────────────────────────────────────────────────────── */

export type ArtifactKey =
  | "curriculum"
  | "sources"
  | "frontier"
  | "diagnostic"
  | "lessons"
  | "weakSpots"
  | "models"
  | "exercises"
  | "projects"
  | "verify"
  | "mentorNotes"
  | "schedule"
  | "journal";

/** Display label + the rail view that owns each artifact (for navigation). */
export const ARTIFACTS: Record<ArtifactKey, { label: string; view: string }> = {
  curriculum: { label: "Curriculum", view: "curriculum" },
  sources: { label: "Sources", view: "sources" },
  frontier: { label: "Frontier", view: "frontier" },
  diagnostic: { label: "Diagnostic", view: "diagnose" },
  lessons: { label: "Lessons", view: "lessons" },
  weakSpots: { label: "Weak spots", view: "progress" },
  models: { label: "Models", view: "models" },
  exercises: { label: "Exercises", view: "exercises" },
  projects: { label: "Projects", view: "projects" },
  // The old monolithic "Reviews" view is dissolved: verification outcomes
  // (Socratic / Feynman verdicts) live in their own Verify section, mentor
  // channelings in their own Mentor section, and diagnostics in Diagnose.
  verify: { label: "Verify", view: "verify" },
  mentorNotes: { label: "Mentor", view: "mentor" },
  schedule: { label: "Review queue", view: "review" },
  journal: { label: "Journal", view: "progress" },
};

export interface SkillRelation {
  reads: ArtifactKey[];
  writes: ArtifactKey[];
}

/**
 * What each skill consumes and produces. Keyed by skillId (matches
 * `OrchestratorStep.skillId` and `SKILLS`). This is the wired graph — it must
 * mirror the read/write instructions in `prompts.ts`.
 */
export const SKILL_RELATIONS: Record<string, SkillRelation> = {
  "curriculum-architect": {
    reads: ["sources", "frontier"],
    writes: ["curriculum", "lessons"],
  },
  "source-curator": {
    reads: ["curriculum", "frontier"],
    writes: ["sources"],
  },
  "knowledge-diagnostician": {
    reads: ["curriculum", "weakSpots", "journal", "exercises"],
    writes: ["diagnostic", "weakSpots"],
  },
  "ultimate-teacher": {
    // Sources → lessons, diagnosis → lessons, gap ledger → lessons.
    reads: ["curriculum", "sources", "diagnostic", "weakSpots"],
    writes: ["lessons"],
  },
  "socratic-examiner": {
    reads: ["lessons", "curriculum"],
    writes: ["verify", "weakSpots"],
  },
  "feynman-coach": {
    reads: ["lessons", "curriculum"],
    writes: ["verify", "weakSpots"],
  },
  "drill-master": {
    reads: ["lessons", "curriculum", "weakSpots"],
    writes: ["exercises", "schedule", "weakSpots"],
  },
  "project-architect": {
    reads: ["curriculum"],
    writes: ["projects"],
  },
  "critique-and-review": {
    // Findings feed the gap ledger so drills target them next.
    reads: ["projects"],
    writes: ["projects", "weakSpots"],
  },
  "frontier-scout": {
    reads: ["curriculum", "sources"],
    writes: ["frontier"],
  },
  "mentor-channeler": {
    reads: ["curriculum", "frontier"],
    writes: ["mentorNotes"],
  },
  "mental-model-curator": {
    reads: ["lessons", "curriculum"],
    writes: ["models"],
  },
  "spaced-repetition-scheduler": {
    // The extraction variant additionally reads lessons + weakSpots; the
    // live-recall variant works from the schedule.
    reads: ["schedule", "lessons", "curriculum", "weakSpots"],
    writes: ["schedule"],
  },
  "progress-tracker": {
    reads: [
      "journal",
      "weakSpots",
      "curriculum",
      "lessons",
      "verify",
      "exercises",
      "schedule",
    ],
    writes: ["journal", "weakSpots"],
  },
};

/**
 * Artifacts whose ultimate consumer is the *learner* (transfer, reflection)
 * rather than another skill — allowed to have no downstream skill reader.
 */
export const LEARNER_SINKS: ArtifactKey[] = ["models", "mentorNotes"];

/**
 * The dashboard view that owns a skill's primary output.
 *
 * Derived from the relation graph — a skill's first declared `writes` artifact
 * is its primary product, and `ARTIFACTS[...].view` is the section that shows
 * it. Navigation (auto-goto on run/session end, "where does it go?" cues) reads
 * from here so the UI section can never drift from what the skill actually
 * writes. Returns `null` for skills with no declared output.
 */
export function viewForSkill(skillId: string): string | null {
  const primary = SKILL_RELATIONS[skillId]?.writes[0];
  return primary ? ARTIFACTS[primary].view : null;
}

/** All skills that read a given artifact. */
export function consumersOf(key: ArtifactKey): string[] {
  return Object.entries(SKILL_RELATIONS)
    .filter(([, r]) => r.reads.includes(key))
    .map(([id]) => id);
}

/** All skills that write a given artifact. */
export function producersOf(key: ArtifactKey): string[] {
  return Object.entries(SKILL_RELATIONS)
    .filter(([, r]) => r.writes.includes(key))
    .map(([id]) => id);
}
