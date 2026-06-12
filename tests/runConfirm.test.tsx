import { describe, it, expect, vi, beforeEach } from "vitest";
import React from "react";
import { render, screen, fireEvent, cleanup, waitFor } from "@testing-library/react";
import { RunConfirm, parseAiRunBlock, toAiRunBlock } from "../src/components/RunConfirm";
import { useUI } from "../src/state/ui";

// Mock window.api so the component's downstream calls don't blow up.
beforeEach(() => {
  cleanup();
  document.body.innerHTML = "";
  (window as any).api = {
    app: { setPrefs: vi.fn(async () => ({ ok: true })) },
    // Overwrite-guard existence check; default to "no existing file".
    courses: { readFile: vi.fn(async () => null) },
  };
  useUI.setState({
    models: [
      { id: "composer-2.5", label: "Composer 2.5", group: "everyday" },
      { id: "claude-4.6-sonnet", label: "Claude 4.6 Sonnet", group: "premium", costDots: 2 },
    ],
    perSkillLastModel: {},
    prefs: null,
    toasts: [],
    pushToast: () => {},
    dismissToast: () => {},
  } as any);
});

describe("RunConfirm contract", () => {
  it("does not invoke onConfirm before the user clicks Run", () => {
    const onConfirm = vi.fn();
    render(
      <RunConfirm
        skillId="curriculum-architect"
        prompt="resolved prompt body"
        outputTarget="courses/x/curriculum.md"
        defaultModel={{ id: "composer-2.5" }}
        onConfirm={onConfirm}
        label="Build curriculum"
      />
    );
    // The trigger renders the SplitButton — no confirmation, no run.
    expect(onConfirm).not.toHaveBeenCalled();
    expect(screen.getAllByText("Build curriculum").length).toBeGreaterThan(0);
  });

  it("opens the confirmation popover when the trigger is clicked", () => {
    const onConfirm = vi.fn();
    render(
      <RunConfirm
        skillId="curriculum-architect"
        prompt="resolved prompt body"
        outputTarget="courses/x/curriculum.md"
        defaultModel={{ id: "composer-2.5" }}
        onConfirm={onConfirm}
        label="Build curriculum"
      />
    );
    fireEvent.click(screen.getAllByText("Build curriculum")[0]);
    expect(screen.getAllByText(/Resolved prompt/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Output target/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText("courses/x/curriculum.md").length).toBeGreaterThan(0);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("only invokes onConfirm when Run is clicked inside the popover", () => {
    const onConfirm = vi.fn();
    render(
      <RunConfirm
        skillId="curriculum-architect"
        prompt="resolved prompt body"
        outputTarget="courses/x/curriculum.md"
        defaultModel={{ id: "composer-2.5" }}
        onConfirm={onConfirm}
        label="Build curriculum"
      />
    );
    fireEvent.click(screen.getAllByText("Build curriculum")[0]);
    const runButtons = screen.getAllByRole("button", { name: /run/i });
    const runBtn = runButtons.find((b) => b.textContent?.trim() === "Run");
    expect(runBtn).toBeDefined();
    fireEvent.click(runBtn!);
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onConfirm.mock.calls[0][0]).toEqual({ id: "composer-2.5" });
    expect(onConfirm.mock.calls[0][1]).toBe("resolved prompt body");
  });

  it("disabled state does not open the popover", () => {
    const onConfirm = vi.fn();
    render(
      <RunConfirm
        skillId="critique-and-review"
        prompt="x"
        outputTarget="x"
        defaultModel={{ id: "composer-2.5" }}
        onConfirm={onConfirm}
        label="Review my work"
        disabled
        disabledReason="No artifact yet."
      />
    );
    const trigger = screen.getAllByText("Review my work")[0];
    fireEvent.click(trigger);
    // Popover should NOT appear
    expect(screen.queryByText(/Resolved prompt/i)).toBeNull();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("persists per-skill model selection when Run is clicked", () => {
    const onConfirm = vi.fn();
    render(
      <RunConfirm
        skillId="ultimate-teacher"
        prompt="p"
        outputTarget="t"
        defaultModel={{ id: "composer-2.5" }}
        onConfirm={onConfirm}
        label="Teach"
      />
    );
    fireEvent.click(screen.getAllByText("Teach")[0]);
    const runBtn = screen
      .getAllByRole("button", { name: /run/i })
      .find((b) => b.textContent?.trim() === "Run");
    fireEvent.click(runBtn!);
    const persisted = useUI.getState().perSkillLastModel["ultimate-teacher"];
    expect(persisted).toEqual({ id: "composer-2.5" });
  });

  it("runs immediately without a popover when confirmRuns is disabled", async () => {
    useUI.setState({
      prefs: { confirmRuns: false } as any,
    } as any);
    const onConfirm = vi.fn();
    render(
      <RunConfirm
        skillId="curriculum-architect"
        prompt="resolved prompt body"
        outputTarget="courses/x/curriculum.md"
        defaultModel={{ id: "composer-2.5" }}
        onConfirm={onConfirm}
        label="Build curriculum"
      />
    );
    // Clicking the main trigger fires onConfirm directly — no popover appears.
    // For overwrite-mode skills the trigger first checks (async) whether the
    // target already exists; with no existing file it proceeds to run.
    fireEvent.click(screen.getAllByText("Build curriculum")[0]);
    await waitFor(() => expect(onConfirm).toHaveBeenCalledTimes(1));
    expect(screen.queryByText(/Resolved prompt/i)).toBeNull();
    expect(onConfirm.mock.calls[0][0]).toEqual({ id: "composer-2.5" });
    expect(onConfirm.mock.calls[0][1]).toBe("resolved prompt body");
  });

  it("forces the confirm popover (with overwrite warning) when the target already exists", async () => {
    useUI.setState({
      prefs: { confirmRuns: false } as any,
    } as any);
    (window as any).api.courses.readFile = vi.fn(async () => "existing content");
    const onConfirm = vi.fn();
    render(
      <RunConfirm
        skillId="curriculum-architect"
        prompt="resolved prompt body"
        outputTarget="courses/x/curriculum.md"
        defaultModel={{ id: "composer-2.5" }}
        onConfirm={onConfirm}
        label="Build curriculum"
      />
    );
    fireEvent.click(screen.getAllByText("Build curriculum")[0]);
    // Instead of running, it opens the popover so the user sees the warning.
    await waitFor(() =>
      expect(screen.getAllByText(/overwrites existing content/i).length).toBeGreaterThan(0)
    );
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("exports and parses AI run blocks for copy/paste workflows", () => {
    const block = toAiRunBlock({
      skillId: "ultimate-teacher",
      modelId: "composer-2.5",
      outputTarget: "courses/x/lessons/01-intro/lesson.md",
      prompt: "Teach this concept deeply.",
    });
    expect(block).toContain("```learner-run");
    const parsed = parseAiRunBlock(block);
    expect(parsed).toEqual({
      prompt: "Teach this concept deeply.",
      modelId: "composer-2.5",
    });
  });
});
