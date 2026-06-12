import type { Highlight } from "../../electron/fs/schemas";

export const HIGHLIGHT_COLORS = [
  "yellow",
  "green",
  "blue",
  "pink",
  "purple",
] as const;
export type HighlightColor = (typeof HIGHLIGHT_COLORS)[number];

const CTX = 30;

export function buildSelector(
  full: string,
  start: number,
  end: number
): Highlight["selector"] {
  const exact = full.slice(start, end);
  const prefix = full.slice(Math.max(0, start - CTX), start);
  const suffix = full.slice(end, Math.min(full.length, end + CTX));
  return { type: "text-quote", exact, prefix, suffix };
}

export interface AnchorResult {
  start: number;
  end: number;
  confidence: number;
}

/**
 * Re-anchor a highlight to a new full-text by trying:
 *   1) exact match (with prefix+suffix tie-breaker among multiple matches)
 *   2) prefix+suffix bracket match
 *   3) fuzzy match by exact substring with shortened context
 * Returns null if confidence is below the threshold.
 */
export function reanchor(
  full: string,
  sel: Highlight["selector"],
  threshold = 0.5
): AnchorResult | null {
  const exact = sel.exact;
  if (!exact) return null;

  const allExact: number[] = [];
  let idx = full.indexOf(exact);
  while (idx !== -1) {
    allExact.push(idx);
    idx = full.indexOf(exact, idx + 1);
  }

  if (allExact.length === 1) {
    return { start: allExact[0], end: allExact[0] + exact.length, confidence: 1 };
  }
  if (allExact.length > 1) {
    let best: { pos: number; score: number } | null = null;
    for (const pos of allExact) {
      const prefix = full.slice(Math.max(0, pos - sel.prefix.length), pos);
      const suffix = full.slice(pos + exact.length, pos + exact.length + sel.suffix.length);
      const score =
        contextScore(prefix, sel.prefix) + contextScore(suffix, sel.suffix);
      if (!best || score > best.score) best = { pos, score };
    }
    if (best) {
      return {
        start: best.pos,
        end: best.pos + exact.length,
        confidence: Math.min(1, best.score / 2),
      };
    }
  }

  // Step 2: prefix+suffix bracket
  if (sel.prefix && sel.suffix) {
    const after = full.indexOf(sel.prefix);
    if (after !== -1) {
      const start = after + sel.prefix.length;
      const suffixAt = full.indexOf(sel.suffix, start);
      if (suffixAt !== -1) {
        const span = full.slice(start, suffixAt);
        if (span.length > 0 && Math.abs(span.length - exact.length) <= exact.length) {
          return { start, end: suffixAt, confidence: 0.7 };
        }
      }
    }
  }

  // Step 3: fuzzy via shortest distinctive substring
  const shrunk = exact.slice(0, Math.min(exact.length, 24));
  const fuzzyIdx = full.indexOf(shrunk);
  if (fuzzyIdx !== -1) {
    const score = shrunk.length / exact.length;
    if (score >= threshold) {
      return { start: fuzzyIdx, end: fuzzyIdx + shrunk.length, confidence: score * 0.6 };
    }
  }

  return null;
}

function contextScore(actual: string, expected: string): number {
  if (!expected) return 0.5;
  let i = 0;
  const max = Math.min(actual.length, expected.length);
  while (i < max && actual[actual.length - 1 - i] === expected[expected.length - 1 - i]) {
    i++;
  }
  return i / Math.max(1, expected.length);
}

export function newHighlightId(): string {
  return `hl-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Given the rendered article element and the highlights, wrap matching text
 * ranges with span.hl-<color>. Walks text nodes and matches `selector.exact`.
 * Returns the ids of highlights it could not anchor.
 */
export function applyHighlights(
  root: HTMLElement,
  highlights: Highlight[]
): { orphaned: string[] } {
  // Strip any prior application
  root.querySelectorAll("span[data-hl]").forEach((span) => {
    const text = span.textContent ?? "";
    const tn = document.createTextNode(text);
    span.replaceWith(tn);
  });
  root.normalize();

  const orphaned: string[] = [];
  for (const h of highlights) {
    if (!wrapFirstMatch(root, h)) orphaned.push(h.id);
  }
  return { orphaned };
}

function wrapFirstMatch(root: HTMLElement, h: Highlight): boolean {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const exact = h.selector.exact;
  let node = walker.nextNode() as Text | null;
  while (node) {
    const text = node.nodeValue ?? "";
    const idx = text.indexOf(exact);
    if (idx !== -1) {
      const after = node.splitText(idx);
      const remaining = after.splitText(exact.length);
      void remaining;
      const span = document.createElement("span");
      span.className = `hl-${h.color}`;
      span.dataset.hl = h.id;
      if (h.note) span.dataset.note = "1";
      span.textContent = exact;
      after.replaceWith(span);
      return true;
    }
    node = walker.nextNode() as Text | null;
  }
  return false;
}
