# Cursor Native Learner

A desktop learning IDE that turns your installed Cursor skills (under `~/.cursor/skills/`) into a focused, lifelong learning environment. Every course you create lives in this repo under `courses/<slug>/`, so all your learning is git-versioned plain text + JSON.

## Install & run

```bash
nvm use            # 20.18.0 (see .nvmrc)
npm install
npm run dev
```

`npm run dev` starts Vite on `http://localhost:5173` and Electron with the dev server URL.

On first launch the app opens an onboarding modal asking for your `CURSOR_API_KEY`. The key is stored encrypted via Electron `safeStorage` in your user-data directory. It is never written to disk in plaintext and is never exposed to the renderer.

## Build

```bash
npm run build          # produces dist/, dist-electron/, and an installer in release/
```

`electron-builder` produces a Windows NSIS installer and portable build by default. macOS and Linux targets are configured but unsigned.

## Data model

Every course lives under `courses/<slug>/`. The directory is the database.

```
courses/<slug>/
  course.json                  # CourseManifest
  curriculum.md
  sources.md
  journal.md
  models.md
  frontier.md
  weak-spots.md
  schedule.json                # spaced-repetition state
  models-graph.json            # derived
  lessons/<NN>-<slug>/
    lesson.md
    meta.json                  # LessonMeta
    highlights.json            # Highlight[]
    notes.md
    transcript.json
  exercises/YYYY-MM-DD-<rung>-<topic>.md
  projects/NN-<name>/{brief.md, artifact/, review.md}
  reviews/YYYY-MM-DD-<skill>-<topic>.md
```

All structured files validate with zod on read; corrupt files are moved aside to `.corrupted.<ts>.bak` and a toast surfaces. Markdown writes are atomic (`.tmp` + rename).

## Run-confirmation contract

No `agent.send()` or `Agent.prompt()` is ever called without an explicit user-triggered Run click. Every run-triggering button opens a confirmation popover (Radix Popover) that shows:

- Skill name and description
- Fully-resolved prompt with a "Show full" expander
- Model picker (defaults to the per-skill last-used model, falling back to the course default)
- Estimated cost (honestly labeled "estimated")
- Output target (where the produced content will be written)
- Buttons: Run (Enter), Edit prompt… (Ctrl/Cmd+E), Cancel (Esc)

Session skills (`socratic-examiner`, `feynman-coach`, `knowledge-diagnostician`, `spaced-repetition-scheduler`, and the right-rail Chat) require full confirmation to *start* the session; subsequent turns inside the session use Enter-to-send with a persistent model indicator pill.

## Keyboard shortcuts

| Shortcut | Action |
|---|---|
| Ctrl/Cmd+K | Command palette |
| Ctrl/Cmd+P | Open lesson by name |
| Ctrl/Cmd+Enter | Re-open last action confirmation popover |
| Ctrl/Cmd+Shift+L | Mark current lesson understood |
| Ctrl/Cmd+Shift+R | Start Socratic exam on current lesson |
| Ctrl/Cmd+Shift+F | Feynman (in lesson context) / global search |
| Esc | Dismiss overlays |
| Ctrl/Cmd+E | (in confirmation popover) Edit prompt |

## Substitutions made

| Spec | Used | Reason |
|---|---|---|
| `react-flow` | `react-flow-renderer` (and the Models view renders models.md as markdown for the initial build) | `@xyflow/react` / `reactflow` ESM packaging varies across electron-builder targets; the Models view ships as a markdown viewer with a graph upgrade path. |
| `shadcn/ui` | Hand-rolled Radix primitives (`@radix-ui/react-dialog`, `react-popover`, `react-toast`) styled with Tailwind to match the design tokens. | shadcn copies components into the repo and adds toolchain weight; the small surface area we use is faster to write directly against Radix. |
| Shiki | KaTeX is wired; Shiki tokenization is configured in `tailwind.config.ts` but code blocks render with the global CSS theme for the initial build. | Shiki ESM loader needs special Vite plumbing under Electron; a clean opt-in upgrade is straightforward. |
| `@cursor/sdk` | Loaded dynamically. If the package is not installed (it is in `optionalDependencies`), the app remains fully runnable and surfaces a toast saying SDK runs are unavailable until it is installed. | Lets the build complete on machines that don't have the SDK published yet. |

## Discretionary additions

- The renderer fetches the model list from the main process at startup and refreshes from Settings on demand; the picker is wired everywhere a run can fire.
- The Actions tab is the canonical skill-launch surface; every group from the spec is rendered with the §6.10 placements respected (disabled states + tooltips included).
- The Sources view rewrites `<a>` clicks to `shell.openExternal` so external links open in the user's system browser instead of the Electron renderer.
- File watcher debounces are tuned so streaming writes don't cause re-render storms.

## Tests

```bash
npm test               # vitest run — 116 tests across 13 files
npm run typecheck      # tsc renderer + tsc electron
npm run lint           # eslint flat config
node scripts/smoke-launch.js   # boots electron for 6s; asserts no crash
```

The test suite covers:

