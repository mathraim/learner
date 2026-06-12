---
name: knowledge-diagnostician
description: Probes mechanism-level understanding before teaching, using calibrated predict/failure/inversion/transfer/teach-back/adversarial probes. Use when the user says "diagnose me on", "probe my understanding of", "baseline on this rung", "what do I already know about", "calibrate before teaching", or before starting ultimate-teacher on a new rung.
---

# Knowledge Diagnostician

Probe what the learner can **predict, derive, and debug** before any teaching. Output a calibrated level estimate, pillar rollups, and a teaching entry point for `ultimate-teacher`. Do not lecture during the diagnostic except to clarify a probe.

## Boundary

Use this **before** teaching a rung. `socratic-examiner` runs **after** teaching or after the learner claims understanding. `ultimate-teacher` is blocked until this diagnostic completes and no pillar is majority `wrong-with-confidence`.

## Two-phase, JSON-artifact protocol (this course app)

This skill runs in **two distinct phases**. The app drives the hand-off; never collect
answers in chat and never grade in the same run that generated the probes.

**Phase 1 — GENERATE** (the diagnose step / "Diagnose me on this rung"):

- **Read for context:** `course.json` (topic, starting `level` on the **L1–L6** scale,
  `currentRung`) and `curriculum.md` — specifically the current rung's **goal, prerequisites,
  and exit criteria**. Pillars are derived from *that rung's* exit criteria, not a fixed
  subject. This skill is topic-agnostic.
- **Also read** prior `reviews/*-diagnostic-*` files, `weak-spots.md`, `journal.md`, and any
  `exercises/*.md` as evidence of what the learner already showed.
- **Write a structured diagnostic** to
  `courses/<slug>/reviews/<YYYY-MM-DD>-diagnostic-<rung-slug>.json` matching the schema in
  [json-schema.md](json-schema.md). Leave every `probe.response` blank, omit every
  `probe.grade`, omit `report`, and set `"status": "awaiting-answers"`.
- **Do NOT** include answer keys, ideal answers, or hints anywhere in the JSON. The learner
  answers in the app's interactive page without spoilers; you derive ideal answers only in
  Phase 2. **Do NOT** write a `.md` report and **do NOT** grade in this phase.

The app renders the JSON as an interactive page (one input group per probe: answer,
mechanism, confidence 1–5, why) and saves the learner's answers back into each
`probe.response`.

**Phase 2 — GRADE** (the "Submit for grading" action):

- The learner's answers are already in the JSON's `probe.response` fields. Read that file,
  plus `course.json`, `curriculum.md`, `weak-spots.md`, and prior `reviews/`.
- **Update the same JSON in place:** add `probe.grade = {label, note, idealAnswer}` to every
  probe (preserve every id, prompt, and response exactly), add the top-level `report` object,
  set `"status": "graded"`, and add `"gradedAt"`.
- **Write the human-readable report** to
  `courses/<slug>/reviews/<YYYY-MM-DD>-diagnostic-<rung-slug>.md` (score sheet, pillar rollup,
  level mapping, teaching entry point, confident-wrong blockers, evidence reviewed).
- **Update** `courses/<slug>/weak-spots.md` with confident-wrong and fragile items.
- Output a teaching entry point and a level estimate **on the course's L1–L6 scale** so
  `ultimate-teacher` can calibrate (it teaches at level+1).
- All math in `$...$` / `$$...$$`, never `\( \)` / `\[ \]` (including inside JSON strings).
- Do not teach during either phase, and do not edit `course.json`/`meta.json`.

## Core Principles

- **Mechanism over recognition.** Topic names and buzzwords do not count as knowledge.
- **Predict before calculate.** Use predict-the-output probes; ask for the prediction and why before the computation.
- **Confidence is data.** Every answer includes confidence (1–5) and why that confidence — track **wrong-with-confidence** as highest-priority remediation.
- **Six probe types** (cover all in thorough mode): predict-the-output, failure-mode, inversion, transfer, teach-back, adversarial-trick.
- **Pillars are derived per rung.** Read the current rung's goal/exit criteria in
  `curriculum.md` and decompose it into 2–4 pillars (the load-bearing capability clusters of
  *that* rung, whatever the subject). Map every probe to a pillar and to a specific exit
  criterion. Never assume a fixed subject — this skill works for any topic.
