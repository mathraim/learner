import React, { useState } from "react";
import { Modal } from "./ui/Modal";
import { Button } from "./ui/Button";
import { ModelPicker } from "./ModelPicker";
import { useCourses } from "@/state/courses";
import { useUI } from "@/state/ui";
import type { CourseManifest, ModelSelection } from "../../electron/fs/schemas";

interface Props {
  open: boolean;
  onClose: () => void;
  onCreated: (slug: string) => void | Promise<void>;
}

const LEVELS: { id: CourseManifest["level"]; tip: string }[] = [
  { id: "L1", tip: "Total beginner" },
  { id: "L2", tip: "Some exposure" },
  { id: "L3", tip: "Working knowledge" },
  { id: "L4", tip: "Advanced practitioner" },
  { id: "L5", tip: "Expert" },
  { id: "L6", tip: "World-class" },
];

function slugifyTopic(s: string): string {
  return s
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 60);
}

export function NewCourseModal({ open, onClose, onCreated }: Props) {
  const [step, setStep] = useState(1);
  const [title, setTitle] = useState("");
  const [topic, setTopic] = useState("");
  const [additionalContext, setAdditionalContext] = useState("");
  const [hoursPerWeek, setHoursPerWeek] = useState(8);
  const [level, setLevel] = useState<CourseManifest["level"]>("L2");
  const prefs = useUI((s) => s.prefs);
  const [model, setModel] = useState<ModelSelection>(
    () => prefs?.defaultModel ?? { id: "composer-2.5" }
  );
  // Re-sync model when prefs land (the modal can mount before prefs do).
  React.useEffect(() => {
    if (prefs?.defaultModel) setModel((m) => (m.id === "composer-2.5" ? prefs.defaultModel! : m));
  }, [prefs?.defaultModel]);
  const [busy, setBusy] = useState(false);
  const [busyMessage, setBusyMessage] = useState("");
  const { refresh, courses } = useCourses();
  const { pushToast } = useUI();

  // Slug-uniqueness preview. Same algorithm the main process uses
  // (courses.create derives the slug from title || topic).
  const candidateSlug = slugifyTopic(title || topic);
  const slugTaken = candidateSlug
    ? courses.some((c) => c.manifest.slug === candidateSlug)
    : false;

  const submit = async () => {
    if (busy) return;
    setBusy(true);
    try {
      setBusyMessage("Creating your course workspace...");
      const m = await window.api.courses.create({
        title: title || topic,
        topic,
        additionalContext: additionalContext.trim() || undefined,
        level,
        hoursPerWeek,
        defaultModel: model,
      });
      setBusyMessage("Refreshing course list...");
      await refresh();
      setBusyMessage("Opening your new course...");
      await onCreated(m.slug);
      onClose();
      setStep(1);
      setTitle("");
      setTopic("");
      setAdditionalContext("");
    } catch (e: any) {
      pushToast({ kind: "error", title: "Failed to create course", body: e.message });
    } finally {
      setBusy(false);
      setBusyMessage("");
    }
  };

  return (
    <Modal open={open} onClose={() => !busy && onClose()} title="New course" width={560}>
      {step === 1 ? (
        <div className="space-y-3">
          <Field label="Topic">
            <input
              autoFocus
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. real analysis"
              className="w-full bg-bg-subtle border border-border rounded px-3 h-9 text-[13px] outline-none focus:border-accent"
            />
          </Field>
          <Field label="Title (optional)">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Real Analysis from Scratch"
              className="w-full bg-bg-subtle border border-border rounded px-3 h-9 text-[13px] outline-none focus:border-accent"
            />
            {candidateSlug && (
              <div
                className={
                  "mt-1 text-[11px] " +
                  (slugTaken ? "text-danger" : "text-text-muted")
                }
              >
                Folder slug:{" "}
                <code className="font-mono">{candidateSlug}</code>
                {slugTaken
                  ? " — a course with this slug already exists. Pick a different title."
                  : ""}
              </div>
            )}
          </Field>
          <Field label="Additional context (optional)">
            <textarea
              value={additionalContext}
              onChange={(e) => setAdditionalContext(e.target.value)}
              placeholder="Anything important the AI should know for this course (goals, constraints, preferred style, deadlines, etc.)"
              rows={4}
              className="w-full bg-bg-subtle border border-border rounded px-3 py-2 text-[13px] outline-none focus:border-accent resize-y"
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Hours per week">
              <input
                type="number"
                min={1}
                max={80}
                value={hoursPerWeek}
                onChange={(e) => setHoursPerWeek(parseInt(e.target.value) || 1)}
                className="w-full bg-bg-subtle border border-border rounded px-3 h-9 text-[13px] outline-none focus:border-accent"
              />
            </Field>
            <Field label="Current level">
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value as CourseManifest["level"])}
                className="w-full bg-bg-subtle border border-border rounded px-3 h-9 text-[13px] outline-none focus:border-accent"
              >
                {LEVELS.map((l) => (
                  <option key={l.id} value={l.id} title={l.tip}>
                    {l.id} — {l.tip}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-3">
            <Button variant="ghost" onClick={onClose} disabled={busy}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={() => setStep(2)}
              disabled={!topic.trim() || busy || slugTaken}
            >
              Continue
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <Field label="Default model for this course">
            <div className="border border-border rounded flex items-center bg-bg-subtle h-9">
              <div className="px-3 text-[13px] flex-1">{model.id}</div>
              <ModelPicker value={model} onChange={setModel} />
            </div>
          </Field>
          <div className="text-[12px] text-text-muted">
            You can change this per run.
          </div>
          {busy && (
            <div className="rounded border border-accent/30 bg-accent/10 px-3 py-2">
              <div className="text-[12px] text-text-secondary">{busyMessage}</div>
              <div className="mt-2 h-1 w-full overflow-hidden rounded bg-bg-subtle">
                <div className="h-full w-1/2 animate-pulse rounded bg-accent" />
              </div>
            </div>
          )}
          <div className="flex justify-between gap-2 pt-3">
            <Button variant="ghost" onClick={() => setStep(1)} disabled={busy}>
              Back
            </Button>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={onClose} disabled={busy}>
                Cancel
              </Button>
              <Button variant="primary" onClick={submit} disabled={busy}>
                {busy ? "Creating..." : "Create course"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <div className="text-[11px] uppercase tracking-wider text-text-muted mb-1">
        {label}
      </div>
      {children}
    </label>
  );
}