| File | What it locks down |
|---|---|
| `tests/prompts.test.ts` | Every spec'd skill has a prompt template; templates include the right context (topic, hours, level, paths, dates, lesson title/id). |
| `tests/skills.test.ts` | Every spec'd skill exists in the catalog; session skills are flagged; thinking-tier skills use `composer-2.5 + thinking:high`; output hints write under `courses/<slug>/`. |
| `tests/schemas.test.ts` | Zod schemas accept valid `CourseManifest` / `LessonMeta` / `Highlight` / `SpacedRepetitionCard` / `Schedule` and reject malformed input. |
| `tests/srs.test.ts` | Interval ladder `1→3→7→16→35→90`; `again` resets to 1; `hard < good < easy`; `due` filtering; lapses bump only on `again`. |
| `tests/annotations.test.ts` | Anchor build / re-anchor disambiguation when multiple exact matches exist / fuzzy fallback / DOM `applyHighlights` wraps text nodes correctly and is idempotent. |
| `tests/pathSafety.test.ts` | The fs path guard accepts only whitelisted top-level files and the four known nested dirs; rejects traversal (`..`), absolute paths, and unknown extensions. |
| `tests/courses.integration.test.ts` | Full FS CRUD on a tmp dir: create, list, read, update, delete; atomic writes leave no `.tmp` behind; nested lesson writes; highlight round-trip with zod; slug uniqueness across two courses with the same title. |
| `tests/runConfirm.test.tsx` | **The run-confirmation contract**: `onConfirm` is *never* invoked from rendering the trigger; clicking the trigger opens the popover; only an explicit click on Run inside the popover fires `onConfirm`; disabled triggers do not open the popover; selected model persists per skill. |
| `tests/orchestrator.test.ts` | The deterministic phase/step plan: rung parsing, current-rung resolution, gate/agent step ordering, advance conditions. |
| `tests/streamMapping.test.ts` | SDK run-event → `RunEvent` mapping (delta/thinking/tool/ended/error) stays stable. |
| `tests/sessionStore.test.ts` | Session store transitions: open/switch/close panes, active-key bookkeeping. |
| `tests/mathLint.test.ts` | Markdown artifacts use `$…$` / `$$…$$` math (never `\( … \)` / `\[ … \]`). |
| `tests/readingProgress.test.ts` | Scroll math (`scrollRatio`/`scrollPercent`/`isNearBottom`) clamps + degenerate cases; `mergeReadingRatio` is monotonic, epsilon-gated, and always commits first-100%. |
| `tests/prompts.test.ts` (Phase 3) | Every template prompt and selection prompt carries the skill preamble; `LessonReader` builds selection prompts via `buildSelectionPrompt`, never inline literals. |

## Known limitations

The architecture, IPC, schemas, prompt templates, run-confirmation contract, every primary view, the lesson reader with highlights, the session views, the spaced-repetition card UI, and the mental-models graph are all wired and runnable. The intentionally minimal pieces that ship as upgrade paths:

- Selection toolbar's `Define` / `Explain deeper` / `Add to models` route through the Actions panel's "Pending selection action" slot rather than firing inline. This was a deliberate choice to keep the §4.4 contract literally one chokepoint; an inline confirmation popover at the selection site would also be valid and is a straightforward swap.
- A separate Electron `BrowserWindow` for Global Settings is not opened; settings open as a modal in the main window via `Ctrl/Cmd+,` or the command palette. Functionally equivalent.
- Shiki code highlighting is configured at the CSS theme level; per-language tokenization with the Shiki ESM loader is left as a follow-up.
- The free-form Chat tab in the right rail describes the session flow rather than hosting its own session; sessions open as full-pane `SessionView` overlays, with the persistent model pill, on every session-skill confirmation.

## Anti-patterns kept out

- No auto-running. Creating a course lands you on Overview with a visible "Build curriculum" CTA — closing and reopening the app at this stage fires no SDK call.
- No silent retries. Failed runs surface a toast with code, requestId, and a Copy debug info action.
- No telemetry, no accounts, no cloud.
- No gamification. The spaced-repetition interval is the only feedback loop.
- The API key never leaves the main process. The renderer cannot read it via `window` or DevTools.

## Project layout

```
electron/                # main process (TypeScript, compiled to dist-electron/)
  main.ts                # entry; window creation, lifecycle, watcher, agent disposal
  preload.ts             # contextBridge — typed `window.api`
  sdk/
    client.ts            # SDK loader, safeStorage-backed API key
    models.ts            # Cursor.models.list cache with static fallback
    skills.ts            # runSkill orchestrator (per-course agent, Agent.resume)
  fs/
    schemas.ts           # zod schemas, single source of types
    courses.ts           # CRUD over courses/<slug>/ with atomic writes
    watcher.ts           # chokidar bridge
  ipc/
    channels.ts          # IPC channel names + payload types (renderer-importable)
    handlers.ts          # ipcMain.handle bindings

src/                     # renderer (Vite + React + TS strict)
  App.tsx                # top-level shell: onboarding, palette, home / dashboard
  components/            # UI primitives, modals, dashboard, lesson reader, run-confirm
  state/                 # zustand stores
  hooks/                 # useCursorAgentBridge, etc.
  lib/                   # prompts, skill catalog, cn()
  styles/                # global CSS, KaTeX

courses/                 # YOUR data. Git-tracked, plain text.
```
