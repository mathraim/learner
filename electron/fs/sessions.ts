import { promises as fs } from "node:fs";
import path from "node:path";
import {
  SessionIndexSchema,
  SessionRecordSchema,
  type SessionIndex,
  type SessionIndexEntry,
  type SessionRecord,
  type SessionTurn,
  type ModelSelection,
} from "./schemas";
import { coursePath } from "./courses";
import { atomicWrite as atomicWriteShared, withFileLock } from "./safe";

/**
 * Persisted agent sessions. One file per session (`sessions/<id>.json`)
 * plus a `sessions/index.json` summary so the History view doesn't need
 * to open every record. Writes are debounced per-session to keep the
 * disk quiet during heavy streaming.
 */

function sessionsDir(slug: string): string {
  return path.join(coursePath(slug), "sessions");
}

function sessionFile(slug: string, id: string): string {
  return path.join(sessionsDir(slug), `${safeId(id)}.json`);
}

function indexFile(slug: string): string {
  return path.join(sessionsDir(slug), "index.json");
}

function safeId(id: string): string {
  return id.replace(/[^a-zA-Z0-9_-]/g, "");
}

async function pathExists(p: string): Promise<boolean> {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

const atomicWrite = atomicWriteShared;

/* ─────────────────────────────────────────────────────────────────────────
 * Debounced per-session writer
 *
 * Many `append` calls arrive in tight bursts (one per agent turn finalize,
 * sometimes back-to-back). We coalesce them into a single write per
 * session on a short timer. On `close`, we flush synchronously so the
 * History view is always up-to-date when the user opens it next.
 * ────────────────────────────────────────────────────────────────────── */

interface PendingWrite {
  slug: string;
  record: SessionRecord;
  timer: NodeJS.Timeout | null;
}

const pending = new Map<string, PendingWrite>(); // keyed by `${slug}::${id}`
const FLUSH_MS = 500;

function pendingKey(slug: string, id: string): string {
  return `${slug}::${id}`;
}

async function flushPending(key: string): Promise<void> {
  const p = pending.get(key);
  if (!p) return;
  if (p.timer) {
    clearTimeout(p.timer);
    p.timer = null;
  }
  pending.delete(key);
  await atomicWrite(
    sessionFile(p.slug, p.record.id),
    JSON.stringify(p.record, null, 2)
  );
  await rebuildIndexEntry(p.slug, p.record);
}

function scheduleWrite(slug: string, record: SessionRecord): void {
  const key = pendingKey(slug, record.id);
  const existing = pending.get(key);
  if (existing) {
    existing.record = record;
    if (existing.timer) return;
  }
  const entry: PendingWrite = {
    slug,
    record,
    timer: null,
  };
  pending.set(key, entry);
  entry.timer = setTimeout(() => {
    void flushPending(key);
  }, FLUSH_MS);
}

async function rebuildIndexEntry(slug: string, record: SessionRecord): Promise<void> {
  const file = indexFile(slug);
  await withFileLock(file, async () => {
    const idx = await readIndex(slug);
    const summary: SessionIndexEntry = {
      id: record.id,
      skillId: record.skillId,
      skillLabel: record.skillLabel,
      title: record.title,
      lessonId: record.lessonId,
      startedAt: record.startedAt,
      endedAt: record.endedAt,
      turnCount: record.turns.length,
    };
    const filtered = idx.sessions.filter((s) => s.id !== record.id);
    filtered.push(summary);
    filtered.sort((a, b) => b.startedAt.localeCompare(a.startedAt));
    await atomicWrite(file, JSON.stringify({ sessions: filtered }, null, 2));
  });
}

/**
 * Flush every pending session write immediately. Called from `before-quit`
 * so the last turns of an in-flight conversation are never lost to the 500ms
 * debounce. Bounded by the caller's quit timeout.
 */
export async function flushAllPendingSessions(): Promise<void> {
  const keys = [...pending.keys()];
  await Promise.allSettled(keys.map((k) => flushPending(k)));
}

export async function readIndex(slug: string): Promise<SessionIndex> {
  const file = indexFile(slug);
  if (!(await pathExists(file))) return { sessions: [] };
  try {
    const raw = await fs.readFile(file, "utf8");
    const parsed = SessionIndexSchema.safeParse(JSON.parse(raw));
    if (parsed.success) return parsed.data;
  } catch {
    // ignore corruption — rebuilt on next write
  }
  return { sessions: [] };
}

export async function readSession(slug: string, id: string): Promise<SessionRecord | null> {
  // Flush any pending write first so callers see the latest state.
  const key = pendingKey(slug, id);
  if (pending.has(key)) await flushPending(key);
  const file = sessionFile(slug, id);
  if (!(await pathExists(file))) return null;
  try {
    const raw = await fs.readFile(file, "utf8");
    const parsed = SessionRecordSchema.safeParse(JSON.parse(raw));
    if (parsed.success) return parsed.data;
  } catch {
    // ignore
  }
  return null;
}

export interface CreateSessionArgs {
  id: string;
  courseSlug: string;
  skillId: string;
  skillLabel?: string;
  lessonId?: string;
  model: ModelSelection;
  openingPrompt?: string;
}

export async function createSession(args: CreateSessionArgs): Promise<SessionRecord> {
  const now = new Date().toISOString();
  const title = args.openingPrompt
    ? args.openingPrompt.replace(/\s+/g, " ").slice(0, 120)
    : undefined;
  const record: SessionRecord = {
    id: safeId(args.id),
    courseSlug: args.courseSlug,
    skillId: args.skillId,
    skillLabel: args.skillLabel,
    lessonId: args.lessonId,
    model: args.model,
    startedAt: now,
    title,
    turns: [],
  };
  // Persist immediately (not debounced) so a session always exists on disk
  // before the first turn is appended, and so a crash right after creation
  // doesn't drop the whole session.
  await atomicWrite(sessionFile(args.courseSlug, record.id), JSON.stringify(record, null, 2));
  await rebuildIndexEntry(args.courseSlug, record);
  return record;
}

export interface AppendArgs {
  slug: string;
  id: string;
  turn: SessionTurn;
}

export async function appendTurn(args: AppendArgs): Promise<{ ok: boolean }> {
  // Serialize all appends to a given session so two concurrent calls can't
  // each read the same `existing` and drop one another's turn.
  return withFileLock(sessionFile(args.slug, args.id), async () => {
    const existing =
      pending.get(pendingKey(args.slug, args.id))?.record ??
      (await readSession(args.slug, args.id));
    if (!existing) {
      // No prior record: the renderer failed to create first. Report failure
      // instead of silently dropping the turn.
      return { ok: false };
    }
    const updated: SessionRecord = {
      ...existing,
      title:
        existing.title ??
        (args.turn.role === "user" ? args.turn.text.slice(0, 120) : undefined),
      turns: [...existing.turns, args.turn],
    };
    scheduleWrite(args.slug, updated);
    return { ok: true };
  });
}

export async function closeSession(slug: string, id: string): Promise<void> {
  const key = pendingKey(slug, id);
  const cur = pending.get(key)?.record ?? (await readSession(slug, id));
  if (!cur) return;
  const updated: SessionRecord = {
    ...cur,
    endedAt: cur.endedAt ?? new Date().toISOString(),
  };
  scheduleWrite(slug, updated);
  await flushPending(key);
}

export async function deleteSession(slug: string, id: string): Promise<void> {
  const key = pendingKey(slug, id);
  // Drop any pending debounced write first so a late flush can't resurrect
  // the file after we delete it (zombie session).
  const p = pending.get(key);
  if (p?.timer) clearTimeout(p.timer);
  pending.delete(key);
  const file = sessionFile(slug, id);
  await withFileLock(file, async () => {
    if (await pathExists(file)) await fs.unlink(file).catch(() => undefined);
  });
  const idxFile = indexFile(slug);
  await withFileLock(idxFile, async () => {
    const idx = await readIndex(slug);
    const filtered = idx.sessions.filter((s) => s.id !== safeId(id));
    await atomicWrite(idxFile, JSON.stringify({ sessions: filtered }, null, 2));
  });
}

/**
 * On main process startup, walk every course and mark any session whose
 * file lacks `endedAt` as interrupted. Prevents zombie sessions in
 * History when the app was killed mid-conversation.
 */
export async function reconcileOrphanSessions(slugs: string[]): Promise<void> {
  for (const slug of slugs) {
    const idx = await readIndex(slug);
    let mutated = false;
    for (const entry of idx.sessions) {
      if (entry.endedAt) continue;
      const rec = await readSession(slug, entry.id);
      if (!rec || rec.endedAt) continue;
      const now = new Date().toISOString();
      const patched: SessionRecord = {
        ...rec,
        endedAt: now,
        turns: [
          ...rec.turns,
          {
            role: "system",
            text: "Session interrupted (app closed before this conversation ended).",
            at: now,
            flavor: "interrupted",
          },
        ],
      };
      await atomicWrite(sessionFile(slug, rec.id), JSON.stringify(patched, null, 2));
      entry.endedAt = now;
      entry.turnCount = patched.turns.length;
      mutated = true;
    }
    if (mutated) {
      await atomicWrite(indexFile(slug), JSON.stringify(idx, null, 2));
    }
  }
}
