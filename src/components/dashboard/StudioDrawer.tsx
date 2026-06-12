import React, { useCallback, useEffect, useRef, useState } from "react";
import { useCourses } from "@/state/courses";
import { useLessonUI } from "@/state/lessonUI";
import { useSessions } from "@/state/sessions";
import { useWorkspace, type StudioTab } from "@/state/workspace";
import { ActionsPanel } from "./ActionsPanel";
import { Md } from "../ui/Md";
import { Skeleton } from "../ui/Skeleton";
import { skillById } from "@/lib/skills";
import { formatRelative } from "@/lib/time";
import { cn } from "@/lib/cn";
import { X, ArrowUpRight, Check, Wand2, StickyNote, Highlighter, ListTree } from "lucide-react";
import type { Highlight, SessionRecord } from "../../../electron/fs/schemas";

interface TabDef {
  id: StudioTab;
  label: string;
  icon: React.ReactNode;
  needsLesson?: boolean;
}

const TABS: TabDef[] = [
  { id: "assistant", label: "Assistant", icon: <Wand2 size={13} /> },
  { id: "notes", label: "Notes", icon: <StickyNote size={13} />, needsLesson: true },
  { id: "highlights", label: "Highlights", icon: <Highlighter size={13} />, needsLesson: true },
  { id: "outline", label: "Outline", icon: <ListTree size={13} />, needsLesson: true },
];

/**
 * Right-side Studio drawer. Overlays the content canvas (does not steal layout
 * width) and is resizable from its left edge. Unifies the AI assistant
 * (Actions + chat), notes, highlights, and outline into one summonable surface.
 */
export function StudioDrawer() {
  const studioOpen = useWorkspace((s) => s.studioOpen);
  const setStudioOpen = useWorkspace((s) => s.setStudioOpen);
  const studioTab = useWorkspace((s) => s.studioTab);
  const setStudioTab = useWorkspace((s) => s.setStudioTab);
  const studioWidth = useWorkspace((s) => s.studioWidth);
  const setStudioWidth = useWorkspace((s) => s.setStudioWidth);
  const { currentLessonId } = useCourses();
  const hasLesson = !!currentLessonId;

  const visibleTabs = TABS.filter((t) => !t.needsLesson || hasLesson);

  useEffect(() => {
    if (!visibleTabs.find((t) => t.id === studioTab)) setStudioTab("assistant");
  }, [visibleTabs, studioTab, setStudioTab]);

  // Drag-to-resize from the left edge.
  const draggingRef = useRef(false);
  const onResizeStart = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      draggingRef.current = true;
      const startX = e.clientX;
      const startW = studioWidth;
      const onMove = (ev: MouseEvent) => {
        if (!draggingRef.current) return;
        setStudioWidth(startW + (startX - ev.clientX));
      };
      const onUp = () => {
        draggingRef.current = false;
        window.removeEventListener("mousemove", onMove);
        window.removeEventListener("mouseup", onUp);
        document.body.style.cursor = "";
        document.body.style.userSelect = "";
      };
      document.body.style.cursor = "col-resize";
      document.body.style.userSelect = "none";
      window.addEventListener("mousemove", onMove);
      window.addEventListener("mouseup", onUp);
    },
    [studioWidth, setStudioWidth]
  );

  if (!studioOpen) return null;

  return (
    <aside
      className="absolute top-0 right-0 bottom-0 z-20 flex surface-panel border-y-0 border-r-0 shadow-[-16px_0_44px_rgba(0,0,0,0.32)]"
      style={{ width: studioWidth }}
      aria-label="Studio"
    >
      {/* resize handle */}
      <div
        onMouseDown={onResizeStart}
        className="absolute left-0 top-0 bottom-0 w-1 -ml-0.5 cursor-col-resize hover:bg-accent/60 transition-colors z-10"
        title="Drag to resize"
        style={{ minWidth: 4 }}
      />
      <div className="flex flex-col w-full min-w-0">
        <div
          role="tablist"
          aria-label="Studio tabs"
          className="hairline-top h-12 flex items-center border-b border-border-subtle px-2 gap-1 shrink-0"
        >
          {visibleTabs.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={studioTab === t.id}
              onClick={() => setStudioTab(t.id)}
              className={cn(
                "inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2.5 text-[12px] transition-colors",
                studioTab === t.id
                  ? "bg-accent/10 text-accent"
                  : "text-text-muted hover:bg-bg-subtle hover:text-text-primary"
              )}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
          <div className="flex-1" />
          <button
            onClick={() => setStudioOpen(false)}
            className="inline-flex min-h-8 min-w-8 items-center justify-center rounded-lg text-text-muted hover:bg-bg-subtle hover:text-text-primary"
            title="Close Studio (Cmd/Ctrl+J)"
            aria-label="Close Studio"
          >
            <X size={15} />
          </button>
        </div>
        <div className="flex-1 min-h-0" role="tabpanel">
          {studioTab === "assistant" && <AssistantTab />}
          {studioTab === "notes" && <NotesTab />}
          {studioTab === "highlights" && <HighlightsTab />}
          {studioTab === "outline" && <OutlineTab />}
        </div>
      </div>
    </aside>
  );
}

