# Lesson Brief Schema — the prompt you hand the explainer

A **lesson brief** is the single most important artifact this skill produces. It is the
spec `ultimate-teacher` reads before writing a lesson. A vague brief produces a vague
lesson no matter how good the teacher is; a sharp brief makes a great lesson almost
forced.

The brief is written in two places (same content, two consumers):

1. Inside `curriculum.md`, in the current rung's **Lesson Map** (so the curriculum is
   self-contained and the teacher can find the next concept).
2. As a standalone `courses/<slug>/lessons/<id>/brief.md` for each staged lesson (so the
   teacher reads one file and starts).

The brief is engineered to pre-load `ultimate-teacher`'s own reconnaissance. Every field
below maps to something that skill must do anyway — you are doing the hard scoping work
once, at the curriculum level, so it is consistent across the whole course instead of
re-improvised per lesson.

To fill the **Floor** and **Rarity map** fields, use `gem-discovery.md` (the shared engine):
walk its ten veins to find candidate gems, then run the differential-prediction test to keep
only the real ones. Those fields are the exact inputs the explainer's gem mandate consumes.

## Hard rules

- **The load-bearing primitive must be a gem, not floor.** Floor = what a competent person
  already holds ("normalize before similarity"); a gem reframes that floor fact as a shadow
  of deeper structure and changes a concrete prediction (concentration of measure; steepest
  descent depends on the chosen inner product). The primitive must pass the test *"of people
  who can use this topic, what fraction hold this?"* at ≤1%. A detailed brief aimed at the
  floor is the subtler twin of the "Focus:" failure. Pure-prerequisite lessons are the one
  exception — mark them `scaffolding` and still demand ≥1 genuine non-obvious reframing.
- **One load-bearing primitive per lesson — which is itself a gem.** Exactly one central
  primitive. It must be a gem (≤1%), and the Rarity map's *second* gem must be one this
  primitive **generates** (a corollary, a regime, a forced reframing), not a second
  independent topic. Two independent primitives are two lessons; one gem-primitive plus its
  forced consequences (≥1 reaching ≤0.1%) is one lesson. This is exactly what the explainer's
  gem mandate consumes — supplying it here is what lets a passing lesson fall out of the brief.
- **Dollar math only.** `$...$` inline, `$$...$$` display. Never `\( \)` or `\[ \]`.
- **Concrete, not generic.** "the dot product $q^\top k=0.6$ on unit vectors", not
  "vector similarity". Name the actual object, with an actual number where one exists.
- **The brief is a spec, not a lesson.** Do not teach inside the brief. State *what* must
  be taught and *to what depth*, and let the teacher derive it.
- **Calibrated to level+1.** Name the vocabulary ceiling the learner has *now* and the one
  word/idea past it this lesson installs.

## The schema

Every lesson brief fills all fields. Omit a field only by writing `none` with a reason.

