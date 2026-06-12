import React, { useEffect, useMemo, useState } from "react";
import { useCourses } from "@/state/courses";
import { useWorkspace } from "@/state/workspace";
import { RetentionSparkline, retentionCurve } from "../ui/RetentionSparkline";
import { cn } from "@/lib/cn";
import { Search, X, BookOpen, Trash2 } from "lucide-react";
import { useUI } from "@/state/ui";
import type { Schedule, SpacedRepetitionCard } from "../../../electron/fs/schemas";

type Filter = "all" | "unread" | "taught" | "verified";

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "unread", label: "Unread" },
  { id: "taught", label: "Taught" },
  { id: "verified", label: "Verified" },
];

/**
 * Left slide-over lesson navigator. Replaces the old permanent 288px lesson
 * column so the reader can own the canvas. Summoned from the reader header,
 * the activity rail, or Cmd/Ctrl+P.
 */
export function LessonNavigator() {
  const navigatorOpen = useWorkspace((s) => s.navigatorOpen);
  const setNavigatorOpen = useWorkspace((s) => s.setNavigatorOpen);
  const { lessons, openLesson, currentLessonId, activeSlug, deleteLesson } = useCourses();
  const toast = useUI((s) => s.pushToast);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [cardsByLesson, setCardsByLesson] = useState<Map<string, SpacedRepetitionCard[]>>(
    new Map()
  );

  // Load SR cards for retention sparklines.
  useEffect(() => {
    if (!activeSlug || !navigatorOpen) return;
    let cancelled = false;
    const load = () =>
      window.api.courses.readFile(activeSlug, "schedule.json").then((raw) => {
        if (cancelled) return;
        const m = new Map<string, SpacedRepetitionCard[]>();
        try {
          const s = JSON.parse(raw || '{"cards":[]}') as Schedule;
          for (const c of s.cards ?? []) {
            const id = c.source?.lessonId ?? c.lessonId;
            if (!id) continue;
            const arr = m.get(id) ?? [];
            arr.push(c);
            m.set(id, arr);
          }
        } catch {
          // ignore
        }
        setCardsByLesson(m);
      });
    void load();
  }, [activeSlug, navigatorOpen]);

  // Esc closes.
  useEffect(() => {
    if (!navigatorOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setNavigatorOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [navigatorOpen, setNavigatorOpen]);

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = lessons.filter((l) => {
      if (q && !l.title.toLowerCase().includes(q) && !l.rung.toLowerCase().includes(q))
        return false;
      switch (filter) {
        case "unread":
          return l.hasContent && !l.verifiedAt;
        case "taught":
          return l.hasContent;
        case "verified":
          return !!l.verifiedAt;
        default:
          return true;
      }
    });
    const byRung = new Map<string, typeof filtered>();
    for (const l of filtered) {
      const arr = byRung.get(l.rung) ?? [];
      arr.push(l);
      byRung.set(l.rung, arr);
    }
    return Array.from(byRung.entries());
  }, [lessons, query, filter]);

  if (!navigatorOpen) return null;

  const total = lessons.length;

  return (
    <>
      {/* backdrop */}
      <div
        className="absolute inset-0 z-30 bg-black/30"
        onClick={() => setNavigatorOpen(false)}
        aria-hidden
      />
      <div
        className="absolute top-0 left-0 bottom-0 z-40 w-[320px] max-w-[85%] bg-bg-surface border-r border-border shadow-[8px_0_24px_rgba(0,0,0,0.28)] flex flex-col"
        role="dialog"
        aria-label="Lesson navigator"
      >
        <div className="h-11 flex items-center gap-2 px-3 border-b border-border shrink-0">
          <BookOpen size={15} className="text-text-muted" />
          <span className="text-[13px] font-semibold flex-1">Lessons</span>
          <span className="text-[11px] text-text-muted tabular-nums">{total}</span>
          <button
            onClick={() => setNavigatorOpen(false)}
            className="text-text-muted hover:text-text-primary p-1"
            title="Close (Esc)"
          >
            <X size={15} />
          </button>
        </div>

        <div className="px-3 py-2 border-b border-border-subtle space-y-2 shrink-0">
          <div className="relative">
            <Search
              size={13}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-text-muted"
            />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter lessons…"
              className="w-full bg-bg-subtle border border-border rounded h-8 pl-8 pr-3 text-[12px] outline-none focus:border-accent"
            />
          </div>
          <div className="flex items-center gap-1">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                onClick={() => setFilter(f.id)}
                className={cn(
                  "px-2 h-6 rounded text-[11px] transition-colors",
                  filter === f.id
                    ? "bg-accent text-bg-canvas"
                    : "text-text-muted hover:text-text-primary hover:bg-bg-subtle"
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-auto">
          {groups.length === 0 ? (
            <div className="p-4 text-[12px] text-text-muted text-center">
              No lessons match.
            </div>
          ) : (
            groups.map(([rung, items]) => (
              <div key={rung}>
                <div className="sticky top-0 bg-bg-surface/95 backdrop-blur px-3 py-1.5 text-[9.5px] uppercase tracking-wider text-text-muted border-b border-border-subtle">
                  {rung}
                </div>
                {items.map((l) => (
                  <NavRow
                    key={l.id}
                    slug={activeSlug ?? ""}
                    lesson={l}
                    active={currentLessonId === l.id}
                    cards={cardsByLesson.get(l.id) ?? []}
                    onClick={() => {
                      openLesson(l.id);
                      window.dispatchEvent(
                        new CustomEvent("learner:goto", { detail: { view: "lessons" } })
                      );
                      setNavigatorOpen(false);
                    }}
                    onDelete={async () => {
                      try {
                        await deleteLesson(l.id);
                        toast({
                          kind: "success",
                          title: "Lesson deleted",
                          body: l.title,
                        });
                      } catch (e) {
                        toast({
                          kind: "error",
                          title: "Couldn't delete lesson",
                          body: e instanceof Error ? e.message : String(e),
                        });
                      }
                    }}
                  />
                ))}
              </div>
            ))
          )}
        </div>
      </div>
    </>
  );
}

function NavRow({
  slug,
  lesson,
  active,
  cards,
  onClick,
  onDelete,
}: {
  slug: string;
  lesson: {
    id: string;
    title: string;
    rung: string;
    hasContent: boolean;
    verifiedAt?: string;
    readingRatio?: number;
  };
  active: boolean;
  cards: SpacedRepetitionCard[];
  onClick: () => void;
  onDelete: () => void | Promise<void>;
}) {
  const [confirming, setConfirming] = useState(false);
  const curve = useMemo(() => retentionCurve(cards), [cards]);
  const ratio = useMemo(() => {
    const fromMeta = typeof lesson.readingRatio === "number" ? lesson.readingRatio : 0;
    let fromCache = 0;
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem(`lr:${slug}:${lesson.id}`);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (typeof parsed?.ratio === "number") fromCache = parsed.ratio;
        }
      } catch {
        // ignore
      }
    }
    return Math.max(fromMeta, fromCache);
  }, [slug, lesson.id, lesson.readingRatio]);
  return (
    <div
      className={cn(
        "group/navrow row-hover w-full px-3 py-2 border-b border-border-subtle flex items-start gap-2",
        active ? "bg-bg-subtle" : "hover:bg-bg-subtle"
      )}
    >
      <button onClick={onClick} className="flex items-start gap-2 min-w-0 flex-1 text-left">
        <ProgressRing ratio={ratio} verified={!!lesson.verifiedAt} />
        <div className="min-w-0 flex-1">
          <div className="text-[13px] truncate">{lesson.title}</div>
          <div className="text-[11px] text-text-muted">
            {lesson.verifiedAt
              ? "verified"
              : lesson.hasContent
                ? ratio > 0
                  ? `${Math.round(ratio * 100)}% read`
                  : "taught"
                : "empty"}
          </div>
        </div>
        {curve.length > 0 && (
          <RetentionSparkline points={curve} className="mt-0.5 text-text-muted" />
        )}
      </button>
      {confirming ? (
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => {
              setConfirming(false);
              void onDelete();
            }}
            className="text-[11px] px-1.5 h-6 rounded bg-danger text-white hover:bg-danger/90"
            aria-label={`Confirm delete ${lesson.title}`}
          >
            Delete
          </button>
          <button
            onClick={() => setConfirming(false)}
            className="text-[11px] px-1.5 h-6 rounded text-text-muted hover:text-text-primary"
            aria-label="Cancel delete"
          >
            Cancel
          </button>
        </div>
      ) : (
        <button
          onClick={() => setConfirming(true)}
          className="shrink-0 p-1 rounded text-text-muted opacity-0 group-hover/navrow:opacity-100 hover:text-danger focus:opacity-100 transition-opacity"
          aria-label={`Delete lesson ${lesson.title}`}
          title="Delete lesson"
        >
          <Trash2 size={13} />
        </button>
      )}
    </div>
  );
}

function ProgressRing({ ratio, verified }: { ratio: number; verified: boolean }) {
  const r = 7;
  const c = 2 * Math.PI * r;
  const dash = c * (verified ? 1 : Math.max(0, Math.min(1, ratio)));
  const color = verified ? "text-success" : ratio >= 0.95 ? "text-accent" : "text-text-muted";
  return (
    <svg width={18} height={18} viewBox="0 0 18 18" className={`shrink-0 mt-0.5 ${color}`}>
      <circle cx={9} cy={9} r={r} fill="none" stroke="currentColor" strokeOpacity={0.2} strokeWidth={1.5} />
      <circle
        cx={9}
        cy={9}
        r={r}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeDasharray={`${dash} ${c - dash}`}
        strokeDashoffset={c / 4}
        transform="rotate(-90 9 9)"
        strokeLinecap="round"
      />
      {verified && (
        <path
          d="M5.5 9.5 L8 12 L12.5 6.5"
          stroke="currentColor"
          strokeWidth={1.4}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}
