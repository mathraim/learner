# Journal Schema

Store the journal inside the course:

```text
courses/<slug>/journal.md
```

(The weak-spots list lives in its own file, `courses/<slug>/weak-spots.md`; see
`weak-spot-tracking.md`.) Use this structure. Preserve headings so future sessions can
update the file reliably. All math uses `$...$` / `$$...$$`.

```markdown
# <Topic> Learning Journal

## Topic State

- **Current rung:** <name or unknown>
- **Rung exit criteria:** <criteria or unknown>
- **Last session:** <YYYY-MM-DD or none>
- **Last verification:** <YYYY-MM-DD or none>
- **Overall status:** <one sentence>

## Verified Knowledge

Concepts count here only when the learner has demonstrated mechanism-level understanding through Socratic answers, exercises, teach-back, implementation, proof, or debugging.

- <concept> — verified by <evidence>, <YYYY-MM-DD>

## Taught Coverage

Material that has been explained or read but not yet verified.

- <concept/source> — taught via <skill/source>, <YYYY-MM-DD>

## Weak Spots

A short pointer/summary only. The canonical, first-class weak-spot list lives in
`courses/<slug>/weak-spots.md` using the format in `weak-spot-tracking.md`; keep it in sync.

## Queue

- **Next planned step:** <specific action>
- **Blocked by:** <missing prerequisite or none>
- **Later:** <deferred items>

## Review Schedule

- <concept or weak spot> — due <YYYY-MM-DD>, interval <duration>, reason <retention/weakness/calibration>

## Calibration Drift

- <YYYY-MM-DD> — self-rated confidence <1-5>; performance <mastered/fragile/gap/confusion>; drift <none/overconfident/underconfident>; evidence <brief>

## Session Log

### <YYYY-MM-DD> — <short session title>

- **Rung worked on:** <rung or unknown>
- **Sources consumed:** <sources or none>
- **Exercises completed:** <exercises or none>
- **Taught:** <concepts covered>
- **Verified:** <concepts proven by evidence; none if untested>
- **Misconceptions caught:** <misconceptions or none>
- **Weak spots updated:** <ids/names or none>
- **Confidence after:** <self-rating 1-5 or unknown>
- **Calibration note:** <match/mismatch/unknown>
- **Next planned step:** <specific action>
```

## Missing State

If a journal does not exist or fields are missing:

- Ask for the smallest useful baseline: topic, current rung if known, last thing covered, and any known weak spots.
- If the learner does not know, write `unknown`; do not infer.
- Create the journal and log that baseline state was missing.
