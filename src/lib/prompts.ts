import type { SkillContext } from "./skills";

type Builder = (c: SkillContext) => string;

export const PROMPT_TEMPLATES: Record<string, Builder> = {
  "curriculum-architect": (c) =>
    `Build me a curriculum for ${c.topic} from current level to world-class. Target: ${c.hoursPerWeek} hours/week, current level: ${c.level}.${extraContext(c)} Read courses/${c.courseSlug}/course.json first (topic, level, hoursPerWeek, currentRung, additionalContext — never edit it), then any existing courses/${c.courseSlug}/curriculum.md, sources.md, and frontier.md for context. Run the gem hunt: every rung must install named ≤1% gems (with ≥1 at the ≤0.1% tier per rung) — never let a rung's deepest point be floor knowledge the competent majority already holds. Write to courses/${c.courseSlug}/curriculum.md with orchestrator-parseable "## Rung N: …" headers, behavioral exit criteria, a milestone project and ≥2 named checkpoints per rung, branch points where the topic forks, and an honest hours/week sensitivity table. For the current rung, write a FULL teaching brief per lesson (load-bearing gem-primitive, the floor + a rarity map, running example, three regimes, black boxes to open, misconceptions, precision targets, citations, curriculum cut, exit check) into the rung's Lesson Map. Then stage the first three lessons of the current rung: create courses/${c.courseSlug}/lessons/<id>/ with meta.json and brief.md (the explainer prompt) — but do NOT create lesson.md (an empty lesson.md makes the app treat the lesson as already taught). Use $...$ / $$...$$ math only.`,
  "source-curator": (c) =>
    `Curate the learning library for ${c.topic}, aligned to courses/${c.courseSlug}/curriculum.md. Read courses/${c.courseSlug}/course.json (level, hoursPerWeek, goal) and curriculum.md (rung names + per-rung goals) first, and read courses/${c.courseSlug}/frontier.md if present so the active-research-surface tier reflects the live frontier scan (labs/venues/datasets named there), then expand the 2–4 anchor sources each rung named into full ranked reading paths (orientation → foundations → mechanism → frontier). Provide at least 30 numbered, ranked entries; tier each one (primary/secondary/tertiary) with a mandatory one-line "what it earns you", plus prerequisites, honest time cost, difficulty, status, and confidence. Include the canon, the active research surface (labs/venues/datasets/repos), communities to join, and an anti-canon with the specific failure mode. Never fabricate titles, authors, years, venues, or links — mark anything unverified as speculative with a verification path. Write to courses/${c.courseSlug}/sources.md. Use $...$ / $$...$$ math only.`,
  "knowledge-diagnostician": (c) => diagnosticGenerateBody(c),
  "ultimate-teacher": (c) =>
    `Teach the next concept of ${c.currentRung} in ${c.topic}. First read the teaching brief courses/${c.courseSlug}/lessons/${c.lessonId ?? "<lesson>"}/brief.md if it exists, otherwise the Lesson Map for ${c.currentRung} in courses/${c.courseSlug}/curriculum.md (teach the first concept not yet covered by an existing lesson.md), and read course.json for calibration. FEED-FORWARD (calibrate this lesson to what I already showed and have at hand): (1) read the most recent courses/${c.courseSlug}/reviews/*-diagnostic-*.md (or its .json "report") for ${c.currentRung} — start at its "teachingEntryPoint", and over-explain any pillar I got wrong-with-confidence (a confident-wrong blocker), spending the most ink exactly there; (2) read courses/${c.courseSlug}/weak-spots.md and pre-empt any open gap that touches this concept; (3) read courses/${c.courseSlug}/sources.md and ground the lesson in this rung's curated reading — cite the specific primary source(s) for this concept and point me to the exact section to read next (never invent sources; use only what's in sources.md). Follow the brief's load-bearing primitive, running example, three regimes, black boxes, misconceptions, precision targets, citations, and curriculum cut exactly. Calibration: level+1 (learner at ${c.level}) — expand intermediate steps for the learner, never lower the depth. Honor the gem mandate: build the narrative spine on ≥2 derived gems (≥1 at the ≤0.1% tier), keep floor ≤~15% and only as a springboard, leave no black boxes, pin ≥2 precisions to their source, and close with an operational transfer challenge and a falsifiability hook. Write the lesson to courses/${c.courseSlug}/lessons/${c.lessonId ?? "<lesson>"}/lesson.md and update meta.json. Use $...$ / $$...$$ math only.`,
  "socratic-examiner": (c) =>
    `Examine me on lesson ${c.lessonId ?? "<lesson>"} (${c.lessonTitle ?? "<title>"}) — a rigorous oral exam, one chained probe at a time, almost never lecturing. Read the actual lesson at courses/${c.courseSlug}/lessons/${c.lessonId ?? "<lesson>"}/lesson.md and curriculum.md for the rung's exit criteria; examine that content, not a generic version of the topic. 30–45 minute session: chain deeper on mastery, simpler on a gap, adversarial on fragile-correct answers; accept no hand-waves. Close with a structured verdict (mastered / fragile / gaps / confusions / next moves). THE VERIFY SEAM: only on an advance verdict — mechanism, transfer, and ≥1 adversarial case handled — set "verifiedAt" (ISO) + "verifier": "socratic-examiner" in courses/${c.courseSlug}/lessons/${c.lessonId ?? "<lesson>"}/meta.json, preserving all other fields (the orchestrator advances rungs on this); do NOT set it on a drill/re-teach result. Add fragile points to weak-spots.md. Write the verdict to courses/${c.courseSlug}/reviews/${c.date}-socratic-${c.lessonSlug ?? slug(c.lessonTitle ?? "lesson")}.md. Use $...$ / $$...$$ math only.`,
  "feynman-coach": (c) =>
    `I'll explain ${c.lessonTitle ?? "this lesson"} to you — make me do the talking; do not explain it yourself. Audience: a smart 12-year-old. Read the lesson at courses/${c.courseSlug}/lessons/${c.lessonId ?? "<lesson>"}/lesson.md and the rung's exit criteria in curriculum.md, then hold me to that lesson's actual mechanism. Interrupt at the FIRST gap (undefined term, glossed mechanism, reverse causation, missing edge case, or circular definition): quote my failing sentence, name the gap type, ask one precision question, then return control — hint at where to look but never supply the mechanism. THE VERIFY SEAM: only if my teach-back becomes mechanism-complete with no critical gap remaining, set "verifiedAt" (ISO) + "verifier": "feynman-coach" in courses/${c.courseSlug}/lessons/${c.lessonId ?? "<lesson>"}/meta.json (preserve other fields); otherwise route back to ultimate-teacher and do NOT set it. Record recurring/unrepaired gaps in weak-spots.md. Write the tightened explanation + gap log + verdict to courses/${c.courseSlug}/reviews/${c.date}-feynman-${c.lessonSlug ?? slug(c.lessonTitle ?? "lesson")}.md. Use $...$ / $$...$$ math only.`,
  "drill-master": (c) =>
    `Build a deliberate-practice session for ${c.currentRung}. Read courses/${c.courseSlug}/course.json, curriculum.md (rung goals + exit criteria), the rung's recent lessons/*/lesson.md, and weak-spots.md to bias the set. 45-minute interleaved session calibrated to a 30–40% miss rate (the edge of my ability), with explicit difficulty labels (foundational/applied/edge-case/adversarial), prompts that require generation/derivation/debugging/prediction (not multiple choice), and a hidden answer key whose commentary names the generative move — revealed only after I attempt. Failed items return near-term in varied form; mastered items move to spaced review. Append any item I miss twice (a persistent gap, not a one-off slip) to courses/${c.courseSlug}/weak-spots.md so the next diagnostic and lessons target it. Write the session to courses/${c.courseSlug}/exercises/${c.date}-${c.rungSlug ?? slug(c.currentRung)}.md, and append retainable items to courses/${c.courseSlug}/schedule.json as valid cards (type ∈ cloze|free-recall|predict|explain, interval in days, full ISO due, lapses 0, and a "source" object {kind, lessonId, skillId: "drill-master", createdAt}). Use $...$ / $$...$$ math only (in cards too).`,
  "project-architect": (c) =>
    `Design a multi-day project that forces the concepts of ${c.currentRung}, time budget ${c.hours ?? 8} hours. Read courses/${c.courseSlug}/course.json and curriculum.md so the project satisfies the current rung's milestone-project and exit criteria. Propose 3–5 candidates ranked by what they force me to use, pick the best (say why), then detail goal, in-scope vs out-of-scope, constraints, milestones with checkable intermediate artifacts, observable success criteria, optional stretch variations, and common failure modes self-learners hit. Time-box honestly (learners underestimate by 2–4×; cut scope before extending the calendar). State that I build in courses/${c.courseSlug}/projects/${c.nextNN ?? "01"}-${c.name ?? "project"}/artifact/, and include a concrete Critique Handoff (claims made, evidence to inspect, tradeoffs to challenge, failure cases to test) so critique-and-review has targets. Write the brief to courses/${c.courseSlug}/projects/${c.nextNN ?? "01"}-${c.name ?? "project"}/brief.md. Use $...$ / $$...$$ math only.`,
  "critique-and-review": (c) =>
    `Review the artifact at courses/${c.courseSlug}/projects/${c.projectId ?? "<project>"}/artifact/. Read the project brief at courses/${c.courseSlug}/projects/${c.projectId ?? "<project>"}/brief.md for intended claims and scope, then read the FULL artifact before critiquing — no strawman. Steelman my intent first, then review in four ordered layers (correctness → robustness → design tradeoffs → taste/elegance); never jump to taste before verifying correctness. Every finding: quote the exact location, name the consequence (what breaks, who notices, under what condition), propose the smallest fix, and rate severity (critical/important/nit). Separate defects from stylistic choices, surface the hidden tradeoffs I may not have known I made, add the world-class layer, and close with the single highest-leverage change plus the next practice target. Write the review to courses/${c.courseSlug}/projects/${c.projectId ?? "<project>"}/review.md. THE FEED-FORWARD SEAM: append every critical/important finding and the next practice target to courses/${c.courseSlug}/weak-spots.md (one line each, tagged with the project id) so drill-master and the next diagnostic target exactly what the project exposed — this is how building feeds back into practice. Use $...$ / $$...$$ math only.`,
  "frontier-scout": (c) =>
    `Map the live research frontier of ${c.topic}. Read courses/${c.courseSlug}/course.json (goal) and curriculum.md (the upper rungs I'm heading toward) so the scan serves them, and read courses/${c.courseSlug}/sources.md (the curated canon) so you map the live edge BEYOND what's already curated rather than repeating it. Do live web research when the field is fast-moving or you cannot name ≥3 recent papers and ≥3 active labs/people from memory; never fabricate papers, labs, venues, or links (mark unverified items speculative with a verification path). Tag every claim with status (settled/converging/contested/speculative), confidence (high/medium/low), and a named source. Cover field orientation, settled foundation, live-converging directions, contested questions (steelman each side), open problems grouped by hardness class, people/venues to follow, and a 1/3/5-year forward bet with disconfirming signals; separate substance from hype. Write a dated snapshot — leading with today's date and your knowledge cutoff + refresh protocol — to courses/${c.courseSlug}/frontier.md. Use $...$ / $$...$$ math only.`,
  "mentor-channeler": (c) =>
    `Channel ${c.figures ?? "the best-known competing schools for this field"} on ${c.currentRung}. Read courses/${c.courseSlug}/course.json (topic, currentRung), curriculum.md (this rung's concepts — channel the masters on those), and frontier.md if present. Surface the world-class layer, not textbook facts: what they notice first, the micro-precision they refuse to lose (units, boundary conditions, invariants, hidden assumptions), the taste that smells wrong before proof, and the underestimated habit outsiders miss because it's automatic to insiders. Label every claim documented / inferred / speculative; never fabricate quotes or speak in first person as the figure; in contested fields steelman each school before synthesizing. End with the single habit most worth adopting now. Write to courses/${c.courseSlug}/reviews/${c.date}-mentor-${c.courseSlug}.md. Use $...$ / $$...$$ math only.`,
  "mental-model-curator": (c) =>
    `This concept from ${c.lessonTitle ?? "the current lesson"}: "${c.selection ?? "<selection>"}". Is it a new generative model or an instance of one I already hold? Read BOTH store files — courses/${c.courseSlug}/models.md (prose pages) and courses/${c.courseSlug}/models-graph.json (nodes/edges) — plus course.json/curriculum.md/recent lessons for context. First classify model vs fact (facts do not belong here; only reusable generative moves). If it's a new model, append an atomic page (trigger, move, example, boundary, quality label tested/candidate/speculative, connections) to models.md AND add a matching node plus edge(s) to models-graph.json linking it to existing model slugs by shared generative structure (not shared keywords); if nothing genuinely links, add the node with no edge and an explicit isolation warning. Keep the two files in sync — a page without a node (or an edge to a page-less node) is a synchronization bug. Use $...$ / $$...$$ math only.`,
  "spaced-repetition-scheduler": (c) =>
    `Run today's recall session for ${c.topic}. Read courses/${c.courseSlug}/schedule.json (if absent, start from {"cards":[]}) and course.json/curriculum.md for context. Surface what's due today ranked by overdueness, then run recall one prompt at a time — retrieval, never recognition; grade success/partial/fail, explain only after I answer, and return failed prompts immediately in a varied form. Persist every interval change, due date, and lapse back to schedule.json as valid JSON (the interval ladder is 1→3→7→16→35→90 days). Any new card MUST be atomic, use type ∈ cloze|free-recall|predict|explain, carry a numeric interval (days), a full ISO due timestamp, lapses 0, and a "source" object so I can navigate back to where it came from:
{
  "source": {
    "kind": "session" | "lesson" | "manual",
    "sessionId": "<id of the live agent session if applicable>",
    "lessonId": "${c.lessonId ?? "<lessonId if applicable>"}",
    "skillId": "spaced-repetition-scheduler",
    "createdAt": "${c.date}T00:00:00Z"
  }
}
Front/back text MUST use $ ... $ for inline math and $$ ... $$ for display math (never \\\\( ... \\\\) or \\\\[ ... \\\\] — markdown previewers render those literally). Close by reporting due today, due this week, mastered, and leaking.`,
  "progress-tracker": (c) =>
    `Where am I in ${c.topic}? Read courses/${c.courseSlug}/journal.md and weak-spots.md, course.json (level, hoursPerWeek, currentRung), curriculum.md (rung names + exit criteria), every lessons/*/meta.json (taught = lesson.md exists; verified = verifiedAt set), reviews/*.md verdicts, exercises/*.md, and schedule.json (due cards). Count a concept as known only when verified (verifiedAt, or a reviews/* verdict that says "advance") — taught ≠ verified. Output a one-screen status card: current rung, known-because-verified, weak spots, the next recommended move (derived from rung sequence + exit criteria, unresolved weak spots, and review timing), and review due. Then append a dated entry to courses/${c.courseSlug}/journal.md (never overwrite) and update weak-spots.md in place. Do not edit course.json or meta.json. Use $...$ / $$...$$ math only.`,
};

