import type {
  CourseManifest,
  Highlight,
  LessonMeta,
  ModelSelection,
} from "../fs/schemas";

export const IPC = {
  // Auth / models
  apiKeyHas: "auth:has",
  apiKeySet: "auth:set",
  apiKeyTest: "auth:test",
  apiKeyClear: "auth:clear",
  modelsList: "models:list",
  // Courses
  coursesList: "courses:list",
  courseCreate: "courses:create",
  courseRead: "courses:read",
  courseUpdate: "courses:update",
  courseDelete: "courses:delete",
  courseReadFile: "courses:readFile",
  courseWriteFile: "courses:writeFile",
  courseListLessons: "courses:listLessons",
  courseListDir: "courses:listDir",
  courseRevealInExplorer: "courses:reveal",
  courseDeleteLesson: "courses:deleteLesson",
  courseDeletePath: "courses:deletePath",
  courseApplyScheduleCards: "courses:applyScheduleCards",
  // Highlights
  lessonReadHighlights: "lesson:readHighlights",
  lessonWriteHighlights: "lesson:writeHighlights",
  lessonUpdateMeta: "lesson:updateMeta",
  // Sessions (persisted agent transcripts)
  sessionsList: "sessions:list",
  sessionsRead: "sessions:read",
  sessionsCreate: "sessions:create",
  sessionsAppend: "sessions:append",
  sessionsClose: "sessions:close",
  sessionsDelete: "sessions:delete",
  // Runs
  runSkill: "run:skill",
  runCancel: "run:cancel",
  runEvent: "run:event", // pushed from main → renderer
  runGrade: "run:grade", // one-shot, non-streaming grading request
  // Agents (active runs / force recovery)
  agentsList: "agents:list",
  agentsForceCancel: "agents:forceCancel",
  agentsReset: "agents:reset",
  agentsResume: "agents:resume",
  // App
  openExternal: "app:openExternal",
  getPrefs: "app:getPrefs",
  setPrefs: "app:setPrefs",
} as const;

export interface NewCourseInput {
  title: string;
  topic: string;
  level: CourseManifest["level"];
  hoursPerWeek: number;
  defaultModel: ModelSelection;
  additionalContext?: string;
}

export interface RunSkillInput {
  courseSlug: string;
  skillId: string;
  prompt: string;
  model: ModelSelection;
  // Optional declared output target — relative path in course
  outputTarget?: string;
}

/**
 * One-shot grading request. Unlike `runSkill`, this does not stream events
 * or register a session — it sends a self-contained prompt to the course's
 * agent and resolves with the final text, which the renderer parses as JSON.
 */
export interface GradeAnswerInput {
  courseSlug: string;
  prompt: string;
  model: ModelSelection;
}

export interface GradeAnswerResult {
  ok: boolean;
  text: string;
  error?: string;
}

export type RunEvent =
  | { runId: string; kind: "started"; agentId: string }
  | { runId: string; kind: "delta"; text: string }
  | { runId: string; kind: "tool"; name: string; payload: unknown }
  | { runId: string; kind: "thinking"; text: string }
  | { runId: string; kind: "ended"; finalText: string; tokens?: { input: number; output: number } }
  | { runId: string; kind: "error"; message: string; code?: string; retryable: boolean; requestId?: string };

export interface ModelInfo {
  id: string;
  label: string;
  group: "everyday" | "premium";
  costDots?: 1 | 2 | 3 | 4;
}

export interface ReaderPrefs {
  /** Reader column width in `ch` units. */
  widthCh: 58 | 72 | 92 | 110;
  /** Reader body font size in px. */
  fontSizePx: number;
  /** Reader font family. */
  fontFamily: "serif" | "sans" | "mono";
  /** Reader line-height multiplier (1.4 … 1.9). */
  lineHeight: number;
  /** Sepia reading theme override (independent of global theme). */
  sepia: boolean;
}

export interface AppPrefs {
  theme: "dark" | "dim" | "light";
  defaultModel: ModelSelection;
  defaultLevel: CourseManifest["level"];
  fontSizePx: number;
  codeTheme: string;
  perSkillLastModel: Record<string, ModelSelection>;
  coursesDir?: string;
  reader?: ReaderPrefs;
  /** Optional learner name used in Today greeting. */
  name?: string;
  /** Whether to play a soft sound when a lesson is verified or rung advances. */
  soundOnMilestone?: boolean;
  /**
   * If true, close the per-course Cursor Agent after every run finishes.
   * Default false: agents are reused and sends are serialized through a
   * per-course queue, which is faster and preserves conversational context.
   * Turn on only if you keep hitting an unrecoverable `agent_busy` state.
   */
  closeAgentAfterRun?: boolean;
  /**
   * Whether AI runs require an explicit confirmation popover before firing.
   * Default true (the documented run-confirmation contract). When false,
   * power users get one-click runs straight to the skill's default model.
   */
  confirmRuns?: boolean;
}

export interface LessonRef {
  id: string;
  title: string;
  rung: string;
  hasContent: boolean;
  verifiedAt?: string;
  /** Furthest reading position reached, `0..1`, mirrored from meta.json. */
  readingRatio?: number;
}

export interface DirEntry {
  name: string;
  isDir: boolean;
  relPath: string;
  mtime: string;
  sizeBytes?: number;
}

export interface AgentRunInfo {
  runId: string;
  startedAt: number;
}

export interface AgentSummary {
  courseSlug: string;
  courseTitle: string;
  agentId?: string;
  history: string[];
  cachedInMemory: boolean;
  activeRuns: AgentRunInfo[];
}

export interface CourseSummary {
  manifest: CourseManifest;
  lessonCount: number;
  verifiedCount: number;
  lastActivity: string;
}

export type { CourseManifest, Highlight, LessonMeta, ModelSelection };
