import { describe, it, expect } from "vitest";
import {
  parseGradeReport,
  scoreToGrade,
  scoreBand,
  PERFECT_SCORE,
  buildGraderPrompt,
} from "../src/lib/grader";
import type { SpacedRepetitionCard } from "../electron/fs/schemas";

const card: SpacedRepetitionCard = {
  id: "c1",
  lessonId: "l1",
  type: "explain",
  front: "Why is reduction mod n a ring homomorphism?",
  back: "Because it preserves + and ×.",
  interval: 1,
  due: new Date().toISOString(),
  lapses: 0,
};

const fullReport = {
  score: 82,
  verdict: "Strong but a gap.",
  strengths: ["Identified preservation of addition"],
  gaps: ["Did not mention multiplication"],
  idealAnswer: "It preserves both operations.",
  coaching: "Name both operations explicitly.",
};

describe("parseGradeReport", () => {
  it("parses a fenced ```json block", () => {
    const text = "Here you go:\n```json\n" + JSON.stringify(fullReport) + "\n```\nDone.";
    const r = parseGradeReport(text);
    expect(r.score).toBe(82);
    expect(r.strengths).toHaveLength(1);
    expect(r.gaps[0]).toMatch(/multiplication/);
  });

  it("parses a bare object with surrounding prose", () => {
    const text = "Sure. " + JSON.stringify(fullReport) + " hope that helps";
    const r = parseGradeReport(text);
    expect(r.score).toBe(82);
    expect(r.idealAnswer).toMatch(/preserves/);
  });

  it("clamps out-of-range scores and tolerates missing arrays", () => {
    const r = parseGradeReport('```json\n{"score": 250, "verdict": "x"}\n```');
    expect(r.score).toBe(100);
    expect(r.strengths).toEqual([]);
    expect(r.gaps).toEqual([]);
  });

  it("floors a negative / non-numeric score to 0", () => {
    expect(parseGradeReport('{"score": -5}').score).toBe(0);
    expect(parseGradeReport('{"score": "abc"}').score).toBe(0);
  });

  it("throws when no JSON object is present", () => {
    expect(() => parseGradeReport("no json here")).toThrow();
  });
});

describe("scoreToGrade", () => {
  it("maps score bands to SRS grades", () => {
    expect(scoreToGrade(0)).toBe("again");
    expect(scoreToGrade(49)).toBe("again");
    expect(scoreToGrade(50)).toBe("hard");
    expect(scoreToGrade(74)).toBe("hard");
    expect(scoreToGrade(75)).toBe("good");
    expect(scoreToGrade(PERFECT_SCORE - 1)).toBe("good");
    expect(scoreToGrade(PERFECT_SCORE)).toBe("easy");
    expect(scoreToGrade(100)).toBe("easy");
  });
});

describe("scoreBand", () => {
  it("labels each band", () => {
    expect(scoreBand(10).tone).toBe("danger");
    expect(scoreBand(60).tone).toBe("warning");
    expect(scoreBand(80).tone).toBe("success");
    expect(scoreBand(95).tone).toBe("accent");
  });
});

describe("buildGraderPrompt", () => {
  it("embeds the prompt, expected answer, and learner answer", () => {
    const p = buildGraderPrompt(card, "It keeps addition.", 1);
    expect(p).toContain(card.front);
    expect(p).toContain(card.back);
    expect(p).toContain("It keeps addition.");
    expect(p).toContain("Attempt number: 1");
  });

  it("marks a blank answer", () => {
    const p = buildGraderPrompt(card, "   ", 2);
    expect(p).toContain("(blank)");
  });
});