/** Assistant = context actions (ActionsPanel) + most-recent chat preview. */
function AssistantTab() {
  return (
    <div className="h-full overflow-auto">
      <ActionsPanel />
      <div className="border-t border-border-subtle">
        <ChatPreview />
      </div>
    </div>
  );
}

function NotesTab() {
  const { activeSlug, currentLessonId } = useCourses();
  const [text, setText] = useState("");
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const timerRef = useRef<number | null>(null);
  const readyRef = useRef(false);
  const lastSavedTextRef = useRef("");
  const lessonKey = activeSlug && currentLessonId ? `${activeSlug}:${currentLessonId}` : "";

  useEffect(() => {
    if (!activeSlug || !currentLessonId) {
      setText("");
      setSavedAt(null);
      setSaving(false);
      readyRef.current = false;
      lastSavedTextRef.current = "";
      return;
    }
    readyRef.current = false;
    setSaving(false);
    let cancelled = false;
    window.api.courses
      .readFile(activeSlug, `lessons/${currentLessonId}/notes.md`)
      .then((c) => {
        if (!cancelled) {
          const next = c ?? "";
          setText(next);
          setSavedAt(next ? Date.now() : null);
          lastSavedTextRef.current = next;
          readyRef.current = true;
        }
      });
    return () => {
      cancelled = true;
      readyRef.current = false;
    };
  }, [activeSlug, currentLessonId]);

  useEffect(() => {
    if (!activeSlug || !currentLessonId) return;
    if (!readyRef.current) return;
    if (text === lastSavedTextRef.current) return;
    if (timerRef.current) window.clearTimeout(timerRef.current);
    setSaving(true);
    timerRef.current = window.setTimeout(async () => {
      await window.api.courses.writeFile(
        activeSlug,
        `lessons/${currentLessonId}/notes.md`,
        text
      );
      setSaving(false);
      setSavedAt(Date.now());
      lastSavedTextRef.current = text;
    }, 400);
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [text, activeSlug, currentLessonId, lessonKey]);

  if (!currentLessonId) {
    return <div className="p-3 text-[12px] text-text-muted">Open a lesson to take notes.</div>;
  }

  return (
    <div className="h-full flex flex-col">
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="flex-1 w-full bg-transparent p-3 text-[13px] font-mono outline-none resize-none"
        placeholder="Notes…"
      />
      <div className="h-6 px-3 text-[10.5px] text-text-muted flex items-center gap-1 border-t border-border-subtle">
        {saving ? (
          <span>Saving…</span>
        ) : savedAt ? (
          <span className="inline-flex items-center gap-1">
            <Check size={10} className="text-success" /> Saved {formatRelative(savedAt)}
          </span>
        ) : (
          <span>Auto-saves to lesson folder.</span>
        )}
      </div>
    </div>
  );
}

function HighlightsTab() {
  const { activeSlug, currentLessonId } = useCourses();
  const [highlights, setHighlights] = useState<Highlight[]>([]);

  useEffect(() => {
    if (!activeSlug || !currentLessonId) return;
    let cancelled = false;
    const load = () =>
      window.api.lesson.readHighlights(activeSlug, currentLessonId).then((h) => {
        if (!cancelled) setHighlights(h ?? []);
      });
    load();
    const off = window.api.fs.onChange((ev) => {
      if (ev.path.endsWith("highlights.json")) load();
    });
    return () => {
      cancelled = true;
      off();
    };
  }, [activeSlug, currentLessonId]);

  if (!currentLessonId) {
    return <div className="p-3 text-[12px] text-text-muted">Open a lesson to see highlights.</div>;
  }
  if (highlights.length === 0) {
    return (
      <div className="p-3 text-[12px] text-text-muted">
        No highlights yet. Select text in the lesson, then pick a color.
      </div>
    );
  }
  return (
    <div className="overflow-auto h-full">
      {highlights.map((h) => (
        <button
          key={h.id}
          onClick={() => {
            const article = document.querySelector(`[data-hl="${h.id}"]`);
            if (article) {
              (article as HTMLElement).scrollIntoView({ behavior: "smooth", block: "center" });
            }
          }}
          className="w-full text-left border-b border-border-subtle px-3 py-2 hover:bg-bg-subtle transition-colors"
        >
          <span className={`hl-${h.color} text-[13px]`}>{h.selector.exact}</span>
          {h.note && <div className="text-[11px] text-text-muted mt-1 italic">{h.note}</div>}
          <div className="text-[10px] text-text-muted mt-0.5">{formatRelative(h.createdAt)}</div>
        </button>
      ))}
    </div>
  );
}

function OutlineTab() {
  const outline = useLessonUI((s) => s.outline);
  if (outline.length === 0) {
    return <div className="p-3 text-[12px] text-text-muted">No outline available.</div>;
  }
  return (
    <div className="overflow-auto h-full py-2">
      {outline.map((h, i) => (
        <button
          key={`${h.text}-${i}`}
          onClick={() => {
            const found = Array.from(document.querySelectorAll("h1,h2,h3")).find(
              (el) => el.textContent === h.text
            );
            if (found) (found as HTMLElement).scrollIntoView({ behavior: "smooth" });
          }}
          className="w-full text-left px-3 py-1 hover:bg-bg-subtle text-text-secondary hover:text-text-primary transition-colors"
          style={{ paddingLeft: `${12 + (h.level - 1) * 12}px` }}
        >
          <span className="text-[12px]">{h.text}</span>
        </button>
      ))}
    </div>
  );
}

function ChatPreview() {
  const { activeSlug, currentLessonId } = useCourses();
  const [latest, setLatest] = useState<SessionRecord | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!activeSlug || !currentLessonId) {
      setLatest(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    void (async () => {
      try {
        const idx = await window.api.sessions.list(activeSlug);
        const forLesson = idx.sessions
          .filter((s) => s.lessonId === currentLessonId)
          .sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0];
        if (!forLesson) {
          if (!cancelled) {
            setLatest(null);
            setLoading(false);
          }
          return;
        }
        const rec = await window.api.sessions.read(activeSlug, forLesson.id);
        if (!cancelled) {
          setLatest(rec);
          setLoading(false);
        }
      } catch {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeSlug, currentLessonId]);

  if (!currentLessonId) return null;
  if (loading) {
    return (
      <div className="p-3 space-y-2">
        <Skeleton height={10} style={{ width: "70%" }} />
        <Skeleton height={10} style={{ width: "85%" }} />
      </div>
    );
  }
  if (!latest) {
    return (
      <div className="p-3 text-[12px] text-text-muted leading-relaxed">
        No conversations for this lesson yet. Launch Quiz me / Explain it back above to start one.
      </div>
    );
  }
  const skill = skillById(latest.skillId);
  const recent = latest.turns.slice(-3);
  return (
    <div className="p-3">
      <div className="flex items-center justify-between mb-2">
        <div className="text-[10px] uppercase tracking-wider text-text-muted">
          Latest conversation
        </div>
        <button
          onClick={() => {
            window.dispatchEvent(
              new CustomEvent("learner:goto", { detail: { view: "history" } })
            );
            if (activeSlug) void useSessions.getState().open(activeSlug, latest.id);
          }}
          className="text-[11px] text-text-muted hover:text-accent inline-flex items-center gap-1"
          title="Open full transcript in History"
        >
          <ArrowUpRight size={11} /> Open
        </button>
      </div>
      <div className="text-[11px] text-text-muted mb-2">
        {skill?.label ?? latest.skillId} · {formatRelative(latest.startedAt)} ·{" "}
        {latest.turns.length} turn{latest.turns.length === 1 ? "" : "s"}
      </div>
      <div className="space-y-2.5">
        {recent.map((t, i) => (
          <div key={i}>
            <div className="text-[9.5px] uppercase tracking-wider text-text-muted">
              {t.role === "user" ? "You" : skill?.label ?? "Agent"}
            </div>
            {t.role === "user" ? (
              <div className="text-[12.5px] text-text-primary whitespace-pre-wrap">{t.text}</div>
            ) : (
              <Md variant="compact" className="text-text-secondary">
                {t.text || "…"}
              </Md>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
