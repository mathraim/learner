import React, { useEffect, useMemo } from "react";
import { useCourses } from "@/state/courses";
import { useSessions } from "@/state/sessions";
import { useLessonUI } from "@/state/lessonUI";
import { Md } from "../ui/Md";
import { Button } from "../ui/Button";
import { Skeleton, SkeletonLines } from "../ui/Skeleton";
import { skillById } from "@/lib/skills";
import { formatRelative } from "@/lib/time";
import {
  Search,
  History as HistoryIcon,
  Trash2,
  X,
  ArrowUpRight,
  RotateCw,
} from "lucide-react";
import { useUI } from "@/state/ui";
import type { SessionIndexEntry, SessionRecord } from "../../../electron/fs/schemas";

export function HistoryView() {
  const { activeSlug } = useCourses();
  const { index, loading, refresh, open, query, setQuery, openTranscript, close, remove } =
    useSessions();
  const pushToast = useUI((s) => s.pushToast);

  useEffect(() => {
    if (!activeSlug) return;
    void refresh(activeSlug);
    const off = window.api.fs.onChange((ev) => {
      if (ev.path.includes("/sessions/") || ev.path.endsWith("sessions\\index.json")) {
        void refresh(activeSlug);
      }
    });
    return off;
  }, [activeSlug, refresh]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return index;
    return index.filter((s) => {
      const hay = `${s.title ?? ""} ${s.skillLabel ?? ""} ${s.skillId} ${s.lessonId ?? ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [index, query]);

  // Group by day
  const groups = useMemo(() => {
    const out = new Map<string, SessionIndexEntry[]>();
    for (const s of filtered) {
      const day = s.startedAt.slice(0, 10);
      const arr = out.get(day) ?? [];
      arr.push(s);
      out.set(day, arr);
    }
    return out;
  }, [filtered]);

  if (!activeSlug) return null;

  return (
    <div className="h-full flex flex-col">
      <div className="h-12 px-6 border-b border-border bg-bg-surface flex items-center gap-3">
        <HistoryIcon size={14} className="text-text-muted" />
        <div className="text-[14px] font-semibold">History</div>
        <div className="text-[11px] text-text-muted">{index.length} session{index.length === 1 ? "" : "s"}</div>
        <div className="flex-1" />
        <div className="relative w-64">
          <Search
            size={12}
            className="absolute left-2 top-1/2 -translate-y-1/2 text-text-muted"
          />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search transcripts…"
            className="w-full bg-bg-subtle border border-border rounded h-7 pl-7 pr-2 text-[12px] outline-none focus:border-accent"
          />
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => void refresh(activeSlug)}
          title="Refresh"
        >
          <RotateCw size={11} />
        </Button>
      </div>

      <div className="flex flex-1 min-h-0">
        <div className="w-80 border-r border-border overflow-auto">
          {loading && index.length === 0 ? (
            <div className="p-3 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="space-y-2">
                  <Skeleton height={12} style={{ width: "80%" }} />
                  <Skeleton height={10} style={{ width: "55%" }} />
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-6 text-center">
              <div className="text-[12.5px] text-text-secondary">
                {query
                  ? "No sessions match that search."
                  : "No conversations yet."}
              </div>
              {!query && (
                <div className="text-[11px] text-text-muted mt-1">
                  Start a quiz, Feynman or diagnostic session to populate this view.
                </div>
              )}
            </div>
          ) : (
            <ul>
              {Array.from(groups.entries()).map(([day, items]) => (
                <li key={day}>
                  <div className="px-3 py-1.5 text-[10px] uppercase tracking-wider text-text-muted bg-bg-subtle/60 sticky top-0 z-10 border-y border-border-subtle">
                    {day}
                  </div>
                  {items.map((s) => {
                    const skill = skillById(s.skillId);
                    const isOpen = openTranscript?.id === s.id;
                    return (
                      <button
                        key={s.id}
                        onClick={() => void open(activeSlug, s.id)}
                        className={
                          "w-full text-left border-b border-border-subtle px-3 py-2 hover:bg-bg-subtle transition-colors " +
                          (isOpen ? "bg-bg-subtle" : "")
                        }
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-[12.5px] font-medium text-text-primary truncate flex-1">
                            {s.title ?? skill?.label ?? s.skillId}
                          </span>
                          {!s.endedAt && (
                            <span className="text-[9px] uppercase tracking-wider text-warning">
                              live
                            </span>
                          )}
                        </div>
                        <div className="text-[10.5px] text-text-muted mt-0.5 flex items-center gap-2">
                          <span className="truncate">{skill?.label ?? s.skillId}</span>
                          <span>·</span>
                          <span>
                            {s.turnCount} turn{s.turnCount === 1 ? "" : "s"}
                          </span>
                          <span>·</span>
                          <span>{formatRelative(s.startedAt)}</span>
                        </div>
                      </button>
                    );
                  })}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex-1 min-w-0 overflow-auto">
          {!openTranscript ? (
            <div className="h-full flex items-center justify-center text-text-muted text-[13px] italic">
              Select a session to view its transcript.
            </div>
          ) : (
            <TranscriptReader
              rec={openTranscript}
              activeSlug={activeSlug}
              onClose={close}
              onDelete={async () => {
                await remove(activeSlug, openTranscript.id);
                pushToast({ kind: "success", title: "Transcript deleted" });
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Hoisted to module scope so it is NOT redefined on every HistoryView render —
 * otherwise React unmounts/remounts it each render, losing the reader's scroll
 * position mid-read.
 */
function TranscriptReader({
  rec,
  activeSlug,
  onClose,
  onDelete,
}: {
  rec: SessionRecord;
  activeSlug: string;
  onClose: () => void;
  onDelete: () => void | Promise<void>;
}) {
  const skill = skillById(rec.skillId);
  return (
      <div className="max-w-3xl mx-auto p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="min-w-0">
            <div className="text-[10px] uppercase tracking-wider text-text-muted">
              {skill?.label ?? rec.skillId}
            </div>
            <h1 className="text-[18px] font-semibold truncate">
              {rec.title ?? skill?.label ?? "Untitled session"}
            </h1>
            <div className="text-[11px] text-text-muted mt-1">
              {formatRelative(rec.startedAt)}
              {rec.endedAt
                ? ` · ended ${formatRelative(rec.endedAt)}`
                : " · still open"}{" "}
              · {rec.turns.length} turn{rec.turns.length === 1 ? "" : "s"} · model{" "}
              <span className="font-mono">{rec.model.id}</span>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                useLessonUI.getState().startSession({
                  skillId: rec.skillId,
                  courseSlug: rec.courseSlug,
                  lessonId: rec.lessonId,
                  model: rec.model,
                  openingPrompt: rec.title ?? `Continue where we left off.`,
                  resumeSessionId: rec.id,
                });
              }}
              title="Reopen this session and continue it — prior turns load and the course agent keeps full memory. No new run fires until you reply."
            >
              <ArrowUpRight size={12} /> Continue
            </Button>
            <Button
              variant="ghost"
              size="sm"
              aria-label="Delete transcript"
              onClick={() => {
                if (!window.confirm("Delete this transcript?")) return;
                void onDelete();
              }}
            >
              <Trash2 size={12} />
            </Button>
            <Button variant="ghost" size="sm" onClick={onClose} title="Close" aria-label="Close transcript">
              <X size={12} />
            </Button>
          </div>
        </div>

        {rec.turns.length === 0 ? (
          <SkeletonLines count={4} />
        ) : (
          <div className="space-y-5">
            {rec.turns.map((t, i) => {
              if (t.role === "system") {
                return (
                  <div
                    key={i}
                    className={
                      "text-[11.5px] italic px-3 py-1.5 rounded border " +
                      (t.flavor === "error"
                        ? "border-danger/40 text-danger bg-danger/5"
                        : t.flavor === "interrupted"
                          ? "border-warning/40 text-warning bg-warning/5"
                          : "border-border-subtle text-text-muted bg-bg-subtle")
                    }
                  >
                    {t.text}
                  </div>
                );
              }
              return (
                <div key={i}>
                  <div className="text-[10px] uppercase tracking-wider text-text-muted mb-1">
                    {t.role === "user" ? "You" : skill?.label ?? "Agent"}
                  </div>
                  {t.role === "user" ? (
                    <div className="whitespace-pre-wrap text-[14.5px] text-text-primary">
                      {t.text}
                    </div>
                  ) : (
                    <Md variant="compact" className="text-text-secondary">
                      {t.text}
                    </Md>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
}
