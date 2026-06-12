import { describe, it, expect } from "vitest";
import {
  CourseManifestSchema,
  LessonMetaSchema,
  HighlightSchema,
  SpacedRepetitionCardSchema,
  ScheduleSchema,
} from "../electron/fs/schemas";

describe("schemas", () => {
  it("validates a well-formed CourseManifest", () => {
    const result = CourseManifestSchema.safeParse({
      slug: "real-analysis",
      title: "Real Analysis",
      topic: "real analysis",
      level: "L2",
      hoursPerWeek: 8,
      defaultModel: { id: "composer-2.5" },
      createdAt: new Date().toISOString(),
      startedAt: new Date().toISOString(),
      currentRung: "Rung 1",
      agentIds: { history: [] },
    });
    expect(result.success).toBe(true);
  });

  it("rejects an invalid level", () => {
    const result = CourseManifestSchema.safeParse({
      slug: "x",
      title: "x",
      topic: "x",
      level: "L9",
      hoursPerWeek: 1,
      defaultModel: { id: "auto" },
      createdAt: "x",
      startedAt: "x",
      currentRung: "x",
      agentIds: { history: [] },
    });
    expect(result.success).toBe(false);
  });

  it("LessonMeta requires id, title, skill, model, tags", () => {
    expect(LessonMetaSchema.safeParse({}).success).toBe(false);
    expect(
      LessonMetaSchema.safeParse({
        id: "1",
        title: "t",
        rung: "r",
        createdAt: "now",
        skill: "ultimate-teacher",
        model: { id: "composer-2.5" },
        tags: [],
      }).success
    ).toBe(true);
  });

  it("LessonMeta accepts the optional file-backed reading progress fields", () => {
    const base = {
      id: "1",
      title: "t",
      rung: "r",
      createdAt: "now",
      skill: "ultimate-teacher",
      model: { id: "composer-2.5" },
      tags: [],
    };
    // Forward compatible: new fields parse.
    expect(
      LessonMetaSchema.safeParse({
        ...base,
        readingRatio: 0.42,
        readingUpdatedAt: "2026-06-08T00:00:00.000Z",
      }).success
    ).toBe(true);
    // Out-of-range ratio is rejected.
    expect(LessonMetaSchema.safeParse({ ...base, readingRatio: 1.5 }).success).toBe(false);
    // Backwards compatible: legacy meta (no reading fields) still validates.
    expect(LessonMetaSchema.safeParse(base).success).toBe(true);
  });

  it("Highlight requires text-quote selector with prefix/suffix", () => {
    expect(
      HighlightSchema.safeParse({
        id: "h1",
        color: "yellow",
        selector: { type: "text-quote", exact: "x", prefix: "", suffix: "" },
        createdAt: "now",
      }).success
    ).toBe(true);
    expect(
      HighlightSchema.safeParse({
        id: "h1",
        color: "rainbow",
        selector: { type: "text-quote", exact: "x", prefix: "", suffix: "" },
        createdAt: "now",
      }).success
    ).toBe(false);
  });

  it("SpacedRepetitionCard validates", () => {
    expect(
      SpacedRepetitionCardSchema.safeParse({
        id: "c1",
        lessonId: "l1",
        type: "cloze",
        front: "f",
        back: "b",
        interval: 1,
        due: new Date().toISOString(),
        lapses: 0,
      }).success
    ).toBe(true);
  });

  it("Schedule accepts empty cards", () => {
    expect(ScheduleSchema.safeParse({ cards: [] }).success).toBe(true);
  });
});
