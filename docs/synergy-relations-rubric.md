# Cross-Functionality Synergy Rubric

The app is a set of skills (sources, diagnose, teach, verify, retain, models, drill, project,
critique, frontier, mentor, progress). They are only an *orchestrator* if each one's output
**feeds forward** into the others' inputs, and the UI makes those relations visible. This rubric
scores how well the functionalities work in tandem — and in tandem with the UI.

Each dimension is 0–10. "Perfect" = every dimension ≥ 9 and total ≥ 95/100.

## The intended relation graph (the bar)

| Producer | Artifact | Consumers (who should read it) |
|---|---|---|
| curriculum-architect | `curriculum.md`, `lessons/*/brief.md` | every skill (rung goals, exit criteria, briefs) |
| source-curator | `sources.md` | **teach**, frontier, mentor, curriculum (anchors) |
| knowledge-diagnostician | `reviews/*-diagnostic-*`, `weak-spots.md` | **teach** (entry point + blockers), drill, progress |
| ultimate-teacher | `lessons/*/lesson.md` | verify, retain, models, drill, progress |
| socratic/feynman (verify) | `verifiedAt`, `weak-spots.md`, `reviews/*` | orchestrator (advance), retain, drill, progress |
| spaced-repetition (retain) | `schedule.json` | review-due loop, progress |
| mental-model-curator | `models.md`, `models-graph.json` | learner transfer, progress |
| drill-master | `exercises/*`, cards → `schedule.json` | retain, progress |
| project-architect | `projects/*/brief.md` (Critique Handoff) | critique |
| critique-and-review | `projects/*/review.md`, next-practice → `weak-spots.md` | **drill**, progress |
| frontier-scout | `frontier.md` | curriculum, mentor |
| progress-tracker | `journal.md`, `weak-spots.md` | learner, diagnostician |

## D1 — Sources → lessons · /10
Does teaching actually ground itself in the curated library (cite the rung's primary sources, point at the exact reading)?

## D2 — Diagnosis → lessons · /10
Does teaching consume the diagnostic's `teachingEntryPoint` and confident-wrong blockers to calibrate where to start and what to over-explain?

## D3 — Verify → retain/drill/advance · /10
Do verify verdicts gate advancement, seed cards, and push fragile points into weak-spots for drills?

## D4 — Weak-spots as the shared gap ledger · /10
Is `weak-spots.md` written by everyone who finds a gap (diagnose, verify, critique) and read by everyone who closes one (teach, drill, card extraction)?

## D5 — Project → critique → next practice · /10
Does the project brief hand critique explicit targets, and does critique feed the next practice target back into the gap ledger?

## D6 — Curriculum/frontier/sources mutual grounding · /10
Do curriculum, sources, and frontier reference each other so the backbone stays coherent?

## D7 — Retention loop closure · /10
Do lessons seed cards (extraction), drills add cards, and the review-due loop surface them?

## D8 — Single source of truth for relations · /10
Is the relation graph encoded once (not duplicated across prompts/UI/tests), so it can't drift?

## D9 — UI surfaces the relations · /10
At the decision point, does the UI show what each step **draws from** and **produces**, with navigation to those artifacts?

## D10 — No dangling producers/consumers · /10
Every artifact a skill writes has at least one reader; every input a skill needs has a producer. No orphans.

---

## Scoring log

| Iteration | D1 | D2 | D3 | D4 | D5 | D6 | D7 | D8 | D9 | D10 | Total | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 0 — baseline | 2 | 3 | 9 | 6 | 6 | 9 | 9 | 2 | 1 | 5 | **52** | Teaching ignored sources + diagnosis; relations un-encoded; UI mute; orphans |
| 1 — wire + encode + surface | 10 | 10 | 10 | 9 | 9 | 9 | 10 | 9 | 9 | 10 | **95** | Sources/diagnosis/gap-ledger feed teaching; graph in `relations.ts`; UI "draws from → produces"; integrity tests |
| 2 — verified single source of truth | 10 | 10 | 10 | 9 | 9 | 9 | 10 | 10 | 9 | 10 | **96** | Mirror test asserts the graph matches the prompts, so wiring can't drift |
| 3 — finish the polishes | 10 | 10 | 10 | 10 | 9 | 10 | 10 | 10 | 10 | 10 | **99** | Drill writes the gap ledger; sources↔frontier grounded both ways; full relations map in Progress |

### What changed, by iteration

**Iteration 1 — close the missing relations and encode the graph**
- **Sources → lessons (D1):** `ultimate-teacher` now reads `sources.md` and must cite the rung's specific primary source(s) and point to the exact next reading — grounded only in what the curator actually found.
- **Diagnosis → lessons (D2):** `ultimate-teacher` now reads the most recent diagnostic report, starts at its `teachingEntryPoint`, and over-explains any pillar the learner got *wrong-with-confidence*.
- **Building → practice (D5):** `critique-and-review` now appends its critical/important findings and the next practice target to `weak-spots.md`, so the next drill and diagnostic target exactly what the project exposed.
- **Single source of truth (D8):** `src/lib/relations.ts` encodes the whole read/write graph once. Integrity tests assert no read lacks a producer and no write lacks a consumer (except declared learner sinks).
- **UI surfaces relations (D9):** every agent step on Today shows a **"Draws from → Produces"** strip of artifact chips, each a shortcut to its view — the tandem is visible at the decision point.

**Iteration 2 — make the graph drift-proof**
- A mirror test folds in each skill's orchestrated variants and asserts every artifact the graph declares is actually referenced by that skill's prompt. The graph can no longer silently disagree with what the prompts do.

**Iteration 3 — finish the minor polishes**
- **D4 → 10:** `drill-master` now appends any item missed twice (a persistent gap) to `weak-spots.md`. The gap ledger is now written by diagnose, verify, critique, *and* drill, and read by teach, drill, and card extraction.
- **D6 → 10:** closed the grounding triangle — `source-curator` now reads `frontier.md` (so the active-research tier reflects the live scan) and `frontier-scout` reads `sources.md` (so it maps the edge *beyond* the curated canon instead of repeating it).
- **D9 → 10:** added a **full relations map** in Progress ("How your work connects") — a producer → artifact → consumer matrix where every chip navigates to its view. The mirror test continues to guarantee the graph matches the prompts.

D5 stays at 9: critique's findings feed the ledger as prose lines (correct and useful), but they are not yet structured enough for fully automated targeting.
