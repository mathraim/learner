# Time, Levels, and Calibration

How to turn `course.level` and `course.hoursPerWeek` into honest rungs, durations, and
calibration. Guessing here produces fantasy timelines; the learner trusts numbers and is
hurt by wrong ones.

## The level scale (L1–L6)

`course.level` is the learner's *starting* level. It sets where Rung 1 begins and how many
rungs separate them from world-class (the "delta").

| Level | Means | Rung 1 should assume |
|-------|-------|----------------------|
| L1 | Interested novice; little/no domain background | foundations from near-zero; expand every step |
| L2 | Hobbyist / coursework exposure; shaky fundamentals | rebuild fundamentals fast, then move |
| L3 | Working practitioner; competent at routine tasks | skip basics; start at the first non-routine skill |
| L4 | Strong practitioner; ships independently | start near the expert/world-class boundary |
| L5 | Expert; recognized in their org | rungs are about taste, contested judgment, frontier |
| L6 | Approaching world-class | path is short, frontier-and-research only |

Delta drives rung count. L1→world-class is typically 5–7 rungs. L3→world-class is 3–5. L5→
world-class may be 2–3 frontier-heavy rungs. Do not pad an L4 course with beginner rungs,
and do not compress an L1 course by skipping foundations.

## Calibration cascade

`ultimate-teacher` teaches at **level+1**. Your lesson briefs must therefore specify, per
lesson, the *current* vocabulary ceiling and the one step past it. Rung 1 of an L1 course
teaches at L1+1; by Rung 3 the learner is effectively L3, so those briefs calibrate higher.
The calibration *rises across the curriculum* — say so in each brief's Calibration field.

## Hours-per-week → duration

Mastery scales **sublinearly** with hours/week: sleep, spacing, and project depth cap how
much weekly time converts to retained skill. Doubling hours roughly halves wall-clock for a
single rung, but across a whole curriculum the high-hours learner still cannot compress as
cleanly (retention ceiling, life). Account for this in the sensitivity table.

Default assumptions to state inline:
- Project completion rate ~70% first try (not 100%).
- Retention requires spaced review; without it, early rungs get repeated.
- A rung is ~40–120 focused hours depending on depth; convert to weeks via hoursPerWeek.

### Rough months-to-mastery anchors (state uncertainty, adjust per topic)

These are coarse anchors for a **technical L1→world-class** path. Adjust for delta and topic.

| Hours/week | Months to competent expert | Months to world-class |
|------------|---------------------------|-----------------------|
| 5  | 30–48 | 60+ (often not on a clock) |
| 10 | 18–30 | 36–54 |
| 20 | 10–18 | 24–36 |
| 40 | 6–12  | 18–30 |

For non-technical or craft topics (writing, design, clinical skill, music), the practice
ceiling is harder and world-class is more access/taste-bound — widen the bands and say the
last 20% is not a function of hours alone.

If you do not have honest numbers for the specific topic, give a defensible range with
stated uncertainty rather than a false-precise single number.

## Converting a rung to weeks

```
rung_hours  = estimated focused hours for the rung (40–120 typical)
rung_weeks  = ceil(rung_hours / hoursPerWeek)
```

State it as "N weeks at H h/week (~rung_hours hrs)". Always give the halving rule: "at 2×
hours, ~half the weeks."

## Reading the manifest's additionalContext

If `course.additionalContext` names a deadline, a target role, a specific lab/employer, or
prior background, it overrides defaults:
- A deadline compresses scope (fewer rungs, sharper cuts), never honesty about time.
- A named target (a lab, a paper, a job) anchors the world-class definition and upper rungs.
- Stated prior background raises the effective starting level for affected rungs.
