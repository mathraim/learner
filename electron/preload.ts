import { contextBridge, ipcRenderer } from "electron";
import { IPC } from "./ipc/channels";

const invoke = (channel: string, ...args: unknown[]) =>
  ipcRenderer.invoke(channel, ...args);

const api = {
  apiKey: {
    has: () => invoke(IPC.apiKeyHas),
    set: (key: string) => invoke(IPC.apiKeySet, key),
    test: () => invoke(IPC.apiKeyTest),
    clear: () => invoke(IPC.apiKeyClear),
  },
  models: {
    list: (force?: boolean) => invoke(IPC.modelsList, !!force),
  },
  courses: {
    list: () => invoke(IPC.coursesList),
    create: (input: unknown) => invoke(IPC.courseCreate, input),
    read: (slug: string) => invoke(IPC.courseRead, slug),
    update: (slug: string, patch: unknown) => invoke(IPC.courseUpdate, slug, patch),
    delete: (slug: string) => invoke(IPC.courseDelete, slug),
    readFile: (slug: string, rel: string) => invoke(IPC.courseReadFile, slug, rel),
    writeFile: (slug: string, rel: string, content: string) =>
      invoke(IPC.courseWriteFile, slug, rel, content),
    listLessons: (slug: string) => invoke(IPC.courseListLessons, slug),
    listDir: (slug: string, relDir: string) => invoke(IPC.courseListDir, slug, relDir),
    reveal: (slug: string) => invoke(IPC.courseRevealInExplorer, slug),
    deleteLesson: (slug: string, lessonId: string) =>
      invoke(IPC.courseDeleteLesson, slug, lessonId),
    deletePath: (slug: string, rel: string) => invoke(IPC.courseDeletePath, slug, rel),
    applyScheduleCards: (slug: string, updates: unknown[]) =>
      invoke(IPC.courseApplyScheduleCards, slug, updates),
  },
  lesson: {
    readHighlights: (slug: string, lessonId: string) =>
      invoke(IPC.lessonReadHighlights, slug, lessonId),
    writeHighlights: (slug: string, lessonId: string, highlights: unknown) =>
      invoke(IPC.lessonWriteHighlights, slug, lessonId, highlights),
    updateMeta: (slug: string, lessonId: string, patch: unknown) =>
      invoke(IPC.lessonUpdateMeta, slug, lessonId, patch),
  },
  sessions: {
    list: (slug: string) => invoke(IPC.sessionsList, slug),
    read: (slug: string, id: string) => invoke(IPC.sessionsRead, slug, id),
    create: (args: unknown) => invoke(IPC.sessionsCreate, args),
    append: (slug: string, id: string, turn: unknown) =>
      invoke(IPC.sessionsAppend, slug, id, turn),
    close: (slug: string, id: string) => invoke(IPC.sessionsClose, slug, id),
    delete: (slug: string, id: string) => invoke(IPC.sessionsDelete, slug, id),
  },
  run: {
    skill: (input: unknown) => invoke(IPC.runSkill, input),
    cancel: (runId: string) => invoke(IPC.runCancel, runId),
    grade: (input: unknown) => invoke(IPC.runGrade, input),
    onEvent: (cb: (e: unknown) => void) => {
      const listener = (_e: unknown, ev: unknown) => cb(ev);
      ipcRenderer.on(IPC.runEvent, listener);
      return () => ipcRenderer.removeListener(IPC.runEvent, listener);
    },
  },
  agents: {
    list: () => invoke(IPC.agentsList),
    forceCancel: (courseSlug: string) => invoke(IPC.agentsForceCancel, courseSlug),
    reset: (courseSlug: string) => invoke(IPC.agentsReset, courseSlug),
    resume: (courseSlug: string) => invoke(IPC.agentsResume, courseSlug),
  },
  fs: {
    onChange: (cb: (e: { event: string; path: string }) => void) => {
      const listener = (_e: unknown, ev: unknown) =>
        cb(ev as { event: string; path: string });
      ipcRenderer.on("fs:change", listener);
      return () => ipcRenderer.removeListener("fs:change", listener);
    },
  },
  app: {
    openExternal: (url: string) => invoke(IPC.openExternal, url),
    getPrefs: () => invoke(IPC.getPrefs),
    setPrefs: (prefs: unknown) => invoke(IPC.setPrefs, prefs),
  },
};

contextBridge.exposeInMainWorld("api", api);

export type LearnerApi = typeof api;
