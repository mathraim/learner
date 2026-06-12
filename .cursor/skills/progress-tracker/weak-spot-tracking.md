# Weak Spot Tracking

Weak spots are durable records, not throwaway notes. Update them whenever a misconception, fragile answer, failed exercise, or calibration mismatch appears.

## Weak Spot Format

```markdown
- **ID:** WS-<number>
  - **Name:** <short label>
  - **Description:** <specific missing mechanism or misconception>
  - **First seen:** <YYYY-MM-DD>
  - **Last revisited:** <YYYY-MM-DD>
  - **Recurrence count:** <integer>
  - **Status:** active | improving | resolved | dormant
  - **Evidence:** <exam answer, exercise, teach-back, implementation, or source>
  - **Next review:** <YYYY-MM-DD>
```

## Update Rules

- Increment recurrence count when the same weak spot reappears after feedback or review.
- Update last-revisited date whenever the weak spot is taught, drilled, examined, or used in a status check.
- Mark `improving` when performance is better but still fragile.
- Mark `resolved` only when verified on a fresh task without hints.
- Mark `dormant` when not recently tested; dormant does not mean known.
- Add weak spots to the review schedule with shorter intervals when recurrence count is high.

## Review Priority

Prioritize weak spots when any of these are true:

- recurrence count is 2 or higher
- last-revisited date is stale for the topic's pace
- the weak spot blocks the current rung's exit criteria
- confidence was high but performance showed fragile, gap, or confusion

## Calibration Drift

Log overconfidence when self-rated confidence is high but performance is fragile, gap, or confusion. Log underconfidence when self-rated confidence is low but performance is repeatedly mastered. Use this to choose between verification, drilling, or advancing.
