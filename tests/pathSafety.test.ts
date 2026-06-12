import { describe, it, expect } from "vitest";
import { isSafeRelative, isSafeRelativeDir } from "../electron/fs/pathSafety";

describe("path safety", () => {
  it("accepts top-level whitelisted files", () => {
    for (const f of [
      "curriculum.md",
      "sources.md",
      "journal.md",
      "models.md",
      "frontier.md",
      "weak-spots.md",
      "schedule.json",
      "models-graph.json",
      "course.json",
      "progress.json",
    ]) {
      expect(isSafeRelative(f), f).toBe(true);
    }
  });

  it("accepts nested files under known dirs", () => {
    expect(isSafeRelative("lessons/01-foo/lesson.md")).toBe(true);
    expect(isSafeRelative("projects/01-foo/brief.md")).toBe(true);
    expect(isSafeRelative("reviews/2026-05-28-socratic-foo.md")).toBe(true);
    expect(isSafeRelative("exercises/2026-05-28-rung-1.md")).toBe(true);
  });

  it("rejects traversal attempts", () => {
    expect(isSafeRelative("../etc/passwd")).toBe(false);
    expect(isSafeRelative("lessons/../../escape")).toBe(false);
    expect(isSafeRelative("/absolute/path")).toBe(false);
  });

  it("rejects unknown top-level files", () => {
    expect(isSafeRelative("secrets.json")).toBe(false);
    expect(isSafeRelative("random.txt")).toBe(false);
  });

  it("rejects empty / non-strings", () => {
    expect(isSafeRelative("")).toBe(false);
    // @ts-expect-error testing runtime guards
    expect(isSafeRelative(undefined)).toBe(false);
    // @ts-expect-error testing runtime guards
    expect(isSafeRelative(null)).toBe(false);
  });

  it("isSafeRelativeDir accepts known top dirs", () => {
    expect(isSafeRelativeDir("lessons")).toBe(true);
    expect(isSafeRelativeDir("projects/01-x")).toBe(true);
    expect(isSafeRelativeDir("")).toBe(true);
    expect(isSafeRelativeDir("..")).toBe(false);
    expect(isSafeRelativeDir("system")).toBe(false);
  });
});
