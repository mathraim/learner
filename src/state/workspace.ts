import { create } from "zustand";

/**
 * Workspace layout state for the Course Studio shell.
 *
 * The shell is reading-first: a slim icon rail is always present, the content
 * canvas fills the rest, and the lesson navigator + studio drawer are
 * overlays that the user summons. Their open/closed state and the studio's
 * width are persisted to localStorage so the layout survives reloads without
 * needing an IPC round-trip.
 */

export type StudioTab = "assistant" | "notes" | "highlights" | "outline";

interface WorkspaceState {
  /** When true the activity rail shows text labels next to icons. */
  navExpanded: boolean;
  toggleNav: () => void;
  setNavExpanded: (v: boolean) => void;

  /** Left lesson-navigator slide-over. */
  navigatorOpen: boolean;
  toggleNavigator: () => void;
  setNavigatorOpen: (v: boolean) => void;

  /** Right studio drawer (Assistant / Notes / Highlights / Outline). */
  studioOpen: boolean;
  toggleStudio: () => void;
  setStudioOpen: (v: boolean) => void;
  studioTab: StudioTab;
  setStudioTab: (t: StudioTab) => void;
  /** Open the studio directly on a given tab. */
  openStudio: (tab?: StudioTab) => void;

  /** Persisted studio width in px. */
  studioWidth: number;
  setStudioWidth: (px: number) => void;
}

const LS_KEY = "workspace-layout-v1";
const STUDIO_MIN = 320;
const STUDIO_MAX = 720;

interface Persisted {
  navExpanded: boolean;
  studioWidth: number;
  studioTab: StudioTab;
}

function load(): Persisted {
  const fallback: Persisted = {
    navExpanded: false,
    studioWidth: 420,
    studioTab: "assistant",
  };
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return {
      navExpanded: !!parsed.navExpanded,
      studioWidth:
        typeof parsed.studioWidth === "number"
          ? clamp(parsed.studioWidth, STUDIO_MIN, STUDIO_MAX)
          : fallback.studioWidth,
      studioTab: isStudioTab(parsed.studioTab) ? parsed.studioTab : "assistant",
    };
  } catch {
    return fallback;
  }
}

function isStudioTab(v: unknown): v is StudioTab {
  return v === "assistant" || v === "notes" || v === "highlights" || v === "outline";
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, n));
}

function persist(s: WorkspaceState) {
  if (typeof window === "undefined") return;
  try {
    const data: Persisted = {
      navExpanded: s.navExpanded,
      studioWidth: s.studioWidth,
      studioTab: s.studioTab,
    };
    localStorage.setItem(LS_KEY, JSON.stringify(data));
  } catch {
    // best-effort
  }
}

const initial = load();

export const useWorkspace = create<WorkspaceState>((set, get) => ({
  navExpanded: initial.navExpanded,
  toggleNav: () => {
    set((s) => ({ navExpanded: !s.navExpanded }));
    persist(get());
  },
  setNavExpanded: (v) => {
    set({ navExpanded: v });
    persist(get());
  },

  navigatorOpen: false,
  toggleNavigator: () => set((s) => ({ navigatorOpen: !s.navigatorOpen })),
  setNavigatorOpen: (v) => set({ navigatorOpen: v }),

  studioOpen: false,
  toggleStudio: () => set((s) => ({ studioOpen: !s.studioOpen })),
  setStudioOpen: (v) => set({ studioOpen: v }),
  studioTab: initial.studioTab,
  setStudioTab: (t) => {
    set({ studioTab: t });
    persist(get());
  },
  openStudio: (tab) => {
    set((s) => ({ studioOpen: true, studioTab: tab ?? s.studioTab }));
    persist(get());
  },

  studioWidth: initial.studioWidth,
  setStudioWidth: (px) => {
    set({ studioWidth: clamp(px, STUDIO_MIN, STUDIO_MAX) });
    persist(get());
  },
}));

export const STUDIO_WIDTH_BOUNDS = { min: STUDIO_MIN, max: STUDIO_MAX };
