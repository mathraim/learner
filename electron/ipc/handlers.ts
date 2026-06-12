import { app, BrowserWindow, ipcMain, shell } from "electron";
import { promises as fs } from "node:fs";
import path from "node:path";
import {
  applyScheduleCards,
  createCourse,
  deleteCourse,
  deleteLesson,
  deletePath,
  listCourses,
  listCourseDir,
  listLessons,
  readCourse,
  readCourseFile,
  readHighlights,
  updateCourse,
  updateLessonMeta,
  writeCourseFile,
  writeHighlights,
  coursePath,
} from "../fs/courses";
import { IPC, type RunSkillInput, type AppPrefs, type GradeAnswerInput } from "./channels";
import { clearApiKey, hasApiKey, setApiKey, testApiKey } from "../sdk/client";
import { listModels } from "../sdk/models";
import {
  cancelRun,
  forceCancelAgent,
  listActiveAgents,
  resetCourseAgent,
  resumeCourseAgent,
  startRunSkill,
  gradeAnswerOnce,
} from "../sdk/skills";
import {
  appendTurn,
  closeSession,
  createSession,
  deleteSession,
  readIndex,
  readSession,
  type CreateSessionArgs,
} from "../fs/sessions";
import type { SessionTurn } from "../fs/schemas";

const PREFS_FILE = () => path.join(app.getPath("userData"), "prefs.json");

const DEFAULT_PREFS: AppPrefs = {
  theme: "dark",
  defaultModel: { id: "composer-2.5" },
  defaultLevel: "L2",
  fontSizePx: 17,
  codeTheme: "github-dark-dimmed",
  perSkillLastModel: {},
  closeAgentAfterRun: false,
};

