> Teaching brief for ultimate-teacher. Read this fully, then write lesson.md. Follow the
> load-bearing primitive, running example, misconceptions, precision targets, and
> curriculum cut exactly. Dollar math only.

### Lesson 05 — Softmax and cross-entropy: beliefs from scores, and the gauge you didn't see (Rung 1: Mathematical & Programming Foundations)

**Promise (one sentence).** The learner can turn raw scores into a probability distribution,
show that softmax ignores any constant added to all logits (only differences matter), and
explain that cross-entropy on a one-hot target is exactly the negative log-likelihood — so
"minimize the loss" *means* "maximize the probability the model assigns to the truth."

**Floor (what the learner already holds).** "$\mathrm{softmax}(z)_i=e^{z_i}/\sum_j e^{z_j}$
turns scores into a distribution, and cross-entropy against a one-hot label is $-\log
q_{\text{true}}$." Every classification tutorial states this. The lesson springs from it.

**Rarity map (the gems).**
- *Gem ($\le 1\%$):* **Softmax is shift-invariant**: $\mathrm{softmax}(z+c\mathbf{1})=
  \mathrm{softmax}(z)$, because $e^{c}$ cancels top and bottom. So the absolute logit values
  are meaningless — only their *differences* carry information; there is a redundant degree of
  freedom (a gauge). Reframing: a classifier's logits are not "evidence levels," they are
  coordinates defined only up to an additive constant, and the standard "subtract the max"
  trick is just choosing a gauge for numerical safety.
- *Gem ($\le 0.1\%$, stated now, derived after Lesson 06):* **Cross-entropy is the loss whose
  softmax gradient telescopes to $p-y$.** Pairing softmax with squared error instead gives a
  gradient that *vanishes exactly when the model is confidently wrong* (saturation), so it
  cannot learn its way out of a confident mistake. Reframing: CE is not arbitrary — it is the
  loss whose $\log$ cancels softmax's $\exp$, leaving the clean "predicted minus truth" signal.
  Predicts: softmax+MSE training stalls; softmax+CE does not. (Verifiable numerically now;
  fully derived once Lesson 06/08 supply the derivative.)

**Load-bearing primitive.** $\mathrm{softmax}(z+c\mathbf{1})=\mathrm{softmax}(z)$ — force the
$e^{c}$ cancellation on the page — so only logit *differences* matter; and cross-entropy on a
one-hot target collapses to $-\log\big(\mathrm{softmax}(z)_{\text{true}}\big)$, which is the
negative log-likelihood of the correct class. Minimizing it maximizes that probability.

**Calibration.** Learner commands (Lessons 01–04): $\exp$/$\log$ basics, $\sum$ notation, a
probability distribution and expectation (Lesson 04), the dot product. Adds one rung: softmax as
exp-then-normalize, the shift-invariance argument, $\mathrm{CE}=-\sum_i y_i\log q_i$ and its
one-hot collapse, and the word *likelihood*. State (and numerically check) the $p-y$ gradient,
but do not derive it (no calculus yet). Taught at L2.

**Prerequisite primitives.** Lesson 04 (a model outputs a distribution; expectation over it);
Lesson 01 ($\sum$); the $\exp$/$\log$ used as black boxes opened below.

**Running example.** 3-class logits $z=(2.0,1.0,0.1)$, true class $0$ (so $y=(1,0,0)$).
$\exp z\approx(7.389,2.718,1.105)$, sum $\approx 11.21$, $p\approx(0.659,0.242,0.099)$;
$\mathrm{CE}=-\log(0.659)\approx 0.417$. Then shift $z\!\to\!z+5=(7,6,5.1)$: identical $p$. Then
confident-wrong $z=(0.1,5,5)$, true $0$: $p\approx(0.007,0.496,0.496)$, $\mathrm{CE}=
-\log(0.007)\approx 4.96$. Thread all three.

**Three regimes to work.** (a) healthy: confident and right ($p_{\text{true}}\approx0.66$) →
small loss $0.42$, informative signal. (b) stressed: confident and wrong ($p_{\text{true}}
\approx0.007$) → huge $\mathrm{CE}\approx4.96$ that still gives a strong corrective signal —
contrast with squared error, which here gives a *vanishing* signal (name the saturation).
(c) counter: add $+1000$ to every logit — identical probabilities, identical loss, yet "surely
the model is far more confident now?" Breaks logit-magnitude-equals-confidence, and
$e^{1000}=\infty$ numerically motivates subtract-max.

**Black boxes to open.** "Softmax" $\to e^{z_i}$, row-sum, divide — computed by hand on $z$.
"Cross-entropy" $\to-\sum_i y_i\log q_i$, collapsing to a single term under one-hot.
"Log-likelihood" $\to$ the log of the probability the model assigned to the actual label.

**Expected misconceptions (2–3).** (1) "Bigger logits mean a more confident model." — expose
with the $+5$ (or $+1000$) shift: identical probabilities; only gaps matter. (2) "Softmax
outputs are calibrated probabilities of being correct." — expose: they are a normalized $\exp$
of scores, not empirical frequencies; a net can be $99\%$ softmax-confident and wrong (flag
calibration/temperature as deferred). (3) "Cross-entropy and MSE are interchangeable error
measures." — expose: on the confident-wrong case CE gives a large gradient, softmax+MSE a
vanishing one; the pairing is not cosmetic.

**Precision targets.** $\mathrm{softmax}(2,1,0.1)\approx(0.659,0.242,0.099)$ (exact to 3 dp).
$\mathrm{CE}$ for true class $0=0.417$ nats (exact). Shift-invariance $\mathrm{softmax}(z+c
\mathbf1)=\mathrm{softmax}(z)$ (exact identity, derived). Confident-wrong $\mathrm{CE}=
-\log(0.007)\approx4.96$.

**Citations to land.** Softmax / multinomial logistic regression and $\mathrm{CE}=$ negative
log-likelihood — Bishop, *PRML* (2006), §4.3.4. The softmax+MSE saturation vs softmax+CE —
Goodfellow, Bengio & Courville, *Deep Learning* (2016), §6.2.2 (load-bearing: the explicit
argument that squared error on softmax outputs saturates, motivating CE). Map to `sources.md`
[8].

**Curriculum cut.** No chain-rule derivation of the softmax–CE gradient (Lesson 06/08 — here
state and verify numerically), no temperature scaling/calibration beyond a one-line flag, no
label smoothing, no $\mathrm{KL}=\mathrm{CE}-\text{entropy}$ decomposition beyond a one-line
tease. One primitive: shift-invariance + CE-as-NLL.

**Exit check.** On a blank page: compute $\mathrm{softmax}(1,0,0)$ and $\mathrm{softmax}(1001,
1000,1000)$ and explain why they are equal; compute $\mathrm{CE}$ for the true class when
$q_{\text{true}}=0.5$; and state in one sentence why logit magnitude is not confidence and what
"subtract the max" is for. (Feeds `socratic-examiner`.)

**Transfer challenge seed.** Elo / the Bradley–Terry model: win probability $P(i\text{ beats }j)
=\sigma(r_i-r_j)$ depends only on rating *differences*, so adding $100$ to everyone's Elo
changes no prediction — the same additive gauge freedom as softmax shift-invariance. Have the
learner identify the "subtract the max" analogue for ratings.

**Forward hook.** Lesson 06 introduces the derivative and the gradient — the tool that will let
us *minimize* this cross-entropy by nudging logits, and that reveals why the softmax–CE gradient
is exactly $p-y$ (this lesson's deferred $\le0.1\%$ gem).

**Estimated read+work time.** ~55 min.
