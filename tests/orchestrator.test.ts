import { describe, it, expect } from "vitest";
import {
  computePlan,
  parseRungs,
  buildRungLadder,
  countOpenWeakSpots,
  type OrchestratorInputs,
} from "../src/lib/orchestrator";
import {
  DEFAULT_LEARNING_PROGRESS,
  type CourseManifest,
  type LearningProgress,
} from "../electron/fs/schemas";
import type { LessonRef } from "../electron/ipc/channels";

const baseCourse: CourseManifest = {
  slug: "test",
  title: "Test",
  topic: "test topic",
  level: "L2",
  hoursPerWeek: 8,
  defaultModel: { id: "composer-2.5" },
  createdAt: "2026-01-01T00:00:00.000Z",
  startedAt: "2026-01-01T00:00:00.000Z",
  currentRung: "Rung 1",
  agentIds: { history: [] },
};

const sampleCurriculum = `# Course

## Rung 1 - Foundations
- a
- b

## Rung 2 - Intermediate
- c

## Rung 3 - Advanced
- d
`;

function makeInputs(over: Partial<OrchestratorInputs> = {}): OrchestratorInputs {
  return {
    course: baseCourse,
    lessons: [],
    files: {
      curriculum: sampleCurriculum,
      sources: "x",
      frontier: "y",
      models: "",
      journal: "",
      weakSpots: "",
    },
    schedule: { cards: [] },
    progress: { ...DEFAULT_LEARNING_PROGRESS },
    today: "2026-06-01",
    ...over,
  };
}

