# Lesson 02 — Probability, Cross-Entropy, and the Experimental Contract

Suppose you run a contrastive pretraining experiment on a small video-text dataset. Training loss decreases smoothly. Validation retrieval@10 looks excellent. You checkpoint at epoch 47, submit to a friendly benchmark, and discover your model ranks below a random baseline. You re-check: the validation set was held out, no IDs leaked, all proper. Yet the experiment lied to you. The lesson you just finished on tensors and attention gave you the machinery to compute scores and losses; this lesson installs the machinery to know when those numbers mean something, when they mean nothing, and when they actively deceive. The object that binds probability theory, information theory, and experimental practice into one judgment is the cross-entropy, and the judgment it enables is the comparison between what a model claims and what the world delivers.

---

## 1. The experimental tension: why numbers lie

Consider three scenarios you will meet repeatedly in multimodal research.

**Scenario A:** You train on LAION-400M, validate on MSCOCO retrieval, and test on MSR-VTT. Validation looks good; test looks good; a colleague reruns with a different seed and gets retrieval@10 variance of ±8 points. The number you reported has no error bar; the community treats it as ground truth; the next paper builds on it. Your number was sample noise dressed as signal.

**Scenario B:** You pretrain on web videos, finetune on an internal action recognition set, and evaluate on Kinetics. The evaluation metric is top-1 accuracy. Your model achieves 82.3%. A world-class practitioner asks: "How many of those correct predictions came from textures background-correlated with the action, and how many from actual motion understanding?" You have no operational answer because you optimized for the metric, not for the capability the metric proxies.

**Scenario C:** You are debugging a video-language model. Training cross-entropy on the next-token prediction task decreases from 4.2 to 2.1 nats over three days. You believe the model is "learning." But cross-entropy is an expectation over a distribution you only sample; the decrease could be optimization finding spurious correlations in the sampling noise, or it could be real signal. How do you know which?

These three scenarios share a structure: a loss function produces a scalar; a human interprets that scalar as progress; the interpretation is often wrong. The primitive that protects against this error is the information-theoretic decomposition of cross-entropy into entropy plus KL divergence, coupled with the statistical machinery to estimate variance from finite samples. That decomposition is the load-bearing object of this lesson.

---

## 2. Cross-entropy: from definition to decomposition

Start with a discrete probability distribution over $C$ classes. The true distribution is $p$; your model predicts $q$. Cross-entropy is defined as

$$
H(p, q) = -\sum_{c=1}^{C} p_c \log q_c.
$$  

This is not a distance metric; it is an expected surprise. If the true class is $y$ with $p_y = 1$, the expression collapses to $-\log q_y$, the negative log-likelihood of the observed outcome under the model. The base of the logarithm determines units: base $e$ gives nats, base 2 gives bits. In deep learning, nats are conventional because they simplify gradient expressions involving exponentials.

Now decompose. Add and subtract $\sum_c p_c \log p_c$:

$$
H(p, q) = -\sum_c p_c \log p_c + \sum_c p_c \log \frac{p_c}{q_c} = H(p) + D_{\mathrm{KL}}(p \| q).
$$  

The first term, $H(p) = -\sum_c p_c \log p_c$, is the entropy of the true distribution. It is the irreducible uncertainty: even with perfect knowledge of $p$, you cannot predict outcomes with certainty if $p$ is not concentrated. The second term, the Kullback-Leibler divergence, measures the extra surprise you pay for using $q$ instead of $p$. It is always non-negative, zero only when $q = p$ everywhere $p$ has support.

**Worked example (numerical).** Let the true distribution be $p = [0.7, 0.2, 0.1]$ over three classes. A confident but wrong model predicts $q^{(1)} = [0.1, 0.8, 0.1]$. A hesitant but better-calibrated model predicts $q^{(2)} = [0.6, 0.3, 0.1]$.

Compute $H(p)$ first:

$$
H(p) = -(0.7 \log 0.7 + 0.2 \log 0.2 + 0.1 \log 0.1) \approx 0.802 \text{ nats}.
$$  

For $q^{(1)}$:

$$
D_{\mathrm{KL}}(p \| q^{(1)}) = 0.7 \log \frac{0.7}{0.1} + 0.2 \log \frac{0.2}{0.8} + 0.1 \log \frac{0.1}{0.1} \approx 0.7(1.946) + 0.2(-1.386) + 0 \approx 1.085 \text{ nats}.
$$  

So $H(p, q^{(1)}) \approx 1.887$ nats.

