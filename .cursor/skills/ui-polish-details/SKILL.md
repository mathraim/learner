---
name: ui-polish-details
description: Design engineering principles for making interfaces feel polished and premium. Use when building UI components, reviewing frontend code, implementing animations, hover states, shadows, borders, typography micro-details, micro-interactions, enter/exit animations, or any visual detail work. Triggers on: "make it feel better", "UI polish", "feels off", "design details", stagger animations, border radius, optical alignment, font smoothing, tabular numbers, image outlines, box shadows, "too basic", "lacks depth".
disable-model-invocation: true
---

# Details That Make Interfaces Feel Better

Source: jakubkrehel/make-interfaces-feel-better (based on Jakub Krehel's design engineering articles).

Great interfaces rarely come from a single thing — it's a collection of small details that compound.

## Quick Reference

| Category | Principles |
|----------|-----------|
| Typography | text-wrap balance/pretty, font smoothing, tabular numbers |
| Surfaces | Concentric border radius, optical alignment, shadows over borders, image outlines, 40px hit areas |
| Animations | Interruptible transitions, split+stagger enters, subtle exits, contextual icon animations, scale on press |
| Performance | No `transition: all`, `will-change` sparingly |

## Core Principles

### 1. Concentric Border Radius
Outer radius = inner radius + padding. Mismatched radii on nested elements is the #1 thing that makes interfaces feel off.
```css
/* Card (padding: 8px) wrapping button with radius 8px */
.card { border-radius: 16px; }   /* 8 + 8 */
.inner-button { border-radius: 8px; }
```

### 2. Optical Over Geometric Alignment
When geometric centering looks off, align optically. Buttons with icons, play triangles, asymmetric icons — adjust manually.

### 3. Shadows Over Borders
Layer multiple transparent `box-shadow` values for natural depth. Shadows adapt to any background; solid borders don't.

### 4. Interruptible Animations
Use CSS `transition` for interactive state changes (can be interrupted mid-animation). Reserve `@keyframes` for staged sequences that run once.

### 5. Split and Stagger Enter Animations
Don't animate a single container. Break content into semantic chunks and stagger each with ~100ms delay.

### 6. Subtle Exit Animations
Use a small fixed `translateY` instead of full height. Exits should be softer than enters.

### 7. Contextual Icon Animations
Animate with `opacity`, `scale`, and `blur`. Values: scale `0.25→1`, opacity `0→1`, blur `4px→0px`.
- With Framer Motion: `transition: { type: "spring", duration: 0.3, bounce: 0 }` (bounce MUST be 0)
- Without: keep both icons in DOM (one absolute-positioned), cross-fade with CSS `cubic-bezier(0.2, 0, 0, 1)`

### 8. Font Smoothing
```css
body { -webkit-font-smoothing: antialiased; }
```
Apply to root layout on macOS for crisper text.

### 9. Tabular Numbers
```css
.counter { font-variant-numeric: tabular-nums; }
```
For any dynamically updating numbers — prevents layout shift.

### 10. Text Wrapping
```css
h1, h2, h3 { text-wrap: balance; }
p { text-wrap: pretty; }  /* prevents orphans */
```

### 11. Image Outlines
Add subtle 1px outline with low opacity:
```css
/* Light mode */
img { outline: 1px solid rgba(0, 0, 0, 0.1); }
/* Dark mode */
img { outline: 1px solid rgba(255, 255, 255, 0.1); }
```
Must be pure black/white — never a tinted neutral (picks up surface color, looks like dirt).

### 12. Scale on Press
```css
button:active { transform: scale(0.96); transition: transform 100ms; }
```
Always `0.96`. Never below `0.95` — feels exaggerated. Add a `static` prop to disable when motion distracts.

### 13. Skip Animation on Page Load
Use `initial={false}` on `AnimatePresence` to prevent enter animations on first render.

### 14. Never Use `transition: all`
```css
/* Bad */
transition: all 200ms;
/* Good */
transition: transform 200ms, opacity 200ms;
```

### 15. Use `will-change` Sparingly
Only for `transform`, `opacity`, `filter`. Never `will-change: all`. Only add when you notice first-frame stutter.

### 16. Minimum Hit Area
Interactive elements: at least 40×40px. Extend with pseudo-element if the visible element is smaller.

## Common Mistakes → Fixes

| Mistake | Fix |
|---------|-----|
| Same border radius on parent and child | `outerRadius = innerRadius + padding` |
| Icons look off-center | Adjust optically with padding or fix SVG directly |
| Hard borders between sections | Layered `box-shadow` with transparency |
| Jarring enter/exit animations | Split, stagger, keep exits subtle |
| Numbers cause layout shift | `tabular-nums` |
| Heavy text on macOS | `antialiased` to root |
| Animation plays on page load | `initial={false}` on `AnimatePresence` |
| `transition: all` | Specify exact properties |
| First-frame stutter | `will-change: transform` (sparingly) |
| Tiny hit areas | Pseudo-element to 40×40px |

## Review Checklist

- [ ] Nested rounded elements use concentric border radius
- [ ] Icons are optically centered, not just geometrically
- [ ] Shadows used instead of borders where appropriate
- [ ] Enter animations split and staggered
- [ ] Exit animations subtle
- [ ] Dynamic numbers use `tabular-nums`
- [ ] Font smoothing applied (`antialiased`)
- [ ] Headings use `text-wrap: balance`
- [ ] Images have subtle 1px outline
- [ ] Buttons use `scale(0.96)` on press
- [ ] `AnimatePresence` uses `initial={false}` for default-state elements
- [ ] No `transition: all`
- [ ] `will-change` only on transform/opacity/filter
- [ ] Interactive elements: ≥40×40px hit area

## Review Output Format

Present changes as a markdown table with **Before** and **After** columns. Group by principle. One row per diff.
