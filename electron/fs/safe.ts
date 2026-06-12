import { promises as fs } from "node:fs";
import path from "node:path";

/**
 * Shared filesystem safety + concurrency primitives used by every fs module.
 *
 * Three jobs:
 *  1. Validate course slugs and path segments so a malicious/garbled value can
 *     never escape a single course directory (`..`, absolute paths, separators).
 *  2. Assert that a resolved path is *contained* inside an expected root, as a
 *     belt-and-suspenders check after any `path.join`.
 *  3. Serialize writes to the same file via a per-path async mutex so two
 *     concurrent read-modify-write cycles (e.g. the reader saving a reading
 *     ratio while an agent saves `verifiedAt`) can't clobber each other.
 */

const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,63}$/;
// Path segments (lesson ids, project ids, file basenames) are slightly more
// permissive than slugs but still single-segment, no separators, no dot-dot.
const SEGMENT_RE = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/;

export function isValidSlug(slug: unknown): slug is string {
  return typeof slug === "string" && SLUG_RE.test(slug);
}

export function isValidSegment(seg: unknown): seg is string {
  if (typeof seg !== "string") return false;
  if (seg === "." || seg === "..") return false;
  return SEGMENT_RE.test(seg);
}

export function assertSlug(slug: unknown): string {
  if (!isValidSlug(slug)) {
    throw new Error(`Invalid course slug: ${JSON.stringify(slug)}`);
  }
  return slug;
}

export function assertSegment(seg: unknown, kind = "path segment"): string {
  if (!isValidSegment(seg)) {
    throw new Error(`Invalid ${kind}: ${JSON.stringify(seg)}`);
  }
  return seg;
}

/**
 * Assert that `target` resolves to a path inside `root` (or equal to it).
 * Returns the resolved target path. Throws on containment violation.
 */
export function assertContained(root: string, target: string): string {
  const resolvedRoot = path.resolve(root);
  const resolvedTarget = path.resolve(target);
  const rel = path.relative(resolvedRoot, resolvedTarget);
  const escapes = rel === ".." || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel);
  if (escapes) {
    throw new Error(`Path escapes its root: ${resolvedTarget} not within ${resolvedRoot}`);
  }
  return resolvedTarget;
}

export async function pathExists(p: string): Promise<boolean> {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

export async function atomicWrite(target: string, content: string): Promise<void> {
  await fs.mkdir(path.dirname(target), { recursive: true });
  const tmp = `${target}.tmp-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  await fs.writeFile(tmp, content, "utf8");
  await fs.rename(tmp, target);
}

/* ─────────────────────────────────────────────────────────────────────────
 * Per-path async mutex
 *
 * Each absolute path gets a promise chain. `withFileLock` appends its task to
 * that chain so tasks for the same path run strictly sequentially, while
 * different paths run concurrently. The chain entry is cleaned up when it
 * drains so the map doesn't grow unbounded.
 * ────────────────────────────────────────────────────────────────────── */

const locks = new Map<string, Promise<unknown>>();

export function withFileLock<T>(target: string, task: () => Promise<T>): Promise<T> {
  const key = path.resolve(target);
  const prev = locks.get(key) ?? Promise.resolve();
  const run = prev.then(task, task);
  // Keep the chain alive but swallow errors so one failure doesn't poison the lock.
  const next = run.catch(() => undefined);
  locks.set(key, next);
  void next.then(() => {
    if (locks.get(key) === next) locks.delete(key);
  });
  return run;
}

/** Lock + atomic write convenience for JSON documents. */
export function writeJsonLocked(target: string, value: unknown): Promise<void> {
  return withFileLock(target, () => atomicWrite(target, JSON.stringify(value, null, 2)));
}

/**
 * Read-modify-write a JSON file under the path lock. `mutate` receives the
 * parsed current value (or `fallback` if missing/corrupt) and returns the new
 * value to persist. The whole cycle holds the lock so concurrent callers can't
 * clobber each other.
 */
export async function updateJsonLocked<T>(
  target: string,
  fallback: T,
  parse: (raw: unknown) => T,
  mutate: (current: T) => T
): Promise<T> {
  return withFileLock(target, async () => {
    let current = fallback;
    if (await pathExists(target)) {
      try {
        current = parse(JSON.parse(await fs.readFile(target, "utf8")));
      } catch {
        current = fallback;
      }
    }
    const updated = mutate(current);
    await atomicWrite(target, JSON.stringify(updated, null, 2));
    return updated;
  });
}
