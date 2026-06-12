import { create } from "zustand";
import type { CourseSummary } from "../../electron/ipc/channels";
import type { CourseManifest } from "../../electron/fs/schemas";
import { useLessonUI } from "./lessonUI";
import { useLearning } from "./learning";
import { useSessions } from "./sessions";
import { useSession } from "./session";
import { useSrs } from "./srs";

/** Reset every course-scoped store so state never leaks across courses. */
function resetCourseScopedStores(): void {
  try {
    useLessonUI.getState().reset();
  } catch {
    // ignore
  }
  try {
    useLearning.getState().reset();
  } catch {
    // ignore
  }
  try {
    useSessions.setState({ index: [], openTranscript: null, query: "" });
  } catch {
    // ignore
  }
  try {
    // Active agent runs + one-deep SRS undo are course-scoped; a stale undo
    // could otherwise write to the wrong course's schedule.json.
    useSession.setState({ active: {} });
  } catch {
    // ignore
  }
  try {
    useSrs.setState({ lastGrade: null });
  } catch {
    // ignore
  }
}

interface CoursesState {
  courses: CourseSummary[];
  activeSlug: string | null;
  activeCourse: CourseManifest | null;
  openingCourseSlug: string | null;
  lessons: { id: string; title: string; rung: string; hasContent: boolean; verifiedAt?: string; readingRatio?: number }[];
  currentLessonId: string | null;
  refresh: () => Promise<void>;
  openCourse: (slug: string) => Promise<void>;
  closeCourse: () => void;
  openLesson: (lessonId: string | null) => void;
  reloadLessons: () => Promise<void>;
  /** Delete a lesson directory and reconcile UI + progress + outline. */
  deleteLesson: (lessonId: string) => Promise<void>;
  /** Delete an arbitrary course path (review/exercise/project/session). */
  deletePath: (rel: string) => Promise<void>;
}

export const useCourses = create<CoursesState>((set, get) => ({
  courses: [],
  activeSlug: null,
  activeCourse: null,
  openingCourseSlug: null,
  lessons: [],
  currentLessonId: null,
  async refresh() {
    const list = await window.api.courses.list();
    set({ courses: list });
  },
  closeCourse() {
    // Reset every store that holds course-scoped state to prevent leaking
    // outline / highlights / session / runs / progress / SRS undo from one
    // course into the next.
    resetCourseScopedStores();
    set({
      activeSlug: null,
      activeCourse: null,
      openingCourseSlug: null,
      lessons: [],
      currentLessonId: null,
    });
  },
  async openCourse(slug) {
    // Same reset on switch-without-close.
    resetCourseScopedStores();
    set({ openingCourseSlug: slug });
    try {
      const c = await window.api.courses.read(slug);
      if (!c) return;
      set({ activeSlug: slug, activeCourse: c, currentLessonId: null });
      await get().reloadLessons();
      // Restore any session panes left open last time for this course (in
      // resume mode — they load their transcript and never auto-run).
      useLessonUI.getState().restoreSessions(slug);
    } finally {
      set({ openingCourseSlug: null });
    }
  },
  openLesson(id) {
    set({ currentLessonId: id });
  },
  async reloadLessons() {
    const slug = get().activeSlug;
    if (!slug) return;
    const ls = await window.api.courses.listLessons(slug);
    set({ lessons: ls });
  },
  async deleteLesson(lessonId) {
    const slug = get().activeSlug;
    if (!slug) return;
    await window.api.courses.deleteLesson(slug, lessonId);
    // If the deleted lesson was open, clear the selection so no blank pane.
    if (get().currentLessonId === lessonId) set({ currentLessonId: null });
    try {
      useLessonUI.getState().closeLessonSessions?.(lessonId);
    } catch {
      // ignore — older lessonUI may not expose this
    }
    await get().reloadLessons();
    try {
      await useLearning.getState().pruneForDeletedLesson?.(lessonId);
    } catch {
      // ignore
    }
    try {
      await useLearning.getState().recompute();
    } catch {
      // ignore
    }
  },
  async deletePath(rel) {
    const slug = get().activeSlug;
    if (!slug) return;
    await window.api.courses.deletePath(slug, rel);
    await get().reloadLessons();
    try {
      await useLearning.getState().recompute();
    } catch {
      // ignore
    }
  },
}));
