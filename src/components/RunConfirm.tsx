import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as Popover from "@radix-ui/react-popover";
import { Play, Pencil, ChevronDown, Square, AlertTriangle } from "lucide-react";
import { useUI } from "@/state/ui";
import { useSession } from "@/state/session";
import { ModelPicker } from "./ModelPicker";
import { Button } from "./ui/Button";
import { Modal } from "./ui/Modal";
import { cn } from "@/lib/cn";
import { skillById } from "@/lib/skills";
import type { ModelSelection } from "../../electron/fs/schemas";

interface Props {
  skillId: string;
  prompt: string;
  outputTarget: string;
  defaultModel: ModelSelection;
  onConfirm: (model: ModelSelection, finalPrompt: string) => Promise<void> | void;
  /** Custom trigger render. Receives a click handler that opens the popover. */
  children?: (open: () => void) => React.ReactNode;
  /** Label used when not overriding with children. */
  label?: string;
  disabled?: boolean;
  disabledReason?: string;
}

export function RunConfirm({
  skillId,
  prompt,
  outputTarget,
  defaultModel,
  onConfirm,
  children,
  label,
  disabled,
  disabledReason,
}: Props) {
  const skill = skillById(skillId);
  const { perSkillLastModel, setSkillModel, pushToast, models, prefs } = useUI();
  // The run-confirmation contract is on by default; power users can turn it
  // off in Settings for one-click runs straight to the default model.
  const confirmRuns = prefs?.confirmRuns !== false;
  const activeRuns = useSession((s) => s.active);
  const inFlightRun = useMemo(
    () =>
      Object.values(activeRuns).find(
        (r) => r.skillId === skillId && !r.done && !r.error
      ),
    [activeRuns, skillId]
  );
  const initialModel: ModelSelection =
    perSkillLastModel[skillId] ?? defaultModel ?? { id: "composer-2.5" };

  const [open, setOpen] = useState(false);
  const [model, setModel] = useState<ModelSelection>(initialModel);
  const [showFull, setShowFull] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editedPrompt, setEditedPrompt] = useState(prompt);
  const [importing, setImporting] = useState(false);
  const [importDraft, setImportDraft] = useState("");
  const runRef = useRef<HTMLButtonElement>(null);

  // Overwrite guard: skills whose writeMode is "overwrite" replace the whole
  // target file. If a non-empty file already exists there, re-running would
  // destroy prior content (e.g. an answered diagnostic, an edited lesson).
  const willOverwrite = skill?.writeMode === "overwrite";
  const parsedTarget = useMemo(() => parseCourseTarget(outputTarget), [outputTarget]);
  const [targetExists, setTargetExists] = useState(false);
  const checkExists = useCallback(async (): Promise<boolean> => {
    if (!willOverwrite || !parsedTarget) {
      setTargetExists(false);
      return false;
    }
    try {
      const c = await window.api.courses.readFile(parsedTarget.slug, parsedTarget.rel);
      const exists = !!(c && c.trim());
      setTargetExists(exists);
      return exists;
    } catch {
      setTargetExists(false);
      return false;
    }
  }, [willOverwrite, parsedTarget]);

  useEffect(() => {
    if (open) void checkExists();
  }, [open, checkExists]);

  useEffect(() => {
    if (open) setEditedPrompt(prompt);
  }, [open, prompt]);

  useEffect(() => {
    if (open) {
      setTimeout(() => runRef.current?.focus(), 30);
    }
  }, [open]);

  const modelLabel = useMemo(() => {
    const m = models.find((mm) => mm.id === model.id);
    return m?.label ?? model.id;
  }, [models, model.id]);

  const handleRun = async () => {
    setSkillModel(skillId, model);
    setOpen(false);
    try {
      await onConfirm(model, editedPrompt);
    } catch (e: any) {
      pushToast({
        kind: "error",
        title: "Run failed",
        body: e?.message ?? String(e),
      });
    }
  };

  // One-click run path (when the confirmation contract is disabled): fire
  // immediately with the skill's remembered/default model and the unedited
  // prompt. No popover, but still routed through the same onConfirm chokepoint.
  const handleImmediate = async () => {
    setSkillModel(skillId, initialModel);
    try {
      await onConfirm(initialModel, prompt);
    } catch (e: any) {
      pushToast({
        kind: "error",
        title: "Run failed",
        body: e?.message ?? String(e),
      });
    }
  };

  // The primary trigger action: open the confirm popover, or run immediately
  // when confirmation is disabled.
  const onTrigger = () => {
    if (disabled) return;
    if (confirmRuns) {
      setOpen(true);
      return;
    }
    // One-click is on, but never silently clobber an existing artifact: if this
    // run would overwrite a non-empty target, force the confirm popover so the
    // learner sees the warning first.
    if (willOverwrite) {
      void checkExists().then((exists) => {
        if (exists) setOpen(true);
        else void handleImmediate();
      });
      return;
    }
    void handleImmediate();
  };

  const copyAiBlock = async () => {
    const payload = toAiRunBlock({
      skillId,
      modelId: model.id,
      outputTarget,
      prompt: editedPrompt,
    });
    try {
      await navigator.clipboard.writeText(payload);
      pushToast({
        kind: "success",
        title: "AI prompt block copied",
        body: "Paste it into chat tools or save it in notes.",
      });
    } catch (e: any) {
      pushToast({
        kind: "error",
        title: "Copy failed",
        body: e?.message ?? String(e),
      });
    }
  };

  const applyImportBlock = () => {
    const parsed = parseAiRunBlock(importDraft);
    if (!parsed) {
      pushToast({
        kind: "warn",
        title: "Invalid block",
        body: "Expected a ```learner-run block with metadata and prompt body.",
      });
      return;
    }
    setEditedPrompt(parsed.prompt);
    if (parsed.modelId) setModel({ id: parsed.modelId });
    setImporting(false);
    setOpen(true);
    pushToast({
      kind: "info",
      title: "Prompt imported",
      body: "Review and click Run to execute.",
    });
  };

  const handleCancel = async () => {
    if (!inFlightRun) return;
    try {
      await window.api.run.cancel(inFlightRun.runId);
      pushToast({ kind: "info", title: "Run cancelled" });
    } catch (e: any) {
      pushToast({
        kind: "error",
        title: "Cancel failed",
        body: e?.message ?? String(e),
      });
    }
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !editing) {
      e.preventDefault();
      handleRun();
    } else if (e.key === "Escape") {
      setOpen(false);
    } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "e") {
      e.preventDefault();
      setEditing(true);
    }
  };

  const renderTrigger = () => {
    if (children) return children(onTrigger);
    if (inFlightRun) {
      return (
        <button
          type="button"
          onClick={handleCancel}
          className="inline-flex items-center gap-1.5 h-8 px-3 rounded border border-warning/50 text-warning text-[12.5px] hover:bg-warning/10"
          title="A run for this skill is in flight — click to cancel"
        >
          <Square size={11} /> Cancel{" "}
          <span className="text-[10px] opacity-70">{label ?? skill?.label ?? skillId}</span>
        </button>
      );
    }
    return (
      <SplitButton
        label={label ?? skill?.label ?? skillId}
        modelLabel={modelLabel}
        disabled={disabled}
        disabledReason={disabledReason}
        oneClick={!confirmRuns}
        onMainClick={onTrigger}
        onChevronClick={() => !disabled && setOpen(true)}
      />
    );
  };

  const costEstimate = estimateCost(editedPrompt, model.id);

  return (
    <>
      <Popover.Root open={open} onOpenChange={setOpen}>
        <Popover.Anchor asChild>
          <span className="inline-block">{renderTrigger()}</span>
        </Popover.Anchor>
        <Popover.Portal>
          <Popover.Content
            side="bottom"
            align="start"
            sideOffset={6}
            className="z-50 w-[440px] rounded-md border border-border bg-bg-elevated shadow-2xl outline-none p-4 text-[13px]"
            onKeyDown={onKey}
          >
            <div className="mb-2">
              <div className="font-semibold text-text-primary">
                {skill?.label ?? skillId}
              </div>
              <div className="text-text-secondary text-[12px] mt-0.5">
                {skill?.description}
              </div>
            </div>

            {targetExists && willOverwrite && (
              <div className="my-3 flex items-start gap-2 rounded border border-warning/40 bg-warning/10 p-2.5 text-[12px] text-warning">
                <AlertTriangle size={14} className="mt-0.5 shrink-0" />
                <div>
                  <div className="font-medium">This overwrites existing content</div>
                  <div className="text-[11px] text-warning/90 mt-0.5">
                    {parsedTarget?.rel
                      ? `${parsedTarget.rel} already has content — running replaces it`
                      : "The target file already has content — running replaces it"}
                    . Any unsaved answers or edits there will be lost.
                  </div>
                </div>
              </div>
            )}

            <div className="my-3">
              <div className="text-[11px] uppercase tracking-wider text-text-muted mb-1">
                Resolved prompt
              </div>
              <pre
                className={cn(
                  "bg-bg-subtle border border-border-subtle rounded p-2 font-mono text-[12px] whitespace-pre-wrap break-words",
                  showFull ? "max-h-[320px] overflow-auto" : "max-h-[140px] overflow-hidden"
                )}
              >
                {editedPrompt}
              </pre>
              {editedPrompt.length > 400 && (
                <button
                  onClick={() => setShowFull((v) => !v)}
                  className="text-[11px] text-accent mt-1"
                >
                  {showFull ? "Show less" : "Show full"}
                </button>
              )}
              <div className="mt-2 flex items-center gap-3">
                <button
                  onClick={() => void copyAiBlock()}
                  className="text-[11px] text-accent hover:underline"
                >
                  Copy AI-ready block
                </button>
                <button
                  onClick={() => {
                    setImportDraft("");
                    setImporting(true);
                    setOpen(false);
                  }}
                  className="text-[11px] text-text-muted hover:text-text-primary"
                >
                  Import block…
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between my-3 gap-3">
              <div>
                <div className="text-[11px] uppercase tracking-wider text-text-muted mb-1">
                  Model
                </div>
                <div className="border border-border rounded flex items-center bg-bg-surface">
                  <div className="px-2 py-1 text-[12px]">{modelLabel}</div>
                  <ModelPicker value={model} onChange={setModel} />
                </div>
              </div>
              {costEstimate.tier === "premium" && (
                <div className="text-right">
                  <div className="text-[11px] uppercase tracking-wider text-text-muted mb-1">
                    Est. input cost
                  </div>
                  <span className="inline-block px-1.5 py-0.5 rounded text-[11px] bg-warning/15 text-warning">
                    {costEstimate.label}
                  </span>
                  <div className="text-[10px] text-text-muted mt-0.5">
                    Input only · output billed separately
                  </div>
                </div>
              )}
            </div>

            <div className="my-3">
              <div className="text-[11px] uppercase tracking-wider text-text-muted mb-1">
                Output target
              </div>
              <div className="text-[12px] text-text-secondary font-mono">
                {outputTarget}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 mt-4">
              <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setEditing(true)}
              >
                <Pencil size={12} /> Edit prompt…
              </Button>
              <Button
                ref={runRef}
                variant="primary"
                size="sm"
                onClick={handleRun}
              >
                <Play size={12} /> Run
              </Button>
            </div>
            <div className="mt-2 text-[11px] text-text-muted">
              Enter to run · Esc to cancel · Ctrl+E to edit
            </div>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>

      <Modal
        open={editing}
        onClose={() => setEditing(false)}
        title="Edit prompt for this run"
        width={640}
      >
        <textarea
          value={editedPrompt}
          onChange={(e) => setEditedPrompt(e.target.value)}
          className="w-full h-[260px] bg-bg-subtle border border-border rounded p-3 font-mono text-[12px] text-text-primary resize-none outline-none focus:border-accent"
        />
        <div className="text-[11px] text-text-muted mt-2">
          Edits apply only to this run. The underlying template is unchanged.
        </div>
        <div className="flex items-center justify-end gap-2 mt-4">
          <Button variant="ghost" size="sm" onClick={() => setEditing(false)}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setEditing(false);
              handleRun();
            }}
          >
            Run with edits
          </Button>
        </div>
      </Modal>

      <Modal
        open={importing}
        onClose={() => setImporting(false)}
        title="Import AI prompt block"
        width={680}
      >
        <div className="text-[12px] text-text-secondary mb-2">
          Paste a <code>```learner-run</code> block exported from this app.
          The prompt and model will be loaded for this run.
        </div>
        <textarea
          value={importDraft}
          onChange={(e) => setImportDraft(e.target.value)}
          className="w-full h-[260px] bg-bg-subtle border border-border rounded p-3 font-mono text-[12px] text-text-primary resize-none outline-none focus:border-accent"
          placeholder={"```learner-run\nskillId: ultimate-teacher\nmodel: composer-2.5\noutputTarget: courses/my-course/lessons/01/lesson.md\n---\nYour prompt here\n```"}
        />
        <div className="flex items-center justify-end gap-2 mt-4">
          <Button variant="ghost" size="sm" onClick={() => setImporting(false)}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" onClick={applyImportBlock}>
            Apply import
          </Button>
        </div>
      </Modal>
    </>
  );
}

interface SplitProps {
  label: string;
  modelLabel: string;
  onMainClick: () => void;
  onChevronClick: () => void;
  disabled?: boolean;
  disabledReason?: string;
  /** When true the main button runs immediately (no confirm popover). */
  oneClick?: boolean;
}

export const SplitButton = React.forwardRef<HTMLDivElement, SplitProps>(
  ({ label, modelLabel, onMainClick, onChevronClick, disabled, disabledReason, oneClick }, ref) => {
    return (
      <div
        ref={ref}
        title={
          disabled
            ? disabledReason
            : oneClick
              ? "One-click run is on — runs immediately. Use the model menu to confirm or edit."
              : undefined
        }
        className={cn(
          "inline-flex items-stretch border rounded transition-colors",
          disabled
            ? "border-border opacity-40 cursor-not-allowed"
            : "border-border hover:border-accent"
        )}
      >
        <button
          disabled={disabled}
          onClick={onMainClick}
          className="px-3 h-8 text-[13px] text-text-primary hover:text-accent disabled:cursor-not-allowed inline-flex items-center gap-1.5"
        >
          {oneClick && <Play size={11} className="text-accent" />}
          {label}
        </button>
        <button
          disabled={disabled}
          onClick={onChevronClick}
          className="px-2 h-8 text-[11px] text-text-muted border-l border-border hover:text-accent disabled:cursor-not-allowed flex items-center gap-1"
          title={`Model: ${modelLabel} — click to ${oneClick ? "confirm/edit" : "change"}`}
        >
          <span className="max-w-[100px] truncate">{modelLabel}</span>
          <ChevronDown size={11} />
        </button>
      </div>
    );
  }
);
SplitButton.displayName = "SplitButton";

function estimateCost(prompt: string, modelId: string): { label: string; tier: "everyday" | "premium" } {
  const tokens = Math.ceil(prompt.length / 4);
  const isPremium = /claude|gpt|gemini|grok/i.test(modelId);
  if (!isPremium) return { label: "included in plan", tier: "everyday" };
  const ratePerK =
    /opus|gpt-5\.3-codex/i.test(modelId) ? 0.06 : 0.02;
  const dollars = (tokens / 1000) * ratePerK;
  return { label: `~$${dollars.toFixed(3)}`, tier: "premium" };
}

/**
 * Extract a `{ slug, rel }` course-file target from a free-form output hint
 * like "Writes lesson to courses/my-course/lessons/01/lesson.md". Returns null
 * for hints that don't name a concrete course path (append/dated targets).
 */
function parseCourseTarget(s: string): { slug: string; rel: string } | null {
  const m = s.match(/courses\/([A-Za-z0-9._-]+)\/([^\s)]+)/);
  if (!m) return null;
  const rel = m[2].replace(/[.,;]+$/, "");
  if (!rel) return null;
  return { slug: m[1], rel };
}

export function toAiRunBlock(input: {
  skillId: string;
  modelId: string;
  outputTarget: string;
  prompt: string;
}): string {
  return [
    "```learner-run",
    `skillId: ${input.skillId}`,
    `model: ${input.modelId}`,
    `outputTarget: ${input.outputTarget}`,
    "---",
    input.prompt.trim(),
    "```",
  ].join("\n");
}

export function parseAiRunBlock(raw: string): { prompt: string; modelId?: string } | null {
  const m = raw.match(/```learner-run\s*([\s\S]*?)```/i);
  if (!m) return null;
  const body = m[1].trim();
  const marker = "\n---\n";
  const idx = body.indexOf(marker);
  if (idx < 0) return null;
  const header = body.slice(0, idx);
  const prompt = body.slice(idx + marker.length).trim();
  if (!prompt) return null;
  const modelMatch = header.match(/^\s*model\s*:\s*(.+)\s*$/im);
  return { prompt, modelId: modelMatch?.[1]?.trim() };
}