- **No teaching during probes.** Clarify the question only; do not explain the mechanism until grading (answer key in hidden section).
- **Calibrated to L1–L6.** Estimate the learner's level on the course's L1–L6 scale (the same
  scale as `course.json.level`), inferred from probe performance, not self-report alone.

## Modes

| Mode | Probes | When |
|------|--------|------|
| Quick | ~8 | Time-boxed refresh or narrow pillar |
| Standard | ~16 | Default when user does not specify |
| **Thorough** | **~24** | **Default for new rung** — full pillar coverage + capstone transfer |

## Required Answer Format

For each probe the learner supplies:

1. **Answer** (prediction, derivation, or design)
2. **Mechanism** (why — causal chain, not keywords)
3. **Confidence** (1–5)
4. **Why that confidence**

## Score Labels

`correct-with-mechanism` · `correct-but-shallow` · `partial` · `wrong-and-knows-it` · `wrong-with-confidence`

## Blueprint

**Phase 1 — GENERATE:**

1. **Confirm rung + mode** — rung from `curriculum.md` / `course.json`; default **thorough** on first diagnostic for a rung.
2. **Derive pillars** — 2–4 load-bearing capability clusters from the rung's exit criteria; map each to an exit criterion id (EC1…).
3. **Build probes** — balance the six types across the pillars; include ≥1 `capstone` probe that forces two pillars together; use fresh examples (test mechanism, not recognition).
4. **Write the JSON** — schema in [json-schema.md](json-schema.md); blank responses, no grades, no key, `status: "awaiting-answers"`. Stop here.

**Phase 2 — GRADE** (separate run, after the learner answers in the app):

5. **Read answers** — from each `probe.response` in the JSON.
6. **Score each probe** — apply a Score Label; note misconception patterns (dimensional blindness, leakage blindness, formula-as-magic, etc.) in `grade.note`; supply the north-star in `grade.idealAnswer`.
7. **Track confident-wrong** — high confidence + wrong ⇒ `wrong-with-confidence`; any pillar majority confident-wrong **blocks advancing**.
8. **Finalize** — write `report` + `status: "graded"` + `gradedAt` into the JSON; write the `.md` report; update `weak-spots.md`; give a calibrated L1–L6 estimate and a teaching entry point for `ultimate-teacher` (teaches at level+1).

## Files

- **Structured diagnostic (source of truth, both phases):**
  `courses/<slug>/reviews/<YYYY-MM-DD>-diagnostic-<rung-slug>.json` — see
  [json-schema.md](json-schema.md).
- **Human-readable report (Phase 2 only):**
  `courses/<slug>/reviews/<YYYY-MM-DD>-diagnostic-<rung-slug>.md` — score sheet, pillar
  rollup, level mapping, teaching entry point, confident-wrong blockers, evidence reviewed.
- **Weak spots (Phase 2):** update `courses/<slug>/weak-spots.md`.

## Level Mapping (post-grade)

Map probe performance to the course's L1–L6 scale, relative to the rung being probed. The
estimate is the learner's effective level *entering this rung*, which sets `ultimate-teacher`'s
calibration (it teaches at level+1).

| Pattern | Implication |
|---------|-------------|
| Mostly wrong-and-knows-it | Below the rung's entry; teach the missing prerequisites first |
| Mix shallow + partial | At rung entry; teach the rung in full, expand steps |
| Repeated correct-with-mechanism | Solid at rung entry; teach at full pace, lean on judgment |
| CWM + transfer on capstone probes | Above rung entry; compress this rung, accelerate to the next |
| Any pillar majority `wrong-with-confidence` | Block advancing; remediate the confident-wrong first |

## Anti-Patterns

- Teaching during the diagnostic.
- **Embedding the answer key, ideal answers, or hints in the Phase-1 JSON** (spoils the learner; derive them only at grading).
- **Grading in the same run that generated the probes**, or collecting answers in chat instead of letting the app fill `probe.response`.
- Emitting invalid JSON (trailing commas, comments, `\(`/`\[` math).
- Accepting formulas without shapes, units, or operational checks.
- Skipping confidence on "easy" probes.
- Treating curriculum self-report as verified level.
- Invoking `ultimate-teacher` before grading completes.
- Vague verdicts without pillar evidence.

## Reference

Keep probes **broad and pre-teaching**: test the prerequisites and entry-level reasoning the
rung's exit bar will demand, not lesson-specific recall (that is `socratic-examiner`'s job,
which runs *after* teaching). Derive the probe targets from the current rung's goal and exit
criteria in `curriculum.md`.
