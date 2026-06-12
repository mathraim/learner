import React, { useEffect, useState } from "react";
import { Command } from "cmdk";
import { useUI } from "@/state/ui";
import { useCourses } from "@/state/courses";
import { useLessonUI } from "@/state/lessonUI";
import { useWorkspace } from "@/state/workspace";
import { useSessions } from "@/state/sessions";
import { SKILL_LIST, skillById } from "@/lib/skills";
import { formatRelative } from "@/lib/time";

const GOTO_VIEWS: { id: string; label: string }[] = [
  { id: "overview", label: "Today" },
  { id: "curriculum", label: "Curriculum" },
  { id: "lessons", label: "Lessons" },
  { id: "exercises", label: "Exercises" },
  { id: "projects", label: "Projects" },
  { id: "diagnose", label: "Diagnose" },
  { id: "verify", label: "Verify" },
  { id: "mentor", label: "Mentor" },
  { id: "sources", label: "Sources" },
  { id: "frontier", label: "Frontier" },
  { id: "models", label: "Mental models" },
  { id: "progress", label: "Progress" },
  { id: "review", label: "Spaced Repetition" },
  { id: "history", label: "History" },
  { id: "agents", label: "Agents" },
  { id: "settings", label: "Settings" },
];

export function CommandPalette({
  onOpenSettings,
  onOpenAgents,
}: {
  onOpenSettings?: () => void;
  onOpenAgents?: () => void;
}) {
  const { paletteOpen, setPaletteOpen, pushToast, focusMode, setFocusMode, lastSession } =
    useUI();
  const { courses, activeCourse, activeSlug, lessons, openLesson, openCourse } =
    useCourses();
  const { index: sessionsIndex, refresh: refreshSessions } = useSessions();
  const [query, setQuery] = useState("");
  // Lightweight on-demand index of curriculum rungs and source headings
  // for true universal search. Loaded once per palette open.
  const [extras, setExtras] = useState<
    { kind: "rung" | "source"; id: string; label: string; sub?: string }[]
  >([]);

  useEffect(() => {
    if (!paletteOpen) setQuery("");
    if (paletteOpen && activeSlug) {
      void refreshSessions(activeSlug);
      void (async () => {
        const acc: typeof extras = [];
        try {
          const curr = await window.api.courses.readFile(activeSlug, "curriculum.md");
          if (curr) {
            for (const line of curr.split(/\r?\n/)) {
              const m = line.match(/^#{1,6}\s+(Rung\s+\d+\b[^\n]*)$/i);
              if (m) {
                const name = m[1].replace(/\s+/g, " ").trim();
                acc.push({ kind: "rung", id: name, label: name, sub: "Curriculum rung" });
              }
            }
          }
          const srcs = await window.api.courses.readFile(activeSlug, "sources.md");
          if (srcs) {
            for (const line of srcs.split(/\r?\n/)) {
              const m = line.match(/^#{2,4}\s+(.+)$/);
              if (m && acc.filter((x) => x.kind === "source").length < 40) {
                acc.push({
                  kind: "source",
                  id: m[1],
                  label: m[1].trim().slice(0, 80),
                  sub: "Source",
                });
              }
            }
          }
        } catch {
          // ignore
        }
        setExtras(acc);
      })();
    }
  }, [paletteOpen, activeSlug, refreshSessions]);

  const gotoView = (v: string) => {
    window.dispatchEvent(new CustomEvent("learner:goto", { detail: { view: v } }));
  };

  if (!paletteOpen) return null;

  const close = () => setPaletteOpen(false);

  return (
    <div
      className="fixed inset-0 z-[80] bg-black/40 flex items-start justify-center pt-[15vh]"
      onClick={close}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.stopPropagation();
            close();
          }
        }}
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        className="w-[640px] max-w-[calc(100vw-32px)] bg-bg-elevated border border-border rounded-lg shadow-2xl overflow-hidden"
      >
        <Command label="Command palette" className="text-[13px]">
          <Command.Input
            value={query}
            onValueChange={setQuery}
            autoFocus
            placeholder="Type a command…"
            aria-label="Type a command or search"
            className="w-full bg-transparent border-b border-border h-11 px-4 outline-none text-[14px] placeholder:text-text-muted"
          />
          <Command.List
            className="overflow-auto p-1.5 cmdk-list-animated"
            style={{
              maxHeight: 420,
              minHeight: 60,
              // cmdk publishes the measured wrapper height as a CSS var on
              // this element — use it to drive a smooth height transition
              // so the palette doesn't feel like a "tall empty box" when
              // the query narrows results.
              height: "var(--cmdk-list-height)",
              transition: "height 150ms cubic-bezier(0.2, 0.8, 0.2, 1)",
            }}
          >
            <Command.Empty className="px-3 py-6 text-text-muted text-center">
              No results.
            </Command.Empty>

            <Command.Group heading="Jump to course">
              {courses.map((c) => (
                <Command.Item
                  key={c.manifest.slug}
                  value={`course ${c.manifest.title} ${c.manifest.topic}`}
                  onSelect={() => {
                    openCourse(c.manifest.slug);
                    close();
                  }}
                  className="px-3 py-2 rounded data-[selected=true]:bg-bg-subtle data-[selected=true]:text-accent"
                >
                  {c.manifest.title}
                  <span className="text-text-muted ml-2 text-[11px]">
                    {c.manifest.topic}
                  </span>
                </Command.Item>
              ))}
            </Command.Group>

            {activeCourse && extras.length > 0 && (
              <Command.Group heading="Curriculum & sources">
                {extras.map((x, i) => (
                  <Command.Item
                    key={`${x.kind}-${i}`}
                    value={`${x.kind} ${x.label}`}
                    onSelect={() => {
                      gotoView(x.kind === "rung" ? "curriculum" : "sources");
                      close();
                    }}
                    className="px-3 py-2 rounded data-[selected=true]:bg-bg-subtle data-[selected=true]:text-accent flex items-center justify-between"
                  >
                    <span className="truncate">{x.label}</span>
                    <span className="text-text-muted ml-2 text-[11px]">{x.sub}</span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            {activeCourse && (
              <Command.Group heading="Jump to lesson">
                {lessons.map((l) => (
                  <Command.Item
                    key={l.id}
                    value={`lesson ${l.title} ${l.rung}`}
                    onSelect={() => {
                      openLesson(l.id);
                      close();
                    }}
                    className="px-3 py-2 rounded data-[selected=true]:bg-bg-subtle data-[selected=true]:text-accent"
                  >
                    {l.title}
                    <span className="text-text-muted ml-2 text-[11px]">{l.rung}</span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            {activeCourse && activeSlug && (
              <Command.Group heading="Run skill">
                {SKILL_LIST.map((s) => (
                  <Command.Item
                    key={s.id}
                    value={`run ${s.id} ${s.label}`}
                    onSelect={() => {
                      // The palette doesn't build skill context/prompts itself;
                      // it opens the Studio assistant where the run buttons live
                      // (and where the run-confirmation contract is honored).
                      useWorkspace.getState().openStudio("assistant");
                      pushToast({
                        kind: "info",
                        title: "Opened Studio",
                        body: `Click "${s.label}" in the Studio assistant to run it.`,
                      });
                      close();
                    }}
                    className="px-3 py-2 rounded data-[selected=true]:bg-bg-subtle data-[selected=true]:text-accent flex items-center justify-between"
                  >
                    <span>Run skill: {s.label}</span>
                    <span className="text-text-muted text-[11px]">Studio assistant</span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            {activeCourse && (
              <Command.Group heading="Go to view">
                {GOTO_VIEWS.map((v) => (
                  <Command.Item
                    key={v.id}
                    value={`goto ${v.id} ${v.label}`}
                    onSelect={() => {
                      gotoView(v.id);
                      close();
                    }}
                    className="px-3 py-2 rounded data-[selected=true]:bg-bg-subtle data-[selected=true]:text-accent flex items-center justify-between"
                  >
                    <span>{v.label}</span>
                    <span className="text-text-muted text-[11px]">Open view</span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            {activeCourse && lastSession && (
              <Command.Group heading="Recent">
                <Command.Item
                  value="reopen last session"
                  onSelect={() => {
                    useLessonUI.getState().startSession(lastSession);
                    close();
                  }}
                  className="px-3 py-2 rounded data-[selected=true]:bg-bg-subtle data-[selected=true]:text-accent"
                >
                  Reopen last session
                  <span className="text-text-muted ml-2 text-[11px]">
                    {skillById(lastSession.skillId)?.label ?? lastSession.skillId}
                  </span>
                </Command.Item>
              </Command.Group>
            )}

            {activeCourse && activeSlug && sessionsIndex.length > 0 && (
              <Command.Group heading="Recent transcripts">
                {sessionsIndex.slice(0, 8).map((s) => (
                  <Command.Item
                    key={s.id}
                    value={`transcript ${s.title ?? ""} ${s.skillId} ${s.id}`}
                    onSelect={() => {
                      gotoView("history");
                      void useSessions.getState().open(activeSlug, s.id);
                      close();
                    }}
                    className="px-3 py-2 rounded data-[selected=true]:bg-bg-subtle data-[selected=true]:text-accent flex items-center justify-between"
                  >
                    <span className="truncate">
                      {s.title ?? skillById(s.skillId)?.label ?? s.skillId}
                    </span>
                    <span className="text-text-muted text-[11px] ml-2">
                      {formatRelative(s.startedAt)}
                    </span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            <Command.Group heading="View">
              {activeCourse && (
                <>
                  <Command.Item
                    value="studio assistant notes highlights outline toggle"
                    onSelect={() => {
                      useWorkspace.getState().toggleStudio();
                      close();
                    }}
                    className="px-3 py-2 rounded data-[selected=true]:bg-bg-subtle data-[selected=true]:text-accent flex items-center justify-between"
                  >
                    <span>Toggle Studio</span>
                    <kbd className="font-mono text-[11px] text-text-muted">Ctrl/Cmd+J</kbd>
                  </Command.Item>
                  <Command.Item
                    value="lesson navigator chapters browse lessons toggle"
                    onSelect={() => {
                      useWorkspace.getState().toggleNavigator();
                      close();
                    }}
                    className="px-3 py-2 rounded data-[selected=true]:bg-bg-subtle data-[selected=true]:text-accent flex items-center justify-between"
                  >
                    <span>Toggle lesson navigator</span>
                    <kbd className="font-mono text-[11px] text-text-muted">Ctrl/Cmd+B</kbd>
                  </Command.Item>
                </>
              )}
              <Command.Item
                value={`focus mode ${focusMode ? "off" : "on"}`}
                onSelect={() => {
                  setFocusMode(!focusMode);
                  close();
                }}
                className="px-3 py-2 rounded data-[selected=true]:bg-bg-subtle data-[selected=true]:text-accent flex items-center justify-between"
              >
                <span>{focusMode ? "Exit focus mode" : "Enter focus mode"}</span>
                <kbd className="font-mono text-[11px] text-text-muted">Ctrl/Cmd+\\</kbd>
              </Command.Item>
            </Command.Group>

            <Command.Group heading="Settings">
              <Command.Item
                value="settings open"
                onSelect={() => {
                  close();
                  onOpenSettings?.();
                }}
                className="px-3 py-2 rounded data-[selected=true]:bg-bg-subtle data-[selected=true]:text-accent"
              >
                Open global settings
              </Command.Item>
              <Command.Item
                value="agents active runs busy cancel"
                onSelect={() => {
                  close();
                  onOpenAgents?.();
                }}
                className="px-3 py-2 rounded data-[selected=true]:bg-bg-subtle data-[selected=true]:text-accent"
              >
                View active agents & runs
              </Command.Item>
            </Command.Group>

            <Command.Group heading="Keyboard shortcuts">
              <ShortcutItem k="Ctrl/Cmd+K" v="Command palette" />
              <ShortcutItem k="Ctrl/Cmd+P" v="Open lesson by name" />
              <ShortcutItem k="Ctrl/Cmd+J" v="Toggle Studio (assistant/notes/highlights/outline)" />
              <ShortcutItem k="Ctrl/Cmd+B" v="Toggle lesson navigator" />
              <ShortcutItem k="Ctrl/Cmd+\\" v="Toggle focus mode" />
              <ShortcutItem k="Ctrl/Cmd+Enter" v="Re-open last action confirmation" />
              <ShortcutItem k="Ctrl/Cmd+Shift+L" v="Mark current lesson understood" />
              <ShortcutItem k="Ctrl/Cmd+Shift+R" v="Start Socratic exam on current lesson" />
              <ShortcutItem k="Ctrl/Cmd+Shift+F" v="Feynman / global search" />
              <ShortcutItem k="Ctrl/Cmd+Shift+A" v="View active agents & runs" />
              <ShortcutItem k="Esc" v="Dismiss overlays" />
            </Command.Group>
          </Command.List>
        </Command>
      </div>
    </div>
  );
}

function ShortcutItem({ k, v }: { k: string; v: string }) {
  return (
    <Command.Item
      value={`${k} ${v}`}
      className="px-3 py-1.5 rounded data-[selected=true]:bg-bg-subtle flex items-center justify-between text-[12px]"
    >
      <span>{v}</span>
      <kbd className="font-mono text-[11px] text-text-muted">{k}</kbd>
    </Command.Item>
  );
}
