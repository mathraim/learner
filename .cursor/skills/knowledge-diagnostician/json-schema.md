# Diagnostic JSON schema

The app reads and writes this file; keep it **valid JSON** at all times (no comments, no
trailing commas). Path: `courses/<slug>/reviews/<YYYY-MM-DD>-diagnostic-<rung-slug>.json`.

## Phase 1 — what you GENERATE

```json
{
  "schemaVersion": 1,
  "kind": "diagnostic",
  "course": "<course-slug>",
  "rung": "Rung N: <name>",
  "rungSlug": "<rung-slug>",
  "mode": "thorough",
  "createdAt": "<YYYY-MM-DD>T00:00:00Z",
  "status": "awaiting-answers",
  "priorLevel": "L1",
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
      "prompt": "<the full probe question as markdown — math in $...$>",
      "response": { "answer": "", "mechanism": "", "confidence": 0, "why": "" }
    }
  ]
}
```

- `type` ∈ `predict-the-output | failure-mode | inversion | transfer | teach-back | adversarial-trick | capstone`.
- `confidence` is `0` until the learner answers (then `1`–`5`). Leave it `0`.
- **No answer keys / ideal answers / hints anywhere** in Phase 1.
- Put the entire question in `prompt`; do not split it across fields.

## Phase 2 — what you ADD when grading

Preserve every existing field (ids, prompts, `response`s) and add:

- to **each probe**:

```json
"grade": {
  "label": "correct-with-mechanism | correct-but-shallow | partial | wrong-and-knows-it | wrong-with-confidence",
  "note": "<one-line mechanism-level note>",
  "idealAnswer": "<the tight north-star answer>"
}
```

- one **top-level** object:

```json
"report": {
  "levelEstimate": "L1",
  "teachingEntryPoint": "<what ultimate-teacher should do next>",
  "summary": "<2–4 sentences>",
  "blockers": ["<any pillar majority wrong-with-confidence>"],
  "pillarRollup": [{ "pillar": "A", "label": "<dominant label>", "verdict": "<short>" }],
  "reportPath": "reviews/<YYYY-MM-DD>-diagnostic-<rung-slug>.md"
}
```

- and set `"status": "graded"` plus `"gradedAt": "<ISO timestamp>"`.