async function readPrefs(): Promise<AppPrefs> {
  try {
    const raw = await fs.readFile(PREFS_FILE(), "utf8");
    return { ...DEFAULT_PREFS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PREFS;
  }
}

async function writePrefs(p: AppPrefs): Promise<void> {
  await fs.mkdir(path.dirname(PREFS_FILE()), { recursive: true });
  await fs.writeFile(PREFS_FILE(), JSON.stringify(p, null, 2), "utf8");
}

export function registerHandlers(getWindow: () => BrowserWindow | null): void {
  ipcMain.handle(IPC.apiKeyHas, async () => hasApiKey());
  ipcMain.handle(IPC.apiKeySet, async (_e, key: string) => {
    await setApiKey(key);
    return { ok: true };
  });
  ipcMain.handle(IPC.apiKeyTest, async () => testApiKey());
  ipcMain.handle(IPC.apiKeyClear, async () => {
    await clearApiKey();
    return { ok: true };
  });
  ipcMain.handle(IPC.modelsList, async (_e, force?: boolean) => listModels(!!force));

  ipcMain.handle(IPC.coursesList, async () => listCourses());
  ipcMain.handle(IPC.courseCreate, async (_e, input) => createCourse(input));
  ipcMain.handle(IPC.courseRead, async (_e, slug: string) => readCourse(slug));
  ipcMain.handle(IPC.courseUpdate, async (_e, slug: string, patch: any) =>
    updateCourse(slug, patch)
  );
  ipcMain.handle(IPC.courseDelete, async (_e, slug: string) => {
    await deleteCourse(slug);
    return { ok: true };
  });
  ipcMain.handle(IPC.courseReadFile, async (_e, slug: string, rel: string) =>
    readCourseFile(slug, rel)
  );
  ipcMain.handle(
    IPC.courseWriteFile,
    async (_e, slug: string, rel: string, content: string) => {
      await writeCourseFile(slug, rel, content);
      return { ok: true };
    }
  );
  ipcMain.handle(IPC.courseListLessons, async (_e, slug: string) => listLessons(slug));
  ipcMain.handle(IPC.courseListDir, async (_e, slug: string, relDir: string) =>
    listCourseDir(slug, relDir)
  );
  ipcMain.handle(IPC.courseDeleteLesson, async (_e, slug: string, lessonId: string) =>
    deleteLesson(slug, lessonId)
  );
  ipcMain.handle(IPC.courseDeletePath, async (_e, slug: string, rel: string) =>
    deletePath(slug, rel)
  );
  ipcMain.handle(
    IPC.courseApplyScheduleCards,
    async (_e, slug: string, updates: unknown[]) =>
      applyScheduleCards(slug, Array.isArray(updates) ? updates : [])
  );
  ipcMain.handle(IPC.courseRevealInExplorer, async (_e, slug: string) => {
    shell.openPath(coursePath(slug));
    return { ok: true };
  });

  ipcMain.handle(IPC.lessonReadHighlights, async (_e, slug: string, lessonId: string) =>
    readHighlights(slug, lessonId)
  );
  ipcMain.handle(
    IPC.lessonWriteHighlights,
    async (_e, slug: string, lessonId: string, highlights: any) => {
      await writeHighlights(slug, lessonId, highlights);
      return { ok: true };
    }
  );
  ipcMain.handle(
    IPC.lessonUpdateMeta,
    async (_e, slug: string, lessonId: string, patch: any) =>
      updateLessonMeta(slug, lessonId, patch)
  );

  ipcMain.handle(IPC.runSkill, async (_e, input: RunSkillInput) => {
    const prefs = await readPrefs();
    // Return the runId immediately and let the run continue in the
    // background. The renderer needs the runId BEFORE the first event
    // arrives so it can attach its placeholder turn / live ref before
    // `started` / `delta` events reach the `runEvent` listener.
    const { runId } = startRunSkill(
      {
        courseSlug: input.courseSlug,
        prompt: input.prompt,
        model: input.model,
        closeAgentAfterRun: prefs.closeAgentAfterRun ?? false,
      },
      getWindow
    );
    return { runId, agentId: "", finalText: "" };
  });
  ipcMain.handle(IPC.runCancel, async (_e, runId: string) => {
    cancelRun(runId);
    return { ok: true };
  });
  ipcMain.handle(IPC.runGrade, async (_e, input: GradeAnswerInput) =>
    gradeAnswerOnce({
      courseSlug: input.courseSlug,
      prompt: input.prompt,
      model: input.model,
    })
  );

  ipcMain.handle(IPC.agentsList, async () => listActiveAgents());
  ipcMain.handle(IPC.agentsForceCancel, async (_e, courseSlug: string) =>
    forceCancelAgent(courseSlug)
  );
  ipcMain.handle(IPC.agentsReset, async (_e, courseSlug: string) =>
    resetCourseAgent(courseSlug)
  );
  ipcMain.handle(IPC.agentsResume, async (_e, courseSlug: string) =>
    resumeCourseAgent(courseSlug)
  );

  ipcMain.handle(IPC.sessionsList, async (_e, slug: string) => readIndex(slug));
  ipcMain.handle(IPC.sessionsRead, async (_e, slug: string, id: string) =>
    readSession(slug, id)
  );
  ipcMain.handle(IPC.sessionsCreate, async (_e, args: CreateSessionArgs) =>
    createSession(args)
  );
  ipcMain.handle(
    IPC.sessionsAppend,
    async (_e, slug: string, id: string, turn: SessionTurn) => {
      return appendTurn({ slug, id, turn });
    }
  );
  ipcMain.handle(IPC.sessionsClose, async (_e, slug: string, id: string) => {
    await closeSession(slug, id);
    return { ok: true };
  });
  ipcMain.handle(IPC.sessionsDelete, async (_e, slug: string, id: string) => {
    await deleteSession(slug, id);
    return { ok: true };
  });

  ipcMain.handle(IPC.openExternal, async (_e, url: string) => {
    // Only allow web + mail links; never `file://`, `javascript:`, etc.
    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      return { ok: false, error: "Invalid URL" };
    }
    if (!["https:", "http:", "mailto:"].includes(parsed.protocol)) {
      return { ok: false, error: `Refused to open ${parsed.protocol} link` };
    }
    await shell.openExternal(url);
    return { ok: true };
  });
  ipcMain.handle(IPC.getPrefs, async () => readPrefs());
  ipcMain.handle(IPC.setPrefs, async (_e, prefs: AppPrefs) => {
    await writePrefs(prefs);
    return { ok: true };
  });
}
