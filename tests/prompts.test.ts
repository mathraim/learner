import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import {
  buildPrompt,
  buildSelectionPrompt,
  buildDiagnosticGradePrompt,
  buildCardExtractionPrompt,
  buildModelCurationPrompt,
  diagnosticJsonRel,
  diagnosticReportRel,
  skillPreamble,
  slug,
  PROMPT_TEMPLATES,
} from "../src/lib/prompts";

const here = dirname(fileURLToPath(import.meta.url));

const ctx = {
  courseSlug: "real-analysis",
  topic: "real analysis",
  title: "Real Analysis",
  level: "L2",
  hoursPerWeek: 8,
  currentRung: "Rung 1: Construction of R",
  date: "2026-05-28",
  lessonId: "01-construction",
  lessonTitle: "Construction of R",
  rungSlug: "rung-1-construction-of-r",
  lessonSlug: "construction-of-r",
};

describe("prompts", () => {
  it("slugify lowercases and dashifies", () => {
    expect(slug("Hello, World!")).toBe("hello-world");
    expect(slug("   leading/trailing   ")).toBe("leading-trailing");
    expect(slug("Already-OK")).toBe("already-ok");
  });

  it("curriculum-architect prompt contains topic and hours", () => {
    const p = buildPrompt("curriculum-architect", ctx);
    expect(p).toContain("real analysis");
    expect(p).toContain("8 hours/week");
    expect(p).toContain("L2");
    expect(p).toContain(`courses/${ctx.courseSlug}/curriculum.md`);
  });

  it("ultimate-teacher writes to a lesson path", () => {
    const p = buildPrompt("ultimate-teacher", ctx);
    expect(p).toContain(`lessons/${ctx.lessonId}/lesson.md`);
    expect(p).toContain(ctx.currentRung);
  });

  it("ultimate-teacher feeds forward from sources, diagnostic, and weak-spots", () => {
    const p = buildPrompt("ultimate-teacher", ctx);
    // Sources → lessons
    expect(p).toContain("sources.md");
    // Diagnosis → lessons
    expect(p).toMatch(/diagnostic/i);
    expect(p).toContain("teachingEntryPoint");
    // Gap ledger → lessons
    expect(p).toContain("weak-spots.md");
  });

  it("critique-and-review feeds findings into the weak-spots ledger", () => {
    const p = buildPrompt("critique-and-review", ctx);
    expect(p).toContain("weak-spots.md");
    expect(p).toMatch(/next practice target/i);
  });

  it("socratic-examiner includes lesson id, title, and dated review path", () => {
    const p = buildPrompt("socratic-examiner", ctx);
    expect(p).toContain(ctx.lessonId);
    expect(p).toContain(ctx.lessonTitle);
    expect(p).toContain("2026-05-28-socratic");
  });

  it("every spec'd skill has a template", () => {
    const expected = [
      "curriculum-architect",
      "source-curator",
      "knowledge-diagnostician",
      "ultimate-teacher",
      "socratic-examiner",
      "feynman-coach",
      "drill-master",
      "project-architect",
      "critique-and-review",
      "frontier-scout",
      "mentor-channeler",
      "mental-model-curator",
      "spaced-repetition-scheduler",
      "progress-tracker",
    ];
    for (const id of expected) {
      expect(PROMPT_TEMPLATES[id], `missing template: ${id}`).toBeDefined();
    }
  });

  it("knowledge-diagnostician GENERATE writes JSON and forbids the answer key", () => {
    const p = buildPrompt("knowledge-diagnostician", ctx);
    expect(p).toContain(skillPreamble("knowledge-diagnostician"));
    expect(p).toContain(diagnosticJsonRel(ctx));
    expect(p).toContain(`reviews/${ctx.date}-diagnostic-${ctx.rungSlug}.json`);
    expect(p).toMatch(/awaiting-answers/);
    expect(p).toMatch(/do NOT include answer keys/i);
    // Generation must not grade or write the .md report.
    expect(p).toMatch(/do NOT write a \.md report/i);
  });

  it("buildDiagnosticGradePrompt reads the JSON and writes grades + report", () => {
    const { skillId, prompt } = buildDiagnosticGradePrompt(ctx);
    expect(skillId).toBe("knowledge-diagnostician");
    expect(prompt).toContain(skillPreamble("knowledge-diagnostician"));
    expect(prompt).toContain(diagnosticJsonRel(ctx));
    expect(prompt).toContain(diagnosticReportRel(ctx));
    expect(prompt).toMatch(/"status":"graded"/);
    expect(prompt).toMatch(/wrong-with-confidence/);
    expect(prompt).toMatch(/weak-spots\.md/);
  });

  it("diagnostic path helpers agree with the rung slug + date", () => {
    expect(diagnosticJsonRel(ctx)).toBe(
      `reviews/${ctx.date}-diagnostic-${ctx.rungSlug}.json`
    );
    expect(diagnosticReportRel(ctx)).toBe(
      `reviews/${ctx.date}-diagnostic-${ctx.rungSlug}.md`
    );
  });

  it("buildCardExtractionPrompt mines cards from the lesson as a background run", () => {
    const { skillId, prompt } = buildCardExtractionPrompt(ctx);
    expect(skillId).toBe("spaced-repetition-scheduler");
    expect(prompt).toContain(skillPreamble("spaced-repetition-scheduler"));
    // It must NOT start a recall session, and must target the actual lesson + deck.
    expect(prompt).toMatch(/do NOT start a recall session/i);
    expect(prompt).toContain(`lessons/${ctx.lessonId}/lesson.md`);
    expect(prompt).toContain("schedule.json");
    expect(prompt).toContain(ctx.lessonId);
  });

  it("buildModelCurationPrompt curates rung models without a selection", () => {
    const { skillId, prompt } = buildModelCurationPrompt(ctx);
    expect(skillId).toBe("mental-model-curator");
    expect(prompt).toContain(skillPreamble("mental-model-curator"));
    expect(prompt).toContain("models.md");
    expect(prompt).toContain("models-graph.json");
    expect(prompt).toContain(ctx.currentRung);
    // No single-selection placeholder — it works from the lessons.
    expect(prompt).not.toContain("<selection>");
  });

  it("falls back to generic on unknown skill", () => {
    const p = buildPrompt("not-a-skill", ctx);
    expect(p).toContain("not-a-skill");
    expect(p).toContain(ctx.topic);
  });

  it("every template-built prompt carries the skill preamble", () => {
    for (const id of Object.keys(PROMPT_TEMPLATES)) {
      expect(buildPrompt(id, ctx), `missing preamble: ${id}`).toContain(
        skillPreamble(id)
      );
    }
  });

  it("buildSelectionPrompt routes selection actions through ultimate-teacher with the preamble", () => {
    const sel = { ...ctx, selection: "the spectral theorem" };
    for (const intent of ["define", "deeper", "ask", "quiz"] as const) {
      const { skillId, prompt } = buildSelectionPrompt(intent, sel);
      expect(skillId).toBe("ultimate-teacher");
      // The whole point of Phase 3: selection prompts are no longer raw
      // literals — they carry the skill preamble so SKILL.md is read.
      expect(prompt).toContain(skillPreamble("ultimate-teacher"));
      expect(prompt).toContain("the spectral theorem");
      expect(prompt).toContain(
        `courses/${ctx.courseSlug}/lessons/${ctx.lessonId}/lesson.md`
      );
    }
  });

  it("define / deeper / ask / quiz produce distinct intents", () => {
    const sel = { ...ctx, selection: "x" };
    expect(buildSelectionPrompt("define", sel).prompt).toMatch(/Define/i);
    expect(buildSelectionPrompt("deeper", sel).prompt).toMatch(/more depth/i);
    expect(buildSelectionPrompt("ask", sel).prompt).toMatch(/question/i);
    expect(buildSelectionPrompt("quiz", sel).prompt).toMatch(/quiz me/i);
  });

  // Regression guard: the reader must not hand-build skill prompts inline
  // again (that bypasses the preamble and drifts from the contract).
  it("LessonReader builds selection prompts via the builder, not inline literals", () => {
    const src = readFileSync(
      resolve(here, "../src/components/LessonReader.tsx"),
      "utf8"
    );
    expect(src).toContain("buildSelectionPrompt");
    expect(src).not.toMatch(/Define this selection in 2-3 lines/);
    expect(src).not.toMatch(/Explain this in more depth as a follow-up turn/);
  });
});
