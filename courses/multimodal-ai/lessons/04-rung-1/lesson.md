# Lesson 04 — Expectation: why your loss secretly outputs an average

In Lesson 03 you built a two-layer ReLU net and proved what it *can* express, then I drew a hard wall: "can represent" is not "can learn." This lesson and the next four start tearing down that wall — but before a network can learn, you have to tell it what "wrong" means, and that is a number called the **loss**. The single most-used loss in all of machine learning is mean squared error, $\mathrm{MSE} = \tfrac{1}{N}\sum_n (y_n - \hat y_n)^2$ — the average squared gap between prediction and target. It looks like the most innocent object in the field: just "how far off are you, squared, on average." Everyone who has touched regression "knows" it.

So here is the tension the whole lesson exists to resolve, and it is invisible from that floor. A model trained with squared error is not neutrally measuring its errors. It is being **forced to output a specific statistic of the data** — and on a target where two very different answers are both correct, that statistic is a value that is *itself never correct*. Commit to a prediction before reading on, because this is a commit-then-reveal: suppose you train a perfect, infinite-capacity network with MSE to predict a quantity $Y$ that, for a given input $x$, is equally likely to be $2$ or $8$ (think: "what is the next frame" when a ball could bounce left or right). What single number does the optimal model output? Write down your answer — most people write "$2$ or $8$, whichever is more likely," or "it depends." Hold it.

The answer is $5$. Not "sometimes $5$." *Always exactly $5$*, a value that occurs with probability zero, and **no amount of capacity, data, or training time changes this** — because the loss, not the model, chose it. By the end of this lesson you will be able to *prove* that on a blank page in four lines of algebra with no calculus, predict it for any target, and recognize it on sight as the reason MSE-trained video predictors output a gray blur. That blur is not a bug, not under-capacity, not too little training. It is squared error doing exactly what it is mathematically defined to do: returning the average of all the right answers, even when the average is wrong.

## The objects: random variable, distribution, expectation

One layer of vocabulary, taught as machinery you can compute, not jargon. A **random variable** $X$ is a quantity whose value is uncertain, described by a **probability distribution**: for a discrete $X$, a list of the values it can take and a **probability mass** $p(x) \ge 0$ on each, with $\sum_x p(x) = 1$. You already hold this much. Build directly on it.

The **expectation** (or mean) $\mathbb{E}[X]$ is the probability-weighted average of the values:

$$ \mathbb{E}[X] = \sum_x x\, p(x). $$

Open this box on the running example, no symbols left abstract. A 3-class classifier outputs $p = (0.2, 0.5, 0.3)$ over the classes $\{0, 1, 2\}$. Then

$$ \mathbb{E}[\text{class}] = 0\cdot(0.2) + 1\cdot(0.5) + 2\cdot(0.3) = 0 + 0.5 + 0.6 = 1.1. $$

Pause on this number, because it already plants a seed: $\mathbb{E}[\text{class}] = 1.1$, and there is **no class $1.1$**. The expectation is a value the variable can never take. Keep that — it is the gem in miniature.

Here is the load-bearing distinction, and misconception number three in its own voice: *"the probabilities and the values are kind of the same thing — they're all just numbers in the distribution."* They are not, and confusing them breaks the arithmetic. In $\sum_x x\,p(x)$, the $x$ are **values** (carrying the units of the thing — pixels, dollars, class index) and the $p(x)$ are **weights** (unitless, summing to $1$). Expectation *multiplies a value by its weight and sums*. If you swap them — average the probabilities, or weight by values — the units are wrong and the answer is nonsense. The expectation has the units of $X$; a probability has no units. The diagnostic for this slip: if your "expected dollars" comes out unitless, or your probabilities don't sum to $1$, you have mixed the two columns.

