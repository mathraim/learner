# The Five Gap Types — worked interruptions

For each gap: the tell (what you hear), the interruption (quote + name + precision
question), and a worked example. Always quote the learner's exact sentence before naming the
gap, so the interruption is about their words, not a generic lecture.

## 1. Undefined term

**Tell.** A word doing load-bearing work that the audience can't unpack, and often the
learner can't either: "it normalizes the activations", "we regularize it", "the market is
efficient".

**Interruption.** "You said: '<quote>'. That's an undefined term for a 12-year-old (and
maybe for us). Define <term> without using another jargon word."

**Worked.**
- Learner: "Batch norm normalizes the activations so training is stable."
- Coach: "You said 'normalizes the activations.' Define 'normalize' here in plain words —
  what number is computed from what, and what is subtracted or divided?"
- Pass when: "For each feature it subtracts the batch's mean and divides by the batch's
  standard deviation, so that feature now has mean 0 and spread 1 across the batch."

## 2. Glossed mechanism

**Tell.** A verb that hides the work: "then it learns", "the model figures out", "it
optimizes", "and they align".

**Interruption.** "You said: '<quote>'. That's the step that matters and you skipped how it
happens. Walk it: what computes what, from which inputs, producing what output?"

**Worked.**
- Learner: "Gradient descent then learns the best weights."
- Coach: "'Learns' is the whole mechanism. Trace one step: what's computed from the loss,
  and exactly how does each weight change?"
- Pass when: "It computes the gradient of the loss w.r.t. each weight, then subtracts
  learning-rate times that gradient from the weight: $w \leftarrow w - \eta \,\partial L/\partial w$."

## 3. Reverse causation

**Tell.** Effect stated as cause, or a correlation narrated as a mechanism: "the loss drops
because the model is accurate", "prices are right because the market is efficient".

**Interruption.** "You said: '<quote>'. Which causes which? Trace the arrow forward, one
link at a time."

**Worked.**
- Learner: "The loss goes down because the predictions get accurate."
- Coach: "Which direction is the cause? What does the optimizer act on directly, and what
  follows from that?"
- Pass when: "The optimizer lowers the loss by changing weights; lower loss *is* more
  accurate predictions on the train set — accuracy is the effect of the loss dropping, not
  its cause."

## 4. Missing edge case

**Tell.** A clean universal rule with no stated limits: "you just take the average", "you
divide by n", "it always converges".

**Interruption.** "You said: '<quote>'. When does that break? Give me the concrete case
where your rule produces the wrong answer."

**Worked.**
- Learner: "To combine the embeddings you just average them."
- Coach: "When does averaging mislead? Give a case where the average is a bad summary."
- Pass when: "When vectors point opposite ways the average is near zero — e.g. $[1,0]$ and
  $[-1,0]$ average to $[0,0]$, which looks like 'no signal' even though both were strong."

## 5. Circular definition

**Tell.** The thing defined in terms of itself: "attention attends to the important tokens",
"the loss measures how wrong it is", "entropy is the disorder".

**Interruption.** "You said: '<quote>'. That defines the idea with itself. What makes
<X> happen mechanically, *before* you're allowed to use the word you're defining?"

**Worked.**
- Learner: "Attention works by attending more to the important tokens."
- Coach: "You used 'attend' to define attention. Before the word 'important', what number
  decides how much one token reads another?"
- Pass when: "Each query-key dot product, scaled and softmaxed into weights; a token gets a
  high weight when its key points along the query — 'important' is the *name* for a large
  softmaxed dot product, not the cause."

## Precision-question bank (reusable)

- "Define that without using another jargon word."
- "What computes what, from what, producing what?"
- "Trace the causal arrow forward, one link at a time."
- "Give me the case where your rule is wrong."
- "What makes that happen mechanically, before you use the word you're defining?"
- "Why that number / that direction / that threshold and not another?"
- "Could a 12-year-old re-derive your last sentence from the one before it?"
