import { app, BrowserWindow } from "electron";
import path from "node:path";
import { setMaxListeners } from "node:events";
import { registerHandlers } from "./ipc/handlers";
import { startWatcher, stopWatcher } from "./fs/watcher";
import { disposeAllAgents } from "./sdk/skills";
import { listCourses } from "./fs/courses";
import { flushAllPendingSessions, reconcileOrphanSessions } from "./fs/sessions";

/** Resolve `p`, or resolve to `fallback` after `ms` — never hang. */
function withTimeout<T>(p: Promise<T>, ms: number, fallback: T): Promise<T> {
  return Promise.race([
    p.catch(() => fallback),
    new Promise<T>((resolve) => setTimeout(() => resolve(fallback), ms)),
  ]);
}

// Raise the default listener cap for newly created EventEmitter and
// EventTarget (incl. AbortSignal) instances. The Cursor SDK attaches one
// abort listener per `agent.send()` against the per-course Agent's
// long-lived AbortSignal, so a chatty session (≥11 sends) trips Node's
// default-10 ceiling and prints a `MaxListenersExceededWarning`. The
// listeners themselves are short-lived (cleared when each send settles);
// only the cap is wrong for our usage pattern.
setMaxListeners(50);
process.setMaxListeners(50);

let mainWindow: BrowserWindow | null = null;
const getWindow = () => mainWindow;

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 960,
    minHeight: 600,
    backgroundColor: "#0e0f12",
    title: "Cursor Native Learner",
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    mainWindow.loadURL(devUrl);
  } else {
    mainWindow.loadFile(path.join(__dirname, "..", "dist", "index.html"));
  }

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

app.whenReady().then(async () => {
  registerHandlers(getWindow);
  createWindow();
  startWatcher(getWindow);

  // Mark any sessions that were mid-conversation when the app last quit as
  // interrupted. Deferred and time-bounded so a large history can't stall a
  // cold start (which would look like "loading forever").
  setTimeout(() => {
    void (async () => {
      try {
        const courses = await listCourses();
        await withTimeout(
          reconcileOrphanSessions(courses.map((c) => c.manifest.slug)),
          8000,
          undefined
        );
      } catch (e) {
        console.warn("[main] reconcileOrphanSessions failed", e);
      }
    })();
  }, 1500);

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

let quitting = false;
app.on("before-quit", async (e) => {
  if (quitting) return;
  quitting = true;
  e.preventDefault();
  // Hard safety net: never let cleanup block exit for more than 5s.
  const hardExit = setTimeout(() => app.exit(0), 5000);
  try {
    // Flush durable state first (cheap, must not be skipped), then best-effort
    // cleanup that is allowed to time out.
    await withTimeout(flushAllPendingSessions(), 2000, undefined);
    await withTimeout(stopWatcher(), 1500, undefined);
    await withTimeout(disposeAllAgents(), 2500, undefined);
  } finally {
    clearTimeout(hardExit);
    app.exit(0);
  }
});
