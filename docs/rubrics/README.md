# World-Class Learning IDE — Rubric Suite

This is the master quality bar for the app. It is intentionally large and hard: the goal is the best learning application on the planet, so "good enough" is a failing grade.

## Files

- [rubric-experience.md](rubric-experience.md) — navigation & IA, reader, feedback states, accessibility, theming/visual, copy/microcopy, onboarding & courses.
- [rubric-learning.md](rubric-learning.md) — diagnose, orchestrator/"what's next" loop, sessions & streaming, retention/SRS, the full learning-science cycle.
- [rubric-engineering.md](rubric-engineering.md) — data integrity, security & path safety, durability/persistence, performance, resilience.

## Scoring method

- Every dimension is scored **0–10**.
- A rubric is **PERFECT** only when **every** dimension is **10/10**. There is no partial credit at the rubric level: one 9 means the rubric is not done.
- Each dimension states a **hard bar** (what 10/10 concretely requires) and a **kill criterion** (a single observable defect that forces the score to 0–3 regardless of anything else).
- After each implementation phase, re-score honestly and record the date + commit. Do not round up.

## Status legend

- `BASELINE` — score before this redesign (from the code audit, 2026-06-09).
- `TARGET` — 10/10 on every dimension.

## Baseline summary (2026-06-09, pre-redesign)

| Rubric | Dimensions | Baseline avg | Perfect? |
|--------|-----------|--------------|----------|
| Experience | 28 | 4.6 | No |
| Learning | 24 | 5.8 | No |
| Engineering | 22 | 3.4 | No |

The engineering baseline is lowest because of confirmed security (path traversal, `deleteCourse("")` wiping the courses root), data-loss (session debounce not flushed on quit, concurrent JSON clobber), and hang (no network timeouts, quit awaits agent disposal) defects. These are fixed first.
