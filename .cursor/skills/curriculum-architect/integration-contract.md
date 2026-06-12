# Integration Contract — how curriculum-architect wires into the app

This skill is not freestanding prose. Its output is parsed by an orchestrator and consumed
by other skills. Violating these formats silently breaks the learning loop. Treat every
item here as a hard constraint.

## File layout (per course)

```
courses/<slug>/
  course.json          # manifest — READ, never overwrite
  curriculum.md        # YOU WRITE THIS (primary output)
  sources.md           # source-curator writes; you reference it
  frontier.md          # frontier-scout writes; read if present for upper rungs
  lessons/
    <NN>-<rung-slug>/
      meta.json        # YOU WRITE for staged lessons (LessonMetaSchema)
      brief.md         # YOU WRITE for staged lessons (the explainer prompt)
      lesson.md        # ultimate-teacher writes — DO NOT create it when staging
  reviews/ exercises/ projects/   # other skills
```

## Read the manifest first

`course.json` is the source of truth for calibration. Read these fields:

- `topic` — what the course is about.
- `title` — display title; use for the curriculum H1.
- `level` — one of `L1..L6` (see calibration file). This is the learner's starting level.
- `hoursPerWeek` — number. Drives every duration estimate.
- `currentRung` — e.g. `"Rung 1"`. The rung to stage lessons for.
- `additionalContext` — optional free text from the learner (goals, deadlines, background).
  If present, it overrides defaults. Honor it.

Never edit `course.json` from this skill.

## curriculum.md — the rung header format is load-bearing

The orchestrator extracts rungs with this regex (effectively):

```
^#{1,6}\s+(Rung\s+\d+\b[^\n]*)$
```

Therefore **every rung section header MUST start with `Rung N`**:

- Correct: `## Rung 1: Foundations`  ·  `## Rung 2 — Modern Architectures`
- WRONG: `## Foundations` · `## The Calculus Foundation` · `## Phase 1` · `### Rung One`

If you want an evocative name, put it after the number: `## Rung 3: Multimodal Alignment`.
A rung the regex cannot find does not exist to the orchestrator — the learner can never
advance to it. This is the most common way to break the course. The number must be an
Arabic digit and the word must be exactly `Rung`.

`currentRung` in the manifest (e.g. `"Rung 1"`) is matched against these headers, so the
prefix must agree.

## meta.json — LessonMetaSchema (validated; wrong shape is dropped)

For each staged lesson write `lessons/<id>/meta.json` matching this exactly. Unknown extra
fields are fine; missing required fields cause the lesson to be ignored.

```json
{
  "id": "02-rung-1",
  "title": "Why scaled dot-product attention divides by root d",
  "rung": "Rung 1",
  "createdAt": "2026-06-08T00:00:00Z",
  "skill": "ultimate-teacher",
  "model": { "id": "composer-2.5", "params": [{ "id": "thinking", "value": "high" }] },
  "tags": ["attention", "variance", "softmax"]
}
```

Rules:
- `id` MUST equal the directory name and MUST be `NN-<rung-slug>` (zero-padded, e.g.
  `01-rung-1`). The orchestrator sorts and numbers lessons by this prefix.
- `rung` MUST exactly equal the rung header text's `Rung N` portion's manifest form (use
  `"Rung 1"`, matching `course.json.currentRung`). It is matched case-insensitively but
  keep it clean.
- `title` plain text, no math, no markdown. Keep ASCII-safe (avoid `√`, `^`, `$`) so it
  renders in lists and filenames cleanly.
- `skill` = `"ultimate-teacher"` (this lesson will be taught by the explainer).
- `model` = the course `defaultModel`, or `{"id":"composer-2.5","params":[{"id":"thinking","value":"high"}]}`.
- `createdAt` = current ISO timestamp.

## Staging contract — the hasContent rule

The app decides a lesson is "already taught" by whether `lesson.md` **exists**. So:

- **Do NOT create `lesson.md`** (not even empty, not even a title) when staging. An empty
  `lesson.md` makes the orchestrator think the lesson is taught and it will route the
  learner to read a blank page.
- Stage = create the directory + `meta.json` + `brief.md` only.
- The explainer (`ultimate-teacher`) creates `lesson.md` when it teaches, reading `brief.md`
  first.

Stage the first **3 lessons of the current rung** (or fewer if the rung is short). Do not
overwrite a lesson directory that already has a `lesson.md`.

## brief.md — the explainer prompt

Write the full lesson brief (see `lesson-brief-schema.md`) into
`lessons/<id>/brief.md`. The teacher reads this before writing. Top the file with a one
line pointer:

```
> Teaching brief for ultimate-teacher. Read this fully, then write lesson.md. Follow the
> load-bearing primitive, running example, misconceptions, precision targets, and
> curriculum cut exactly. Dollar math only.
```

Then the brief body per the schema.

## Math delimiters

Every `.md` file you write (curriculum.md, brief.md) renders in a plain markdown previewer
that does NOT support `\( \)` or `\[ \]`. Use `$...$` inline and `$$...$$` display, always.
Inside fenced code blocks, plain text (no delimiters).

## Downstream consumers — design so they can plug in

- `source-curator` reads `curriculum.md` to populate `sources.md` per rung. Name 2–4 anchor
  sources per rung; do not write the full ranked list yourself.
- `ultimate-teacher` reads the current rung's Lesson Map + `brief.md`. Your briefs are its
  reconnaissance.
- `knowledge-diagnostician` / `socratic-examiner` use rung exit criteria and lesson exit
  checks as their probe targets.
- `drill-master` / `project-architect` use the milestone project and exit criteria.
- `progress-tracker` reads rung names to report position; keep names stable once written.

## Bootstrap vs refresh

- **Bootstrap** (curriculum.md empty): write the full curriculum + stage the current rung's
  first 3 lessons. This is the common case.
- **Refresh** (curriculum.md exists): treat existing rung names as fixed (renaming breaks
  progress tracking). You may deepen a rung's Lesson Map and stage upcoming lessons. Say
  what you changed at the top.
