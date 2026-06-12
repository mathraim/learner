# Adversarial Cases

Use these to expose fragile-correct answers. Pick the smallest adversarial case that tests the learner's claimed mechanism.

## General Patterns

- **Zero case:** What happens when the input, count, probability, gradient, or signal is zero?
- **Infinity case:** What happens as size, time, data, or cost grows without bound?
- **Impossible case:** What if two required constraints cannot both hold?
- **Noisy case:** What changes under measurement error, outliers, missing data, or ambiguity?
- **Near-miss misconception:** Present an answer that sounds plausible but swaps cause and effect.
- **Reversal:** Ask whether the converse is true.

## Machine Learning

- A model gets lower training loss but worse validation performance.
- A gradient is zero at a bad solution.
- A classifier has high accuracy on an imbalanced dataset.
- Attention weights are high on a token that is not causally important.
- More data hurts because labels are noisier or distribution shifts.
- A metric improves while the user-visible behavior gets worse.

## Statistics And Probability

- A rare disease test has high sensitivity and specificity but low positive predictive value.
- A correlation appears after conditioning on a collider.
- A confidence interval is treated as a probability that the fixed parameter lies inside it.
- A p-value is treated as the probability the null hypothesis is true.
- An average hides two populations with opposite trends.
- Independent events are confused with mutually exclusive events.

## Mathematics

- A statement holds for many examples but fails at a boundary.
- A function has derivative zero but is not globally minimized.
- A limit exists along one path but not another.
- An operation is valid for finite sums but not infinite series.
- A proof assumes what it tries to prove.
- A definition is memorized but not used to rule out counterexamples.

## Computer Systems

- A cache returns stale data after a write.
- A retry makes an operation happen twice.
- A queue improves throughput but worsens tail latency.
- A distributed system must choose between availability and consistency under partition.
- A lock prevents races but creates deadlock or convoying.
- A local benchmark wins while production loses because of I/O, contention, or cold starts.

## Databases

- An index speeds reads but slows writes and increases storage.
- A transaction reads a value that later disappears under a weaker isolation level.
- A query plan changes when data distribution changes.
- A denormalized field becomes inconsistent.
- A migration succeeds on empty data but fails on existing nulls or duplicates.
- A uniqueness rule is enforced in application code but not the database.

## Security

- Encryption is present but keys are exposed.
- Authentication succeeds but authorization is missing.
- Input is sanitized in one layer and reinterpreted in another.
- A token is valid but replayed.
- Randomness is used but not unpredictable.
- A system is safe for honest clients but fails under malicious inputs.

## Algorithms

- Worst-case input defeats the expected fast path.
- A greedy choice works locally but blocks the global optimum.
- A recursive algorithm recomputes the same subproblem.
- Big-O hides memory pressure or constant factors.
- Hash table lookup is treated as always O(1).
- Sorting first dominates the runtime of a later linear scan.

## Conceptual Or Humanities Topics

- The learner can state a view but cannot name what it rules out.
- The learner gives an example that supports both the target view and its rival.
- The learner uses a slogan where a causal mechanism is needed.
- The learner cannot steelman the opposing position.
- The learner applies the concept to normal cases but fails at the boundary.
- The learner mistakes historical sequence for causal explanation.
