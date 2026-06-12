# Failure Modes By Project Type

Use this to warn the learner before the failure appears and to design milestones that catch it early.

## Implementation Projects

- **Library hiding the mechanism.** The learner imports away the concept they were supposed to practice. Require one from-scratch component or a trace explaining internals.
- **Green tests, weak understanding.** Tests pass but the learner cannot predict edge behavior. Add adversarial cases and a mechanism walkthrough.
- **No instrumentation.** The learner cannot see intermediate states. Require logs, traces, visualizations, or step-by-step examples.
- **Premature architecture.** Abstractions arrive before behavior works. Require a small vertical slice first.

## Research Replications

- **Paper goal too broad.** The learner tries to reproduce the whole paper. Reduce to one claim, table row, figure, ablation, or theorem.
- **Compute mismatch.** The original setup is too expensive. Define a smaller faithful proxy and name what fidelity is lost.
- **Silent divergence.** Results differ but the learner cannot isolate why. Require environment, data, hyperparameter, and metric logs.
- **No baseline.** The result has no comparison. Require at least one naive or canonical baseline.

## Data Projects

- **Question drift.** The analysis follows interesting plots instead of the stated decision or question. Freeze the primary question and put extras in stretch.
- **Cleaning consumes the project.** Data prep expands forever. Set a cleaning time-box and document residual mess.
- **Metric laundering.** A convenient metric replaces the actual question. Require a metric-to-question justification.
- **No uncertainty.** Conclusions are stated too strongly. Require sensitivity checks or confidence intervals when appropriate.

## Product And Tool Projects

- **Feature creep.** The learner adds screens or workflows instead of proving one workflow works. Force a single primary user path.
- **Demo-only artifact.** It looks good but cannot handle realistic input. Require at least three real cases and one failure case.
- **No user feedback.** The learner guesses usability. Require a lightweight critique from at least one target user or proxy.
- **Polish before learning.** Visual finish hides weak mechanics. Delay polish until the target concept is working.

## Writing And Synthesis Projects

- **Source collage.** The artifact summarizes sources without making an argument. Require a thesis, strongest objection, and evidence map.
- **No mechanism.** The writing names concepts but never walks through how they operate. Require one concrete case.
- **False confidence.** Contested claims are presented as settled. Require confidence and status labels.
- **No critic.** The learner never exposes the piece to challenge. Require a critique handoff with claims to attack.

## Math Projects

- **Symbol pushing without intuition.** The learner manipulates expressions but cannot explain the structure. Require a verbal and visual representation.
- **Examples too easy.** Only friendly cases are tested. Require counterexamples, boundary cases, or weakened assumptions.
- **Proof disconnected from use.** The theorem is proved but never applied. Require one computational or concrete instance.
- **Hidden prerequisite gap.** The project stalls on a missing lemma. Turn the missing prerequisite into a milestone.
