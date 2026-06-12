import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
  useCallback,
  useDeferredValue,
} from "react";
import { useCourses } from "@/state/courses";
import { useUI } from "@/state/ui";
import { useLessonUI } from "@/state/lessonUI";
import { useWorkspace } from "@/state/workspace";
import { SelectionToolbar } from "./SelectionToolbar";
import { RunConfirm } from "./RunConfirm";
import { Md } from "./ui/Md";
import { Skeleton } from "./ui/Skeleton";
import { formatRelative } from "@/lib/time";
import { celebrate } from "@/lib/milestone";
import { Button } from "./ui/Button";
import { SKILLS } from "@/lib/skills";
import { buildPrompt, buildSelectionPrompt, slug as slugify } from "@/lib/prompts";
import { launchSkill } from "@/hooks/useCursorAgent";
import {
  applyHighlights,
  buildSelector,
  newHighlightId,
  reanchor,
  HIGHLIGHT_COLORS,
  type HighlightColor,
} from "@/lib/annotations";
import type { Highlight } from "../../electron/fs/schemas";
import {
  CheckCircle2,
  X,
  ChevronLeft,
  ChevronRight,
  List,
  Pencil,
  Eye,
  PanelRight,
  Check,
  Search,
  Crosshair,
  Trash2,
  MessageSquare,
  ArrowUp,
  ArrowDown,
  Keyboard,
} from "lucide-react";
import { ReaderSettingsPopover } from "./ReaderSettingsPopover";
import { PomodoroPill } from "./PomodoroPill";
import {
  loadProgress,
  saveProgress as saveReadingProgress,
  scrollPercent,
  scrollRatio,
  isNearBottom,
  mergeReadingRatio,
} from "@/lib/readingProgress";
import { cn } from "@/lib/cn";

// ── CSS Custom Highlight API — graceful wrappers ────────────────────────────
function cssHlSet(key: string, ranges: Range[]) {
  if (!ranges.length) return;
  try {
    const HLCtor = (window as any).Highlight;
    if (HLCtor) (CSS as any).highlights?.set(key, new HLCtor(...ranges));
  } catch {}
}
function cssHlDelete(key: string) {
  try { (CSS as any).highlights?.delete(key); } catch {}
}

// ── DOM text helper — use instead of innerText for selector offsets ─────────
// innerText adds \n between block elements; DOM text walkers don't. Using
// innerText for buildSelector gives wrong character offsets for any selection
// that crosses a block boundary.
function getDomText(root: HTMLElement): string {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let text = "";
  let node = walker.nextNode() as Text | null;
  while (node) {
    text += node.nodeValue ?? "";
    node = walker.nextNode() as Text | null;
  }
  return text;
}

// ── Scroll a [data-hl] span to center of the scroll container ───────────────
function scrollToSpan(
  span: Element,
  scroller: HTMLDivElement,
  behavior: ScrollBehavior = "smooth"
) {
  const sr = scroller.getBoundingClientRect();
  const br = span.getBoundingClientRect();
  const relTop = br.top - sr.top + scroller.scrollTop;
  scroller.scrollTo({
    top: relTop - scroller.clientHeight / 2 + br.height / 2,
    behavior,
  });
}

interface Props {
  slug: string;
  lessonId: string;
}

interface OutlineEntry {
  level: number;
  text: string;
  id: string;
  el: HTMLElement;
}

// ── Icon button helper ──────────────────────────────────────────────────────
function HeaderBtn({
  children,
  onClick,
  active,
  title,
  className,
}: {
  children: React.ReactNode;
  onClick: () => void;
  active?: boolean;
  title?: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-label={title}
      aria-pressed={active}
      className={cn(
        "shrink-0 inline-flex items-center justify-center w-8 h-8 rounded-lg",
        "transition-[background-color,color,transform] duration-100 active:scale-[0.96]",
        active
          ? "text-accent bg-accent/10"
          : "text-text-muted hover:text-text-primary hover:bg-bg-subtle",
        className
      )}
    >
      {children}
    </button>
  );
}

// ── Color-swatch button ─────────────────────────────────────────────────────
const COLOR_LABELS: Record<HighlightColor, string> = {
  yellow: "Yellow",
  green: "Green",
  blue: "Blue",
  pink: "Pink",
  purple: "Purple",
};
function ColorSwatch({
  color,
  selected,
  onClick,
}: {
  color: HighlightColor;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={COLOR_LABELS[color]}
      aria-label={`Highlight ${COLOR_LABELS[color].toLowerCase()}`}
      className={cn(
        `w-5 h-5 rounded hl-${color}`,
        "border transition-[transform,box-shadow] duration-100",
        selected
          ? "border-text-primary scale-110"
          : "border-border-subtle hover:scale-110"
      )}
    />
  );
}

