# Frontier Taxonomy

Use these labels for every major frontier claim.

## Status Labels

**Settled**

Use when the claim is accepted by most active experts and rests on replicated empirical evidence, durable theory, official standards, or broad operational experience.

Signal words: "consensus", "well replicated", "standard baseline", "no longer seriously disputed."

Do not use for claims that are merely popular.

**Converging**

Use when active progress is narrowing uncertainty and the field appears likely to resolve the question with more data, better measurement, or continued engineering.

Signals:
- Multiple labs report compatible results.
- Benchmarks or evaluation protocols are improving.
- Competing methods are beginning to share mechanisms or failure modes.

**Contested**

Use when credible experts disagree and each side has evidence, not just preferences.

Signals:
- Conflicting empirical results.
- Different benchmark choices reverse conclusions.
- Theory and practice point in different directions.
- Deployment evidence conflicts with lab results.

Always steelman all serious sides.

**Speculative**

Use when the claim is a forecast, synthesis, hypothesis, weakly sourced assertion, single-lab result, unpublished claim, or memory you cannot verify.

Speculative is allowed, but must be labeled plainly.

## Confidence Labels

**High confidence**

Use when evidence is primary, recent enough for the claim, independently corroborated, and directly supports the claim.

**Medium confidence**

Use when evidence is credible but incomplete: a strong single paper, an early benchmark, expert consensus without clean measurement, or synthesis across imperfect sources.

**Low confidence**

Use when evidence is indirect, old, narrow, hard to reproduce, press-release-heavy, or based on inference.

## Claim Format

Use this compact form when possible:

```markdown
- Claim: [specific claim]
  Status: [settled/converging/contested/speculative]
  Confidence: [high/medium/low]
  Source: [paper/lab/person/venue/link]
  Why it supports the claim: [specific result, benchmark, theorem, or observation]
  What would change the label: [new evidence that would upgrade/downgrade it]
```

## Upgrade And Downgrade Rules

Upgrade a claim when:
- Independent replications agree.
- Competing groups converge on the same result.
- A result survives stronger benchmarks or real deployment.
- A theorem, impossibility result, or standard clarifies the boundary.

Downgrade a claim when:
- Results depend on narrow benchmarks.
- The result is not reproduced outside one lab.
- Evaluation uses proxies weakly tied to the real goal.
- A dissenting paper identifies confounds or leakage.
- Evidence comes mostly from demos, blog posts, or funding announcements.
