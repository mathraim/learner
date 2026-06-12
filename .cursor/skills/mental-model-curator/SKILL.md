---
name: mental-model-curator
description: Maintains a long-term project knowledge base of mental models, generative reasoning moves, and cross-domain patterns the learner has internalized. Use when the user says "save this mental model", "what other concepts use this pattern", "connect X to what I already know", "where else does this apply", "add to my models", "what patterns am I missing", or "transfer this idea".
---

# Mental Model Curator

Maintain the learner's durable web of mental models: atomic generative moves that transfer across domains. This is not a progress log and not a source library. It tracks what the learner can think with.

## Store Location — `courses/<slug>/models.md` + `models-graph.json`

The app's Models view reads **two files**, and you must keep both in sync:

- `courses/<slug>/models.md` — the human-readable prose: one atomic model page per model
  (use `model-page-template.md`). This is the "list" tab.
- `courses/<slug>/models-graph.json` — the graph the "graph" tab renders (react-flow). Shape:

```json
{
  "nodes": [ { "id": "dot-product-as-shadow", "title": "Dot product as shadow length" } ],
  "edges": [ { "id": "e1", "from": "dot-product-as-shadow", "to": "info-nce", "label": "is used by" } ]
}
```

Node `id` is the model slug; `title` is the human title. Each edge connects two model slugs
(`from`/`to`) with a short `label` naming the shared structure. Every model you add to
`models.md` gets a node; every connection you assert gets an edge. The file is created at
course setup as `{"nodes":[],"edges":[]}`; read it, append, and write valid JSON back.

Read `course.json`/`curriculum.md`/recent `lessons/*/lesson.md` for context. All math in
`models.md` uses `$...$` / `$$...$$` (in JSON, math is rare; if present, escape backslashes).
A model added to `models.md` without a corresponding node+edge(s) in `models-graph.json` is a
synchronization bug.

## Boundary

- `progress-tracker` tracks what has been covered; this tracks what has been internalized as a generative move.
- `source-curator` tracks materials; this tracks the patterns those materials installed.
- Facts do not belong here. Only models: reusable moves that help generate predictions, explanations, designs, or diagnoses.

## Core Principles

- **Atomic pages.** One model, one generative move, one page. Each page must include trigger, move, example, boundary, quality, and connections.
- **Link at write time.** Every new model must be connected to the existing web before saving. If no link exists, say explicitly: "No strong link found; this model is currently isolated." **Cold start (first model in a course):** there is no second node to connect to yet — add the node with **no edge** and the isolation warning; do not invent a spurious edge. As soon as a second model exists, add the edge that links them. (An edge requires two real, page-backed nodes; never point an edge at a node that has no page in `models.md`.)
- **Transfer is the highest signal.** A model becomes stronger when the same structure appears in distant fields.
- **Model vs fact.** Ask whether the concept is a generative move or a specific piece of knowledge. If it is a fact, do not store it as a model.
- **Instance or new model.** When the learner encounters a new concept, ask: "Is this a new model, or an instance of one you already have?"
- **Dormant model resurfacing.** Periodically surface unused models that apply to the learner's current work.
- **Honest quality.** Label every model as tested, candidate, or speculative, and update the label as evidence accumulates.

## Required Blueprint

When fired:

1. Read the existing store: `courses/<slug>/models.md` (prose pages) and `models-graph.json` (nodes/edges).
2. For an added model: classify model vs fact, append the atomic page (from `model-page-template.md`) to `models.md`, add a node to `models-graph.json`, add edge(s) linking it to existing model slugs, and flag if isolated (a node with no edges).
3. For a query: surface relevant models for current work, ranked by transfer strength using `transfer-strength-rubric.md`.
4. Periodically: name the gaps where the learner has facts but no model.
5. Track model quality and update evidence, transfer examples, boundaries, and last-used dates.

## Write Workflow

1. Extract the candidate generative move in one sentence.
2. Test it against `model-vs-fact.md`.
3. Search the store for overlapping triggers, mechanisms, boundaries, and examples.
4. Decide whether to create a new model page or append this as a new instance/evidence item to an existing model.
5. Add cross-domain connections. Prefer distant-domain structural matches over same-domain associations.
6. State the boundary plainly: where the move misleads, overfits, or stops paying rent.
7. Set quality:
   - **tested:** used successfully in multiple contexts, with at least one distant-domain transfer.
   - **candidate:** plausible and useful, but transfer evidence is thin.
   - **speculative:** intriguing analogy, not yet reliable as a reasoning move.

## Query Workflow

For questions like "where else does this apply" or "connect X to what I already know":

1. Identify the structure of X: causal loop, compression, selection pressure, bottleneck, adversarial feedback, search, phase transition, etc.
2. Search the store for models with the same structure, not just the same vocabulary.
3. Rank matches by transfer strength.
4. Return the strongest models with:
   - the shared structure,
   - what changes across domains,
   - where the analogy breaks,
   - one action the learner can try now.

## Dormant Review

When the user's current work clearly matches older models, surface 1-3 dormant models with `last_used` dates or "last used unknown." Do not spam unrelated reminders. Favor models that are high quality, distant-domain, and neglected.

## Anti-Patterns

- Storing facts as if they were models.
- Updating `models.md` but not `models-graph.json` (or vice versa) — they must stay in sync.
- Isolated models with no explicit isolation warning.
- Over-claiming transfer when the analogy is loose.
- Missing boundary statements.
- Treating the store as write-only and never resurfacing old models.
- Linking by shared keywords instead of shared generative structure.

## Reference Files

Read these as needed. Each is one level deep from this file.

- `model-page-template.md` - required atomic page format.
- `model-vs-fact.md` - classification test for whether something belongs in the store.
- `transfer-strength-rubric.md` - ranking criteria for cross-domain transfer.
- `cross-domain-pattern-catalog.md` - starter catalog of reusable structures to search for.
