import React, { useEffect, useMemo, useRef, useState } from "react";
import { Md } from "../ui/Md";
import { Button } from "../ui/Button";
import { RunConfirm, toAiRunBlock } from "../RunConfirm";
import { useUI } from "@/state/ui";
import { useSession } from "@/state/session";
import { useLearning } from "@/state/learning";
import { useCourses } from "@/state/courses";
import { launchSkill } from "@/hooks/useCursorAgent";
import { SKILLS } from "@/lib/skills";
import { buildDiagnosticGradePrompt, diagnosticReportRel } from "@/lib/prompts";
import {
  parseDiagnosticDoc,
  serializeDiagnosticDoc,
  isProbeAnswered,
  answeredCount,
  allAnswered,
  PROBE_TYPE_LABEL,
  SCORE_LABEL_TONE,
} from "@/lib/diagnostic";
import type {
  DiagnosticDoc,
  DiagnosticProbe,
  DiagnosticResponse,
  ModelSelection,
} from "../../../electron/fs/schemas";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardCopy,
  FileText,
  List,
  Loader2,
  Lock,
  Maximize2,
} from "lucide-react";

const SAVE_DEBOUNCE_MS = 600;

const GRADE_MODEL: ModelSelection =
  SKILLS["knowledge-diagnostician"]?.defaultModel ?? { id: "composer-2.5" };

interface Props {
  courseSlug: string;
  relPath: string;
  /** Lets the runner jump the Diagnose list to the graded .md report. */
  onSelectEntry?: (relPath: string) => void;
}