function extraContext(c: SkillContext): string {
  const ctx = c.additionalContext?.trim();
  return ctx ? ` Additional context from learner: ${ctx}.` : "";
}

/* ─────────────────────────────────────────────────────────────────────────────
 * Knowledge diagnostician — two-phase, JSON-artifact protocol
 *
 * Phase 1 (generate): the diagnostician writes a STRUCTURED diagnostic JSON.
 *   The app renders it as an interactive page (one input group per probe) and
 *   collects the learner's answers into `probe.response`.
 * Phase 2 (grade): the app forms the grading prompt (`buildDiagnosticGradePrompt`)
 *   pointing at that same JSON — now carrying the learner's answers — and the
 *   diagnostician fills `probe.grade` + `report`, flips `status` to "graded",
 *   updates weak-spots.md, and writes the human-readable .md report.
 * ─────────────────────────────────────────────────────────────────────────── */

/** Relative path (within the course) of the structured diagnostic JSON. */
export function diagnosticJsonRel(c: SkillContext): string {
  return `reviews/${c.date}-diagnostic-${c.rungSlug ?? slug(c.currentRung)}.json`;
}

/** Relative path of the human-readable diagnostic report written at grading. */
export function diagnosticReportRel(c: SkillContext): string {
  return `reviews/${c.date}-diagnostic-${c.rungSlug ?? slug(c.currentRung)}.md`;
}

