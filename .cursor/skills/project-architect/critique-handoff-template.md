# Critique Handoff Template

Use this at the end of every project design so the learner knows how completion will be evaluated by `critique-and-review`.

## Handoff Format

```markdown
## Critique Handoff For `critique-and-review`

### Artifact
- What exists:
- Where to inspect it:
- Intended user or critic:

### Target Concepts
- Concept:
- Where it appears in the artifact:
- Evidence that the learner used it rather than worked around it:

### Claims To Evaluate
- Claim:
- Evidence offered:
- Confidence/status if empirical or contested:

### Success Criteria To Check
- Criterion:
- How to verify:
- What would count as failure:

### Tradeoffs To Challenge
- Tradeoff:
- Chosen side:
- Alternative:
- Why the choice might be wrong:

### Failure Cases To Test
- Case:
- Expected behavior:
- Diagnostic value:

### Questions For The Critic
1. Does the artifact actually force the stated concepts?
2. Are the success criteria met by evidence, not vibes?
3. What is the weakest design, reasoning, or implementation choice?
4. Where did scope cuts protect learning, and where did they hide a necessary challenge?
5. What should be drilled, re-taught, or turned into the next project?
```

## Critique Standards

The critique should look for:

- Mechanism-level understanding.
- Correctness under realistic and adversarial cases.
- Whether scope matched the rung.
- Whether the artifact is usable, reproducible, or inspectable.
- Quality of evidence.
- Tradeoff awareness.
- Missing baselines or comparisons.
- Claims stated beyond the evidence.
- Next learning step: re-teach, drill, repeat project at higher rung, or advance.

## Completion Note

After the critique, `progress-tracker` should fold the verdict into `courses/<slug>/journal.md` (and `weak-spots.md`) with:

- Project name.
- Date completed.
- Rung attempted.
- Concepts mastered.
- Fragile areas.
- Follow-up drills or next project.
- Review date.
