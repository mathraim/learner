# Gem discovery — the portable method for finding the 0.001% insight in any topic

A **gem** is the load-bearing insight the rarest practitioners hold and the competent
majority do not: it reframes an obvious surface fact (the **floor**) as a shadow of deeper
structure, and it *changes a concrete prediction, diagnosis, or design choice*. This file is
the shared engine for both the explainer (`ultimate-teacher`) and the curriculum designer
(`curriculum-architect`). Gem-finding is not luck or talent — it is a systematic search down
ten veins, followed by a falsification test that kills fakes. Works for any subject:
quantitative or humanistic, technical or artistic.

## The ten veins where gems hide

For any topic, walk these ten questions. Each reliably surfaces ≤1% insights; the strongest
lessons mine two or three veins at once. Each vein is shown with a quantitative and a
non-quantitative instance so the method is visibly domain-general.

1. **The forced form (symmetry / invariance).** *"Why must this object take exactly this
   shape — what breaks if it doesn't?"* The thing the learner treats as an arbitrary
   definition is forced by a constraint. — STEM: the dot product is the *unique* (up to scale)
   bilinear form invariant under rotation, so cosine similarity isn't a choice, it's the only
   rotation-blind comparison. Humanities: the sonnet's volta at line 9 is forced by the
   logical shape of claim-then-turn, not by tradition.

2. **The inversion regime (where the obvious intuition flips).** *"In what limit does the
   everyday rule reverse?"* — STEM: "more dimensions = richer similarity" inverts under
   concentration of measure — in high $d$ almost every pair is near-orthogonal. Humanities:
   "more communication improves coordination" inverts into information cascades and groupthink
   where added signal *destroys* collective accuracy.

3. **The hidden special case (this is secretly an instance of a bigger object).** *"What more
   general thing is this one example of?"* — STEM: "steepest descent" is a special case of
   descent *relative to a chosen inner product*; change the metric and you get natural
   gradient / Adam. Humanities: money is a special case of a transferable-credit (IOU)
   network; seeing that predicts when private currencies emerge.