For $q^{(2)}$:

$$
D_{\mathrm{KL}}(p \| q^{(2)}) = 0.7 \log \frac{0.7}{0.6} + 0.2 \log \frac{0.2}{0.3} + 0.1 \log \frac{0.1}{0.1} \approx 0.7(0.154) + 0.2(-0.405) \approx 0.027 \text{ nats}.
$$  

So $H(p, q^{(2)}) \approx 0.829$ nats.

The confident-wrong model pays 1.9× the entropy in extra surprise; the hesitant-right model pays only 3% extra. The decomposition reveals what raw accuracy would hide: $q^{(2)}$ gets the top class wrong 40% of the time (it predicts class 2 with 0.3 vs true 0.2), yet its cross-entropy is superior because it respects the full distribution structure. This is why cross-entropy, not accuracy, is the training objective for classification: it rewards calibration, not just discrimination.

---

## 3. The gradient of cross-entropy: deriving the update rule

You must be able to re-derive this on a blank page in two minutes. Start with logits $z \in \mathbb{R}^C$, softmax probabilities $q_c = \exp(z_c) / \sum_m \exp(z_m)$, and loss $L = -\log q_y$ for true class $y$. Write $L = -z_y + \log \sum_m \exp(z_m)$. Differentiate with respect to an arbitrary logit $z_j$:

$$
\frac{\partial L}{\partial z_j} = -\mathbf{1}_{j=y} + \frac{\exp(z_j)}{\sum_m \exp(z_m)} = q_j - \mathbf{1}_{j=y}.
$$  

The gradient is the difference between what the model predicts ($q_j$) and what the world demands ($\mathbf{1}_{j=y}$). This is a residual: if the model is certain and correct ($q_y = 1$), the gradient is zero; if the model is uncertain and wrong ($q_y = 0.1$ for the true class), the gradient pulls $z_y$ upward by $0.9$. The derivation is elementary, but the interpretation is operational: SGD is doing residual correction on probability space.

Now compute the gradient for our two models above when the true class is 1 (index 0). For $q^{(1)}$ where $q_0 = 0.1$, the gradient on logit 0 is $0.1 - 1 = -0.9$, a strong upward push. For $q^{(2)}$ where $q_0 = 0.6$, the gradient is $0.6 - 1 = -0.4$, a gentler correction. The confident-wrong model needs larger parameter changes to recover; the hesitant-right model is already closer to the target geometry. This is why overconfident wrong predictions cause training instability: they generate large gradients that can overshoot or amplify noise.

---

## 4. Mini-batch gradient noise: the statistics of stochastic optimization

In practice, you do not compute the gradient on the full distribution $p$. You sample a mini-batch of $B$ examples and average their individual gradients. Each example $i$ contributes a gradient vector $g_i = \nabla_\theta L_i$. The batch gradient is $\bar{g} = (1/B) \sum_{i=1}^B g_i$. This is an unbiased estimator of the true population gradient: $E[\bar{g}] = E[g_i] = \nabla_\theta L_{\text{true}}$.

But it is a noisy estimator. The variance of the batch gradient is

$$
\operatorname{Var}(\bar{g}) = \frac{1}{B^2} \sum_{i=1}^B \operatorname{Var}(g_i) = \frac{\sigma^2}{B},
$$  

assuming i.i.d. samples with per-example variance $\sigma^2$. The standard deviation scales as $1/\sqrt{B}$. For $B=32$, noise is reduced by factor $1/\sqrt{32} \approx 0.177$; for $B=256$, by $1/\sqrt{256} = 0.0625$.

**Worked numerical regime.** Suppose for a particular parameter, the per-example gradient has standard deviation $\sigma = 0.01$ in natural units. With $B=32$, the batch gradient standard deviation is $0.01/\sqrt{32} \approx 0.00177$. With learning rate $\eta = 0.001$, the expected parameter update from noise alone has magnitude $\eta \cdot 0.00177 \approx 1.77 \times 10^{-6}$. Over 1000 steps, random walk theory suggests a cumulative drift of order $\sqrt{1000} \cdot 1.77 \times 10^{-6} \approx 5.6 \times 10^{-5}$. If the parameter value is $0.5$, this is a 0.01% perturbation—likely benign. But if $\sigma = 0.1$ (aggressive augmentation, heterogeneous data), the drift becomes $0.056$, a 11% perturbation that can destabilize training.

