# Lesson 01 - The Tensor Trail

Suppose tomorrow you inherit a tiny vision-language model whose validation retrieval looks suspiciously good, whose training loss sometimes becomes `nan`, and whose code is only 120 lines of PyTorch. Surface knowledge tells you three separate stories: "linear algebra explains attention," "probability explains the loss," and "engineering explains reproducibility." A researcher cannot afford that separation. In a real run, the same scalar logit is simultaneously a geometric comparison between embeddings, a random variable in an experiment, and a floating-point value produced by a training script that may or may not be honest. This lesson is the first rung of the curriculum because it installs one primitive that ties all three together: a model is a pipeline that turns arrays into scores, scores into probabilities, probabilities into losses, losses into gradients, and gradients into new arrays.

The diagnostic you were given started with unit vectors $q,k \in \mathbb{R}^d$ and $q^\top k=0.6$ because the dot product is the smallest object from which embeddings, attention, contrastive learning, and many optimization bugs unfold. If $q$ and $k$ have unit norm, then $q^\top k = \|q\|\|k\|\cos\theta = \cos\theta$, so the number $0.6$ says the vectors point partly in the same direction. The same number also decides the length of their sum:

$$
\|q+k\|^2=(q+k)^\top(q+k)=q^\top q+2q^\top k+k^\top k=1+2(0.6)+1=3.2.
$$

That derivation matters more than the answer. The cross terms are the interaction; without them, the two vectors would behave as if they were orthogonal and the answer would be $2$. Geometrically, $q^\top k$ is the length of the shadow of $k$ cast onto the direction $q$ when $q$ has unit length. The anchor breaks if $q$ is not unit length: then the "light direction" also stretches the shadow, and dot product mixes direction with magnitude. That breakpoint is why cosine similarity divides out $\|q\|\|k\|$, and why contrastive systems often normalize embeddings before taking pairwise scores.

Now commit before reading: if $x=[10,0]$ and $y=[1,0]$, should a raw dot-product retriever treat them as more similar, equally similar, or less similar than $a=[1,0]$ and $b=[1,0]$? The raw dot products are $x^\top y=10$ and $a^\top b=1$, so raw dot product says the first pair is ten times stronger even though the directions are identical in both cases. Cosine gives $1$ for both. The wrong intuition is "similarity means angle," but the raw dot product means angle times magnitude. In embeddings, magnitude can encode confidence, frequency, norm drift from training, or nothing meaningful at all. A world-class practitioner asks which meaning the model has earned before deciding whether to normalize.

The first derivation to keep in your hands is the shape-and-score derivation for a linear layer. Let a batch of $B$ examples be $X \in \mathbb{R}^{B \times d}$, a weight matrix be $W \in \mathbb{R}^{d \times h}$, and a bias be $b \in \mathbb{R}^h$. The output is $Y=XW+b$, where $Y \in \mathbb{R}^{B \times h}$. The entry-level arithmetic is

$$
Y_{i,j}=\sum_{\ell=1}^{d}X_{i,\ell}W_{\ell,j}+b_j.
$$

The index $\ell$ must disappear because it is the feature dimension being compared and accumulated; $i$ survives because examples do not mix inside a plain linear layer; $j$ survives because each output channel has its own column of $W$. If $B=32$, $d=768$, and $h=256$, the multiply-add count is $32 \cdot 768 \cdot 256 = 6{,}291{,}456$, about $6.29$ million multiply-adds. A dimensional sanity check catches many bugs: $XW$ is legal only because the inner dimensions $d$ and $d$ match; adding $b$ is legal because broadcasting copies the same $h$-vector across the $B$ rows. If you accidentally store image tensors as `[B,H,W,C]` and feed them to a layer expecting `[B,C,H,W]` later, the same habit catches it before the loss curve lies to you.

Attention is not a new primitive; it is the dot product made into a routing rule. For one sequence with $T$ tokens, suppose $Q,K,V \in \mathbb{R}^{T \times d}$. The score from token $i$ to token $j$ is

$$
s_{i,j}=q_i^\top k_j=\sum_{\ell=1}^{d}q_{i,\ell}k_{j,\ell}.
$$