An **embodied anchor** that will carry you a long way: $\mathbb{E}[X]$ is the **center of mass** of the distribution. Place a weight $p(x)$ at position $x$ on a ruler; the expectation is the point where the ruler balances. For $p=(0.2,0.5,0.3)$ on $\{0,1,2\}$ it balances at $1.1$, pulled right of $1$ by the $0.3$ mass at $2$. The anchor is excellent — until its breakpoint, which is *also the gem*: a balance point can sit where there is no weight at all. Two equal weights at $2$ and $8$ balance at $5$, on bare ruler. The instant you read the balance point as "a typical value the system produces," the anchor lies to you. Use it for *where the mean sits*; drop it the moment you want to know *what values actually occur*.

The companion object is **variance**, the expected squared distance from the mean — how spread out the mass is. With $\mu = \mathbb{E}[X]$,

$$ \mathrm{Var}(X) = \mathbb{E}[(X-\mu)^2] = \sum_x (x-\mu)^2\, p(x). $$

Open it on the bimodal target $Y \in \{2, 8\}$, each with probability $\tfrac12$. First $\mu = 2\cdot\tfrac12 + 8\cdot\tfrac12 = 5$. Then

$$ \mathrm{Var}(Y) = (2-5)^2\cdot\tfrac12 + (8-5)^2\cdot\tfrac12 = 9\cdot\tfrac12 + 9\cdot\tfrac12 = 9, $$

so the standard deviation is $\sqrt{9} = 3$. There is one algebraic identity we will lean on hard, worth deriving once so you never memorize it: expanding the square,

$$ \mathrm{Var}(X) = \mathbb{E}[(X-\mu)^2] = \mathbb{E}[X^2 - 2\mu X + \mu^2] = \mathbb{E}[X^2] - 2\mu\,\mathbb{E}[X] + \mu^2 = \mathbb{E}[X^2] - \mu^2, $$

using $\mathbb{E}[X]=\mu$ and that the expectation of a sum is the sum of expectations (it distributes, because $\sum_x(\cdot)\,p(x)$ does). So **variance = mean of the square minus square of the mean.** Sanity check it on $\{2,8\}$: $\mathbb{E}[Y^2] = 4\cdot\tfrac12 + 64\cdot\tfrac12 = 34$, and $34 - 5^2 = 34 - 25 = 9$. ✓ — matches the direct computation, as it must.

## Forced derivation 1: the mean falls out of squared error — complete the square

Now the heart of the lesson. We do not assert "the mean minimizes squared error." We drag the mean out of the algebra, on the page, and watch it appear with nowhere else to go.

Set the problem precisely. You must commit to a *single constant* $c$ as your one-number prediction for the random $X$, and you will be scored by the expected squared error $\mathbb{E}[(X-c)^2]$. Which $c$ is best? Expand the square inside the expectation, treating $c$ as a fixed number:

$$ \mathbb{E}[(X-c)^2] = \mathbb{E}[X^2 - 2cX + c^2] = \mathbb{E}[X^2] - 2c\,\mathbb{E}[X] + c^2. $$

This is a quadratic in $c$. Write $\mu = \mathbb{E}[X]$ and **complete the square** in $c$ — the same move you would make on $c^2 - 2\mu c + (\text{const})$, no calculus required:

$$ c^2 - 2\mu c + \mathbb{E}[X^2] = \big(c - \mu\big)^2 - \mu^2 + \mathbb{E}[X^2]. $$

The leftover $\mathbb{E}[X^2] - \mu^2$ is exactly $\mathrm{Var}(X)$ from the identity above. So:

$$ \boxed{\;\mathbb{E}[(X-c)^2] = \mathrm{Var}(X) + \big(c - \mathbb{E}[X]\big)^2.\;} $$

Read this boxed identity like a verdict. The first term, $\mathrm{Var}(X)$, **does not contain $c$ at all** — it is a fixed floor you cannot lower no matter what you predict. The second term, $(c - \mathbb{E}[X])^2$, is a square, so it is $\ge 0$ and equals $0$ **only** when $c = \mathbb{E}[X]$. Therefore the expected squared error is minimized at exactly one point,

$$ c^\star = \mathbb{E}[X], $$

and the smallest achievable error is the irreducible $\mathrm{Var}(X)$ — the spread you can never squeeze out with a single number. The mean was not chosen for convenience or tradition. It is the **unique minimizer of expected squared error**, forced into existence by the shape of the loss.

