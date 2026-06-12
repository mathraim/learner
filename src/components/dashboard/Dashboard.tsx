import React, { useEffect, useState } from "react";
import { ActivityRail } from "./ActivityRail";
import { StudioDrawer } from "./StudioDrawer";
import { LessonNavigator } from "./LessonNavigator";
import { StatusBar } from "./StatusBar";
import { useCourses } from "@/state/courses";
import { useLessonUI } from "@/state/lessonUI";
import { useLearning } from "@/state/learning";
import { useUI } from "@/state/ui";
import { useWorkspace } from "@/state/workspace";
import { cn } from "@/lib/cn";
import { PanelRight, BookOpen } from "lucide-react";
import { SessionView } from "../SessionView";
import { SessionTabs } from "../SessionTabs";
import {
  OverviewView,
  CurriculumView,
  LessonsView,
  ExercisesView,
  ProjectsView,
  DiagnoseView,
  VerifyView,
  MentorView,
  SourcesView,
  FrontierView,
  ModelsView,
  ProgressView,
  ReviewQueueView,
  CourseSettingsView,
} from "./views";
import { AgentsView } from "./AgentsView";
import { HistoryView } from "./HistoryView";
import { ErrorBoundary } from "../ui/ErrorBoundary";

interface Props {
  onBack: () => void;
}