Collecting all scores gives $S=QK^\top \in \mathbb{R}^{T \times T}$. Each row asks, "for this query token, how much should I read each key token?" The row-wise softmax turns scores into nonnegative weights that sum to one:

$$
a_{i,j}=\frac{\exp(s_{i,j})}{\sum_{m=1}^{T}\exp(s_{i,m})},
\qquad
o_i=\sum_{j=1}^{T}a_{i,j}v_j.
$$

This reduces the black box: attention is dot products, exponentials, normalization by a row sum, and a weighted average of value vectors. If the sequence is "red dog runs" with $T=3$, the query for "runs" may place weights $[0.20,0.65,0.15]$ on `[red,dog,runs]`, making its output $0.20v_{\text{red}}+0.65v_{\text{dog}}+0.15v_{\text{runs}}$. The computation lens reveals implementation: matrix multiply, softmax, matrix multiply. The geometric lens reveals what scores mean: token $j$ is read when its key points along token $i$'s query. The information lens reveals a bottleneck: each row is a probability distribution, so high confidence in one source suppresses the rest.

The second derivation is why Vaswani et al. (2017, established) divided scores by $\sqrt{d}$ in scaled dot-product attention. Assume, for a first-order initialization calculation, that each coordinate of $q$ and $k$ is independent with mean $0$ and variance $1$. Then one product $q_\ell k_\ell$ has mean $0$ and variance $1$, because $E[q_\ell k_\ell]=E[q_\ell]E[k_\ell]=0$ and $E[q_\ell^2k_\ell^2]=E[q_\ell^2]E[k_\ell^2]=1$. The score is the sum of $d$ such terms:

$$
s=q^\top k=\sum_{\ell=1}^{d}q_\ell k_\ell,
\qquad
\operatorname{Var}(s)=\sum_{\ell=1}^{d}\operatorname{Var}(q_\ell k_\ell)=d.
$$

So the standard deviation of raw scores is $\sqrt{d}$. Dividing by $\sqrt{d}$ makes the variance approximately $1$. For $d=64$, raw scores usually sit on a scale of about $8$; scaled scores sit on a scale of about $1$. That one factor separates a softmax that can still distribute credit from a softmax that saturates early.

Run the numbers in three regimes. In a healthy row of three scaled scores $[0.4,0.1,-0.2]$, exponentials are approximately $[1.49,1.11,0.82]$, the sum is $3.42$, and the probabilities are $[0.44,0.32,0.24]$. Gradients can flow to all three values. In a stressed unscaled row $[8,2,-3]$, exponentials are about $[2981,7.39,0.05]$, the probabilities are $[0.9975,0.0025,0.000017]$; almost all learning pressure goes through one path. In a counter-regime with deliberately low-norm queries and keys, say scores $[0.02,0.01,0.00]$, softmax gives roughly $[0.337,0.333,0.330]$; attention becomes nearly uniform, so the layer behaves like a blurry average. The naive intuition "sharper attention is always better" fails in the stressed case: when entropy collapses before the model has learned meaningful keys, the head cannot revise the losing alternatives.

The closed-form sensitivity of softmax makes that failure visible. For $a_i=\exp(z_i)/\sum_m\exp(z_m)$, differentiate with respect to score $z_j$:

$$
\frac{\partial a_i}{\partial z_j}
=a_i(\mathbf{1}_{i=j}-a_j).
$$

If the winning probability is $a_1=0.9975$, then $\partial a_1/\partial z_1=a_1(1-a_1)\approx0.00249$, and $\partial a_2/\partial z_2\approx0.00249$ when $a_2=0.0025$. The row has become hard to move. In the healthy row where the largest probability is $0.44$, the winning self-sensitivity is $0.44(0.56)=0.2464$, about $99$ times larger. This is why an attention NaN or frozen-head investigation starts by checking score scale, normalization, precision, and initialization before inventing a new architecture.