This is the first gem, the one most people who can compute a mean do not hold: **the average is not a summary statistic you pick — it is what squared error *demands*.** Reframed as the sentence to keep forever: *what you thought was "the mean, a reasonable description of the data" is actually a shadow of the loss function — it is the $L_2$-optimal point estimate, and any time you minimize squared error you are, whether you meant to or not, computing an average.* On $\{2,8\}$ this says the best constant under MSE is $5$, with residual error exactly $\mathrm{Var} = 9$ — and we proved it, we did not observe it.

## The same fact as a right angle: the second representation

The boxed identity has a second face, and a world-class practitioner flips between them without thinking. The algebraic face we just derived reveals *which $c$ wins and by how much*. The geometric face reveals *why it had to be a clean split into two terms with no cross-term*.

Think of random variables as vectors and $\mathbb{E}[UV]$ as their inner product, so $\sqrt{\mathbb{E}[Z^2]}$ is a "length." Decompose $X - c = (X - \mu) + (\mu - c)$: the first piece is the random fluctuation about the mean, the second is a constant. Their inner product is

$$ \mathbb{E}\big[(X-\mu)(\mu - c)\big] = (\mu - c)\,\mathbb{E}[X - \mu] = (\mu - c)\cdot 0 = 0, $$

because $\mathbb{E}[X-\mu] = \mu - \mu = 0$. The two pieces are **orthogonal**. So by the Pythagorean theorem, the squared length of the sum is the sum of squared lengths:

$$ \underbrace{\mathbb{E}[(X-c)^2]}_{\text{hypotenuse}^2} = \underbrace{\mathbb{E}[(X-\mu)^2]}_{\text{Var}(X)} + \underbrace{(\mu - c)^2}_{\text{leg}^2}. $$

The variance decomposition *is Pythagoras*. The mean $\mu$ is the **orthogonal projection** of $X$ onto the (one-dimensional) space of constants; the residual $X - \mu$ is the part of $X$ no constant can reach, and its length is the standard deviation. This is what the algebra was hiding: minimizing squared error is *projecting onto the space of allowed predictions*, and the minimum error is the length of what's left over. You will meet this exact picture again as "least squares is projection" in linear regression, and as the orthogonality principle in signal processing — same right angle, every time. (Plant: hold "loss minimization = projection," because Lesson 05's cross-entropy will turn out to be a *different* projection, under a different geometry — the same move you saw in Lesson 06's preview that "steepest" depends on the ruler.)

## Forced derivation 2: a trained network outputs the conditional mean

The constant case was a warm-up. A real model does not predict one number for everything; it predicts $f(x)$, a number that depends on the input $x$. The target $Y$ is random *given* $x$ — for a fixed video frame and motion, the next frame still has several plausible continuations — so we minimize the expected squared error over the joint distribution:

$$ \mathbb{E}_{X,Y}\big[(Y - f(X))^2\big]. $$

Here is the move that turns the warm-up into the whole result. Split the expectation by conditioning on the input first (the *law of total expectation*, which just says "average over $x$ of the average-given-$x$"):

$$ \mathbb{E}_{X,Y}\big[(Y - f(X))^2\big] = \mathbb{E}_X\Big[\; \mathbb{E}_{Y}\big[(Y - f(x))^2 \mid X = x\big] \;\Big]. $$

Now look at the inner expectation for one fixed $x$. The quantity $f(x)$ is, for that $x$, *just a constant* — call it $c_x$ — and the inner term is $\mathbb{E}[(Y - c_x)^2 \mid X=x]$, which is **literally the problem we just solved**, with $Y\mid x$ playing the role of $X$. By Forced Derivation 1, it is minimized at

$$ c_x^\star = \mathbb{E}[Y \mid X = x]. $$

Each input $x$ is an independent copy of the constant problem, and the best constant for each is the conditional mean. Stitch them back together: the function that minimizes expected squared error is

$$ \boxed{\;f^\star(x) = \mathbb{E}[Y \mid X = x],\;} $$

