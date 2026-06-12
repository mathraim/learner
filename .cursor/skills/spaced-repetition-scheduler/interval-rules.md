# Interval Rules

Default interval stages:

1. 1 day
2. 3 days
3. 7 days
4. 16 days
5. 35 days
6. 90 days

## Review outcomes

Grade each answer as success, partial, or fail.

### Success

Use when the answer retrieves the target idea with correct causal direction, key conditions, and no meaningful gap.

Action:
- Advance one interval stage.
- Set `due` to today plus the new interval.
- If already at 90 days, keep the 90-day interval.

### Partial

Use when the answer has the core idea but misses a condition, mechanism step, edge case, or precision.

Action:
- Keep the same interval stage.
- Set `due` to today plus the current interval.
- Add a short note naming the gap.

### Fail

Use when the answer is wrong, absent, guessed, recognition-only, reversed, or missing the mechanism.

Action:
- Add an immediate retry in a varied form during the same session.
- Drop one interval stage, with 1 day as the floor.
- After the immediate retry, set `due` from the lowered stage.
- If the immediate retry also fails, keep the prompt due tomorrow and mark it `leaking`.

## Overdueness ranking

For review sessions, sort due prompts by overdueness:

`days_overdue / current_interval_days`

Higher score comes first. If tied, prioritize leaking prompts, then older prompts.

## Mastery and leakage

Mark a prompt `mastered` when it is at or beyond the 35-day stage and the last two reviews were successful.

Mark a prompt `leaking` when either:
- two of the last three reviews were partial or fail
- it is overdue by more than one full current interval

Remove `leaking` after two consecutive successful reviews.