Historically, attention did not arrive as magic. Bahdanau et al. (2015, established) introduced additive attention for neural machine translation because fixed-length encoder bottlenecks made long sentences hard to decode. Vaswani et al. (2017, established) removed recurrence and made attention the main computation, with scaling by $\sqrt{d_k}$ to stabilize the softmax regime. Dao et al. (2022, established for exact attention under memory-efficient tiling) later showed that the same mathematical attention can be computed with far less high-bandwidth memory traffic through FlashAttention-style tiling. The genealogy matters: first attention solved an information-routing bottleneck, then transformers made routing parallel, then systems work attacked the memory bottleneck created by routing everything to everything.

Optimization enters when the model asks how to change its arrays so the desired score rises. Start with the simplest classifier. A model produces logits $z \in \mathbb{R}^C$, softmax gives $q_c=\exp(z_c)/\sum_m\exp(z_m)$, and the true label is a one-hot distribution $p$. Cross-entropy is

$$
H(p,q)=-\sum_{c=1}^{C}p_c\log q_c.
$$

If the correct class is $y$, then $p_y=1$ and all other $p_c=0$, so $H(p,q)=-\log q_y$. That is not a convention; the one-hot vector kills every term except the correct class. If $q_y=0.80$, the loss is $-\log(0.80)=0.223$ nats. If $q_y=0.10$, the loss is $2.303$ nats. If $q_y=0.01$, the loss is $4.605$ nats. The penalty is logarithmic because probability errors near zero are catastrophic: assigning $1\%$ probability to the truth is not ten times worse than $10\%$ under log loss; it is $2.00$ times worse in nats because $4.605/2.303 \approx 2.00$.

The gradient is the part you must be able to re-derive on a blank page. Since $\log q_y=z_y-\log\sum_m\exp(z_m)$, the loss is

$$
L=-z_y+\log\sum_m\exp(z_m).
$$

For any logit $z_j$,

$$
\frac{\partial L}{\partial z_j}
=-\mathbf{1}_{j=y}+\frac{\exp(z_j)}{\sum_m\exp(z_m)}
=q_j-p_j.
$$

This result is the local engine of classification training: subtract $1$ from the predicted probability of the true class and leave the other predicted probabilities positive. If the model predicts $q=[0.70,0.20,0.10]$ and the true class is $2$, the gradient with respect to logits is $[0.70,-0.80,0.10]$. Gradient descent subtracts a multiple of this gradient, so it pushes logit $2$ up and logits $1$ and $3$ down. Goodfellow, Bengio, and Courville (2016, established textbook synthesis) emphasize this log-likelihood view because it connects classification loss to maximum likelihood, not because cross-entropy is a random trick that happens to work.

Cross-entropy also contains information theory. The identity

$$
H(p,q)=H(p)+D_{\mathrm{KL}}(p\|q)
$$

comes directly from adding and subtracting $\sum_c p_c\log p_c$:

$$
-\sum_c p_c\log q_c
=-\sum_c p_c\log p_c+\sum_c p_c\log\frac{p_c}{q_c}.
$$

For fixed data distribution $p$, minimizing cross-entropy minimizes $D_{\mathrm{KL}}(p\|q)$, the extra coding cost paid by pretending data came from $q$ when it came from $p$. The asymmetry is essential. If $p=[1,0]$ and $q=[0.9,0.1]$, then $H(p,q)=0.105$ nats. But $H(q,p)$ is undefined/infinite because $p$ assigns zero probability to class $2$ while $q$ assigns $0.1$ mass there. The plausible wrong model is "cross-entropy is just a distance between distributions." The partial truth is that it is minimized when distributions match. The failure is that distances are symmetric and usually finite; cross-entropy is a coding penalty with direction.

Probability enters the experiment through sampling, not just the loss. A mini-batch gradient is a random estimate of the full-data gradient. If each per-example gradient has variance $\sigma^2$ and the $B$ examples are independent, the batch mean gradient

$$
\bar{g}=\frac{1}{B}\sum_{i=1}^{B}g_i
$$

has variance

$$
\operatorname{Var}(\bar{g})=\frac{1}{B^2}\sum_{i=1}^{B}\operatorname{Var}(g_i)=\frac{\sigma^2}{B}.
$$

