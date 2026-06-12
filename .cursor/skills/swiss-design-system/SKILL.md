---
name: swiss-design-system
description: Teaches AI agents Swiss International Style design principles for clean, disciplined, timeless UI. Use when building editorial layouts, data-dense interfaces, documentation sites, developer tools, or any UI that should feel authoritative, minimal, and structurally rigorous. Triggers on: "Swiss design", "International Style", "editorial layout", "grid system", "grotesque typography", "minimal UI", "disciplined design", "make it look like Linear/Vercel/Raycast".
disable-model-invocation: true
---

# Swiss Design System

Source: swiss.ziki.boo (zeke/swiss-design-skill).

The International Typographic Style from Zürich and Basel in the 1950s. Grotesque sans-serif typography, mathematical grid, generous whitespace, restrained color — implemented in Tailwind CSS.

> "The grid system is an aid, not a guarantee. It permits a number of possible uses and each designer can look for a solution appropriate to his personal style." — Josef Müller-Brockmann

## Core Principles

1. **Objective clarity** — design serves communication, not decoration
2. **Visual order** — hierarchy through structure, not decoration
3. **Grid discipline** — 12-column mathematical grid, 8px base unit
4. **Functional beauty** — restraint as aesthetic

## Typography

**Rule:** Grotesque sans-serif only. No decorative typefaces.

**Google Fonts ranked by Swiss fidelity:**
1. IBM Plex Sans (fidelity: 96) — preferred for technical/developer contexts
2. Hanken Grotesk (fidelity: 92)
3. Barlow (fidelity: 88)
4. Host Grotesk (fidelity: 84)
5. DM Sans (fidelity: 79)

**Type scale (Tailwind):**
```html
<!-- Display — 80px, normal weight, tight tracking -->
<h1 class="text-[80px] font-normal tracking-tight leading-none">

<!-- H1 — 60px -->
<h1 class="text-6xl font-normal tracking-tight leading-tight">

<!-- H2 — 48px -->
<h2 class="text-5xl font-normal tracking-tight leading-snug">

<!-- Body — 18px, relaxed, max 60ch -->
<p class="text-lg font-normal leading-relaxed max-w-[60ch]">

<!-- Caption — 12px, wide tracking, uppercase -->
<span class="text-xs tracking-widest uppercase">

<!-- Mono -->
<code class="font-mono text-[15px]">
```

**Weight ladder:** Light 300 → Normal 400 → Medium 500 → Semi 600 (no bold/black)

## Color System

**Rule:** Grayscale with ONE accent color. Use opacity to create hierarchy — never change the hue.

```css
/* Opacity hierarchy rule */
.text-primary   { color: rgb(var(--stone-900) / 1.0); }    /* 100% */
.text-secondary { color: rgb(var(--stone-900) / 0.7); }    /* 70% */
.text-tertiary  { color: rgb(var(--stone-900) / 0.5); }    /* 50% */
.text-muted     { color: rgb(var(--stone-900) / 0.3); }    /* 30% */
```

**NEVER** use mid-scale neutrals (stone-400–700) for text hierarchy. Reduce opacity instead.

**Accent palette (pick ONE per project):**
- Swiss Red: `#C8102E` — institutional, authoritative
- Cobalt: `#003B8E` — technical, trust
- Golden: `#F0B429` — editorial, editorial
- Forest: `#2D6A4F` — natural, calm

## Grid System

12-column grid, 8px base unit, generous whitespace.

```html
<!-- Section wrapper -->
<section class="py-16 md:py-24 lg:py-32 border-b border-stone-200 dark:border-stone-800">
  <div class="max-w-6xl mx-auto px-4 md:px-8">
    <!-- content -->
  </div>
</section>

<!-- Standard grid -->
<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-8">

<!-- Fluid type -->
<h1 class="text-4xl md:text-6xl lg:text-7xl font-normal tracking-tight">
```

## Responsive Rules

- Mobile first. Always. Default classes target mobile; breakpoint prefixes layer in structure.
- `grid-cols-1` default, then `md:grid-cols-2`, `lg:grid-cols-3`
- 44px minimum touch targets: `min-h-[44px]`
- Wrap wide tables: `<div class="overflow-x-auto">`

```css
/* Common failure: tables without overflow */
/* ✗ */ <table>
/* ✓ */ <div class="overflow-x-auto"><table>
```

## Dark Mode

System preference via `prefers-color-scheme`. Same hierarchy principles apply — use opacity, not different hues.

```html
<html class="dark">  <!-- adds dark: variant support -->
```

## What This Style Is NOT

- No decorative typefaces, script fonts, or display serifs
- No gradients (except data visualization when necessary)
- No drop shadows (use borders or opacity instead)
- No rounded corners beyond `rounded-sm` on small elements (prefer sharp)
- No more than 1 accent color per project
- No animations except subtle hover transitions (opacity, color)

## Anti-Patterns

Swiss design rejects:
- Bento box layouts with icon grids
- Gradient backgrounds
- Floating 3D elements
- Multiple accent colors
- Decorative dividers
- Centered body text (only for very short headings)
