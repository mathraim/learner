# Verdict Template

Use this structure at the end of every exam session.

```markdown
## Verdict

**Topic:** [topic]
**Rung examined:** [rung]
**Session length:** [actual or planned length]
**Overall result:** [advance / drill / re-teach]

### Mastered
- [Mechanism or subskill]: [evidence from answers]

### Fragile
- [Correct but brittle point]: [what was missing in the reasoning]

### Gaps
- [Missing prerequisite or absent mechanism]: [question that exposed it]

### Confusions
- [Wrong model]: [why it is wrong and what must replace it]

### Running Log
| # | Probe type | Question focus | Verdict | Next action |
|---|------------|----------------|---------|-------------|
| 1 | [type] | [focus] | [mastered/fragile-correct/gap/confusion] | [deepen/simplify/adversarial/stop] |

### Next Moves
- **Re-teach via `ultimate-teacher`:** [exact concepts, if any]
- **Drill via `drill-master`:** [exact exercise type, if any]
- **Advance to next rung:** [only if mechanism-level evidence supports it]
- **Review schedule:** [when to retest]
```

## Verdict Rules

- Use **advance** only when the learner handled mechanism, transfer, and at least one adversarial or edge case.
- Use **drill** when the learner has the model but needs fluency or robustness.
- Use **re-teach** when the learner cannot produce the mechanism or holds a wrong causal model.
- Cite concrete answers or failed probes as evidence. Do not write generic praise.
- Save this verdict to `courses/<slug>/reviews/<YYYY-MM-DD>-socratic-<lesson-slug>.md`.
- On an **advance** result, set `verifiedAt` (ISO) + `verifier: "socratic-examiner"` in the
  lesson's `courses/<slug>/lessons/<lessonId>/meta.json`, preserving other fields. This is
  what advances the course; skipping it strands a passed lesson.