function diagnosticGenerateBody(c: SkillContext): string {
  const jsonRel = diagnosticJsonRel(c);
  return [
    `Build a PRE-TEACHING diagnostic for ${c.currentRung} in ${c.topic}. Do NOT teach and do NOT grade in this run — you are only generating the probe set. The learner will answer inside the app's interactive diagnostic page; a later grading run will score them.`,
    `Read courses/${c.courseSlug}/course.json (topic, L1–L6 level, currentRung) and courses/${c.courseSlug}/curriculum.md (this rung's goal, prerequisites, and exit criteria), plus prior reviews/*-diagnostic-*, weak-spots.md, journal.md, and exercises/ as evidence of what I've already shown.`,
    `Derive 2–4 pillars from the rung's exit criteria. Build a thorough batch (~24 probes) spanning all six probe types (predict-the-output, failure-mode, inversion, transfer, teach-back, adversarial-trick), each mapped to a pillar and an exit criterion, including at least one "capstone" probe that forces two pillars together. Test mechanism, not recognition — use fresh examples, never lesson recall.`,
    `Write the diagnostic to courses/${c.courseSlug}/${jsonRel} as a SINGLE JSON object matching EXACTLY this schema (valid JSON, no trailing commas, no comments):`,
    "```json",
    diagnosticSchemaSpec(c),
    "```",
    `CRITICAL: leave every probe.response blank ({"answer":"","mechanism":"","confidence":0,"why":""}), omit every probe.grade, omit "report", and set "status":"awaiting-answers". Do NOT include answer keys, ideal answers, or hints anywhere in this file — the learner must answer without spoilers, and you will derive the ideal answers only when grading. Do NOT write a .md report in this run.`,
    `Put each probe's full question in "prompt" as markdown; treat wrong-with-confidence (revealed at grading) as the highest-priority remediation. Use $...$ / $$...$$ for any math (never \\( \\) or \\[ \\]), including inside JSON strings.`,
  ].join("\n\n");
}

