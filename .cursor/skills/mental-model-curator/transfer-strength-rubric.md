# Transfer Strength Rubric

Rank connections by structural transfer, not surface resemblance.

## Strong Transfer

Use when the same generative structure appears in distant domains and makes similar predictions.

Criteria:

- Domains are meaningfully distant.
- The causal/mechanistic structure is the same.
- The model predicts non-obvious behavior in both domains.
- The boundary is known in both domains.
- Using the old model changes what the learner can do in the new domain.

Example shape: "Bottlenecks in network throughput" transferring to "organizational decision latency."

## Medium Transfer

Use when the structure is substantially similar but one part changes or the evidence is incomplete.

Criteria:

- Domains may be adjacent or distant.
- The model helps, but needs translation.
- The analogy has a clear breakpoint.
- It generates at least one useful question or prediction.

Example shape: "Selection pressure in evolution" transferring to "market competition," while noting intentional design and regulation can alter the dynamics.

## Weak Transfer

Use when the connection is mostly vocabulary, metaphor, or a loose resemblance.

Criteria:

- Shared words hide different mechanisms.
- The analogy is memorable but does not predict much.
- Boundaries are unclear.
- The learner could be misled by overextending it.

Weak transfer may be saved as speculative evidence, but do not present it as a real model connection.

## Ranking Output

When answering a transfer query, rank matches like this:

```markdown
1. `[model-name]` - strong transfer
   Shared structure: [...]
   What changes: [...]
   Boundary: [...]
   Try now: [...]
```

Prefer one strong transfer over five weak ones.
