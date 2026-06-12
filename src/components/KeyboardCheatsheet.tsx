import React, { useEffect, useState } from "react";

interface Shortcut {
  keys: string;
  label: string;
}
interface Group {
  title: string;
  items: Shortcut[];
}

const GROUPS: Group[] = [
  {
    title: "Navigation",
    items: [
      { keys: "g h", label: "Go to Today (home)" },
      { keys: "g l", label: "Lessons" },
      { keys: "g c", label: "Curriculum" },
      { keys: "g s", label: "Sources" },
      { keys: "g r", label: "Spaced repetition" },
      { keys: "g p", label: "Progress" },
      { keys: "g m", label: "Mental models" },
      { keys: "g a", label: "Agents" },
      { keys: "g y", label: "History" },
      { keys: "g ,", label: "Course settings" },
      { keys: "Cmd/Ctrl + K", label: "Command palette" },
      { keys: "Cmd/Ctrl + B", label: "Toggle lesson navigator" },
    ],
  },
  {
    title: "Reading & Studio",
    items: [
      { keys: "Cmd/Ctrl + \\", label: "Toggle focus mode" },
      { keys: "Cmd/Ctrl + J", label: "Toggle Studio (AI / notes / highlights)" },
      { keys: "Edit button", label: "Edit lesson markdown inline" },
      { keys: "Drag drawer edge", label: "Resize the Studio" },
      { keys: "TOC button", label: "Show sticky table of contents" },
      { keys: "Reader popover", label: "Width / font / sepia" },
    ],
  },
  {
    title: "Spaced repetition",
    items: [
      { keys: "Space", label: "Flip card" },
      { keys: "1 / 2 / 3 / 4", label: "Grade: Again / Hard / Good / Easy" },
      { keys: "U", label: "Undo last grade" },
      { keys: "Shift + S", label: "Suspend card for 30 days" },
      { keys: "Shift + D", label: "Delete card" },
      { keys: "E", label: "Edit card" },
    ],
  },
  {
    title: "Today",
    items: [
      { keys: "Enter", label: "Run / acknowledge current step" },
      { keys: "S", label: "Skip current step" },
    ],
  },
  {
    title: "General",
    items: [
      { keys: "?", label: "Toggle this cheatsheet" },
      { keys: "Esc", label: "Close popovers / cancel" },
    ],
  },
];

/**
 * Press `?` anywhere (outside inputs) to open a grouped shortcut cheatsheet.
 * Mounted once at the App root so every view inherits it.
 */
export function KeyboardCheatsheet() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (
        t &&
        (t.tagName === "INPUT" ||
          t.tagName === "TEXTAREA" ||
          t.isContentEditable)
      )
        return;
      if (e.key === "?") {
        e.preventDefault();
        setOpen((v) => !v);
      } else if (e.key === "Escape" && open) {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  if (!open) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Keyboard shortcuts"
      onClick={() => setOpen(false)}
      className="fixed inset-0 z-[60] bg-black/60 flex items-center justify-center p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-bg-elevated border border-border rounded-lg p-6 w-[640px] max-w-full max-h-[80vh] overflow-auto shadow-2xl"
      >
        <div className="flex items-center justify-between mb-4">
          <div className="text-[15px] font-semibold">Keyboard shortcuts</div>
          <button
            onClick={() => setOpen(false)}
            className="text-[12px] text-text-muted hover:text-accent"
            aria-label="Close cheatsheet"
          >
            Esc to close
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5">
          {GROUPS.map((g) => (
            <div key={g.title}>
              <div className="text-[10px] uppercase tracking-wider text-text-muted mb-1.5">
                {g.title}
              </div>
              <ul className="space-y-1">
                {g.items.map((s) => (
                  <li
                    key={s.keys}
                    className="flex items-center justify-between gap-3 text-[12.5px]"
                  >
                    <span className="text-text-secondary">{s.label}</span>
                    <Kbd>{s.keys}</Kbd>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="font-mono text-[11px] px-1.5 py-0.5 bg-bg-subtle border border-border-subtle rounded text-text-primary">
      {children}
    </kbd>
  );
}