function diagnosticSchemaSpec(c: SkillContext): string {
  return `{
  "schemaVersion": 1,
  "kind": "diagnostic",
  "course": "${c.courseSlug}",
  "rung": "${c.currentRung}",
  "rungSlug": "${c.rungSlug ?? slug(c.currentRung)}",
  "mode": "thorough",
  "createdAt": "${c.date}T00:00:00Z",
  "status": "awaiting-answers",
  "priorLevel": "${c.level}",
  "pillars": [
    { "id": "A", "name": "<pillar name>", "capability": "<what it tests>", "exitCriterion": "EC1" }
  ],
  "exitBar": [
    { "id": "EC1", "text": "<exit criterion text>", "pillar": "A" }
  ],
  "probes": [
    {
      "id": "P1",
      "type": "predict-the-output",
      "pillar": "A",
      "exitCriterion": "EC1",
      "prompt": "<the full probe question as markdown>",
      "response": { "answer": "", "mechanism": "", "confidence": 0, "why": "" }
    }
  ]
}`;
}

/**
 * Phase 2 — grading. The learner's answers are already saved into the JSON's
 * `probe.response` fields by the app, so the grader just reads that file.
 */
export function buildDiagnosticGradePrompt(
  c: SkillContext
): { skillId: string; prompt: string } {
  const skillId = "knowledge-diagnostician";
  const jsonRel = diagnosticJsonRel(c);
  const reportRel = diagnosticReportRel(c);
  const body = [
    `Grade my diagnostic for ${c.currentRung} in ${c.topic}. The structured diagnostic is at courses/${c.courseSlug}/${jsonRel}; my answers are already filled into each probe.response ({answer, mechanism, confidence 1–5, why}). Read it, plus course.json, curriculum.md (this rung's exit criteria), weak-spots.md, and prior reviews/ for context.`,
    `Score EVERY probe against its pillar and exit criterion using the labels correct-with-mechanism · correct-but-shallow · partial · wrong-and-knows-it · wrong-with-confidence. Reward mechanism over keywords; treat a confident wrong answer (high confidence + wrong) as wrong-with-confidence and the highest-priority remediation. Update the SAME JSON file in place:`,
    `- add "grade": {"label": <one of the five>, "note": "<one-line mechanism-level note>", "idealAnswer": "<the tight north-star answer>"} to every probe (preserve all probe ids, prompts, and responses exactly),`,
    `- add a top-level "report": {"levelEstimate": "<L1–L6, may use .5>", "teachingEntryPoint": "<what ultimate-teacher should do next; it teaches at level+1>", "summary": "<2–4 sentences>", "blockers": ["<any pillar majority wrong-with-confidence>"], "pillarRollup": [{"pillar":"A","label":"<dominant label>","verdict":"<short>"}], "reportPath": "${reportRel}"},`,
    `- set "status":"graded", add "gradedAt" (ISO), and keep the file valid JSON.`,
    `Then write the human-readable calibrated report to courses/${c.courseSlug}/${reportRel} (score sheet, pillar rollup, level mapping, teaching entry point, confident-wrong blockers, evidence reviewed) and update courses/${c.courseSlug}/weak-spots.md with the confident-wrong and fragile items. Any pillar that comes back majority wrong-with-confidence BLOCKS advancing — say so explicitly. Use $...$ / $$...$$ math only.`,
  ].join("\n\n");
  return { skillId, prompt: `${skillPreamble(skillId)}\n\n${body}` };
}

