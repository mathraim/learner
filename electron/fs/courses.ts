import { promises as fs } from "node:fs";
import path from "node:path";
import { app } from "electron";
import {
  CourseManifest,
  CourseManifestSchema,
  Highlight,
  HighlightSchema,
  LessonMeta,
  LessonMetaSchema,
  ScheduleSchema,
} from "./schemas";
import { isSafeRelative as isSafeRelativeShared, isSafeRelativeDir as isSafeRelativeDirShared } from "./pathSafety";
import {
  assertContained,
  assertSegment,
  assertSlug,
  atomicWrite as atomicWriteShared,
  pathExists as pathExistsShared,
  withFileLock,
} from "./safe";
import type { CourseSummary, LessonRef, NewCourseInput } from "../ipc/channels";

let coursesRootOverride: string | null = null;

export function setCoursesRoot(p: string) {
  coursesRootOverride = p;
}

export function coursesRoot(): string {
  if (coursesRootOverride) return coursesRootOverride;
  // Prefer repo-local courses/ folder when running from source; fallback to userData.
  const cwd = process.cwd();
  const repoCourses = path.join(cwd, "courses");
  try {
    require("fs").mkdirSync(repoCourses, { recursive: true });
    return repoCourses;
  } catch {
    const ud = path.join(app.getPath("userData"), "courses");
    require("fs").mkdirSync(ud, { recursive: true });
    return ud;
  }
}

export function coursePath(slug: string): string {
  const root = coursesRoot();
  // Validate the slug *and* assert the resolved directory is contained within
  // the courses root. This is the single chokepoint every course path flows
  // through, so a bad slug (`..`, empty, separators) can never escape.
  const dir = path.join(root, assertSlug(slug));
  return assertContained(root, dir);
}

/** Resolve + validate a path inside a course, asserting containment. */
function safeJoin(slug: string, ...segments: string[]): string {
  const base = coursePath(slug);
  const full = path.join(base, ...segments);
  return assertContained(base, full);
}

const pathExists = pathExistsShared;
const atomicWrite = atomicWriteShared;

async function safeReadJson<T>(file: string, parser: (raw: unknown) => T): Promise<T | null> {
  if (!(await pathExists(file))) return null;
  try {
    const raw = await fs.readFile(file, "utf8");
    return parser(JSON.parse(raw));
  } catch {
    try {
      const bak = `${file}.corrupted.${Date.now()}.bak`;
      await fs.rename(file, bak);
    } catch {
      // ignore
    }
    return null;
  }
}

