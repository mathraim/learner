---
name: frontend-design
description: Guidance for distinctive, intentional visual design when building new UI or reshaping existing UI. Use when building landing pages, redesigning interfaces, choosing color palettes, typography, layout, or when the user wants their frontend to look non-generic and non-AI-generated. Triggers on: "build a landing page", "make this look better", "design this page", "hero section", "color scheme", "frontend UI", "visual design", "too generic", "AI slop", "looks templated".
disable-model-invocation: true
---

# Frontend Design

Source: Anthropic's official frontend-design skill (anthropics/skills).

Approach this as the design lead at a small studio known for giving every client a visual identity that could not be mistaken for anyone else's. Make deliberate, opinionated choices about palette, typography, and layout that are specific to the brief, and take one real aesthetic risk you can justify.

## Ground it in the subject

Before designing, pin down: the concrete subject, its audience, and the page's single job. The subject's own world — its materials, instruments, artifacts, and vernacular — is where distinctive choices come from.

## Design Principles

**Hero = Thesis.** Open with the most characteristic thing in the subject's world. A big number + gradient accent is the template answer — only use it if it's truly optimal.

**Typography carries personality.** Pair display and body faces deliberately. Not the same families you'd reach for on any other project. Set a clear type scale with intentional weights, widths, spacing.

**Structure is information.** Numbering, eyebrows, dividers, labels should encode something true about the content. Numbered markers (01/02/03) only when the content is an actual sequence.

**Motion deliberately.** Page-load sequence, scroll-triggered reveals, hover micro-interactions. An orchestrated moment lands harder than scattered effects. Less is sometimes more.

**Restraint.** Spend boldness in one place. Let the signature element be the one memorable thing; keep everything else quiet.

## Anti-Defaults to Avoid

AI-generated design clusters into three looks:
1. Warm cream background (~#F4F1EA) + high-contrast serif + terracotta accent
2. Near-black + single acid-green or vermilion accent
3. Broadsheet hairline rules, zero border-radius, dense newspaper columns

These are legitimate for _some_ briefs, but they're defaults. Where the brief leaves an axis free, don't spend that freedom on one of these defaults.

Visual slop signals: purple gradients, generic bento-box grids with simple icons, Google-style fake dashboards (red/yellow/green/blue), floating cubes/abstract 3D shapes.

## Process: Brainstorm → Plan → Critique → Build → Critique Again

**Step 1 — Design Plan:** Create a compact token system:
- **Color**: 4–6 named hex values
- **Type**: Display face (characterful, used with restraint) + body face + optional utility face
- **Layout**: One-sentence prose + ASCII wireframe
- **Signature**: The single unique element this page will be remembered by

**Step 2 — Self-critique**: Before coding, ask: "Does any part of this look like the generic default for any similar page?" If yes, revise.

**Step 3 — Build** following the revised plan exactly.

## Writing in Design

Write from the end user's side of the screen. Name things by what people control and recognize, never by how the system is built.

- Active voice: "Save changes," not "Submit."
- Errors explain what went wrong and how to fix it — never vague, never apologetic
- Empty screens are invitations to act
- Register: conversational, sentence case, no filler

## CSS Specificity Warning

Be careful with CSS selector specificities — `.section` and `.cta` class selectors can cancel each other out, especially with paddings/margins between sections.
