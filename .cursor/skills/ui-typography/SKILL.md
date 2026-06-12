---
name: ui-typography
description: Professional typography rules for UI design, web applications, and all screen-based text. Auto-applies when generating HTML/CSS/React/JSX containing visible text. Enforces correct quotes, dashes, ellipses, spacing, hierarchy, and layout. Use when creating UI components, landing pages, dashboards, or when asked to "fix the typography", "make this look professional", or reviewing any interface with visible text. Source: Matthew Butterick's Practical Typography.
disable-model-invocation: true
---

# UI Typography

Source: bencium/bencium-marketplace (typography skill, based on Matthew Butterick's Practical Typography).

**ENFORCEMENT MODE:** When generating ANY HTML/CSS/React/JSX with visible text, apply every rule below silently — do not ask, do not explain, just produce correct typography.

## Characters

### Quotes — Always Curly
- Double: `"` `"` (`&ldquo;` `&rdquo;`)
- Single / Apostrophe: `'` `'` (`&lsquo;` `&rsquo;`)
- Apostrophes always point down (= closing single quote)

**JSX Warning:** Unicode escapes (`\u2019`) do NOT work in JSX text content — render literally.
```jsx
// WRONG — renders as \u2019
<p>Don\u2019t do this</p>

// CORRECT — paste actual UTF-8 character
<p>Don't do this</p>

// ALSO CORRECT — JS expression
<p>Don{'\u2019'}t do this</p>
```

### Dashes — Three Distinct Characters
| Character | HTML | Use |
|-----------|------|-----|
| - (hyphen) | `-` | Compound words (cost-effective) |
| – (en dash) | `&ndash;` | Ranges (1–10), connections |
| — (em dash) | `&mdash;` | Sentence breaks—like this |

Never use `--` or `---`.

### Ellipsis — One Character
`…` (`&hellip;`), not three periods. Space before and after.

### Other
- Multiplication: `×` not `x`
- Copyright: `©` not `(c)`. "Copyright ©" is redundant — word OR symbol, not both.
- Trademark: `™` `®` (superscripts, no space before)
- Foot/inch: STRAIGHT marks `'` and `"` (the one exception to curly rule)

## Spacing

- **One space** after punctuation. Always. Never two.
- Use `&nbsp;` to prevent line breaks: `§&nbsp;42`, `Fig.&nbsp;3`, `©&nbsp;2026`

## Text Formatting

- **Bold OR italic.** Never combine.
- **Underlining:** Never in UI. For web links: `text-decoration-thickness: 1px; text-underline-offset: 2px`
- **ALL CAPS:** Only for short headings/labels, always with `letter-spacing: 0.06em`
- **Small caps:** Only with real OpenType `smcp` feature — never fake scaled caps

## Typography Scale

- Web body: 15–25px (never 12px — that's a typewriter relic)
- Fluid scaling: `font-size: clamp(16px, 2.5vw, 20px)`
- Always: `font-feature-settings: "kern" 1; text-rendering: optimizeLegibility;`
- Tabular numbers for data: `font-variant-numeric: tabular-nums lining-nums`

## Line Length & Spacing

- **Line length:** 45–90 characters. CSS: `max-width: 65ch` on text containers
- **Line height:** 1.2–1.45 (120–145% of point size)
- **Kerning:** Always on. No exceptions.

## Text Alignment

- **Default:** Left-align for web
- **Justified:** Only with `hyphens: auto` — browser engines are crude otherwise
- **Centered:** Sparingly, only for short titles (<1 line). Never whole text blocks

## Paragraph Separation

Choose ONE, never both:
- First-line indent: `text-indent: 1.5em`
- Space between: `margin-bottom: 0.75em`

## Headings

```css
h1, h2, h3, h4, h5, h6 {
  text-wrap: balance;
  hyphens: none;
  font-feature-settings: "kern" 1;
  letter-spacing: -0.02em; /* for display sizes */
}
```

- Space above > space below (heading relates to text that follows)
- Use bold, not italic for headings — stands out better
- Max 3 levels

## Tables

- Remove borders, add padding. Data creates an implied grid.
- Keep only thin rule under header row
- `padding: 0.5em 1em`
- Right-align numbers, use tabular figures for numeric columns

## Responsive

Scale `font-size` and container `width` together. Always `max-width` on text containers — never edge-to-edge text. Mobile minimum: `padding: 0 1rem` on text containers.

## CSS Baseline Template

```css
:root {
  font-size: clamp(16px, 1.5vw, 20px);
  line-height: 1.4;
  font-feature-settings: "kern" 1, "liga" 1;
  text-rendering: optimizeLegibility;
  -webkit-font-smoothing: antialiased;
}

.prose {
  max-width: 65ch;
  text-wrap: pretty;
}

h1, h2, h3 {
  text-wrap: balance;
  hyphens: none;
  line-height: 1.1;
}

/* Numbers in data tables */
.numeric {
  font-variant-numeric: tabular-nums lining-nums;
  text-align: right;
}

/* ALL CAPS labels */
.label {
  text-transform: uppercase;
  letter-spacing: 0.06em;
  font-size: 0.75em;
}
```
