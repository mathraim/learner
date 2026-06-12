> Teaching brief for ultimate-teacher. Read this fully, then write lesson.md. Follow the
> load-bearing primitive, running example, misconceptions, precision targets, and
> curriculum cut exactly. Dollar math only.

### Lesson 06 — The gradient: steepest descent is a choice of ruler (Rung 1: Mathematical & Programming Foundations)

**Promise (one sentence).** The learner can compute partial derivatives and the gradient,
*prove* via Cauchy–Schwarz that $\nabla f$ is the steepest-ascent direction, and explain the
non-obvious catch: "steepest" is defined relative to a chosen ruler (inner product), so changing
that ruler gives a different descent direction — the idea behind preconditioning, Newton's
method, and Adam.

**Floor (what the learner already holds).** "The derivative is a slope; the gradient $\nabla f$
is the vector of partial derivatives and points toward steepest increase, so $-\nabla f$ goes
downhill." Every calculus/ML intro says this. The lesson must not stop at the slogan.

**Rarity map (the gems).**
- *Gem ($\le 1\%$):* **Steepest ascent is a corollary of the dot product.** Among all
  unit-length directions $u$, the directional derivative $\nabla f\cdot u$ is maximized when
  $u\parallel\nabla f$ — this is Cauchy–Schwarz (Lesson 02). So "the gradient is the steepest
  direction" is *derived*, not definitional.
