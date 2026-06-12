> Teaching brief for ultimate-teacher. Read this fully, then write lesson.md. Follow the
> load-bearing primitive, running example, misconceptions, precision targets, and
> curriculum cut exactly. Dollar math only.

### Lesson 03 — From linear maps to a neuron: why you need a nonlinearity (Rung 1: Mathematical & Programming Foundations)

**Promise (one sentence).** The learner can read $Wx+b$ as a stack of feature-detector dot
products, prove that composing two such layers with nothing between them collapses to a single
linear layer, and state precisely what a nonlinearity (ReLU) buys in representational power.

**Load-bearing primitive.** An affine map $x\mapsto Wx+b$ is "linear plus a shift," and the
composition of two affine maps is **still affine**:
$$W_2(W_1x+b_1)+b_2=(W_2W_1)x+(W_2b_1+b_2),$$
which is just one affine map with weight $W_2W_1$ and bias $W_2b_1+b_2$. Therefore a deep
stack of linear layers represents *exactly* the same function class as a single linear layer;
the only way to gain expressive power is to insert a **nonlinearity** (e.g. $\mathrm{ReLU}(z)
=\max(0,z)$) between them. Force the matrix multiply-out on the page — do not assert "it
collapses."

**Calibration.** Learner commands (Lessons 01–02): matmul shapes, $Wx$ as a stack of dot
products, one output of $Wx$ as the dot product (alignment) of $x$ with a row of $W$, norms.
Adds exactly one rung: reading each *row* of $W$ as one neuron / feature detector, the bias
$b$ as a threshold shift, and the composition-collapse argument plus its fix. Resolution for
L1+1: expand the two-layer composition algebra fully and work the XOR case by hand; do not
skip to "you need nonlinearity because real data is nonlinear."

**Prerequisite primitives.** Lesson 01 (matmul shape rule; $Wx$ output shape) and Lesson 02
(one entry of $Wx$ is a dot product = alignment of $x$ with a row of $W$). Open by
reactivating: "row $i$ of $W$ dotted with $x$ is one neuron asking 'how much does $x$ look
like my pattern?' — a layer is many such questions at once."

**Running example.** A tiny network on a flattened MNIST digit $x\in\mathbb{R}^{784}$:
$W_1$ of shape $(16,784)$ (16 hidden neurons), then $W_2$ of shape $(10,16)$ (10 class
scores). Compute one hidden activation symbolically: $h_3=\mathrm{ReLU}(w_{1,3}^\top x+
b_{1,3})$, where $w_{1,3}$ is row 3 of $W_1$. Then show that *without* the ReLU, $W_2W_1$ is
just some $(10,784)$ matrix — a single linear layer in disguise. Keep tying back to Lesson 01
shapes: $(16,784)$ then $(10,16)$ compose to $(10,784)$.

**Three regimes to work.** (a) healthy: $W_1\to\mathrm{ReLU}\to W_2$ — a genuine two-layer net
that can carve a *non-linear* decision boundary. (b) stressed: drop the ReLU — algebraically
collapse $W_2W_1$ into one matrix and conclude the "deep" net is linear, so it cannot separate
XOR-like data; work the 4-point XOR set $\{(0,0)\!\to\!0,(0,1)\!\to\!1,(1,0)\!\to\!1,(1,1)\!
\to\!0\}$ explicitly and show no single line separates the 1s from the 0s. (c) counter: "just
add more linear layers to fix it" — show stacking 10 linear layers *still* collapses to one
matrix, breaking the intuition that depth alone adds power.

**Black boxes to open.** "ReLU" — reduce to $\max(0,z)$ applied elementwise; tabulate it on
$[-2,-1,0,1,2]\to[0,0,0,1,2]$. "Composition of layers" — reduce to substituting layer one's
output into layer two and multiplying the matrices out (the boxed identity). "Decision
boundary" — reduce to "the set of inputs where two class scores tie," shown as a line (linear
case) vs a bent boundary (with ReLU) in 2-D.

**Expected misconceptions (2–3).** (1) "More layers automatically means more power." — expose
with the collapse: linear layers without a nonlinearity add exactly zero expressive power,
provably. (2) "The nonlinearity is there to keep numbers in range / normalize them." — expose:
its job is *expressiveness* (breaking linearity), not scaling — ReLU is unbounded above, so it
does not bound anything. (3) "ReLU zeroing all negatives throws away information we need." —
expose: the *combination across many neurons* preserves what matters; show two ReLU units
summing to reconstruct a simple non-monotone (e.g. tent) function that no single linear unit
can.

**Precision targets.** The collapse identity $W_2(W_1x+b_1)+b_2=(W_2W_1)x+(W_2b_1+b_2)$ —
exact, derived. The ReLU table on the five inputs above — exact. The XOR non-separability claim
— exact: no affine $w^\top x+b$ classifies all four XOR points correctly; show the four
resulting inequalities are mutually inconsistent.

**Citations to land.** The XOR problem / single-layer perceptron limitation (Minsky & Papert,
*Perceptrons*, 1969). Load-bearing because it is the historical and mathematical reason
nonlinearity — and therefore depth with activations — matters; it stalled neural-net research
for years (the first "AI winter").

**Curriculum cut.** Do NOT teach: backpropagation or *how* the weights are learned (Rung 1
Lessons 06–09, Rung 2) — this lesson is purely about *representational capacity* (what the
architecture *can* express), not optimization. Name that distinction explicitly so the learner
does not conflate "can represent" with "can learn." Do not survey other activations
(sigmoid/tanh/GELU) beyond a one-line mention that alternatives exist.

**Exit check.** On a blank page: given $W_1\in\mathbb{R}^{4\times2}$ and $W_2\in\mathbb{R}^{1
\times4}$ with no activation between them, show the network computes a linear (affine)
function of the 2-D input, and explain in one sentence why inserting ReLU after $W_1$ changes
that. Separately, state why a single linear classifier cannot solve XOR. (Feeds
`socratic-examiner`.)

**Transfer challenge seed.** Chained currency conversions: converting USD→EUR (×0.9) then
EUR→GBP (×0.85) is one conversion (×0.765) — affine composition collapses identically. Have
the learner identify what the "nonlinearity" analogue would be in a real data-processing
pipeline that genuinely adds capability a single step could not (e.g. a thresholding/branching
step), to cement that the collapse is about *linearity*, not about "many steps."

**Forward hook.** Rung 1 Lessons 04–08 turn to *how* this network's weights get set: first the
loss (probability, softmax, cross-entropy — Lessons 04–05), then gradients and gradient descent
(06–07), then the chain rule (08), which applied to this exact $W_1$–ReLU–$W_2$ stack *is*
backpropagation (Rung 2). End by flagging that we now know *what* a 2-layer net can express;
next we make it *learn*.

**Estimated read+work time.** ~50 min.
