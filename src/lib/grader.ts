import type { SpacedRepetitionCard } from "../../electron/fs/schemas";
import type { Grade } from "./srs";

/**
 * Result of grading one typed recall attempt. Mirrors the JSON contract the
 * model is asked to emit in `buildGraderPrompt`.
 */
export interface GradeReport {
  /** 0–100 mastery of *this* attempt against the expected answer. */
  score: number;
  /** One-line verdict shown above the breakdown. */
  verdict: string;
  /** Concrete things the answer got right (mechanism-level, not vague). */
  strengths: string[];
  /** Concrete gaps: missing conditions, wrong causality, imprecision. */
  gaps: string[];
  /** The tight, ideal answer the learner should be able to produce. */
  idealAnswer: string;
  /** One actionable sentence on how to close the largest gap. */
  coaching: string;
}

/** A score at or above this is treated as a "perfect" recall. */
export const PERFECT_SCORE = 90;

/**
 * Map a recall score to the SRS grade used for scheduling. Deliberately
 * conservative: only a near-complete answer earns "easy".
 */
export function scoreToGrade(score: number): Grade {
  if (score < 50) return "again";
  if (score < 75) return "hard";
  if (score < PERFECT_SCORE) return "good";
  return "easy";
}

/** Human-friendly band label for a score, for the score ring. */
export function scoreBand(score: number): {
  label: string;
  tone: "danger" | "warning" | "success" | "accent";
} {
  if (score < 50) return { label: "Not yet", tone: "danger" };
  if (score < 75) return { label: "Shaky", tone: "warning" };
  if (score < PERFECT_SCORE) return { label: "Solid", tone: "success" };
  return { label: "Mastered", tone: "accent" };
}

const TYPE_GUIDANCE: Record<SpacedRepetitionCard["type"], string> = {
  cloze:
    "This is a cloze card: the learner had to produce the hidden term(s). The expected answer is the term itself. Accept exact synonyms; reject near-misses that change the meaning.",
  "free-recall":
    "This is a free-recall card: judge whether the learner reconstructed the concept from memory with the right mechanism, not just keywords.",
  predict:
    "This is a predict-the-output card: judge whether the predicted result and the reasoning that produces it are both correct.",
  explain:
    "This is an explanation card: demand a mechanism-complete causal chain. Penalize glossed steps, reversed causality, and undefined terms even if the conclusion is right.",
};

/**
 * Build a strict grading prompt. The model is told to act as an exacting
 * examiner and return ONLY a fenced JSON object matching `GradeReport`.
 */
export function buildGraderPrompt(
  card: SpacedRepetitionCard,
  userAnswer: string,
  attemptNumber: number
): string {
  return [
    "You are a rigorous, fair examiner grading a single spaced-repetition recall attempt.",
    "Grade ONLY what the learner wrote against the expected answer. Do not be generous; reward precision and mechanism, not vibes.",
    "",
    TYPE_GUIDANCE[card.type],
    "",
    `Attempt number: ${attemptNumber} (the learner may revise and resubmit; grade this attempt on its own merits).`,
    "",
    "PROMPT (what the learner was asked):",
    "```",
    card.front,
    "```",
    "",
    "EXPECTED ANSWER (the reference — may be terse; infer the full intended answer):",
    "```",
    card.back,
    "```",
    "",
    "LEARNER'S ANSWER:",
    "```",
    userAnswer.trim() || "(blank)",
    "```",
    "",
    "Return ONLY a single JSON object inside a ```json code fence, with EXACTLY these keys:",
    "{",
    '  "score": <integer 0-100, how complete and correct THIS answer is>,',
    '  "verdict": "<one short sentence>",',
    '  "strengths": ["<specific correct point>", ...],',
    '  "gaps": ["<specific missing or wrong point>", ...],',
    '  "idealAnswer": "<the tight, model answer the learner should be able to give>",',
    '  "coaching": "<one actionable sentence to close the biggest gap>"',
    "}",
    "Use $...$ for any math. If the answer is blank or off-topic, score it low and put the real answer in idealAnswer.",
    "Output nothing except the JSON code fence.",
  ].join("\n");
}

/**
 * Parse the model's response into a GradeReport. Tolerates surrounding prose,
 * a ```json fence, or a bare object. Throws if no usable object is found.
 */
export function parseGradeReport(text: string): GradeReport {
  const obj = extractJsonObject(text);
  if (!obj) throw new Error("Could not parse a grade from the response.");
  const score = clampScore(Number(obj.score));
  return {
    score,
    verdict: str(obj.verdict) || "Graded.",
    strengths: strArray(obj.strengths),
    gaps: strArray(obj.gaps),
    idealAnswer: str(obj.idealAnswer),
    coaching: str(obj.coaching),
  };
}

function clampScore(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(100, Math.round(n)));
}

function str(v: unknown): string {
  return typeof v === "string" ? v.trim() : "";
}

function strArray(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v.map((x) => (typeof x === "string" ? x.trim() : String(x))).filter(Boolean);
}

function extractJsonObject(text: string): Record<string, unknown> | null {
  if (!text) return null;
  // Prefer a fenced ```json block.
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidates: string[] = [];
  if (fence) candidates.push(fence[1]);
  // Fall back to the first balanced { ... } span.
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start !== -1 && end > start) candidates.push(text.slice(start, end + 1));
  for (const c of candidates) {
    try {
      const parsed = JSON.parse(c.trim());
      if (parsed && typeof parsed === "object") return parsed as Record<string, unknown>;
    } catch {
      // try next candidate
    }
  }
  return null;
}
