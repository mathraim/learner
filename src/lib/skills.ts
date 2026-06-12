import type { ModelSelection } from "../../electron/fs/schemas";

/**
 * Color tokens for skills. Each skill gets a single hue used everywhere it
 * appears (chips in views, run pills in StatusBar, orchestrator phase
 * markers, history rows). The token names match the hues actually defined
 * in tailwind.config.ts; the `text` / `bg` / `border` helpers below
 * compose Tailwind class strings from a token.
 *
 * If you add a new skill, give it a color or it will fall back to `slate`.
 */
export type SkillColor =
  | "indigo"
  | "violet"
  | "sky"
  | "teal"
  | "emerald"
  | "amber"
  | "orange"
  | "rose"
  | "pink"
  | "fuchsia"
  | "slate";

export const SKILL_COLOR: Record<string, SkillColor> = {
  "curriculum-architect": "indigo",
  "source-curator": "sky",
  "knowledge-diagnostician": "amber",
  "ultimate-teacher": "emerald",
  "socratic-examiner": "violet",
  "feynman-coach": "fuchsia",
  "drill-master": "teal",
  "project-architect": "pink",
  "critique-and-review": "rose",
  "frontier-scout": "orange",
  "mentor-channeler": "violet",
  "mental-model-curator": "indigo",
  "spaced-repetition-scheduler": "amber",
  "progress-tracker": "slate",
};

export function skillColor(id: string | undefined): SkillColor {
  return (id && SKILL_COLOR[id]) || "slate";
}

/** Class strings for the chosen color. Tailwind needs literal strings so
 *  we map up front rather than interpolating. */
const COLOR_CLASSES: Record<
  SkillColor,
  { bg: string; text: string; border: string; dot: string }
> = {
  indigo:  { bg: "bg-indigo-500/12",  text: "text-indigo-300",  border: "border-indigo-500/30",  dot: "bg-indigo-400"  },
  violet:  { bg: "bg-violet-500/12",  text: "text-violet-300",  border: "border-violet-500/30",  dot: "bg-violet-400"  },
  sky:     { bg: "bg-sky-500/12",     text: "text-sky-300",     border: "border-sky-500/30",     dot: "bg-sky-400"     },
  teal:    { bg: "bg-teal-500/12",    text: "text-teal-300",    border: "border-teal-500/30",    dot: "bg-teal-400"    },
  emerald: { bg: "bg-emerald-500/12", text: "text-emerald-300", border: "border-emerald-500/30", dot: "bg-emerald-400" },
  amber:   { bg: "bg-amber-500/12",   text: "text-amber-300",   border: "border-amber-500/30",   dot: "bg-amber-400"   },
  orange:  { bg: "bg-orange-500/12",  text: "text-orange-300",  border: "border-orange-500/30",  dot: "bg-orange-400"  },
  rose:    { bg: "bg-rose-500/12",    text: "text-rose-300",    border: "border-rose-500/30",    dot: "bg-rose-400"    },
  pink:    { bg: "bg-pink-500/12",    text: "text-pink-300",    border: "border-pink-500/30",    dot: "bg-pink-400"    },
  fuchsia: { bg: "bg-fuchsia-500/12", text: "text-fuchsia-300", border: "border-fuchsia-500/30", dot: "bg-fuchsia-400" },
  slate:   { bg: "bg-slate-500/12",   text: "text-slate-300",   border: "border-slate-500/30",   dot: "bg-slate-400"   },
};

export function skillColorClasses(id: string | undefined) {
  return COLOR_CLASSES[skillColor(id)];
}

export interface SkillDef {
  id: string;
  label: string;
  description: string;
  defaultModel: ModelSelection;
  isSession?: boolean;
  /**
   * How this skill writes its primary artifact:
   *  - "overwrite": replaces the whole file — re-running can DESTROY prior
   *    content (e.g. answered diagnostics, an edited lesson). The run-confirm
   *    flow warns before clobbering an existing non-empty target.
   *  - "append": merges/appends — re-running is safe.
   *  - undefined: writes a fresh dated/unique file — no overwrite risk.
   */
  writeMode?: "overwrite" | "append";
  outputHint: (ctx: SkillContext) => string;
}

export interface SkillContext {
  courseSlug: string;
  topic: string;
  title: string;
  additionalContext?: string;
  level: string;
  hoursPerWeek: number;
  currentRung: string;
  date: string;
  lessonId?: string;
  lessonTitle?: string;
  rungSlug?: string;
  lessonSlug?: string;
  selection?: string;
  figures?: string;
  hours?: number;
  projectId?: string;
  nextNN?: string;
  name?: string;
}

const composer: ModelSelection = { id: "composer-2.5" };
const composerThinking: ModelSelection = {
  id: "composer-2.5",
  params: [{ id: "thinking", value: "high" }],
};

