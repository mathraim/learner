> Teaching brief for ultimate-teacher. Read this fully, then write lesson.md. Follow the
> load-bearing primitive, running example, misconceptions, precision targets, and
> curriculum cut exactly. Dollar math only.

### Lesson 02 — The dot product: similarity made arithmetic (Rung 1: Mathematical & Programming Foundations)

**Promise (one sentence).** The learner can compute a dot product, read it as a measure of
alignment between two vectors, normalize it into a cosine similarity in $[-1,1]$, and explain
why this single operation is the atom of search, recommendation, and (later) attention.

**Load-bearing primitive.** The dot product $q^\top k=\sum_{\ell}q_\ell k_\ell=\lVert q\rVert
\,\lVert k\rVert\cos\theta$ measures **alignment**: large and positive when two vectors point
the same way, zero when orthogonal, negative when opposed; dividing by the two norms isolates
direction from length, giving cosine similarity $\cos\theta\in[-1,1]$. Force the geometric
identity, do not assert it: derive $q^\top k=\lVert q\rVert\lVert k\rVert\cos\theta$ in 2-D via
projection (or the law of cosines) before generalizing to $n$ dimensions.

**Calibration.** Learner commands (from Lesson 01): tensors, shapes, and the matmul sum
$\sum_{\ell}A_{i\ell}B_{\ell j}$ as "the number that produces one output entry." Adds exactly
one rung: the *geometric reading* of that sum (length × length × cosine of the angle between
the vectors), plus the vector norm $\lVert q\rVert=\sqrt{\sum_\ell q_\ell^2}$. Resolution for
L1+1: derive the 2-D identity step by step and compute every running-example number by hand.
Do not jump to "cosine similarity measures similarity" without showing the projection picture.

**Prerequisite primitives.** Lesson 01's "a matmul entry is a dot product of a row and a
column" ($C_{ij}=\sum_\ell A_{i\ell}B_{\ell j}$) and the shape-tracking habit. Open the lesson
by reactivating it explicitly: "the mysterious sum $\sum_\ell$ from Lesson 01 is now the whole
object of study — and it has a geometric meaning."

**Running example.** Three 2-D vectors: $a=[1,0]$, $b=[0.6,0.8]$ (a unit vector, since
$0.6^2+0.8^2=1$), and $c=[-1,0]$. Compute $a^\top b=0.6$, $a^\top c=-1$, $a^\top a=1$. Then a
"document search" toy: a query vector dotted against three document vectors, ranked by the dot
product. Thread both the geometric triple and the search toy through the lesson.

**Three regimes to work.** (a) healthy: unit vectors, where the dot product *equals* $\cos
\theta$ directly — $a^\top b=0.6\Rightarrow\theta\approx53°$, a clean, interpretable
similarity. (b) stressed: non-normalized vectors where a long but irrelevant vector $[10,0.1]$
out-scores a short relevant one — exposes that the raw dot product conflates *length* with
*relevance*, motivating cosine normalization. (c) counter: two orthogonal vectors $[1,0]$ and
$[0,1]$ give exactly $0$ despite both being non-zero/"present" — breaks the intuition that any
two non-zero vectors must be "somewhat similar".

**Black boxes to open.** "Norm" — reduce to $\lVert q\rVert=\sqrt{\sum_\ell q_\ell^2}$,
Pythagoras in $n$ dimensions; compute $\lVert[3,4]\rVert=5$ by hand. "Cosine similarity" —
reduce to (dot product) ÷ (product of norms), and show it equals the bare dot product exactly
when both inputs are unit vectors (so "use unit vectors" and "use cosine" coincide). "Angle
$\theta$" — reduce to $\theta=\cos^{-1}(\text{cosine similarity})$.

**Expected misconceptions (2–3).** (1) "The dot product *is* similarity, full stop." — expose
with the stressed regime: a longer vector inflates the dot product without being more
relevant; you must normalize by length. (2) "A bigger dot product always means a smaller
angle." — true only at fixed length; expose by holding the angle fixed and scaling one vector
up. (3) "Negative similarity means the two are unrelated." — expose: $-1$ means *maximally
opposed* (perfectly anti-aligned), which is strong information, not absence of relationship;
"unrelated" is $0$.

**Precision targets.** $a^\top b=0.6$ for the running unit vectors — exact. $\cos^{-1}(0.6)
\approx53.13°$ — exact to two decimals. The bound $\cos\theta\in[-1,1]$, hence cosine
similarity $\in[-1,1]$ — exact, justified by Cauchy–Schwarz: $|q^\top k|\le\lVert q\rVert
\lVert k\rVert$ with equality iff the vectors are parallel. State the inequality explicitly.

**Citations to land.** The Cauchy–Schwarz inequality — name it and state $|q^\top k|\le
\lVert q\rVert\lVert k\rVert$. It is load-bearing because it is *why* cosine similarity is
guaranteed to live in $[-1,1]$, the property every retrieval system and every attention score
silently depends on.

**Curriculum cut.** Do NOT teach: softmax (Lesson 05), attention or the full table of dot
products (Rung 2), or matrix-form batched similarity. Keep to the single pairwise dot product
and its geometry. You may give a one-line forward hook that "a whole grid of these dot
products is what attention computes," but do not develop it.

**Exit check.** On a blank page: given $q=[2,0]$ and $k=[1,1]$, compute $q^\top k$, both norms
($\lVert q\rVert$, $\lVert k\rVert$), and the cosine similarity; then state in one sentence why
two long vectors can have a large dot product but a small cosine similarity. (Feeds
`socratic-examiner`.)

**Transfer challenge seed.** A recommendation system (Spotify/Netflix): a user-taste vector
dotted with each item vector ranks recommendations. Have the learner explain *why* the system
normalizes (cosine, not raw dot) — so that an item that is "moderately popular across every
genre" (a long vector) does not dominate the rankings purely by its length rather than its fit
to the user.

**Forward hook.** Lesson 03 stacks many dot products into a matrix–vector product $Wx$ and
reinterprets each *row* of $W$ as a feature detector / neuron whose dot product with the input
$x$ "fires" when the input matches its pattern — the step from one similarity to a whole layer
of them, and the setup for why a nonlinearity is then required.

**Estimated read+work time.** ~45 min.