the **conditional mean** — the average of all the targets that go with that input. This is the second gem, at the $\le 0.1\%$ tier, and it is the one that changes how you read every regression result you will ever see: *a network trained to convergence with squared error is not learning "the answer" — it is computing, at each input, the mean of all the answers consistent with that input.* When the answers cluster, the mean is one of them and all is well. When they split, the mean is the blur. (Bishop, *PRML*, 2006, §1.5.5 states exactly this — the regression function that minimizes expected squared loss is the conditional expectation $\mathbb{E}[Y\mid x]$; established, and the formal anchor for everything in this section.)

## Three regimes, worked

**(a) Healthy — unimodal target.** Suppose for input $x$ the target $Y$ clusters tightly: it is $4$, $5$, or $6$ with probabilities $0.25, 0.5, 0.25$. Then $\mathbb{E}[Y\mid x] = 4(0.25)+5(0.5)+6(0.25) = 5$, and $5$ *is* a value that occurs, indeed the most common one. The optimal MSE prediction $5$ is an excellent answer. The variance floor is $(1)^2(0.25)+(0)(0.5)+(1)^2(0.25) = 0.5$, small. Here MSE is exactly the right tool and you would never notice the trap. This is why the failure is so insidious — on the data most people test on, the mean is fine.

**(b) Stressed — bimodal target.** Now the $\{2, 8\}$ target, each with probability $\tfrac12$. The optimal prediction is $\mathbb{E}[Y\mid x] = 5$, residual error $\mathrm{Var} = 9$. But $5$ never occurs: every single time, the truth is $2$ or $8$, and the model says $5$, missing by $3$ on every example. The prediction lives in the empty valley *between* the two modes. If $Y$ were the brightness of a pixel that is either dark ($2$) or bright ($8$) depending on which way an object moved, the MSE-optimal predictor paints it medium-gray — the blur — forever.

**(c) Counter — "just add capacity / train longer."** The natural rescue, and it is dead on arrival. *"The model predicts $5$ because it's underpowered or undertrained; a bigger network, or more epochs, will learn to commit to $2$ or $8$."* Trace it against the boxed result. We did not assume anything about the model's size — we found the minimizer over **all functions** $f$, the best any architecture could ever do. The conditional mean $5$ is the *global optimum of the objective*. A bigger network does not get a different optimum; it gets *closer* to the same $5$. More training drives the prediction *toward* $5$, not away. The blur is not the model failing to reach the objective — it is the model **succeeding** at an objective whose answer is a blur. This is the misconception "bigger model fixes blur" killed at the root: you cannot fix with capacity a problem caused by the loss. The only fixes are (i) change the loss, or (ii) let the model output a *distribution* and sample from it instead of emitting one number — which is precisely why generative models exist.

## The general law: different losses recover different statistics

Step back and ask what made $5$ appear. It was the *square*. The square punishes a large error far more than two medium ones ($10^2 = 100$ versus $5^2 + 5^2 = 50$), so it begs you to sit in the middle and avoid any big miss — and the middle is the mean. Change the penalty and you change which statistic the loss drags out:

- **Squared error $(y - \hat y)^2 \Rightarrow$ the mean.** (Just proved.) Minimizer at each $x$: $\mathbb{E}[Y\mid x]$.
- **Absolute error $|y - \hat y| \Rightarrow$ the median.** The $L_1$ loss is minimized by the value with half the mass on each side. On $\{2, 8\}$ uniform, *any* value in $[2, 8]$ is an $L_1$-minimizer, and the model can sit at $2$ or $8$ — it no longer pays extra for committing. This is the standard fact that $L_1$ regression targets the conditional median (established; e.g. Bishop §1.5.5 notes the loss determines the recovered statistic).
- **Zero-one loss ($1$ if wrong, $0$ if exactly right) $\Rightarrow$ the mode.** It only cares about being exactly right, so it picks the single most probable value — on $\{2,8\}$, either mode, never the gap.

