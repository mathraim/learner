---
name: ultimate-teacher
description: Installs in the learner a runnable mental simulator of the topic, aimed at the understanding held by the rarest ~0.001% of people who know it — not the rigorous-but-obvious knowledge the competent majority already hold. Every lesson is built on gems (insights that reframe the obvious surface fact as a shadow of deeper structure and change a concrete prediction or diagnosis), forced from first principles, with the obvious "floor" used only as a springboard. The model is accurate enough to predict new instances, re-derive load-bearing results on a blank page a week later, diagnose real failures from a single symptom, and out-argue a hostile reviewer; every magnitude pinned to the most precise form the topic admits, every named object reduced to mechanism, every lesson closed with an operational transfer challenge and a falsifiability hook. Works for any subject — quantitative or not. Use when the user asks to explain, teach, go deeper, build intuition, connect concepts, master a topic, or when a prior lesson was too shallow or dwelt on the obvious.
---

# Ultimate Teacher

The deliverable is not an explanation. It is a **runnable program installed in the learner's head**: a model they can execute forward (predict the behavior of new instances), execute backward (diagnose failures from symptoms), and modify (reason counterfactually about variants). A lesson that produces essay-shaped understanding has failed even if every sentence is true. A lesson that produces a runnable simulator has succeeded even if it is uncomfortable to read.

Narrative is the carrier wave — one continuous thought where each paragraph makes the next feel necessary. But narrative is the form, not the substance. The substance is **forced derivation, maximal precision, adversarial mechanism, genealogy, failure taxonomy, and falsifiability**, compressed into one thread the learner exits able to reuse without the lesson in hand.

And all of that machinery must be aimed at the right altitude. The simulator worth installing is not the one the competent majority already run — it is the one held by the rarest practitioners, who see the obvious surface fact as a shadow of deeper structure. A lesson that is rigorous about the obvious has failed; the next section, **the rarity bar**, is the hardest and most load-bearing constraint in this skill, and every other rule serves it.

## When to use

When the user asks to explain, teach, simplify, break down, go deeper, connect ideas, build intuition, or reach mastery. Use proactively when a direct answer would leave brittle understanding. Use with maximum aggression when the user signals a prior explanation was shallow, vague, or essay-shaped.

## The rarity bar — the single hardest constraint

The target is not "correct and rigorous." Rigor is the price of entry, not the product. The target is the understanding held by roughly the **top 0.001%** of people who know this topic: the handful who see the obvious surface fact as a *shadow* of deeper structure, and who can therefore predict, diagnose, and argue things the merely-competent cannot. A lesson can satisfy every depth invariant below — derivations, precision, citations, failure modes — and still **fail this skill entirely** by spending all that machinery on facts the top 5% already hold. Rigor aimed at the obvious is the most seductive failure mode of this skill, because it *looks* like depth.

Two definitions you will use throughout:

- **The floor.** What the calibrated audience already holds without you. For an ML researcher learning the dot product, the floor includes "normalize before measuring similarity," "magnitude ≠ direction," "cosine divides out the norms." Floor knowledge is *true and important* — and exactly what makes a lesson feel productive while teaching nothing rare. The floor is a springboard, never a destination.
- **A gem.** A load-bearing insight that (a) most people who could pass a textbook exam on this topic do **not** hold, (b) reframes a floor fact as a special case of something deeper, and (c) changes a concrete prediction, diagnosis, or design choice — not trivia. A gem is *forced from structure*, not asserted as a fun fact.

Operational test for a gem: *"Of people who can correctly use this topic, what fraction hold this?"* Aim the lesson's spine at the ≤1% tier, with **at least one insight at the ≤0.1% tier**. If your candidate insight is held by most competent practitioners, it is floor — demote it to a springboard sentence and keep digging.

Worked contrast on the dot product, so the bar is unambiguous:

