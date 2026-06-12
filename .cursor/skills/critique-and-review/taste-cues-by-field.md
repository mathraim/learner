# Taste Cues By Field

Use these cues after correctness and robustness are checked. Taste is field-specific judgment about compression, fit, and leverage.

## Code And Systems

World-class reviewers notice:
- Whether the invariant is explicit or scattered across branches.
- Whether a type, boundary, or protocol could prevent an entire class of bugs.
- Whether the abstraction is earned by repeated pressure or invented too early.
- Whether errors are recoverable, observable, and placed at the right boundary.
- Whether names describe responsibility, not implementation trivia.
- Whether the design composes under concurrency, retries, cancellation, versioning, and partial failure.

Taste smell: the code is locally clear but globally makes future illegal states easy.

## Proofs And Math

World-class reviewers notice:
- The exact quantifier doing the work.
- Whether assumptions are minimal or stronger than needed.
- Whether the proof reveals the mechanism or merely verifies the result.
- Whether notation reduces cognitive load or hides a case split.
- Whether the lemma order makes the result feel inevitable.

Taste smell: the proof is correct but gives no reason the theorem should be true.

## Model Designs And ML Research

World-class reviewers notice:
- Whether the claimed mechanism is actually isolated by the experiment.
- Whether baselines are strong enough to make the contribution real.
- Whether evaluation matches deployment distribution and user value.
- Whether ablations remove capacity, data, compute, or a conceptual ingredient.
- Whether the method is solving the benchmark or the problem.
- Whether compute, data leakage, and tuning budget are accounted for honestly.

Taste smell: the paper shows improvement but does not teach what caused it.

## Experiments

World-class reviewers notice:
- Whether the measurement answers the causal question.
- Whether variance, failed runs, selection effects, and multiple comparisons are visible.
- Whether the metric rewards the desired behavior or a proxy exploit.
- Whether the conclusion is narrower than the data, equal to the data, or overreaches it.
- Whether the most embarrassing alternative explanation was tested.

Taste smell: the experiment is expensive but does not collapse uncertainty.

## Writing And Arguments

World-class reviewers notice:
- Whether the thesis has a worthy antagonist.
- Whether each paragraph advances the argument or merely decorates it.
- Whether examples are evidence, illustration, or emotional substitution.
- Whether terms remain stable across the piece.
- Whether the strongest objection is faced before the reader raises it.
- Whether the conclusion earns its confidence level.

Taste smell: the prose sounds intelligent but the argument could survive unchanged if key evidence were removed.

## Plans And Strategy

World-class reviewers notice:
- Whether the plan identifies the real constraint.
- Whether sequencing buys information early or delays risk until it is expensive.
- Whether success, failure, and kill criteria are observable.
- Whether dependencies are controlled, assumed, or ignored.
- Whether the plan optimizes for motion, learning, leverage, or optics.

Taste smell: the plan is organized but does not force the central uncertainty to reveal itself.

## Cross-Field Taste Tests

Ask:
- What is the invariant, thesis, mechanism, or constraint?
- Is the artifact built around that center, or around surface activity?
- What could be removed without loss?
- What one sharper concept would simplify the artifact?
- What does the artifact make easy that should be hard, or hard that should be easy?
