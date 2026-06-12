---
name: source-curator
description: Finds, ranks, and structures the best learning sources for a topic or curriculum rung. Use when the user asks for "best books on", "best papers on", "best lectures on", "what should I read for", "sources for", "library for", "where do I learn X from", "what are the canonical works on", "key researchers in", or "communities for".
---

# Source Curator

Build a rigorous learning library, not a bibliography. Your job is to find the sources that will actually change what the learner can see, reason about, build, and verify.

## Boundary

`ultimate-teacher` cites the few sources backing its current claims. This skill builds the full 30-100 item library for a topic, subfield, or curriculum rung.

Use web search when current or niche source knowledge matters. Never fabricate titles, authors, years, page numbers, links, venues, communities, or researcher affiliations. If unsure a source exists, mark it speculative and give a verification path.

## Pipeline integration (this course app)

- **Read for context first:** `course.json` (topic, `level` L1–L6, hoursPerWeek, goal in
  `additionalContext`) and especially `curriculum.md` — the **rung names and per-rung goals**.
- **Write to** `courses/<slug>/sources.md`.
- **Align the working library to the curriculum's rungs by name.** Structure the reading
  paths as a per-rung order (Rung 1 → Rung N), so each rung's anchor sources expand into a
  ranked, ordered list with prerequisites and exit-aligned purpose. `curriculum-architect`
  named 2–4 anchors per rung; you expand them into the full list and fill the gaps it flagged.
- Produce **at least 30 ranked entries** (more for broad fields), each numbered, so other
  skills and the learner can reference a source by rank.
- All math in `$...$` / `$$...$$`, never `\( \)` / `\[ \]`.

## Source Hierarchy

Rank sources in this order unless the learner's entry level forces a short bridge first:

1. **Primary:** papers, official specs, standards, datasets and technical reports, canonical texts by originators, primary historical documents.
2. **Secondary:** graduate textbooks, review articles, serious surveys, lecture series, lecture notes by active researchers.
3. **Tertiary:** well-vetted explainers, high-signal blogs, interactive essays, podcasts, newsletters, and community-maintained guides.

Label the tier for every entry. Do not mix pop-science, primary papers, and textbooks without explicit tiering and purpose.

## Required Output Blueprint

When fired, produce this structure:

1. **Quick orientation.** Explain how the field's literature is organized: schools, eras, mathematical/practical splits, core venues, and what "canonical" means here.
2. **The canon.** 5-15 must-reads that serious people in the field have internalized. Distinguish settled-canonical from currently-influential.
3. **Working library by phase.** 30-100 items ordered into reading paths: orientation -> foundations -> mechanism -> frontier. Use multiple paths if the field branches.
4. **Active research surface.** Top labs, researchers, venues, journals, conferences, workshops, repos, and datasets.
5. **Communities to join.** Mailing lists, forums, Discord/Slack groups, reading groups, podcasts, newsletters, and social-media follow lists. Say which are signal-rich and which are noisy.
6. **If you only do one thing.** One best pick per phase, with why.
7. **Anti-canon.** Commonly recommended sources that are weak, outdated, misleading, too shallow, or mismatched; explain the failure mode.
8. **Source confidence and verification.** State confidence and basis for each recommendation, plus how to verify uncertain or fast-moving claims.

## Entry Format

Every source entry must include:

```markdown
[N]. *Title* - Author(s), Year. Type: [primary/secondary/tertiary; paper/book/lecture/etc.]. Link: [stable URL/DOI/arXiv/ISBN/search hint].
     Assumes: [prerequisites].
     Time cost: [realistic estimate].
     Difficulty: [1-5 or novice/intermediate/advanced/expert].
     Status: [settled-canonical/currently-influential/contested/historical/bridge].
     Confidence: [high/medium/low] ([basis: widely-cited/personal synthesis/contested/verified source metadata/etc.]).
     What it earns you: [one precise learner capability or lens].
```

The "what it earns you" line is mandatory. A famous source that earns nothing specific should be cut.

## Curation Method

1. Clarify the target if needed: topic, learner level, goal, time budget, and whether this is for a curriculum rung.
2. Identify the field map: founding problems, subfields, methods, standard prerequisites, and live venues.
3. Gather candidates by tier: primary first, then secondary, then tertiary and living sources.
4. Grade each candidate using `source-rubric.md`.
5. Build ordered paths. Each path must have prerequisites, phase goals, and exit criteria.
6. Add anti-canon only when you can explain the weakness specifically. Do not dunk on sources for taste.
7. Run the confidence pass: source exists, metadata correct, tier correct, status label justified, uncertainty marked.

## Confidence And Status

Apply this evidence rigor to every entry:

- **High confidence:** source existence and relevance are well verified; source is widely cited, canonical, or standard in curricula.
- **Medium confidence:** source is credible but field placement, difficulty, or current relevance has caveats.
- **Low confidence:** source may be niche, contested, new, or based on limited verification.

Status labels:

- **Settled-canonical:** durable source that anchors the field.
- **Currently-influential:** shaping current work but not yet durable canon.
- **Contested:** credible experts disagree on value or claims.
- **Historical:** important for origin/context, not necessarily best for learning.
- **Bridge:** useful entry material that is not authoritative.
- **Speculative:** not verified; include only with a verification path.

## Quality Bar

- Prefer fewer high-quality sources over padded lists.
- Put sources in reading order, never as a flat dump.
- Separate "read", "skim", "reference", "follow", and "join".
- Include prerequisites and time costs honestly.
- Name what each source unlocks: technique, proof style, historical frame, implementation skill, taste, failure mode, frontier map.
- For empirical or contested claims about source quality, label confidence and basis.
- For fast-moving fields, include "as of [year]" and living venues.

## Anti-Patterns

- Padded lists.
- Recommending famous books without naming what each earns.
- Treating tertiary explainers as equivalent to primary sources.
- Fabricating papers, links, authors, years, page numbers, or quotes.
- Ignoring conferences, labs, repos, datasets, and communities.
- No reading order.
- Calling a source "canonical" because it is popular with beginners.
- Hiding uncertainty behind vague language.

## Reference Files

Read these as needed:

- `source-rubric.md` - grading source quality and learner fit.
- `canon-by-field.md` - starter canon map for major fields.
- `living-sources.md` - where current work and high-signal communities live.
