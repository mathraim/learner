---
name: design-md-library
description: Access a library of 70+ DESIGN.md files from real production websites to use as design references when building UI. Use when you want to make a UI look like a specific brand or style (Linear, Vercel, Stripe, Apple, Spotify, etc.), when a user says "make it look like X", "build in the style of Y", or "give me a Notion-style interface". Fetches ready-to-use DESIGN.md files from getdesign.md.
disable-model-invocation: true
---

# DESIGN.md Library

Source: VoltAgent/awesome-design-md — 70+ DESIGN.md files from real websites.

A DESIGN.md is a plain-text design system document. Drop one in your project root and any AI agent understands how your UI should look. No Figma exports, no JSON schemas.

## How to Use

1. Tell the user which DESIGN.md fits their request
2. Fetch the DESIGN.md from `https://getdesign.md/{site}/design-md`
3. The file contains: color palette, typography, components, spacing, do's/don'ts, agent prompts

## Quick Reference by Style

### Developer Tools & Minimal Dark
- **Cursor** → `https://getdesign.md/cursor/design-md` — sleek dark, gradient accents
- **Vercel** → `https://getdesign.md/vercel/design-md` — black/white precision, Geist font
- **Linear** → `https://getdesign.md/linear.app/design-md` — ultra-minimal, precise, purple accent
- **Raycast** → `https://getdesign.md/raycast/design-md` — sleek dark chrome, vibrant gradient accents
- **Supabase** → `https://getdesign.md/supabase/design-md` — dark emerald, code-first
- **Warp** → `https://getdesign.md/warp/design-md` — dark IDE-like, block-based command UI
- **Resend** → `https://getdesign.md/resend/design-md` — minimal dark, monospace accents

### AI & LLM Platforms
- **Claude** → `https://getdesign.md/claude/design-md` — warm terracotta, clean editorial
- **Mistral** → `https://getdesign.md/mistral.ai/design-md` — French minimalism, purple-toned
- **Ollama** → `https://getdesign.md/ollama/design-md` — terminal-first, monochrome
- **Replicate** → `https://getdesign.md/replicate/design-md` — clean white canvas, code-forward
- **ElevenLabs** → `https://getdesign.md/elevenlabs/design-md` — dark cinematic, audio-waveform

### Premium & Consumer
- **Apple** → `https://getdesign.md/apple/design-md` — premium white space, SF Pro, cinematic
- **Stripe** → `https://getdesign.md/stripe/design-md` — signature purple gradients, weight-300 elegance
- **Notion** → `https://getdesign.md/notion/design-md` — warm minimalism, serif headings, soft surfaces
- **Spotify** → `https://getdesign.md/spotify/design-md` — vibrant green on dark, bold type
- **Framer** → `https://getdesign.md/framer/design-md` — bold black/blue, motion-first
- **Figma** → `https://getdesign.md/figma/design-md` — vibrant multi-color, playful yet professional

### Editorial & Publishing
- **WIRED** → `https://getdesign.md/wired/design-md` — paper-white broadsheet, custom serif, ink-blue links
- **The Verge** → `https://getdesign.md/theverge/design-md` — acid-mint/ultraviolet accents, Manuka display
- **Sanity** → `https://getdesign.md/sanity/design-md` — dark editorial, IBM Plex Mono eyebrows, coral CTA

### SaaS & Productivity
- **PostHog** → `https://getdesign.md/posthog/design-md` — playful hedgehog branding, developer-friendly dark
- **Cal.com** → `https://getdesign.md/cal/design-md` — clean neutral, developer-oriented simplicity
- **Mintlify** → `https://getdesign.md/mintlify/design-md` — clean, green-accented, reading-optimized
- **Intercom** → `https://getdesign.md/intercom/design-md` — friendly blue, conversational UI
- **Zapier** → `https://getdesign.md/zapier/design-md` — warm orange, illustration-driven

### Finance
- **Stripe** → `https://getdesign.md/stripe/design-md` — purple gradients, weight-300
- **Revolut** → `https://getdesign.md/revolut/design-md` — sleek dark, gradient cards
- **Wise** → `https://getdesign.md/wise/design-md` — bright green, friendly and clear
- **Coinbase** → `https://getdesign.md/coinbase/design-md` — clean blue, institutional trust

### Automotive & Luxury
- **Ferrari** → `https://getdesign.md/ferrari/design-md` — chiaroscuro black/white, Ferrari Red, extreme sparse
- **Tesla** → `https://getdesign.md/tesla/design-md` — radical subtraction, cinematic full-viewport
- **BMW** → `https://getdesign.md/bmw/design-md` — dark premium, precision German aesthetic
- **Bugatti** → `https://getdesign.md/bugatti/design-md` — cinema-black, monochrome austerity

### Nostalgia / Retro Web
- **Dell (1996)** → `https://getdesign.md/dell-1996/design-md` — catalog-era enterprise web, beveled GIFs
- **Nintendo.com (2001)** → `https://getdesign.md/nintendo-2001/design-md` — Y2K "console chrome"

## What Each DESIGN.md Contains

| # | Section |
|---|---------|
| 1 | Visual Theme & Atmosphere |
| 2 | Color Palette & Roles (semantic name + hex + role) |
| 3 | Typography Rules (font families, full hierarchy) |
| 4 | Component Stylings (buttons, cards, inputs, nav + states) |
| 5 | Layout Principles (spacing scale, grid, whitespace) |
| 6 | Depth & Elevation (shadow system, surface hierarchy) |
| 7 | Do's and Don'ts |
| 8 | Responsive Behavior |
| 9 | Agent Prompt Guide |

## Usage Pattern

When a user says "make it look like Vercel":
1. Fetch `https://getdesign.md/vercel/design-md`
2. Apply the color palette, typography, and component patterns from the fetched file
3. Respect the do's/don'ts section strictly

To browse all 70+ sites: `https://getdesign.md`
To request a DESIGN.md for any site: `https://getdesign.md/request`
