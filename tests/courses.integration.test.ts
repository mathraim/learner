import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import path from "node:path";
import os from "node:os";
import fs from "node:fs";
import fsp from "node:fs/promises";

// Mock electron BEFORE importing courses
vi.mock("electron", () => ({
  app: {
    getPath: () => path.join(os.tmpdir(), "learner-test-userdata"),
  },
  safeStorage: { isEncryptionAvailable: () => false },
}));

import {
  createCourse,
  listCourses,
  readCourse,
  updateCourse,
  deleteCourse,
  readCourseFile,
  writeCourseFile,
  setCoursesRoot,
  listCourseDir,
  readHighlights,
  writeHighlights,
} from "../electron/fs/courses";
import type { Highlight } from "../electron/fs/schemas";

const TMP = path.join(os.tmpdir(), `learner-test-${Date.now()}`);

beforeAll(() => {
  fs.mkdirSync(TMP, { recursive: true });
  setCoursesRoot(TMP);
});

afterAll(async () => {
  await fsp.rm(TMP, { recursive: true, force: true });
});

describe("courses CRUD integration", () => {
  it("creates a course with the full directory layout", async () => {
    const m = await createCourse({
      title: "Real Analysis",
      topic: "real analysis",
      level: "L2",
      hoursPerWeek: 8,
      defaultModel: { id: "composer-2.5" },
    });
    expect(m.slug).toBe("real-analysis");
    const dir = path.join(TMP, m.slug);
    expect(fs.existsSync(path.join(dir, "course.json"))).toBe(true);
    expect(fs.existsSync(path.join(dir, "curriculum.md"))).toBe(true);
    expect(fs.existsSync(path.join(dir, "schedule.json"))).toBe(true);
    expect(fs.existsSync(path.join(dir, "lessons"))).toBe(true);
    expect(fs.existsSync(path.join(dir, "exercises"))).toBe(true);
    expect(fs.existsSync(path.join(dir, "projects"))).toBe(true);
    expect(fs.existsSync(path.join(dir, "reviews"))).toBe(true);
  });

  it("listCourses returns the created course", async () => {
    const list = await listCourses();
    expect(list.find((c) => c.manifest.slug === "real-analysis")).toBeDefined();
  });

  it("readCourse / updateCourse round-trip", async () => {
    const c = await readCourse("real-analysis");
    expect(c?.title).toBe("Real Analysis");
    const updated = await updateCourse("real-analysis", { currentRung: "Rung 2" });
    expect(updated?.currentRung).toBe("Rung 2");
  });

  it("safe file write/read", async () => {
    await writeCourseFile("real-analysis", "curriculum.md", "# Plan\n");
    const c = await readCourseFile("real-analysis", "curriculum.md");
    expect(c).toBe("# Plan\n");
  });

  it("nested lesson file works", async () => {
    await writeCourseFile(
      "real-analysis",
      "lessons/01-construction/lesson.md",
      "Lesson body"
    );
    const c = await readCourseFile(
      "real-analysis",
      "lessons/01-construction/lesson.md"
    );
    expect(c).toBe("Lesson body");
  });

  it("rejects unsafe paths", async () => {
    await expect(
      writeCourseFile("real-analysis", "../escape.txt", "nope")
    ).rejects.toThrow();
    await expect(
      readCourseFile("real-analysis", "/etc/passwd")
    ).rejects.toThrow();
  });

  it("listCourseDir lists nested files", async () => {
    const entries = await listCourseDir("real-analysis", "lessons");
    expect(entries.map((e) => e.name)).toContain("01-construction");
  });

  it("highlights round-trip with zod validation", async () => {
    const hl: Highlight = {
      id: "h1",
      color: "yellow",
      selector: { type: "text-quote", exact: "test", prefix: "", suffix: "" },
      createdAt: new Date().toISOString(),
    };
    await writeHighlights("real-analysis", "01-construction", [hl]);
    const back = await readHighlights("real-analysis", "01-construction");
    expect(back.length).toBe(1);
    expect(back[0].id).toBe("h1");
  });

  it("atomic writes leave no .tmp files behind", async () => {
    await writeCourseFile("real-analysis", "journal.md", "Day 1");
    const dir = path.join(TMP, "real-analysis");
    const left = fs.readdirSync(dir).filter((f) => f.includes(".tmp-"));
    expect(left).toEqual([]);
  });

  it("creates two courses without slug collision", async () => {
    const a = await createCourse({
      title: "Topology",
      topic: "general topology",
      level: "L3",
      hoursPerWeek: 6,
      defaultModel: { id: "composer-2.5" },
    });
    const b = await createCourse({
      title: "Topology",
      topic: "algebraic topology",
      level: "L3",
      hoursPerWeek: 6,
      defaultModel: { id: "composer-2.5" },
    });
    expect(a.slug).not.toBe(b.slug);
  });

  it("deleteCourse removes the directory", async () => {
    await deleteCourse("real-analysis");
    expect(fs.existsSync(path.join(TMP, "real-analysis"))).toBe(false);
  });
});
