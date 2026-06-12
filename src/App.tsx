import React, { useEffect, useState } from "react";
import { Home } from "./components/Home";
import { Dashboard } from "./components/dashboard/Dashboard";
import { Onboarding } from "./components/Onboarding";
import { Toasts } from "./components/ui/Toasts";
import { CommandPalette } from "./components/CommandPalette";
import { GlobalSettings } from "./components/GlobalSettings";
import { AgentsPanel } from "./components/AgentsPanel";
import { useUI } from "./state/ui";
import { useCourses } from "./state/courses";
import { useLessonUI } from "./state/lessonUI";
import { useCursorAgentBridge } from "./hooks/useCursorAgent";
import { useReaderPrefsCssVars } from "./components/ReaderSettingsPopover";
import { useGKeyNav } from "./hooks/useGKeyNav";
import { KeyboardCheatsheet } from "./components/KeyboardCheatsheet";

export default function App() {
  const [hasKey, setHasKey] = useState<boolean | null>(null);
  const { courses, activeSlug, activeCourse, openingCourseSlug, openCourse, closeCourse, refresh } =
    useCourses();
  const { setModels, setPrefs, paletteOpen, setPaletteOpen, setLastSession } = useUI();
  const prefs = useUI((s) => s.prefs);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [agentsOpen, setAgentsOpen] = useState(false);
  const hasApiBridge = typeof window !== "undefined" && "api" in window;

  useCursorAgentBridge();
  useReaderPrefsCssVars();
  useGKeyNav();

  const openingCourseTitle =
    courses.find((course) => course.manifest.slug === openingCourseSlug)?.manifest.title ??
    "the selected course";

  // Track the most-recent session init so the palette can offer "Reopen last session".
  useEffect(() => {
    const unsub = useLessonUI.subscribe((s) => {
      if (s.activeSession) {
        setLastSession({
          skillId: s.activeSession.skillId,
          courseSlug: s.activeSession.courseSlug,
          lessonId: s.activeSession.lessonId,
          model: s.activeSession.model,
          openingPrompt: s.activeSession.openingPrompt,
        });
      }
    });
    return unsub;
  }, [setLastSession]);

  useEffect(() => {
    if (!hasApiBridge) return;
    window.api.apiKey.has().then(setHasKey);
    window.api.app.getPrefs().then(setPrefs);
    window.api.models.list().then(setModels);
    refresh();
  }, [hasApiBridge, refresh, setModels, setPrefs]);

  // Apply the global theme + base font size to <html> whenever prefs change.
  // Previously these settings were stored but never reflected in the UI.
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = prefs?.theme ?? "dark";
    const px = prefs?.fontSizePx;
    if (typeof px === "number" && px >= 14 && px <= 22) {
      root.style.fontSize = `${px}px`;
    } else {
      root.style.removeProperty("font-size");
    }
  }, [prefs?.theme, prefs?.fontSizePx]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const meta = e.metaKey || e.ctrlKey;
      if (meta && (e.key.toLowerCase() === "k" || e.key.toLowerCase() === "p")) {
        e.preventDefault();
        setPaletteOpen(!paletteOpen);
      } else if (meta && e.key === ",") {
        e.preventDefault();
        setSettingsOpen(true);
      } else if (meta && e.shiftKey && e.key.toLowerCase() === "a") {
        e.preventDefault();
        if (activeSlug) {
          window.dispatchEvent(
            new CustomEvent("learner:goto", { detail: { view: "agents" } })
          );
        } else {
          setAgentsOpen(true);
        }
      } else if (e.key === "Escape" && paletteOpen) {
        setPaletteOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [paletteOpen, setPaletteOpen, activeSlug]);

  if (!hasApiBridge) {
    return (
      <div className="h-full flex items-center justify-center bg-bg-canvas text-text-primary p-6">
        <div className="max-w-xl rounded-md border border-border bg-bg-surface p-5">
          <div className="text-[15px] font-semibold">Desktop bridge not available</div>
          <div className="mt-2 text-[13px] text-text-secondary">
            This app must run inside Electron so <code>window.api</code> is available.
            Start it with <code>npm run dev</code> and use the Electron window instead of opening
            Vite directly in a browser tab.
          </div>
        </div>
      </div>
    );
  }

  if (hasKey === null) {
    return <div className="h-full flex items-center justify-center text-text-muted text-[13px]">Loading…</div>;
  }

  return (
    <div className="h-screen w-screen flex flex-col bg-bg-canvas text-text-primary font-ui">
      {hasKey === false && <Onboarding onComplete={() => setHasKey(true)} />}
      <div className="flex-1 min-h-0">
        {activeSlug && activeCourse ? (
          <Dashboard onBack={() => closeCourse()} />
        ) : openingCourseSlug ? (
          <div className="h-full flex items-center justify-center">
            <div className="w-[440px] max-w-[92vw] rounded-md border border-border bg-bg-surface p-5">
              <div className="text-[15px] font-semibold text-text-primary">Opening course</div>
              <div className="mt-1 text-[13px] text-text-secondary">
                Loading course data for {openingCourseTitle}…
              </div>
              <div className="mt-4 h-1.5 w-full overflow-hidden rounded bg-bg-subtle">
                <div className="h-full w-1/2 animate-pulse rounded bg-accent" />
              </div>
              <div className="mt-2 text-[11px] text-text-muted">
                This can take a few seconds on first open.
              </div>
            </div>
          </div>
        ) : (
          <Home onOpen={(slug) => openCourse(slug)} />
        )}
      </div>
      <CommandPalette
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenAgents={() => setAgentsOpen(true)}
      />
      <GlobalSettings open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <AgentsPanel open={agentsOpen} onClose={() => setAgentsOpen(false)} />
      <Toasts />
      <KeyboardCheatsheet />
    </div>
  );
}
