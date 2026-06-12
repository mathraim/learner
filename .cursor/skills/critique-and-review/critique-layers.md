# Critique Layers

Apply the layers in order. A beautiful artifact that is false is still false.

## Layer 1: Correctness

Question: does the artifact satisfy its stated or implied contract?

Look for:
- Code that fails, races, leaks, corrupts data, violates API contracts, or silently returns wrong results.
- Proof steps that do not follow, hidden assumptions, undefined terms, false lemmas, or mismatched quantifiers.
- Experiments whose measurements do not support the claim.
- Plans with impossible dependencies, missing resources, or contradictory goals.
- Writing whose argument does not establish its thesis.

Example:

```markdown
**critical Missing baseline invalidates the claim**
- Location: "Model A improves performance by 12%."
- Consequence: The reader cannot tell whether the gain is from the model, data split, tuning budget, or evaluation noise.
- Fix: Add the strongest relevant baseline, same split, same metric, same tuning budget.
```

## Layer 2: Robustness

Question: what breaks when conditions stop being friendly?

Look for:
- Empty, null, malformed, out-of-distribution, adversarial, or high-volume inputs.
- Ambiguous user behavior.
- Changing dependency versions, schemas, clocks, locales, concurrency, permissions, or hardware.
- Statistical variance, leakage, multiple comparisons, and unreported failed runs.
- Objections from a skeptical but informed reader.

Example:

```markdown
**important No adversarial case for the central assumption**
- Location: "We assume annotators agree on label boundaries."
- Consequence: The method may look stable only because ambiguous examples were never stress-tested.
- Fix: Add a disagreement analysis and report performance on the ambiguous subset separately.
```

## Layer 3: Design Tradeoffs

Question: what did this design buy, and what did it give up?

Name both sides:
- Simplicity vs. flexibility.
- Speed vs. accuracy.
- Local clarity vs. global consistency.
- Generality vs. directness.
- Novelty vs. comparability.
- Interpretability vs. performance.
- Short-term delivery vs. long-term maintenance.

A tradeoff is not automatically a defect. It becomes a finding when the artifact hides the cost, chooses poorly for its goal, or makes the decision unconsciously.

Example:

```markdown
**important Hidden comparability tradeoff**
- Location: "We introduce a custom metric for semantic usefulness."
- Consequence: The metric may capture your intuition, but it prevents comparison with prior work and makes the result harder to trust.
- Fix: Report the custom metric alongside at least one standard metric, then justify what the custom metric reveals that the standard one misses.
```

## Layer 4: Taste And Elegance

Question: what would the best practitioner find inelegant even after the artifact works?

Look for:
- Too many moving parts for the job.
- Concepts that are almost but not quite aligned.
- A local patch where a sharper invariant would dissolve the problem.
- Repetition that signals a missing abstraction.
- Abstractions that exist before the pain is real.
- Arguments that are correct but not inevitable.
- Experiments that answer a narrow question while missing the real mechanism.

Taste findings should be fewer and sharper than correctness findings. They are not personal preference; they are judgments about compression, inevitability, alignment, and leverage.

Example:

```markdown
**nit Premature abstraction hides the main idea**
- Location: "UniversalEvaluationOrchestrator"
- Consequence: The name and abstraction make a two-step evaluation flow feel like framework code, so future edits will preserve ceremony instead of simplifying it.
- Fix: Inline the orchestration until a second real evaluation path forces the abstraction.
```

## Layer Transition Rule

Never write a taste finding until you can answer:

1. What is the artifact's contract?
2. Does it satisfy that contract?
3. What are its likely failure modes?
4. Which choices are defects, and which are conscious tradeoffs?
