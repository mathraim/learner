# Model Page Template

Each model is one section appended to `courses/<slug>/models.md` (one `#`/`##` page per
model). After writing the page, mirror it into `models-graph.json`: add a node
`{ "id": "<slug>", "title": "<Human Title>" }` and an edge for each connection
`{ "id": "<unique>", "from": "<slug>", "to": "<other-slug>", "label": "<shared structure>" }`.

```markdown
---
title: [Human Title]
slug: [kebab-case-slug]
quality: [tested|candidate|speculative]
created: [YYYY-MM-DD]
last_used: [YYYY-MM-DD or unknown]
domains: [domain-a, domain-b]
---

# [Human Title]

## Trigger

Use this model when you see [specific cue, tension, failure mode, or problem shape].

## Generative Move

[One sentence naming the reasoning move. It should help generate a prediction, design, diagnosis, or explanation.]

## Worked Example

[Concrete example where the move changes what the learner can infer or do.]

## Boundary

This model breaks or misleads when [conditions]. Do not use it for [nearby-but-wrong cases].

## Connections

- `[related-model]`: [shared structure, not just shared vocabulary].
- `[related-model]`: [contrast or boundary relationship].

## Cross-Domain Transfers

| Domain | Instance | Shared Structure | Transfer Strength |
|---|---|---|---|
| [domain] | [concept/case] | [same mechanism] | [strong|medium|weak] |

## Evidence Log

- [YYYY-MM-DD] [tested|candidate|speculative]: [what happened, what it predicted, where it failed].

## Open Questions

- [What would upgrade, weaken, or falsify this model?]
```

## Required Checks

- One page contains one model only.
- The generative move is not a definition.
- The boundary is explicit.
- At least one connection is attempted.
- If no strong connection exists, write: "No strong link found; this model is currently isolated."
