# Difficulty Calibration

Aim for a 30-40% miss rate. If the learner gets everything right quickly with full reasoning, raise difficulty. If they miss more than half because of missing prerequisites, step down one rung and repair.

## Difficulty Labels

- **Foundational:** checks vocabulary, definitions, basic procedures, and single-step mechanisms. Use for prerequisites or when the learner is unstable.
- **Applied:** requires choosing and executing the right method in a standard but nontrivial case.
- **Edge-case:** probes limits, exceptions, degenerate cases, hidden assumptions, or unusual inputs.
- **Adversarial:** targets common misconceptions, tempting wrong moves, brittle heuristics, or misleading surface cues.
- **Open-ended:** allows more than one valid path but still has clear criteria for correctness or quality. Keep these minutes-to-hours, not multi-day projects.

## Rung Matching

- **L1 complete novice:** 70% foundational, 30% applied. Use tiny concrete cases and immediate feedback.
- **L2 curious learner:** 50% foundational, 35% applied, 15% contrast or edge-case.
- **L3 student:** 30% foundational, 45% applied, 15% edge-case, 10% adversarial.
- **L4 adjacent expert:** 15% foundational, 40% applied, 25% edge-case, 20% adversarial.
- **L5 domain expert:** 10% applied, 35% edge-case, 35% adversarial, 20% open-ended.
- **L6 aspiring world-class:** 20% edge-case, 40% adversarial, 40% open-ended with strict criteria.

## Calibration Signals

Raise difficulty when the learner:
- answers quickly and explains the mechanism without prompting;
- handles a transfer variant;
- catches their own likely error before feedback;
- can name the assumption that makes the method valid.

Lower difficulty when the learner:
- cannot start without recognition cues;
- gives a memorized answer with no generative path;
- confuses prerequisite terms;
- misses the same mechanism twice in different forms.

## Problem Design Rules

- Each problem should have one primary skill target and one secondary distractor.
- Make the generative move explicit in the answer key.
- Use numbers, tokens, states, diagrams, or concrete artifacts whenever possible.
- Avoid "prove/show/explain" prompts without a precise success criterion.
- For multiple choice, each distractor must correspond to a named misconception and the learner must justify the choice.