```
### Lesson <NN> — <Title> (<Rung name>)

**Promise (one sentence).** What the learner can do after this lesson that they could not before.

**Floor (what the learner already holds).** One line naming the competent-majority knowledge
on this sub-topic that the lesson must NOT center on — the springboard, not the destination.
Naming it is what stops the teacher from teaching it.

**Rarity map (the gems).** *As many* non-obvious insights as the lesson honestly supports —
two is the floor, list every genuine one the topic yields — each tagged with its tier (≤1% /
≤0.1%) and a one-line "shadow-of-deeper-structure" reframing: *"what looks like X is actually
a special case of Y; here is what Y lets you predict that X could not."* At least one gem at
≤0.1% across the rung; every gem differential-tested (no deepities). These feed the explainer's
gem mandate directly — the more true gems you supply, the denser the lesson it builds. If the
lesson is pure prerequisite scaffolding, write `scaffolding` and give the genuine non-obvious
reframing(s) it still must carry.

**Load-bearing primitive.** The single smallest mechanical fact such that, if the learner
truly held it, the rest of the lesson unfolds under their own reasoning. It must be one of
the gems above (or, for scaffolding lessons, the reframing) — not a floor fact, not a topic
label. State it as a sentence the teacher must force from premises.

**Calibration.** Entry vocabulary the learner already commands (be specific). The one rung
of vocabulary/abstraction this lesson adds. Resolution of steps for this level (expand vs
compress), never deletion of mechanism.

**Prerequisite primitives.** The named primitives from earlier lessons/rungs this one
builds on, by lesson id where possible. This is the cross-rung knitting hook — the teacher
will open by reactivating these.

**Running example.** One concrete instance, with concrete numbers/objects, to thread
through the whole lesson so it accrues meaning. Specify it precisely enough that two
teachers would pick the same one.

**Three regimes to work.** (a) a healthy/typical case; (b) a stressed case that exposes a
failure mode; (c) a counter-case that breaks a naive intuition. Name each concretely.

**Black boxes to open.** Every named object the lesson will use as a building block that
must be reduced to arithmetic/logical primitives in-lesson (softmax, KL, a B-tree split, a
morpheme…). If something stays a box on purpose, say so and name the lesson that opens it.

**Expected misconceptions (2–3).** The coherent-but-wrong models the learner likely
arrives with, each phrased in the learner's own probable words, plus the specific case
that exposes each as wrong.

**Precision targets.** The 2+ magnitudes/bounds/thresholds/dated-facts the lesson must pin
with their source (exact number, closed-form rate, named threshold, impossibility result,
or dated citation). This is what stops the lesson from going qualitative. Name them.

**Citations to land.** 1–3 specific external results (surname, year, the precise result,
why it is load-bearing here). Map to `sources.md` entries where they exist.

**Curriculum cut.** What this lesson deliberately does NOT teach, and why. The scope fence.
Without this, lessons sprawl and overlap.

**Exit check.** The behavioral test that proves the lesson landed — what the learner can
derive on a blank page, predict, or diagnose. This becomes the seed for `socratic-examiner`
and the lesson's `meta.json` verification.

**Transfer challenge seed.** One out-of-domain system where the same primitive reappears,
for the teacher's closing challenge. Specific mapping, not "this also shows up in X".

**Forward hook.** The next lesson's primitive this one sets up, so the teacher can
forward-reference it. The course is a graph of primitives, not a list of essays.

**Estimated read+work time.** Honest minutes for the learner at their level (most single
lessons: 25–60 min read + engage).
```

## Worked example (gold standard)

This is the depth bar. Notice the spine is a **gem** (concentration of measure), the floor
it springs from is named and left behind, every field is concrete, numbers appear where the
topic admits them, and the teacher could start writing immediately. An earlier version of
this same lesson centered on "variance is $d$, softmax saturates" — true, rigorous, and held
by the top ~15%; that is the floor-dressed-as-depth failure this rarity bar exists to catch.

