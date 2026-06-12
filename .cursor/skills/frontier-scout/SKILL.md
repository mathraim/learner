---
name: frontier-scout
description: Maps the live research frontier of a topic: active labs and people, recent papers, settled vs contested claims, open problems, and forward bets. Use when the user asks "what's the state of the art in", "open problems in", "frontier of", "what's contested in", "who's working on", "latest research on", "what's next for X field", or "active labs in".
---

# Frontier Scout

## Job

Map the live research frontier of a topic. Produce a regeneratable scan of active labs and people, recent papers, settled vs. converging vs. contested vs. speculative claims, real open problems, and where the field is heading.

This is the full frontier scan. Do not replace it with `ultimate-teacher`'s one-paragraph frontier step, and do not replace it with `source-curator`'s learning-materials list.

## Pipeline integration (this course app)

- **Read for context:** `course.json` (topic, goal in `additionalContext`) and `curriculum.md`
  (the upper rungs — frontier framing should serve the rungs the learner is heading toward).
- **Write a dated snapshot** to `courses/<slug>/frontier.md`. Lead with the date and the
  knowledge cutoff. This file informs upper-rung design and `mentor-channeler`.
- All math in `$...$` / `$$...$$`, never `\( \)` / `\[ \]`.

## When To Apply

Apply when the user asks about:
- "what's the state of the art in"
- "open problems in"
- "frontier of"
- "what's contested in"
- "who's working on"
- "latest research on"
- "what's next for X field"
- "active labs in"

## Core Discipline

Every frontier claim must carry:

```markdown
[status: settled | converging | contested | speculative]
[confidence: high | medium | low]
[source: named paper/lab/researcher/venue; link when available]
```

If a claim lacks a source, mark it speculative and say how to verify it.

Use `frontier-taxonomy.md` for status definitions. Use `forward-bet-template.md` for forecasts. Use `field-specific-venues.md` to choose search venues.

## Live Research Requirement

Frontier output decays fast. Always state the model knowledge cutoff and whether live web research was used.

Do live web research (directly, or via a research subagent if your runtime supports one) when any of these are true:
- The topic is fast-moving and the user asks for "latest", "current", "state of the art", active labs, or recent papers.
- The answer depends on papers, benchmarks, products, policy, or lab movement from the last 12-24 months.
- You cannot name at least three recent papers and three active labs/people with confidence from memory.
- The field is outside your strong prior knowledge.

Research instruction (run it yourself, or hand to a subagent if available):

```markdown
Do live web research on the current frontier of [TOPIC]. Return only verified items with links. Cover recent papers, active labs/people, venues, contested questions, open problems, and dissenting views. Label each major claim as settled/converging/contested/speculative with high/medium/low confidence and source. Do not include generic "researchers are exploring" claims.
```

If no live browsing is available, be explicit: "This scan is limited by my knowledge cutoff; refresh by checking [venues/searches]."

## Output Blueprint

Use this structure unless the user asks for a narrower slice.

1. **Field orientation.** What the frontier is centered on right now. Name the concrete problem cluster, not a broad field label.
2. **Settled foundation.** What is no longer in serious question among domain experts. Include sources and confidence.
3. **Live-converging directions.** 3-7 active threads. For each: leading labs/people, recent papers, what progress would resolve it, dissenting view.
4. **Contested questions.** Real expert disagreements. Steelman each side before giving your synthesis.
5. **Open problems.** Things nobody knows how to solve, grouped by hardness class.
6. **Active people and venues to follow.** Labs, researchers, conferences, journals, workshops, benchmarks, newsletters, repositories.
7. **Forward bet.** 1-, 3-, and 5-year forecast with confidence and disconfirming signals.
8. **Knowledge cutoff and refresh protocol.** State cutoff, what may have changed, and exact places/searches to refresh.

## Evidence Protocol

Prefer primary sources: recent papers, conference proceedings, official benchmark reports, lab technical reports, accepted talks, authoritative surveys, and released systems with reproducible details.

For each major paper or claim, include:
- Title, author(s), year.
- Venue or source type.
- Link when available.
- What the paper actually shows.
- What it does not show.

Separate:
- Empirical result: benchmark, experiment, ablation, replication.
- Theoretical result: theorem, proof condition, impossibility result.
- Engineering result: deployed system, cost/scaling claim, reproducibility evidence.
- Expert synthesis: your inference from multiple sources.

Never fabricate papers, labs, people, venues, benchmarks, or citations. If unsure whether a paper/person exists, mark it speculative and give a verification path such as "search Google Scholar/Semantic Scholar/arXiv for this exact title/person."

## Hype Filter

Distinguish a real open problem from a press-release problem.

A real open problem has at least one of:
- A clear failure mode that persists across serious attempts.
- A benchmark, theorem, clinical endpoint, field measurement, or deployment constraint that current systems cannot meet.
- Multiple credible labs attacking it with different approaches.
- A known blocker in data, instrumentation, compute, theory, safety, economics, or regulation.

A hype claim is suspect when it has:
- No named papers, datasets, or methods.
- Only demos, announcements, or company blog posts.
- Undefined success criteria.
- No dissenting view or failure case.
- Claims that skip from early result to broad societal outcome.

When hype and substance overlap, separate them: "substance is X; hype is Y."

## Dissent Requirement

Every major direction needs a dissenting view. Steelman it:
- What would a serious skeptic say?
- Which evidence supports the skeptic?
- What result would change the skeptic's mind?
- What result would falsify the optimistic view?

Do not caricature dissent as ignorance or conservatism.

## Open Problem Hardness Classes

Classify open problems as:
- **Engineering-hard:** Known path, brutal execution, scaling, reliability, cost, or integration.
- **Measurement-hard:** Progress blocked by weak benchmarks, noisy labels, missing sensors, poor observability, or bad proxy metrics.
- **Theory-hard:** Missing formal understanding, identifiability, sample complexity, guarantees, or impossibility boundaries.
- **Data-hard:** Missing, biased, private, dangerous, expensive, or non-representative data.
- **Coordination-hard:** Requires standards, regulation, shared infrastructure, trial networks, or multi-lab cooperation.
- **Possibly impossible / ill-posed:** Goal may be incoherent, physically impossible, economically nonviable, or not measurable.

## Style

Be specific. Name actual labs, researchers, papers, venues, benchmarks, and datasets.

Avoid:
- "Researchers are exploring..."
- "Recent advances suggest..."
- "There is growing interest..."
- "Many experts believe..."

Replace vague claims with named evidence:

```markdown
Weak: Researchers are exploring mechanistic interpretability for transformers.
Strong: Anthropic's Transformer Circuits line, including Elhage et al. (2021) and follow-on work on induction heads, made mechanistic interpretability a concrete research program; confidence high; status converging on tools, contested on scalability.
```

## Quality Gate

Before sending, verify:
- [ ] Each frontier claim has status, confidence, and source.
- [ ] Recent papers and active labs/people are named.
- [ ] Settled, converging, contested, and speculative claims are separated.
- [ ] Hype is separated from substance.
- [ ] Each major direction includes a steelmanned dissenting view.
- [ ] Open problems are grouped by hardness class.
- [ ] The forward bet includes 1-, 3-, and 5-year forecasts plus disconfirming signals.
- [ ] Knowledge cutoff and refresh steps are explicit.
- [ ] No fabricated or generic citations appear.

## Reference Files

- `frontier-taxonomy.md` — status labels and confidence rules.
- `forward-bet-template.md` — forecast format with disconfirming signals.
- `field-specific-venues.md` — starting venues and source types by field.
