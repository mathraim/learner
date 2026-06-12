import { describe, it, expect } from "vitest";
import {
  parseDiagnosticDoc,
  serializeDiagnosticDoc,
  isDiagnosticFile,
  isProbeAnswered,
  answeredCount,
  allAnswered,
} from "../src/lib/diagnostic";

const validDoc = {
  schemaVersion: 1,
  kind: "diagnostic",
  course: "real-analysis",
  rung: "Rung 1: Construction of R",
  rungSlug: "rung-1-construction-of-r",
  mode: "thorough",
  createdAt: "2026-05-28T00:00:00Z",
  status: "awaiting-answers",
  priorLevel: "L2",
  pillars: [{ id: "A", name: "Completeness", capability: "x", exitCriterion: "EC1" }],
  exitBar: [{ id: "EC1", text: "do the thing", pillar: "A" }],
  probes: [
    {
      id: "P1",
      type: "predict-the-output",
      pillar: "A",
      exitCriterion: "EC1",
      prompt: "Predict $x$.",
      response: { answer: "", mechanism: "", confidence: 0, why: "" },
    },
  ],
};

describe("diagnostic file detection", () => {
  it("matches the diagnostic JSON artifact only", () => {
    expect(isDiagnosticFile("2026-05-28-diagnostic-rung-1.json")).toBe(true);
    expect(isDiagnosticFile("reviews/2026-05-28-diagnostic-rung-1.json")).toBe(true);
    expect(isDiagnosticFile("2026-05-28-diagnostic-rung-1.md")).toBe(false);
    expect(isDiagnosticFile("2026-05-28-socratic-x.md")).toBe(false);
    expect(isDiagnosticFile("schedule.json")).toBe(false);
  });
});

describe("parseDiagnosticDoc", () => {
  it("parses a valid diagnostic", () => {
    const doc = parseDiagnosticDoc(JSON.stringify(validDoc));
    expect(doc).not.toBeNull();
    expect(doc!.rung).toContain("Rung 1");
    expect(doc!.probes).toHaveLength(1);
  });

  it("coerces a string confidence and clamps it", () => {
    const d = structuredClone(validDoc);
    (d.probes[0].response as any).confidence = "4";
    const doc = parseDiagnosticDoc(JSON.stringify(d));
    expect(doc!.probes[0].response.confidence).toBe(4);
  });

  it("falls back to defaults for an unknown probe type / score noise", () => {
    const d = structuredClone(validDoc);
    (d.probes[0] as any).type = "nonsense-type";
    const doc = parseDiagnosticDoc(JSON.stringify(d));
    expect(doc!.probes[0].type).toBe("predict-the-output");
  });

  it("rejects non-JSON and non-diagnostic JSON", () => {
    expect(parseDiagnosticDoc("not json")).toBeNull();
    expect(parseDiagnosticDoc("")).toBeNull();
    expect(parseDiagnosticDoc(JSON.stringify({ cards: [] }))).toBeNull();
  });

  it("round-trips through serialize", () => {
    const doc = parseDiagnosticDoc(JSON.stringify(validDoc))!;
    const again = parseDiagnosticDoc(serializeDiagnosticDoc(doc))!;
    expect(again.rungSlug).toBe(doc.rungSlug);
  });
});

describe("answered helpers", () => {
  it("an empty response is not answered", () => {
    const doc = parseDiagnosticDoc(JSON.stringify(validDoc))!;
    expect(isProbeAnswered(doc.probes[0])).toBe(false);
    expect(answeredCount(doc)).toBe(0);
    expect(allAnswered(doc)).toBe(false);
  });

  it("requires both an answer and a staked confidence", () => {
    const d = structuredClone(validDoc);
    d.probes[0].response = { answer: "yes", mechanism: "", confidence: 0, why: "" };
    let doc = parseDiagnosticDoc(JSON.stringify(d))!;
    expect(isProbeAnswered(doc.probes[0])).toBe(false); // confidence 0
    d.probes[0].response.confidence = 3;
    doc = parseDiagnosticDoc(JSON.stringify(d))!;
    expect(isProbeAnswered(doc.probes[0])).toBe(true);
    expect(allAnswered(doc)).toBe(true);
  });
});
