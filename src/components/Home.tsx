import React, { useEffect, useState } from "react";
import { ArrowRight, BookOpen, Folder, Plus, Search } from "lucide-react";
import { useCourses } from "@/state/courses";
import { useUI } from "@/state/ui";
import { Button } from "./ui/Button";
import { NewCourseModal } from "./NewCourseModal";
import { formatRelative } from "@/lib/time";

interface Props {
  onOpen: (slug: string) => void | Promise<void>;
}

export function Home({ onOpen }: Props) {
  const { courses, refresh } = useCourses();
  const models = useUI((s) => s.models);
  const [showNew, setShowNew] = useState(false);
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<"active" | "archived">("active");

  useEffect(() => {
    refresh();
  }, [refresh]);

  const archivedCount = courses.filter((c) => c.manifest.archived).length;
  const filtered = courses
    .filter((c) =>
      tab === "archived" ? c.manifest.archived === true : !c.manifest.archived
    )
    .filter((c) =>
      (c.manifest.title + " " + c.manifest.topic)
        .toLowerCase()
        .includes(query.toLowerCase())
    );

  return (
    <div className="h-full overflow-auto bg-bg-canvas">
      <div className="mx-auto flex min-h-full max-w-7xl flex-col px-5 py-5 md:px-8">
        <header className="surface-panel rounded-2xl px-5 py-5 md:px-7 md:py-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <div className="text-[10px] uppercase tracking-[0.22em] text-accent">
                Cursor Native Learner
              </div>
              <h1 className="mt-3 text-3xl font-medium tracking-[-0.04em] text-text-primary text-balance md:text-5xl">
                A disciplined cockpit for building rare understanding.
              </h1>
              <p className="mt-3 max-w-[62ch] text-[13px] leading-6 text-text-secondary text-pretty">
                Courses, agents, recall, and notes stay in one precise workspace so the next
                learning action is always visible.
              </p>
            </div>
            <div className="flex w-full flex-col gap-3 sm:flex-row lg:w-auto lg:min-w-[520px]">
              <label className="relative flex-1">
                <span className="sr-only">Search courses</span>
                <Search
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
                />
                <input
                  type="search"
                  name="course-search"
                  autoComplete="off"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search courses…"
                  className="input-chrome h-10 w-full rounded-xl pl-9 pr-3 text-[13px] text-text-primary outline-none placeholder:text-text-muted"
                />
              </label>
              <Button variant="primary" onClick={() => setShowNew(true)} className="shrink-0">
                <Plus size={15} /> New Course
              </Button>
            </div>
          </div>
        </header>

        <main className="flex-1 py-5">
          {courses.length === 0 ? (
            <div className="flex min-h-[420px] items-center justify-center rounded-2xl border border-dashed border-border-subtle bg-bg-surface/35">
              <div className="max-w-md px-6 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-accent/10 text-accent">
                  <BookOpen size={20} />
                </div>
                <h2 className="mt-4 text-xl font-medium tracking-[-0.03em] text-text-primary">
                  Start with one course.
                </h2>
                <p className="mt-2 text-[13px] leading-6 text-text-secondary">
                  The learner becomes useful when it has a topic, level, and skill loop to
                  orchestrate.
                </p>
                <Button className="mt-5" variant="primary" onClick={() => setShowNew(true)}>
                  Start your first course
                </Button>
              </div>
            </div>
          ) : (
            <>
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] uppercase tracking-[0.18em] text-text-muted">
                    Course index
                  </div>
                  <div className="mt-1 text-[13px] text-text-secondary">
                    {filtered.length} shown · {courses.length - archivedCount} active
                  </div>
                </div>
                {archivedCount > 0 && (
                  <div
                    role="tablist"
                    aria-label="Course filter"
                    className="surface-panel-quiet inline-flex overflow-hidden rounded-xl p-1"
                  >
                    <button
                      role="tab"
                      aria-selected={tab === "active"}
                      onClick={() => setTab("active")}
                      className={
                        "h-8 rounded-lg px-3 text-[12px] transition-colors " +
                        (tab === "active"
                          ? "bg-accent text-white"
                          : "text-text-muted hover:bg-bg-subtle hover:text-text-primary")
                      }
                    >
                      Active ({courses.length - archivedCount})
                    </button>
                    <button
                      role="tab"
                      aria-selected={tab === "archived"}
                      onClick={() => setTab("archived")}
                      className={
                        "h-8 rounded-lg px-3 text-[12px] transition-colors " +
                        (tab === "archived"
                          ? "bg-accent text-white"
                          : "text-text-muted hover:bg-bg-subtle hover:text-text-primary")
                      }
                    >
                      Archived ({archivedCount})
                    </button>
                  </div>
                )}
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {filtered.length === 0 && (
                  <div className="surface-card col-span-full rounded-2xl py-12 text-center text-[13px] text-text-muted">
                    {tab === "archived" ? "No archived courses." : "No matching courses."}
                  </div>
                )}
                {filtered.map((c) => {
                  const progress =
                    c.lessonCount > 0 ? Math.round((c.verifiedCount / c.lessonCount) * 100) : 0;
                  const modelLabel =
                    models.find((m) => m.id === c.manifest.defaultModel.id)?.label ??
                    "Default model";
                  return (
                    <button
                      key={c.manifest.slug}
                      onClick={() => onOpen(c.manifest.slug)}
                      className="group surface-card row-hover text-left rounded-2xl p-4 transition-[border-color,background-color,box-shadow,transform] duration-150 hover:-translate-y-0.5 hover:border-accent/60 hover:shadow-lift"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <h2 className="truncate text-[15px] font-medium tracking-[-0.02em] text-text-primary">
                              {c.manifest.title}
                            </h2>
                            {c.manifest.archived && (
                              <span className="rounded-full border border-border-subtle bg-bg-subtle px-2 py-0.5 text-[9.5px] uppercase tracking-wider text-text-muted">
                                Archived
                              </span>
                            )}
                          </div>
                          <p className="mt-1 truncate text-[12.5px] text-text-secondary">
                            {c.manifest.topic}
                          </p>
                        </div>
                        <ArrowRight
                          size={15}
                          className="row-chevron mt-0.5 shrink-0 text-accent"
                        />
                      </div>
                      <div className="mt-5 flex items-center gap-2 text-[11.5px] text-text-muted">
                        <Folder size={12} />
                        <span className="min-w-0 truncate">{c.manifest.currentRung}</span>
                      </div>
                      <div className="mt-3">
                        <div className="mb-1.5 flex items-center justify-between text-[11px] text-text-muted tabular">
                          <span>{progress}% verified</span>
                          <span>
                            {c.verifiedCount}/{c.lessonCount}
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-bg-subtle">
                          <div className="h-full rounded-full bg-success" style={{ width: `${progress}%` }} />
                        </div>
                      </div>
                      <div className="mt-4 flex items-center justify-between gap-3">
                        <span
                          className="text-[11px] text-text-muted"
                          title={new Date(c.lastActivity).toLocaleString()}
                        >
                          {formatRelative(c.lastActivity)}
                        </span>
                        <span className="max-w-[54%] truncate rounded-md border border-border-subtle bg-bg-subtle/70 px-2 py-1 font-mono text-[10.5px] text-text-secondary">
                          {modelLabel}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </main>
      </div>
      <NewCourseModal
        open={showNew}
        onClose={() => setShowNew(false)}
        onCreated={(slug) => onOpen(slug)}
      />
    </div>
  );
}
