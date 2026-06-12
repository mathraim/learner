import { create } from "zustand";
import type { SpacedRepetitionCard } from "../../electron/fs/schemas";

interface UndoFrame {
  before: SpacedRepetitionCard;
  after: SpacedRepetitionCard;
  /** What slug this card belongs to — needed for undo write. */
  slug: string;
  at: number;
}

interface SrsState {
  /** Most recent grade — one-deep history for the U key. */
  lastGrade: UndoFrame | null;
  recordGrade: (frame: UndoFrame) => void;
  consumeUndo: () => UndoFrame | null;
}

export const useSrs = create<SrsState>((set, get) => ({
  lastGrade: null,
  recordGrade(frame) {
    set({ lastGrade: frame });
  },
  consumeUndo() {
    const f = get().lastGrade;
    set({ lastGrade: null });
    return f;
  },
}));