```
### Lesson 02 — Concentration of measure: why high-dimensional similarity is a thin tail (Rung 2 — Modern Architectures)

**Promise.** The learner can predict that two random embeddings are nearly orthogonal,
quantify how nearly ($\pm 1/\sqrt d$), and explain the $1/\sqrt d$ attention factor as a
*correction for a fact about high-dimensional space*, not a normalization trick.

**Floor (what the learner already holds).** "Normalize vectors before measuring similarity;
the dot product of unit vectors is the cosine." Every CLIP tutorial teaches this. The lesson
must not stop here.

**Rarity map (the gems).**
- *Gem (≤1%):* **Concentration of measure.** Two independent random unit vectors in
  $\mathbb{R}^d$ have $q^\top k \sim \mathcal N(0, 1/d)$ — so as $d$ grows, *everything is
  nearly orthogonal*, and any meaningful similarity sits in a vanishing tail. Reframing:
  "what looks like 'embeddings encode similarity' is actually 'embeddings live on a shell
  where almost every pair is a non-signal,' and a real match is a rare, large-deviation
  event." Predicts: why $\sqrt d$ scaling exists, why retrieval needs many negatives, why
  raw cosine thresholds drift with $d$.
- *Gem (≤0.1%):* **Scaling is a variance correction, not a length normalization.** The
  $1/\sqrt d$ in attention undoes the $\sqrt d$ growth of the *score's* standard deviation,
  which is the same concentration fact viewed through the unnormalized sum. Reframing: "the
  factor everyone memorizes as 'divide by root d' is the model paying the high-dimensional
  orthogonality tax so softmax stays in its sensitive regime."

**Load-bearing primitive.** For iid mean-0 variance-1 coordinates, $\mathrm{Var}(q^\top
k)=d$, so the score's std grows as $\sqrt d$ while a *unit-normalized* dot product
concentrates as $\mathcal N(0,1/d)$ — both are the same concentration phenomenon, and the
$1/\sqrt d$ factor is its correction. Force this from $\mathrm{Var}(\sum_\ell q_\ell
k_\ell)=\sum_\ell \mathrm{Var}(q_\ell k_\ell)$.

**Calibration.** Learner commands: matrix multiply, the dot product as $\sum q_\ell k_\ell$
(from Lesson 01), softmax as $\exp/\sum\exp$. Adds: variance of a sum of independent terms,
and the geometric meaning of concentration (the shell). Expand the variance algebra step by
step; do not just assert $\mathrm{Var}=d$.

**Prerequisite primitives.** Lesson 01's "score = dot product" ($s_{ij}=q_i^\top k_j$); the
softmax-as-routing-weights view. Reactivate both in the first paragraph.

**Running example.** $d=64$, coordinates drawn iid $\mathcal N(0,1)$, so unscaled scores
have std $8$; unit-normalized, two random vectors have cosine $\approx \pm 0.125$. Compare
softmax over $[8,0,0,\dots]$ vs the scaled row $[1,0,0,\dots]$, and contrast with $d=4096$
where random cosines collapse to $\pm 0.016$.

**Three regimes.** (a) healthy: $d=64$ scaled — soft, informative weights; (b) stressed:
$d=64$ unscaled — softmax near one-hot, near-zero gradient through suppressed logits;
(c) counter: $d=2$ — random vectors are routinely $40°$ apart, "near-orthogonality" fails,
breaking the intuition that the shell picture holds at every dimension.

**Black boxes to open.** softmax (reduce to $\exp$, row-sum, normalize); "variance of a
score" (reduce to $\sum_\ell \mathrm{Var}(q_\ell k_\ell)$ with independence stated); "near
orthogonal" (reduce to: $E[\cos]=0$, $\mathrm{std}(\cos)=1/\sqrt d$).

**Expected misconceptions.** (1) "You divide by $\sqrt d$ to normalize vector length" —
expose: it is about score *variance*, not norm; the concentration fact holds even for unit
vectors. (2) "Higher-dimensional embeddings are more expressive, so similarity is sharper" —
expose: random similarity gets *noisier-relative-to-signal* per pair as $d$ grows; the win
is capacity, paid for with a thinner signal tail.

**Precision targets.** $\mathrm{Var}(q^\top k)=d$ (closed form, derived); for unit vectors
$\mathrm{std}(\cos)=1/\sqrt d$ (closed form); $d=64\Rightarrow$ unscaled std $=8$, random
cosine $\approx 0.125$ (exact); $d=4096\Rightarrow$ random cosine $\approx 0.016$ (exact).

**Citations to land.** Vaswani et al. (2017): the $1/\sqrt{d_k}$ scaling and its stated
motivation (established). Concentration on the sphere: standard high-dimensional probability
result (established; e.g. Vershynin 2018, *High-Dimensional Probability*).

**Curriculum cut.** No multi-head concatenation (Lesson 03), no positional encodings, no
FlashAttention numerics, no formal sub-Gaussian tail bounds (named, deferred). Just the
variance/concentration argument and its softmax consequence.

**Exit check.** On a blank page: derive $\mathrm{Var}(q^\top k)=d$ and $\mathrm{std}(\cos)
=1/\sqrt d$ from the iid assumption, and state in one sentence why "raw cosine similarity"
becomes a weaker signal as $d$ grows.

**Transfer challenge seed.** The same "sum of $d$ independent terms has variance $d$, divide
by $\sqrt d$ to hold scale" appears in Xavier/Glorot initialization — have the learner derive
the init variance for a width-$d$ linear layer and connect it to the same orthogonality tax.

**Forward hook.** Sets up Lesson 03's multi-head attention: splitting $d$ into $h$ heads
trades per-head signal (smaller $d_k$, fatter similarity tail) against fewer features per
head — a direct lever on the concentration fact derived here.

**Estimated read+work time.** ~45 min.
```

## Anti-patterns (forbidden in a brief)

- A "Focus:" one-liner standing in for the whole brief. That is the failure this schema
  exists to kill.
- **A floor primitive** — a load-bearing primitive the competent majority already holds
  ("normalize before similarity"), however concrete. The subtler twin of the "Focus:" failure.
- **A missing or manufactured rarity map** — no gems named, or gems that are grand-sounding
  analogies changing no prediction. One genuine gem beats two deepities.
- Topic labels as primitives ("attention", "probability") instead of mechanical sentences.
- Two or more load-bearing primitives crammed into one lesson. Split it.
- Generic running examples ("some vectors", "a dataset") with no numbers/objects.
- No curriculum cut, so adjacent lessons overlap and sprawl.
- Precision targets left as "be quantitative" instead of named magnitudes.
- `\( \)` / `\[ \]` math. Always `$...$` / `$$...$$`.