This is why batch size matters beyond memory constraints: it controls the signal-to-noise ratio of the optimization signal. Doubling batch size halves variance but only doubles compute per epoch; the wall-clock tradeoff depends on hardware parallelism and optimizer convergence dynamics. There is no universal "optimal" batch size; there is a variance budget you set based on your tolerance for optimization noise versus throughput.

---

## 5. Independence, conditioning, and the design of experiments

Probability theory becomes experimental practice through the concepts of independence and conditioning. Two events $A$ and $B$ are independent if $P(A \cap B) = P(A)P(B)$, equivalently $P(A|B) = P(A)$. In ML experiments, independence failures are the primary source of false confidence.

**Leakage pattern 1: temporal contamination.** In video understanding, you pretrain on YouTube-8M clips from 2015–2020 and evaluate on Kinetics-600 from 2020–2021. Many videos appear in both; the evaluation measures memorization of training distribution, not generalization. The fix is strict temporal stratification: train on content before date $T$, evaluate strictly after $T$.

**Leakage pattern 2: near-duplicate detection failure.** In LAION-style datasets, the same image appears with different crops, resolutions, or watermark overlays. SHA256 hashing catches identical files; perceptual hashing (pHash, neural embedding similarity) catches near-duplicates. Without this, your "held-out" test set contains training set content disguised by JPEG recompression. The operational check is to compute embedding similarity between train and test; any pair with cosine similarity above 0.95 (established threshold for near-duplicate in contrastive pretraining) should be investigated.

**Leakage pattern 3: hyperparameter tuning on the test set.** You try 20 configurations, pick the best validation score, report test score. Unbeknownst to you, validation and test are correlated because you tuned aggressively. The effective number of "experiments" on test is 20; the Bonferroni-corrected significance threshold for claiming improvement at $p < 0.05$ becomes $0.05/20 = 0.0025$. Your single-run 82.3% vs baseline 81.8% with ±0.5% standard error is not significant after correction.

**Conditioning and causal inference.** In multimodal models, we often condition on text to generate video, or condition on video to retrieve text. The conditional probability $P(\text{video} \mid \text{text})$ is not the joint $P(\text{video}, \text{text})$. When you report retrieval accuracy, you are measuring $P(\text{correct} \mid \text{query})$, but the baseline comparison requires knowing $P(\text{correct})$ (random chance). For a retrieval set of size $N$, random accuracy is $1/N$; reporting 5× random without stating $N$ is uninformative. Always condition your metrics on the relevant null model.

---

## 6. Confidence intervals and honest reporting

You finish training three seeds and report $82.3\% \pm 0.1\%$ accuracy. This precision is almost certainly misleading. Here's why and how to fix it.

The standard error of the mean for $n$ i.i.d. samples with standard deviation $\sigma$ is $\sigma / \sqrt{n}$. For classification accuracy on a balanced binary task, $\sigma \approx \sqrt{p(1-p)} \approx 0.5$ at chance, declining to $\approx \sqrt{0.8 \cdot 0.2} \approx 0.4$ at $p=0.8$. With a validation set of 10,000 examples, the standard error is $0.4 / \sqrt{10000} = 0.004$ or 0.4%. Your three seeds give you only 2 degrees of freedom for variance estimation; the 95% confidence interval using the t-distribution with $t_{0.975, 2} \approx 4.30$ is $\pm 4.30 \cdot 0.004 / \sqrt{3} \approx \pm 1.0\%$. An honest report is $82.3\% \pm 1.0\%$ (95% CI, $n=3$ seeds, $N=10$k validation).

**Better practice: bootstrap confidence intervals.** Resample the validation set with replacement 1000 times, compute accuracy on each resample, take the 2.5th and 97.5th percentiles. This makes no parametric assumptions and captures dataset-specific variance structures. For a retrieval task with 1000 queries and 10 candidates each, the bootstrap reveals if your metric is dominated by a few easy or hard queries—information the standard error hides.

**Bayesian reporting.** A beta prior $\text{Beta}(1,1)$ (uniform) updated with $k$ successes and $n-k$ failures gives posterior $\text{Beta}(1+k, 1+n-k)$. The 95% credible interval for $k=8230, n=10000$ is approximately $[0.812, 0.834]$ or $81.2\%$ to $83.4\%$. This interval is slightly wider than the frequentist CI because it properly incorporates uncertainty in the variance estimate from limited data. In research contexts, reporting both point estimate and credible interval, with the posterior plotted, is the standard for honest communication.

---

## 7. Commit-then-reveal: a prediction checkpoint

