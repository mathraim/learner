import { create } from "zustand";
import type { ModelSelection } from "../../electron/fs/schemas";

export interface OutlineItem {
  level: number;
  text: string;
  id: string;
}

export interface SessionInit {
  skillId: string;
  courseSlug: string;
  lessonId?: string;
  model: ModelSelection;
  openingPrompt: string;
  /**
   * When set, the pane continues an existing transcript instead of starting a
   * fresh one: SessionView loads its prior turns and does NOT auto-send the
   * opening prompt. The per-course agent (manifest.agentIds.current) already
   * carries the conversation memory, so this is a true resume.
   */
  resumeSessionId?: string;
}

export interface PendingSelectionAction {
  skillId: string;
  prompt: string;
  defaultModel: { id: string };
}

/**
 * Each open session pane carries a stable `key` (assigned at open time) so
 * the React subtree for that pane can be uniquely keyed. Switching tabs
 * unmounts the previously-active SessionView and mounts the next one.
 * Each pane writes its own transcript file via the sessions IPC, so
 * switching is non-destructive — the prior pane's in-flight run is cancelled
 * by SessionView's unmount cleanup.
 */
export interface OpenSession extends SessionInit {
  key: string;
  openedAt: number;
  /** The transcript id once known — assigned by SessionView for fresh panes,
   *  or carried in from `resumeSessionId`. Enables restore-as-resume on
   *  restart so a reopened app never silently re-fires opening prompts. */
  sessionId?: string;
}

interface LessonUIState {
  outline: OutlineItem[];
  setOutline: (o: OutlineItem[]) => void;
  openSessions: OpenSession[];
  activeSessionKey: string | null;
  activeSession: SessionInit | null;
  startSession: (s: SessionInit) => void;
  endSession: () => void;
  setActiveSessionKey: (key: string) => void;
  closeSessionByKey: (key: string) => void;
  /** Record the transcript id a fresh pane created, so it can be restored as a
   *  resume after an app restart. */
  attachSessionId: (key: string, sessionId: string) => void;
  /** Restore previously-open panes for a course from disk (all in resume mode
   *  so nothing auto-runs). Replaces the current pane set. */
  restoreSessions: (courseSlug: string) => void;
  /** Close every open pane tied to a lesson (used when the lesson is deleted). */
  closeLessonSessions: (lessonId: string) => void;
  pendingSelectionAction: PendingSelectionAction | null;
  setPendingSelectionAction: (p: PendingSelectionAction | null) => void;
  reset: () => void;
}

