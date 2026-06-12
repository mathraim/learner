import { describe, it, expect, vi, afterEach } from "vitest";
import { prefersReducedMotion, celebrate } from "../src/lib/milestone";

afterEach(() => {
  vi.unstubAllGlobals();
  // @ts-expect-error cleanup test stub
  delete window.matchMedia;
});

describe("milestone / reduced motion", () => {
  it("returns false when matchMedia is unavailable", () => {
    // jsdom has no matchMedia by default — the guard must not throw.
    expect(prefersReducedMotion()).toBe(false);
  });

  it("reflects the matchMedia result", () => {
    // @ts-expect-error test stub
    window.matchMedia = (q: string) => ({
      matches: q.includes("reduce"),
      media: q,
      addEventListener() {},
      removeEventListener() {},
    });
    expect(prefersReducedMotion()).toBe(true);
  });

  it("celebrate skips confetti DOM work under reduced motion", () => {
    // @ts-expect-error test stub
    window.matchMedia = () => ({
      matches: true,
      media: "",
      addEventListener() {},
      removeEventListener() {},
    });
    const before = document.querySelectorAll(".ml-confetti-piece").length;
    celebrate();
    const after = document.querySelectorAll(".ml-confetti-piece").length;
    expect(after).toBe(before); // no particles appended
  });

  it("celebrate renders confetti when motion is allowed", () => {
    // @ts-expect-error test stub
    window.matchMedia = () => ({
      matches: false,
      media: "",
      addEventListener() {},
      removeEventListener() {},
    });
    celebrate();
    expect(
      document.querySelectorAll(".ml-confetti-piece").length
    ).toBeGreaterThan(0);
  });
});
