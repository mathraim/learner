# Orchestration Synergy Rubric

The thesis of this app (per `README.md`) is that it is not a pile of skills — it is an
**orchestrator** that drives a learner from their current level to world-class on a topic.
A learner who only ever clicks the single "Run this step" button on **Today** should be carried
through a complete, self-reinforcing learning loop, where every artifact one skill produces is
consumed by a later skill. This rubric measures how close the app gets to that ideal.

Each dimension is scored 0–10 against the explicit bands below. The app is "in perfect synergy"
only when **every** dimension is ≥ 9 and the total is ≥ 95/100.

---

## D1 — Loop closure (every skill is reachable from the Today loop) · /10

Does following Today alone exercise the full skill set, or are skills stranded as manual-only?

- **0–3** Several skills (retention, models, critique) are unreachable from Today; they exist only as manual buttons. The loop is teach→verify and stops.
- **4–6** Most skills are in the loop, but ≥1 produced artifact has no consumer (e.g. lessons never seed cards; projects are designed but never built/reviewed).
- **7–8** Every skill appears in the loop; one transition is weak or implicit.
- **9–10** Every skill is reachable from Today in a sensible position, and each is justified by the artifact the previous step produced. No orphans.

## D2 — Artifact feed-forward (outputs become inputs) · /10

Does each step's output materially feed a later step, rather than being a dead-end file?

- **0–3** Files are written and never read by a downstream step.
- **4–6** Some feed-forward (verify reads lesson; drill reads weak-spots) but the retention deck and models graph are never populated by the loop.
- **7–8** Most artifacts feed forward; one chain (e.g. project→critique→weak-spots) is broken.
- **9–10** Lessons seed cards + models; weak-spots bias drills + diagnostics; projects feed critique; critique feeds weak-spots; summaries gate advancement. The graph of producers→consumers is fully connected.

## D3 — Gating integrity (advancement reflects real mastery) · /10

Can the learner advance a rung without actually completing the work that defines mastery?

- **0–3** Advance fires on shallow signals (e.g. a brief existing) and lets the learner skip verification, practice, or application.
- **4–6** Advance requires verification but not application/retention.
- **7–8** Advance requires verify + drill + a designed project, but not a built+reviewed one.
- **9–10** Advance requires the full evidence chain: ≥2 verified lessons, a drill, a built+critiqued project, curated models, and a journaled summary. "Taught ≠ verified ≠ applied" is enforced.

## D4 — Retention loop liveness · /10

Does the spaced-repetition deck actually fill and resurface through normal use?

- **0–3** Nothing in the loop seeds cards; `review-due` can never fire; SR is dead.
- **4–6** Only drills incidentally seed cards; lessons never do; no dedicated extraction step.
- **7–8** Lessons seed cards but the extract action is mislabeled or runs the wrong mode.
- **9–10** Every verified lesson is followed by a dedicated, correctly-wired card-extraction step; the deck fills; `review-due` preempts new content on the right days; the extract action everywhere runs extraction (not a recall session).

## D5 — Context correctness (each run gets the right inputs) · /10

Do orchestrated runs target the correct lesson/rung/paths, with prompts that read the right files?

- **0–3** Steps fire with placeholder ids or wrong paths.
- **4–6** Mostly correct, but some steps use generic context where lesson-specific is available.
- **7–8** Correct ids/paths; a prompt or two reads less context than it should.
- **9–10** Every step resolves the exact lesson id, title, rung slug, and output path; every prompt reads the upstream artifacts it depends on; the skill preamble is always present.

## D6 — UI/agent contract consistency · /10

Does the session-vs-background decision, auto-navigation, and completion bookkeeping stay correct as the loop grows?

- **0–3** New steps break the run-confirmation contract or mis-route session vs background.
- **4–6** Works but a step double-credits or fails to credit completion.
- **7–8** Correct routing and crediting; minor auto-goto rough edges.
- **9–10** Session skills open sessions; extraction/curation run as background; completion is credited exactly once per step; auto-navigation lands on the produced artifact; the "no run without an explicit click" contract holds everywhere.

## D7 — Honesty & no-regression · /10

Are estimates honest, is there no auto-running, and do all existing guarantees still hold?