- *Gem ($\le 0.1\%$):* **"Steepest" is not basis-free — it depends on the metric.** "Unit
  length" is defined by an inner product; under a metric $M$ the steepest-descent direction is
  $-M^{-1}\nabla f$, not $-\nabla f$. Reframing: the plain gradient silently assumes the
  Euclidean ruler; changing the ruler *is* preconditioning, *is* Newton's method ($M=$ Hessian),
  *is* the natural gradient ($M=$ Fisher), and is what Adam approximates with a diagonal $M$.
  Predicts: feature rescaling changes SGD's path but not Newton's, and Adam helps precisely on
  badly-scaled losses (seeds Rung 2's optimizer lesson).

**Load-bearing primitive.** Define $\nabla f$ by the first-order expansion $f(x+\epsilon u)
\approx f(x)+\epsilon\,\nabla f\cdot u$; the fastest-increase direction maximizes $\nabla f\cdot
u$ over $\lVert u\rVert=1$, which by Cauchy–Schwarz ($|a\cdot b|\le\lVert a\rVert\lVert b\rVert$,
equality iff parallel — Lesson 02) is $u^\star=\nabla f/\lVert\nabla f\rVert$. But $\lVert
u\rVert=1$ is set by the chosen inner product, so the steepest direction is metric-dependent.
Force the Cauchy–Schwarz step explicitly.

**Calibration.** Learner commands (Lessons 02, 05): the dot product as alignment and the
Cauchy–Schwarz bound (Lesson 02 — the hinge), the cross-entropy loss as a function of parameters
(Lesson 05). Adds: partial derivative (slope holding other coordinates fixed), the gradient
vector, the directional derivative $\nabla f\cdot u$, the first-order Taylor expansion, and the
metric-dependence reframing. Single-variable slopes ($x^2,\log,\exp$) at the "rule" level only.
Calibration is now rising toward L3 — say so. No multivariable machinery beyond partials.

**Prerequisite primitives.** Lesson 02 (dot product + Cauchy–Schwarz — reactivate in the first
paragraph; this lesson is its payoff); Lesson 05 (the CE loss surface we want to descend); Lesson
03 (the parameters $W$ we will eventually differentiate — foreshadow).

**Running example.** The anisotropic bowl $f(x,y)=x^2+10y^2$ at the point $(1,1)$: $\nabla f=
(2x,20y)=(2,20)$. Euclidean steepest descent points along $-(2,20)$ (mostly down the $y$-axis),
which does *not* aim at the minimum $(0,0)$. With the metric $M=\mathrm{diag}(2,20)$, the
preconditioned step $-M^{-1}\nabla f=-(1,1)$ points straight at $(0,0)$. Also a 1-D check:
$g(\theta)=(\theta-3)^2$, $g'(\theta)=2(\theta-3)$, slope at $\theta=0$ is $-6$.

**Three regimes to work.** (a) healthy: the round bowl $x^2+y^2$, $\nabla=(2,2)$ at $(1,1)$ —
Euclidean steepest descent points straight at the minimum. (b) stressed: the anisotropic
$x^2+10y^2$ — the gradient $(2,20)$ overweights $y$, so equal step sizes zig-zag and force a
tiny learning rate (ill-conditioning). (c) counter: "just normalize the gradient and it'll point
at the minimum" — show the *normalized* Euclidean gradient still misses $(0,0)$ on the
anisotropic bowl, while the $M$-metric step hits it; breaks "$-\nabla f$ always aims at the
minimum."

**Black boxes to open.** "Partial derivative" $\to$ slope holding other coordinates fixed;
compute $\partial_x(x^2+10y^2)=2x$. "Directional derivative" $\to\nabla f\cdot u$, reduce to the
dot product. "Cauchy–Schwarz step" $\to$ reuse Lesson 02's bound; equality iff $u\parallel
\nabla f$. "First-order Taylor" $\to$ the tangent-plane linear approximation.

**Expected misconceptions (2–3).** (1) "$-\nabla f$ points straight at the minimum." — expose
with the anisotropic bowl: it points toward steepest *local* Euclidean decrease, not toward the
minimizer, unless the bowl is round. (2) "The gradient is the steepest direction, no assumptions
attached." — expose: steepest only w.r.t. the Euclidean unit ball; change the ruler and the
steepest direction changes (preconditioning). (3) "A partial derivative requires the other
variables to be held constant *in the data*." — expose: it is a mathematical operation holding
coordinates fixed, not a claim about the dataset.

**Precision targets.** $\nabla(x^2+10y^2)=(2x,20y)$, at $(1,1)$ equals $(2,20)$ (exact).
Cauchy–Schwarz: $\nabla f\cdot u\le\lVert\nabla f\rVert$ with equality iff $u\parallel\nabla f$
(exact, named). Preconditioned step with $M=\mathrm{diag}(2,20)$ gives $-M^{-1}\nabla f=-(1,1)$
(exact). 1-D $g'(0)=-6$.

**Citations to land.** Directional derivative maximized along the gradient via Cauchy–Schwarz —
standard multivariable calculus (Deisenroth et al., *MML*, Ch 5 — `sources.md` [2]).
Metric-dependence of steepest descent / the natural gradient — Amari (1998), *Natural Gradient
Works Efficiently in Learning* (load-bearing: the rigorous statement that the steepest direction
depends on the chosen metric/Fisher information — the seed of Rung 2's Adam).

**Curriculum cut.** No chain rule / backprop (Lesson 08), no gradient-descent *iteration* or
step-size dynamics (Lesson 07 — here we find only the descent *direction*, not the update loop),
no Hessian machinery beyond naming Newton as the $M=$ Hessian case, no proof of Cauchy–Schwarz
(cite Lesson 02). One primitive: the gradient is the steepest direction *in a chosen metric*.

**Exit check.** On a blank page: for $f(x,y)=x^2+10y^2$, compute $\nabla f$ at $(2,1)$, give the
Euclidean steepest-descent direction, and explain in one sentence why it does not point at the
minimum $(0,0)$. Separately, state (via Cauchy–Schwarz) why $\nabla f$ is the Euclidean
steepest-ascent direction, and name one algorithm that changes the metric. (Feeds
`socratic-examiner`.)

**Transfer challenge seed.** Descending a hillside in snowshoes that make north–south steps
"cost" more than east–west steps: the steepest *cheap* descent is no longer the steepest
geometric descent — the same metric-dependence. Have the learner write what the matrix $M$ is in
the snowshoe analogy.

**Forward hook.** Lesson 07 turns this descent *direction* into the iterative *update*
$\theta\leftarrow\theta-\eta\nabla L$, where the step size $\eta$ collides with exactly the
ill-conditioning $(2,20)$ seen here — too-large $\eta$ first explodes along the steep
$y$-direction.

**Estimated read+work time.** ~60 min.