/* ─────────────────────────────────────────────────────────────────────────────
 * Orchestrated variants of session/selection skills
 *
 * Two skills are normally driven by a live chat or a text selection, but the
 * orchestrator needs to invoke them as one-shot *background* runs against a
 * lesson/rung so the learning loop closes without the learner having to wire
 * the inputs by hand:
 *
 *   • spaced-repetition-scheduler — normally a recall *session*; here we want a
 *     non-interactive run that MINES atomic cards from a freshly-verified lesson
 *     and appends them to schedule.json. This is what makes `review-due` ever
 *     fire from normal use (the retention loop).
 *   • mental-model-curator — normally fired from a text selection; here we want
 *     a run that scans the rung's verified lessons and curates the reusable
 *     generative models out of them (the elaboration / transfer loop).
 *
 * Both keep the same SKILL.md (via the preamble) but carry a distinct intent.
 * ─────────────────────────────────────────────────────────────────────────── */

/** Mine spaced-repetition cards from a single verified lesson (background run,
 *  NOT a live recall session). */
export function buildCardExtractionPrompt(
  c: SkillContext
): { skillId: string; prompt: string } {
  const skillId = "spaced-repetition-scheduler";
  const lesson = `courses/${c.courseSlug}/lessons/${c.lessonId ?? "<lesson>"}/lesson.md`;
  const body = [
    `EXTRACTION run — do NOT start a recall session and do NOT quiz me. Mine durable spaced-repetition cards from the verified lesson "${c.lessonTitle ?? c.lessonId ?? "this lesson"}".`,
    `Read the lesson at ${lesson}, plus courses/${c.courseSlug}/curriculum.md (the rung's exit criteria) and courses/${c.courseSlug}/weak-spots.md so the cards target what I'm most likely to forget or got fragile on.`,
    `Produce 4–8 ATOMIC cards covering the lesson's load-bearing mechanism (one idea each — never a whole topic), type ∈ cloze|free-recall|predict|explain, biased toward retrieval of mechanism over recognition of vocabulary. Append them to courses/${c.courseSlug}/schedule.json (if absent, start from {"cards":[]}); preserve all existing cards. Every new card MUST carry: a numeric "interval" of 1 (day), a full ISO "due" of ${c.date}T00:00:00Z (due today so the first review lands soon), "lapses": 0, "lessonId": "${c.lessonId ?? "<lessonId>"}", and a "source": {"kind":"lesson","lessonId":"${c.lessonId ?? "<lessonId>"}","skillId":"spaced-repetition-scheduler","createdAt":"${c.date}T00:00:00Z"}.`,
    `Keep schedule.json valid JSON (no trailing commas/comments). Front/back text MUST use $ ... $ / $$ ... $$ for math (never \\( \\) or \\[ \\]). Report how many cards you added and which mechanisms they cover; do not ask me to answer them now.`,
  ].join("\n\n");
  return { skillId, prompt: `${skillPreamble(skillId)}\n\n${body}` };
}