This is the deeper gem behind the blur: **the loss is a choice of which summary of the answer-distribution you will recover**, and "predict the mean / median / mode" is a decision you make *when you pick the loss*, usually without realizing you made it. Reframed: $\mathrm{MSE}$, $L_1$, and cross-entropy are not interchangeable "ways to measure error" — each is a question with a different answer, and the model dutifully answers the one you asked. The famous result that motivates the entire field of generative video prediction — Mathieu, Couprie & LeCun (2016), *Deep Multi-Scale Video Prediction Beyond Mean Square Error* (load-bearing here, established) — is exactly this point made on pixels: squared-error next-frame predictors blur because they output the per-pixel average of all plausible futures, and the paper's fix (an adversarial term that rewards committing to *one* sharp plausible future) is a way to stop asking for the mean. The title says it: *beyond* mean square error.

## Misconception archaeology

**"Expectation is the most likely value."** This is the most common slip and it has a partial truth: for a symmetric, single-peaked distribution (a bell curve, a fair die's not — actually a single peak like $4,5,6$ above), the mean, median, and mode coincide, so the belief is *right in that regime* and never gets corrected. It breaks the instant the distribution is multimodal or skewed: on $\{2,8\}$ uniform, $\mathbb{E}=5$ has probability **zero** — it is the *least* likely value, tied with every other non-occurring number. Mean $\ne$ mode. The residue under load: someone holding this belief will look at an MSE model outputting $5$ and conclude "the model thinks $5$ is most likely," when the model thinks no such thing — it is reporting a balance point, not a vote. Diagnostic: ask "does the predicted value ever actually occur in the data?" If not, you are looking at a mean, not a mode.

**"MSE just measures how wrong you are; it doesn't bias the prediction toward anything."** The partial truth: MSE *is* a measure of wrongness. But measuring is never neutral — *what you minimize, you become.* The boxed identity shows the minimizer is *defined* to be the mean, so training under MSE actively pulls the prediction to the average of all valid answers. It has a built-in preference and that preference is "be central, avoid large misses." The residue: people pick MSE as the "default, assumption-free" loss and are baffled when their model regresses to bland, average outputs — they imported an assumption (predict the mean) they didn't know they were importing. Diagnostic: blurry, washed-out, "averaged-looking" outputs on a task with genuine ambiguity are the fingerprint of MSE's mean-seeking.

**"Probabilities and the values they weight are the same kind of thing."** Covered above — the $x$ are values with units, the $p(x)$ are unitless weights, expectation multiplies them. The residue: confusing the two produces "expected values" with wrong units or distributions that don't normalize, and silently breaks any downstream calculation. Diagnostic: check units and check $\sum p = 1$.

## Failure modes you can diagnose from one symptom

Because this lesson is about what the *loss* produces, its failures show up as characteristic artifacts you can read off an output without instrumenting the model.

- **The gray blur (regression to the mean).** Symptom: an MSE-trained predictor on an ambiguous target — next video frame, image colorization, super-resolution — outputs a smooth, desaturated average that looks "safe" and lifeless, never committing to detail. Signature: the blur sits *between* the plausible sharp outputs, exactly where no real sample lives. First check: is the target genuinely multimodal given the input? If yes, this is the conditional mean, not under-capacity — do not reach for a bigger model; change the loss or make the output stochastic.
- **The impossible average.** Symptom: a regression model outputs values that never appear in the training data (a "class $1.1$," a steering angle of $0$ when the road only ever forks left or right). Signature: predictions cluster in the gaps of a multimodal target distribution. First check: histogram the targets for similar inputs; if they are bimodal and the prediction lands in the trough, you are watching $\mathbb{E}[Y\mid x]$.
- **The vanishing-improvement trap.** Symptom: validation loss plateaus well above zero and more epochs / parameters barely move it. Signature: the residual error sits near the conditional variance $\mathbb{E}_x[\mathrm{Var}(Y\mid x)]$ — the irreducible floor from the boxed identity. First check: estimate that floor from the data spread; if your loss is near it, the model is *done* — the remaining error is intrinsic ambiguity, and chasing it with capacity is wasted compute. (Knowing this stops the most common slow-PhD failure: grinding GPU-months against a noise floor.)

## Genealogy: why the field defaults to the mean

The mean-returning behavior is not a law of nature; it is a contingent inheritance. Legendre (1805) and Gauss (1809) introduced **least squares** to fit astronomical orbits, and Gauss justified the squared penalty by showing it is the optimal estimator *when the errors are Gaussian* — the squared error in the loss is the negative log of a Gaussian density (a fact you will re-derive next lesson as "MSE is Gaussian maximum likelihood"; see Goodfellow, Bengio & Courville, 2016, §5.5, established). The square was chosen partly because it made the calculus clean (a unique minimum, linear normal equations) and partly because Gaussian errors were a reasonable model for measurement noise on a single well-defined quantity — a *unimodal* situation, regime (a), where the mean is genuinely the right answer. The field then carried squared error forward by default for a century and a half, into problems — predicting the next video frame, the next action, the next sentence's meaning — where the target is sharply **multimodal** and the inherited assumption silently fails. Francis Galton (1886) even named the visible symptom "regression toward mediocrity" (now "regression to the mean") while studying heights, not realizing it was the same mathematical pull. The blur in a 2016 video model is Gauss's 1809 modeling assumption, still load-bearing, finally cracking under data it was never meant to fit.

## Where the certainty stops, and the line we are not crossing

The explicit uncertainty, at the live edge: *we know MSE returns the conditional mean and therefore blurs; we do not have a settled answer for what to do instead on high-dimensional multimodal targets.* The camps are real and competing — adversarial losses (the Mathieu et al. direction), mixture-density networks that output an explicit multi-peaked distribution, autoregressive models that factor the joint into committed steps, and diffusion models that turn generation into iterated denoising (Rung 5). Each "escapes the mean" differently and each has failure modes; which is right depends on the modality and the structure of the ambiguity, and as of recent literature this is an active research front, not a solved menu. Diffusion currently dominates for images and video, but that is an empirical lead, not a theorem — mark it as the field's working bet, not consensus.

The curriculum cut, stated so two questions stay separate. This lesson lives entirely in **discrete distributions, expectation, variance, and the mean-as-$L_2$-optimum**. We did *not* touch continuous densities or integrals (the sums become integrals; the conditional-mean result is identical, one line of measure theory we are skipping). We did *not* introduce **entropy or KL divergence** — the tools for measuring the *distance between two distributions* rather than the spread of one — that is the very next move: Lesson 05 takes a model's raw scores, turns them into a distribution $p$ with the softmax, and measures the gap to the truth with cross-entropy. And we did *not* do maximum likelihood formally (Lesson 05) or Bayes. Hold the wall: today is "which single number does a loss extract from a distribution," not yet "how do we compare whole distributions."

## The close

The compression sentence, the one to keep forever: **minimizing expected squared error returns the mean — provably, because $\mathbb{E}[(X-c)^2] = \mathrm{Var}(X) + (c - \mathbb{E}[X])^2$ is minimized at $c = \mathbb{E}[X]$ — so an MSE-trained network outputs the conditional mean $\mathbb{E}[Y\mid x]$, which blurs into a never-occurring value whenever the true target is multimodal, and the cure is a different loss or a model that outputs a distribution, never more capacity.** Everything else re-derives from that boxed identity plus the conditioning step.

The thinking you just did has portable names. You used **completing the square** to find a minimizer with no calculus; you used a **variance / orthogonal decomposition** (the Pythagorean split) to see the same fact geometrically as a projection; and most importantly you reasoned about the **population optimum** — the best *any* function could do (the Bayes-optimal predictor), independent of architecture or training — which let you prove the blur is the loss's fault, not the model's. That last move, "find the optimum of the objective before blaming the optimizer," is the single most useful research reflex in this lesson: when a model does something strange at convergence, ask first *what the objective actually rewards*, not whether the network is big enough.

Transferability, with specific mappings. (1) **Forecasting an asset price** with a squared-error model on a day that will either crash ($-20\%$) or rally ($+20\%$): the model outputs $\mathbb{E}[\text{return}] \approx 0\%$, a flat no-man's-land that *neither* outcome ever realizes — the exact mode-collapse-to-the-mean you saw in pixels, now in returns. The lesson: never trust a point forecast of a bimodal quantity; you need the distribution. (2) **Recommender "predicted rating."** A user who rates films either $1$ or $5$ (love-it-or-hate-it) gets a predicted rating near $3$ under squared error — a rating they would never give — which is why rating-prediction systems that minimize RMSE recommend bland, broadly-liked items: the RMSE objective is asking for the conditional mean of a polarized distribution. Same right angle, same blur.

Your prior, made to move. You walked in with: *"MSE is a neutral measure of how wrong my model is."* Leave with: *"MSE is an instruction to output the conditional mean; on any target with genuine ambiguity it will return a blurred average that may never be a valid answer, and I will see this coming from the shape of the target distribution, not from the size of the model."* That is an opposite prediction about what a bigger network will do to a blurry output (nothing good), and you can falsify your own old belief by training one.

The transfer challenge, calibrated to about an hour and unfinishable by skimming. **Part A (prove and probe):** on a blank page, take $p = (0.2, 0.5, 0.3)$ over $\{0,1,2\}$ and compute $\mathbb{E}$ and $\mathrm{Var}$ from scratch; then re-derive the boxed identity by completing the square and state the minimizing $c^\star$ and the residual error. **Part B (the multimodal map):** construct a *three*-mode target — say $Y \in \{0, 5, 10\}$ each with probability $\tfrac13$ — and compute (i) the MSE-optimal prediction and its residual error, (ii) an $L_1$-optimal prediction, and (iii) the zero-one-optimal prediction. Confirm by direct evaluation that the MSE answer sits in a gap between modes, and write one sentence explaining which of the three you would actually deploy for a *self-driving steering angle* where the three modes are "turn left, go straight, turn right" — and why outputting the MSE answer there is not merely wrong but *dangerous* (it steers into the obstacle the model was trying to avoid). You will know it is installed when you can state, without the lesson in hand, why "go straight" is the average of "left" and "right" and why that is the worst possible action.

A falsifiability hook: this lesson claims that a *deterministic* network trained purely with squared error, with no sampling, latent variable, or distributional output, **cannot** produce sharp, mode-committed predictions on a genuinely multimodal target — it must output the (blurry) conditional mean at optimum. If someone exhibited such a network reliably emitting sharp, single-mode-committed outputs on a provably multimodal target *with the plain MSE objective and no stochastic mechanism*, the conditional-mean theorem as applied here would be broken (more likely, a hidden source of stochasticity or a non-MSE term would be smuggled in — finding *that* is the exercise). Track the boundary between "we changed the loss" and "we changed the output to a distribution"; both escape the mean, and conflating them is a common reading error in papers.

A freshness note: the identity and the conditional-mean result are settled mathematics and will not move. What is genuinely advancing as of recent literature is the *engineering of escaping the mean* on high-dimensional targets — diffusion and flow-matching for video, the role of adversarial and perceptual terms, and when committing to one mode (sharp but possibly wrong) beats hedging (blurry but safe). That trade-off — sharpness versus calibrated uncertainty — is the live question for the video-prediction and world-model work closest to the Schmid-group agenda; it is the practical form of "which statistic do you want the loss to return."

Forward hook, knitting to Lesson 05. We have answered "which number does a loss pull out of a distribution." Next we go the other direction: a classifier emits raw scores (logits), and Lesson 05 turns them *into* the distribution $p$ we have been taking expectations over — via the **softmax** — then measures the gap between predicted $p$ and the truth with **cross-entropy**. You will find that cross-entropy on a one-hot target is the **negative log-likelihood** of the correct class, the probabilistic twin of today's squared-error-equals-mean story (and the reason Gauss's "MSE is Gaussian likelihood" aside above is a forward reference, not a digression). Today: the loss chooses a *statistic*. Next: the loss chooses a *probability to maximize*.
