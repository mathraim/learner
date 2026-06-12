import { describe, it, expect } from "vitest";
import { promises as fs } from "node:fs";
import path from "node:path";
import { normalizeMath, prepareCardText } from "../src/lib/markdown";

const FORBIDDEN_INLINE = /\\\(/;
const FORBIDDEN_DISPLAY = /\\\[/;

async function walk(dir: string, out: string[] = []): Promise<string[]> {
  let entries: { name: string; isDirectory: () => boolean }[];
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const e of entries) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name === "node_modules" || e.name.startsWith(".")) continue;
      await walk(p, out);
    } else if (e.name.endsWith(".md")) {
      out.push(p);
    }
  }
  return out;
}

describe("markdown normalizeMath", () => {
  it("converts \\(...\\) inline math to $...$", () => {
    expect(normalizeMath("Pythagoras: \\(a^2 + b^2 = c^2\\)")).toBe(
      "Pythagoras: $a^2 + b^2 = c^2$"
    );
  });

  it("converts \\[...\\] display math to $$...$$", () => {
    const out = normalizeMath("\\[\\sum x_i\\]");
    expect(out).toBe("$$\\sum x_i$$");
  });

  it("unwraps ```math fenced blocks into $$...$$", () => {
    const out = normalizeMath("Equation:\n```math\nE = mc^2\n```\nDone.");
    expect(out).toContain("$$\nE = mc^2\n$$");
    expect(out).not.toContain("```math");
  });

  it("handles multi-line \\(...\\) sensibly", () => {
    expect(normalizeMath("a\n\\(x = 1\\)\nb")).toContain("$x = 1$");
  });

  it("prepareCardText hides cloze on front and reveals on back", () => {
    const card = "The capital is {{c1::Paris}}.";
    expect(prepareCardText(card, { kind: "cloze", side: "front" })).toBe(
      "The capital is ▢▢▢."
    );
    expect(prepareCardText(card, { kind: "cloze", side: "back" })).toBe(
      "The capital is **Paris**."
    );
  });
});

/**
 * Course-content lint. We allow `\(` / `\[` to exist in `.md` files as long
 * as they would render correctly after `normalizeMath`. The hard rule the
 * workspace AGENTS.md cares about is "no raw \( or \[ visible to the user".
 * That's satisfied as long as our renderer normalizes them — which this
 * test reasserts by failing if `normalizeMath(content)` still contains the
 * forbidden delimiters.
 *
 * The test scans every `.md` file under `courses/` (if the folder exists).
 */
describe("course markdown is safe after normalizeMath", () => {
  it("no .md file contains raw \\( or \\[ math delimiters that survive normalization", async () => {
    const root = path.resolve(__dirname, "..", "courses");
    let files: string[];
    try {
      const stat = await fs.stat(root);
      if (!stat.isDirectory()) return;
      files = await walk(root);
    } catch {
      return; // No courses dir in CI is fine.
    }
    const violations: { file: string; sample: string }[] = [];
    for (const f of files) {
      const raw = await fs.readFile(f, "utf8");
      const normalized = normalizeMath(raw);
      if (FORBIDDEN_INLINE.test(normalized) || FORBIDDEN_DISPLAY.test(normalized)) {
        violations.push({ file: f, sample: raw.slice(0, 200) });
      }
    }
    if (violations.length > 0) {
      const msg = violations
        .map((v) => `${v.file}\n  ${v.sample.replace(/\n/g, "\\n")}`)
        .join("\n\n");
      throw new Error(
        `Found ${violations.length} .md file(s) whose math delimiters do not normalize cleanly:\n\n${msg}`
      );
    }
    expect(violations.length).toBe(0);
  });
});
