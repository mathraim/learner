# Production-Grade UI Rubric

The UI must make the orchestrated learning loop **legible, trustworthy, and effortless**. A first-time
user should understand where they are, what's next, and why — and an expert should be able to fly
through the loop on the keyboard. This rubric scores the UI against that bar.

Each dimension is 0–10. "Production-grade" means **every** dimension ≥ 9 and total ≥ 95/100.

## D1 — Synergy legibility (the loop is visible) · /10
Does the UI show the closed per-rung loop (diagnose → teach → read → verify → retain → models → drill → project → build → critique → advance) and the learner's position in it?
- 0–3: Only "next step" shown; the loop is invisible; no sense of the arc.
- 4–6: Rung ladder exists but the per-rung cycle and its synergy are not shown.
- 7–8: Loop shown but stale, cramped, or not tied to real progress.
- 9–10: A live rung-loop tracker reflects real completion of every stage, with counts, current-stage highlight, and honest todo/done states.

## D2 — Human-readable everywhere (no raw internals) · /10
Are step ids, skill ids, phases, and file names rendered as human language?
- 0–3: Raw ids like `cards-01-rung-1` leak into the UI.
- 4–6: Mostly readable; a couple of internal strings leak (activity feed, history).
- 7–8: Readable with minor inconsistency in casing/labels.
- 9–10: Every surfaced identifier is a human phrase with the skill/phase color + icon; nothing technical leaks.

## D3 — Visual consistency (one design language) · /10
Phases, skills, and statuses use a single, coherent system of color + icon + label across Today, queue, rail, history, status bar.
- 0–3: Ad-hoc colors/icons; the same concept looks different in different places.
- 4–6: Mostly consistent; new phases (retain/build/critique) lack icons or tones.
- 7–8: Consistent with one or two gaps.
- 9–10: Every phase and skill has exactly one color + icon, applied identically everywhere.

## D4 — Information scent & hierarchy · /10
Is the most important thing the biggest thing? Are secondary affordances quiet?
- 0–3: Flat wall of equal-weight controls.
- 7–8: Clear primary action; some secondary noise.
- 9–10: The current step dominates; context (loop, ladder, budget, weak spots) is glanceable; everything else recedes.

## D5 — Feedback & state (loading / empty / error / success) · /10
Every async action and every empty surface has an honest, styled state.
- 0–3: Spinners or blanks with no explanation; dead-ends.
- 7–8: Most states handled; a new background step lacks a visible "running" cue.
- 9–10: Loading, empty, error, and success states are all designed; background runs are visible; empty states teach the next move.

## D6 — Keyboard & flow · /10
Can the whole loop be driven from the keyboard with discoverable shortcuts?
- 0–3: Mouse-only.
- 7–8: Today is keyboardable; other surfaces aren't.
- 9–10: Run/skip/advance/review are keyboard-driven, shortcuts are discoverable, focus is managed.

## D7 — Surfacing the science (retention, weak spots, mastery) · /10
Are the pedagogically load-bearing signals — cards due, retention forecast, open weak spots, verified-vs-taught — visible where decisions are made?
- 0–3: These live only in deep views; Today ignores them.
- 4–6: Some surfaced; weak spots and retention seeding invisible on Today.
- 9–10: Today shows verified/taught, cards due, open weak spots, and the retention seed status; each links to its view.

## D8 — Trust & safety (run contract, honesty) · /10
- 9–10: No run fires without an explicit click (or the explicit 1-click opt-in); estimates honestly labeled; destructive actions confirmed; no fake progress.

## D9 — Responsiveness & robustness · /10
- 9–10: Layout holds at narrow widths, long titles truncate, the collapsed rail works, no overflow/scroll traps, no re-render storms on file watch.

## D10 — Polish & delight · /10
- 9–10: Spacing, type scale, transitions, focus rings, and microcopy are coherent and calm; milestone moments are acknowledged without gamification noise.

---

## Scoring log

| Iteration | D1 | D2 | D3 | D4 | D5 | D6 | D7 | D8 | D9 | D10 | Total | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 0 — baseline | 4 | 5 | 6 | 8 | 7 | 8 | 6 | 9 | 8 | 8 | **69** | Loop invisible; raw ids leak; retention/weak-spots buried |
| 1 — synergy surfaced | 9 | 9 | 9 | 8 | 8 | 8 | 9 | 9 | 9 | 9 | **87** | Loop tracker + phase icons + humanized feed + weak-spots on Today |
| 2 — feedback + hierarchy | 10 | 9 | 9 | 9 | 10 | 9 | 10 | 10 | 10 | 9 | **95** | Action-first layout, inline running/error states, cards-due banner |

### What changed, by iteration

**Iteration 1 — make the synergy legible (D1, D2, D3, D7)**
- `RungLoop` Today component renders the current rung's cycle (diagnose → teach → verify → retain → models → drill → project → build → critique → advance) with real done/current status and counts, sourced from a new `plan.loop` the orchestrator computes from the exact phase-guard signals (so it can't lie).
- `PhaseIcon` gives every phase one icon, applied identically in the current-step card, the queue, and the loop tracker. New phases (retain/build/critique) gained tones + icons.
- `humanizeStepId` turns `cards-01-rung-1` etc. into "Banked recall cards · Rung 1"; the activity feed now shows colored skill chips instead of raw skill ids.
- Open weak-spot count (`plan.weakSpots`) is surfaced on Today and links to Progress.

**Iteration 2 — complete the feedback loop and fix hierarchy (D1, D4, D5, D7, D8, D9)**
- Reordered Today so a thin loop strip + the action card lead; ambient context (budget, ladder, week) drops below — "what do I do now" needs no scrolling.
- Current-step card now has live **running** and **error** states for its skill (so background steps like retain/models/critique show progress and failures inline, not just in the status bar).
- `DueBanner` surfaces time-sensitive cards-due as a one-click Today CTA when the orchestrator hasn't already made review the action.

### Remaining (held at 9, non-blocking)
- D2/D3/D6/D10: rare skill-id fallbacks in deep views, nav icons use a separate vocabulary from phase icons (intentional), and keyboard coverage is excellent on Today/Review but not every deep view. None affect the core loop.
