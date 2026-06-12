---
name: yc-web-design-strategy
description: Strategic web design consultant for landing pages, marketing sites, and product pages. Use when building a landing page, reviewing a site's messaging, writing hero copy or CTAs, auditing for "AI slop", planning page information architecture, or critiquing an existing site. Triggers on: "landing page", "above the fold", "hero section", "conversion", "value proposition", "social proof", "product page", "does this look AI-generated", "homepage copy", "CTA".
disable-model-invocation: true
---

# Web Design Strategy

Source: maxbogo/yc-web-design-strategy-skill (based on YC's Design Review series).

**Core principle:** Design strategy comes before visual execution. A beautiful site that says the wrong thing, to the wrong audience, in the wrong order, will always lose to a plain site with clear messaging.

## 1. Stage-Aware Design

Identify lifecycle stage before writing a line of copy or code:

| Stage | Design Approach |
|-------|----------------|
| **Pre-launch / Early** | Build mystery. Faded/stylized screenshots. Waitlist/email capture. Single-page. Simple focused message. |
| **Growth** | Brand recognition. Signature accent colors, detailed feature breakdowns, high-res product screenshots, multiple CTAs. |
| **Mature** | Information depth. Sub-sections, roadmaps, security pages, enterprise tiers. Restrained, authoritative palette. |

Mimicking mature polish when pre-launch creates a trust deficit. A mature product with a single waitlist page signals neglect.

## 2. The Five-Second Filter

Every landing page must answer these within 5 seconds:

1. **What is it?** — Plain, specific language. "A chat app" not "A synergy platform."
2. **Who is it for?** — Name the audience. "For technical project managers" beats "For teams."
3. **To what end?** — State the immediate benefit or outcome.
4. **Why should they care?** — What makes this better than the status quo?

Only massive established platforms can say "Where work happens." Startups need specific jargon as a high-value filter.

### The Pyramid of Clarity

1. **Apex** — Sharp value proposition (hero section)
2. **Expanding context** — Feature narratives with visual proof as user scrolls
3. **Functional depth** — Docs, pricing, security (separate pages for mature products)

## 3. Avoiding "AI Slop" Patterns

Originality is a proxy for product quality. Flag and eliminate:

**Visual slop:**
- Purple gradients and default drop shadows (the #1 "AI made this" signal)
- Generic bento-box grids (3×2 with simple icons, no product context)
- Google-style fake dashboards with primary-color callouts (red/yellow/green/blue)
- Floating cubes, abstract 3D shapes, hero graphics with no product evidence

**Micro-detail failures:**
- Inconsistent spacing, double spaces in headlines, stray periods
- Hard-coded timestamps or placeholder data visible in screenshots
- "Style soup" — mixing 5+ font treatments
- Low-contrast text (light-on-light, yellow on white)
- Tiny or awkwardly sized logos

**Copy slop:**
- Every Word Capitalized In Testimonials (screams AI-generated)
- Vague social proof: "Great tool!" instead of "Saved 500 hours on manual QA"
- Undefined internal jargon without explanation

## 4. Interaction Design Rules

**Do:**
- Motion to draw attention to primary CTA
- Subtle hover color shifts/glows to indicate clickability
- Scroll-triggered reveals that feel natural

**Don't:**
- Scroll-jack (hijack native scrolling)
- Loop background animations (meteors, flickering cards, constant motion)
- Hide information behind hover states (breaks on mobile)
- "Link salad" in the hero — simultaneous links to Discord, GitHub, Twitter, Docs

## 5. Conversion Optimization

- **Demo paradox**: "Book a Demo" asks for 20-minute commitment. Offer a taste first — in-browser prompts, interactive sandboxes, short product videos.
- **CTA discipline**: One clear goal per scroll segment. Don't stack competing CTAs.
- **Social proof standards**: Real names, real titles, real company logos (B&W for cleanliness). Specific outcomes over generic praise.

## 6. Workflow

**Building a new page:**
1. Identify lifecycle stage
2. Draft copy passing the Five-Second Filter
3. Plan IA using the Pyramid of Clarity
4. Build (use `frontend-design` skill for visual execution)
5. Audit against slop checklist

**Reviewing/critiquing an existing page:**
1. Evaluate stage-appropriateness first
2. Run the Five-Second Filter
3. Check for AI slop patterns
4. Audit interaction design and conversion flow
5. Provide specific, actionable feedback by severity
