import { create } from "zustand";
import type { ModelInfo, AppPrefs } from "../../electron/ipc/channels";
import type { ModelSelection } from "../../electron/fs/schemas";

interface ToastItem {
  id: string;
  title: string;
  body?: string;
  kind: "info" | "error" | "warn" | "success";
  debug?: string;
}

interface UIState {
  paletteOpen: boolean;
  setPaletteOpen: (v: boolean) => void;
  rightRailTab: "notes" | "highlights" | "outline" | "actions" | "chat";
  setRightRailTab: (t: UIState["rightRailTab"]) => void;
  rightRailCollapsed: boolean;
  toggleRightRail: () => void;
  /** Active dashboard view id — kept in UI state so panels can adapt. */
  activeView: string;
  setActiveView: (v: string) => void;
  /** Focus mode — hides rails for distraction-free reading. */
  focusMode: boolean;
  setFocusMode: (v: boolean) => void;
  models: ModelInfo[];
  setModels: (m: ModelInfo[]) => void;
  prefs: AppPrefs | null;
  setPrefs: (p: AppPrefs) => void;
  perSkillLastModel: Record<string, ModelSelection>;
  setSkillModel: (skillId: string, model: ModelSelection) => void;
  toasts: ToastItem[];
  pushToast: (t: Omit<ToastItem, "id">) => void;
  dismissToast: (id: string) => void;
  /** Last session init (for "Reopen last session" command). */
  lastSession: {
    skillId: string;
    courseSlug: string;
    lessonId?: string;
    model: ModelSelection;
    openingPrompt: string;
  } | null;
  setLastSession: (s: UIState["lastSession"]) => void;
}

export const useUI = create<UIState>((set, get) => ({
  paletteOpen: false,
  setPaletteOpen: (v) => set({ paletteOpen: v }),
  rightRailTab: "actions",
  setRightRailTab: (t) => set({ rightRailTab: t }),
  rightRailCollapsed: false,
  toggleRightRail: () =>
    set((s) => ({ rightRailCollapsed: !s.rightRailCollapsed })),
  activeView: "overview",
  setActiveView: (v) => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const docAny: any = typeof document !== "undefined" ? document : null;
    if (!reduced && docAny?.startViewTransition) {
      docAny.startViewTransition(() => set({ activeView: v }));
    } else {
      set({ activeView: v });
    }
  },
  focusMode: false,
  setFocusMode: (v) => set({ focusMode: v }),
  lastSession: null,
  setLastSession: (s) => set({ lastSession: s }),
  models: [],
  setModels: (m) => set({ models: m }),
  prefs: null,
  setPrefs: (p) => set({ prefs: p, perSkillLastModel: p.perSkillLastModel ?? {} }),
  perSkillLastModel: {},
  setSkillModel: (skillId, model) => {
    const next = { ...get().perSkillLastModel, [skillId]: model };
    set({ perSkillLastModel: next });
    const prefs = get().prefs;
    if (prefs) {
      const updated = { ...prefs, perSkillLastModel: next };
      set({ prefs: updated });
      window.api.app.setPrefs(updated);
    }
  },
  toasts: [],
  pushToast: (t) =>
    set((s) => ({
      toasts: [...s.toasts, { ...t, id: Math.random().toString(36).slice(2) }],
    })),
  dismissToast: (id) =>
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));