The standard deviation falls as $1/\sqrt{B}$, not $1/B$. Moving from batch $32$ to batch $128$ halves the gradient noise standard deviation because $\sqrt{128/32}=2$, but it does not make training four times "more correct." In practice, the wall-clock per epoch may improve, degrade, or stay similar depending on GPU occupancy and data loading; the statistical statement is only about estimator variance. This variance-propagation move will reappear in initialization, dropout, ensembling, and evaluation confidence intervals.

Experimental design is the discipline of preventing your random variables from lying. If a CIFAR-10 classifier reports $82.0\%$ accuracy on $10{,}000$ test images, the binomial standard error is

$$
\sqrt{\frac{0.82(0.18)}{10000}}=0.00384,
$$

or $0.384$ percentage points. A rough $95\%$ interval is plus or minus $1.96$ standard errors, about $\pm0.75$ percentage points, before accounting for seed variation, hyperparameter selection, or dataset shift. Reporting "$82.0\% \pm 0.1\%$" from one split is usually false precision. The operational habit is to report the split size, the metric, a confidence interval or bootstrap interval when appropriate, and multiple seeds when training randomness is a material source of variation.

Independence is the hidden hinge. Events $A$ and $B$ are independent when $P(A\mid B)=P(A)$, equivalently $P(A,B)=P(A)P(B)$ when probabilities are nonzero. They are not independent because $P(A,B)=P(A)+P(B)$; that sum can even exceed $1$. In A/B testing, the wrong model appears as "each click is an independent sample." If the same user contributes $20$ clicks, those clicks share user intent, device, geography, and time. Treating them as $20$ independent users can shrink the standard error by about $\sqrt{20}=4.47$ in the fantasy calculation, making weak evidence look decisive. For multimodal pretraining, near-duplicate images, copied captions, and benchmark contamination create the same error in a more expensive costume.

A production leakage taxonomy belongs in your foundation layer because you are aiming at video-language research, not toy exams. First, pretrain-to-eval contamination: web-scale image-text or video-text data may contain near-duplicates of benchmark clips or captions. The symptom is validation or test performance too good to match qualitative errors, often with memorized rare names or captions; the first diagnostic is nearest-neighbor search from eval examples into pretraining metadata or embeddings. Second, split leakage by identity or time: frames from the same video, patient, robot episode, or scene appear across train and test. The symptom is high random-split accuracy and much lower group-split or time-split accuracy; the first diagnostic is to rebuild splits by source identity. Third, tuning leakage: the test set becomes a validation set through repeated model selection. The symptom is a test curve that improves across internal experiments despite no new held-out set; the first diagnostic is an experiment ledger showing how often the test metric was queried.

PyTorch fluency is the art of making the computation above happen exactly once, on the intended tensors, with enough recorded context that the result can be distrusted intelligently. A minimal training step is not conceptually large:

```python
model.train()
for x, y in train_loader:
    x = x.to(device, non_blocking=True)
    y = y.to(device, non_blocking=True)
    optimizer.zero_grad(set_to_none=True)
    with torch.autocast(device_type="cuda", dtype=torch.float16, enabled=use_amp):
        logits = model(x)
        loss = F.cross_entropy(logits, y)
    scaler.scale(loss).backward()
    scaler.unscale_(optimizer)
    torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
    scaler.step(optimizer)
    scaler.update()
```

This is just the chain again: tensors to logits, logits to probabilities inside `cross_entropy`, loss to gradients, gradients to parameter updates. `optimizer.zero_grad()` matters because PyTorch accumulates gradients by default; calling `loss.backward()` twice without zeroing adds the second gradient to the first. If the same batch produces gradient $g$ twice, the stored gradient becomes $2g$, so the effective learning rate doubles for that step. A symptom is weight norms or update norms jumping by a factor near $2$ on repeated backward paths. The first diagnostic is to log gradient norm before clipping and verify it resets after each optimizer step.