/** Curate the rung's reusable mental models from its verified lessons
 *  (orchestrated, no text selection). */
export function buildModelCurationPrompt(
  c: SkillContext
): { skillId: string; prompt: string } {
  const skillId = "mental-model-curator";
  const body = [
    `Curate the reusable mental models from what I've just learned in ${c.currentRung} of ${c.topic} — work from the lessons, not a single selection.`,
    `Read the rung's taught lessons at courses/${c.courseSlug}/lessons/*/lesson.md (those whose meta.json has verifiedAt set), plus BOTH store files — courses/${c.courseSlug}/models.md (prose pages) and courses/${c.courseSlug}/models-graph.json (nodes/edges) — and curriculum.md for context.`,
    `Identify 1–3 genuinely GENERATIVE models (reusable reasoning moves that transfer beyond this topic) — not facts, not definitions. For each new one, append an atomic page (trigger, move, example, boundary, quality label tested/candidate/speculative, connections) to models.md AND add a matching node plus edge(s) to models-graph.json, linking it to existing model slugs by shared generative structure (not shared keywords). If a candidate is just an instance of a model I already hold, strengthen the existing page instead of duplicating. If nothing genuinely links, add the node with no edge and an explicit isolation warning.`,
    `Keep the two files in sync — a page without a node (or an edge to a page-less node) is a synchronization bug. Use $...$ / $$...$$ math only.`,
  ].join("\n\n");
  return { skillId, prompt: `${skillPreamble(skillId)}\n\n${body}` };
}

