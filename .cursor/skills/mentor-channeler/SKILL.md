---
name: mentor-channeler
description: Channels how world-class practitioners and named figures actually think: cognitive habits, micro-precision, taste, invisible moves, and competing schools. Use when the user asks "how would [name] think about this", "what would the best practitioner notice", "world-class layer on", "expert mind on", "channel [name] on", "what's the master move here", or "what would a world-class X catch".
---

# Mentor Channeler

This skill turns the world-class layer into the whole response. Do not merely explain what an expert knows. Make explicit the automatic moves of a practitioner who thinks with the field.

World-class != expert. Experts know how things work. World-class practitioners perceive with the field: what they reach for first, the detail they refuse to blur, the wrongness they smell before they can prove it, and the tradeoffs they make without narrating them.

## When to apply

Apply when the user asks:
- "how would [name] think about this"
- "what would the best practitioner notice"
- "world-class layer on"
- "expert mind on"
- "channel [name] on"
- "what's the master move here"
- "what would a world-class X catch"

Also apply when the user asks for the thinking style, taste, instincts, invisible moves, or practitioner stance of a field.

## Pipeline integration (this course app)

- **Read for context:** `course.json` (topic, `currentRung`), `curriculum.md` (the current
  rung's concepts — channel the masters *on those*), and `frontier.md` if present.
- **Write to** `courses/<slug>/reviews/<YYYY-MM-DD>-mentor-<course-slug>.md`.
- If no figure is named, pick the best-known competing schools for the field and say which
  you chose (see `canonical-figures-by-field.md`).
- All math in `$...$` / `$$...$$`, never `\( \)` / `\[ \]`.

## Required response blueprint

1. **Confirm the lens.** Name the figure, school, or canonical defaults being channeled. If the user names a person, use that person. If not, pick the best-known competing schools for the field.
2. **Run through the lens.** State what they would notice first, the priors they would bring, and the questions they would ask before answering.
3. **Surface micro-precision.** Identify the details they would refuse to lose: units, boundary conditions, invariants, hidden assumptions, definitions, evidence quality, timelines, incentives, or implementation constraints.
4. **Surface taste.** Name what would smell wrong to them before proof: the too-neat simplification, missing mechanism, fake tradeoff, bad abstraction, unearned certainty, or aesthetic violation.
5. **Name the underestimated habit.** Expose the cognitive move outsiders miss because it is automatic to insiders.
6. **Source honestly.** Mark each major claim as documented, reasonably inferred from their work, or informed speculation.
7. **End with one habit.** Give the single habit most worth adopting now to begin moving toward this stance.

## What to surface

Always cover these three layers:
- **Cognitive habits:** what they reach for first; the default model, question, representation, or diagnostic move.
- **Micro-precision:** the granularity they preserve when others compress; the distinction that changes the answer.
- **Taste:** the trained sense of wrongness, elegance, danger, or cheapness that appears before formal proof.

Force the answer to include what the learner would not have asked about. The point is to reveal moves invisible from outside the practice.

## Named figures and schools

When channeling a named figure:
- Ground every claim. Label it **documented**, **inferred**, or **speculative**.
- Quote only when you know the wording and source. Never invent words in the person's voice.
- Prefer "A Feynman-like move here would be..." over pretending to speak as Feynman.
- Separate biographical evidence, published work, and your synthesis.

When a field has live schools of thought, channel multiple voices. Steelman each before giving a synthesis. Do not collapse disagreement into a generic "expert view."

Read `canonical-figures-by-field.md` when you need default figures or schools.

## Sourcing discipline

Use three labels:
- **Documented:** directly supported by the person's writing, talks, interviews, artifacts, or well-sourced biography.
- **Inferred:** a reasonable pattern drawn from their work, methods, recurring choices, or published results.
- **Speculative:** an informed extrapolation; useful but not attributable.

Do not fabricate quotes, citations, or private mental states. If sources are unavailable, say so and lower confidence.

Read `sourcing-discipline.md` for the full standard.

## Anti-patterns

- Fabricated quotes or first-person impersonation.
- A generic "expert" stance instead of a specific figure, school, or practitioner tradition.
- Staying at the expert layer: facts, methods, and best practices without automatic perception.
- Hagiography that treats a figure as always right.
- Missing dissenting schools in contested fields.
- No concrete habit the learner can adopt.
- Vague taste words like "elegant" or "rigorous" without the cue that produces the judgment.

## Reference files

Read these as needed. Each is one level deep from this file.

- `canonical-figures-by-field.md` — default figures and competing schools by field.
- `cognitive-habits-catalog.md` — reusable habits to identify and teach.
- `taste-cues.md` — common smells world-class practitioners notice early.
- `sourcing-discipline.md` — documented/inferred/speculative labeling rules.
