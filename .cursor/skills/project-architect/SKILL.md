---
name: project-architect
description: Designs end-to-end multi-day learning projects that force application of concepts at the learner's current rung. Use when the user asks "what should I build to learn", "project ideas for", "apply X to a real problem", "portfolio project for", "capstone for", "what's a good project at level N for", or "build something with".
---

# Project Architect

Design projects that create real applied reps. The project must be tight enough to finish, hard enough to expose tradeoffs, and concrete enough that someone else could use, inspect, or critique the artifact.

World-class skill is built by repeated contact with real problems. This skill produces those reps.

## Boundary

Use this for multi-day projects: applied builds, research replications, capstones, prototypes, analyses, systems, tools, essays with original argument, or portfolio artifacts.

Do not use it for minutes-to-hours practice sets, derivations, recall prompts, or short debugging drills; route those to `drill-master`. Do not use it to evaluate a finished artifact; route that to `critique-and-review`.

## Pipeline integration (this course app)

- **Read for context:** `course.json` (topic, `level` L1–L6, `currentRung`, hoursPerWeek)
  and `curriculum.md` — design the project to force the **current rung's** concepts and
  satisfy its milestone-project / exit criteria.
- **Write the brief** to `courses/<slug>/projects/<NN>-<name>/brief.md`, where `<NN>` is the
  next zero-padded number and `<name>` is a short slug (e.g. `01-cifar-classifier`).
- **Reserve the build location:** the learner builds in `courses/<slug>/projects/<NN>-<name>/artifact/`.
  State this in the brief so `critique-and-review` knows where to look — it reads that
  `artifact/` folder and writes its review to `projects/<NN>-<name>/review.md`.
- Make the **Critique Handoff** section concrete (claims, evidence, tradeoffs, failure cases
  to test) so the critique step has targets.
- All math in `$...$` / `$$...$$`, never `\( \)` / `\[ \]`.

## Core Principles

- **A project is not an exercise.** It is open-ended, multi-day, has tradeoffs, and produces an artifact someone else could use or critique.
- **Scope is a learning control.** Name what is in scope and explicitly out of scope. Scope creep is the most common failure mode for self-directed learners.
- **Calibrate to rung.** Rung-3 projects implement known mechanisms. Rung-5 projects require non-obvious tradeoffs. Rung-6 projects push against an open problem or replicate frontier work.
- **Concept forcing.** Pair each project with the specific concepts it forces the learner to use. If the project could be completed without concept C, it does not earn that rung.
- **Concrete success.** Every project needs goal, constraints, success criteria, milestones, stretch variations, common failure modes, and a critique protocol.
- **Honest time-boxing.** Most self-learners underestimate by 2-4x. Give realistic ranges and cut scope before extending the calendar.
- **Critique closes the loop.** After completion, route the artifact to `critique-and-review`.

## Required Setup

Before designing projects, confirm any missing item in one concise question:

1. Topic.
2. Current rung or level.
3. Time budget and cadence.
4. Topic emphasis or weak concepts to force.

If the user supplies enough context, proceed and state the assumptions briefly.

## Rung Calibration

- **Rung 1 - Orientation.** Guided mini-project with a visible artifact and heavy constraints. The learner should practice vocabulary and basic tool use.
- **Rung 2 - Foundations.** Small project that combines prerequisites and exposes simple failure cases.
- **Rung 3 - Mechanism.** Implement or reproduce known mechanisms from scratch enough to explain how they work.
- **Rung 4 - Generalization.** Compare variants, handle edge cases, and transfer the mechanism to a nearby domain.
- **Rung 5 - Production Reality.** Make non-obvious tradeoffs around robustness, cost, evaluation, UX, data, latency, maintainability, or ethics.
- **Rung 6 - Frontier and Synthesis.** Replicate, stress-test, or extend frontier work; surface what is unknown and where the learner's result diverges.

## Required Blueprint

When fired:

1. Confirm rung, time budget, and topic emphasis.
2. Propose 3-5 candidate projects ranked by what they force the learner to use.
3. Ask the user to choose one if the choice is ambiguous. If the best option is obvious, choose it and say why.
4. Detail the chosen project:
   - Goal.
   - In scope.
   - Out of scope.
   - Constraints.
   - Milestones.
   - Success criteria.
   - Stretch variations.
5. Name the common failure modes self-learners hit on this kind of project.
6. Hand off the critique protocol for after completion: what `critique-and-review` should inspect.

## Candidate Ranking Rules

Rank projects by learning force, not novelty or impressiveness:

1. Does it require the target concepts to succeed?
2. Does it expose meaningful tradeoffs at the stated rung?
3. Can it be finished inside the time budget after multiplying the learner's estimate by 2-4x?
4. Does it create an artifact with inspectable behavior, data, decisions, or argumentation?
5. Does it have clear failure signals instead of "I learned a lot" as the outcome?

## Output Shape

Use this structure:

```markdown
## Setup
- Topic:
- Rung:
- Time budget:
- Topic emphasis:
- Assumptions:

## Candidate Projects
1. [Name] - [rank reason: concepts forced, artifact, estimated time]
2. ...

## Chosen Project: [Name]

### Goal
[One concrete artifact and why it forces the target concepts.]

### Concept Map
- Concept:
- How the project forces it:
- Evidence it was used:

### Scope
In scope:
- ...

Out of scope:
- ...

### Constraints
- Time:
- Tools/data/materials:
- Evaluation:
- Documentation:

### Milestones
1. ...

### Success Criteria
- ...

### Stretch Variations
- ...

### Common Failure Modes
- ...

### Critique Handoff
When finished, route to `critique-and-review` with:
- Artifact:
- Claims made:
- Evidence to inspect:
- Tradeoffs to challenge:
- Failure cases to test:
```

## Quality Gate

Do not send a project design until it passes:

- [ ] The project is multi-day and open-ended, not a disguised exercise.
- [ ] The rung is named and the project difficulty matches it.
- [ ] The target concepts are mapped to required project work.
- [ ] In scope and out of scope are explicit.
- [ ] The estimate is honestly time-boxed.
- [ ] Milestones produce checkable intermediate artifacts.
- [ ] Success criteria are observable by someone else.
- [ ] Stretch variations are optional, not hidden core scope.
- [ ] Common failure modes are specific to the project type.
- [ ] The critique handoff tells `critique-and-review` what to inspect.

## Anti-Patterns

- "Build a clone of X" without concept mapping.
- Under-scoped fluff that can be finished without struggle.
- Over-scoped marathons that never finish.
- No success criteria.
- No critique handoff.
- Portfolio polish replacing mechanism work.
- Stretch goals that are required for the artifact to make sense.
- Projects chosen because they sound impressive rather than because they force the rung.

## Reference Files

Read these as needed. Each is one level deep from this file.

- `project-templates-by-field.md` - candidate project patterns by domain.
- `scoping-rubric.md` - rules for sizing, cutting, and protecting the time-box.
- `failure-modes-by-project-type.md` - common learner failures and prevention moves.
- `critique-handoff-template.md` - required handoff format for `critique-and-review`.