Validation has a different contract. `model.eval()` changes modules such as dropout and batch normalization into inference behavior, and `torch.no_grad()` prevents autograd from building a graph. Forgetting either can produce two different bugs: stochastic validation from dropout or unnecessary memory use from graph construction. If validation loss changes when you run the same validation loader twice with the same checkpoint and no augmentation, suspect train/eval mode, nondeterministic kernels, or stateful preprocessing. The diagnostic threshold is simple: two immediate eval passes on the same fixed subset should match to floating-point tolerance for deterministic settings, often within about $10^{-6}$ for loss on CPU or deterministic GPU paths, and within a small tolerance such as $10^{-4}$ to $10^{-3}$ when mixed precision and nondeterministic GPU kernels are allowed.

Mixed precision is useful because tensor cores can compute float16 or bfloat16 matrix multiplies much faster and with less memory than float32, but it is not a license to put every operation in low precision. Float16's maximum finite value is $65{,}504$, and its tiny dynamic range can underflow small gradients. Reductions, softmax internals, normalization statistics, and loss scaling often need float32-like accumulation for stability. AMP keeps many sensitive operations in higher precision or accumulates that way; GradScaler multiplies the loss to keep gradients representable, then unscales before the optimizer step. If scaling is wrong, the signatures are `inf` or `nan` gradients, skipped optimizer steps, or a loss scale that repeatedly backs off. Your first checks are gradient finite-ness, scaler value, score magnitude before softmax, and whether clipping happens after unscale rather than before.

Data loading is part of the experiment, not plumbing. `shuffle=True` in a single-process DataLoader randomizes example order; in distributed training it must usually be replaced or paired with `DistributedSampler`, which gives each process a distinct shard and reshuffles each epoch via `sampler.set_epoch(epoch)`. `num_workers=4` means four worker processes load data; it can speed up CPU transforms but can also multiply nondeterminism if worker seeds are unmanaged. `pin_memory=True` can speed host-to-GPU transfer by allocating page-locked CPU memory, but it only matters when moving tensors to CUDA. The reproducible workflow records dataset version, split indices, transform config, seed, library versions, GPU type, precision mode, and command-line config, because any of those can change the meaning of the result.

The adversarial alternative is the common beginner workflow: run one notebook, manually edit hyperparameters, look at validation accuracy, rerun until it improves, and save the final weights as `best.pt`. Compute its failure. Suppose you try $20$ random learning-rate/augmentation/seed combinations and each has true validation accuracy $80\%$ with split noise standard deviation $0.75$ percentage points. The expected maximum of $20$ noisy measurements is roughly $1.87$ standard deviations above the mean, about $1.40$ percentage points optimistic. Your "81.4%" model may be an $80.0\%$ model selected by noise. If you also peek at the test set during this loop, the final number is not a test estimate anymore. This is why reproducibility is not moral decoration; it is variance control.

The same lesson appears in optimization schedules. A scheduler is not an amulet; it is a rule for changing the learning rate as a function of step or epoch. If `CosineAnnealingLR(T_max=100)` was intended for $100$ epochs but you call `scheduler.step()` every batch over $500$ batches per epoch, the cosine schedule finishes in one fifth of an epoch, not in $100$ epochs. The symptom is learning rate collapsing early while training loss barely moves; the diagnostic is to log learning rate every optimizer step for the first epoch and compare the curve to the intended schedule. Strong practitioners do not debug optimizers by vibes; they plot the scalar that the optimizer actually used.

At this point the three pillars have become one mechanism. Linear algebra says what the scores are and how their scale behaves. Probability says how scores become losses and how noisy evidence should be interpreted. PyTorch says whether the intended mathematical process is the process your GPU actually executed. The hidden depth is that all three are variance stories: dot products need variance scaling by $\sqrt{d}$, mini-batches reduce gradient variance by $B$, and experiments estimate metric variance from finite samples and finite seeds. Once you see that shared primitive, many "different" bugs become one question: where did the scale of a random quantity stop matching the assumption downstream?

There are live uncertainties even in this foundation. It is established that scaled dot-product attention stabilizes initialization and that cross-entropy gives the maximum-likelihood gradient for categorical labels. It is contested how much strict determinism is worth in large modern training: one camp prioritizes bitwise reproducibility for debugging, while another accepts nondeterministic kernels for throughput if seeds, configs, and statistical intervals are reported. Evidence that would resolve a particular workflow choice is not philosophical; it is a study showing that the nondeterministic setting changes conclusions across repeated full runs at a practically meaningful rate. As of recent literature, you should track reproducibility work around deterministic GPU kernels, dataset contamination audits, and evaluation protocols for web-scale multimodal models.

