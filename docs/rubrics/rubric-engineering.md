# Rubric — Engineering (data integrity, security, durability, performance, resilience)

Perfect = every dimension 10/10. Baseline from the 2026-06-09 audit.

## A. Path safety & security

| # | Dimension | Hard bar (10/10) | Kill criterion | Baseline |
|---|-----------|------------------|----------------|----------|
| A1 | Slug validation | Every `coursePath(slug)` call validates slug against `^[a-z0-9][a-z0-9-]{0,63}$`; empty/`.`/`..`/separators rejected. | `deleteCourse("")` or `slug=".."` can touch anything outside one course dir. | 1 |
| A2 | Lesson/id validation | `lessonId`, session id, project id validated the same way before any path join. | `lessonId=".."` escapes `lessons/`. | 1 |
| A3 | Resolved-path containment | After every `path.join(root, …)`, the resolved path is asserted to start with the resolved course root. | A symlink or join trick reads/writes outside the course. | 2 |
| A4 | Delete safety | `deletePath`/`deleteLesson` only delete inside a validated course subtree, never the course root or top-level files. | Any delete can remove the course root or another course. | 0 |
| A5 | openExternal allowlist | `app:openExternal` only opens `https:`/`mailto:`; `file://` and others rejected. | Renderer can open arbitrary `file://`. | 3 |
| A6 | API key at rest | Key stored via OS `safeStorage`; plaintext/base64 fallback refused (or loudly warned), file written atomically with `0600`. | Key recoverable as plaintext base64 by any local process. | 3 |
| A7 | IPC input validation | Every handler validates inputs (zod) and returns structured errors; no `any` reaches fs. | Unvalidated renderer input reaches fs/shell. | 3 |

## B. Data integrity & durability

| # | Dimension | Hard bar (10/10) | Kill criterion | Baseline |
|---|-----------|------------------|----------------|----------|
| B1 | Atomic writes | All file writes use temp+rename; no partial reads possible; `appendLessonChunk` not used for committed content. | A crash mid-write corrupts a course file. | 7 |
| B2 | Per-file write serialization | `progress.json`, `schedule.json`, `course.json`, `meta.json`, `index.json` writes are serialized per path (mutex or read-merge-write). | Two writers clobber each other (e.g. reader ratio overwrites agent `verifiedAt`). | 2 |
| B3 | Session durability | `before-quit` flushes pending session writes; `createSession` persists immediately; `appendTurn` is serialized and never silently no-ops. | Quitting within 500ms loses the last turns. | 2 |
| B4 | Delete consistency | Deleting a session/lesson/review reconciles `index.json`, `progress.json`, `schedule.json`, highlights, and reading-position; no zombies. | A deleted entity reappears or leaves dangling refs. | 1 |
| B5 | Corruption recovery | Corrupt JSON is quarantined AND surfaced to the user; reads are zod-validated. | Corruption silently shows empty data with no signal. | 4 |
| B6 | Progress hygiene | `completedSteps`/`ranAt` are pruned on delete/advance and never grow unbounded with stale lesson refs. | progress.json grows forever / references deleted lessons. | 3 |

## C. Resilience & hangs

| # | Dimension | Hard bar (10/10) | Kill criterion | Baseline |
|---|-----------|------------------|----------------|----------|
| C1 | Orchestrator never dead-ends | `recompute()` always yields a current step or an honest "all caught up"; errors set an error state with Retry, never a permanent "Loading…". | "Loading orchestrator…" can persist forever. | 2 |
| C2 | Network timeouts | `models.list`, `apiKey.test`, and any SDK network call have timeouts and fall back gracefully. | A hung request freezes the model picker/onboarding. | 2 |
| C3 | Quit never hangs | `before-quit` bounds agent disposal with a timeout and force-exits. | App freezes on exit. | 3 |
| C4 | Cold start bounded | Startup work (orphan reconciliation, course scan) is bounded/deferred; window shows fast. | Large history stalls startup. | 4 |
| C5 | Run lifecycle | In-flight runs are cancelled on pane unmount/course close; no orphaned backend runs; per-run watchdog/timeout with recovery. | Switching tabs leaks a streaming run that blocks the next send. | 2 |
| C6 | Agent isolation | Each live session/skill has an isolated conversation thread; context does not bleed across skills/sessions; queued sends are surfaced, not silent. | A background run silently blocks an interactive send (looks like a hang). | 2 |

## D. Performance

| # | Dimension | Hard bar (10/10) | Kill criterion | Baseline |
|---|-----------|------------------|----------------|----------|
| D1 | Watcher scope | Watcher is scoped to the active course, ignores `sessions/`+tmp, and debounces; no recompute storm. | Every file touch triggers a full recompute. | 4 |
| D2 | Streaming cost | Token streaming is coalesced (already ~30fps) and the reader/session don't re-render per token. | Typing-speed jank during streaming. | 8 |
| D3 | Large-doc rendering | Long markdown renders without blocking; single Tooltip provider; deferred highlight passes. | One Tooltip.Provider per glossary term. | 6 |
| D4 | Reactive state correctness | UI state that drives rendering is real state, not refs; no stale-closure-driven controls. | `isInFlight` from a ref leaves Stop/indicator stale. | 5 |
