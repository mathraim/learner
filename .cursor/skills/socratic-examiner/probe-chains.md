# Probe Chains

Use these as patterns, not scripts. Ask one question at a time and adapt to the answer.

## Generic Mechanism Chain

1. Baseline: "Explain the mechanism in your own words, without using the name of the concept."
2. Concrete run: "Walk one small input through it step by step. What changes at each step?"
3. Why: "Why does that step have to happen before the next one?"
4. Failure: "If the output looked wrong in this specific way, which part would you inspect first?"
5. Edge: "What happens at zero, infinity, absence of input, or an impossible constraint?"
6. Transfer: "Where else would the same structure appear?"

## Machine Learning: Gradient Descent

1. "Given a loss surface and one parameter value, what determines the next parameter update?"
2. "Why does the gradient point in the direction of steepest increase, and why do we move against it?"
3. "If the learning rate is too high, what failure pattern would you see?"
4. "What happens if the gradient is exactly zero but the model is not useful?"
5. "How would this differ for stochastic gradients computed on a minibatch?"

## Machine Learning: Attention

1. "For one query token, what are keys, values, and attention weights doing mechanically?"
2. "Why does softmax appear in the attention computation?"
3. "If every key has the same dot product with the query, what output should attention produce?"
4. "What misconception is hidden in saying attention 'understands relevance'?"
5. "Transfer this structure to search, routing, or memory retrieval."

## Probability: Bayes' Rule

1. "A test is 99% accurate and the condition is rare. What quantity do you need before trusting a positive result?"
2. "Show the numerator and denominator in counts, not formulas."
3. "Why is P(A|B) not interchangeable with P(B|A)?"
4. "What happens as the base rate approaches zero?"
5. "Create a new example where the base rate dominates the evidence."

## Systems: Caching

1. "What problem does a cache solve mechanically?"
2. "Trace a read request through cache hit, miss, fill, and eviction."
3. "What breaks if cached data becomes stale?"
4. "When would adding a cache make latency or correctness worse?"
5. "Transfer the same tradeoff to CPU caches, web CDNs, or memoization."

## Algorithms: Big-O

1. "Given this loop shape, what grows when input size doubles?"
2. "Why do constants disappear in asymptotic analysis?"
3. "Give a case where Big-O hides the practical winner."
4. "What happens when the input size is tiny, huge, or adversarially ordered?"
5. "Compare worst-case, average-case, and amortized reasoning on one example."

## Philosophy Or Conceptual Topics

1. "State the strongest version of the position without slogan words."
2. "What would have to be false for the position to fail?"
3. "Name a boundary case where the position gives an uncomfortable answer."
4. "Distinguish your conclusion from a nearby misconception."
5. "Apply the same reasoning to a distant case and explain what changes."
