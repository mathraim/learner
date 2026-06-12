/**
 * Per-lesson scroll restoration + progress tracking, stored in localStorage.
 *
 * Key shape: `lr:<courseSlug>:<lessonId>` → `{ ratio: 0..1, scrollTop, at }`.
 * Ratio is what the lesson list ring uses; scrollTop is what the reader
 * uses to restore exact position on reopen.
 */

const KEY_PREFIX = "lr:";

export interface ReadingProgress {
  ratio: number;
  scrollTop: number;
  at: number;
}

function k(slug: string, lessonId: string): string {
  return `${KEY_PREFIX}${slug}:${lessonId}`;
}

/**
 * Pure scroll-progress math, extracted so it can be unit-tested without a DOM
 * and reused by both the visible progress bar and the saved `ratio`.
 *
 * Returns a clamped `0..1` fraction. Degenerate scrollers (content shorter
 * than the viewport, so there is nothing to scroll) report `1` — the reader
 * has, by definition, seen the whole lesson.
 */
export function scrollRatio(
  scrollTop: number,
  scrollHeight: number,
  clientHeight: number
): number {
  const scrollable = scrollHeight - clientHeight;
  if (!(scrollable > 0)) return 1;
  const r = scrollTop / scrollable;
  if (Number.isNaN(r)) return 0;
  return Math.min(1, Math.max(0, r));
}

/** Convenience: `scrollRatio` expressed as a `0..100` percentage. */
export function scrollPercent(
  scrollTop: number,
  scrollHeight: number,
  clientHeight: number
): number {
  return scrollRatio(scrollTop, scrollHeight, clientHeight) * 100;
}

/**
 * Reading progress is monotonic: the lesson-list ring shows *how far you have
 * read*, so scrolling back up must not shrink it. Merge the incoming ratio
 * with the stored one by taking the clamped max. A small epsilon avoids
 * thrashing persistence on sub-pixel jitter — returns `null` when the change
 * is not worth a write.
 */
export function mergeReadingRatio(
  prev: number | undefined,
  next: number,
  epsilon = 0.01
): number | null {
  const base = typeof prev === "number" && prev >= 0 ? Math.min(1, prev) : 0;
  const incoming = Math.min(1, Math.max(0, Number.isNaN(next) ? 0 : next));
  const merged = Math.max(base, incoming);
  if (merged - base < epsilon && !(merged >= 1 && base < 1)) return null;
  return merged;
}

/** True when the scroller is within `slack` px of the bottom. */
export function isNearBottom(
  scrollTop: number,
  scrollHeight: number,
  clientHeight: number,
  slack = 40
): boolean {
  return scrollHeight - scrollTop - clientHeight < slack;
}

export function loadProgress(slug: string, lessonId: string): ReadingProgress | null {
  try {
    const raw = localStorage.getItem(k(slug, lessonId));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      typeof parsed?.ratio === "number" &&
      typeof parsed?.scrollTop === "number" &&
      typeof parsed?.at === "number"
    ) {
      return parsed as ReadingProgress;
    }
  } catch {
    // ignore
  }
  return null;
}

export function saveProgress(
  slug: string,
  lessonId: string,
  p: Omit<ReadingProgress, "at">
): void {
  try {
    localStorage.setItem(
      k(slug, lessonId),
      JSON.stringify({ ...p, at: Date.now() })
    );
  } catch {
    // ignore quota / disabled storage
  }
}

export function clearProgress(slug: string, lessonId: string): void {
  try {
    localStorage.removeItem(k(slug, lessonId));
  } catch {
    // ignore
  }
}