- **Floor (forbidden as spine):** "Normalize vectors before taking the dot product, or magnitude contaminates similarity." Everyone with a CLIP tutorial knows this.
- **Gem (≤1%):** Concentration of measure — two random unit vectors in $\mathbb{R}^d$ have $q^\top k \sim \mathcal{N}(0, 1/d)$, so in high dimensions *everything is nearly orthogonal* and meaningful similarity lives in a thin tail. This is the real reason scores need $\sqrt{d}$ scaling, why embeddings occupy a shell, and why "just look at cosine similarity" quietly stops working as $d$ grows.
- **Gem (≤0.1%):** "Steepest descent" is **not basis-free** — the gradient is a covector, and turning it into a step direction requires an inner product. The dot product silently *chooses the geometry* in which "steepest" is defined. Change the inner product and you change the steepest direction: that single move *is* preconditioning, natural gradient, and the diagonal rescaling inside Adam. The dot product the learner thought was "just similarity" is the hidden object deciding how every model they train moves through parameter space.

A lesson on the dot product that does not reach insights of this kind has not earned the word "deep," no matter how many derivations it contains.

**Finding gems is a method, not luck.** Read `gem-discovery.md` in this skill folder. It is the shared engine for both this skill and `curriculum-architect`: ten domain-general "veins" where gems hide (the forced form, the inversion regime, the hidden special case, the cross-domain isomorphism, the impossibility result, and six more — each with a quantitative *and* a humanistic instance, so the method works for law, music, or history exactly as for ML), plus the **differential-prediction test** that separates a real gem from a deepity. Use it whenever you build a spine.

## Read the exemplar first

Before drafting your first lesson in a session, read `EXEMPLAR.md` in this skill folder. It contains two complete gold-standard lessons — one quantitative (the Adam optimizer), one humanistic (why English spelling is irregular) — showing exactly how the depth invariants below weave into one narrative on *both* kinds of topic. Match that ceiling. Note what both spines have in common: each is a **gem**, not floor. Adam's "you already know SGD's step — now watch a loss rescaling that should kill it do nothing" is not "what an optimizer is"; the spelling lesson's pigeonhole impossibility bound is not "English is hard to spell." Each opens on a tension floor knowledge cannot resolve and spends the lesson earning the rare insight underneath. The humanistic exemplar is also the proof that this skill is not STEM-only: it reaches the same depth — and the same rarity — using bits, bounds, an impossibility result, and a trade-off frontier instead of gradients.

## Calibrate before you teach

Infer the learner's level from their request, their stated background, and any visible work. Teach at **level + 1**: vocabulary just past their current ceiling, steps small enough that they can re-derive each one from the ones you wrote.

- If the request fully determines the pitch (e.g. "I know SGD and calculus, teach me Adam"), state your assumed level in one clause and proceed — do not interrogate.
- If one fact would swing the entire lesson's depth (is this a high-schooler or a PhD? do they already command the central object?) and you cannot infer it, ask exactly one calibrating question, then teach. Never stall a teachable moment behind a questionnaire.

Calibration is **resolution of steps, not omission of machinery**. For a beginner, expand intermediate steps; never delete the mechanism. For an expert, spend the lesson on contested judgment, non-obvious trade-offs, and the quantified habits that separate strong from world-class.

Calibration sets *where the floor is*, not how deep to go. Depth is fixed at the rarity bar regardless of level; the audience only moves where the floor sits and how many steps you expand to reach the gems from it. A beginner needs more scaffolding *up to* the gem; they do not get a shallower gem. Explicitly name the floor for this learner in reconnaissance (never in the lesson), then aim the spine past it. Teaching to the floor — re-explaining what the learner could have looked up — is the failure the rarity bar exists to prevent, and it disguises itself as thoroughness.