Before reading the next paragraph, predict: You train two models on the same data. Model A has cross-entropy 1.2 nats; Model B has 1.5 nats. Which has higher accuracy? Write your answer and reasoning.

Most learners predict Model A, reasoning that lower loss implies better performance. This is often false. Cross-entropy rewards calibration; accuracy rewards top-1 discrimination. A model that is uncertain on many examples (high entropy in $q$) can have higher cross-entropy but still guess correctly when it is confident. A model that is overconfident and wrong on hard examples has low cross-entropy (because it "believes" its wrong answers) but low accuracy. The correct answer is "cannot determine from the information given; need to see the full distribution of probabilities."

The wrong intuition is "loss and performance are monotonically related." The corrected intuition is "loss measures calibration and discrimination jointly; accuracy measures only discrimination at a fixed threshold." This distinction matters when you optimize for cross-entropy but care about retrieval@K or human preference rankings. The optimal loss point for accuracy is often past the minimum loss point because you need to push the model past calibrated uncertainty into confident discrimination.

---

## 8. Misconception archaeology: the "better loss means better model" fallacy

**The wrong model, in the learner's likely words:** "I watched the training loss go down from 4.5 to 2.1. The model is clearly learning and getting better. I'll use the checkpoint at the end because that's when loss is lowest."

**The partial truth that produces it:** In convex optimization with infinite data, decreasing loss does imply convergence to a better solution. The partial model is "optimization progress equals model quality."

**The failure derivation:** Consider a finite training set with noisy labels. The model can decrease loss by memorizing the noise—assigning probability 0.99 to a mislabeled example. This decreases training loss but increases test loss. The minimum training loss is often past the minimum validation loss; this is the classic overfitting regime. The symptom in logs is training loss decreasing while validation loss increases after epoch $T$. The diagnostic is to track both curves and checkpoint at minimum validation loss, not final training loss.

**The residue under fatigue:** When reviewing logs quickly, you still catch yourself thinking "that run has lower loss, it must be better." The correction is to always ask: "Lower loss on what distribution? Measured with what variance? Relative to what baseline with what hyperparameter search budget?"

---

## 9. The production failure-mode taxonomy

**Failure mode 1: Silent leakage via metadata correlation.**  
*Signature:* Validation and test accuracy both high, but deployment on real user queries fails catastrophically.  
*Mechanism:* Train/test split preserved file-level independence but not user-level independence; the same user appears in both sets, and the model learns user-specific background correlations (camera angle, lighting setup) rather than task-relevant features.  
*First-check diagnostic:* Stratify splits by user ID, camera ID, or temporal cluster; check if performance drops when holding out entire clusters.

**Failure mode 2: Metric hacking via threshold selection.**  
*Signature:* Reported F1 score is 0.72, but ROC curve reveals classifier barely better than random; AUC is 0.58.  
*Mechanism:* Binary classification threshold was tuned on the test set to maximize F1, selecting a lucky operating point that won't replicate.  
*First-check diagnostic:* Always report AUROC or average precision alongside thresholded metrics; if AUROC < 0.7, threshold tuning is likely gaming the metric.

**Failure mode 3: Variance underestimation from small validation.**  
*Signature:* Paper reports 84.2% vs 83.8% baseline, claims significance; replication runs give 83.5% vs 83.7%.  
*Mechanism:* Validation set size $N$ was too small to estimate variance; reported standard error was $\sqrt{p(1-p)/N} \approx 0.4\%$ but true variance across seeds was $1.2\%$ due to optimization instability.  
*First-check diagnostic:* Run at least 5 seeds with different initialization and data ordering; report standard deviation across seeds, not standard error of the mean from one seed.

---

## 10. The compression sentence

Cross-entropy is the expected log price you pay for using model $q$ when reality is $p$, decomposing into irreducible entropy plus KL divergence from miscalibration, and the only honest way to report its value is with confidence intervals derived from multiple seeds on truly held-out data that shares no distributional shortcuts with the training set.

---

## 11. Transferability map: where this primitive travels

**To portfolio optimization:** The Kelly criterion maximizes expected log wealth, identical to minimizing cross-entropy between the true outcome distribution and the allocation. Overbetting (too confident) leads to ruin variance; underbetting leaves money on the table. The KL decomposition maps directly to opportunity cost plus miscalibration penalty.

**To Bayesian experimental design:** The expected information gain of an experiment is the expected KL divergence from prior to posterior. Choosing experiments to maximize this is the same mathematical move as choosing model updates to minimize cross-entropy: both are about expected reduction in surprise under the true distribution.

