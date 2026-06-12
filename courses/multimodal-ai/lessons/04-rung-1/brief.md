> Teaching brief for ultimate-teacher. Read this fully, then write lesson.md. Follow the
> load-bearing primitive, running example, misconceptions, precision targets, and
> curriculum cut exactly. Dollar math only.

### Lesson 04 — Expectation: why your loss secretly outputs an average (Rung 1: Mathematical & Programming Foundations)

**Promise (one sentence).** The learner can read a model's output as a distribution, compute
expectation and variance, *prove* that the mean is the constant that minimizes squared error,
and predict that any MSE-trained model returns the conditional mean — so on a target with two
very different right answers it produces a blur that may be no valid answer at all.

**Floor (what the learner already holds).** "A probability distribution has non-negative masses
that sum to 1, and the expectation $\mathbb{E}[X]=\sum_x x\,p(x)$ is the weighted average."
Every intro-stats course teaches this. The lesson must spring from it, not stop here.

**Rarity map (the gems).**
- *Gem ($\le 1\%$):* **The mean is forced, not chosen.** $\mathbb{E}[(X-c)^2]=\mathrm{Var}(X)
  +(c-\mathbb{E}[X])^2$, so over all constants $c$ the squared error is minimized *exactly* at
  $c=\mathbb{E}[X]$. Reframing: "the average" is not a summary statistic you pick for
  convenience — it is the unique L2-optimal point estimate, dragged out by the loss.
- *Gem ($\le 0.1\%$):* **MSE training outputs the conditional mean, which is why it blurs.**
  A network trained with squared error learns $\mathbb{E}[Y\mid x]$; when the true $Y\mid x$ is
  multimodal (say equally $2$ or $8$), the optimal prediction is $5$ — a value that never
  occurs. Reframing: the blur of MSE next-frame video predictors is not under-capacity, it is
  the loss returning the average of all plausible futures. Different losses recover different
  statistics ($L_1\to$ median, $0$–$1\to$ mode), which is *why* generative/sampling models exist.

**Load-bearing primitive.** $\mathbb{E}[(X-c)^2]=\mathrm{Var}(X)+(c-\mathbb{E}[X])^2$; since
$\mathrm{Var}(X)$ does not depend on $c$, the minimizer is $c^\star=\mathbb{E}[X]$. Force this by
*completing the square* on $\mathbb{E}[X^2]-2c\,\mathbb{E}[X]+c^2$ — no calculus needed — so the
learner sees the mean fall out of the algebra, not a rule.

**Calibration.** Learner commands (Lessons 01–03): vectors, the dot product, $\sum$ notation,
functions, basic algebra. Adds exactly one rung: the *random variable* and its distribution
(pmf), expectation as $\sum_x x\,p(x)$, variance as $\mathbb{E}[(X-\mu)^2]$, and the
variance-decomposition identity. Expand the completing-the-square step fully. No continuous
densities/integrals (one-line mention only), no KL/entropy yet. Taught at L2.

**Prerequisite primitives.** Lesson 01's $\sum$ notation; the conceptual hook that "next lesson
the model's raw scores *become* the distribution $p$ we are taking expectations over." No heavy
dependency — this is the probability on-ramp.

**Running example.** (1) A 3-class classifier outputs $p=(0.2,0.5,0.3)$ over classes
$\{0,1,2\}$: $\mathbb{E}[\text{class}]=0(0.2)+1(0.5)+2(0.3)=1.1$. (2) A regression target where
$Y\mid x$ is equally likely $2$ or $8$: $\mathbb{E}[Y\mid x]=5$, $\mathrm{Var}=9$, and $5$ is
*never observed*. Thread both — the second carries the gem.

**Three regimes to work.** (a) healthy: a unimodal target clustered near $5$ — the mean is a
sensible prediction. (b) stressed: the bimodal $\{2,8\}$ target — MSE predicts $5$, which is
always wrong, exposing mean-as-prediction. (c) counter: "the model just needs more
capacity/training to stop predicting $5$" — show the *optimal* MSE predictor is provably $5$;
no architecture fixes it, because the loss, not the model, chose the blur. Breaks "bigger model
fixes blur."

**Black boxes to open.** "Expectation" $\to\sum_x x\,p(x)$, computed by hand on $p$. "Variance"
$\to\mathbb{E}[(X-\mu)^2]$, computed for $\{2,8\}$: $\mu=5$, $\mathrm{Var}=9$, std $=3$. "The
identity" $\to$ expand $\mathbb{E}[(X-c)^2]=\mathbb{E}[X^2]-2c\,\mathbb{E}[X]+c^2$ and complete
the square to $\mathrm{Var}(X)+(c-\mathbb{E}[X])^2$.

**Expected misconceptions (2–3).** (1) "Expectation is the most likely value." — expose: for
$\{2,8\}$ equal-probability, $\mathbb{E}=5$ has probability $0$; mean $\ne$ mode. (2) "MSE just
measures error; it doesn't bias the prediction toward anything." — expose: its minimizer is
*defined* to be the mean, so it actively pulls the prediction to the average of all valid
answers. (3) "Probabilities and the values they weight are the same thing." — expose: $p(x)$ are
weights, $x$ are values; expectation multiplies them — confusing the two breaks the units.

**Precision targets.** $\mathbb{E}[\text{class}]=1.1$ (exact). $\mathrm{Var}(\{2,8\}\text{
uniform})=9$, std $=3$ (exact). The identity $\mathbb{E}[(X-c)^2]=\mathrm{Var}(X)+(c-
\mathbb{E}[X])^2$ with minimizer $c^\star=\mathbb{E}[X]$ (exact, derived).

**Citations to land.** Mean as the L2-optimal estimate / regression targets the conditional
mean — Bishop, *PRML* (2006), §1.5.5. The blur-of-MSE-on-multimodal-futures motivation —
Mathieu, Couprie & LeCun (2016), *Deep Multi-Scale Video Prediction Beyond Mean Square Error*
(load-bearing: it is the canonical statement that squared-error video prediction blurs because
it averages modes). Map both to `sources.md` (Bishop is adjacent to [2]/[8]).

**Curriculum cut.** No continuous distributions or integrals, no entropy/KL (one-line tease that
"next lesson measures distance between distributions"), no Bayes, no maximum-likelihood
formalism (Lesson 05). Just discrete distribution, expectation, variance, and mean-as-L2-optimum.

**Exit check.** On a blank page: given $p=(0.2,0.5,0.3)$ compute $\mathbb{E}$ and $\mathrm{Var}$;
prove $\mathbb{E}[(X-c)^2]$ is minimized at $c=\mathbb{E}[X]$ by completing the square; and state
in one sentence why an MSE-trained model predicts a blur when the true answer is one of two very
different values. (Feeds `socratic-examiner`.)

**Transfer challenge seed.** Forecasting tomorrow's asset price with a squared-error model
returns the *mean* of the outcome distribution — useless when the distribution is bimodal
(crash vs rally), the prediction lands in a no-man's-land neither outcome occupies. Have the
learner map "mode collapse to the mean" from pixels to prices.

**Forward hook.** Lesson 05 takes the model's raw scores and turns them into the distribution
$p$ we just took expectations over (softmax), then measures the gap between predicted $p$ and
the truth (cross-entropy) — and cross-entropy on a one-hot target is the negative
log-likelihood, the probabilistic twin of this lesson's squared-error story.

**Estimated read+work time.** ~50 min.
