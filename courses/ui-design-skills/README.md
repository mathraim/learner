# UI Design Skills for AI Agents
### A Complete Guide to the awesome-ai-tools-for-ui Ecosystem

This guide covers everything extracted from [awesome-ai-tools-for-ui](https://github.com/maxbogo/awesome-ai-tools-for-ui) — what's installed in your `.cursor/skills/`, what you can install via `npx`, and how to use each resource.

---

## What's Installed in Your `.cursor/skills/`

These 6 skills are now available in every chat session in this workspace:

| Skill | Trigger It With |
|-------|----------------|
| `frontend-design` | "design this page", "make UI look distinctive", "landing page" |
| `ui-polish-details` | "UI polish", "feels off", "make it feel better", animations, hover states |
| `yc-web-design-strategy` | "landing page strategy", "hero copy", "review this site", "AI slop" |
| `web-design-guidelines` | "review my UI", "accessibility audit", "check best practices" |
| `ui-typography` | any HTML/CSS/React with visible text (auto-applies) |
| `swiss-design-system` | "Swiss style", "minimal editorial UI", "make it look like Linear/Vercel" |
| `design-md-library` | "make it look like Stripe/Apple/Notion/etc." |

### How to activate them

You can activate any skill by:

1. **Mentioning it by name:** "use the frontend-design skill to redesign this hero section"
2. **Using a slash command:** `/frontend-design` (if the AI recognizes it)
3. **Describing the task:** the description fields are tuned so the AI auto-picks the right skill

---

## The Full Ecosystem — Everything Available

### Category 1: Skills (SKILL.md files for coding agents)

#### Already in your `.cursor/skills/`

These are installed and working now.

#### Install via `npx skills` (for Claude Code, Gemini CLI, etc.)

```bash
# The "anti-slop" flagship skill — stops AI from producing templated frontends
npx skills add Leonxlnx/taste-skill

# 20 design commands (/typeset, /colorize, /animate, etc.) + DESIGN.md detection
npx impeccable skills install

# 152 UI design rules from UserInterface.wiki
npx skills add raphaelsalaja/userinterface-wiki

# Swiss design system via Tailwind
npx skills add zeke/swiss-design-skill

# Designer Skills Suite (237 skills across research, systems, UI, interaction, etc.)
/plugin marketplace add Owl-Listener/designer-skills

# Three.js skills (scenes, geometry, lighting, shaders, animation, interaction)
# Clone into .claude/skills/
git clone https://github.com/CloudAI-X/threejs-skills
```

#### Also available (install manually from GitHub)
- `anthropics/skills/skills/frontend-design` — official Anthropic frontend-design skill (now in your `.cursor/skills/frontend-design`)
- `vercel-labs/agent-skills/skills/web-design-guidelines` — (now in your `.cursor/skills/web-design-guidelines`)
- `maxbogo/yc-web-design-strategy-skill` — (now in your `.cursor/skills/yc-web-design-strategy`)
- `jakubkrehel/make-interfaces-feel-better` — (now in your `.cursor/skills/ui-polish-details`)
- `bencium/bencium-marketplace` — 14 skills for design, marketing, architecture, productivity

---

### Category 2: DESIGN.md Files

A **DESIGN.md** is a plain-text design system doc that AI agents read to generate consistent UI. Think of it as a Figma design system, but in markdown — drop it in your project root and the AI knows exactly how your UI should look.

**70+ real websites available at [getdesign.md](https://getdesign.md):**

```
# Example: build a page that looks like Linear
# 1. Get the DESIGN.md
curl https://getdesign.md/linear.app/design-md > DESIGN.md

# 2. Tell the AI
"Build a dashboard page following the DESIGN.md in this project root"
```

Covered by your `design-md-library` skill — it knows all 70+ URLs and can fetch any on demand.

---

### Category 3: Apps to Know

| App | What it does | URL |
|-----|-------------|-----|
| **21st.dev** | UI component library for AI-powered products | [21st.dev](https://21st.dev) |
| **Superdesign** | Generate interfaces in the browser from prompts | [app.superdesign.dev](https://app.superdesign.dev) |
| **Variant** | Scroll through AI-generated design variations | [variant.com](https://variant.com) |
| **Stitch by Google** | Google's AI design tool from prompts | [stitch.withgoogle.com](https://stitch.withgoogle.com) |
| **Khroma** | AI color palette generator that learns your preferences | [khroma.co](https://khroma.co) |
| **Noyzzi** | Interactive designs with copyable prompts | [noyzzi.com](https://noyzzi.com) |

---

### Category 4: MCP Servers & Plugins

These add UI capabilities directly to Cursor/Claude Code:

| Tool | Install | What it does |
|------|---------|-------------|
| **Magic MCP** | Install MCP from `21st-dev/magic-mcp` | Generate UI components from text prompts inside Cursor |
| **Impeccable** (Claude Code plugin) | `/plugin marketplace add pbakaus/impeccable` | 20 design commands, anti-slop detection, DESIGN.md export |
| **Design and Refine** | `/plugin marketplace add 0xdesign/design-plugin` | Generate, compare, refine multiple UI variations |
| **Interface Design** | `/plugin marketplace add Dammyjay93/interface-design` | Remember interface decisions across sessions |
| **Bencium Marketplace** | `/plugin marketplace add bencium/bencium-marketplace` | 14 skills: design, marketing, architecture, productivity |
| **Designer Skills Suite** | `/plugin marketplace add Owl-Listener/designer-skills` | 237 skills across research, systems, UI, interaction |

---

### Category 5: Design Tools (non-AI, but valuable)

| Tool | URL | What it does |
|------|-----|-------------|
| **Realtime Colors** | [realtimecolors.com](https://realtimecolors.com) | Preview color palettes on a live website mockup |
| **Transitions.dev** | [transitions.dev](https://transitions.dev) | Copy-paste transition patterns for web interactions |
| **SVG Loaders** | [magecdn.com/tools/svg-loaders](https://magecdn.com/tools/svg-loaders) | 100+ animated loading spinners (MIT) |
| **SVG Backgrounds** | [svgbackgrounds.com](https://svgbackgrounds.com/set/free-svg-backgrounds-and-patterns/) | Free customizable SVG backgrounds |
| **FontCrafter** | [arcade.pirillo.com/fontcrafter.html](https://arcade.pirillo.com/fontcrafter.html) | Turn handwriting into a font (OTF/TTF/WOFF2) |

---

### Category 6: Learning Resources

| Resource | URL | What it teaches |
|----------|-----|----------------|
| **Laws of UX** | [lawsofux.com](https://lawsofux.com) | Psychology-backed design principles |
| **UserInterface.wiki** | [userinterface.wiki](https://userinterface.wiki) | UI design, animation, motion, typography fundamentals |
| **The Shape of AI** | [shapeof.ai](https://shapeof.ai) | UX patterns for AI interfaces |
| **Delightful Frontend** | [developers.openai.com/blog/designing-delightful-frontends](https://developers.openai.com/blog/designing-delightful-frontends-with-gpt-5-4) | Techniques for polished AI-assisted frontends |

---

## Mental Model: Which Tool for Which Job

```
You want to...                        Use...
─────────────────────────────────────────────────────────
Design a new landing page            frontend-design + yc-web-design-strategy
Audit an existing landing page       yc-web-design-strategy
Make a UI feel less AI-generic       ui-polish-details + frontend-design
Review for accessibility/UX          web-design-guidelines
Fix typography in any UI             ui-typography (auto-applies)
Build editorial/developer-tool UI    swiss-design-system
Replicate a specific brand's style   design-md-library → fetch DESIGN.md
Generate UI components in Cursor     Magic MCP (install separately)
23 design commands (/typeset etc.)   Impeccable (install separately)
Full design system toolkit           Bencium Marketplace or Owl-Listener suite
Three.js / 3D work                   threejs-skills repo (copy into project)
Find color palette                   Realtime Colors (web tool)
Copy-paste transitions               transitions.dev (web tool)
```

---

## The Anti-Slop Stack (Quick Reference)

The #1 question this ecosystem answers: **"How do I stop AI from producing generic-looking UI?"**

**Immediate actions you can take right now:**

1. **Use `frontend-design` skill** — forces the AI to brainstorm a distinctive design plan before writing any code
2. **Use `yc-web-design-strategy` skill** — audits your page for the specific "AI slop" signals (purple gradients, bento grids, fake dashboards, etc.)
3. **Use `ui-polish-details` skill** — adds the 16 micro-details that separate polished from generic (concentric radii, interruptible animations, tabular nums, etc.)
4. **Drop in a DESIGN.md** — gives the AI a real reference point instead of guessing

**Specific anti-patterns the skills will flag:**
- Purple gradients + default drop shadows (the #1 tell)
- Generic bento-box grids (3×2 icons, no product context)
- Google-style fake dashboards (red/yellow/green/blue callouts)
- Floating cubes and abstract 3D heroes with no product evidence
- "Style soup" — 5+ font treatments
- Vague social proof ("Great tool!" instead of specific outcomes)
- Every Word Capitalized In Testimonials
