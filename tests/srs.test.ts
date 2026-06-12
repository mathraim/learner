import { describe, it, expect } from "vitest";
import { applyGrade, dueToday, nextInterval, previewIntervals } from "../src/lib/srs";
import type { SpacedRepetitionCard } from "../electron/fs/schemas";

const baseCard: SpacedRepetitionCard = {
  id: "c1",
  lessonId: "l1",
  type: "cloze",
  front: "f",
  back: "b",
  interval: 1,
  due: new Date().toISOString(),
  lapses: 0,
};

describe("srs", () => {
  it("again resets interval to 1", () => {
    expect(nextInterval({ ...baseCard, interval: 35 }, "again")).toBe(1);
  });

  it("good advances to the next step", () => {
    expect(nextInterval({ ...baseCard, interval: 1 }, "good")).toBe(3);
    expect(nextInterval({ ...baseCard, interval: 3 }, "good")).toBe(7);
    expect(nextInterval({ ...baseCard, interval: 7 }, "good")).toBe(16);
  });

  it("easy advances by two steps", () => {
    expect(nextInterval({ ...baseCard, interval: 1 }, "easy")).toBeGreaterThanOrEqual(7);
  });

  it("hard decreases interval but stays >= 1", () => {
    const h = nextInterval({ ...baseCard, interval: 7 }, "hard");
    expect(h).toBeGreaterThanOrEqual(1);
    expect(h).toBeLessThan(7);
  });

  it("applyGrade bumps lapses on again only", () => {
    const a = applyGrade(baseCard, "again");
    expect(a.lapses).toBe(1);
    expect(applyGrade(baseCard, "good").lapses).toBe(0);
  });

  it("dueToday filters by due date", () => {
    const past: SpacedRepetitionCard = {
      ...baseCard,
      id: "past",
      due: new Date(Date.now() - 1000).toISOString(),
    };
    const future: SpacedRepetitionCard = {
      ...baseCard,
      id: "future",
      due: new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
    };
    const out = dueToday([past, future]);
    expect(out.map((c) => c.id)).toEqual(["past"]);
  });

  it("previewIntervals returns 4 grades", () => {
    const p = previewIntervals(baseCard);
    expect(Object.keys(p).sort()).toEqual(["again", "easy", "good", "hard"]);
  });
});