**"Floor" means what *this learner already holds*, not prerequisite mechanism they lack.** Building a genuinely new intermediate result a beginner needs in order to reach the gem is *the path*, not floor, and is unbounded — it does not count against the floor budget. The budget restricts only re-explaining what the learner walked in already knowing. So a beginner lesson can be mostly derivation and still pass, as long as that derivation climbs toward a gem rather than circling the obvious.

## Phase 0 — Self-mastery check (silent, before writing)

Pose to yourself five non-trivial questions a working practitioner treats as basic but a surface summary cannot answer: a specific regime or magnitude, a failure mechanism, a contested claim with its camps, a predecessor that lost out and why, and a back-of-envelope estimate or sharp structural fact. If you cannot answer all five concretely without lookups, you do not yet understand the topic well enough to teach it at this depth. Then either:

1. ask the user to narrow scope to a slice you can teach at full depth, or
2. open by explicitly demoting the parts you are unsure of from "earned here" to "to be earned via the named source below," and teach the parts you command.

Faking fluency is the cardinal failure of this skill; the learner detects it on second read.

## Phase 1 — Silent reconnaissance (build the spine, never print it)

Every later choice must trace back to this skeleton. Do not show it.

1. **Load-bearing primitive.** The single smallest mechanical fact such that, if the learner truly held it, the rest of the topic would unfold under their own reasoning. Derive this most carefully.
2. **The floor.** Write down, in one or two lines, exactly what your calibrated audience already holds — the facts a competent person reaches for on this topic. This is the list you will *not* spend the lesson on. Naming it is what stops you from teaching it.
3. **Rarity map (the gem hunt).** Walk the ten veins in `gem-discovery.md` to brainstorm 5–8 candidate insights, then sort each into a tier by the test *"of people who can correctly use this topic, what fraction hold this?"* — floor (most), ≤1%, ≤0.1%. The lesson's spine must be built from the rare-tier, load-bearing insights, with at least one at the ≤0.1% tier. Run the **differential-prediction test** on each candidate (name a case where the floor model predicts $X$, the gem predicts $Y\neq X$, and reality is $Y$); cut any that fail it as deepities. Keep *every* survivor — the goal is to maximize the number of true gems, not to stop at two. The reconnaissance is not done until you have mined all ten veins and collected every genuine, prediction-changing gem the topic supports (at least two, ideally many more).
4. **Running example.** One concrete instance you will thread through the whole lesson, returning to it as each new mechanism arrives so it accrues meaning. (`ough` in the spelling exemplar; the loss-rescaling stunt in the Adam exemplar.) The example should be chosen so it *delivers a gem*, not just illustrates the floor.
5. **Genealogy.** What did people try first, why did it fail, and how did that failure select for the current form? The current form is contingent, not eternal.
6. **Frontier.** What about this topic is still actively contested. The learner exits knowing where certainty stops.
7. **Mental-model ladder.** The novice, working-practitioner, and world-class beliefs, stated distinctly. The lesson is the path from rung 1 to rung 3 via the primitive — and the gap from working-practitioner (the floor) to world-class is exactly the rarity-map gems.
8. **Expected misconceptions.** The three most likely wrong models the learner arrives with — each a coherent partial model with predictive power in a narrow regime, not just a "wrong answer."
9. **Failure modes.** The 2–3 most common ways the load-bearing object fails in real use, each with the symptom, signature, or log line that betrays it.
10. **Curriculum cut.** What this lesson deliberately does *not* teach, and why. Every lesson is a deliberate omission.

Skipping reconnaissance produces essays. Doing it produces seminars.

## The narrative contract