export const SKILLS: Record<string, SkillDef> = {
  "curriculum-architect": {
    id: "curriculum-architect",
    label: "Build curriculum",
    description: "Design a named-rung curriculum from beginner to world-class.",
    defaultModel: composerThinking,
    writeMode: "overwrite",
    outputHint: (c) => `Writes to courses/${c.courseSlug}/curriculum.md`,
  },
  "source-curator": {
    id: "source-curator",
    label: "Find sources",
    description: "Find, rank, and structure the best sources for the topic.",
    defaultModel: composer,
    writeMode: "overwrite",
    outputHint: (c) => `Writes to courses/${c.courseSlug}/sources.md`,
  },
  "knowledge-diagnostician": {
    id: "knowledge-diagnostician",
    label: "Diagnose me on this rung",
    description:
      "Generate an interactive diagnostic. You answer in the Diagnose section, then submit for grading.",
    defaultModel: composer,
    writeMode: "overwrite",
    outputHint: (c) =>
      `Writes probes to courses/${c.courseSlug}/reviews/${c.date}-diagnostic-${c.rungSlug ?? "rung"}.json (answer & grade it in Diagnose)`,
  },
  "ultimate-teacher": {
    id: "ultimate-teacher",
    label: "Teach this rung",
    description: "Narrative-first, mechanism-level teaching at L+1 calibration.",
    defaultModel: composerThinking,
    writeMode: "overwrite",
    outputHint: (c) =>
      `Writes lesson to courses/${c.courseSlug}/lessons/${c.lessonId ?? "<lesson>"}/lesson.md`,
  },
  "socratic-examiner": {
    id: "socratic-examiner",
    label: "Quiz me",
    description: "Chained Socratic probes to verify mechanism-level understanding.",
    defaultModel: composerThinking,
    isSession: true,
    outputHint: (c) =>
      `Writes outcome to courses/${c.courseSlug}/reviews/${c.date}-socratic-${c.lessonSlug ?? "lesson"}.md`,
  },
  "feynman-coach": {
    id: "feynman-coach",
    label: "Let me explain it back",
    description: "Has you teach the concept back; interrupts at the first gap.",
    defaultModel: composerThinking,
    isSession: true,
    outputHint: (c) =>
      `Writes outcome to courses/${c.courseSlug}/reviews/${c.date}-feynman-${c.lessonSlug ?? "lesson"}.md`,
  },
  "drill-master": {
    id: "drill-master",
    label: "Drill me",
    description: "Calibrated, interleaved deliberate-practice exercises.",
    defaultModel: composer,
    outputHint: (c) =>
      `Writes to courses/${c.courseSlug}/exercises/${c.date}-${c.rungSlug ?? "rung"}.md`,
  },
  "project-architect": {
    id: "project-architect",
    label: "Project ideas",
    description: "Multi-day project briefs that apply current rung concepts.",
    defaultModel: composer,
    outputHint: (c) =>
      `Writes brief to courses/${c.courseSlug}/projects/${c.nextNN ?? "NN"}-${c.name ?? "name"}/brief.md`,
  },
  "critique-and-review": {
    id: "critique-and-review",
    label: "Review my work",
    description: "Reviews your artifact and finds errors, weaknesses, missed tradeoffs.",
    defaultModel: composer,
    writeMode: "overwrite",
    outputHint: (c) =>
      `Writes to courses/${c.courseSlug}/projects/${c.projectId ?? "<project>"}/review.md`,
  },
  "frontier-scout": {
    id: "frontier-scout",
    label: "Frontier scan",
    description: "Map the live frontier of the field with confidence labels.",
    defaultModel: composerThinking,
    writeMode: "overwrite",
    outputHint: (c) => `Writes to courses/${c.courseSlug}/frontier.md`,
  },
  "mentor-channeler": {
    id: "mentor-channeler",
    label: "Channel the masters",
    description: "Channel canonical figures on the current topic.",
    defaultModel: composerThinking,
    outputHint: (c) =>
      `Writes to courses/${c.courseSlug}/reviews/${c.date}-mentor-${c.courseSlug}.md`,
  },
  "mental-model-curator": {
    id: "mental-model-curator",
    label: "Add to my models",
    description: "Curate atomic mental models and cross-domain transfers.",
    defaultModel: composerThinking,
    writeMode: "append",
    outputHint: (c) => `Updates courses/${c.courseSlug}/models.md`,
  },
  "spaced-repetition-scheduler": {
    id: "spaced-repetition-scheduler",
    label: "What's due",
    description: "Schedule and run recall sessions for retention.",
    defaultModel: composer,
    isSession: true,
    writeMode: "append",
    outputHint: (c) => `Updates courses/${c.courseSlug}/schedule.json`,
  },
  "progress-tracker": {
    id: "progress-tracker",
    label: "Where am I",
    description: "Status card and next recommended move from your journal.",
    defaultModel: composer,
    writeMode: "append",
    outputHint: (c) => `Reads journal.md; appends courses/${c.courseSlug}/journal.md`,
  },
};

export const SKILL_LIST = Object.values(SKILLS);

export function skillById(id: string): SkillDef | undefined {
  return SKILLS[id];
}