---

## 12. Bayesian prior-shift statement

**Prior you came in with:** "Loss going down means the model is learning and getting better; lower loss is always better; reported numbers in papers are ground truth."

**Prior you leave with:** "Loss is a random variable with variance that depends on batch size, dataset size, and distributional mismatch; lower loss on the wrong distribution is actively harmful; every reported number is a sample from a distribution whose width I must estimate before trusting the mean."

---

## 13. Falsifiability hook

If the following empirical result were established, this lesson would require substantial revision: "Models trained to convergence on standard cross-entropy consistently generalize better when training loss is minimized past the point of validation loss increase, contrary to early stopping prescriptions." This would suggest that cross-entropy minimization finds a simplicity bias in model space that overcomes overfitting to label noise, potentially invalidating the early-stopping diagnostic. Current evidence (established in Zhang et al. 2017 on deep network memorization; contested in recent grokking and double-descent work) does not support this, but a large-scale replication across modalities might.

---

## 14. Errata and freshness

As of recent literature (2024–2025), the decomposition of cross-entropy into entropy plus KL is settled mathematical fact, not contested. What remains contested is whether alternative losses (focal loss, label smoothing, logit clipping) provide systematic improvements in multimodal retrieval beyond calibration benefits. The experimental design principles—temporal stratification, user-level splits, bootstrap confidence intervals—are established best practice but inconsistently followed. The THOTH group's work on Vid2Seq and streaming dense captioning exemplifies careful experimental design; many concurrent video-language papers do not. The learner should verify current practices by checking recent proceedings at CVPR, NeurIPS, and ICLR for confidence interval reporting rates.

---

## 15. Cross-rung knitting

**From Rung 1, Lesson 01:** You learned that dot products and attention scores are geometric objects with shapes $[B, T, T]$ and variance scaling $1/\sqrt{d_k}$. This lesson adds the probabilistic layer: those scores become probabilities via softmax, and the quality of those probabilities is measured by cross-entropy, which decomposes into entropy plus KL. The geometric machinery and the probabilistic machinery are the same pipeline: tokens attend, scores normalize, probabilities are judged by comparison to reality.

**Forward to Rung 2:** Modern architectures (ViT, video transformers) use the same softmax-cross-entropy stack but at scale: thousands of tokens, millions of examples, variance propagation through depth. The batch-size variance calculations here become the gradient noise scale estimates that determine optimal batch size in large-scale training. The leakage patterns here become the temporal stratification requirements for video pretraining. You are now equipped to ask, of any architecture: "What is the cross-entropy of this model on a held-out temporal split, with what variance, relative to what baseline?"

---

## 16. Marking my own work

The derivation of the cross-entropy gradient is elementary and I am confident in it. The variance scaling argument for batch size is standard but the $1/\sqrt{B}$ factor assumes i.i.d. samples; real data has correlations that increase effective variance, a subtlety mentioned but not deeply explored. The bootstrap confidence interval recommendation is established practice, but the Bayesian beta-prior credible interval calculation assumes a uniform prior that may not be appropriate for all metrics; a more complete treatment would discuss prior sensitivity. The temporal stratification and near-duplicate detection advice reflects current THOTH group practice and broader ML systems wisdom, but specific threshold values (0.95 cosine similarity) are heuristic and should be validated on your specific embedding space.

---

## 17. Operational transfer challenge

**The challenge:** Take a small classification dataset (CIFAR-10 or a toy multimodal dataset of your choice). Train three models with different architectures or hyperparameters for at least 5 epochs each, saving checkpoints every epoch. Compute training loss, validation cross-entropy, and validation accuracy at each epoch. Produce:

1. A plot showing both training and validation loss curves, with error bars or shaded regions if you ran multiple seeds.
2. The epoch at which validation loss minimized; the accuracy at that epoch; and the accuracy at the final epoch. Compare.
3. A bootstrap 95% confidence interval for your best model's accuracy, computed by resampling the validation set 1000 times.
4. A written answer (one paragraph) to: "If I told you my training loss was 1.2 nats and my validation loss was 1.5 nats, what would you check first to decide if the model is overfitting, underfitting, or suffering from optimization noise?"

Threshold for success: You can explain why early stopping at minimum validation loss is or is not the same as maximizing validation accuracy for your specific model; you can compute a bootstrap CI without looking up the algorithm; and you can articulate why batch size affects the variance of your loss curves using the $1/\sqrt{B}$ argument.

Complete this challenge and verify your understanding before requesting Lesson 03.