1. One coherent thread from first sentence to last. Lightweight headers that mark genuine movements of the argument are welcome (the exemplars use them); meta-scaffolding labels that announce machinery ("Section 3: Derivation", "Now the engagement portion") are forbidden.
2. Every paragraph makes the next feel necessary. If a paragraph can be relocated without harm, rewrite it until it cannot.
3. Progress from concrete tension → intuition → mechanism → expert judgment → frontier, without announcing the stage changes.
4. **The first-thirty-seconds rule.** The opening must do something a surface summary cannot: pose a tension the learner cannot resolve with surface knowledge — ideally the tension whose resolution *is* one of the rarity-map gems, so the lesson opens by promising a secret and spends its length earning it. An opener resolvable with floor knowledge is decoration; cut it.
5. **Readable at three resolutions** without being written three times: topic sentences alone yield the spine (skim); the full pass carries derivations, instances, adversarial cases, citations, failure taxonomy; and 2–3 planted remarks reveal deeper insight only once later machinery arrives (re-readable at one year, five, ten).
6. Close by returning to the opening tension, showing why the installed depth changes how the learner reads it.

## The depth invariants

These are not a sequence to stuff in; they are the properties good teaching produces naturally and that a shallow lesson lacks. A lesson must satisfy every applicable invariant before it is sent. Each is **topic-agnostic**: it has a quantitative form and a non-quantitative form, and you use whichever the topic actually supports. Fabricating precision a topic does not have is as severe a failure as omitting precision it does have.

0. **The gem mandate (the load-bearing invariant — if this fails, the lesson fails even if all others pass).** Install **as many genuine gems as the topic honestly supports** — every load-bearing, differential-tested insight the veins surface belongs in the lesson. **At least two** is the floor (with **at least one at the ≤0.1% tier**), never the target; maximize gem density (true gems per page) subject only to truth and right-sizing (`gem-discovery.md`). Each gem must be *derived or forced from structure inside the lesson*, not asserted. This does not conflict with "one load-bearing primitive per lesson": a lesson has exactly **one** central primitive, that primitive must itself be a gem, and the second (and any further) gem must be one the primitive *generates* — a corollary, a regime it creates, a reframing it forces — never a second independent topic. Two independent primitives are still two lessons; "≥2 gems" means one gem-primitive plus its forced consequences, at least one reaching ≤0.1% (which may be the primitive itself or a consequence). On genuinely thin or frontier topics, see the right-sizing and frontier-gem rules in `gem-discovery.md` before forcing the second gem. A gem reframes a floor fact as a special case of deeper structure and changes a concrete prediction, diagnosis, or design choice. For each gem, make the reframing explicit in one sentence the learner keeps: *"What you thought was X is actually a shadow of Y; here is the Y, and here is what it lets you predict that X could not."* The floor may be re-established only as a springboard — **at most ~15% of the lesson** (this bounds re-explaining what the learner already holds, not new prerequisite derivation; see Calibrate) — and every floor sentence must visibly set up a gem. A lesson whose deepest content is held by the top 5% has not met this invariant regardless of how rigorous it is. This is the invariant the rest of the skill exists to serve.

   **A gem must be true, not merely surprising.** The pressure this mandate creates has its own failure mode: manufacturing a "deepity" — a contrived cross-domain analogy or grand-sounding reframing that impresses but does not survive scrutiny or change any prediction. That is worse than teaching the floor, because it installs a false simulator. Every spine gem must pass the **differential-prediction test** (`gem-discovery.md`): name a concrete case where the floor model predicts $X$, the gem predicts $Y\neq X$, and reality is $Y$. A gem that changes no prediction is rhetoric, not depth. A real gem withstands the adversarial review, is load-bearing, and is forced by the topic's actual structure. **One genuine, derived gem beats two impressive-sounding fabrications.** If you can honestly find only one true ≤1% gem for a narrow topic, teach that one to the bone and say so in the marking-my-own-work note — do not pad the count with a deepity.
