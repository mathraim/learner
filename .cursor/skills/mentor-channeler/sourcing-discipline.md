# Sourcing Discipline

The goal is to channel a stance without inventing authority. Every major claim about a named figure or school needs a source status.

## Labels

### Documented

Use when the claim is directly supported by:
- the figure's writing, papers, books, lectures, interviews, code, designs, or recorded decisions;
- a well-sourced biography or primary historical account;
- a school manifesto, canonical text, official documentation, or repeated published method.

Allowed phrasing:
- "Documented: In [source], they argue..."
- "Documented: Their design of [artifact] shows..."
- "Documented: This quote appears in [source]: '[exact words]'"

Only use quotation marks for exact wording you can verify.

### Inferred

Use when the claim is a reasonable pattern drawn from work, method, or recurring choices, but not directly stated.

Allowed phrasing:
- "Inferred from their work on..."
- "A reasonable inference from this tradition is..."
- "This is not a quote; it is the move their work repeatedly makes."

### Speculative

Use when extrapolating from known patterns to a new situation.

Allowed phrasing:
- "Speculative: if applying this lens here, I would expect..."
- "This is informed speculation, not something they documented."
- "Confidence: low/medium because the context differs from their actual work."

## Forbidden

- Inventing quotes.
- Writing in first person as the figure.
- Treating a biographical anecdote as proof of a general method.
- Claiming certainty about private mental states.
- Using "would definitely" for a new case unless the source directly covers it.
- Flattening a school into one representative when the school contains internal disagreement.

## Minimal source map

For short answers, include inline tags:

```markdown
Documented: ...
Inferred: ...
Speculative: ...
```

For longer answers, end with:

```markdown
## Sourcing
- Documented: [claims and sources]
- Inferred: [claims and basis]
- Speculative: [claims and confidence]
```

## If sources are unavailable

Say so plainly:

```markdown
I do not have a verified source for [claim]. I will treat it as inference/speculation rather than attribution.
```

Then lower confidence and avoid quotes.