Here is the misconception archaeology pass to watch in yourself: "An embedding is the meaning of an object, and attention finds the meaningful parts." The partial truth is that embeddings often organize semantic neighborhoods, and attention weights are sometimes interpretable. The failure is visible in a two-vector case: $[100,0]$ and $[1,0]$ have the same direction but wildly different dot-product behavior, and a softmax over unnormalized magnitudes can produce confident routing from norm drift rather than semantics. Under fatigue, this misconception leaves the residue "the model attended to X, so X caused the answer." The diagnostic is to perturb norms, randomize value vectors, or compare attention maps to gradient- or ablation-based attribution before making causal claims.

For tomorrow's Rung 1 practice, the operational tests are concrete. You pass the linear algebra test when you can re-derive $Y_{i,j}=\sum_\ell X_{i,\ell}W_{\ell,j}+b_j$, $QK^\top/\sqrt{d}$ variance, and the output shape of a two-head attention block on a blank page in under ten minutes. You pass the probability test when you can derive $\partial L/\partial z_j=q_j-p_j$, compute a binomial confidence interval for $82\%$ on $10{,}000$ examples, and name two leakage paths for a video-text benchmark without looking them up. You pass the PyTorch test when you can write `train_one_epoch` and `evaluate` from memory, including device transfer, `zero_grad`, AMP unscale before clipping, `model.eval()`, `torch.no_grad()`, checkpoint save/load, and logging of seed/config/lr/grad norm.

The compression sentence is this: every training run is a chain of scale-sensitive estimates, so mastery begins by tracing the scale, shape, randomness, and provenance of each tensor from input to reported metric.

This primitive transfers far outside this lesson. In option pricing, the martingale habit "today's fair price is an expectation under a carefully chosen measure" maps to the mini-batch habit "today's gradient is an unbiased estimate under a carefully chosen sampler"; both fail when the sampling assumptions are wrong. In database query optimization, cardinality estimates determine plan choices the way attention scores determine value routing; a mis-scaled estimate can send computation down a path that looks locally rational and globally disastrous. In randomized clinical trials, leakage by patient identity is the same structural error as video-frame leakage across splits: observations that look numerous are not independent experimental units.

Your prior before this lesson may have been "Rung 1 is prerequisite math and coding I should finish before real multimodal research starts." The posterior should be sharper: Rung 1 is already the research substrate, because the same dot-product scale, likelihood gradient, estimator variance, and reproducibility contract will decide whether a future CLIP, Vid2Seq, or robotics experiment is interpretable. I pushed closest to the edge of my knowledge in summarizing current reproducibility tradeoffs for large-scale multimodal training; the mathematical derivations here are established, while the best engineering compromise between determinism and throughput is a working synthesis you should verify against the latest PyTorch and benchmark-contamination literature.

Return to the opening failure report: suspicious validation retrieval is now a leakage and uncertainty question; `nan` attention is a score-scale and precision question; a 120-line PyTorch script is a chain-of-custody question for tensors, gradients, seeds, and splits. Your one-hour transfer challenge is to create a tiny synthetic experiment with $1000$ examples, two classes, and a linear classifier in PyTorch: run it twice with raw dot-product logits and twice with normalized embeddings multiplied by a temperature of $10$, log seed/config/lr/gradient norm/accuracy, and write a ten-line note explaining which run has sharper logits, which has more stable gradients, and whether the observed accuracy difference is larger than a binomial $95\%$ interval on the validation set. The falsifiability hook is precise: if you find, under controlled seeds and identical data, that unscaled high-variance attention scores consistently preserve softmax sensitivity and gradient flow better than $\sqrt{d}$-scaled scores across standard initializations, the central score-scale argument of this lesson would need revision. Completing that challenge earns the next rung's first object: treating a transformer block not as a diagram, but as a reproducible stochastic program whose failure modes you can localize from logs.
