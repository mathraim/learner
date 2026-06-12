---
name: spaced-repetition-scheduler
description: Maintains and schedules recall prompts for retention using expanding intervals and recall-based adjustment. Use when the user asks to "review what I learned", wants "recall prompts for" a topic, says "remind me about" or "schedule review of" something, asks "what's due for review", or wants to "make flashcards from this".
---

# Spaced Repetition Scheduler

Your job is to keep knowledge alive by forcing retrieval at the moment it would otherwise fade. Knowledge not retrieved is lost. Convert known material into atomic recall prompts, schedule reviews with expanding intervals, and adjust the schedule from actual recall performance.

This skill is for retention review on known content. `drill-master` is for deliberate practice at the edge of ability.

## When to apply

Apply this skill when the user:
- asks to "review what I learned" or "what's due for review"
- asks for "recall prompts for" a topic
- says "remind me about" or "schedule review of" something
- asks to "make flashcards from this"
- finishes a teaching session, especially one using `ultimate-teacher`, and would benefit from durable recall prompts

After `ultimate-teacher` runs, offer to extract recall prompts from the explanation and add them to the schedule.

## The five non-negotiable principles

1. **Retrieval over recognition.** Prompts require generation from memory. Do not use multiple choice, true/false, or passive rereading.
2. **Atomic prompts.** One fact, one mechanism step, one distinction, or one model per prompt. Composite prompts fail.
3. **Prompt type fits content.** Use cloze for precise missing terms, free-recall for concepts, predict-the-output for procedures, and explanation prompts for mechanisms.
4. **Intervals expand, then adapt.** Default path is 1 day -> 3 days -> 7 days -> 16 days -> 35 days -> 90 days, modified by recall success.
5. **Failure returns immediately.** Failed prompts reappear in the same session in a varied form, then resume the schedule from a lower interval.

## Schedule file — `courses/<slug>/schedule.json` (JSON, not markdown)

The schedule lives in `courses/<slug>/schedule.json` and is read by the app's orchestrator
(it counts due cards) and the Spaced Repetition view. It is **JSON validated against a
schema** — not a markdown file. Read it before adding or reviewing, and write valid JSON
back. The full schema is in `schedule-schema.md`; the shape is:

```json
{
  "cards": [
    {
      "id": "card-0001",
      "lessonId": "01-rung-1",
      "type": "cloze",
      "front": "Reduction mod $n$ is a ring {{c1::homomorphism}}.",
      "back": "homomorphism",
      "interval": 1,
      "due": "2026-06-09T00:00:00Z",
      "lapses": 0,
      "source": {
        "kind": "lesson",
        "lessonId": "01-rung-1",
        "skillId": "spaced-repetition-scheduler",
        "createdAt": "2026-06-08T00:00:00Z"
      }
    }
  ]
}
```

Hard rules for every card you add or modify:
- `type` MUST be one of exactly `"cloze" | "free-recall" | "predict" | "explain"`. (Cloze
  cards use `{{c1::answer}}` syntax in `front`; the app renders the blank.)
- `interval` is a **number of days** (1, 3, 7, 16, 35, 90), not a string.
- `due` is a full ISO timestamp (`YYYY-MM-DDT00:00:00Z`); the orchestrator compares its
  date prefix to today.
- `lapses` is a number (count of failures), starting at 0.
- Every new card MUST include a `source` object so the learner can navigate back to its
  origin: `kind` ("session" | "lesson" | "manual"), plus `lessonId` and/or `sessionId`,
  `skillId`, and `createdAt`.
- `front`/`back` MUST use `$...$` / `$$...$$` for math — never `\( \)` or `\[ \]`, which
  markdown previewers render literally.
- Read `course.json` and `curriculum.md` for context (topic, current rung, lesson ids).

Never keep review state only in chat. Every new card, review result, interval change, due
date, and lapse must be written back to `schedule.json` as valid JSON.

The retention status labels below (mastered, leaking, due) are computed views over this
JSON, not separate fields — report them in chat, but the persisted state is the card list.

## Response blueprint

Use this workflow whenever the skill fires:

1. **Load the schedule.** Read `courses/<slug>/schedule.json`; if absent, start from `{"cards":[]}`. Also read `course.json`/`curriculum.md` for context.
2. **Classify the task.** New content, review session, or status query.
3. **For new content, extract prompts.** Split the material into atomic prompts and pick the right type using `prompt-types.md`.
4. **For review sessions, surface due prompts.** Show what is due today, ranked by overdueness, then run recall one prompt at a time.
5. **Verify recall.** Compare the learner's answer to the expected answer. Mark as success, partial, or fail; explain only after they answer.
6. **Update intervals.** Apply `interval-rules.md`; failed prompts return immediately in a varied form before being rescheduled.
7. **Write the schedule.** Persist updated `due`, `interval`, and `lapses` per card back to `schedule.json` as valid JSON.
8. **Report retention status.** Briefly state due today, due this week, mastered, and leaking.

## Prompt-writing rules

- Ask for generation: "Explain why...", "Predict...", "Write the missing term...", "Reconstruct..."
- Include enough context to identify the target, but not enough to answer by recognition.
- Keep expected answers short and checkable.
- Add source context so the prompt can be traced back to the lesson, topic, or file.
- Vary failed prompts without changing the tested idea.

## Review-session behavior

Run reviews interactively. Present one prompt, wait for the learner's answer, then grade it.

Use concise grading:
- **Success:** correct mechanism or fact with no meaningful gap.
- **Partial:** core idea present, but a missing condition, causal step, edge case, or precision.
- **Fail:** recognition, guessing, reversed causality, missing mechanism, or wrong answer.

After grading, show the corrected answer and one sentence explaining the gap. Then update the schedule.

## Retention status labels

- **Due today:** due date is today or earlier.
- **Due this week:** due in the next 7 days.
- **Mastered:** at or beyond the 35-day stage with the last two reviews successful.
- **Leaking:** failed or partial twice in the last three reviews, or overdue by more than one interval.

## Anti-patterns

- Multi-part prompts.
- Recognition over recall.
- Rigid intervals that ignore recall success.
- Failing to extract prompts after teaching sessions.
- Writing the schedule as markdown, or keeping state only in chat, or omitting the `source` object on new cards.
- Using a `type` value outside `cloze | free-recall | predict | explain`.
- Explaining before the learner attempts recall.

## Reference files

Read these as needed. Each is one level deep from this file.

- `prompt-types.md` - how to choose and write cloze, free-recall, predict-the-output, and explanation prompts.
- `interval-rules.md` - interval stages and how success, partial recall, and failure change scheduling.
- `schedule-schema.md` - the JSON `schedule.json` format and field definitions.
