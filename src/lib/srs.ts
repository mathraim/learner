import type { SpacedRepetitionCard } from "../../electron/fs/schemas";

export type Grade = "again" | "hard" | "good" | "easy";

const STEPS = [1, 3, 7, 16, 35, 90];

export function nextInterval(card: SpacedRepetitionCard, grade: Grade): number {
  const cur = card.interval || 0;
  if (grade === "again") return 1;
  const stepIdx = STEPS.findIndex((s) => s >= cur);
  const base = stepIdx === -1 ? STEPS[STEPS.length - 1] : STEPS[stepIdx];
  if (grade === "hard") return Math.max(1, Math.round(base * 0.8));
  if (grade === "good") {
    const next = STEPS[Math.min(STEPS.length - 1, stepIdx + 1)] ?? base * 1.5;
    return Math.round(next);
  }
  // easy
  const next = STEPS[Math.min(STEPS.length - 1, stepIdx + 2)] ?? base * 2.2;
  return Math.round(next);
}

export function applyGrade(
  card: SpacedRepetitionCard,
  grade: Grade
): SpacedRepetitionCard {
  const interval = nextInterval(card, grade);
  const due = new Date(Date.now() + interval * 24 * 3600 * 1000).toISOString();
  const lapses = grade === "again" ? card.lapses + 1 : card.lapses;
  return { ...card, interval, due, lapses };
}

/** Single source of truth for "is this card due?" — due timestamp at/before now. */
export function isDue(card: { due?: string }, now: number = Date.now()): boolean {
  return Date.parse(card.due ?? "") <= now;
}

export function dueToday(cards: SpacedRepetitionCard[]): SpacedRepetitionCard[] {
  const now = Date.now();
  return cards.filter((c) => isDue(c, now));
}

/** Count due cards from a loosely-typed list (e.g. freshly parsed JSON). */
export function dueCount(cards: { due?: string }[], now: number = Date.now()): number {
  return cards.reduce((n, c) => (isDue(c, now) ? n + 1 : n), 0);
}

export function previewIntervals(
  card: SpacedRepetitionCard
): Record<Grade, number> {
  return {
    again: nextInterval(card, "again"),
    hard: nextInterval(card, "hard"),
    good: nextInterval(card, "good"),
    easy: nextInterval(card, "easy"),
  };
}
