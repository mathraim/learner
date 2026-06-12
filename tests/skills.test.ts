import { describe, it, expect } from "vitest";
import { SKILLS, SKILL_LIST, skillById } from "../src/lib/skills";

describe("skills catalog", () => {
  it("includes every skill from spec §5", () => {
    const expected = [
      "ultimate-teacher",
      "curriculum-architect",
      "source-curator",
      "progress-tracker",
      "knowledge-diagnostician",
      "socratic-examiner",
      "feynman-coach",
      "drill-master",
      "project-architect",
      "critique-and-review",
      "frontier-scout",
      "mentor-channeler",
      "mental-model-curator",
      "spaced-repetition-scheduler",
    ];
    for (const id of expected) {
      expect(SKILLS[id], `missing skill: ${id}`).toBeDefined();
    }
  });

  it("session skills are flagged", () => {
    const sessionIds = SKILL_LIST.filter((s) => s.isSession).map((s) => s.id).sort();
    // knowledge-diagnostician is NOT a session: it generates an interactive
    // diagnostic (one-shot run) that the learner answers in the Reviews page.
    expect(sessionIds).toEqual(
      [
        "feynman-coach",
        "socratic-examiner",
        "spaced-repetition-scheduler",
      ].sort()
    );
    expect(SKILLS["knowledge-diagnostician"].isSession).toBeUndefined();
  });

  it("thinking-tier skills use composer with thinking:high", () => {
    const tieredThinking = [
      "ultimate-teacher",
      "curriculum-architect",
      "socratic-examiner",
      "feynman-coach",
      "frontier-scout",
      "mental-model-curator",
    ];
    for (const id of tieredThinking) {
      const m = SKILLS[id].defaultModel;
      expect(m.id).toBe("composer-2.5");
      expect(m.params?.some((p) => p.id === "thinking" && p.value === "high")).toBe(true);
    }
  });

  it("output hints reference courses/<slug>/", () => {
    const ctx = {
      courseSlug: "x",
      topic: "t",
      title: "T",
      level: "L2",
      hoursPerWeek: 1,
      currentRung: "r",
      date: "2026-05-28",
    };
    for (const s of SKILL_LIST) {
      const out = s.outputHint(ctx);
      expect(out).toMatch(/courses\/x\//);
    }
  });

  it("skillById returns the right def", () => {
    expect(skillById("ultimate-teacher")?.id).toBe("ultimate-teacher");
    expect(skillById("nope")).toBeUndefined();
  });
});
