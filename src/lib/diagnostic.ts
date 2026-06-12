import {
  DiagnosticDocSchema,
  type DiagnosticDoc,
  type DiagnosticProbe,
} from "../../electron/fs/schemas";

/**
 * A reviews/ entry is an interactive diagnostic when it is the JSON artifact
 * the `knowledge-diagnostician` writes: `<date>-diagnostic-<rung>.json`.
 */
export const DIAGNOSTIC_FILE_RE = /diagnostic-[^/\\]*\.json$/i;

export function isDiagnosticFile(name: string): boolean {
  return DIAGNOSTIC_FILE_RE.test(name);
}

/** The graded diagnostic report the diagnostician writes: `<date>-diagnostic-<rung>.md`. */
export const DIAGNOSTIC_REPORT_RE = /-diagnostic-[^/\\]*\.md$/i;
export function isDiagnosticReportFile(name: string): boolean {
  return DIAGNOSTIC_REPORT_RE.test(name);
}

/** Either the interactive diagnostic JSON or its graded markdown report. */
export function isDiagnosticRelatedFile(name: string): boolean {
  return isDiagnosticFile(name) || isDiagnosticReportFile(name);
}

/** A mentor channeling artifact: `<date>-mentor-<slug>.md`. */
export const MENTOR_FILE_RE = /-mentor-[^/\\]*\.md$/i;
export function isMentorFile(name: string): boolean {
  return MENTOR_FILE_RE.test(name);
}

/**
 * A verification outcome — the verdict an oral exam (Socratic) or teach-back
 * (Feynman) session writes: `<date>-socratic-<lesson>.md` / `-feynman-`.
 */
export const VERIFY_FILE_RE = /-(socratic|feynman)-[^/\\]*\.md$/i;
export function isVerifyFile(name: string): boolean {
  return VERIFY_FILE_RE.test(name);
}

/**
 * Parse the on-disk diagnostic JSON into a validated doc. Tolerant by design
 * — the file is authored by an LLM agent, so we coerce/repair rather than
 * reject (see the `.catch`/`.default` chains in `DiagnosticDocSchema`).
 * Returns `null` only when the input is not JSON or not a diagnostic at all.
 */
export function parseDiagnosticDoc(raw: string | null | undefined): DiagnosticDoc | null {
  if (!raw || !raw.trim()) return null;
  let obj: unknown;
  try {
    obj = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!obj || typeof obj !== "object") return null;
  // Reject objects that are clearly not diagnostics (e.g. a schedule.json
  // that happened to share a path) — require either the kind tag or probes.
  const rec = obj as Record<string, unknown>;
  if (rec.kind !== "diagnostic" && !Array.isArray(rec.probes)) return null;
  const parsed = DiagnosticDocSchema.safeParse(obj);
  return parsed.success ? parsed.data : null;
}

export function serializeDiagnosticDoc(doc: DiagnosticDoc): string {
  return JSON.stringify(doc, null, 2);
}

/** A probe counts as answered once it has an answer and a staked confidence. */
export function isProbeAnswered(p: DiagnosticProbe): boolean {
  return p.response.answer.trim().length > 0 && p.response.confidence >= 1;
}

export function answeredCount(doc: DiagnosticDoc): number {
  return doc.probes.filter(isProbeAnswered).length;
}

export function allAnswered(doc: DiagnosticDoc): boolean {
  return doc.probes.length > 0 && doc.probes.every(isProbeAnswered);
}

/** Short human label for a probe type (chip text). */
export const PROBE_TYPE_LABEL: Record<string, string> = {
  "predict-the-output": "Predict",
  "failure-mode": "Failure mode",
  inversion: "Inversion",
  transfer: "Transfer",
  "teach-back": "Teach-back",
  "adversarial-trick": "Adversarial",
  capstone: "Capstone",
};

/** Tone classes for each score label, used by the graded view. */
export const SCORE_LABEL_TONE: Record<
  string,
  { text: string; bg: string; border: string }
> = {
  "correct-with-mechanism": {
    text: "text-emerald-300",
    bg: "bg-emerald-500/12",
    border: "border-emerald-500/30",
  },
  "correct-but-shallow": {
    text: "text-teal-300",
    bg: "bg-teal-500/12",
    border: "border-teal-500/30",
  },
  partial: {
    text: "text-amber-300",
    bg: "bg-amber-500/12",
    border: "border-amber-500/30",
  },
  "wrong-and-knows-it": {
    text: "text-orange-300",
    bg: "bg-orange-500/12",
    border: "border-orange-500/30",
  },
  "wrong-with-confidence": {
    text: "text-rose-300",
    bg: "bg-rose-500/12",
    border: "border-rose-500/30",
  },
};
