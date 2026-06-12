# Prompt Types

Choose the prompt type from the shape of the content. Keep every prompt atomic.

**Schema `type` mapping** (what to write in `schedule.json`): Cloze → `"cloze"`,
Free-recall → `"free-recall"`, Predict-the-output → `"predict"`, Explanation → `"explain"`.
Those four strings are the only legal values of a card's `type` field.

## Cloze prompts

Use for exact names, equations, constraints, thresholds, definitions, or missing links.

Good:
- Prompt: `In contrastive learning, InfoNCE increases similarity for the ___ pair and decreases it for negatives.`
- Expected: `positive`

Avoid cloze prompts when the learner needs to explain a mechanism, not recall a term.

## Free-recall prompts

Use for concepts, distinctions, lists with a single organizing idea, or named models.

Good:
- Prompt: `State the core difference between retrieval practice and recognition practice.`
- Expected: `Retrieval practice requires generating the answer from memory; recognition practice only asks the learner to identify a presented answer.`

Keep the expected answer to one idea. Split lists if each item matters independently.

## Predict-the-output prompts

Use for algorithms, procedures, code, math transformations, systems behavior, or causal chains.

Good:
- Prompt: `A prompt failed at the 7-day stage. What happens to it during the same review session?`
- Expected: `It returns immediately in a varied form before being rescheduled from a lower interval.`

The learner should compute or infer the result, not recite a sentence.

## Explanation prompts

Use for mechanisms, causal models, tradeoffs, misconceptions, or "why" knowledge.

Good:
- Prompt: `Explain why multi-part prompts are weak for spaced repetition.`
- Expected: `They hide which sub-idea failed, make grading noisy, and let one remembered part mask another missing part.`

The expected answer should name the causal steps, not just the conclusion.

## Atomicity test

Before saving a prompt, ask:
- Does this test exactly one fact, mechanism step, distinction, or model?
- Could the learner get half of it right? If yes, split it.
- Can it be graded as success, partial, or fail in under 30 seconds?
- Is the answer generated from memory rather than selected from visible options?
