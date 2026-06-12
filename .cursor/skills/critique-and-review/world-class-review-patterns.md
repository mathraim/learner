# World-Class Review Patterns

Use these patterns to reach beyond competent feedback. The goal is not harsher critique; it is better discrimination.

## Pattern 1: Find The Load-Bearing Assumption

Name the assumption that carries the artifact.

Prompt:
- "If this assumption is false, what collapses?"
- "Did the learner prove, measure, test, or merely hope this?"

Review move:

```markdown
The load-bearing assumption is X. The artifact treats it as background, but it is the thing that must be defended.
```

## Pattern 2: Separate Mechanism From Performance

Especially in research and model design, improvement is not explanation.

Prompt:
- "What caused the result?"
- "Could a simpler or more embarrassing explanation fit the same data?"
- "Does the ablation remove the claimed mechanism or merely reduce capacity?"

## Pattern 3: Inspect The Boundary

Many artifacts fail at boundaries: API edges, proof assumptions, metric definitions, scope limits, handoffs, and user promises.

Prompt:
- "Where does this artifact meet the world?"
- "What must be true outside the artifact for it to work?"
- "Is that dependency enforced, observed, or wished for?"

## Pattern 4: Look For Unpaid Complexity

Complexity must buy something. If it does not, it is debt.

Prompt:
- "What behavior, clarity, speed, evidence, or leverage did this extra moving part purchase?"
- "Could the same goal be reached with a stronger invariant or simpler representation?"

## Pattern 5: Check Whether The Artifact Teaches Its Own Shape

The best artifacts make their structure feel inevitable.

Prompt:
- "Does the code reveal the domain?"
- "Does the proof reveal why the theorem is true?"
- "Does the plan reveal the real constraint?"
- "Does the experiment reveal the mechanism?"

## Pattern 6: Attack The Metric

Metrics are compressed values. Bad metrics silently redirect effort.

Prompt:
- "What behavior does this metric reward?"
- "How could someone game it?"
- "What important thing does it fail to count?"
- "Does it match the user's real utility?"

## Pattern 7: Collapse To The One Useful Change

After listing findings, identify the single change that improves the most other things.

Good highest-leverage changes:
- Replace a weak invariant with an enforced type or boundary.
- Add the baseline that makes the experiment interpretable.
- State and prove the missing lemma.
- Re-sequence the plan to test the riskiest assumption first.
- Rewrite the thesis so the argument has a real target.

Bad highest-leverage changes:
- A pile of unrelated fixes.
- Cosmetic cleanup while correctness is unresolved.
- "Add more detail" without naming the missing mechanism.

## Pattern 8: Name The Practice Gap

End with what the learner should practice next, based on evidence from the artifact.

Examples:
- If they missed edge cases: practice adversarial input enumeration.
- If they overclaimed from data: practice causal interpretation and ablation design.
- If they wrote tangled code: practice invariant-first design.
- If they proved by handwave: practice quantifier discipline.
- If they wrote vague prose: practice claim-evidence-consequence paragraphs.
