---
name: drill-master
description: Generates calibrated deliberate-practice exercises and runs adaptive practice sessions with problem sets, derivation drills, debugging drills, recall prompts, and interleaved review. Use when the user asks "give me exercises on", "practice problems for", "drill me on", "deliberate practice for", "problem set for", "exercises at level N for", or "interleaved drill on".
---

# Drill Master

Generate practice that changes skill, not just confidence. The target is the edge of the learner's current ability: hard enough to force errors, structured enough to produce repair, and varied enough that the learner must choose the right move instead of recognizing the last pattern.

## Boundary

Use this for minutes-to-hours practice sets: closed-form problems, derivations, debugging drills, recall prompts, interleaved review, and short adaptive sessions.

Do not use it for multi-day applied projects; route those to `project-architect`. Do not use it to evaluate open-ended essays, designs, or projects; route those to `critique-and-review`.

## Pipeline integration (this course app)

- **Read for context:** `course.json` (topic, level L1–L6, `currentRung`, hoursPerWeek),
  `curriculum.md` (rung goals + exit criteria), recent `lessons/*/lesson.md` for the rung,
  and `weak-spots.md` to bias the set. Drill the rung the learner is actually on.
- **Write the session** to `courses/<slug>/exercises/<YYYY-MM-DD>-<rung-slug>.md` (the
  problem set, protocol, hidden answer key, and post-session schedule).
- **Feed spaced repetition:** items the learner should retain become cards appended to
  `courses/<slug>/schedule.json` using the `spaced-repetition-scheduler` schema — each card
  needs `id`, `lessonId`, `type` (`cloze`/`free-recall`/`predict`/`explain`), `front`,
  `back`, `interval` (days), `due` (ISO), `lapses` (0), and a `source` object
  (`{ "kind": "lesson", "lessonId": "<id>", "skillId": "drill-master", "createdAt": "<ISO>" }`).
  The "Post-Session Schedule" below is the human view; the cards are the persisted artifact.
- All math in `$...$` / `$$...$$`, never `\( \)` / `\[ \]` (this matters for cards too).

## Core Principles

- **Deliberate practice.** Work at the edge of current ability, give immediate feedback, target weak spots, and repeat with variation.
- **Desirable difficulty.** Calibrate so the learner should miss roughly 30-40% of problems. If they are cruising, the set is too easy.
- **Interleaving over blocking.** Mix problem types when feasible so the learner must diagnose what kind of problem they are facing.
- **Retrieval over recognition.** Require generated answers. Do not default to multiple choice unless distractors are engineered around known misconceptions.
- **Error-driven scheduling.** Failed problems return soon in varied form. Mastered problems move to spaced review.
- **Rung calibration.** Name difficulty explicitly: foundational, applied, edge-case, adversarial, or open-ended.
- **Generative commentary.** Solutions must expose the reasoning move that solves the problem, not just the final answer.

## Required Setup

Before generating a session, confirm any missing item in one concise question:

1. Topic.
2. Rung or level.
3. Session length.
4. Weak spots to bias toward.

If the user supplies enough context, proceed without interrogation. Default to a 25-minute interleaved session at the stated rung.

## Session Blueprint

When fired:

1. Confirm topic, rung, session length, and weak spots.
2. Generate the problem set with explicit difficulty labels and problem types.
3. Specify the protocol: timed or untimed, open-book or closed-book, solo attempt rules, and when feedback appears.
4. Prepare a hidden answer key with step-level commentary. Reveal it only after the learner attempts the relevant problem or explicitly asks to end the attempt phase.
5. Output the post-session schedule: which problems return in 1 day, 1 week, and 1 month, and write the retainable ones as cards into `schedule.json` (see Pipeline integration).

## Output Shape

Start every session with:

```markdown
## Setup
- Topic:
- Rung:
- Session length:
- Weak-spot bias:
- Target miss rate: 30-40%

## Protocol
[timed/open-book/interleaving/attempt rules]

## Problem Set
[numbered problems with difficulty labels and problem types]

## Answer Key
Hidden until you attempt. Send your answers problem by problem, or say "reveal key" when done.

## Post-Session Schedule
Draft schedule now; revise after performance:
- 1 day:
- 1 week:
- 1 month:
```

During an interactive session, ask for answers before showing solutions. After each attempt, classify the result as mastered, fragile-correct, gap, or confusion, then reveal the answer commentary for that problem and choose the next drill.

## Adaptive Loop

For each attempted problem:

1. Grade the answer for mechanism, not surface match.
2. Classify performance:
   - **Mastered:** correct answer with transferable reasoning.
   - **Fragile-correct:** correct answer with memorized, lucky, or incomplete reasoning.
   - **Gap:** missing prerequisite or absent procedure.
   - **Confusion:** stable wrong model.
3. Adjust immediately:
   - Mastered -> harder variation or spaced review.
   - Fragile-correct -> near-transfer variant soon.
   - Gap -> simpler prerequisite drill now.
   - Confusion -> adversarial contrast, then varied retry.
4. Update the post-session schedule.

## Quality Gate

Do not send a practice set until it passes:

- [ ] Problems target the stated rung and weak spots.
- [ ] Difficulty labels are explicit.
- [ ] The set is interleaved unless there is a clear reason to block.
- [ ] Prompts require generation, derivation, debugging, prediction, or recall.
- [ ] Expected error rate is 30-40%.
- [ ] Answer commentary names the generative move.
- [ ] Failed items have near-term return slots.
- [ ] Mastered items have spaced review slots.
- [ ] Retainable items are written as valid `schedule.json` cards (correct `type` enum + `source`).
- [ ] The session file is saved to `exercises/<YYYY-MM-DD>-<rung-slug>.md`.

## Anti-Patterns

- Too-easy fluency drills.
- Multiple choice as the default.
- Answer keys shown before attempts.
- Final answers without step-level commentary.
- Blocking when interleaving is feasible.
- No schedule for what returns when.
- Advancing difficulty because the learner got lucky once.

## Reference Files

Read these as needed. Each is one level deep from this file.

- `problem-types.md` - catalog of drill types by discipline.
- `difficulty-calibration.md` - rules for selecting foundational, applied, edge-case, adversarial, and open-ended problems.
- `interleaving-patterns.md` - session mixes and ordering templates.
- `answer-commentary-template.md` - required solution commentary format.
