import { create } from "zustand";
import type { SessionIndexEntry, SessionRecord } from "../../electron/fs/schemas";

interface SessionsState {
  /** Index loaded for the active course (most-recent first). */
  index: SessionIndexEntry[];
  loading: boolean;
  /** Currently open transcript (read-only). */
  openTranscript: SessionRecord | null;
  /** Filter for History view. */
  query: string;
  setQuery: (q: string) => void;
  refresh: (slug: string) => Promise<void>;
  open: (slug: string, id: string) => Promise<void>;
  close: () => void;
  remove: (slug: string, id: string) => Promise<void>;
}

export const useSessions = create<SessionsState>((set, get) => ({
  index: [],
  loading: false,
  openTranscript: null,
  query: "",
  setQuery: (q) => set({ query: q }),
  async refresh(slug) {
    set({ loading: true });
    try {
      const idx = await window.api.sessions.list(slug);
      set({ index: idx.sessions, loading: false });
    } catch {
      set({ index: [], loading: false });
    }
  },
  async open(slug, id) {
    const rec = await window.api.sessions.read(slug, id);
    if (rec) set({ openTranscript: rec });
  },
  close() {
    set({ openTranscript: null });
  },
  async remove(slug, id) {
    await window.api.sessions.delete(slug, id);
    set({
      index: get().index.filter((s) => s.id !== id),
      openTranscript:
        get().openTranscript?.id === id ? null : get().openTranscript,
    });
  },
}));