function newKey(): string {
  return `pane-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

/* ── Per-course pane persistence ────────────────────────────────────────────
 * Open panes are persisted to localStorage keyed by course so a restart can
 * restore them. Only panes whose transcript id is known are persisted, and
 * they are always restored in *resume* mode — the app must never silently
 * re-fire an opening prompt (and re-bill a run) just because it reopened. */
const PANE_KEY = (slug: string) => `learner:panes:${slug}`;

function persistPanes(slug: string | undefined, panes: OpenSession[], activeKey: string | null) {
  if (!slug) return;
  try {
    const restorable = panes.filter((p) => p.sessionId);
    if (restorable.length === 0) {
      window.localStorage.removeItem(PANE_KEY(slug));
      return;
    }
    window.localStorage.setItem(
      PANE_KEY(slug),
      JSON.stringify({ panes: restorable, activeKey })
    );
  } catch {
    // localStorage may be unavailable — pane restore is best-effort.
  }
}

function activeCourseSlug(panes: OpenSession[]): string | undefined {
  return panes[0]?.courseSlug;
}

export const useLessonUI = create<LessonUIState>((set, get) => ({
  outline: [],
  setOutline: (o) => set({ outline: o }),
  openSessions: [],
  activeSessionKey: null,
  activeSession: null,
  startSession: (s) => {
    const key = newKey();
    const open: OpenSession = {
      ...s,
      key,
      openedAt: Date.now(),
      sessionId: s.resumeSessionId,
    };
    set((cur) => {
      const openSessions = [...cur.openSessions, open];
      persistPanes(s.courseSlug, openSessions, key);
      return { openSessions, activeSessionKey: key, activeSession: s };
    });
  },
  endSession: () => {
    const { activeSessionKey, openSessions } = get();
    if (!activeSessionKey) {
      set({ activeSession: null });
      return;
    }
    const remaining = openSessions.filter((p) => p.key !== activeSessionKey);
    const next = remaining[remaining.length - 1] ?? null;
    persistPanes(activeCourseSlug(openSessions), remaining, next?.key ?? null);
    set({
      openSessions: remaining,
      activeSessionKey: next?.key ?? null,
      activeSession: next ? { ...next } : null,
    });
  },
  setActiveSessionKey: (key) => {
    const target = get().openSessions.find((p) => p.key === key);
    if (!target) return;
    persistPanes(target.courseSlug, get().openSessions, key);
    set({ activeSessionKey: key, activeSession: { ...target } });
  },
  closeSessionByKey: (key) => {
    const { openSessions, activeSessionKey } = get();
    const remaining = openSessions.filter((p) => p.key !== key);
    if (activeSessionKey === key) {
      const next = remaining[remaining.length - 1] ?? null;
      persistPanes(activeCourseSlug(openSessions), remaining, next?.key ?? null);
      set({
        openSessions: remaining,
        activeSessionKey: next?.key ?? null,
        activeSession: next ? { ...next } : null,
      });
    } else {
      persistPanes(activeCourseSlug(openSessions), remaining, activeSessionKey);
      set({ openSessions: remaining });
    }
  },
  attachSessionId: (key, sessionId) => {
    set((cur) => {
      const openSessions = cur.openSessions.map((p) =>
        p.key === key ? { ...p, sessionId } : p
      );
      persistPanes(activeCourseSlug(openSessions), openSessions, cur.activeSessionKey);
      return { openSessions };
    });
  },
  restoreSessions: (courseSlug) => {
    let parsed: { panes: OpenSession[]; activeKey: string | null } | null = null;
    try {
      const raw = window.localStorage.getItem(PANE_KEY(courseSlug));
      if (raw) parsed = JSON.parse(raw);
    } catch {
      parsed = null;
    }
    if (!parsed || !Array.isArray(parsed.panes) || parsed.panes.length === 0) {
      return;
    }
    // Restore every pane in resume mode so nothing auto-runs on launch.
    const panes = parsed.panes
      .filter((p) => p.sessionId && p.courseSlug === courseSlug)
      .map((p) => ({ ...p, resumeSessionId: p.sessionId }));
    if (panes.length === 0) return;
    // Populate the tab bar / rail but DON'T activate a pane — the app should
    // land on Today, not jump into a session on every launch. The restored
    // panes are one click away (rail "Session" or a tab).
    set({
      openSessions: panes,
      activeSessionKey: null,
      activeSession: null,
    });
  },
  closeLessonSessions: (lessonId) => {
    const { openSessions, activeSessionKey } = get();
    const remaining = openSessions.filter((p) => p.lessonId !== lessonId);
    if (remaining.length === openSessions.length) return;
    const stillActive = remaining.some((p) => p.key === activeSessionKey);
    const next = stillActive
      ? activeSessionKey
      : remaining[remaining.length - 1]?.key ?? null;
    persistPanes(activeCourseSlug(openSessions), remaining, next);
    set({
      openSessions: remaining,
      activeSessionKey: next,
      activeSession: next ? { ...remaining.find((p) => p.key === next)! } : null,
    });
  },
  pendingSelectionAction: null,
  setPendingSelectionAction: (p) => set({ pendingSelectionAction: p }),
  reset: () =>
    set({
      outline: [],
      openSessions: [],
      activeSessionKey: null,
      activeSession: null,
      pendingSelectionAction: null,
    }),
}));
