import { describe, it, expect } from "vitest";
import {
  SKILL_RELATIONS,
  ARTIFACTS,
  LEARNER_SINKS,
  consumersOf,
  producersOf,
  viewForSkill,
  type ArtifactKey,
} from "../src/lib/relations";
import { SKILLS } from "../src/lib/skills";
import {
  buildPrompt,
  buildCardExtractionPrompt,
  buildModelCurationPrompt,
  buildDiagnosticGradePrompt,
} from "../src/lib/prompts";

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

/** Filename substring that proves a prompt references an artifact. */
const ARTIFACT_FILE: Record<ArtifactKey, string> = {
  curriculum: "curriculum.md",
  sources: "sources.md",
  frontier: "frontier.md",
  diagnostic: "diagnostic",
  lessons: "lesson",
  weakSpots: "weak-spots.md",
  models: "models.md",
  exercises: "exercises",
  projects: "projects",
  verify: "reviews/",
  mentorNotes: "mentor",
  schedule: "schedule.json",
  journal: "journal.md",
};

/** Full prompt text for a skill, folding in its orchestrated variants so the
 *  mirror test sees every file the skill can touch. */
function fullPromptText(skillId: string): string {
  let text = buildPrompt(skillId, ctx);
  if (skillId === "spaced-repetition-scheduler") {
    text += "\n" + buildCardExtractionPrompt(ctx).prompt;
  }
  if (skillId === "mental-model-curator") {
    text += "\n" + buildModelCurationPrompt(ctx).prompt;
  }
  if (skillId === "knowledge-diagnostician") {
    text += "\n" + buildDiagnosticGradePrompt(ctx).prompt;
  }
  return text;
}

describe("relation graph integrity", () => {
  it("only references known skills", () => {
    for (const id of Object.keys(SKILL_RELATIONS)) {
      expect(SKILLS[id], `unknown skill ${id}`).toBeDefined();
    }
  });

  it("only references known artifacts", () => {
    const keys = new Set(Object.keys(ARTIFACTS));
    for (const [id, rel] of Object.entries(SKILL_RELATIONS)) {
      for (const k of [...rel.reads, ...rel.writes]) {
        expect(keys.has(k), `${id} references unknown artifact ${k}`).toBe(true);
      }
    }
  });

  it("every artifact a skill reads has at least one producer", () => {
    for (const [id, rel] of Object.entries(SKILL_RELATIONS)) {
      for (const k of rel.reads) {
        expect(
          producersOf(k).length,
          `${id} reads "${k}" but nothing produces it`
        ).toBeGreaterThan(0);
      }
    }
  });

  it("every artifact a skill writes has a consumer (or is a learner sink)", () => {
    const written = new Set<ArtifactKey>();
    for (const rel of Object.values(SKILL_RELATIONS)) {
      for (const k of rel.writes) written.add(k);
    }
    for (const k of written) {
      if (LEARNER_SINKS.includes(k)) continue;
      expect(
        consumersOf(k).length,
        `"${k}" is produced but nothing consumes it`
      ).toBeGreaterThan(0);
    }
  });

  it("wires the relations the user asked for", () => {
    // sources → lessons
    expect(SKILL_RELATIONS["ultimate-teacher"].reads).toContain("sources");
    // diagnosis → lessons
    expect(SKILL_RELATIONS["ultimate-teacher"].reads).toContain("diagnostic");
    // gap ledger → lessons
    expect(SKILL_RELATIONS["ultimate-teacher"].reads).toContain("weakSpots");
    // building → practice (critique closes the loop back into the ledger)
    expect(SKILL_RELATIONS["critique-and-review"].writes).toContain("weakSpots");
    // every artifact view target is a real string
    for (const a of Object.values(ARTIFACTS)) {
      expect(typeof a.view).toBe("string");
      expect(a.view.length).toBeGreaterThan(0);
    }
  });

  it("the graph mirrors the prompts (every read/write file is referenced)", () => {
    for (const [id, rel] of Object.entries(SKILL_RELATIONS)) {
      const text = fullPromptText(id).toLowerCase();
      for (const k of [...rel.reads, ...rel.writes]) {
        const needle = ARTIFACT_FILE[k].toLowerCase();
        expect(
          text.includes(needle),
          `${id} declares "${k}" but its prompt never references ${needle}`
        ).toBe(true);
      }
    }
  });

  it("no skill is a pure island (reads or writes something)", () => {
    for (const [id, rel] of Object.entries(SKILL_RELATIONS)) {
      expect(
        rel.reads.length + rel.writes.length,
        `${id} has no relations`
      ).toBeGreaterThan(0);
    }
  });
});

describe("viewForSkill — section navigation derivation", () => {
  it("maps every skill to a real, non-empty dashboard view", () => {
    const views = new Set(Object.values(ARTIFACTS).map((a) => a.view));
    for (const id of Object.keys(SKILL_RELATIONS)) {
      const view = viewForSkill(id);
      expect(view, `${id} has no navigation view`).toBeTruthy();
      expect(views.has(view as string), `${id} -> unknown view ${view}`).toBe(true);
    }
  });

  it("sends every skill to the section that owns its primary output", () => {
    const expected: Record<string, string> = {
      "curriculum-architect": "curriculum",
      "source-curator": "sources",
      "frontier-scout": "frontier",
      "ultimate-teacher": "lessons",
      "drill-master": "exercises",
      "project-architect": "projects",
      "critique-and-review": "projects",
      "progress-tracker": "progress",
      "mental-model-curator": "models",
      "knowledge-diagnostician": "diagnose",
      // Session/verify skills must also resolve a section — these were the
      // ones the old hardcoded map silently dropped ("where does it go?").
      "socratic-examiner": "verify",
      "feynman-coach": "verify",
      "mentor-channeler": "mentor",
      "spaced-repetition-scheduler": "review",
    };
    for (const [id, view] of Object.entries(expected)) {
      expect(viewForSkill(id), `${id} should navigate to ${view}`).toBe(view);
    }
  });

  it("returns null for an unknown skill", () => {
    expect(viewForSkill("does-not-exist")).toBeNull();
  });
});