// ── Main component ──────────────────────────────────────────────────────────
export function LessonReader({ slug, lessonId }: Props) {
  // ── Existing core state ───────────────────────────────────────────────────
  const [content, setContent] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [followBottom, setFollowBottom] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const prevLenRef = useRef(0);
  const streamIdleTimer = useRef<number | null>(null);
  const progressRafRef = useRef<number | null>(null);
  const pendingRatioRef = useRef(0);
  const metaPersistTimer = useRef<number | null>(null);
  const [highlights, setHighlights] = useState<Highlight[]>([]);
  const [highlightsSavedAt, setHighlightsSavedAt] = useState<number | null>(null);
  const [orphaned, setOrphaned] = useState<string[]>([]);
  const [sel, setSel] = useState<{
    x: number; y: number; start: number; end: number; text: string;
  } | null>(null);
  const [pendingNote, setPendingNote] = useState<{
    sel: { start: number; end: number; text: string };
  } | null>(null);
  const [pendingNoteColor, setPendingNoteColor] = useState<HighlightColor>("yellow");
  const [noteDraft, setNoteDraft] = useState("");
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [editSavedAt, setEditSavedAt] = useState<number | null>(null);
  const [editSaving, setEditSaving] = useState(false);
  const editTimerRef = useRef<number | null>(null);
  const editorRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const articleRef = useRef<HTMLElement>(null);
  const pushToast = useUI((s) => s.pushToast);
  const setOutline = useLessonUI((s) => s.setOutline);
  const [outlineLocal, setOutlineLocal] = useState<OutlineEntry[]>([]);
  const [activeOutlineId, setActiveOutlineId] = useState<string | null>(null);
  const restoredRef = useRef(false);
  const { lessons, openLesson } = useCourses();
  const lessonIdx = lessons.findIndex((l) => l.id === lessonId);
  const prevLesson = lessonIdx > 0 ? lessons[lessonIdx - 1] : undefined;
  const nextLesson =
    lessonIdx >= 0 && lessonIdx < lessons.length - 1
      ? lessons[lessonIdx + 1]
      : undefined;

  // ── UI state ──────────────────────────────────────────────────────────────
  const [showSidebar, setShowSidebar] = useState(false);
  const [sidebarTab, setSidebarTab] = useState<"toc" | "notes">("toc");
  const [showFind, setShowFind] = useState(false);
  const [findQuery, setFindQuery] = useState("");
  const [findCount, setFindCount] = useState(0);
  const [findIdx, setFindIdx] = useState(0);
  const findInputRef = useRef<HTMLInputElement>(null);
  const [focusMode, setFocusMode] = useState(false);
  const [showKeyHelp, setShowKeyHelp] = useState(false);
  // Note editing in sidebar
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingNoteDraft, setEditingNoteDraft] = useState("");
  // Highlight navigation
  const [activeHlIdx, setActiveHlIdx] = useState(-1);
  const [hlNavVisible, setHlNavVisible] = useState(false);
  const hlNavTimerRef = useRef<number | null>(null);

  // ── Guard refs ────────────────────────────────────────────────────────────
  // Prevents infinite reanchor loops: once we attempt a reanchor for a given
  // highlight ID, we don't try again until the lesson changes.
  const reanchoredRef = useRef(new Set<string>());
  // Stable reference to streaming so effects don't re-subscribe to it.
  const streamingRef = useRef(streaming);
  useEffect(() => { streamingRef.current = streaming; }, [streaming]);

  // ── Derived values ────────────────────────────────────────────────────────
  const wordCount = useMemo(
    () => content.split(/\s+/).filter(Boolean).length,
    [content]
  );
  const readTime = useMemo(
    () => Math.max(1, Math.round(wordCount / 220)),
    [wordCount]
  );
  const timeRemaining = useMemo(() => {
    if (progressPct <= 2) return readTime;
    return Math.max(0, Math.round(readTime * (1 - progressPct / 100)));
  }, [progressPct, readTime]);
  const lesson = lessons.find((l) => l.id === lessonId);
  const hasOrphans = orphaned.length > 0;

  // ── Load ──────────────────────────────────────────────────────────────────
  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const c = await window.api.courses.readFile(
        slug,
        `lessons/${lessonId}/lesson.md`
      );
      setContent(c ?? "");
      const h = await window.api.lesson.readHighlights(slug, lessonId);
      setHighlights(h ?? []);
    } catch (e: any) {
      setLoadError(e?.message ?? "Failed to load lesson");
    } finally {
      setLoading(false);
    }
  }, [slug, lessonId]);

  useEffect(() => {
    load();
    const off = window.api.fs.onChange((ev) => {
      if (
        ev.path.includes(`/lessons/${lessonId}/lesson.md`) ||
        ev.path.endsWith(`\\lessons\\${lessonId}\\lesson.md`)
      ) {
        load();
      }
    });
    return off;
  }, [load, lessonId]);

  // ── Streaming follow ──────────────────────────────────────────────────────
  useEffect(() => {
    const prev = prevLenRef.current;
    prevLenRef.current = content.length;
    if (prev === 0) return;
    if (content.length <= prev) return;
    setStreaming(true);
    if (streamIdleTimer.current) window.clearTimeout(streamIdleTimer.current);
    streamIdleTimer.current = window.setTimeout(() => {
      setStreaming(false);
      setFollowBottom(false);
    }, 1500);
    if (followBottom && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [content, followBottom]);

  // ── Reading ratio persistence ─────────────────────────────────────────────
  const flushMetaRatio = useCallback(async () => {
    const ratio = pendingRatioRef.current;
    if (!(ratio > 0)) return;
    const metaPath = `lessons/${lessonId}/meta.json`;
    try {
      const raw = await window.api.courses.readFile(slug, metaPath);
      if (!raw) return;
      const meta = JSON.parse(raw);
      const merged = mergeReadingRatio(meta.readingRatio, ratio);
      if (merged == null) return;
      await window.api.courses.writeFile(
        slug,
        metaPath,
        JSON.stringify(
          { ...meta, readingRatio: merged, readingUpdatedAt: new Date().toISOString() },
          null,
          2
        )
      );
    } catch {}
  }, [slug, lessonId]);

  const scheduleMetaPersist = useCallback(
    (ratio: number) => {
      if (streaming) return;
      pendingRatioRef.current = Math.max(pendingRatioRef.current, ratio);
      if (metaPersistTimer.current != null) return;
      metaPersistTimer.current = window.setTimeout(() => {
        metaPersistTimer.current = null;
        void flushMetaRatio();
      }, 4000);
    },
    [streaming, flushMetaRatio]
  );

  // ── Reset on lesson change ────────────────────────────────────────────────
  useEffect(() => {
    prevLenRef.current = 0;
    setStreaming(false);
    setFollowBottom(false);
    setProgressPct(0);
    pendingRatioRef.current = 0;
    setEditing(false);
    setEditSavedAt(null);
    setEditSaving(false);
    setShowFind(false);
    setFindQuery("");
    setFindCount(0);
    setFindIdx(0);
    setFocusMode(false);
    setActiveHlIdx(-1);
    setHlNavVisible(false);
    reanchoredRef.current.clear();
    cssHlDelete("find-match");
    cssHlDelete("find-match-current");
    return () => {
      if (streamIdleTimer.current) window.clearTimeout(streamIdleTimer.current);
      if (progressRafRef.current) cancelAnimationFrame(progressRafRef.current);
      if (metaPersistTimer.current != null) {
        window.clearTimeout(metaPersistTimer.current);
        metaPersistTimer.current = null;
      }
      if (editTimerRef.current != null) {
        window.clearTimeout(editTimerRef.current);
        editTimerRef.current = null;
      }
      if (hlNavTimerRef.current) window.clearTimeout(hlNavTimerRef.current);
      cssHlDelete("find-match");
      cssHlDelete("find-match-current");
      void flushMetaRatio();
    };
  }, [slug, lessonId, flushMetaRatio]);

  const deferredContent = useDeferredValue(content);

  // ── Apply highlights + outline + orphan auto-repair ───────────────────────
  // AUDIT NOTE: buildSelector must receive getDomText() output, not innerText,
  // because innerText inserts \n between block elements while the DOM text
  // walker used in getSelectionOffsets does not — so the character offsets
  // would be misaligned for any cross-block selection. This effect also
  // uses reanchor() to auto-repair orphaned highlights (once per ID per
  // lesson load), preventing infinite re-anchoring via reanchoredRef.
  useEffect(() => {
    const article = articleRef.current;
    if (!article || !deferredContent) return;

    const result = applyHighlights(article, highlights);

    // Auto-repair orphaned highlights using reanchor (once per orphan ID).
    const stillOrphaned: string[] = [];
    let anyRepaired = false;
    const repairedHighlights = highlights.map((h) => {
      if (!result.orphaned.includes(h.id)) return h;
      // Already attempted? Keep as orphaned.
      if (reanchoredRef.current.has(h.id)) {
        stillOrphaned.push(h.id);
        return h;
      }
      reanchoredRef.current.add(h.id);
      const full = getDomText(article);
      const anchored = reanchor(full, h.selector, 0.5);
      if (anchored && anchored.confidence >= 0.5) {
        anyRepaired = true;
        return { ...h, selector: buildSelector(full, anchored.start, anchored.end) };
      }
      stillOrphaned.push(h.id);
      return h;
    });

    if (anyRepaired) {
      // Update in memory + disk, then the effect re-runs with fixed selectors.
      // reanchoredRef guards against infinite looping.
      setHighlights(repairedHighlights);
      if (!streamingRef.current) {
        void window.api.lesson
          .writeHighlights(slug, lessonId, repairedHighlights)
          .catch(() => {});
      }
      // Orphaned state will be set correctly on the next run.
      return;
    }

    setOrphaned(stillOrphaned);

    // Build/update outline headings with stable IDs.
    const headings = Array.from(
      article.querySelectorAll<HTMLElement>("h1,h2,h3")
    ).map((el, i) => {
      const text = el.textContent ?? "";
      const id =
        el.id ||
        `h-${i}-${text.replace(/\s+/g, "-").toLowerCase().slice(0, 40)}`;
      el.id = id;
      return { level: parseInt(el.tagName.slice(1), 10), text, id, el };
    });
    setOutlineLocal(headings);
    setOutline(headings.map((h) => ({ level: h.level, text: h.text, id: h.id })));
  }, [deferredContent, highlights, setOutline, slug, lessonId]);

  // ── reader-block class (for focus mode) ───────────────────────────────────
  useEffect(() => {
    const article = articleRef.current;
    if (!article || !deferredContent) return;
    article
      .querySelectorAll<HTMLElement>("p, h2, h3, h4, li, blockquote, pre")
      .forEach((el) => el.classList.add("reader-block"));
  }, [deferredContent]);

  // ── Focus mode ────────────────────────────────────────────────────────────
  useEffect(() => {
    const article = articleRef.current;
    const scroller = scrollRef.current;
    if (!article) return;

    if (!focusMode) {
      article.classList.remove("is-focus-mode");
      article
        .querySelectorAll<HTMLElement>(".reader-block")
        .forEach((b) => b.classList.remove("is-active"));
      return;
    }

    article.classList.add("is-focus-mode");

    const updateActive = () => {
      if (!scroller) return;
      const blocks = Array.from(
        article.querySelectorAll<HTMLElement>(".reader-block")
      );
      if (!blocks.length) return;
      const targetY = scroller.scrollTop + scroller.clientHeight * 0.28;
      let closest: HTMLElement | null = null;
      let minDist = Infinity;
      for (const b of blocks) {
        const bMid = b.offsetTop + b.offsetHeight / 2;
        const dist = Math.abs(bMid - targetY);
        if (dist < minDist) { minDist = dist; closest = b; }
      }
      blocks.forEach((b) => b.classList.remove("is-active"));
      closest?.classList.add("is-active");
    };

    updateActive();
    scroller?.addEventListener("scroll", updateActive, { passive: true });
    return () => {
      scroller?.removeEventListener("scroll", updateActive);
      article.classList.remove("is-focus-mode");
      article
        .querySelectorAll<HTMLElement>(".reader-block")
        .forEach((b) => b.classList.remove("is-active"));
    };
  }, [focusMode, deferredContent]);

  // ── Active highlight ring ─────────────────────────────────────────────────
  useEffect(() => {
    if (!articleRef.current) return;
    articleRef.current
      .querySelectorAll<HTMLElement>(".hl-active")
      .forEach((el) => el.classList.remove("hl-active"));
    if (activeHlIdx >= 0 && activeHlIdx < highlights.length) {
      const span = articleRef.current.querySelector<HTMLElement>(
        `[data-hl="${highlights[activeHlIdx].id}"]`
      );
      span?.classList.add("hl-active");
    }
  }, [activeHlIdx, highlights, deferredContent]);

  // ── Heading intersection observer ─────────────────────────────────────────
  useEffect(() => {
    if (!outlineLocal.length || !scrollRef.current) {
      setActiveOutlineId(null);
      return;
    }
    const root = scrollRef.current;
    const visible = new Map<string, number>();
    const obs = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const id = (e.target as HTMLElement).id;
          if (e.isIntersecting) visible.set(id, e.intersectionRatio);
          else visible.delete(id);
        }
        if (!visible.size) return;
        let bestId: string | null = null;
        let bestY = Infinity;
        for (const h of outlineLocal) {
          if (!visible.has(h.id)) continue;
          const y = h.el.getBoundingClientRect().top;
          if (y < bestY && y > -200) { bestY = y; bestId = h.id; }
        }
        if (bestId) setActiveOutlineId(bestId);
      },
      { root, rootMargin: "-10% 0px -70% 0px", threshold: [0, 0.25, 0.5, 0.75, 1] }
    );
    for (const h of outlineLocal) obs.observe(h.el);
    return () => obs.disconnect();
  }, [outlineLocal]);

  // ── Find in page ──────────────────────────────────────────────────────────
  useEffect(() => {
    cssHlDelete("find-match");
    cssHlDelete("find-match-current");
    const article = articleRef.current;
    if (!showFind || !findQuery.trim() || !article || editing) {
      setFindCount(0);
      return;
    }
    const ranges: Range[] = [];
    const walker = document.createTreeWalker(article, NodeFilter.SHOW_TEXT);
    const lq = findQuery.toLowerCase();
    let node = walker.nextNode() as Text | null;
    while (node) {
      const text = node.textContent ?? "";
      const lt = text.toLowerCase();
      let pos = 0;
      while ((pos = lt.indexOf(lq, pos)) !== -1) {
        const r = document.createRange();
        r.setStart(node, pos);
        r.setEnd(node, pos + findQuery.length);
        ranges.push(r);
        pos += findQuery.length;
      }
      node = walker.nextNode() as Text | null;
    }
    setFindCount(ranges.length);
    if (!ranges.length) return;
    const clampedIdx = Math.min(findIdx, ranges.length - 1);
    if (clampedIdx !== findIdx) setFindIdx(clampedIdx);
    const currentRange = ranges[clampedIdx];
    const others = ranges.filter((_, i) => i !== clampedIdx);
    if (others.length) cssHlSet("find-match", others);
    if (currentRange) {
      cssHlSet("find-match-current", [currentRange]);
      const el = currentRange.startContainer.parentElement;
      if (el && scrollRef.current) {
        const sr = scrollRef.current.getBoundingClientRect();
        const er = el.getBoundingClientRect();
        const relTop = er.top - sr.top + scrollRef.current.scrollTop;
        scrollRef.current.scrollTo({
          top: relTop - scrollRef.current.clientHeight / 2 + er.height / 2,
          behavior: "smooth",
        });
      }
    }
    return () => {
      cssHlDelete("find-match");
      cssHlDelete("find-match-current");
    };
  }, [findQuery, findIdx, showFind, deferredContent, editing]);

  // ── Scroll restore ────────────────────────────────────────────────────────
  useEffect(() => { restoredRef.current = false; }, [slug, lessonId]);

  useEffect(() => {
    if (restoredRef.current || !scrollRef.current || !deferredContent) return;
    const saved = loadProgress(slug, lessonId);
    if (saved && saved.scrollTop > 16) {
      requestAnimationFrame(() => {
        const el = scrollRef.current;
        if (el) {
          el.scrollTop = saved.scrollTop;
          setProgressPct(scrollPercent(el.scrollTop, el.scrollHeight, el.clientHeight));
        }
        restoredRef.current = true;
      });
    } else {
      restoredRef.current = true;
    }
  }, [deferredContent, slug, lessonId]);

  // ── Highlight navigation ──────────────────────────────────────────────────
  const navigateHighlight = useCallback(
    (dir: 1 | -1) => {
      if (!highlights.length || !articleRef.current || !scrollRef.current) return;
      // The DOM order of spans may differ from array order if the lesson was
      // partially rewritten.  Walk the DOM to get order-consistent navigation.
      const spans = Array.from(
        articleRef.current.querySelectorAll<HTMLElement>("[data-hl]")
      );
      if (!spans.length) return;
      // Find current position by matching activeHlIdx's span
      const currentSpanId =
        activeHlIdx >= 0 && activeHlIdx < highlights.length
          ? highlights[activeHlIdx].id
          : null;
      const currentDomIdx = currentSpanId
        ? spans.findIndex((s) => s.dataset.hl === currentSpanId)
        : -1;
      const nextDomIdx =
        dir === 1
          ? (currentDomIdx + 1) % spans.length
          : (currentDomIdx - 1 + spans.length) % spans.length;
      const targetSpan = spans[nextDomIdx];
      const targetHlId = targetSpan.dataset.hl;
      const hlIdx = highlights.findIndex((h) => h.id === targetHlId);
      setActiveHlIdx(hlIdx);
      scrollToSpan(targetSpan, scrollRef.current);
      // Show floating indicator with auto-hide
      setHlNavVisible(true);
      if (hlNavTimerRef.current) window.clearTimeout(hlNavTimerRef.current);
      hlNavTimerRef.current = window.setTimeout(() => {
        setHlNavVisible(false);
        hlNavTimerRef.current = null;
      }, 3000);
    },
    [highlights, activeHlIdx]
  );

  // ── Chapter navigation ────────────────────────────────────────────────────
  const navigateChapter = useCallback(
    (dir: 1 | -1) => {
      if (!outlineLocal.length) return;
      const currentIdx = outlineLocal.findIndex((h) => h.id === activeOutlineId);
      // If no current, dir=1 → first heading, dir=-1 → last heading
      const nextIdx =
        currentIdx === -1
          ? dir === 1
            ? 0
            : outlineLocal.length - 1
          : Math.max(0, Math.min(outlineLocal.length - 1, currentIdx + dir));
      if (nextIdx === currentIdx && currentIdx !== -1) return;
      outlineLocal[nextIdx].el.scrollIntoView({ behavior: "smooth", block: "start" });
    },
    [outlineLocal, activeOutlineId]
  );

  // ── Keyboard shortcuts ────────────────────────────────────────────────────
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const inInput =
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable;

      if ((e.metaKey || e.ctrlKey) && e.key === "f") {
        e.preventDefault();
        if (!editing) {
          setShowFind(true);
          setTimeout(() => findInputRef.current?.focus(), 60);
        }
        return;
      }

      if (inInput) {
        if (e.key === "Escape") {
          if (showFind) { setShowFind(false); setFindQuery(""); }
          if (pendingNote) setPendingNote(null);
        }
        return;
      }

      switch (e.key) {
        case "/":
          if (!editing) {
            e.preventDefault();
            setShowFind(true);
            setTimeout(() => findInputRef.current?.focus(), 60);
          }
          break;
        case "Escape":
          if (showFind) { setShowFind(false); setFindQuery(""); }
          if (showKeyHelp) setShowKeyHelp(false);
          if (hlNavVisible) { setHlNavVisible(false); setActiveHlIdx(-1); }
          break;
        case "j":
        case "ArrowDown":
          if (!e.ctrlKey && !e.metaKey) {
            e.preventDefault();
            scrollRef.current?.scrollBy({ top: 100, behavior: "smooth" });
          }
          break;
        case "k":
        case "ArrowUp":
          if (!e.ctrlKey && !e.metaKey) {
            e.preventDefault();
            scrollRef.current?.scrollBy({ top: -100, behavior: "smooth" });
          }
          break;
        case "[":
          if (prevLesson) openLesson(prevLesson.id);
          break;
        case "]":
          if (nextLesson) openLesson(nextLesson.id);
          break;
        case "f":
          setFocusMode((v) => !v);
          break;
        case "t":
          setShowSidebar((v) => !v);
          break;
        case "n":
          if (!editing) { setShowSidebar(true); setSidebarTab("notes"); }
          break;
        case "e":
          if (editing) setEditing(false);
          else enterEdit();
          break;
        case "?":
          setShowKeyHelp((v) => !v);
          break;
        // Highlight navigation
        case "h":
          if (!editing) navigateHighlight(1);
          break;
        case "H": // Shift+H
          if (!editing) navigateHighlight(-1);
          break;
        // Chapter navigation
        case "}":
          if (!editing) navigateChapter(1);
          break;
        case "{":
          if (!editing) navigateChapter(-1);
          break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [
    editing, showFind, showKeyHelp, pendingNote, hlNavVisible,
    prevLesson, nextLesson, openLesson, focusMode,
    navigateHighlight, navigateChapter,
  ]);

  // ── Scroll handler ────────────────────────────────────────────────────────
  const handleScroll = useCallback(
    (e: React.UIEvent<HTMLDivElement>) => {
      const el = e.currentTarget;
      const { scrollTop, scrollHeight, clientHeight } = el;
      if (progressRafRef.current == null) {
        progressRafRef.current = requestAnimationFrame(() => {
          progressRafRef.current = null;
          setProgressPct(scrollPercent(scrollTop, scrollHeight, clientHeight));
        });
      }
      if (streaming) setFollowBottom(isNearBottom(scrollTop, scrollHeight, clientHeight));
      if (restoredRef.current) {
        const ratio = scrollRatio(scrollTop, scrollHeight, clientHeight);
        saveReadingProgress(slug, lessonId, { ratio, scrollTop });
        scheduleMetaPersist(ratio);
      }
    },
    [streaming, slug, lessonId, scheduleMetaPersist]
  );

  // ── Selection ─────────────────────────────────────────────────────────────
  const onMouseUp = () => {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed) { setSel(null); return; }
    const text = selection.toString();
    if (!text.trim()) { setSel(null); return; }
    const range = selection.getRangeAt(0);
    if (!articleRef.current?.contains(range.commonAncestorContainer)) { setSel(null); return; }
    const rect = range.getBoundingClientRect();
    const offsets = getSelectionOffsets(articleRef.current, range);
    if (!offsets) { setSel(null); return; }
    setSel({ x: rect.left + rect.width / 2, y: rect.top - 6, ...offsets, text });
  };

  // ── Click on highlighted span ─────────────────────────────────────────────
  // Navigate to that highlight in the Notes panel with a single click.
  const onArticleClick = (e: React.MouseEvent) => {
    const span = (e.target as HTMLElement).closest<HTMLElement>("[data-hl]");
    if (!span || !span.dataset.hl) return;
    const idx = highlights.findIndex((h) => h.id === span.dataset.hl);
    if (idx === -1) return;
    setActiveHlIdx(idx);
    setShowSidebar(true);
    setSidebarTab("notes");
  };

  // ── Highlight / note persistence ──────────────────────────────────────────
  const writeHighlights = async (next: Highlight[]): Promise<boolean> => {
    const prev = highlights;
    setHighlights(next);
    try {
      await window.api.lesson.writeHighlights(slug, lessonId, next);
      setHighlightsSavedAt(Date.now());
      return true;
    } catch (e: any) {
      setHighlights(prev);
      pushToast({
        kind: "error",
        title: "Could not save annotation",
        body:
          e?.message ??
          "The highlight was not written to disk and has been reverted.",
        debug: typeof e === "object" ? JSON.stringify(e, null, 2) : String(e),
      });
      return false;
    }
  };

  // AUDIT FIX: use getDomText() not innerText — prevents selector offset
  // mismatch for selections that cross block element boundaries.
  const onHighlight = async (color: HighlightColor) => {
    if (!sel || !articleRef.current) return;
    const full = getDomText(articleRef.current);
    const selector = buildSelector(full, sel.start, sel.end);
    const h: Highlight = {
      id: newHighlightId(),
      color,
      selector,
      createdAt: new Date().toISOString(),
    };
    await writeHighlights([...highlights, h]);
    setSel(null);
    window.getSelection()?.removeAllRanges();
  };

  const beginNote = () => {
    if (!sel) return;
    setPendingNote({ sel: { start: sel.start, end: sel.end, text: sel.text } });
    setPendingNoteColor("yellow");
    setNoteDraft("");
    setSel(null);
    window.getSelection()?.removeAllRanges();
  };

  // AUDIT FIX: use getDomText() + pendingNoteColor instead of hardcoded yellow.
  const saveNote = async () => {
    if (!pendingNote || !articleRef.current) return;
    if (!noteDraft.trim()) { setPendingNote(null); return; }
    const full = getDomText(articleRef.current);
    const selector = buildSelector(
      full,
      pendingNote.sel.start,
      pendingNote.sel.end
    );
    const h: Highlight = {
      id: newHighlightId(),
      color: pendingNoteColor,
      selector,
      note: noteDraft.trim(),
      createdAt: new Date().toISOString(),
    };
    const ok = await writeHighlights([...highlights, h]);
    if (!ok) return;
    setPendingNote(null);
    setNoteDraft("");
    pushToast({ kind: "success", title: "Note saved" });
  };

  // Save an edited note on an existing highlight
  const saveEditedNote = async (id: string, note: string) => {
    const next = highlights.map((h) =>
      h.id === id ? { ...h, note: note.trim() || undefined } : h
    );
    const ok = await writeHighlights(next);
    if (ok) {
      setEditingNoteId(null);
      setEditingNoteDraft("");
    }
  };

  const ctx = useCtx(sel?.text);

  // ── Editing ───────────────────────────────────────────────────────────────
  const enterEdit = () => { setDraft(content); setEditing(true); };

  const onDraftChange = (next: string) => {
    setDraft(next);
    setEditSaving(true);
    if (editTimerRef.current) window.clearTimeout(editTimerRef.current);
    editTimerRef.current = window.setTimeout(async () => {
      try {
        await window.api.courses.writeFile(slug, `lessons/${lessonId}/lesson.md`, next);
        setContent(next);
        setEditSavedAt(Date.now());
      } catch (e: any) {
        pushToast({ kind: "error", title: "Could not save lesson", body: e?.message ?? String(e) });
      } finally {
        setEditSaving(false);
      }
    }, 600);
  };

  const insertFormat = (prefix: string, suffix = "", placeholder = "text") => {
    const el = editorRef.current;
    if (!el) return;
    const { selectionStart: ss, selectionEnd: se } = el;
    const selected = draft.slice(ss, se) || placeholder;
    const newDraft = draft.slice(0, ss) + prefix + selected + suffix + draft.slice(se);
    onDraftChange(newDraft);
    requestAnimationFrame(() => {
      el.selectionStart = ss + prefix.length;
      el.selectionEnd = ss + prefix.length + selected.length;
      el.focus();
    });
  };

  const runSelection = (skillId: string, prompt: string) => {
    useLessonUI.getState().setPendingSelectionAction({
      skillId,
      prompt,
      defaultModel: SKILLS[skillId]?.defaultModel ?? { id: "composer-2.5" },
    });
    useWorkspace.getState().openStudio("assistant");
    setSel(null);
    window.getSelection()?.removeAllRanges();
  };

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="relative h-full flex flex-col bg-bg-canvas">
      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <header className="hairline-top shrink-0 h-12 px-2 flex items-center gap-1 border-b border-border-subtle bg-bg-surface/70">
        <button
          onClick={() => prevLesson && openLesson(prevLesson.id)}
          disabled={!prevLesson}
          title={prevLesson ? `← ${prevLesson.title}` : "No previous lesson"}
          className="shrink-0 inline-flex items-center justify-center w-8 h-8 rounded-lg text-text-muted transition-[background-color,color,transform] duration-100 hover:text-text-primary hover:bg-bg-subtle disabled:opacity-25 disabled:hover:bg-transparent active:scale-[0.96]"
          aria-label="Previous lesson"
        >
          <ChevronLeft size={15} />
        </button>

        <div className="min-w-0 flex-1 px-1.5">
          <h1
            className="text-[13.5px] font-medium tracking-[-0.02em] truncate leading-tight text-text-primary"
            style={{ textWrap: "balance" } as React.CSSProperties}
          >
            {lesson?.title ?? "Lesson"}
          </h1>
          <div className="text-[11px] text-text-muted flex items-center gap-1.5 mt-0.5 tabular leading-none">
            {lesson?.rung && (
              <span className="truncate max-w-[120px]">{lesson.rung}</span>
            )}
            {lesson?.rung && <span aria-hidden="true">·</span>}
            <span title={`${wordCount.toLocaleString()} words`}>
              {readTime} min read
            </span>
            {progressPct > 4 && (
              <>
                <span aria-hidden="true">·</span>
                <span>{timeRemaining > 0 ? `~${timeRemaining} min left` : "complete"}</span>
              </>
            )}
            {lesson?.verifiedAt && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-0.5 text-success">
                  <CheckCircle2 size={9} />
                  Verified
                </span>
              </>
            )}
            {streaming && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-accent">
                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
                  Live
                </span>
              </>
            )}
          </div>
        </div>

        <button
          onClick={() => nextLesson && openLesson(nextLesson.id)}
          disabled={!nextLesson}
          title={nextLesson ? `${nextLesson.title} →` : "No next lesson"}
          className="shrink-0 inline-flex items-center justify-center w-8 h-8 rounded-lg text-text-muted transition-[background-color,color,transform] duration-100 hover:text-text-primary hover:bg-bg-subtle disabled:opacity-25 disabled:hover:bg-transparent active:scale-[0.96]"
          aria-label="Next lesson"
        >
          <ChevronRight size={15} />
        </button>

        <div className="w-px h-5 bg-border shrink-0 mx-0.5" aria-hidden="true" />

        <div className="flex min-w-0 items-center gap-0.5 overflow-x-auto pl-1">
          {/* Highlights count — opens notes panel */}
          {!editing && highlights.length > 0 && (
            <button
              onClick={() => { setShowSidebar(true); setSidebarTab("notes"); }}
              className="text-[11.5px] text-text-muted tabular px-1.5 h-8 rounded-lg hover:bg-bg-subtle hover:text-text-primary transition-[background-color,color] duration-100"
              title={`${highlights.length} annotation${highlights.length === 1 ? "" : "s"} — open notes panel (N)`}
              aria-label={`Open ${highlights.length} annotation${highlights.length === 1 ? "" : "s"}`}
            >
              {highlights.length} hl
            </button>
          )}
          {!editing && highlightsSavedAt && <SavedChip at={highlightsSavedAt} compact />}
          {!editing && hasOrphans && (
            <span
              className="text-[11px] text-warning px-1 tabular"
              title={`${orphaned.length} highlight${orphaned.length === 1 ? "" : "s"} couldn't be anchored after content changed`}
            >
              {orphaned.length} orphaned
            </span>
          )}
          {editing && editSaving && (
            <span className="text-[11.5px] text-text-muted px-1.5">Saving…</span>
          )}
          {editing && !editSaving && editSavedAt && <SavedChip at={editSavedAt} compact />}

          {!editing && <PomodoroPill />}

          {!editing && (
            <HeaderBtn
              onClick={() => {
                setShowFind((v) => !v);
                setTimeout(() => findInputRef.current?.focus(), 60);
              }}
              active={showFind}
              title="Find in lesson (/ or Ctrl+F)"
            >
              <Search size={14} />
            </HeaderBtn>
          )}

          {!editing && content.length > 0 && (
            <HeaderBtn
              onClick={() => setFocusMode((v) => !v)}
              active={focusMode}
              title={focusMode ? "Exit focus mode (F)" : "Focus mode (F)"}
            >
              <Crosshair size={14} />
            </HeaderBtn>
          )}

          {!editing && (
            <HeaderBtn
              onClick={() => setShowSidebar((v) => !v)}
              active={showSidebar}
              title="Contents & notes (T)"
            >
              <List size={14} />
            </HeaderBtn>
          )}

          {!editing && (
            <ReaderSettingsPopover
              scrollerRef={scrollRef as unknown as React.RefObject<HTMLElement>}
            />
          )}

          <HeaderBtn
            onClick={() => (editing ? setEditing(false) : enterEdit())}
            active={editing}
            title={editing ? "Back to reading (E)" : "Edit lesson source (E)"}
          >
            {editing ? <Eye size={14} /> : <Pencil size={14} />}
          </HeaderBtn>

          <HeaderBtn
            onClick={() => useWorkspace.getState().openStudio("assistant")}
            title="Open Studio (Cmd/Ctrl+J)"
          >
            <PanelRight size={14} />
          </HeaderBtn>

          <HeaderBtn
            onClick={() => setShowKeyHelp((v) => !v)}
            active={showKeyHelp}
            title="Keyboard shortcuts (?)"
          >
            <Keyboard size={14} />
          </HeaderBtn>
        </div>
      </header>

      {/* ── Progress bar ────────────────────────────────────────────────────── */}
      <div
        className="h-[3px] shrink-0 bg-border-subtle"
        role="progressbar"
        aria-label="Reading progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progressPct)}
      >
        <div
          className="h-full bg-accent transition-[width] duration-200 ease-out"
          style={{ width: `${editing ? 0 : progressPct}%` }}
        />
      </div>

      {/* ── Find bar ─────────────────────────────────────────────────────────── */}
      {!editing && showFind && (
        <FindBar
          ref={findInputRef}
          query={findQuery}
          count={findCount}
          index={findIdx}
          onQuery={(q) => { setFindQuery(q); setFindIdx(0); }}
          onNext={() => setFindIdx((i) => (findCount > 0 ? (i + 1) % findCount : 0))}
          onPrev={() =>
            setFindIdx((i) => (findCount > 0 ? (i - 1 + findCount) % findCount : 0))
          }
          onClose={() => {
            setShowFind(false);
            setFindQuery("");
            cssHlDelete("find-match");
            cssHlDelete("find-match-current");
          }}
        />
      )}

      {/* ── Edit mode ────────────────────────────────────────────────────────── */}
      {editing && (
        <div className="flex-1 min-h-0 flex flex-col">
          <div className="shrink-0 flex items-center gap-0.5 overflow-x-auto px-3 py-1.5 border-b border-border-subtle bg-bg-surface/60">
            <button className="edit-toolbar-btn font-bold" onClick={() => insertFormat("**", "**", "bold text")} title="Bold" aria-label="Bold">B</button>
            <button className="edit-toolbar-btn italic" onClick={() => insertFormat("*", "*", "italic text")} title="Italic" aria-label="Italic">I</button>
            <div className="w-px h-4 bg-border mx-1" />
            <button className="edit-toolbar-btn" onClick={() => insertFormat("## ", "", "Heading")} title="H2" aria-label="Heading 2">H2</button>
            <button className="edit-toolbar-btn" onClick={() => insertFormat("### ", "", "Heading")} title="H3" aria-label="Heading 3">H3</button>
            <div className="w-px h-4 bg-border mx-1" />
            <button className="edit-toolbar-btn font-mono" onClick={() => insertFormat("`", "`", "code")} title="Inline code" aria-label="Inline code">`</button>
            <button className="edit-toolbar-btn font-mono" onClick={() => insertFormat("```\n", "\n```", "code block")} title="Code block" aria-label="Code block">```</button>
            <div className="w-px h-4 bg-border mx-1" />
            <button className="edit-toolbar-btn" onClick={() => insertFormat("> ", "", "quoted text")} title="Blockquote" aria-label="Blockquote">❝</button>
            <button className="edit-toolbar-btn" onClick={() => insertFormat("$", "$", "math")} title="Inline math" aria-label="Inline math">$</button>
            <button className="edit-toolbar-btn" onClick={() => insertFormat("$$\n", "\n$$", "math block")} title="Display math" aria-label="Display math">$$</button>
            <div className="w-px h-4 bg-border mx-1" />
            <button className="edit-toolbar-btn" onClick={() => insertFormat("- ", "", "item")} title="List item" aria-label="List item">–</button>
            <button className="edit-toolbar-btn" onClick={() => insertFormat("[", "](url)", "link text")} title="Link" aria-label="Link">🔗</button>
            <div className="flex-1" />
            <span className="text-[11px] text-text-muted tabular-nums select-none">{wordCount.toLocaleString()} words</span>
          </div>

          <div className="flex-1 min-h-0 flex flex-col md:flex-row">
            <div className="flex min-h-[260px] w-full flex-col border-b border-border-subtle md:w-1/2 md:border-b-0 md:border-r">
              <div className="shrink-0 flex items-center gap-1.5 px-4 py-2 border-b border-border-subtle bg-bg-surface/50">
                <Pencil size={11} className="text-accent" />
                <span className="text-[12px] text-accent font-medium">Markdown source</span>
              </div>
              <textarea
                ref={editorRef}
                autoFocus
                value={draft}
                onChange={(e) => onDraftChange(e.target.value)}
                spellCheck={false}
                className="min-h-[220px] flex-1 bg-bg-canvas p-5 font-mono text-[13px] leading-relaxed text-text-primary outline-none resize-none border-0"
                placeholder={"# Lesson title\n\nWrite in Markdown. Math: $a^2 + b^2 = c^2$. Saves automatically."}
              />
            </div>
            <div className="flex min-h-[260px] w-full flex-col md:w-1/2">
              <div className="shrink-0 flex items-center gap-1.5 px-4 py-2 border-b border-border-subtle bg-bg-surface/50">
                <Eye size={11} className="text-text-muted" />
                <span className="text-[12px] text-text-muted">Preview</span>
              </div>
              <div className="flex-1 overflow-auto py-6 px-8">
                {draft.trim() ? (
                  <article><Md glossary={{ slug, lessonId }}>{draft}</Md></article>
                ) : (
                  <p className="text-text-muted text-[13px] italic">Preview appears here as you type.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Read mode ─────────────────────────────────────────────────────────── */}
      {!editing && (
        <div className="flex-1 min-h-0 flex">
          <div
            ref={scrollRef}
            tabIndex={0}
            role="region"
            aria-label="Lesson content"
            onScroll={handleScroll}
            className="flex-1 overflow-auto py-8 px-4 md:px-8 focus:outline-none focus-visible:ring-1 focus-visible:ring-accent/40 focus-visible:ring-inset"
            onMouseUp={onMouseUp}
            onTouchEnd={onMouseUp}
            onClick={onArticleClick}
          >
            {loading && content.length === 0 ? (
              <LessonSkeleton />
            ) : loadError ? (
              <div className="max-w-[66ch] mx-auto mt-16 rounded-xl border border-danger/40 bg-danger/5 p-5">
                <div className="text-[14px] font-semibold text-text-primary">Could not load lesson</div>
                <div className="mt-1 text-[13px] text-text-secondary">{loadError}</div>
                <Button className="mt-4" size="sm" onClick={() => void load()}>Retry</Button>
              </div>
            ) : content.length === 0 ? (
              <div className="text-text-muted text-[13px] italic mt-16 text-center">
                No content yet. Use the Actions panel to teach this lesson.
              </div>
            ) : (
              <article
                ref={articleRef}
                className="surface-panel mx-auto rounded-2xl px-8 py-10 md:px-12"
                style={{ maxWidth: "var(--reader-width)" }}
              >
                <Md glossary={{ slug, lessonId }}>{content}</Md>
                <EndOfLessonActions slug={slug} lessonId={lessonId} />
                <PrevNextFooter
                  prev={prevLesson}
                  next={nextLesson}
                  onPick={(id) => openLesson(id)}
                />
              </article>
            )}
          </div>

          {showSidebar && (
            <LessonSidebar
              outline={outlineLocal}
              activeId={activeOutlineId}
              highlights={highlights}
              activeHlIdx={activeHlIdx}
              tab={sidebarTab}
              onTabChange={setSidebarTab}
              editingNoteId={editingNoteId}
              editingNoteDraft={editingNoteDraft}
              onStartEditNote={(id, existing) => {
                setEditingNoteId(id);
                setEditingNoteDraft(existing ?? "");
              }}
              onChangeEditDraft={setEditingNoteDraft}
              onSaveEditNote={(id) => void saveEditedNote(id, editingNoteDraft)}
              onCancelEditNote={() => { setEditingNoteId(null); setEditingNoteDraft(""); }}
              onPickHeading={(h) => h.el.scrollIntoView({ behavior: "smooth", block: "start" })}
              onPickHighlight={(h) => {
                const span = articleRef.current?.querySelector(`[data-hl="${h.id}"]`);
                if (span && scrollRef.current) scrollToSpan(span, scrollRef.current);
              }}
              onDeleteHighlight={async (id) => {
                await writeHighlights(highlights.filter((h) => h.id !== id));
                if (editingNoteId === id) setEditingNoteId(null);
              }}
              onClose={() => setShowSidebar(false)}
            />
          )}
        </div>
      )}

      {/* ── Stream resume pill ───────────────────────────────────────────────── */}
      {streaming && !followBottom && (
        <button
          onClick={() => {
            setFollowBottom(true);
            if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
          }}
          className="absolute bottom-5 left-1/2 -translate-x-1/2 bg-bg-elevated border border-border px-4 py-2 rounded-full text-[13px] text-text-secondary hover:text-text-primary transition-[background-color,color,transform] duration-100 active:scale-[0.97] flex items-center gap-2"
        >
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
          Resume following
        </button>
      )}

      {/* ── Highlight navigator pill ─────────────────────────────────────────── */}
      {hlNavVisible && highlights.length > 0 && !streaming && (
        <div className="absolute bottom-5 right-5 z-30 bg-bg-elevated border border-border rounded-full pl-2 pr-2.5 py-1.5 flex items-center gap-1.5 text-[12px]"
          style={{ boxShadow: "0 4px 16px rgb(0 0 0 / 0.22)" }}
        >
          <button
            onClick={() => navigateHighlight(-1)}
            title="Previous highlight (Shift+H)"
            className="inline-flex items-center justify-center w-6 h-6 rounded-full text-text-muted hover:text-text-primary hover:bg-bg-subtle transition-[background-color,color] duration-100"
          >
            <ArrowUp size={11} />
          </button>
          <span className="text-text-muted select-none">
            Highlight{" "}
            <span className="text-text-primary tabular">
              {activeHlIdx >= 0 ? activeHlIdx + 1 : "–"}
            </span>
            {" "}of{" "}
            <span className="text-text-primary tabular">{highlights.length}</span>
          </span>
          <button
            onClick={() => navigateHighlight(1)}
            title="Next highlight (H)"
            className="inline-flex items-center justify-center w-6 h-6 rounded-full text-text-muted hover:text-text-primary hover:bg-bg-subtle transition-[background-color,color] duration-100"
          >
            <ArrowDown size={11} />
          </button>
          <button
            onClick={() => { setHlNavVisible(false); setActiveHlIdx(-1); }}
            className="ml-1 inline-flex items-center justify-center w-5 h-5 rounded-full text-text-muted hover:text-text-primary transition-colors duration-100"
            title="Dismiss"
          >
            <X size={10} />
          </button>
        </div>
      )}

      {/* ── Selection toolbar ───────────────────────────────────────────────── */}
      {sel && ctx && (
        <SelectionToolbar
          x={sel.x}
          y={sel.y}
          onHighlight={onHighlight}
          onAddNote={beginNote}
          onDefine={() => {
            const { skillId, prompt } = buildSelectionPrompt("define", { ...ctx, selection: sel.text });
            runSelection(skillId, prompt);
          }}
          onExplainDeeper={() => {
            const { skillId, prompt } = buildSelectionPrompt("deeper", { ...ctx, selection: sel.text });
            runSelection(skillId, prompt);
          }}
          onAsk={() => {
            const { skillId, prompt } = buildSelectionPrompt("ask", { ...ctx, selection: sel.text });
            runSelection(skillId, prompt);
          }}
          onQuiz={() => {
            const { skillId, prompt } = buildSelectionPrompt("quiz", { ...ctx, selection: sel.text });
            runSelection(skillId, prompt);
          }}
          onAddToModels={() => {
            const prompt = buildPrompt("mental-model-curator", { ...ctx, selection: sel.text });
            runSelection("mental-model-curator", prompt);
          }}
        />
      )}

      {/* ── Note popover ────────────────────────────────────────────────────── */}
      {pendingNote && (
        <div
          className="absolute right-5 top-14 z-30 w-[310px] bg-bg-elevated border border-border-subtle rounded-xl p-4"
          style={{ boxShadow: "0 8px 32px rgb(0 0 0 / 0.28)" }}
        >
          <div className="text-[11px] uppercase tracking-widest text-text-muted mb-2 font-medium">
            Note on selection
          </div>
          <blockquote className="text-[12.5px] text-text-secondary italic mb-3 line-clamp-2 border-l-2 border-accent/50 pl-2.5 leading-snug">
            {pendingNote.sel.text}
          </blockquote>
          <textarea
            autoFocus
            value={noteDraft}
            onChange={(e) => setNoteDraft(e.target.value)}
            rows={3}
            placeholder="Why does this matter?"
            className="w-full input-chrome rounded-lg p-2.5 text-[13px] outline-none resize-none"
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                e.preventDefault();
                void saveNote();
              } else if (e.key === "Escape") {
                setPendingNote(null);
              }
            }}
          />
          {/* Color picker */}
          <div className="flex items-center gap-2 mt-3">
            <span className="text-[11px] text-text-muted">Color</span>
            <div className="flex items-center gap-1.5">
              {HIGHLIGHT_COLORS.map((c) => (
                <ColorSwatch
                  key={c}
                  color={c}
                  selected={pendingNoteColor === c}
                  onClick={() => setPendingNoteColor(c)}
                />
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-1.5 mt-3">
            <Button variant="ghost" size="sm" onClick={() => setPendingNote(null)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={() => void saveNote()}>
              Save note
            </Button>
          </div>
        </div>
      )}

      {/* ── Keyboard shortcuts modal ─────────────────────────────────────────── */}
      {showKeyHelp && <KeyShortcutsModal onClose={() => setShowKeyHelp(false)} />}
    </div>
  );
}

// ── Utilities ──────────────────────────────────────────────────────────────────

function getSelectionOffsets(
  root: HTMLElement,
  range: Range
): { start: number; end: number } | null {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let offset = 0;
  let start: number | null = null;
  let end: number | null = null;
  let node = walker.nextNode() as Text | null;
  while (node) {
    const text = node.nodeValue ?? "";
    if (node === range.startContainer) start = offset + range.startOffset;
    if (node === range.endContainer) end = offset + range.endOffset;
    offset += text.length;
    node = walker.nextNode() as Text | null;
  }
  if (start == null || end == null || end <= start) return null;
  return { start, end };
}

function useCtx(selection?: string) {
  const { activeCourse, activeSlug, lessons, currentLessonId } = useCourses();
  if (!activeCourse || !activeSlug) return null;
  const lesson = lessons.find((l) => l.id === currentLessonId);
  return {
    courseSlug: activeSlug,
    topic: activeCourse.topic,
    title: activeCourse.title,
    additionalContext: activeCourse.additionalContext,
    level: activeCourse.level,
    hoursPerWeek: activeCourse.hoursPerWeek,
    currentRung: activeCourse.currentRung,
    date: new Date().toISOString().slice(0, 10),
    lessonId: lesson?.id,
    lessonTitle: lesson?.title,
    rungSlug: slugify(activeCourse.currentRung),
    lessonSlug: lesson?.title ? slugify(lesson.title) : undefined,
    selection,
  };
}

// ── Sub-components ─────────────────────────────────────────────────────────────

function SavedChip({ at, label, compact }: { at: number; label?: string; compact?: boolean }) {
  const [, tick] = useState(0);
  React.useEffect(() => {
    const t = window.setInterval(() => tick((v) => v + 1), 30_000);
    return () => window.clearInterval(t);
  }, []);
  if (compact) {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] text-success/80 px-1"
        title={`${label ?? "Saved"} at ${new Date(at).toLocaleString()}`}
      >
        <Check size={9} />
        Saved
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-success/80"
      title={`${label ?? "Saved"} at ${new Date(at).toLocaleString()}`}
    >
      <CheckCircle2 size={10} /> Saved {formatRelative(at)}
    </span>
  );
}

function LessonSkeleton() {
  return (
    <div className="max-w-[72ch] mx-auto pt-2 pb-12 space-y-6" aria-busy="true" aria-live="polite">
      <Skeleton height={28} style={{ width: "55%" }} />
      <Skeleton height={14} style={{ width: "30%" }} />
      <div className="space-y-2 pt-4">
        <Skeleton height={12} style={{ width: "92%" }} />
        <Skeleton height={12} style={{ width: "98%" }} />
        <Skeleton height={12} style={{ width: "88%" }} />
        <Skeleton height={12} style={{ width: "94%" }} />
      </div>
      <Skeleton height={20} style={{ width: "40%" }} className="mt-6" />
      <div className="space-y-2">
        <Skeleton height={12} style={{ width: "96%" }} />
        <Skeleton height={12} style={{ width: "90%" }} />
        <Skeleton height={12} style={{ width: "85%" }} />
      </div>
      <Skeleton height={60} className="mt-4" />
      <div className="space-y-2">
        <Skeleton height={12} style={{ width: "93%" }} />
        <Skeleton height={12} style={{ width: "97%" }} />
      </div>
    </div>
  );
}

// ── Find bar ───────────────────────────────────────────────────────────────────
interface FindBarProps {
  query: string;
  count: number;
  index: number;
  onQuery: (q: string) => void;
  onNext: () => void;
  onPrev: () => void;
  onClose: () => void;
}

const FindBar = React.forwardRef<HTMLInputElement, FindBarProps>(
  function FindBar({ query, count, index, onQuery, onNext, onPrev, onClose }, ref) {
    const hasResults = count > 0;
    const noMatch = query.trim().length > 0 && count === 0;
    return (
      <div className="find-bar-enter shrink-0 flex items-center gap-2 px-3 py-2 border-b border-border-subtle bg-bg-surface/80">
        <Search size={13} className="text-text-muted shrink-0" />
        <input
          ref={ref}
          type="text"
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          placeholder="Find in lesson…"
          spellCheck={false}
          className={cn(
            "flex-1 bg-transparent text-[13px] outline-none placeholder:text-text-muted min-w-0",
            noMatch ? "text-danger" : "text-text-primary"
          )}
          onKeyDown={(e) => {
            if (e.key === "Enter") { e.preventDefault(); e.shiftKey ? onPrev() : onNext(); }
            else if (e.key === "Escape") onClose();
          }}
        />
        <span className={cn("text-[11.5px] tabular shrink-0", noMatch ? "text-danger" : "text-text-muted")}>
          {noMatch ? "No matches" : hasResults ? `${index + 1} of ${count}` : ""}
        </span>
        <div className="flex items-center gap-0.5 shrink-0">
          <button onClick={onPrev} disabled={!hasResults} title="Previous (Shift+Enter)" aria-label="Previous match"
            className="inline-flex items-center justify-center w-7 h-7 rounded text-text-muted hover:text-text-primary hover:bg-bg-subtle disabled:opacity-30 transition-[background-color,color] duration-100">
            <ArrowUp size={12} />
          </button>
          <button onClick={onNext} disabled={!hasResults} title="Next (Enter)" aria-label="Next match"
            className="inline-flex items-center justify-center w-7 h-7 rounded text-text-muted hover:text-text-primary hover:bg-bg-subtle disabled:opacity-30 transition-[background-color,color] duration-100">
            <ArrowDown size={12} />
          </button>
        </div>
        <button onClick={onClose} title="Close (Esc)" aria-label="Close find bar"
          className="inline-flex items-center justify-center w-7 h-7 rounded text-text-muted hover:text-text-primary hover:bg-bg-subtle transition-[background-color,color] duration-100">
          <X size={12} />
        </button>
      </div>
    );
  }
);

// ── Sidebar: Contents + Notes ──────────────────────────────────────────────────
interface LessonSidebarProps {
  outline: OutlineEntry[];
  activeId: string | null;
  highlights: Highlight[];
  activeHlIdx: number;
  tab: "toc" | "notes";
  onTabChange: (t: "toc" | "notes") => void;
  editingNoteId: string | null;
  editingNoteDraft: string;
  onStartEditNote: (id: string, existing?: string) => void;
  onChangeEditDraft: (v: string) => void;
  onSaveEditNote: (id: string) => void;
  onCancelEditNote: () => void;
  onPickHeading: (h: OutlineEntry) => void;
  onPickHighlight: (h: Highlight) => void;
  onDeleteHighlight: (id: string) => Promise<void>;
  onClose: () => void;
}

function LessonSidebar({
  outline,
  activeId,
  highlights,
  activeHlIdx,
  tab,
  onTabChange,
  editingNoteId,
  editingNoteDraft,
  onStartEditNote,
  onChangeEditDraft,
  onSaveEditNote,
  onCancelEditNote,
  onPickHeading,
  onPickHighlight,
  onDeleteHighlight,
  onClose,
}: LessonSidebarProps) {
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    await onDeleteHighlight(id);
    setDeletingId(null);
  };

  const colorDot: Record<string, string> = {
    yellow: "bg-[rgb(var(--c-hl-yellow))]",
    green: "bg-[rgb(var(--c-hl-green))]",
    blue: "bg-[rgb(var(--c-hl-blue))]",
    pink: "bg-[rgb(var(--c-hl-pink))]",
    purple: "bg-[rgb(var(--c-hl-purple))]",
  };

  // Auto-scroll active highlight card into view when keyboard-navigating
  const activeCardRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (tab === "notes" && activeHlIdx >= 0 && activeCardRef.current) {
      activeCardRef.current.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [activeHlIdx, tab]);

  return (
    <div className="w-[248px] shrink-0 flex flex-col border-l border-border-subtle bg-bg-surface/60">
      {/* Tabs */}
      <div className="shrink-0 flex items-center justify-between border-b border-border-subtle px-1 pt-1">
        <div className="flex">
          {(["toc", "notes"] as const).map((t) => (
            <button
              key={t}
              onClick={() => onTabChange(t)}
              className={cn(
                "h-8 px-3 text-[12px] rounded-t transition-[background-color,color] duration-100",
                tab === t
                  ? "text-text-primary border-b-2 border-accent"
                  : "text-text-muted hover:text-text-secondary"
              )}
            >
              {t === "toc" ? "Contents" : "Notes"}
              {t === "toc" && outline.length > 0 && (
                <span className="ml-1 text-[10px] text-text-muted tabular">{outline.length}</span>
              )}
              {t === "notes" && highlights.length > 0 && (
                <span className={cn("ml-1 text-[10px] tabular", tab === "notes" ? "text-accent" : "text-text-muted")}>
                  {highlights.length}
                </span>
              )}
            </button>
          ))}
        </div>
        <button
          onClick={onClose}
          className="inline-flex items-center justify-center w-7 h-7 rounded text-text-muted hover:text-text-primary hover:bg-bg-subtle transition-[background-color,color] duration-100 mr-1"
          title="Close sidebar"
          aria-label="Close sidebar"
        >
          <X size={11} />
        </button>
      </div>

      {/* Contents (TOC) */}
      {tab === "toc" && (
        <nav className="flex-1 overflow-auto py-1.5" aria-label="Lesson outline">
          {!outline.length ? (
            <p className="px-4 py-4 text-[12px] text-text-muted italic">No headings found.</p>
          ) : (
            <ul>
              {outline.map((h) => {
                const isActive = h.id === activeId;
                return (
                  <li key={h.id}>
                    <button
                      onClick={() => onPickHeading(h)}
                      style={{ paddingLeft: 12 + (h.level - 1) * 12 }}
                      className={cn(
                        "w-full text-left text-[12px] py-1.5 pr-3 border-l-2",
                        "transition-[background-color,color,border-color] duration-100 leading-snug",
                        isActive
                          ? "border-accent text-text-primary bg-bg-subtle/60"
                          : "border-transparent text-text-muted hover:text-text-secondary hover:bg-bg-subtle/40"
                      )}
                    >
                      {h.text}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </nav>
      )}

      {/* Notes */}
      {tab === "notes" && (
        <div className="flex-1 overflow-auto py-2 px-2 space-y-1.5">
          {!highlights.length ? (
            <div className="px-2 py-5 text-center">
              <MessageSquare size={20} className="text-text-muted/40 mx-auto mb-2" />
              <p className="text-[12px] text-text-muted">No annotations yet.</p>
              <p className="text-[11px] text-text-muted/60 mt-1 leading-snug">
                Select text in the lesson to highlight or add a note.
              </p>
            </div>
          ) : (
            highlights.map((h, i) => {
              const isActive = i === activeHlIdx;
              const isEditing = editingNoteId === h.id;

              return (
                <div
                  key={h.id}
                  ref={isActive ? (activeCardRef as React.RefObject<HTMLDivElement>) : undefined}
                  className={cn(
                    "group rounded-lg border p-2.5 transition-[border-color,background-color] duration-100",
                    isActive
                      ? "border-accent/50 bg-accent/5"
                      : "border-border-subtle bg-bg-subtle/40 hover:border-border"
                  )}
                >
                  <div className="flex items-start gap-2">
                    <span
                      className={cn("mt-0.5 w-2.5 h-2.5 rounded-sm shrink-0 border border-black/10", colorDot[h.color] ?? "bg-text-muted")}
                    />
                    <div className="min-w-0 flex-1">
                      {/* Excerpt — click jumps to highlight */}
                      <button
                        onClick={() => onPickHighlight(h)}
                        className="w-full text-left"
                        title="Jump to highlight in text"
                      >
                        <p className="text-[12px] text-text-secondary leading-snug line-clamp-3 hover:text-text-primary transition-colors duration-100">
                          "{h.selector.exact}"
                        </p>
                      </button>

                      {/* Note display / inline edit */}
                      {isEditing ? (
                        <div className="mt-2">
                          <textarea
                            autoFocus
                            value={editingNoteDraft}
                            onChange={(e) => onChangeEditDraft(e.target.value)}
                            rows={3}
                            placeholder="Add a note…"
                            className="w-full input-chrome rounded-md p-2 text-[12px] outline-none resize-none"
                            onKeyDown={(e) => {
                              if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                                e.preventDefault();
                                onSaveEditNote(h.id);
                              } else if (e.key === "Escape") {
                                onCancelEditNote();
                              }
                            }}
                          />
                          <div className="flex justify-end gap-1 mt-1.5">
                            <button
                              onClick={onCancelEditNote}
                              className="h-6 px-2 text-[11px] text-text-muted hover:text-text-primary rounded transition-colors duration-100"
                            >
                              Cancel
                            </button>
                            <button
                              onClick={() => onSaveEditNote(h.id)}
                              className="h-6 px-2 text-[11px] text-accent hover:text-accent/80 rounded transition-colors duration-100 font-medium"
                            >
                              Save
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          {h.note ? (
                            <p className="mt-1.5 text-[11.5px] text-text-muted leading-snug italic border-l border-accent/40 pl-2">
                              {h.note}
                            </p>
                          ) : (
                            <button
                              onClick={() => onStartEditNote(h.id, undefined)}
                              className="mt-1 text-[11px] text-text-muted/60 hover:text-accent transition-colors duration-100 leading-tight"
                              title="Add a note to this highlight"
                            >
                              + Add note
                            </button>
                          )}
                        </>
                      )}

                      {/* Meta row */}
                      {!isEditing && (
                        <div className="flex items-center justify-between mt-1.5">
                          <span className="text-[10.5px] text-text-muted tabular">
                            {formatRelative(new Date(h.createdAt).getTime())}
                          </span>
                          <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity duration-100">
                            {h.note && (
                              <button
                                onClick={() => onStartEditNote(h.id, h.note)}
                                className="inline-flex items-center justify-center w-6 h-6 rounded text-text-muted hover:text-text-primary hover:bg-bg-subtle transition-[background-color,color] duration-100"
                                title="Edit note"
                              >
                                <Pencil size={10} />
                              </button>
                            )}
                            <button
                              onClick={() => void handleDelete(h.id)}
                              disabled={deletingId === h.id}
                              className="inline-flex items-center justify-center w-6 h-6 rounded text-text-muted hover:text-danger hover:bg-danger/10 transition-[background-color,color] duration-100 disabled:opacity-30"
                              title="Delete annotation"
                            >
                              <Trash2 size={10} />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

// ── Keyboard shortcuts modal ───────────────────────────────────────────────────
function KeyShortcutsModal({ onClose }: { onClose: () => void }) {
  const groups: { label: string; shortcuts: [string, string][] }[] = [
    {
      label: "Scroll / Lessons",
      shortcuts: [
        ["j / ↓", "Scroll down"],
        ["k / ↑", "Scroll up"],
        ["[", "Previous lesson"],
        ["]", "Next lesson"],
      ],
    },
    {
      label: "Chapters",
      shortcuts: [
        ["}", "Next heading"],
        ["{", "Previous heading"],
      ],
    },
    {
      label: "Find",
      shortcuts: [
        ["/ or Ctrl+F", "Open find"],
        ["Enter", "Next match"],
        ["Shift+Enter", "Previous match"],
        ["Esc", "Close find"],
      ],
    },
    {
      label: "Highlights",
      shortcuts: [
        ["h", "Next highlight"],
        ["Shift+H", "Previous highlight"],
        ["Click highlight", "Jump to note in panel"],
      ],
    },
    {
      label: "Reader",
      shortcuts: [
        ["F", "Toggle focus mode"],
        ["T", "Toggle sidebar"],
        ["N", "Open notes tab"],
        ["E", "Toggle edit mode"],
        ["?", "Toggle this help"],
      ],
    },
  ];

  return (
    <>
      <div className="absolute inset-0 z-40 bg-bg-canvas/60" onClick={onClose} aria-hidden="true" />
      <div
        className="key-modal-enter absolute inset-x-4 top-16 z-50 mx-auto max-w-[500px] rounded-xl border border-border bg-bg-elevated p-5"
        style={{ boxShadow: "0 16px 48px rgb(0 0 0 / 0.32)" }}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Keyboard size={14} className="text-text-muted" />
            <span className="text-[13px] font-medium text-text-primary">Keyboard shortcuts</span>
          </div>
          <button
            onClick={onClose}
            className="inline-flex items-center justify-center w-7 h-7 rounded text-text-muted hover:text-text-primary hover:bg-bg-subtle transition-[background-color,color] duration-100"
          >
            <X size={13} />
          </button>
        </div>
        <div className="grid grid-cols-2 gap-x-6 gap-y-4">
          {groups.map((g) => (
            <div key={g.label}>
              <div className="text-[10px] uppercase tracking-widest text-text-muted mb-2 font-medium">
                {g.label}
              </div>
              <ul className="space-y-1">
                {g.shortcuts.map(([key, desc]) => (
                  <li key={key} className="flex items-center justify-between gap-3">
                    <kbd className="text-[11px] font-mono bg-bg-subtle border border-border-subtle rounded px-1.5 py-0.5 text-text-secondary shrink-0">
                      {key}
                    </kbd>
                    <span className="text-[12px] text-text-muted text-right leading-tight">{desc}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="mt-4 pt-3 border-t border-border-subtle text-[11px] text-text-muted">
          Shortcuts are inactive when an input or textarea is focused.
        </p>
      </div>
    </>
  );
}

// ── Prev/Next footer ───────────────────────────────────────────────────────────
function PrevNextFooter({
  prev,
  next,
  onPick,
}: {
  prev?: { id: string; title: string };
  next?: { id: string; title: string };
  onPick: (id: string) => void;
}) {
  if (!prev && !next) return null;
  return (
    <nav
      className="not-prose mt-10 pt-6 border-t border-border-subtle grid grid-cols-2 gap-3"
      aria-label="Lesson navigation"
    >
      {prev ? (
        <button
          onClick={() => onPick(prev.id)}
          className="text-left rounded-xl border border-border-subtle bg-bg-subtle/60 hover:border-accent/50 hover:bg-bg-subtle transition-[background-color,border-color,transform] duration-100 p-4 group active:scale-[0.98]"
        >
          <div className="text-[10px] uppercase tracking-widest text-text-muted flex items-center gap-1 mb-1.5">
            <ChevronLeft size={10} /> Previous
          </div>
          <div className="text-[13px] text-text-secondary group-hover:text-text-primary transition-colors duration-100 line-clamp-2 leading-snug">
            {prev.title}
          </div>
        </button>
      ) : <div />}
      {next ? (
        <button
          onClick={() => onPick(next.id)}
          className="text-right rounded-xl border border-border-subtle bg-bg-subtle/60 hover:border-accent/50 hover:bg-bg-subtle transition-[background-color,border-color,transform] duration-100 p-4 group active:scale-[0.98]"
        >
          <div className="text-[10px] uppercase tracking-widest text-text-muted flex items-center gap-1 justify-end mb-1.5">
            Next <ChevronRight size={10} />
          </div>
          <div className="text-[13px] text-text-secondary group-hover:text-text-primary transition-colors duration-100 line-clamp-2 leading-snug">
            {next.title}
          </div>
        </button>
      ) : <div />}
    </nav>
  );
}

// ── End-of-lesson actions ──────────────────────────────────────────────────────
function EndOfLessonActions({ slug, lessonId }: { slug: string; lessonId: string }) {
  const ctx = useCtx();
  const { activeSlug, reloadLessons } = useCourses();
  const pushToast = useUI((s) => s.pushToast);
  const [confirmingMark, setConfirmingMark] = useState(false);
  if (!ctx || !activeSlug) return null;

  const markVerified = async () => {
    const updated = { verifiedAt: new Date().toISOString(), verifier: "feynman-coach" as const };
    const metaPath = `lessons/${lessonId}/meta.json`;
    const raw = await window.api.courses.readFile(slug, metaPath);
    if (raw) {
      const meta = JSON.parse(raw);
      await window.api.courses.writeFile(slug, metaPath, JSON.stringify({ ...meta, ...updated }, null, 2));
      reloadLessons();
      celebrate({ sound: useUI.getState().prefs?.soundOnMilestone ?? false });
      pushToast({ kind: "success", title: "Lesson marked verified", body: "The orchestrator will advance after the next recompute." });
    }
    setConfirmingMark(false);
  };

  return (
    <div className="not-prose mt-12">
      <div className="flex items-center gap-3 mb-7">
        <div className="flex-1 h-px bg-border-subtle" />
        <span className="text-[11px] uppercase tracking-widest text-text-muted font-medium shrink-0 select-none">
          End of lesson
        </span>
        <div className="flex-1 h-px bg-border-subtle" />
      </div>
      <div className="text-[11px] text-text-muted uppercase tracking-widest mb-3 font-medium">
        Verify your understanding
      </div>
      <div className="flex flex-wrap gap-2">
        <RunConfirm
          skillId="socratic-examiner"
          prompt={buildPrompt("socratic-examiner", ctx)}
          outputTarget={SKILLS["socratic-examiner"].outputHint(ctx)}
          defaultModel={SKILLS["socratic-examiner"].defaultModel}
          label="Quiz me"
          onConfirm={(model, prompt) =>
            useLessonUI.getState().startSession({ skillId: "socratic-examiner", courseSlug: activeSlug, lessonId, model, openingPrompt: prompt })
          }
        />
        <RunConfirm
          skillId="feynman-coach"
          prompt={buildPrompt("feynman-coach", ctx)}
          outputTarget={SKILLS["feynman-coach"].outputHint(ctx)}
          defaultModel={SKILLS["feynman-coach"].defaultModel}
          label="Explain it back"
          onConfirm={(model, prompt) =>
            useLessonUI.getState().startSession({ skillId: "feynman-coach", courseSlug: activeSlug, lessonId, model, openingPrompt: prompt })
          }
        />
        <RunConfirm
          skillId="drill-master"
          prompt={buildPrompt("drill-master", ctx)}
          outputTarget={SKILLS["drill-master"].outputHint(ctx)}
          defaultModel={SKILLS["drill-master"].defaultModel}
          label="Drill on this"
          onConfirm={(model, prompt) =>
            launchSkill({ courseSlug: activeSlug, skillId: "drill-master", prompt, model })
          }
        />
        {confirmingMark ? (
          <div className="inline-flex items-center gap-2 h-8 px-3 rounded-lg border border-warning/50 bg-warning/5 text-[12px]">
            <span className="text-text-secondary">Mark verified without a quiz?</span>
            <button
              onClick={() => void markVerified()}
              className="text-success hover:underline inline-flex items-center gap-1 font-medium"
            >
              <CheckCircle2 size={12} /> Confirm
            </button>
            <button onClick={() => setConfirmingMark(false)} className="text-text-muted hover:text-text-primary">
              Cancel
            </button>
          </div>
        ) : (
          <button
            onClick={() => setConfirmingMark(true)}
            className="h-8 px-3 text-[12px] text-text-muted hover:text-success border border-transparent hover:border-success/40 hover:bg-success/5 rounded-lg transition-[background-color,color,border-color] duration-100"
            title="Skip the quiz and mark verified manually."
          >
            Mark verified manually
          </button>
        )}
      </div>
    </div>
  );
}
