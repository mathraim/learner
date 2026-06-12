import { describe, it, expect, beforeEach } from "vitest";
import {
  buildSelector,
  reanchor,
  applyHighlights,
  newHighlightId,
} from "../src/lib/annotations";
import type { Highlight } from "../electron/fs/schemas";

const text = "The cat sat on the mat. Then the cat ran. Finally the cat slept.";

describe("annotations / anchoring", () => {
  it("buildSelector captures exact, prefix, suffix", () => {
    const start = text.indexOf("cat", 5);
    const sel = buildSelector(text, start, start + 3);
    expect(sel.exact).toBe("cat");
    expect(text.slice(start - sel.prefix.length, start)).toBe(sel.prefix);
    expect(text.slice(start + 3, start + 3 + sel.suffix.length)).toBe(sel.suffix);
  });

  it("reanchors a unique exact match with confidence 1", () => {
    const start = text.indexOf("Finally");
    const sel = buildSelector(text, start, start + "Finally".length);
    const r = reanchor(text, sel);
    expect(r).not.toBeNull();
    expect(r!.confidence).toBe(1);
    expect(r!.start).toBe(start);
  });

  it("disambiguates multiple exact matches via prefix/suffix", () => {
    // Pick the *second* "cat" occurrence
    const second = text.indexOf("cat", text.indexOf("cat") + 1);
    const sel = buildSelector(text, second, second + 3);
    const r = reanchor(text, sel);
    expect(r).not.toBeNull();
    expect(r!.start).toBe(second);
  });

  it("falls back to fuzzy / returns null when nothing matches", () => {
    const sel = buildSelector(text, 4, 7); // "cat"
    const out = reanchor("totally different text", { ...sel, exact: "xyzqrs" });
    expect(out).toBeNull();
  });

  it("newHighlightId returns unique-ish strings", () => {
    const ids = new Set(Array.from({ length: 20 }, () => newHighlightId()));
    expect(ids.size).toBe(20);
  });
});

describe("annotations / DOM applyHighlights", () => {
  let root: HTMLElement;

  beforeEach(() => {
    document.body.innerHTML = "";
    root = document.createElement("article");
    root.innerHTML = `<p>The quick brown fox jumps over the lazy dog.</p>`;
    document.body.appendChild(root);
  });

  it("wraps a matching range in span.hl-<color>", () => {
    const h: Highlight = {
      id: "h1",
      color: "yellow",
      selector: { type: "text-quote", exact: "brown fox", prefix: "quick ", suffix: " jumps" },
      createdAt: new Date().toISOString(),
    };
    const out = applyHighlights(root, [h]);
    expect(out.orphaned).toEqual([]);
    const span = root.querySelector("span.hl-yellow");
    expect(span).not.toBeNull();
    expect(span?.textContent).toBe("brown fox");
    expect(span?.getAttribute("data-hl")).toBe("h1");
  });

  it("returns orphans when text is missing", () => {
    const h: Highlight = {
      id: "h2",
      color: "green",
      selector: { type: "text-quote", exact: "purple monkey", prefix: "", suffix: "" },
      createdAt: new Date().toISOString(),
    };
    const out = applyHighlights(root, [h]);
    expect(out.orphaned).toEqual(["h2"]);
  });

  it("re-running applyHighlights is idempotent (no nested spans)", () => {
    const h: Highlight = {
      id: "h3",
      color: "blue",
      selector: { type: "text-quote", exact: "lazy dog", prefix: "the ", suffix: "." },
      createdAt: new Date().toISOString(),
    };
    applyHighlights(root, [h]);
    applyHighlights(root, [h]);
    applyHighlights(root, [h]);
    const spans = root.querySelectorAll("span.hl-blue");
    expect(spans.length).toBe(1);
  });
});