- **0–3** Introduces auto-running, fabricated progress, or breaks existing tests.
- **4–6** No regressions but adds dishonest estimates or hidden side effects.
- **7–8** Honest and safe; a test gap remains.
- **9–10** No auto-running, honest estimates, all existing tests green, new behavior covered by tests, math-notation rule respected.

## D8 — Resilience (degrades gracefully) · /10

What happens when files are missing, empty, malformed, or steps are skipped?

- **0–3** Missing files crash the plan or strand the learner.
- **4–6** Handles missing files but skipping a step deadlocks the loop.
- **7–8** Skips are recoverable; one edge case (no rungs parsed, agent writes nothing) is rough.
- **9–10** Empty/missing/corrupt files degrade to a sensible step; every step is skippable without deadlock; an idle fallback always exists; out-of-band manual runs are credited.

## D9 — Legibility (the learner understands the plan) · /10

Can the learner see *why* this step, what it will produce, and where they are?

- **0–3** Steps appear without rationale or destination.
- **4–6** Rationale present but generic; no sense of the larger arc.
- **7–8** Clear rationale + estimate + output target; rung ladder shown.
- **9–10** Every step states why-now (referencing the upstream artifact), the honest time cost, the exact output, and the learner's position in the rung/curriculum arc.

## D10 — Completeness of the learning science loop · /10

Does the loop implement the full evidence-based cycle (diagnose → encode → retrieve → space → apply → reflect)?

- **0–3** Only encode (teach) + a single retrieval check.
- **4–6** Diagnose + teach + verify, missing spacing/application/reflection.
- **7–8** Adds spacing and application; reflection is weak.
- **9–10** Diagnose (pre-test) → teach (encode) → read → verify (retrieve under pressure) → extract+space (retention) → curate models (elaboration/transfer) → drill (interleaving) → project+critique (application+feedback) → summarize (reflection) → advance. The full cycle, in order.

---

## Scoring log

| Iteration | D1 | D2 | D3 | D4 | D5 | D6 | D7 | D8 | D9 | D10 | Total | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 0 — baseline (as found) | 4 | 5 | 4 | 3 | 9 | 9 | 9 | 8 | 8 | 6 | **65** | Disjointed: teach→verify chain; retention dead; project never built/reviewed; one lesson/rung. |
| 1 — loop closed | 9 | 9 | 10 | 10 | 9 | 9 | 10 | 9 | 9 | 10 | **94** | Full cycle wired; every skill in the loop; progressive teaching; strict advance. |
| 2 — weak-spots fed back | 9 | 10 | 10 | 10 | 9 | 9 | 10 | 9 | 9 | 10 | **95** | Every dimension ≥9; weak-spots now visible to the planner and biased into drills. |

### What changed across iterations

**0 → 1 (the synergy pass):**
- **Progressive teaching** — Today now teaches lesson after lesson (each as a tight teach → read → verify → retain cycle) until the rung clears the ≥2-verified bar, instead of teaching one lesson and stalling. (D1, D3, D10)
- **Retention loop made live** — every verified lesson is followed by a dedicated, correctly-wired *background* card-extraction step that seeds `schedule.json`, so `review-due` actually fires. The mislabeled "Extract recall prompts" action (which was launching a recall *session*) now extracts cards everywhere. (D4)
- **Model curation in the loop** — once a rung's lessons are all verified, the planner distils them into the models graph. (D1, D2, D10)
- **Project loop closed** — designing a brief is no longer "applied". The plan now forces a non-skippable *build* gate and a non-skippable *critique* of the built artifact, whose findings feed weak-spots. (D2, D3)
- **Stricter advancement** — a rung advances only after verify + drill + model curation + a project that was designed, built, and critiqued. Manual rung override in Course Settings remains the escape hatch (no deadlock). (D3, D8)
- **Feynman surfaced** — the alternative teach-back verifier is now offered on the verify step (it already advances the loop via `verifiedAt`). (D1)

**1 → 2 (last seam):**
- `weak-spots.md` is now read by the planner itself (not just the skill prompts); the drill step states how many open weak spots it's targeting. The artifact graph is fully connected. (D2, D9)
