import { describe, it, expect } from "vitest";
import {
  scrollRatio,
  scrollPercent,
  isNearBottom,
  mergeReadingRatio,
} from "../src/lib/readingProgress";

describe("readingProgress / scroll math", () => {
  it("returns 0 at the top", () => {
    expect(scrollRatio(0, 2000, 800)).toBe(0);
  });

  it("returns 1 at the very bottom", () => {
    // scrollable = 2000 - 800 = 1200
    expect(scrollRatio(1200, 2000, 800)).toBe(1);
  });

  it("interpolates linearly in between", () => {
    expect(scrollRatio(600, 2000, 800)).toBeCloseTo(0.5, 5);
  });

  it("clamps overscroll (rubber-banding) to 1", () => {
    expect(scrollRatio(5000, 2000, 800)).toBe(1);
  });

  it("clamps negative scrollTop to 0", () => {
    expect(scrollRatio(-50, 2000, 800)).toBe(0);
  });

  it("treats content shorter than the viewport as fully read", () => {
    // Nothing to scroll: a one-screen lesson is 100% read on open.
    expect(scrollRatio(0, 500, 800)).toBe(1);
    expect(scrollRatio(0, 800, 800)).toBe(1);
  });

  it("scrollPercent is scrollRatio * 100", () => {
    expect(scrollPercent(600, 2000, 800)).toBeCloseTo(50, 5);
    expect(scrollPercent(0, 2000, 800)).toBe(0);
  });

  it("mergeReadingRatio is monotonic (never shrinks progress)", () => {
    // Scrolling back up (0.4 < 0.8) must not lower stored progress → no write.
    expect(mergeReadingRatio(0.8, 0.4)).toBeNull();
  });

  it("mergeReadingRatio advances when progress grows past epsilon", () => {
    expect(mergeReadingRatio(0.4, 0.6)).toBeCloseTo(0.6, 5);
    expect(mergeReadingRatio(undefined, 0.3)).toBeCloseTo(0.3, 5);
  });

  it("mergeReadingRatio ignores sub-epsilon jitter", () => {
    expect(mergeReadingRatio(0.5, 0.505)).toBeNull();
  });

  it("mergeReadingRatio always commits the first time it reaches 100%", () => {
    // Even a tiny final nudge to full completion is worth persisting.
    expect(mergeReadingRatio(0.999, 1)).toBe(1);
  });

  it("mergeReadingRatio clamps and is NaN-safe", () => {
    expect(mergeReadingRatio(0.2, 5)).toBe(1);
    expect(mergeReadingRatio(undefined, NaN)).toBeNull();
  });

  it("isNearBottom respects the slack window", () => {
    // distance from bottom = 2000 - 1180 - 800 = 20  → within default 40
    expect(isNearBottom(1180, 2000, 800)).toBe(true);
    // distance = 2000 - 1000 - 800 = 200 → not near
    expect(isNearBottom(1000, 2000, 800)).toBe(false);
    // custom slack
    expect(isNearBottom(1000, 2000, 800, 250)).toBe(true);
  });
});
