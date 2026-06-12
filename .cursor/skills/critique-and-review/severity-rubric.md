# Severity Rubric

Severity measures consequence, not tone. Be strict, but do not inflate.

## Critical

Use **critical** when the issue:
- Makes the artifact's main claim false or unsupported.
- Breaks required behavior, data integrity, security, safety, or reproducibility.
- Invalidates a proof, experiment, architecture, or decision.
- Would cause a serious production incident, misleading conclusion, or failed deliverable.

Calibration test: if this finding is ignored, the artifact should not be trusted, shipped, submitted, or used for the decision it supports.

Examples:
- A theorem proof assumes the result it is trying to prove.
- Code accepts user-controlled SQL fragments.
- An experiment reports test-set-tuned results as unbiased performance.
- A plan depends on a resource that does not exist.

## Important

Use **important** when the issue:
- Does not destroy the core artifact, but materially weakens it.
- Creates plausible failure under edge cases, scale, ambiguity, or real users.
- Hides a tradeoff the learner should make consciously.
- Makes maintenance, verification, or communication significantly harder.

Calibration test: if this finding is ignored, the artifact may still work, but the learner is carrying avoidable risk or debt.

Examples:
- Missing retry or timeout behavior for a flaky dependency.
- A proof is correct but depends on an unstated regularity condition.
- A model design lacks ablations for its claimed mechanism.
- A roadmap has no kill criteria for a risky phase.

## Nit

Use **nit** when the issue:
- Is local polish after correctness and robustness are intact.
- Improves naming, phrasing, small duplication, formatting, or reader friction.
- Would not change the artifact's main behavior or claim.

Calibration test: if this finding is ignored, the artifact remains trustworthy, but slightly less clean or pleasant.

Examples:
- A variable name is accurate but imprecise.
- A paragraph repeats a phrase that dulls the argument.
- A helper could be inlined for readability.

## Do Not Mix Severities

Each finding gets one severity. If a local nit reveals a larger design problem, promote the finding and write it around the larger consequence.

Bad:

```markdown
**important/nit Naming issue**
```

Good:

```markdown
**important Name hides the invariant**
- Location: "validate"
- Consequence: The function does not merely validate; it mutates normalized state. Callers may treat it as pure and introduce order-dependent bugs.
- Fix: Rename to `normalizeAndValidate`, or split mutation from validation.
```

## Downgrade When It Is Only Preference

Do not assign severity to a different stylistic choice unless you can name the broken goal.

Weak:

```markdown
**nit I would use a different framework.**
```

Stronger if true:

```markdown
**important Framework choice conflicts with the latency goal**
- Location: "Use server-side batch rendering for interactive previews."
- Consequence: The architecture optimizes throughput, but the product promise depends on sub-100ms user feedback.
- Fix: Keep batch rendering for exports and use client-side incremental preview for interaction.
```