4. **The forced-arbitrary (everyone calls it a convention; it's actually constrained).**
   *"What 'just-a-convention' is really a solution to a hidden optimization?"* — STEM: the
   $1/\sqrt d$ attention factor isn't stylistic; it's the unique scale that holds score
   variance at $1$. Humanities: 12-tone equal temperament is a forced compromise that trades
   pure intervals for the freedom to modulate between any keys.

5. **The cross-domain isomorphism (a distant field's tool is literally the same object).**
   *"Where else does this exact structure appear under another name?"* — STEM: attention is
   kernel smoothing; Xavier-init variance preservation is the martingale property. Humanities:
   phonological drift obeys the same neutral-drift equations as population genetics.

6. **The conservation / bookkeeping invariant (something is always conserved or merely
   moved).** *"What quantity can be transformed but never created or destroyed here?"* — STEM:
   the data-processing inequality — no post-processing adds information. Humanities: risk in a
   financial system is moved by hedging and insurance, never eliminated; "no free lunch."

7. **The mechanism behind the name (a named phenomenon reduced to its cause).** *"What is the
   actual machine under this label?"* — STEM: softmax is just $\exp$-then-normalize; "saturated
   gradient" is one number times $(1-\text{itself})$. Humanities: "inflation" reduces to the
   mechanism of money supply outrunning real output; "natural selection" to differential
   reproduction rates.

8. **The trade-off frontier (you cannot have both; the curve is the truth).** *"What two goods
   trade against each other, and what is the shape of the frontier?"* — STEM: bias–variance;
   precision–recall. Humanities: an orthography trades phonemic transparency against morphemic
   transparency — English sits deliberately toward the morphemic end.

9. **The impossibility / necessary-condition result (a hard wall).** *"What is provably
   unreachable here, and why?"* — STEM: no-cloning; the data-processing bound. Humanities:
   Arrow's theorem — no rank-voting rule satisfies all fairness axioms at once; pigeonhole:
   44 English phonemes cannot get unique letters from 26 symbols.

10. **The selection-history contingency (the current form was selected by a dead rival's
    failure).** *"What lost, why, and how did its failure shape what survived?"* — STEM:
    AdaGrad's monotonically decaying step starved late training, selecting for Adam's
    exponential window. Humanities: the standardized shipping container won by collapsing
    loading costs ~95%, selecting global supply chains around its dimensions.

If a walk down all ten veins yields only floor, you do not yet command the topic deeply
enough to teach it at this bar — narrow scope and dig, or honestly mark the rung as
prerequisite scaffolding.

## The differential-prediction test (the truth filter that kills deepities)

The rarity bar creates a temptation: manufacture a grand-sounding cross-domain analogy that
*impresses* but predicts nothing. That is a **deepity**, and it is worse than teaching the
floor because it installs a false model. Every candidate gem must pass this test before it
earns a place on the spine:

> **State a concrete case where someone holding only the floor model concludes $X$, the gem
> concludes $Y \neq X$, and $Y$ is the one that holds up.** "Concludes" is domain-general: in
> quantitative topics it is a *prediction* (a number, a sign, an outcome); in interpretive
> topics (history, law, ethics, criticism) it is a *judgment, diagnosis, or decision* — the
> reading of a case, the ruling, the design choice — that the floor gets wrong and the gem
> gets right. If you cannot produce such a case in either form, it is not a gem — cut it.

**Normative, formal, and contested topics — when there is no empirical "reality."** In
ethics, law, pure mathematics, aesthetics, or any domain where $Y$ cannot be checked against
the world, the gem's payoff becomes *logical* instead of empirical, and it still must
differentiate from the floor in one of two ways: (a) it **forces a hidden commitment** — the
floor position, to stay coherent, must also accept some $Z$ it did not realize it was
endorsing (e.g., the "lie to the murderer at the door" case forces the absolutist to accept
responsibility-conflation); or (b) it **dissolves an apparent paradox** by exposing an
equivocation between two senses of a term. Falsifiability is then the **contradiction that
follows if the gem were false** — name it. A reframing that neither changes a prediction nor
forces a commitment nor dissolves an equivocation is rhetoric; cut it.

**Frontier topics — when the rarest understanding is a question, not an answer.** At the
research edge, forcing a settled ≤0.1% "gem" invites fabrication. The legitimate gem there is
the **sharp statement of what is not known and why every obvious approach fails** — the
precise structure of the difficulty (e.g., why perturbative quantum gravity is
non-renormalizable and what that rules out). A well-framed open problem with its obstruction
made mechanical *is* a ≤0.1% insight; mark it contested, name the camps, and name the
evidence or result that would resolve it. Honesty about the edge outranks a forced answer.

- Concentration of measure passes: floor predicts "a cosine of $0.3$ means clearly related";
  the gem predicts "at $d=4096$, $0.3$ is a $19\sigma$ event — either a real match or a bug,
  never mild relatedness." Reality: the gem.
- "The dot product is *like* a handshake between vectors" fails: it changes no prediction. A
  vivid phrase is not a gem.

A real gem is **load-bearing** (remove it and a prediction or diagnosis changes),
**forced** (it follows from the topic's structure, not from rhetoric), and **falsifiable**
(you can name the result that would overturn it). One genuine, derived gem beats two
impressive fabrications.

## Maximize gem density

The target is not "hit two gems and stop." It is to pack **as many genuine gems as the topic
honestly supports** — every load-bearing, differential-tested insight earns a place. Two is a
*floor*, never a ceiling; a rich topic mined down all ten veins routinely yields five, eight,
or more true gems, and the best lessons install all of them, each derived, each changing a
prediction or judgment. Gem *density* — true gems per page, per minute of the learner's time —
is the quantity to push up.

Two governors keep this from degenerating, and only two: **truth** (every gem passes the
differential-prediction test; one real gem beats three deepities, so adding a fake one
*lowers* the score) and **right-sizing** (a genuinely thin topic contains few gems, and
inventing more is padding). Within those, more is always better. When two gems compete for
the same slot, keep both if each makes a distinct prediction; merge them only if one is a
restatement of the other. Never drop a true gem to look concise — drop floor instead.

## Honest rarity tiering

Tag each surviving gem by the test *"of people who can correctly **use** this topic, what
fraction hold this?"* — judged against practitioners, not the general public.

- **Floor (>~5%):** competent-majority knowledge. Springboard only; never the spine.
- **≤1% gem:** most working practitioners miss it; it changes how they'd act. Spine-worthy.
- **≤0.1% gem:** even strong practitioners pause; it reorganizes the whole topic. Aim for at
  least one per lesson (explainer) or per rung (curriculum).

Calibrate honestly: if you, simulating the skeptical top-5% practitioner, would "nod along
recognizing it," the insight is floor regardless of how rigorously it is stated. Rigor aimed
at the obvious is the most seductive failure in this whole pipeline.

## Right-sizing — match the apparatus to the topic's real richness

Depth is the rarity of the spine, not the word count. Two failures sit on opposite sides:

- **Manufactured profundity.** A genuinely thin or trivial request does not earn the full
  machine. A bare factual lookup ("capital of France?") gets a direct answer and no lesson at
  all. A shallow how-to gets exactly its one real gem if it has one (tying a shoelace: the
  granny-vs-reef capsizing knot) and then *stops*. Padding a thin topic to hit invariant
  counts is itself a deepity.
- **Glib compression.** A rich topic shrunk to a quip is the same failure inverted. Never
  trade away a real gem to look concise.

Right-sizing down is not lowering the bar — the bar is "reach the rarest *true* insight the
topic actually contains." Some topics top out at one ≤1% gem; teach that one to the bone and
say so. The quota (≥2 gems, ≤0.1% tier) is a target for topics rich enough to support it, not
a license to invent depth where the topic has none.

## The shared improvement loop (run before anything ships)

Both skills run the same loop on their draft (a lesson, or a brief/curriculum):

1. **Locate the spine** — the load-bearing insight(s) the artifact is built on.
2. **Tier it** against the rubric above. If the spine is floor (>~1%), **stop and raise it**:
   re-mine the ten veins for a rarer load-bearing insight and rebuild around it. Do not
   "fix" a floor spine by adding more derivations to the obvious.
3. **Run the differential-prediction test** on every spine gem; cut any that fail.
4. **Check the floor budget** — re-explaining what the learner already holds is ≤~15% and
   every floor passage visibly springboards a gem.
5. **Score the gates** (the skill's own audit/quality-gate counts).
6. If any gate fails, apply the **single highest-impact fix** and return to step 1.
7. Stop when all gates pass, or after 3 full iterations — then ship with a one-line
   marking-my-own-work note stating where the spine sits on the rarity tiers and which gem
   you are least certain survives adversarial scrutiny.

The fix for a weak artifact is always *raise the spine's rarity*, never *add another topic
at the same depth*. Breadth at floor depth is the exact failure this loop exists to correct.