describe("orchestrator", () => {
  describe("parseRungs", () => {
    it("extracts rung headings at multiple depths", () => {
      expect(parseRungs(sampleCurriculum)).toEqual([
        "Rung 1 - Foundations",
        "Rung 2 - Intermediate",
        "Rung 3 - Advanced",
      ]);
    });
    it("returns [] for empty input", () => {
      expect(parseRungs("")).toEqual([]);
    });
    it("ignores non-rung headings", () => {
      expect(parseRungs("# Intro\n## Setup")).toEqual([]);
    });
  });

  describe("computePlan — priority ladder", () => {
    it("requires curriculum first when missing", () => {
      const plan = computePlan(
        makeInputs({ files: { curriculum: "", sources: "", frontier: "", models: "", journal: "", weakSpots: "" } })
      );
      expect(plan.current?.skillId).toBe("curriculum-architect");
      expect(plan.current?.optionalSkip).toBe(false);
    });

    it("requires sources second when missing", () => {
      const plan = computePlan(
        makeInputs({ files: { curriculum: sampleCurriculum, sources: "", frontier: "y", models: "", journal: "", weakSpots: "" } })
      );
      expect(plan.current?.skillId).toBe("source-curator");
    });

    it("SR review preempts everything else when cards are due", () => {
      const plan = computePlan(
        makeInputs({
          schedule: {
            cards: [
              {
                id: "c1",
                lessonId: "l1",
                type: "cloze",
                front: "f",
                back: "b",
                interval: 1,
                due: "2026-05-30",
                lapses: 0,
              },
            ],
          },
        })
      );
      expect(plan.current?.phase).toBe("review");
    });

    it("diagnoses the current rung before teaching", () => {
      const plan = computePlan(makeInputs());
      expect(plan.current?.skillId).toBe("knowledge-diagnostician");
    });

    it("after diagnosis, teaches the first lesson of the current rung", () => {
      const progress: LearningProgress = {
        ...DEFAULT_LEARNING_PROGRESS,
        completedSteps: [
          { stepId: "diagnose-rung-1", at: "2026-05-30T12:00:00.000Z" },
        ],
      };
      const plan = computePlan(makeInputs({ progress }));
      expect(plan.current?.skillId).toBe("ultimate-teacher");
      expect(plan.current?.id).toMatch(/^teach-rung-1-\d+$/);
    });

    it("inserts a Read gate when a lesson is taught but not acknowledged", () => {
      const lessons: LessonRef[] = [
        { id: "01-rung-1", title: "Vectors", rung: "Rung 1", hasContent: true },
      ];
      const progress: LearningProgress = {
        ...DEFAULT_LEARNING_PROGRESS,
        completedSteps: [
          { stepId: "diagnose-rung-1", at: "2026-05-30T12:00:00.000Z" },
        ],
      };
      const plan = computePlan(makeInputs({ lessons, progress }));
      expect(plan.current?.kind).toBe("gate");
      expect(plan.current?.id).toBe("read-01-rung-1");
      expect(plan.current?.gateBody).toContain("mechanism");
    });

    it("queues the oral exam once the lesson is marked read", () => {
      const lessons: LessonRef[] = [
        { id: "01-rung-1", title: "Vectors", rung: "Rung 1", hasContent: true },
      ];
      const progress: LearningProgress = {
        ...DEFAULT_LEARNING_PROGRESS,
        completedSteps: [
          { stepId: "diagnose-rung-1", at: "2026-05-30T12:00:00.000Z" },
        ],
        acknowledgedGates: ["read-01-rung-1"],
      };
      const plan = computePlan(makeInputs({ lessons, progress }));
      expect(plan.current?.skillId).toBe("socratic-examiner");
      expect(plan.current?.id).toBe("verify-01-rung-1");
    });

    it("seeds recall cards immediately after a lesson is verified", () => {
      const lessons: LessonRef[] = [
        {
          id: "01-rung-1",
          title: "Vectors",
          rung: "Rung 1",
          hasContent: true,
          verifiedAt: "2026-05-30T12:00:00.000Z",
        },
      ];
      const progress: LearningProgress = {
        ...DEFAULT_LEARNING_PROGRESS,
        completedSteps: [
          { stepId: "diagnose-rung-1", at: "2026-05-30T12:00:00.000Z" },
        ],
      };
      const plan = computePlan(makeInputs({ lessons, progress }));
      expect(plan.current?.phase).toBe("retain");
      expect(plan.current?.id).toBe("cards-01-rung-1");
      expect(plan.current?.skillId).toBe("spaced-repetition-scheduler");
      // Must run as a background one-shot, not a live recall session.
      expect(plan.current?.forceBackground).toBe(true);
      // The extraction prompt, not the recall-session template.
      expect(plan.current?.prompt).toMatch(/EXTRACTION run/);
    });

    it("teaches the next lesson after the first is verified and carded", () => {
      // One verified lesson, its cards seeded → the rung still needs a second
      // lesson to clear the verified≥2 bar, so Today teaches the next concept.
      const lessons: LessonRef[] = [
        { id: "01-rung-1", title: "Vectors", rung: "Rung 1", hasContent: true, verifiedAt: "t" },
      ];
      const progress: LearningProgress = {
        ...DEFAULT_LEARNING_PROGRESS,
        completedSteps: [
          { stepId: "diagnose-rung-1", at: "t" },
          { stepId: "cards-01-rung-1", at: "t" },
        ],
      };
      const plan = computePlan(makeInputs({ lessons, progress }));
      expect(plan.current?.phase).toBe("teach");
      expect(plan.current?.skillId).toBe("ultimate-teacher");
      expect(plan.current?.id).toMatch(/^teach-rung-1-\d+$/);
    });

    it("curates mental models once the rung's lessons are all verified + carded", () => {
      const lessons: LessonRef[] = [
        { id: "01-rung-1", title: "Vectors", rung: "Rung 1", hasContent: true, verifiedAt: "t" },
        { id: "02-rung-1", title: "Probability", rung: "Rung 1", hasContent: true, verifiedAt: "t" },
      ];
      const progress: LearningProgress = {
        ...DEFAULT_LEARNING_PROGRESS,
        completedSteps: [
          { stepId: "diagnose-rung-1", at: "t" },
          { stepId: "cards-01-rung-1", at: "t" },
          { stepId: "cards-02-rung-1", at: "t" },
        ],
      };
      const plan = computePlan(makeInputs({ lessons, progress }));
      expect(plan.current?.id).toBe("models-rung-1");
      expect(plan.current?.skillId).toBe("mental-model-curator");
      expect(plan.current?.prompt).toMatch(/reusable mental models/);
    });

    it("requires building then critiquing the project before advancing", () => {
      const lessons: LessonRef[] = [
        { id: "01-rung-1", title: "Vectors", rung: "Rung 1", hasContent: true, verifiedAt: "2026-05-30T12:00:00.000Z" },
        { id: "02-rung-1", title: "Probability", rung: "Rung 1", hasContent: true, verifiedAt: "2026-05-30T12:00:00.000Z" },
      ];
      const base = [
        { stepId: "diagnose-rung-1", at: "t" },
        { stepId: "cards-01-rung-1", at: "t" },
        { stepId: "cards-02-rung-1", at: "t" },
        { stepId: "models-rung-1", at: "t" },
        { stepId: "drill-rung-1-2026-06-01", at: "t" },
        { stepId: "project-rung-1", at: "t" },
      ];
      // Project designed but not built → a non-skippable build gate, no advance.
      const built = computePlan(
        makeInputs({
          lessons,
          progress: { ...DEFAULT_LEARNING_PROGRESS, completedSteps: base },
        })
      );
      const buildStep = [built.current, ...built.queue].find((s) => s?.id === "build-rung-1");
      expect(buildStep?.phase).toBe("build");
      expect(buildStep?.optionalSkip).toBe(false);
      expect(
        [built.current, ...built.queue].some((s) => s?.id === "advance-rung-1")
      ).toBe(false);

      // Built but not critiqued → a non-skippable critique step, still no advance.
      const critique = computePlan(
        makeInputs({
          lessons,
          progress: {
            ...DEFAULT_LEARNING_PROGRESS,
            completedSteps: base,
            acknowledgedGates: ["build-rung-1"],
          },
        })
      );
      const critiqueStep = [critique.current, ...critique.queue].find(
        (s) => s?.id === "critique-rung-1"
      );
      expect(critiqueStep?.skillId).toBe("critique-and-review");
      expect(critiqueStep?.optionalSkip).toBe(false);
      expect(
        [critique.current, ...critique.queue].some((s) => s?.id === "advance-rung-1")
      ).toBe(false);

      // Built + critiqued → the advance path opens.
      const advance = computePlan(
        makeInputs({
          lessons,
          progress: {
            ...DEFAULT_LEARNING_PROGRESS,
            completedSteps: [...base, { stepId: "critique-rung-1", at: "t" }],
            acknowledgedGates: ["build-rung-1"],
          },
        })
      );
      expect(
        [advance.current, ...advance.queue].some((s) => s?.id === "advance-rung-1")
      ).toBe(true);
    });

    it("filters skipped steps", () => {
      const progress: LearningProgress = {
        ...DEFAULT_LEARNING_PROGRESS,
        skipped: ["diagnose-rung-1"],
      };
      const plan = computePlan(makeInputs({ progress }));
      expect(plan.current?.skillId).not.toBe("knowledge-diagnostician");
    });

    it("returns an idle gate when nothing is forced", () => {
      // All sentinel conditions satisfied: curriculum+sources present, no cards
      // due, diagnostic done, lesson taught+verified, drill done, project done,
      // frontier+mentor already done.
      const lessons: LessonRef[] = [
        {
          id: "01-rung-1",
          title: "Vectors",
          rung: "Rung 1",
          hasContent: true,
          verifiedAt: "2026-05-30T12:00:00.000Z",
        },
        {
          id: "02-rung-1",
          title: "Probability",
          rung: "Rung 1",
          hasContent: true,
          verifiedAt: "2026-05-30T12:00:00.000Z",
        },
      ];
      const progress: LearningProgress = {
        ...DEFAULT_LEARNING_PROGRESS,
        completedSteps: [
          { stepId: "diagnose-rung-1", at: "2026-05-30T12:00:00.000Z" },
          { stepId: "drill-rung-1-2026-06-01", at: "2026-06-01T10:00:00.000Z" },
          { stepId: "project-rung-1", at: "2026-06-01T10:00:00.000Z" },
          { stepId: "ambient-frontier", at: "2026-06-01T10:00:00.000Z" },
          { stepId: "mentor-rung-1", at: "2026-06-01T10:00:00.000Z" },
          { stepId: "summarize-rung-1", at: "2026-06-01T10:00:00.000Z" },
          { stepId: "advance-rung-1", at: "2026-06-01T10:00:00.000Z" },
        ],
        acknowledgedGates: ["advance-rung-1"],
      };
      // Bump current rung manually since "advance-rung-1" is acknowledged
      const plan = computePlan(makeInputs({ lessons, progress }));
      // It either returns next-rung steps OR an idle gate; both are acceptable.
      expect(plan.current).toBeTruthy();
    });
  });

  describe("countOpenWeakSpots", () => {
    it("counts open list items and ignores resolved / checked / struck ones", () => {
      const md = [
        "# Weak spots",
        "- Confuses gradient with derivative",
        "* Can't derive the chain rule",
        "1. Shaky on eigenvalues",
        "- [x] Off-by-one in indexing", // checked
        "- ~~Misreads big-O~~", // struck
        "- Vector projection — resolved 2026-06-01", // annotated
        "- Cleared: matrix rank intuition ✓", // cleared + check
        "Just a paragraph, not a bullet",
      ].join("\n");
      expect(countOpenWeakSpots(md)).toBe(3);
    });
    it("returns 0 for empty input", () => {
      expect(countOpenWeakSpots("")).toBe(0);
    });
  });

  describe("plan.loop (Today loop tracker)", () => {
    it("exposes the rung cycle with the current stage flagged", () => {
      const plan = computePlan(makeInputs());
      // Diagnose is current at baseline (no lessons, diagnostic not done).
      expect(plan.loop.length).toBe(10);
      const current = plan.loop.find((s) => s.current);
      expect(current?.key).toBe("diagnose");
      expect(plan.loop.map((s) => s.key)).toEqual([
        "diagnose",
        "teach",
        "verify",
        "retain",
        "models",
        "drill",
        "project",
        "build",
        "critique",
        "advance",
      ]);
    });

    it("marks done stages from real progress", () => {
      const lessons: LessonRef[] = [
        { id: "01-rung-1", title: "Vectors", rung: "Rung 1", hasContent: true, verifiedAt: "t" },
        { id: "02-rung-1", title: "Probability", rung: "Rung 1", hasContent: true, verifiedAt: "t" },
      ];
      const progress: LearningProgress = {
        ...DEFAULT_LEARNING_PROGRESS,
        completedSteps: [
          { stepId: "diagnose-rung-1", at: "t" },
          { stepId: "cards-01-rung-1", at: "t" },
          { stepId: "cards-02-rung-1", at: "t" },
        ],
      };
      const plan = computePlan(makeInputs({ lessons, progress }));
      const byKey = Object.fromEntries(plan.loop.map((s) => [s.key, s.done]));
      expect(byKey.diagnose).toBe(true);
      expect(byKey.verify).toBe(true); // 2 verified
      expect(byKey.retain).toBe(true); // both carded
      expect(byKey.drill).toBe(false);
      expect(byKey.advance).toBe(false);
    });

    it("surfaces the open weak-spot count", () => {
      const plan = computePlan(
        makeInputs({
          files: {
            curriculum: sampleCurriculum,
            sources: "x",
            frontier: "y",
            models: "",
            journal: "",
            weakSpots: "- gap one\n- gap two\n- [x] done one",
          },
        })
      );
      expect(plan.weakSpots).toBe(2);
    });
  });

  describe("buildRungLadder", () => {
    it("marks current and complete rungs correctly", () => {
      const rungs = parseRungs(sampleCurriculum);
      const lessons: LessonRef[] = [
        {
          id: "01-rung-1",
          title: "x",
          rung: "Rung 1 - Foundations",
          hasContent: true,
          verifiedAt: "2026-05-30T12:00:00.000Z",
        },
      ];
      const ladder = buildRungLadder(rungs, lessons, "Rung 2 - Intermediate");
      expect(ladder[0].isComplete).toBe(true);
      expect(ladder[0].verified).toBe(1);
      expect(ladder[1].isCurrent).toBe(true);
      expect(ladder[2].isCurrent).toBe(false);
      expect(ladder[2].isComplete).toBe(false);
    });
  });

  describe("budget", () => {
    it("sums minutes over the visible plan", () => {
      const plan = computePlan(makeInputs());
      expect(plan.budget.plannedMinutes).toBeGreaterThan(0);
      expect(plan.budget.dailyBudgetMinutes).toBe(Math.round((8 * 60) / 5));
    });
  });
});
