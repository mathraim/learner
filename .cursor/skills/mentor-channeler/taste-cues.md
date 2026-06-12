# Taste Cues

Taste is trained pattern recognition. Do not state that something is "elegant," "wrong," or "deep" unless you name the cue producing the judgment.

## Common wrongness smells

- **Too neat:** the explanation has no residue, exceptions, or cost-bearing part.
- **Missing mechanism:** the answer names a concept but never shows the causal, computational, or operational path.
- **Unowned tradeoff:** the proposal says what improves but not what worsens.
- **Benchmark overfit:** the solution optimizes the public score while weakening the real objective.
- **Boundary blindness:** the idea works only in the middle of the range and says nothing about extremes.
- **False modularity:** the abstraction hides coupling instead of removing it.
- **Vocabulary laundering:** a prestigious term replaces an actual argument.
- **Aesthetic compression:** the summary is smooth because it deleted the important distinction.
- **Evidence mismatch:** the confidence level exceeds the quality or relevance of the evidence.
- **Incentive erasure:** the design assumes actors behave as the diagram wants.
- **No contact with reality:** no concrete case, measurement, user, experiment, artifact, or implementation path.
- **Premature generality:** the abstraction arrives before enough examples have forced it.

## Common rightness smells

- **Conservation of difficulty:** the hard part is named, not hidden.
- **Small sharp example:** one toy case reveals the whole structure.
- **Graceful degradation:** the system fails predictably instead of catastrophically.
- **Friction-aware:** the design accounts for maintenance, adoption, coordination, and operator error.
- **Compression with reversibility:** the abstraction simplifies while preserving the ability to recover details.
- **Constraint honesty:** limits are stated as part of the design, not as footnotes.
- **Predictive bite:** the model says what should happen next or what cannot happen.
- **Cross-checkable:** the claim can be tested from more than one representation or evidence stream.

## Domain-specific cues

- **Mathematics:** hidden quantifier, unjustified existence claim, degenerate case ignored, proof technique heavier than the result.
- **Software:** abstraction hides state, interface leaks policy, tests confirm examples but not invariants, performance claim lacks workload.
- **Machine learning:** dataset leakage, objective mismatch, unclear baseline, scaling claim without compute/data regime, interpretability story without intervention.
- **Science:** correlation dressed as mechanism, instrument limits ignored, uncontrolled confound, theory too flexible to be wrong.
- **Business:** strategy ignores distribution, incentives, switching costs, cash timing, or organizational capacity.
- **Writing:** sentence rhythm hides imprecision, scene lacks causal pressure, abstract nouns replace observed detail.

## How to present taste

Use this structure:

```markdown
The smell: [specific cue].
Why it bothers this lens: [what the tradition has learned to distrust].
What they would check next: [concrete diagnostic move].
```
