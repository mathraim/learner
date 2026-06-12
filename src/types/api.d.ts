import type {
  CourseManifest,
  Highlight,
  SessionIndex,
  SessionRecord,
  SessionTurn,
  ModelSelection,
} from "../../electron/fs/schemas";
import type {
  AgentSummary,
  AppPrefs,
  CourseSummary,
  LessonRef,
  ModelInfo,
  NewCourseInput,
  RunEvent,
  RunSkillInput,
  GradeAnswerInput,
  GradeAnswerResult,
} from "../../electron/ipc/channels";

declare global {
  interface Window {
    api: {
      apiKey: {
        has: () => Promise<boolean>;
        set: (key: string) => Promise<{ ok: true }>;
        test: () => Promise<{ ok: boolean; message: string }>;
        clear: () => Promise<{ ok: true }>;
      };
      models: {
        list: (force?: boolean) => Promise<ModelInfo[]>;
      };
      courses: {
        list: () => Promise<CourseSummary[]>;
        create: (input: NewCourseInput) => Promise<CourseManifest>;
        read: (slug: string) => Promise<CourseManifest | null>;
        update: (slug: string, patch: Partial<CourseManifest>) => Promise<CourseManifest | null>;
        delete: (slug: string) => Promise<{ ok: true }>;
        readFile: (slug: string, rel: string) => Promise<string | null>;
        writeFile: (slug: string, rel: string, content: string) => Promise<{ ok: true }>;
        listLessons: (slug: string) => Promise<LessonRef[]>;
        listDir: (
          slug: string,
          relDir: string
        ) => Promise<
          { name: string; isDir: boolean; relPath: string; mtime: string; sizeBytes?: number }[]
        >;
        reveal: (slug: string) => Promise<{ ok: true }>;
        deleteLesson: (
          slug: string,
          lessonId: string
        ) => Promise<{ ok: true; lessonId: string }>;
        deletePath: (slug: string, rel: string) => Promise<{ ok: true }>;
        applyScheduleCards: (
          slug: string,
          updates: import("../../electron/fs/schemas").SpacedRepetitionCard[]
        ) => Promise<{ ok: true; count: number }>;
      };
      lesson: {
        readHighlights: (slug: string, lessonId: string) => Promise<Highlight[]>;
        writeHighlights: (slug: string, lessonId: string, highlights: Highlight[]) => Promise<{ ok: true }>;
        updateMeta: (
          slug: string,
          lessonId: string,
          patch: Partial<import("../../electron/fs/schemas").LessonMeta>
        ) => Promise<import("../../electron/fs/schemas").LessonMeta | null>;
      };
      sessions: {
        list: (slug: string) => Promise<SessionIndex>;
        read: (slug: string, id: string) => Promise<SessionRecord | null>;
        create: (args: {
          id: string;
          courseSlug: string;
          skillId: string;
          skillLabel?: string;
          lessonId?: string;
          model: ModelSelection;
          openingPrompt?: string;
        }) => Promise<SessionRecord>;
        append: (slug: string, id: string, turn: SessionTurn) => Promise<{ ok: boolean }>;
        close: (slug: string, id: string) => Promise<{ ok: true }>;
        delete: (slug: string, id: string) => Promise<{ ok: true }>;
      };
      run: {
        skill: (input: RunSkillInput) => Promise<{ runId: string; agentId: string; finalText: string }>;
        cancel: (runId: string) => Promise<{ ok: true }>;
        grade: (input: GradeAnswerInput) => Promise<GradeAnswerResult>;
        onEvent: (cb: (e: RunEvent) => void) => () => void;
      };
      agents: {
        list: () => Promise<AgentSummary[]>;
        forceCancel: (
          courseSlug: string
        ) => Promise<{ cancelledRuns: number; closedAgent: boolean }>;
        reset: (courseSlug: string) => Promise<{ ok: true }>;
        resume: (
          courseSlug: string
        ) => Promise<
          { ok: true; agentId: string } | { ok: false; reason: string }
        >;
      };
      fs: {
        onChange: (cb: (e: { event: string; path: string }) => void) => () => void;
      };
      app: {
        openExternal: (url: string) => Promise<{ ok: true }>;
        getPrefs: () => Promise<AppPrefs>;
        setPrefs: (prefs: AppPrefs) => Promise<{ ok: true }>;
      };
    };
  }
}

export {};