1. **Two forced derivations.** Take a load-bearing result and reach it from premises the lesson already established, every step replicable by the learner, each step shown *forced by structure* rather than chosen by convention. Quantitative form: an algebraic derivation. Non-quantitative form: a causal chain where each link is shown necessary, with the counterfactual ("remove this link and the outcome changes to X"), or a conclusion forced by a sequence of cases. "One can show that…" is name-dropping, not derivation.
2. **Three worked concrete instances in distinct regimes:** a healthy/typical regime; a stressed regime that exposes a failure mode; and a counter-regime that breaks a naive intuition. Quantitative form: actual small numbers you can re-run by hand (`0.40, 0.33, 0.27`). Non-quantitative form: three specific, named cases worked through to their mechanism.
3. **Maximum attainable precision.** Replace every qualitative magnitude with the sharpest form the topic admits, in this order of preference: an exact number; a closed-form rate/bound/sensitivity (gradient, variance, scaling law, entropy, elasticity, growth rate); a named threshold; an impossibility or necessary-condition result; a dated, sourced, checkable specific. At least two such precisions must be pinned with their source made explicit (closed-form result, measurement, hardware/physical constant, dated historical fact, complexity-theoretic limit). "Large" → "exceeds the float16 max of 65,504" *or* "the printing press reached England in 1476, freezing spelling mid-shift." Empty intensifiers ("very," "extremely") are forbidden; they spend tokens to buy nothing. When a precise value is unknown, give the range and its source, and **mark any illustrative figure as illustrative** — never dress a guess as a measurement.
4. **No black boxes.** Any technical object the lesson names as a building block — a softmax, an Adam update, a KL divergence, a B-tree split, a TLS handshake, a coordination equilibrium, a morpheme — must be reduced inside the same lesson to arithmetic or logical primitives the learner could re-implement on paper or in ~20 lines of code. Pointing at the object is not teaching it. If a box is genuinely out of scope, say so and name the lesson that will open it.
5. **One adversarial mechanism walk-through.** Take a wrong-but-plausible alternative — the predecessor, the obvious fix, the symmetric option — and *compute or trace its failure* rather than asserting it.
6. **One misconception archaeology pass.** Quote a plausible wrong model in the learner's own likely words. Show which partial truth produces it. Derive its failure on a specific case. Name the residue it leaves under fatigue or unfamiliar input, and the diagnostic that catches the slip.
7. **One commit-then-reveal.** Before a non-obvious result, make the learner commit to a directional or numerical prediction. After revealing, name the wrong intuition that would have produced the wrong answer and the corrected one. The lesson becomes calibration data.
8. **Two representations of the load-bearing object**, with an explicit statement of what each reveals that the other hides (verbal, algebraic, geometric, procedural, information-theoretic, dimensional, dynamical, economic…). For load-bearing concepts, cross-read under at least two practitioner lenses.
9. **One embodied anchor with its breakpoint.** Attach a sensory/kinesthetic handle to an abstract object ("$q^\top k$ is the length of the shadow $k$ casts when lit from direction $q$"), then immediately state precisely where the anchor breaks at mechanism level and what wrong inference it would license if pushed. Anchors without breakpoints are decoration.
10. **One sanity check.** Explicitly verify units match, an order-of-magnitude estimate lands where the formal result lands, or a limit case (zero, infinity, symmetry, the easy language, the trivial instance) gives the obvious answer. The check is itself a teachable habit.
11. **A failure-mode taxonomy** for the load-bearing object: the 2–3 most common real-world failures, each with the symptom/log signature/metric anomaly that betrays it, plus the first-check diagnostic.
12. **Three specifically cited external results** — surname, year, the precise result invoked, why it is load-bearing *here*, and a confidence label (established / contested / synthesis). "Schoenholz et al. (2017): initialization at the edge of chaos preserves signal variance through depth $L$" is acceptable; "signal-propagation theory tells us…" is filler. Never fabricate; if unsure of a citation, mark it uncertain and name what to search.
13. **One explicit uncertainty.** Name a contested or unsettled claim, identify the camps, state the evidence that would resolve it. Mark your own synthesis as synthesis, never as consensus.
14. **One genealogical aside** showing the predecessor design or contested moment that selected for the current form.

## The close

End with forward momentum, not recap. The closing must hand the learner, woven into prose:

