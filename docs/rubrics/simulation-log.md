# User-journey simulation log

Scripted walk-throughs of the core journeys, with every observed defect and the todo that fixes it. Severity: S1 (data loss / security / hard hang), S2 (broken flow), S3 (rough UX).

## J1 — Cold start (no key, no course)
- S1 Bad API key is persisted before it's tested; no success/failure feedback → `onboarding-keyflow`, `apikey-security`.
- S2 After adding a key, no obvious "create your first course" path → `ia-redesign`, `onboarding-keyflow`.
- S3 Model picker can hang forever if the network stalls → `network-timeouts`.

## J2 — Open a course / Today
- S1 "Loading orchestrator…" can persist forever (null current = dead end) → `fix-loading`, `smarter-loop`.
- S2 Recompute is owned by OverviewView mount; leaving the view can drop the plan/watcher → `recompute-ownership`.
- S3 Today metrics (minutes, streak, heatmap) are fabricated from counts×6 / mtimes → `honest-metrics`.

## J3 — Diagnose
- S1 Re-running generate clobbers in-progress answers (same dated filename) → `diagnose-overwrite`.
- S2 Any diagnostician run locks the editor (lock keyed only on skillId) → `diagnose-run-crosstalk`.
- S2 Diagnose is a static form, not interactive → `interactive-diagnose`.
- S3 No clear generate→answer→grade state machine → `interactive-diagnose`.

## J4 — Teach / read a lesson
- S2 Reader lacks TOC, multi-color highlights+notes, selection actions, focus mode → `reader`.
- S2 Long docs (curriculum/sources/frontier/models) are raw `<Md>` dumps → `doc-reader`.
- S1 Reader's meta.json ratio write can clobber the agent's `verifiedAt` → `concurrent-json-writes` (fixed at fs layer; renderer should use `lesson.updateMeta`).
- S3 External links render as `href="#"` (no middle-click/new-tab/SR) → `md-links`.
- S3 Flash-of-empty-state before content loads → `flash-empty-state`.

## J5 — Session / chat
- S1 Closing a pane / switching tab leaks the in-flight backend run → `cancel-on-unmount`.
- S1 Quitting within 500ms loses the last turns → `session-durability` (fixed).
- S2 A send queued behind another run looks frozen → `queued-feedback`.
- S2 Reopening a session always starts fresh; no true resume → `session-continuity`.
- S2 Background per-course agent bleeds context across skills → `agent-isolation`.
- S3 `isInFlight` from a ref leaves Stop/indicator stale; no progress bar → `reactive-inflight`, `progress-bar`.

## J6 — Verify
- S1 `onSessionEnded` credits the step even if the learner bailed → `verify-credit-honesty`.
- S2 Re-running generative steps silently clobbers existing artifacts → `rerun-guardrails`.

## J7 — Drill / project / retain
- S2 "due" defined differently across rail/banner/queue → `schedule-write-race`.
- S1 Recall grading whole-file write races background card extraction → `schedule-write-race`.
- S3 DirView keeps a stale selection after delete → `dirview-stale-selection`.
- S3 Project critique output (review.md) is invisible → `dirview-stale-selection`.

## J8 — Delete (the headline bug)
- S1 No delete for lessons/reviews/sessions at all → `delete-api` (fs+IPC done; UI pending).
- S1 `deleteCourse("")` would wipe the courses root; `..` escapes → `path-safety` (fixed).
- S2 Deleting leaves zombies in progress.json/schedule.json/index.json → `delete-api`, `progress-pruning`.

## J9 — Navigate / retain mental model
- S2 14 flat views, a generic "Reviews" catch-all → `ia-redesign`, `dissolve-reviews`.
- S3 Collapsed rail badges degrade to one generic dot → `rail-badges`.
- S3 Stale "Reviews" copy in rationales/hints → `copy-pass`.

## Cross-cutting
- S1 Watcher storm: whole-root watch + per-token session writes → full recompute → `watcher-scope` (fixed).
- S1 Quit awaits agent disposal with no timeout → `quit-startup-hang` (fixed).
- S2 Theme/font settings are dead UI → `theme-apply`.
- S2 Toasts reset all timers on every new toast → `toasts-timer`.
- S2 No per-view error boundaries → `error-boundaries`.
- S3 App-wide a11y gaps (labels, dialogs, tablist) → `a11y-pass`.
