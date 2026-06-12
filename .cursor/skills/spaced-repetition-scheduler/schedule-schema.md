# Schedule Schema — `courses/<slug>/schedule.json`

The schedule is **JSON**, validated by the app against `ScheduleSchema`. It is read by the
orchestrator (to count cards due today) and the Spaced Repetition view (to run reviews).
Writing markdown here breaks both. Create it as `{"cards": []}` if missing.

## Top-level

```json
{ "cards": [ <Card>, <Card>, ... ] }
```

## Card object

```json
{
  "id": "card-0001",
  "lessonId": "01-rung-1",
  "type": "cloze",
  "front": "In $\\mathbb{Z}_p^*$, every element's order divides {{c1::$p-1$}}.",
  "back": "$p-1$ (Lagrange's theorem)",
  "interval": 1,
  "due": "2026-06-09T00:00:00Z",
  "lapses": 0,
  "source": {
    "kind": "lesson",
    "lessonId": "01-rung-1",
    "sessionId": "<live agent session id, if any>",
    "runId": "<run id, if any>",
    "skillId": "spaced-repetition-scheduler",
    "createdAt": "2026-06-08T00:00:00Z"
  }
}
```

## Field rules

- `id` — unique string. Use a stable, monotonic scheme like `card-0001`.
- `lessonId` — the lesson this card came from (e.g. `01-rung-1`). Required; if the card is
  not lesson-bound, use the closest lesson or the rung's first lesson id.
- `type` — exactly one of `"cloze" | "free-recall" | "predict" | "explain"`.
  - `cloze`: `front` contains `{{c1::answer}}`; the app blanks it on the front and reveals
    on the back. Keep one cloze per card.
  - `free-recall`: a question whose `front` cannot be answered by recognition; `back` is the
    short checkable answer.
  - `predict`: predict-the-output/behavior for a procedure or mechanism.
  - `explain`: explain-the-mechanism prompt.
- `front` / `back` — markdown strings. Math uses `$...$` / `$$...$$` only (in JSON, escape
  backslashes: `"$\\mathbb{Z}$"`). Never `\( \)` / `\[ \]`.
- `interval` — number of **days** until next review. Stage ladder: `1, 3, 7, 16, 35, 90`.
- `due` — ISO timestamp `YYYY-MM-DDT00:00:00Z`. The orchestrator compares `due.slice(0,10)`
  to today, so the date must be correct.
- `lapses` — number of times this card has been failed (starts at 0; increment on fail).
- `source` — required on every new card. Object:
  - `kind`: `"session" | "lesson" | "manual"`.
  - `lessonId`: origin lesson (optional but preferred).
  - `sessionId`: the live agent session id, when the card came from a session.
  - `runId`: the agent run id, when available.
  - `skillId`: the skill that created the card (e.g. `"spaced-repetition-scheduler"`,
    `"drill-master"`).
  - `createdAt`: ISO timestamp.

## Interval / grading mapping

The app grades cards 1–4 (Again/Hard/Good/Easy) and recomputes `interval`/`due`/`lapses`
itself when reviews happen in the UI. When **you** run a review in chat, apply
`interval-rules.md` and write the resulting `interval`, `due`, and `lapses` back. On a fail,
increment `lapses`, reset `interval` to a lower stage, and (optionally) add a varied retry
card in the same session.

## Status (computed, not stored)

Report these in chat by scanning the card list; they are not persisted fields:
- Due today: `due` date ≤ today.
- Due this week: `due` within 7 days.
- Mastered: `interval` ≥ 35 and last two reviews successful.
- Leaking: failed/partial twice in the last three reviews, or overdue by > one interval.