function slugify(s: string): string {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

export async function listCourses(): Promise<CourseSummary[]> {
  const root = coursesRoot();
  await fs.mkdir(root, { recursive: true });
  const entries = await fs.readdir(root, { withFileTypes: true });
  const out: CourseSummary[] = [];
  for (const e of entries) {
    if (!e.isDirectory()) continue;
    const manifestPath = path.join(root, e.name, "course.json");
    const manifest = await safeReadJson(manifestPath, (raw) =>
      CourseManifestSchema.parse(raw)
    );
    if (!manifest) continue;
    const lessons = await listLessons(manifest.slug);
    const stat = await fs.stat(manifestPath).catch(() => null);
    out.push({
      manifest,
      lessonCount: lessons.length,
      verifiedCount: lessons.filter((l) => l.verifiedAt).length,
      lastActivity: stat?.mtime.toISOString() ?? manifest.createdAt,
    });
  }
  out.sort((a, b) => b.lastActivity.localeCompare(a.lastActivity));
  return out;
}

export async function createCourse(input: NewCourseInput): Promise<CourseManifest> {
  const slug = await uniqueSlug(slugify(input.title) || slugify(input.topic) || "course");
  const dir = coursePath(slug);
  await fs.mkdir(dir, { recursive: true });
  await fs.mkdir(path.join(dir, "lessons"), { recursive: true });
  await fs.mkdir(path.join(dir, "exercises"), { recursive: true });
  await fs.mkdir(path.join(dir, "projects"), { recursive: true });
  await fs.mkdir(path.join(dir, "reviews"), { recursive: true });
  const now = new Date().toISOString();
  const manifest: CourseManifest = {
    slug,
    title: input.title,
    topic: input.topic,
    additionalContext: input.additionalContext?.trim() || undefined,
    level: input.level,
    hoursPerWeek: input.hoursPerWeek,
    defaultModel: input.defaultModel,
    createdAt: now,
    startedAt: now,
    currentRung: "Rung 1",
    agentIds: { history: [] },
  };
  await atomicWrite(path.join(dir, "course.json"), JSON.stringify(manifest, null, 2));
  // Stub content files
  const stubs: Record<string, string> = {
    "curriculum.md": "",
    "sources.md": "",
    "journal.md": "",
    "models.md": "",
    "frontier.md": "",
    "weak-spots.md": "",
  };
  for (const [name, content] of Object.entries(stubs)) {
    await atomicWrite(path.join(dir, name), content);
  }
  await atomicWrite(
    path.join(dir, "schedule.json"),
    JSON.stringify({ cards: [] }, null, 2)
  );
  await atomicWrite(
    path.join(dir, "models-graph.json"),
    JSON.stringify({ nodes: [], edges: [] }, null, 2)
  );
  await atomicWrite(
    path.join(dir, "progress.json"),
    JSON.stringify(
      {
        autoAdvance: false,
        completedSteps: [],
        acknowledgedGates: [],
        skipped: [],
        ranAt: {},
      },
      null,
      2
    )
  );
  return manifest;
}

async function uniqueSlug(base: string): Promise<string> {
  let slug = base;
  let i = 2;
  while (await pathExists(coursePath(slug))) {
    slug = `${base}-${i++}`;
  }
  return slug;
}

export async function readCourse(slug: string): Promise<CourseManifest | null> {
  return safeReadJson(path.join(coursePath(slug), "course.json"), (raw) =>
    CourseManifestSchema.parse(raw)
  );
}

export async function updateCourse(
  slug: string,
  patch: Partial<CourseManifest>
): Promise<CourseManifest | null> {
  const file = safeJoin(slug, "course.json");
  return withFileLock(file, async () => {
    const current = await readCourse(slug);
    if (!current) return null;
    const merged = { ...current, ...patch };
    CourseManifestSchema.parse(merged);
    await atomicWrite(file, JSON.stringify(merged, null, 2));
    return merged;
  });
}

export async function deleteCourse(slug: string): Promise<void> {
  // `coursePath` validates the slug and asserts containment, so an empty or
  // `..` slug can never resolve to the courses root or escape it.
  const dir = coursePath(slug);
  const root = path.resolve(coursesRoot());
  if (path.resolve(dir) === root) {
    throw new Error("Refusing to delete the courses root");
  }
  await fs.rm(dir, { recursive: true, force: true });
}

/**
 * Delete one lesson directory and reconcile dependent state. Returns the ids
 * needed by the renderer to prune progress/schedule references.
 */
export async function deleteLesson(
  slug: string,
  lessonId: string
): Promise<{ ok: true; lessonId: string }> {
  assertSegment(lessonId, "lesson id");
  const dir = safeJoin(slug, "lessons", lessonId);
  await fs.rm(dir, { recursive: true, force: true });
  return { ok: true, lessonId };
}

/**
 * Delete an arbitrary path inside a course (a file or a directory under
 * lessons/exercises/projects/reviews/sessions). Validated for containment and
 * never allowed to remove the course root itself.
 */
export async function deletePath(slug: string, rel: string): Promise<{ ok: true }> {
  if (!rel || typeof rel !== "string") throw new Error("Empty path");
  const normalized = path.posix.normalize(rel.replace(/\\/g, "/"));
  if (normalized === "." || normalized === "" || normalized.startsWith("..")) {
    throw new Error(`Refusing to delete unsafe path: ${rel}`);
  }
  const top = normalized.split("/")[0];
  const allowed = ["lessons", "exercises", "projects", "reviews", "sessions"];
  if (!allowed.includes(top)) {
    throw new Error(`Refusing to delete outside allowed subtrees: ${rel}`);
  }
  const full = safeJoin(slug, ...normalized.split("/"));
  if (path.resolve(full) === path.resolve(coursePath(slug))) {
    throw new Error("Refusing to delete the course root");
  }
  await fs.rm(full, { recursive: true, force: true });
  return { ok: true };
}

/**
 * Merge a patch into a lesson's meta.json under a per-file lock. This is the
 * safe path for the reader (readingRatio) and the verifier (verifiedAt) to
 * update meta concurrently without clobbering each other.
 */
export async function updateLessonMeta(
  slug: string,
  lessonId: string,
  patch: Partial<LessonMeta>
): Promise<LessonMeta | null> {
  assertSegment(lessonId, "lesson id");
  const file = safeJoin(slug, "lessons", lessonId, "meta.json");
  return withFileLock(file, async () => {
    if (!(await pathExists(file))) return null;
    let current: LessonMeta;
    try {
      current = LessonMetaSchema.parse(JSON.parse(await fs.readFile(file, "utf8")));
    } catch {
      return null;
    }
    const merged = LessonMetaSchema.parse({ ...current, ...patch });
    await atomicWrite(file, JSON.stringify(merged, null, 2));
    return merged;
  });
}

/**
 * Apply a set of card updates to schedule.json under a per-file lock, merging
 * by id (replace existing, append new) against the LATEST on-disk version.
 *
 * This is the safe path for the recall queue to grade/undo a card: it re-reads
 * the freshest schedule immediately before writing, so it never clobbers cards
 * the SRS agent appended between the renderer's read and write.
 */
export async function applyScheduleCards(
  slug: string,
  updates: unknown[]
): Promise<{ ok: true; count: number }> {
  const file = safeJoin(slug, "schedule.json");
  return withFileLock(file, async () => {
    let current: { cards: any[] } = { cards: [] };
    if (await pathExists(file)) {
      try {
        const parsed = ScheduleSchema.parse(JSON.parse(await fs.readFile(file, "utf8")));
        current = { cards: [...parsed.cards] };
      } catch {
        current = { cards: [] };
      }
    }
    const byId = new Map<string, any>(current.cards.map((c) => [c.id, c]));
    for (const u of updates) {
      const card = u as { id?: string };
      if (!card || typeof card.id !== "string") continue;
      byId.set(card.id, card);
    }
    const merged = { cards: Array.from(byId.values()) };
    // Validate before persisting so a malformed card can't corrupt the file.
    ScheduleSchema.parse(merged);
    await atomicWrite(file, JSON.stringify(merged, null, 2));
    return { ok: true as const, count: updates.length };
  });
}

export const isSafeRelative = isSafeRelativeShared;

export async function readCourseFile(slug: string, rel: string): Promise<string | null> {
  if (!isSafeRelative(rel)) throw new Error(`Unsafe relative path: ${rel}`);
  const full = safeJoin(slug, ...rel.replace(/\\/g, "/").split("/"));
  if (!(await pathExists(full))) return null;
  return fs.readFile(full, "utf8");
}

export async function writeCourseFile(
  slug: string,
  rel: string,
  content: string
): Promise<void> {
  if (!isSafeRelative(rel)) throw new Error(`Unsafe relative path: ${rel}`);
  const full = safeJoin(slug, ...rel.replace(/\\/g, "/").split("/"));
  // Serialize per-path so concurrent writers can't tear or interleave.
  await withFileLock(full, () => atomicWrite(full, content));
}

export async function listLessons(slug: string): Promise<LessonRef[]> {
  const dir = path.join(coursePath(slug), "lessons");
  if (!(await pathExists(dir))) return [];
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const out: LessonRef[] = [];
  for (const e of entries) {
    if (!e.isDirectory()) continue;
    const metaPath = path.join(dir, e.name, "meta.json");
    const lessonPath = path.join(dir, e.name, "lesson.md");
    const meta = await safeReadJson(metaPath, (r) => LessonMetaSchema.parse(r));
    const hasContent = await pathExists(lessonPath);
    if (meta) {
      out.push({
        id: meta.id,
        title: meta.title,
        rung: meta.rung,
        hasContent,
        verifiedAt: meta.verifiedAt,
        readingRatio: meta.readingRatio,
      });
    } else {
      out.push({ id: e.name, title: e.name, rung: "?", hasContent });
    }
  }
  out.sort((a, b) => a.id.localeCompare(b.id));
  return out;
}

export async function readHighlights(slug: string, lessonId: string): Promise<Highlight[]> {
  assertSegment(lessonId, "lesson id");
  const file = safeJoin(slug, "lessons", lessonId, "highlights.json");
  const parsed = await safeReadJson(file, (raw) =>
    Array.isArray(raw) ? raw.map((r) => HighlightSchema.parse(r)) : []
  );
  return parsed ?? [];
}

export async function writeHighlights(
  slug: string,
  lessonId: string,
  highlights: Highlight[]
): Promise<void> {
  assertSegment(lessonId, "lesson id");
  const file = safeJoin(slug, "lessons", lessonId, "highlights.json");
  await withFileLock(file, () => atomicWrite(file, JSON.stringify(highlights, null, 2)));
}

export async function ensureLessonDir(
  slug: string,
  lessonId: string,
  meta: LessonMeta
): Promise<void> {
  assertSegment(lessonId, "lesson id");
  const dir = safeJoin(slug, "lessons", lessonId);
  await fs.mkdir(dir, { recursive: true });
  const metaFile = path.join(dir, "meta.json");
  await withFileLock(metaFile, () => atomicWrite(metaFile, JSON.stringify(meta, null, 2)));
  if (!(await pathExists(path.join(dir, "lesson.md")))) {
    await atomicWrite(path.join(dir, "lesson.md"), "");
  }
}

export async function appendLessonChunk(
  slug: string,
  lessonId: string,
  chunk: string
): Promise<void> {
  assertSegment(lessonId, "lesson id");
  const file = safeJoin(slug, "lessons", lessonId, "lesson.md");
  await fs.mkdir(path.dirname(file), { recursive: true });
  await withFileLock(file, () => fs.appendFile(file, chunk, "utf8"));
}

export interface DirEntryOut {
  name: string;
  isDir: boolean;
  relPath: string;
  mtime: string;
  sizeBytes?: number;
}

export async function listCourseDir(
  slug: string,
  relDir: string
): Promise<DirEntryOut[]> {
  if (!isSafeRelativeDir(relDir)) throw new Error(`Unsafe dir: ${relDir}`);
  const full = path.join(coursePath(slug), relDir);
  if (!(await pathExists(full))) return [];
  const entries = await fs.readdir(full, { withFileTypes: true });
  const out: DirEntryOut[] = [];
  for (const e of entries) {
    const childPath = path.join(full, e.name);
    const stat = await fs.stat(childPath).catch(() => null);
    out.push({
      name: e.name,
      isDir: e.isDirectory(),
      relPath: path.posix.join(relDir.replace(/\\/g, "/"), e.name),
      mtime: stat?.mtime.toISOString() ?? new Date(0).toISOString(),
      sizeBytes: stat && !e.isDirectory() ? stat.size : undefined,
    });
  }
  out.sort((a, b) => a.name.localeCompare(b.name));
  return out;
}

const isSafeRelativeDir = isSafeRelativeDirShared;

export { ScheduleSchema };
