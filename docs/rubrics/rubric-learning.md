# Rubric — Learning (diagnose, orchestrator, sessions, retention, full cycle)

Perfect = every dimension 10/10. Baseline from the 2026-06-09 audit.

## E. Diagnose

| # | Dimension | Hard bar (10/10) | Kill criterion | Baseline |
|---|-----------|------------------|----------------|----------|
| E1 | Interactivity | Diagnosing is conversational/inline with live per-probe feedback, not a static form on a separate page. | Diagnose is a plain form the user must hunt for. | 5 |
| E2 | No data loss | Re-running generation never overwrites in-progress answers; an answered diagnostic is protected/versioned. | Clicking Run again wipes typed answers. | 2 |
| E3 | Correct in-flight scoping | The editor lock keys off THIS diagnostic's run/rung, not any diagnostician run anywhere. | An unrelated run locks the editor. | 3 |
| E4 | Clear state machine | Step flips generate → answer → grade → graded with obvious affordances at each stage. | User can't tell what to do after generation. | 5 |
| E5 | Feeds teaching | Diagnostic result demonstrably sets the teaching entry point and seeds weak spots. | Result is decorative. | 8 |

## F. Orchestrator / "what's next" loop

| # | Dimension | Hard bar (10/10) | Hard kill | Baseline |
|---|-----------|------------------|-----------|----------|
| F1 | Loop closure | Every skill is reachable as a next step; the full cycle (diagnose→teach→read→verify→retain→models→drill→project→build→critique→advance) closes. | A phase is unreachable. | 9 |
| F2 | Never dead-ends | Always a meaningful current step or an honest, dismissible "all caught up". | Empty/null current with no recovery. | 6 |
| F3 | Legibility | Each step shows why-now, time cost, expected output, and a one-click start; next 2–3 steps visible. | User can't tell why a step is surfaced. | 8 |
| F4 | Honest gating | Advancement requires real mastery signals (verifiedAt, built+critiqued), not session-close. | A bailed session credits a step. | 6 |
| F5 | Weak-spot/SRS aware | Due cards and open weak spots reprioritize the queue. | Due cards ignored on Today. | 8 |
| F6 | Run contract preserved | No agent runs without an explicit Run click; orchestrator only chooses which to surface. | Silent auto-run. | 10 |
| F7 | Skip/snooze safe | Skip-with-reason never deadlocks the loop. | Skipping a step strands the rung. | 8 |

## G. Sessions & streaming

| # | Dimension | Hard bar (10/10) | Hard kill | Baseline |
|---|-----------|------------------|-----------|----------|
| G1 | Continuity | Open panes persist across restarts; a past session can be truly resumed (transcript replayed + same agent). | Every reopen starts a brand-new empty session. | 2 |
| G2 | Progress feedback | A real progress indicator (bar + thinking/elapsed/tokens) during every response, incl. background runs. | Only a generic spinner / nothing. | 3 |
| G3 | Queue transparency | A send queued behind another run shows a "queued" state. | Queued send looks frozen. | 1 |
| G4 | Recoverability | Stuck runs have a watchdog + Stop + clear recovery; no permanent disabled input. | Input disabled forever on a missing `ended`. | 3 |
| G5 | Multi-pane clarity | Tabs disambiguate skill + lesson/title; valid tablist semantics. | Two same-skill panes are indistinguishable. | 5 |
| G6 | Honest persistence | Every turn is durably saved; closing/quitting never loses turns. | Last turns lost on quit. | 4 |

## H. Retention / SRS

| # | Dimension | Hard bar (10/10) | Hard kill | Baseline |
|---|-----------|------------------|-----------|----------|
| H1 | Active recall | Typed-recall with AI grading + manual fallback; schedule from first attempt. | Reveal-only, no recall. | 9 |
| H2 | Consistent due logic | One "due" definition shared by rail, banner, and queue. | Counts disagree across UI. | 6 |
| H3 | Card lifecycle | Edit/suspend/delete/undo, all persisted safely; no cross-course undo corruption. | Undo corrupts another course. | 6 |
| H4 | Seeding | Verified lessons mint cards so the deck is never permanently empty. | Deck never fills from normal use. | 9 |
| H5 | Forecast/insight | Card-load forecast + source links are accurate. | Forecast misleads. | 8 |

## I. Full learning-science cycle (integration)

| # | Dimension | Hard bar (10/10) | Hard kill | Baseline |
|---|-----------|------------------|-----------|----------|
| I1 | Feed-forward | Each artifact (diagnostic, lessons, weak-spots, models) is a real input downstream, surfaced in UI. | A producer has no consumer. | 9 |
| I2 | Honest metrics | Time/streak/activity metrics reflect real signals, not fabricated counts×6 or file mtimes. | "min today" is invented. | 3 |
| I3 | Reflection | Progress/journal/weak-spots are actionable (linked to drills), not inert prose. | Weak spots are decorative. | 6 |
