import chokidar, { FSWatcher } from "chokidar";
import { BrowserWindow } from "electron";
import { coursesRoot } from "./courses";

let watcher: FSWatcher | null = null;
let debounceTimer: NodeJS.Timeout | null = null;
let pendingEvent: { event: string; path: string } | null = null;

export function startWatcher(getWindow: () => BrowserWindow | null): void {
  if (watcher) return;
  watcher = chokidar.watch(coursesRoot(), {
    ignoreInitial: true,
    ignored: [
      /\.tmp-/,
      /\.corrupted\./,
      /node_modules/,
      /[\\/]\.git[\\/]/,
      // Session transcripts churn constantly during streaming and are NOT an
      // orchestrator input — watching them caused a recompute storm that made
      // the UI feel stuck. The renderer reads sessions on demand instead.
      /[\\/]sessions[\\/]/,
    ],
    awaitWriteFinish: { stabilityThreshold: 200, pollInterval: 50 },
  });
  // Debounce: collapse a burst of fs changes into a single renderer
  // notification so one save doesn't trigger many recomputes.
  const send = (event: string, path: string) => {
    pendingEvent = { event, path };
    if (debounceTimer) return;
    debounceTimer = setTimeout(() => {
      debounceTimer = null;
      const ev = pendingEvent;
      pendingEvent = null;
      const win = getWindow();
      if (!win || win.isDestroyed() || !ev) return;
      win.webContents.send("fs:change", ev);
    }, 180);
  };
  watcher.on("add", (p) => send("add", p));
  watcher.on("change", (p) => send("change", p));
  watcher.on("unlink", (p) => send("unlink", p));
  watcher.on("addDir", (p) => send("addDir", p));
  watcher.on("unlinkDir", (p) => send("unlinkDir", p));
}

export async function stopWatcher(): Promise<void> {
  if (debounceTimer) {
    clearTimeout(debounceTimer);
    debounceTimer = null;
  }
  pendingEvent = null;
  if (watcher) {
    await watcher.close();
    watcher = null;
  }
}