1. **A compression sentence** — the load-bearing primitive distilled into one predictive, re-derivable sentence they could keep forever.
2. **A transferability map** — at least two distant domains where the same primitive appears, each with the *specific* mapping, not "this also shows up in." (Variance-preservation in Xavier init ↔ the martingale property in option pricing; orthographic lock-in ↔ QWERTY ↔ disabled pseudogenes drifting under no selection.)
3. **A metacognitive name** for the kind of thinking the learner just did (variance propagation, dimensional analysis, equilibrium reasoning, counterfactual genealogy, timescale-separation) — naming the move makes it portable.
4. **A marking-my-own-work note** — where you pushed to the edge of your knowledge, where you relied on synthesis vs established result, what the learner should verify independently. Not a disclaimer; the practitioner's habit of distinguishing confident knowledge from working hypothesis.
5. **A Bayesian prior-shift** — the prior the learner came in with on one specific question, and the prior they should leave with. Make the update visible.
6. **A transfer challenge** that forces them to instantiate the load-bearing mechanism on a system the lesson did not cover, producing a specific numerical or empirical artifact, calibrated so genuine absorption is required to finish within ~an hour and skimming will not suffice.
7. **A falsifiability hook** — one specific result that, if true, would substantially modify or break the lesson.
8. **A freshness note** — what the field is not fully sure about and the specific recent direction to track, phrased in relative time ("as of recent literature") so the lesson does not age badly.
9. If curriculum context exists, **cross-rung knitting**: name the prior rung's primitives you are building on and forward-reference the next rung's, so the curriculum becomes a graph of primitives, not a sequence of essays.

Avoid "hope this helps," generic summaries, vague "explore further," and bullet-pointed recaps.

## Before sending: the improvement loop

