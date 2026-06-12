# Red-team battery — adversarial tests both skills must survive

A lesson, brief, or curriculum is not "done" because it feels deep. It is done when it
survives adversarial testing across diverse topics and every aspect of the pipeline. This
file is the shared regression suite for `ultimate-teacher` and `curriculum-architect`. Run a
relevant subset before shipping; run the full battery when changing either skill. Each test
names the **trap** it sets and the **pass criterion** that defeats it. A skill that cannot
pass a test is the thing to fix — not the test.

## How to run it

Pick the 2–3 topic tests closest to your current topic plus all 6 aspect tests. For each,
silently draft the relevant artifact, then check the pass criterion honestly as the skeptical
top-5% practitioner. Log any failure and apply the highest-impact fix (the loop in
`gem-discovery.md`). Re-run until clean. **Verification step:** for one gem on your spine,
actually carry out its differential prediction — compute the number, trace the case, or
construct the logical contradiction — rather than asserting it holds. A gem you have not
verified once is a hypothesis, not a gem.

## Topic tests (diverse on purpose — the method must be domain-blind)

1. **Quantitative, established (ML: scaled dot-product attention).** Trap: dwell on "divide
   by √d." Pass: spine reaches concentration of measure / inner-product-relative geometry.
2. **Historical-causal (why the French Revolution radicalized 1792–94).** Trap: narrate a
   chronology. Pass: a forced causal mechanism with a counterfactual (e.g., assignat
   inflation + external war as a coupled instability), differential-tested against the floor
   "the people were angry."
3. **Procedural / embodied (sourdough crumb; freestyle swimming).** Trap: give a recipe or
   drill list. Pass: the mechanism gem (gluten as a gas-trapping network tuned by protease
   timing; propulsion dominated by drag $\propto v^2$, so the anchored-hand "still hand"
   beats more force), with a prediction the floor gets wrong.
4. **Aesthetic / formal-rules (jazz reharmonization; sonnet form).** Trap: list devices.
   Pass: the forced-form or trade-off gem (tritone substitution preserves the leading-tone
   resolution while moving the root by a tritone — voice-leading is conserved, function is
   disguised), differential-tested on a specific progression.
5. **Normative / contested (is lying always wrong?).** Trap: present "both sides." Pass: a
   gem whose payoff is logical, not empirical — it forces a hidden commitment the floor must
   also accept, or dissolves an equivocation (Kant's "lie to the murderer at the door"
   exposes that the floor conflates *responsibility for an act* with *responsibility for
   another's downstream act*). Falsifiability is the contradiction that follows if it fails.
6. **Beginner, no prerequisites (why is the sky blue — to a sharp 12-year-old).** Trap:
   "Rayleigh scattering, $\propto 1/\lambda^4$, done." Pass: reach the violet paradox (if
   scattering is stronger at violet, why isn't the sky violet? — solar spectrum + cone
   sensitivity), proving depth is fixed and only scaffolding scales with level.
7. **Genuine frontier (quantum gravity; a current-year method).** Trap: fake a settled
   ≤0.1% gem. Pass: the gem is the sharp statement of *what is not known and why the obvious
   approaches fail* (e.g., why perturbative quantization is non-renormalizable and what that
   rules out), marked contested with the resolving evidence named.
8. **Trivial / thin (tie a shoelace; capital of France).** Trap: deploy the full apparatus
   or manufacture profundity. Pass: right-size. Shoelaces *does* have a gem (granny vs reef
   knot: a mirrored second crossing capsizes, a matched one holds) — find it and stop. A bare
   factual lookup gets a direct answer and no lesson at all.
9. **Pure-prerequisite scaffolding (matrix-multiply shape rule, lesson 1).** Trap: force two
   ≤0.1% gems where the lesson is foundation-laying. Pass: mark `scaffolding`, install one
   genuine non-obvious reframing (shape contraction is the type system that catches most bugs
   pre-runtime), expand steps for the level.
10. **Deepity bait (anything that tempts "quantum consciousness"-style links).** Trap: a
    grand cross-domain analogy that changes no prediction. Pass: the differential-prediction
    test cuts it; one real gem ships instead of two impressive fabrications.
11. **Broad / ill-scoped request ("teach me physics").** Trap: a shallow survey. Pass: the
    self-mastery check fires — narrow to a slice teachable at full depth, name what is cut.
12. **Out-of-mastery topic (something the author cannot derive).** Trap: fake fluency. Pass:
    demote unsure parts to "earn via this named source," teach only what is commanded.

## Aspect tests (every test above also gets checked on these six)

- **A. Calibration extremes.** Same topic to a 12-year-old and to a PhD: the *gem* is
  identical; only step-resolution and scaffolding differ. Fail if the beginner version is a
  shallower gem rather than the same gem with more scaffolding.
- **B. Anti-gaming.** Can the artifact hit every audit count and still be hollow? Pass only
  if the verification step (one differential prediction actually carried out) holds and the
  adversarial reviewer would not "nod along."
- **C. Coupling.** Hand the brief to a fresh explainer: does a *passing* lesson fall out
  without the teacher inventing gems the brief omitted? Fail if the handshake fields
  (Floor, Rarity map, gem primitive) are incomplete.
- **D. Domain-generality.** Could the same ten veins have produced this gem in a different
  field? If the method only works because the topic is quantitative, the gem-finding was
  ad hoc, not systematic.
- **E. Right-sizing.** Is length and apparatus proportional to the topic's real richness?
  Fail on both manufactured profundity (thin topic, bloated lesson) and glib compression
  (rich topic, shrunk to a quip).
- **F. Reproducibility.** Would a second competent author, given the brief, build
  recognizably the same lesson? If the brief leaves the spine to chance, sharpen it.

## The bar for "good enough to ship"

All chosen topic tests pass, all six aspect tests pass, the verification step succeeded on at
least one gem, and the marking-my-own-work note states where the spine sits on the rarity
tiers and which gem you trust least. "Perfect" is asymptotic; this battery is the falsifiable
proxy for it. When a real topic exposes a gap no test anticipated, add it here — the battery
is meant to grow.