export function DiagnosticRunner({ courseSlug, relPath, onSelectEntry }: Props) {
  const pushToast = useUI((s) => s.pushToast);
  const activeRuns = useSession((s) => s.active);
  const { activeCourse } = useCourses();

  const [doc, setDoc] = useState<DiagnosticDoc | null>(null);
  const [raw, setRaw] = useState<string>("");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [contextOpen, setContextOpen] = useState(false);
  // Interactive answering: "focus" walks one probe at a time (default), "list"
  // shows them all at once. Graded docs always render the full list.
  const [mode, setMode] = useState<"focus" | "list">("focus");
  const [cursor, setCursor] = useState(0);

  // The exact string currently on disk (loaded or last written by us). Used to
  // distinguish our own writes / no-op fs events from the grader's update.
  const savedContentRef = useRef<string>("");
  const dirtyRef = useRef(false);
  const savingRef = useRef(false);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const completedRef = useRef(false);
  // Always points at the latest doc so the unmount flush can save in-flight
  // edits even when the user switches files before the debounce fires.
  const docRef = useRef<DiagnosticDoc | null>(null);
  docRef.current = doc;

  // A diagnostician run is in flight anywhere in the app. Note this is NOT
  // necessarily *this* diagnostic's grade run — runs don't carry the target
  // rung — so we only treat it as "grading this doc" when this doc is itself
  // ready-to-grade (see `gradingThisDoc`).
  const anyDiagnosticianRun = useMemo(
    () =>
      Object.values(activeRuns).some(
        (r) => r.skillId === "knowledge-diagnostician" && !r.done && !r.error
      ),
    [activeRuns]
  );

  const load = React.useCallback(async () => {
    const content = await window.api.courses.readFile(courseSlug, relPath);
    const text = content ?? "";
    setRaw(text);
    savedContentRef.current = text;
    const parsed = parseDiagnosticDoc(text);
    if (!parsed) {
      setLoadError("This diagnostic file could not be parsed as a valid diagnostic.");
      setDoc(null);
      return;
    }
    setLoadError(null);
    setDoc(parsed);
  }, [courseSlug, relPath]);

  // Initial load + reset when the selected file changes.
  useEffect(() => {
    dirtyRef.current = false;
    completedRef.current = false;
    setDoc(null);
    setLoadError(null);
    setCursor(0);
    setMode("focus");
    void load();
  }, [load]);

  // Watch the file for the grader's update. Ignore our own writes and any
  // event while the learner has unsaved edits (don't clobber typing).
  useEffect(() => {
    const off = window.api.fs.onChange((ev) => {
      if (!ev.path.replace(/\\/g, "/").endsWith(relPath)) return;
      if (dirtyRef.current || savingRef.current) return;
      window.api.courses.readFile(courseSlug, relPath).then((c) => {
        const text = c ?? "";
        if (text === savedContentRef.current) return; // no-op / our write
        savedContentRef.current = text;
        const parsed = parseDiagnosticDoc(text);
        if (parsed) {
          setDoc(parsed);
          setLoadError(null);
        }
      });
    });
    return off;
  }, [courseSlug, relPath]);

  // When grading lands, mark the orchestrator's diagnose step complete once.
  useEffect(() => {
    if (doc?.status === "graded" && !completedRef.current && doc.rungSlug) {
      completedRef.current = true;
      void useLearning.getState().completeDiagnostic(doc.rungSlug);
    }
  }, [doc?.status, doc?.rungSlug]);

  // Flush any pending save on unmount (e.g. switching to another review)
  // so a just-changed field is never lost to the debounce window.
  useEffect(() => {
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      if (dirtyRef.current && docRef.current) {
        const text = serializeDiagnosticDoc({
          ...docRef.current,
          updatedAt: new Date().toISOString(),
        });
        void window.api.courses.writeFile(courseSlug, relPath, text);
      }
    };
  }, [courseSlug, relPath]);

  const persist = React.useCallback(
    async (next: DiagnosticDoc) => {
      savingRef.current = true;
      const withStamp: DiagnosticDoc = {
        ...next,
        updatedAt: new Date().toISOString(),
      };
      const text = serializeDiagnosticDoc(withStamp);
      try {
        await window.api.courses.writeFile(courseSlug, relPath, text);
        savedContentRef.current = text;
        dirtyRef.current = false;
      } catch (e: any) {
        pushToast({ kind: "error", title: "Save failed", body: e?.message ?? String(e) });
      } finally {
        savingRef.current = false;
      }
    },
    [courseSlug, relPath, pushToast]
  );

  const scheduleSave = React.useCallback(
    (next: DiagnosticDoc) => {
      dirtyRef.current = true;
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(() => void persist(next), SAVE_DEBOUNCE_MS);
    },
    [persist]
  );

  const flushSave = React.useCallback(async () => {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    if (doc && dirtyRef.current) await persist(doc);
  }, [doc, persist]);

  const updateResponse = (probeId: string, patch: Partial<DiagnosticResponse>) => {
    setDoc((cur) => {
      if (!cur) return cur;
      const next: DiagnosticDoc = {
        ...cur,
        probes: cur.probes.map((p) =>
          p.id === probeId ? { ...p, response: { ...p.response, ...patch } } : p
        ),
      };
      scheduleSave(next);
      return next;
    });
  };

  const ctxForPrompt = useMemo(() => {
    if (!doc) return null;
    return {
      courseSlug,
      topic: activeCourse?.topic ?? "",
      title: activeCourse?.title ?? "",
      level: activeCourse?.level ?? "L1",
      hoursPerWeek: activeCourse?.hoursPerWeek ?? 0,
      currentRung: doc.rung,
      date: (doc.createdAt || new Date().toISOString()).slice(0, 10),
      rungSlug: doc.rungSlug,
    };
  }, [doc, courseSlug, activeCourse]);

  const gradePrompt = useMemo(
    () => (ctxForPrompt ? buildDiagnosticGradePrompt(ctxForPrompt) : null),
    [ctxForPrompt]
  );

  const submitForGrading = async (model: ModelSelection, prompt: string) => {
    if (!doc) return;
    const next: DiagnosticDoc = { ...doc, status: "ready-to-grade" };
    setDoc(next);
    dirtyRef.current = true;
    await persist(next);
    await launchSkill({
      courseSlug,
      skillId: "knowledge-diagnostician",
      prompt,
      model,
    });
  };

  const copyGradingPrompt = async () => {
    if (!gradePrompt || !ctxForPrompt) return;
    await flushSave();
    const block = toAiRunBlock({
      skillId: "knowledge-diagnostician",
      modelId: GRADE_MODEL.id,
      outputTarget: diagnosticReportRel(ctxForPrompt),
      prompt: gradePrompt.prompt,
    });
    try {
      await navigator.clipboard.writeText(block);
      pushToast({
        kind: "success",
        title: "Grading prompt copied",
        body: "Paste it into Cursor chat to grade this diagnostic there.",
      });
    } catch (e: any) {
      pushToast({ kind: "error", title: "Copy failed", body: e?.message ?? String(e) });
    }
  };

  if (loadError) {
    return (
      <div className="max-w-2xl mx-auto p-8">
        <div className="border border-warning/40 bg-warning/5 rounded p-4">
          <div className="text-[13px] text-warning font-medium mb-1">
            Couldn't open this diagnostic
          </div>
          <div className="text-[12px] text-text-secondary mb-3">{loadError}</div>
          <details>
            <summary className="text-[11px] text-text-muted cursor-pointer">
              View raw file
            </summary>
            <pre className="mt-2 bg-bg-subtle border border-border-subtle rounded p-2 text-[11px] whitespace-pre-wrap break-words max-h-[300px] overflow-auto">
              {raw || "(empty)"}
            </pre>
          </details>
        </div>
      </div>
    );
  }

  if (!doc) {
    return (
      <div className="h-full flex items-center justify-center text-text-muted text-[13px] italic">
        Loading diagnostic…
      </div>
    );
  }

  const total = doc.probes.length;
  const answered = answeredCount(doc);
  const complete = allAnswered(doc);
  const graded = doc.status === "graded";
  // Lock inputs only while graded or while a grade run is actually in flight.
  // A "ready-to-grade" doc with no live run (e.g. the grade run failed, or the
  // learner copied the prompt to chat) stays editable and re-submittable —
  // never a dead end.
  // Scope the lock to THIS doc: only lock while it's actually submitted
  // ("ready-to-grade") and a grade run is live. A diagnostician run for a
  // different rung/diagnostic must not freeze an unrelated, still-being-answered
  // diagnostic.
  const gradeInFlight = anyDiagnosticianRun && doc.status === "ready-to-grade";
  const readOnly = graded || gradeInFlight;
  const resubmit = doc.status === "ready-to-grade";

  // The focused stepper only applies to an ungraded doc with >1 probe.
  const focusMode = !graded && mode === "focus" && total > 1;
  const safeCursor = Math.min(cursor, Math.max(0, total - 1));
  const goTo = (i: number) => {
    void flushSave();
    setCursor(Math.max(0, Math.min(total - 1, i)));
  };

  return (
    <div className="max-w-3xl mx-auto px-8 py-6">
      {/* Header */}
      <div className="mb-5">
        <div className="text-[10px] uppercase tracking-wider text-amber-300 mb-1">
          Interactive diagnostic · knowledge-diagnostician
        </div>
        <h1 className="text-[20px] font-semibold leading-snug">{doc.rung}</h1>
        <div className="text-[11px] text-text-muted mt-1 flex items-center gap-2 flex-wrap">
          <span className="capitalize">{doc.mode} mode</span>
          <span>·</span>
          <span>{total} probes</span>
          {doc.priorLevel && (
            <>
              <span>·</span>
              <span>entering at {doc.priorLevel}</span>
            </>
          )}
          <span>·</span>
          <StatusPill status={doc.status} gradeInFlight={gradeInFlight} />
        </div>
        {!graded && total > 1 && (
          <div className="mt-3 inline-flex items-center rounded border border-border overflow-hidden">
            <ModeToggle active={mode === "focus"} onClick={() => setMode("focus")}>
              <Maximize2 size={11} /> Focus
            </ModeToggle>
            <ModeToggle active={mode === "list"} onClick={() => setMode("list")}>
              <List size={11} /> All probes
            </ModeToggle>
          </div>
        )}
      </div>

      {/* Progress / grading banner */}
      {!graded && (
        <div className="mb-5">
          <div className="flex items-center justify-between text-[11px] text-text-muted mb-1">
            <span>
              {answered} / {total} answered
            </span>
            {!complete && (
              <span>Answer all probes (with a confidence) to submit.</span>
            )}
          </div>
          <div className="h-1.5 bg-bg-subtle rounded overflow-hidden">
            <div
              className="h-full bg-accent transition-[width] duration-150"
              style={{ width: `${total ? (answered / total) * 100 : 0}%` }}
            />
          </div>
        </div>
      )}

      {graded && doc.report && <GradedSummary doc={doc} onSelectEntry={onSelectEntry} />}

      {/* Context (pillars + exit bar) */}
      {(doc.pillars.length > 0 || doc.exitBar.length > 0) && (
        <div className="mb-5 border border-border-subtle rounded">
          <button
            onClick={() => setContextOpen((v) => !v)}
            className="w-full flex items-center gap-1.5 px-3 py-2 text-[11px] uppercase tracking-wider text-text-muted hover:text-text-secondary"
          >
            {contextOpen ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
            Pillars &amp; exit bar
          </button>
          {contextOpen && (
            <div className="px-3 pb-3 space-y-3">
              {doc.pillars.map((p) => (
                <div key={p.id} className="text-[12px]">
                  <span className="font-semibold text-text-primary">
                    {p.id}. {p.name}
                  </span>
                  {p.exitCriterion && (
                    <span className="text-text-muted"> · {p.exitCriterion}</span>
                  )}
                  {p.capability && (
                    <div className="text-text-secondary mt-0.5">{p.capability}</div>
                  )}
                </div>
              ))}
              {doc.exitBar.map((e) => (
                <div key={e.id} className="text-[12px] text-text-secondary">
                  {e.text}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Probes — focused stepper (one at a time) or the full list. */}
      {focusMode ? (
        <div className="space-y-4">
          <ProbeMiniMap
            probes={doc.probes}
            cursor={safeCursor}
            onJump={goTo}
          />
          <ProbeCard
            key={doc.probes[safeCursor].id}
            probe={doc.probes[safeCursor]}
            index={safeCursor}
            readOnly={readOnly}
            onChange={(patch) => updateResponse(doc.probes[safeCursor].id, patch)}
            onBlur={() => void flushSave()}
          />
          <div className="flex items-center justify-between">
            <button
              onClick={() => goTo(safeCursor - 1)}
              disabled={safeCursor === 0}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded border border-border text-text-secondary text-[12px] hover:text-text-primary hover:border-accent disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ArrowLeft size={13} /> Previous
            </button>
            <span className="text-[11px] text-text-muted tabular-nums">
              Probe {safeCursor + 1} of {total}
            </span>
            {safeCursor < total - 1 ? (
              <button
                onClick={() => goTo(safeCursor + 1)}
                className="inline-flex items-center gap-1.5 h-9 px-3 rounded border border-border text-text-secondary text-[12px] hover:text-text-primary hover:border-accent"
              >
                {isProbeAnswered(doc.probes[safeCursor]) ? "Next" : "Skip for now"}
                <ArrowRight size={13} />
              </button>
            ) : (
              <span className="text-[11px] text-text-muted">
                {complete ? "All answered — submit below" : "Last probe"}
              </span>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {doc.probes.map((probe, index) => (
            <ProbeCard
              key={probe.id}
              probe={probe}
              index={index}
              readOnly={readOnly}
              onChange={(patch) => updateResponse(probe.id, patch)}
              onBlur={() => void flushSave()}
            />
          ))}
        </div>
      )}

      {/* Footer actions */}
      {!graded && (
        <div className="mt-6 border-t border-border-subtle pt-5">
          {gradeInFlight ? (
            <div className="flex items-center gap-2 text-[13px] text-accent">
              <Loader2 size={14} className="animate-spin" />
              Grading in progress — your calibrated report will appear here.
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center gap-3 flex-wrap">
                {gradePrompt && ctxForPrompt && (
                  <RunConfirm
                    skillId="knowledge-diagnostician"
                    prompt={gradePrompt.prompt}
                    outputTarget={diagnosticReportRel(ctxForPrompt)}
                    defaultModel={GRADE_MODEL}
                    label="Submit for grading"
                    disabled={!complete}
                    disabledReason={
                      complete ? undefined : "Answer every probe (with a confidence) first."
                    }
                    onConfirm={submitForGrading}
                  >
                    {(open) => (
                      <button
                        onClick={() => complete && open()}
                        disabled={!complete}
                        className="inline-flex items-center gap-2 h-9 px-4 rounded bg-accent text-bg-canvas text-[13px] font-medium hover:bg-accent/90 disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        <CheckCircle2 size={14} />
                        {resubmit ? "Re-submit for grading" : "Submit for grading"}
                      </button>
                    )}
                  </RunConfirm>
                )}
                <button
                  onClick={() => void copyGradingPrompt()}
                  disabled={!complete}
                  className="inline-flex items-center gap-1.5 h-9 px-3 rounded border border-border text-text-secondary text-[12px] hover:text-text-primary hover:border-accent disabled:opacity-40 disabled:cursor-not-allowed"
                  title="Copy the grading prompt to run in Cursor chat instead"
                >
                  <ClipboardCopy size={12} /> Copy grading prompt for chat
                </button>
              </div>
              <div className="text-[11px] text-text-muted">
                {resubmit
                  ? "Already submitted once — edit any answer and re-submit, or grade in chat. "
                  : "Answers autosave as you type. "}
                Grading reads your answers back, scores each probe, and writes your
                calibrated report.
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function ModeToggle({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-1 px-2.5 h-7 text-[11px] border-l first:border-l-0 border-border transition-colors ${
        active
          ? "bg-accent text-bg-canvas font-medium"
          : "bg-bg-subtle text-text-secondary hover:text-text-primary"
      }`}
    >
      {children}
    </button>
  );
}

/**
 * Glanceable, clickable map of every probe in the focused stepper: a filled dot
 * for answered probes, a ring for the current one, hollow for untouched. Lets
 * the learner jump anywhere and see at a glance what's left — the stepper never
 * traps them in a linear march.
 */
function ProbeMiniMap({
  probes,
  cursor,
  onJump,
}: {
  probes: DiagnosticProbe[];
  cursor: number;
  onJump: (i: number) => void;
}) {
  return (
    <div className="flex items-center gap-1.5 flex-wrap" role="tablist" aria-label="Probes">
      {probes.map((p, i) => {
        const answered = isProbeAnswered(p);
        const current = i === cursor;
        return (
          <button
            key={p.id}
            role="tab"
            aria-selected={current}
            aria-label={`Probe ${i + 1}${answered ? " (answered)" : ""}`}
            title={`Probe ${i + 1}${answered ? " · answered" : ""}`}
            onClick={() => onJump(i)}
            className={`w-6 h-6 rounded text-[10px] tabular-nums inline-flex items-center justify-center border transition-colors ${
              current
                ? "border-accent text-accent bg-accent/10 font-medium"
                : answered
                  ? "border-success/40 text-success bg-success/10"
                  : "border-border text-text-muted bg-bg-subtle hover:text-text-secondary"
            }`}
          >
            {i + 1}
          </button>
        );
      })}
    </div>
  );
}

function StatusPill({
  status,
  gradeInFlight,
}: {
  status: DiagnosticDoc["status"];
  gradeInFlight: boolean;
}) {
  if (gradeInFlight) {
    return (
      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] bg-accent/15 text-accent">
        <Loader2 size={9} className="animate-spin" /> grading
      </span>
    );
  }
  const map: Record<DiagnosticDoc["status"], { label: string; cls: string }> = {
    "awaiting-answers": { label: "awaiting answers", cls: "bg-amber-500/15 text-amber-300" },
    "ready-to-grade": { label: "ready to grade", cls: "bg-sky-500/15 text-sky-300" },
    graded: { label: "graded", cls: "bg-success/15 text-success" },
  };
  const s = map[status];
  return (
    <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] ${s.cls}`}>
      {status === "graded" ? <CheckCircle2 size={9} /> : <Lock size={9} />}
      {s.label}
    </span>
  );
}

function GradedSummary({
  doc,
  onSelectEntry,
}: {
  doc: DiagnosticDoc;
  onSelectEntry?: (relPath: string) => void;
}) {
  const r = doc.report!;
  return (
    <div className="mb-6 border border-success/30 bg-success/5 rounded p-4">
      <div className="flex items-center justify-between gap-3 mb-2">
        <div className="text-[13px] font-semibold text-text-primary">
          Calibrated result
          {r.levelEstimate && (
            <span className="ml-2 text-success">{r.levelEstimate}</span>
          )}
        </div>
        {r.reportPath && onSelectEntry && (
          <Button variant="secondary" size="sm" onClick={() => onSelectEntry(r.reportPath)}>
            <FileText size={12} /> Full report
          </Button>
        )}
      </div>
      {r.summary && (
        <p className="text-[13px] text-text-secondary leading-relaxed mb-2">{r.summary}</p>
      )}
      {r.teachingEntryPoint && (
        <div className="text-[12px] text-text-secondary mb-2">
          <span className="text-text-muted">Next: </span>
          {r.teachingEntryPoint}
        </div>
      )}
      {r.pillarRollup.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-2">
          {r.pillarRollup.map((pr) => {
            const tone = SCORE_LABEL_TONE[pr.label] ?? SCORE_LABEL_TONE.partial;
            return (
              <span
                key={pr.pillar}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] border ${tone.bg} ${tone.text} ${tone.border}`}
                title={pr.verdict}
              >
                {pr.pillar}: {pr.label}
              </span>
            );
          })}
        </div>
      )}
      {r.blockers.length > 0 && (
        <div className="text-[12px] text-rose-300">
          <span className="font-medium">Blocks advancing:</span> {r.blockers.join("; ")}
        </div>
      )}
    </div>
  );
}

function ProbeCard({
  probe,
  index,
  readOnly,
  onChange,
  onBlur,
}: {
  probe: DiagnosticProbe;
  index?: number;
  readOnly: boolean;
  onChange: (patch: Partial<DiagnosticResponse>) => void;
  onBlur: () => void;
}) {
  const answered = isProbeAnswered(probe);
  const typeLabel = PROBE_TYPE_LABEL[probe.type] ?? probe.type;
  const grade = probe.grade;
  const tone = grade ? SCORE_LABEL_TONE[grade.label] ?? SCORE_LABEL_TONE.partial : null;

  return (
    <div
      className={`border rounded-lg p-4 ${
        grade && tone ? tone.border : answered ? "border-border" : "border-border-subtle"
      } bg-bg-surface`}
    >
      <div className="flex items-center gap-2 mb-2 flex-wrap">
        <span className="text-[12px] font-semibold text-text-primary">
          {typeof index === "number" ? `Probe ${index + 1}` : "Probe"}
        </span>
        <span className="px-1.5 py-0.5 rounded text-[10px] bg-bg-subtle text-text-secondary">
          {typeLabel}
        </span>
        {probe.pillar && (
          <span className="px-1.5 py-0.5 rounded text-[10px] bg-bg-subtle text-text-muted">
            Pillar {probe.pillar}
          </span>
        )}
        {probe.exitCriterion && (
          <span className="text-[10px] font-mono text-text-muted">{probe.exitCriterion}</span>
        )}
        <span className="flex-1" />
        {grade && tone ? (
          <span className={`px-2 py-0.5 rounded text-[10px] ${tone.bg} ${tone.text}`}>
            {grade.label}
          </span>
        ) : answered ? (
          <CheckCircle2 size={13} className="text-success" />
        ) : null}
      </div>

      <div className="text-[13.5px] text-text-primary mb-3">
        <Md variant="compact">{probe.prompt}</Md>
      </div>

      {!grade && (
        <div className="space-y-2.5">
          <Field label="Answer">
            <textarea
              value={probe.response.answer}
              onChange={(e) => onChange({ answer: e.target.value })}
              onBlur={onBlur}
              disabled={readOnly}
              rows={2}
              placeholder="Your prediction, rewrite, or design…"
              className="w-full bg-bg-subtle border border-border rounded p-2 text-[13px] outline-none focus:border-accent resize-y disabled:opacity-60"
            />
          </Field>
          <Field label="Mechanism (why — the causal chain)">
            <textarea
              value={probe.response.mechanism}
              onChange={(e) => onChange({ mechanism: e.target.value })}
              onBlur={onBlur}
              disabled={readOnly}
              rows={2}
              placeholder="What actually happens, step by step — not 'because it's better'."
              className="w-full bg-bg-subtle border border-border rounded p-2 text-[13px] outline-none focus:border-accent resize-y disabled:opacity-60"
            />
          </Field>
          <div className="flex items-center gap-4 flex-wrap">
            <Field label="Confidence" inline>
              <ConfidencePicker
                value={probe.response.confidence}
                disabled={readOnly}
                onChange={(v) => onChange({ confidence: v })}
              />
            </Field>
            <div className="flex-1 min-w-[180px]">
              <Field label="Why that confidence">
                <input
                  value={probe.response.why}
                  onChange={(e) => onChange({ why: e.target.value })}
                  onBlur={onBlur}
                  disabled={readOnly}
                  placeholder="What makes you sure or unsure."
                  className="w-full bg-bg-subtle border border-border rounded px-2 h-8 text-[13px] outline-none focus:border-accent disabled:opacity-60"
                />
              </Field>
            </div>
          </div>
        </div>
      )}

      {grade && (
        <div className="space-y-2 text-[12.5px]">
          <ReadBack label="Your answer" text={probe.response.answer} />
          <ReadBack label="Your mechanism" text={probe.response.mechanism} />
          <div className="text-text-muted">
            Confidence {probe.response.confidence}/5
            {probe.response.why ? ` — ${probe.response.why}` : ""}
          </div>
          {grade.note && (
            <div className="text-text-secondary">
              <span className="text-text-muted">Examiner: </span>
              {grade.note}
            </div>
          )}
          {grade.idealAnswer && (
            <details className="mt-1">
              <summary className="text-[11px] text-accent cursor-pointer">
                Show the north-star answer
              </summary>
              <div className="mt-1 text-text-secondary">
                <Md variant="compact">{grade.idealAnswer}</Md>
              </div>
            </details>
          )}
        </div>
      )}
    </div>
  );
}

function ReadBack({ label, text }: { label: string; text: string }) {
  if (!text.trim()) return null;
  return (
    <div className="text-text-secondary">
      <span className="text-text-muted">{label}: </span>
      {text}
    </div>
  );
}

function Field({
  label,
  children,
  inline,
}: {
  label: string;
  children: React.ReactNode;
  inline?: boolean;
}) {
  return (
    <div className={inline ? "" : "block"}>
      <div className="text-[10px] uppercase tracking-wider text-text-muted mb-1">{label}</div>
      {children}
    </div>
  );
}

function ConfidencePicker({
  value,
  onChange,
  disabled,
}: {
  value: number;
  onChange: (v: number) => void;
  disabled?: boolean;
}) {
  return (
    <div className="inline-flex border border-border rounded overflow-hidden">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          disabled={disabled}
          onClick={() => onChange(n)}
          className={`w-8 h-8 text-[12px] border-l first:border-l-0 border-border transition-colors disabled:cursor-not-allowed ${
            value === n
              ? "bg-accent text-bg-canvas font-medium"
              : "bg-bg-subtle text-text-secondary hover:text-text-primary"
          }`}
          title={
            n === 1 ? "Pure guess" : n === 5 ? "I'd stake money on it" : `Confidence ${n}`
          }
        >
          {n}
        </button>
      ))}
    </div>
  );
}