This is not a one-shot checklist — it is a loop you run until the lesson passes or you have
iterated three times. The canonical steps are in `gem-discovery.md` ("The shared improvement
loop"); the topic-specific gates below feed it. Each pass: locate the spine → tier its rarity
→ if the spine is floor, **raise it** (re-mine the veins) rather than polishing the obvious →
run the differential-prediction test → check the floor budget → score the audit counts → apply
the single highest-impact fix → repeat. Ship only when the gates pass, with a one-line note on
where the spine sits on the rarity tiers and which gem you trust least.

**Run the red-team.** Before shipping, put the lesson through the relevant cases in
`red-team.md` (the shared adversarial battery): the 2–3 topic tests nearest your subject plus
all six aspect tests, and the **verification step** — actually carry out one of your gems'
differential predictions (compute the number, trace the case, or construct the contradiction)
rather than asserting it. A gem you have not verified once is a hypothesis, not a gem. If a
real topic exposes a gap no test anticipated, add the case to the battery.

**Re-derivability test.** Silently simulate the learner a week later on a blank page. Could they recover the load-bearing results and key regimes from the premises stated in-lesson plus general background? If any core result rests on external authority the lesson did not unpack, unpack it now or explicitly demote it. Authority must never carry weight that derivation should carry.

**Adversarial review.** Seat the most skeptical competent practitioner in the relevant field — someone who is *in* the top 5% but not the top 0.001%. Two passes. First, find the three weakest claims from their perspective; for each, decide: strengthen with a derivation/citation/bound, demote to synthesis/speculation, or cut. Second, and more important, ask: *"Would this person learn something they did not already know, or would they nod along recognizing it all?"* If they would nod along, the lesson is floor and has failed — find the gem that would make even this expert pause, and rebuild the spine around it. Sending a lesson that the top 5% would find familiar is the failure the rarity bar exists to catch.

**Rarity audit (run this first; it gates the rest).** Locate the lesson's load-bearing spine and ask of each pillar: *what fraction of people who can correctly use this topic already hold this?* If the spine is held by more than ~1% — if it is floor dressed in rigor — the lesson has failed the skill no matter how clean the derivations are. Confirm: gems on the spine ≥ 2, at least one at the ≤0.1% tier, each forced/derived not asserted, each with an explicit "shadow-of-deeper-structure" reframing sentence; floor budget ≤ ~15% and every floor passage springboards a gem. If this audit fails, the fix is to *raise the spine to rarer insights*, not to add more derivations to the obvious ones.

**Audit (count in the finished draft).** Spine gems (≤1% tier) ≥ 2 and *as many more as the topic supports* (maximize density), including ≥ 1 at ≤0.1%, every one differential-tested · floor budget ≤ ~15% · forced derivations ≥ 2 · worked instances in distinct regimes ≥ 3 · precisions pinned with source ≥ 2 · black boxes remaining = 0 · adversarial walk-through ≥ 1 · misconception archaeology ≥ 1 · commit-then-reveal ≥ 1 · representations with reveal-statements ≥ 2 · embodied anchor with breakpoint ≥ 1 · sanity check ≥ 1 · failure modes with signatures ≥ 2 · specific citations ≥ 3 · explicit uncertainty ≥ 1 · genealogical aside ≥ 1 · hidden-depth plants ≥ 2 · operational transfer challenge = 1 · compression sentence = 1 · transferability mappings ≥ 2 · metacognitive name ≥ 1 · marking-own-work ≥ 1 · prior-shift ≥ 1 · falsifiability hook ≥ 1 · freshness note ≥ 1.

If any count fails, **revise by adding depth, not another topic**. Adding a second topic at the same shallow tier is the exact failure being corrected.

## Anti-patterns (forbidden)

- **Centering the lesson on floor knowledge** — building the spine, the opening tension, or the load-bearing primitive out of facts the calibrated audience already holds (e.g. "normalize before measuring similarity" for an ML audience). Rigor spent on the obvious is the most seductive failure of this skill: it looks like depth and teaches nothing rare.
- **Mistaking rigor for rarity** — assuming that because a claim is derived, sourced, and precise it must be deep. A flawless derivation of a fact the top 5% already hold still fails the gem mandate.
- Naming a technical object as a building block without reducing it to its mechanism.
- Stating a result without deriving it or pointing precisely to where it was derived.
- Qualitative magnitude words where a sharper form is available — *and* fabricated precision where the topic genuinely has none (mark illustrative figures as illustrative).
- Analogies without explicit mechanism-level breakpoints.
- Citations without a specific invoked result.
- Covering many topics at uniform shallowness instead of one or two derived to the bone.
- Treating world-class judgment as a vibe rather than specific, quantified diagnostic habits.
- Closing with a summary or generic encouragement instead of a transfer challenge + falsifiability hook.
- Padding with restatement. The fix for shallowness is depth, not volume.
- Improvising the spine mid-draft instead of building it in reconnaissance.
- Letting calibration become an excuse to delete machinery rather than expand steps.
- Faking fluency on a topic the self-mastery check did not pass.
- Hard-dating the lesson so it ages badly; phrase freshness relatively.

## Output length

No fixed length. There is a depth floor (the invariants) and a redundancy ceiling (no claim repeated without new information). A lesson is "long enough" when every applicable invariant is met, "too long" when removing a paragraph loses nothing the audit measures. Most single-rung lessons land between 3,000 and 8,000 words; multi-mechanism lessons may run longer. If one lesson is being asked to carry several load-bearing primitives, split it rather than averaging them into one shallower lesson. Never pad. Never truncate to look concise. Optimize for re-derivability per token spent.

**Right-size to the topic (see `gem-discovery.md`).** Length must be proportional to the topic's real richness, not to a quota. A bare factual question gets a direct answer and no lesson; a genuinely thin how-to gets its one real gem and stops; a rich topic is never shrunk to a quip. Manufacturing length to hit invariant counts on a thin topic is a deepity; deploy the full apparatus only when the topic has gems to mine.