/**
 * The single source of truth for the skill-invocation preamble. Every prompt
 * that targets a skill — template-driven or ad-hoc (selection actions) — MUST
 * carry this so the corresponding SKILL.md is read and followed. Relying on
 * auto-trigger phrases is too fragile, especially after the agent is resumed
 * across runs and its "default mode" drifts.
 */
export function skillPreamble(skillId: string): string {
  return `Use the ${skillId} skill (read .cursor/skills/${skillId}/SKILL.md or the equivalent skill file and follow it exactly).`;
}

/** Build the prompt sent to the agent for a template-driven skill run. */
export function buildPrompt(skillId: string, ctx: SkillContext): string {
  const fn = PROMPT_TEMPLATES[skillId];
  const body = fn ? fn(ctx) : `Run the ${skillId} skill on ${ctx.topic}.`;
  return `${skillPreamble(skillId)}\n\n${body}`;
}

/**
 * Selection-driven reader actions ("Define", "Explain deeper") are different
 * *intents* of the `ultimate-teacher` skill rather than distinct skills, so
 * they can't be keyed into `PROMPT_TEMPLATES` by skillId. They still must go
 * through here — never hand-built at the call site — so they keep the skill
 * preamble and a consistent, testable shape.
 */
export type SelectionIntent = "define" | "deeper" | "ask" | "quiz";

export function buildSelectionPrompt(
  intent: SelectionIntent,
  ctx: SkillContext
): { skillId: string; prompt: string } {
  const skillId = "ultimate-teacher";
  const selection = ctx.selection ?? "<selection>";
  const source = `courses/${ctx.courseSlug}/lessons/${ctx.lessonId ?? "<lesson>"}/lesson.md`;
  let body: string;
  switch (intent) {
    case "define":
      body = `Define this selection in 2–3 lines as a tight inline expansion I can absorb in place: "${selection}". Source: ${source}. Stay at the lesson's level and open no new black boxes.`;
      break;
    case "deeper":
      body = `Explain this selection in more depth as a follow-up turn, forcing the mechanism rather than restating it: "${selection}". Source: ${source}. Calibrate one level past the lesson, reduce any named object to its mechanism, and end with a quick check I can run.`;
      break;
    case "quiz":
      body = `Quiz me on this selection: "${selection}". Source: ${source}. Ask 2–3 short retrieval questions one at a time (prediction / mechanism / edge case — not recognition), wait for my answer to each before the next, then grade and name the generative move I missed. Do not lecture first.`;
      break;
    case "ask":
    default:
      body = `I have a question about this selection: "${selection}". Source: ${source}. Answer precisely at the lesson's level, forcing the mechanism, and end by checking I can now use it. (Replace this with your specific question.)`;
      break;
  }
  return { skillId, prompt: `${skillPreamble(skillId)}\n\n${body}` };
}

export function slug(s: string): string {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}
