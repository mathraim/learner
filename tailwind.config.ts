import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        // All semantic tokens resolve to CSS variables (RGB channel triplets)
        // so the whole app can be re-themed at runtime by swapping the
        // `data-theme` attribute on <html>. The `<alpha-value>` placeholder
        // keeps Tailwind opacity utilities (e.g. `bg-danger/40`) working.
        bg: {
          canvas: "rgb(var(--c-bg-canvas) / <alpha-value>)",
          surface: "rgb(var(--c-bg-surface) / <alpha-value>)",
          subtle: "rgb(var(--c-bg-subtle) / <alpha-value>)",
          elevated: "rgb(var(--c-bg-elevated) / <alpha-value>)",
        },
        border: {
          DEFAULT: "rgb(var(--c-border) / <alpha-value>)",
          subtle: "rgb(var(--c-border-subtle) / <alpha-value>)",
        },
        text: {
          primary: "rgb(var(--c-text-primary) / <alpha-value>)",
          secondary: "rgb(var(--c-text-secondary) / <alpha-value>)",
          muted: "rgb(var(--c-text-muted) / <alpha-value>)",
        },
        accent: "rgb(var(--c-accent) / <alpha-value>)",
        success: "rgb(var(--c-success) / <alpha-value>)",
        warning: "rgb(var(--c-warning) / <alpha-value>)",
        danger: "rgb(var(--c-danger) / <alpha-value>)",
        hl: {
          yellow: "rgb(var(--c-hl-yellow) / <alpha-value>)",
          green: "rgb(var(--c-hl-green) / <alpha-value>)",
          blue: "rgb(var(--c-hl-blue) / <alpha-value>)",
          pink: "rgb(var(--c-hl-pink) / <alpha-value>)",
          purple: "rgb(var(--c-hl-purple) / <alpha-value>)",
        },
      },
      fontFamily: {
        ui: ['Inter', '-apple-system', 'system-ui', 'sans-serif'],
        serif: ['Charter', '"Source Serif Pro"', 'ui-serif', 'Georgia', 'serif'],
        mono: ['"Berkeley Mono"', '"JetBrains Mono"', 'ui-monospace', 'Menlo', 'monospace'],
      },
      fontSize: {
        chrome: ["13px", { lineHeight: "1.45" }],
        hint: ["12px", { lineHeight: "1.4" }],
      },
      transitionDuration: {
        DEFAULT: "150ms",
      },
      borderRadius: {
        "2xl": "1rem",
      },
      boxShadow: {
        panel: "0 1px 0 rgb(255 255 255 / 0.035) inset, 0 18px 50px rgb(0 0 0 / 0.24)",
        lift: "0 1px 0 rgb(255 255 255 / 0.04) inset, 0 10px 26px rgb(0 0 0 / 0.18)",
      },
    },
  },
  plugins: [],
};
export default config;