export function Dashboard({ onBack }: Props) {
  const { activeCourse, reloadLessons } = useCourses();
  const recompute = useLearning((s) => s.recompute);
  const lessons = useCourses((s) => s.lessons);
  const [view, setViewLocal] = useState("overview");
  const setActiveView = useUI((s) => s.setActiveView);
  const activeView = useUI((s) => s.activeView);
  const focusMode = useUI((s) => s.focusMode);
  const toggleStudio = useWorkspace((s) => s.toggleStudio);
  const toggleNavigator = useWorkspace((s) => s.toggleNavigator);
  const setView = React.useCallback(
    (v: string) => {
      setViewLocal(v);
      setActiveView(v);
    },
    [setActiveView]
  );
  useEffect(() => {
    setActiveView(view);
  }, [view, setActiveView]);
  useEffect(() => {
    if (activeView !== view) setViewLocal(activeView);
    // view intentionally omitted: this syncs local state to external pushes.
  }, [activeView]);
  const activeSession = useLessonUI((s) => s.activeSession);
  const activeSessionKey = useLessonUI((s) => s.activeSessionKey);
  const openSessionCount = useLessonUI((s) => s.openSessions.length);

  // A live session is its own section. Whenever a session opens (or the active
  // pane changes), jump to the "session" view so the learner always lands in a
  // place that has a home in the rail — not a floating overlay over whatever
  // they happened to be reading.
  useEffect(() => {
    if (activeSessionKey) setView("session");
    // setView is stable (useCallback); only react to the key changing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSessionKey]);

  // If the learner is parked on the Sessions view but every pane has closed,
  // fall back to Today so they never stare at an empty section.
  useEffect(() => {
    if (view === "session" && openSessionCount === 0) setView("overview");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, openSessionCount]);

  // Landing on the Session view with restored-but-inactive panes (after a
  // restart) activates the most recent one so it actually renders.
  useEffect(() => {
    if (view !== "session" || activeSessionKey) return;
    const panes = useLessonUI.getState().openSessions;
    const last = panes[panes.length - 1];
    if (last) useLessonUI.getState().setActiveSessionKey(last.key);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, activeSessionKey]);

  // The Dashboard shell owns orchestrator recompute + the fs watcher
  // subscription so the plan is always current regardless of which view is
  // mounted (previously OverviewView owned this, so leaving Today dropped the
  // plan / duplicated subscriptions).
  useEffect(() => {
    void recompute();
  }, [recompute, activeCourse?.slug]);
  useEffect(() => {
    void recompute();
  }, [lessons, recompute]);
  useEffect(() => {
    const off = window.api.fs.onChange((ev) => {
      if (ev.path.includes("lessons") || ev.path.endsWith("meta.json")) {
        reloadLessons();
      }
      void recompute();
    });
    return off;
  }, [reloadLessons, recompute]);

  useEffect(() => {
    const onGoto = (e: Event) => {
      const detail = (e as CustomEvent<{ view: string }>).detail;
      if (detail?.view) setView(detail.view);
    };
    window.addEventListener("learner:goto", onGoto);
    return () => window.removeEventListener("learner:goto", onGoto);
  }, []);

  // Workspace shortcuts: Cmd/Ctrl+J toggle Studio, Cmd/Ctrl+B toggle the
  // lesson navigator, Cmd/Ctrl+\ toggle focus mode.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const meta = e.metaKey || e.ctrlKey;
      if (!meta) return;
      const k = e.key.toLowerCase();
      if (k === "j") {
        e.preventDefault();
        toggleStudio();
      } else if (k === "b") {
        e.preventDefault();
        toggleNavigator();
      } else if (e.key === "\\") {
        e.preventDefault();
        useUI.getState().setFocusMode(!useUI.getState().focusMode);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggleStudio, toggleNavigator]);

  if (!activeCourse) return null;

  const isLessons = view === "lessons";

  const mainPanel = (
    <div className="h-full bg-bg-canvas relative flex flex-col">
      <TopBar
        courseTitle={activeCourse.title}
        view={view}
        isLessons={isLessons}
        onHome={onBack}
        onGoOverview={() => setView("overview")}
      />
      <div className="flex-1 min-h-0 relative flex flex-col">
        {view === "session" && activeSession && (
          <div className="absolute inset-0 flex flex-col z-10 bg-bg-canvas">
            <SessionTabs />
            <div className="flex-1 min-h-0">
              <SessionView key={activeSessionKey ?? "default"} />
            </div>
          </div>
        )}
        <ErrorBoundary resetKey={view}>
          {view === "overview" && <OverviewView />}
          {view === "curriculum" && <CurriculumView />}
          {view === "lessons" && <LessonsView />}
          {view === "exercises" && <ExercisesView />}
          {view === "projects" && <ProjectsView />}
          {view === "diagnose" && <DiagnoseView />}
          {view === "verify" && <VerifyView />}
          {view === "mentor" && <MentorView />}
          {view === "sources" && <SourcesView />}
          {view === "frontier" && <FrontierView />}
          {view === "models" && <ModelsView />}
          {view === "progress" && <ProgressView />}
          {view === "review" && <ReviewQueueView />}
          {view === "agents" && <AgentsView />}
          {view === "history" && <HistoryView />}
          {view === "settings" && <CourseSettingsView />}
        </ErrorBoundary>
      </div>
    </div>
  );

  return (
    <div className="h-full flex flex-col">
      <div className="flex-1 min-h-0 flex">
        {!focusMode && (
          <ActivityRail
            view={view}
            setView={setView}
            onBack={onBack}
            courseTitle={activeCourse.title}
          />
        )}
        {/* Content canvas — protagonist. Overlays are positioned relative to it. */}
        <div className="flex-1 min-w-0 relative overflow-hidden">
          {mainPanel}
          <LessonNavigator />
          <StudioDrawer />
        </div>
      </div>
      {!focusMode && <StatusBar />}
    </div>
  );
}

const VIEW_LABEL: Record<string, string> = {
  overview: "Today",
  curriculum: "Curriculum",
  lessons: "Lessons",
  exercises: "Exercises",
  projects: "Projects",
  diagnose: "Diagnose",
  verify: "Verify",
  mentor: "Mentor",
  sources: "Sources",
  frontier: "Frontier",
  models: "Mental models",
  progress: "Progress",
  review: "Spaced repetition",
  session: "Session",
  agents: "Agents",
  history: "History",
  settings: "Course settings",
};

function TopBar({
  courseTitle,
  view,
  isLessons,
  onHome,
  onGoOverview,
}: {
  courseTitle: string;
  view: string;
  isLessons: boolean;
  onHome: () => void;
  onGoOverview: () => void;
}) {
  const currentLessonId = useCourses((s) => s.currentLessonId);
  const lessons = useCourses((s) => s.lessons);
  const studioOpen = useWorkspace((s) => s.studioOpen);
  const toggleStudio = useWorkspace((s) => s.toggleStudio);
  const toggleNavigator = useWorkspace((s) => s.toggleNavigator);
  const openLessonTitle =
    isLessons && currentLessonId
      ? lessons.find((l) => l.id === currentLessonId)?.title ?? null
      : null;
  return (
    <nav
      aria-label="Breadcrumb"
      className="hairline-top h-10 px-3.5 flex items-center gap-1.5 text-[11px] text-text-muted bg-bg-surface/70 backdrop-blur border-b border-border-subtle shrink-0"
    >
      {isLessons && (
        <button
          onClick={toggleNavigator}
          className="inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2.5 text-text-muted transition-colors hover:bg-bg-subtle hover:text-text-primary mr-1"
          title="Lessons (Cmd/Ctrl+B)"
          aria-label="Toggle lesson chapters"
        >
          <BookOpen size={12} /> Chapters
        </button>
      )}
      <button onClick={onHome} className="rounded-md px-1.5 py-1 hover:text-text-primary" title="Back to all courses">
        Home
      </button>
      <span className="text-text-muted/50">/</span>
      <button
        onClick={onGoOverview}
        className="truncate rounded-md px-1.5 py-1 max-w-[180px] hover:text-text-primary"
        title={courseTitle}
      >
        {courseTitle}
      </button>
      <span className="text-text-muted/50">/</span>
      <span
        className={
          openLessonTitle
            ? "truncate rounded-md px-1.5 py-1 max-w-[160px] hover:text-text-primary"
            : "text-text-secondary truncate"
        }
      >
        {VIEW_LABEL[view] ?? view}
      </span>
      {openLessonTitle && (
        <>
          <span className="text-text-muted/50">/</span>
          <span className="text-text-secondary truncate max-w-[220px]" title={openLessonTitle}>
            {openLessonTitle}
          </span>
        </>
      )}
      <div className="flex-1" />
      <button
        onClick={toggleStudio}
        className={cn(
          "inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2.5 transition-colors hover:bg-bg-subtle",
          studioOpen ? "text-accent" : "text-text-muted hover:text-text-primary"
        )}
        title="Studio: assistant, notes, highlights, outline (Cmd/Ctrl+J)"
        aria-label="Toggle Studio drawer"
      >
        <PanelRight size={12} /> Studio
      </button>
    </nav>
  );
}
