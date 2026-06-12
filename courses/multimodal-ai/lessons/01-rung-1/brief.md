> Teaching brief for ultimate-teacher. Read this fully, then write lesson.md. Follow the
> load-bearing primitive, running example, misconceptions, precision targets, and
> curriculum cut exactly. Dollar math only.

### Lesson 01 — Tensors: the universal data structure (Rung 1: Mathematical & Programming Foundations)

**Promise (one sentence).** The learner can state the shape of any tensor at any point in a
computation, predict the output shape of a matrix multiply, and explain why a $28\times28$
image, a sentence, and a sound clip all become the same kind of object a model can consume.

**Load-bearing primitive.** A tensor is an $n$-dimensional array defined by its **shape** (a
tuple of dimension sizes), and *every* operation in a neural network is a transformation of
shapes; the matrix product of $A$ of shape $(m,k)$ and $B$ of shape $(k,n)$ has shape
$(m,n)$ and is only defined when the inner dimensions match — multiplication **contracts the
shared dimension** $k$. Force this from the entry definition $C_{ij}=\sum_{\ell}
A_{i\ell}B_{\ell j}$: the sum runs over $\ell$, so $\ell$ must mean the same thing (have the
same size) in both operands, and it disappears from the result.

**Calibration.** Learner commands: Python lists, NumPy arrays, basic algebra (this is the
first ML lesson; assume no ML). Adds exactly one rung: the vocabulary of *rank / shape /
axis*, the matrix-multiply shape rule, and the habit of tracking shapes through a pipeline.
Resolution for L1+1: expand the shape rule with a fully worked $2\times3$ by $3\times2$
example computed entry by entry on the page; spell out every index. Do not compress to "you
multiply rows by columns" — show one $C_{ij}$ sum explicitly with numbers.

**Prerequisite primitives.** None — this is Lesson 01. Your job is to *establish* the
shape-tracking habit that Lessons 02, 03 and every later rung will reactivate. End by naming
it as a habit ("from now on, always say the shape out loud").

**Running example.** A single MNIST digit: a $28\times28$ grayscale image as a tensor of
shape $(28,28)$, flattened to $(784,)$, batched to $(32,784)$ for 32 images, then passed
through a weight matrix $W$ of shape $(784,10)$ to produce logits of shape $(32,10)$ — one
score per digit class per image. Thread this exact pipeline through the whole lesson; every
new idea should land on this example before generalizing.

**Three regimes to work.** (a) healthy: $(32,784)\cdot(784,10)\to(32,10)$ — inner dims match
($784=784$), one row of 10 logits per image. (b) stressed: someone forgets to flatten and
feeds $(32,28,28)$ into a $(784,10)$ matrix — inner dims $28$ and $784$ don't match, the
multiply is undefined; this is the single most common beginner error, so make the learner
*feel* the shape mismatch and read the error. (c) counter: attempting $(784,10)\cdot(32,784)$
— "I have both tensors, surely one ordering works" — breaks the intuition that order is
flexible; matmul is not commutative and the inner-dimension rule ($10\neq32$) proves it.

**Black boxes to open.** "Matrix multiply" — reduce to arithmetic: output entry
$C_{ij}=\sum_{\ell}A_{i\ell}B_{\ell j}$ is a dot product of row $i$ of $A$ with column $j$ of
$B$; compute one entry by hand with real numbers. "Batch dimension" — reduce to "the same
operation applied independently to each of the 32 images; axis 0 is just a stack, it never
participates in the contraction." "Flatten" — reduce to "relabel the $28\times28=784$ numbers
as one long axis; no number is lost or changed."

**Expected misconceptions (2–3).** (1) "A tensor is just a fancy word for a matrix." — expose:
an RGB image is shape $(3,224,224)$, rank 3, not a matrix; a batch of them is rank 4. Rank is
the *number* of axes. (2) "Bigger images need proportionally bigger weight matrices." —
expose: $W$'s shape is set by feature dimension and number of output classes ($784\to10$), not
by how many images you have; the batch dimension $32$ never appears in $W$. (3) "Matrix
multiply combines entries elementwise." — expose with a $2\times2$ example where elementwise
product and matmul give visibly different results.

**Precision targets.** The matmul shape rule $(m,k)\cdot(k,n)=(m,n)$ — exact, derived from
the sum definition, not asserted. MNIST image dimensions $28\times28=784$ — exact. One fully
worked output entry $C_{ij}=\sum_{\ell=1}^{k}A_{i\ell}B_{\ell j}$ computed numerically for a
small ($2\times3$ by $3\times2$) case — exact arithmetic shown.

**Citations to land.** None external strictly required (foundational). Optionally reference
the PyTorch tensor documentation as the canonical place for `.shape` and `torch.matmul`
semantics — mark as a reference, not a result.

**Curriculum cut.** Do NOT teach: autograd/gradients (Rung 1 Lessons 06–09), GPU/dtype/strides
memory layout, broadcasting rules beyond a one-sentence mention, and the *meaning* of the dot
product as similarity (that is Lesson 02 — here the dot product is only "the sum that produces
one output entry"). Keep the lesson to: what a tensor is, shape/rank/axis, and the matmul
shape rule. Resist explaining *why* we multiply by $W$ to classify — that is Lesson 03.

**Exit check.** On a blank page: given tensors of shapes $(64,512)$ and $(512,256)$, state the
output shape of their product, and state what happens if the second tensor were $(256,512)$
instead. Compute one entry of a $2\times2$ matrix product by hand. (Feeds `socratic-examiner`
and the lesson's verification.)

**Transfer challenge seed.** A database join: two tables sharing a key column "contract" on
that shared key, just as matmul contracts on the shared inner dimension. Have the learner map
matmul's inner dimension $k$ to a join key and the output $(m,n)$ to the joined row/column
space. Specific mapping, not "this also appears in databases."

**Forward hook.** Lesson 02 zooms into the single number $\sum_{\ell}A_{i\ell}B_{\ell j}$ —
the dot product — and asks what it *means* geometrically (alignment/similarity), the operation
that later becomes the core of attention. End Lesson 01 by flagging that this innocent sum is
about to become the most important operation in the course.

**Estimated read+work time.** ~45 min.
