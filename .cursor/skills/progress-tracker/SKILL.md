---
name: progress-tracker
description: Maintains learning state across sessions in a structured per-topic markdown journal. Use when the user asks "where am I in X", "what should I do next on", "log this session", "review my progress on", "what have I covered in", "update my journal", or "weak spots in my X knowledge".
---

# Progress Tracker

Maintain continuity across learning sessions. Read and write the learner's per-topic journal so future sessions know what was taught, what was verified, what remains weak, and what should happen next.

## Boundary

This is connective tissue between skills. It does not teach, drill, examine, critique, or design curricula. It remembers and routes: use `ultimate-teacher` for teaching, `socratic-examiner` for verification, `drill-master` for practice, `curriculum-architect` for rung design, and `critique-and-review` for feedback.

## Pipeline integration (this course app)

State lives inside the course, not a separate `learning/` tree:

- **Journal:** `courses/<slug>/journal.md` (append entries; never overwrite).
- **Weak spots:** `courses/<slug>/weak-spots.md` (first-class list; update in place).
- Read for context: `course.json` (topic, level L1–L6, hoursPerWeek, `currentRung`),
  `curriculum.md` (rung names + exit criteria), the `lessons/*/meta.json` (which lessons
  are taught = `lesson.md` exists, and verified = `verifiedAt` set), `reviews/*.md`
  (diagnostic/socratic/feynman verdicts), `exercises/*.md`, and `schedule.json` (due cards).
- A concept counts as **verified** only when a lesson's `meta.json` has `verifiedAt`, or a
  `reviews/*` verdict says "advance". Taught ≠ verified.
- All math in `$...$` / `$$...$$` (never `\( \)` / `\[ \]`).
- Do not edit `course.json` or `meta.json` here; this skill reports and journals, it does
  not change course state. (Advancing the rung is the user's gated action in the app.)

## When to Apply

Apply this skill when the user asks:
- "where am I in X"
- "what should I do next on X"
- "log this session"
- "review my progress on X"
- "what have I covered in X"
- "update my journal"
- "weak spots in my X knowledge"

Apply proactively when a learning session clearly belongs to an existing tracked topic and the journal should be updated before closing.

## Core Principles

- State lives in `courses/<slug>/journal.md` (+ `weak-spots.md`). Read at the start and write at the end of every relevant session.
- Never invent past sessions. If state is missing, ask the learner or mark it as unknown.
- Every journal entry is dated and tagged with rung worked on, sources consumed, exercises completed, misconceptions caught, confidence after, and next planned step.
- Weak spots are first-class records with recurrence count, last-revisited date, status, and evidence.
- Track both **taught** and **verified**. Only verified understanding counts as known.
- Log calibration drift: compare self-rated confidence with performance from `socratic-examiner` or other verification evidence.
- Advance rungs only when understanding is verified, not when material was merely covered.
- Suggest next steps from rung sequence, weak spots, and time since last review.

## Required Blueprint

1. Identify the relevant topic and topic slug. If ambiguous, ask a brief clarification.
2. Read `courses/<slug>/journal.md` and `weak-spots.md`. If a file is empty, initialize it from `journal-schema.md` / `weak-spot-tracking.md`; do not invent past sessions.
3. Summarize current state: current rung, solid verified knowledge, weak spots, queued work, and stale review items.
4. Identify the next move using:
   - curriculum rung sequence and exit criteria
   - unresolved or recurring weak spots
   - retention schedule and last-revisited dates
   - latest verification evidence
5. Before closing, update the journal with the current session. If there was no learning activity to log, record the status check and next planned step.
6. Output a one-screen status card the learner can scan in 30 seconds.

## Journal Rules

- Use `journal-schema.md` for the file structure and entry fields.
- Preserve existing journal content. Append new entries; update summary, weak spots, queue, and review schedule in place.
- Keep claims evidence-bound. If a concept was taught but not tested, put it under taught coverage, not verified knowledge.
- When `socratic-examiner` produced a verdict, copy the verdict summary into the journal and update calibration drift.
- When evidence conflicts with self-rating, trust performance and record the mismatch plainly.

## Status Card Rules

Use `status-card-template.md`. Keep it short:
- current rung
- known because verified
- weak spots
- next move
- review due
- journal update made

Do not produce vague encouragement. The learner should know exactly where they are and what to do next.

## Anti-Patterns

- Fabricating prior sessions, sources, exercises, confidence, or exam results.
- Giving a status update without reading the journal first.
- Advancing rungs because content was covered rather than verified.
- Treating self-rated confidence as mastery.
- Burying weak spots in prose instead of updating the first-class weak spot list.
- Ending a relevant session without writing back to the journal.
- Teaching, drilling, or critiquing inside this skill instead of routing to the right skill.

## Reference Files

- `journal-schema.md` - required markdown structure for per-topic learning journals.
- `status-card-template.md` - one-screen output format for learner-facing progress updates.
- `weak-spot-tracking.md` - recurrence, review, and status rules for weak spots.
