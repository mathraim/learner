# Rung 1 Knowledge Diagnostic — 2026-05-28

> **Outcome status:** ✅ Skill steps 1–3 complete · **0/24 scored** · Lesson 01 taught 2026-05-29 (calibration unverified)  
> **Start:** Answer **P1** below or in chat → continue through §3 → paste in §4 → say **"grade my diagnostic"**

## START HERE — P1 (answer now)

Unit vectors $q, k \in \mathbb{R}^d$, $q^\top k = 0.6$.

1. **Before calculating:** is $\|q+k\|^2$ greater than, equal to, or less than 2? Why?
2. Compute $\|q+k\|^2$.
3. What is $\cos\angle(q,k)$?

```text
Answer:
Mechanism:
Confidence: [1-5] —
```

Paste into **§4** or reply in chat. Then P2–P24 in §3.

**Skill:** `knowledge-diagnostician`  
**Topic:** Rung 1 — Foundations ([curriculum.md](../curriculum.md))  
**Mode:** Thorough (24 probes) — confirmed  
**Delivery:** Batch default — all probes in §3; answer in §4 or chat (say **one-at-a-time** to go probe-by-probe here)  
**Session status:** **Awaiting responses — 0/24 scored** · `progress.json` marks `diagnose-rung-1` complete (2026-05-28) — grading still needed for calibration  
**Purpose:** Probe mechanism-level understanding *before* `ultimate-teacher` begins

---

## Diagnostic Report

**Level estimate:** **L2–L3 — Curious learner / Student (unverified).** Curriculum self-report is beginner-to-intermediate, but no artifacts (journal, exercises, projects, prior probe answers) confirm mechanism ownership; defaulting to L2–L3 per skill ladder until probe performance overrides.

**Confirmed knowledge**
- Can orient to a structured learning path (curriculum, sources curated for THOTH/Schmid alignment).
- Recognizes Rung 1 scope: linear algebra for embeddings/optimization, probability & experimental design, PyTorch & reproducibility.
- *No mechanism-level knowledge confirmed yet* — zero graded probes.

**Fragile spots**
- **Entire Rung 1 stack unverified.** Recognition of topic names ≠ ability to predict behavior under bad input.
- **Linear algebra for ML** — likely fragile if attention/embedding geometry cannot be traced on concrete tensors (typical gap at L2–L3 boundary).
- **Experimental hygiene** — PhD-relevant (pretrain/fine-tune leakage, metric uncertainty) untested; `train/test leakage blindness` is a common hidden spot.
- **PyTorch training loops** — tutorial familiarity often masks `local-step/global-result confusion` (scheduler placement, grad accumulation, eval mode).

**Hard misconceptions**
- *None confirmed* — no learner responses yet. Watch for these patterns when grading:
  - `formula-as-magic model` on dot products / cross-entropy / attention shapes
  - `dimensional blindness` on batch × seq × dim tensors
  - `train/test leakage blindness` on LAION → MSR-VTT eval scenarios
  - `loss-is-the-goal model` on train↓ val↑ bug hunts
  - `embedding-as-meaning model` on cosine similarity without normalization

**Recommended teaching entry point**
- Start `ultimate-teacher` at **L2 on PyTorch training-loop mechanics + L3 on tensor-shape tracing for attention/linear layers**, because these are the highest-leverage discriminators for Rung 1 exit (train a classifier from scratch with reproducible config) and they gate Rung 2 (transformer internals) without hiding gaps behind library calls.

**Recommended next move**
- **Answer probes one at a time in chat** (est. 90–120 min total). Each answer must include **mechanism (why) + confidence (1–5) + why that confidence**.
- After each response: grader scores probe, updates §5, revises this report incrementally.
- Full batch remains in §3 if you prefer to submit all 24 at once instead.
- **Do not** invoke `ultimate-teacher` or start Rung 2 until diagnostic complete and no pillar is majority `wrong-with-confidence`.

---

## 1. Evidence reviewed (pre-probe)

| Artifact | Finding |
|----------|---------|
| `journal.md`, `weak-spots.md` | Empty |
| `exercises/`, `projects/`, `lessons/` | No files |
| `curriculum.md` | Self-report: beginner-to-intermediate; Rung 1 active |
| `sources.md` | Reading list present; no completion markers |
| Prior probe file | Superseded by this skill-compliant diagnostic |

---

## 2. Rung 1 exit bar (what probes must predict)

| Pillar | Exit bar |
|--------|----------|
| **A. Linear algebra** | Trace shapes through $XW+b$, $QK^\top$; explain why normalization matters for contrastive logits |
| **B. Probability & experiments** | Design non-leaky splits; interpret metric uncertainty; relate CE to KL |
| **C. PyTorch & reproducibility** | Ship a training loop; localize bugs; fix seeds, checkpoints, configs |

---

## 3. Probe batch (24)

For every probe: **answer + mechanism (why) + confidence (1–5) + why that confidence**.

| ID | Type | Pillar | Probe |
|----|------|--------|-------|
| **P1** | predict-the-output | A | Unit vectors $q,k \in \mathbb{R}^d$, $q^\top k = 0.6$. **Before calculating:** is $\|q+k\|^2$ greater than, equal to, or less than 2? Then compute it. What is $\cos\angle(q,k)$? |
| **P2** | predict-the-output | A | $X \in \mathbb{R}^{B \times d}$, $W \in \mathbb{R}^{d \times h}$, $Y = XW + b$. State shapes of $Y$ and $b$. If $B=32, d=768, h=256$, how many multiply-adds in one forward pass of this layer (order of magnitude)? |
| **P3** | failure-mode | A | Attention scores explode (NaN after softmax). You suspect $\frac{QK^\top}{\sqrt{d}}$. **Which two knobs** do you check first besides learning rate? |
| **P4** | inversion | A | "Cosine similarity equals dot product." **What condition must hold** on the vectors for this to be true? If false, give a counterexample with two 2-D vectors. |
| **P5** | transfer | A | PCA keeps top-$k$ singular values of centered $X$. **Same math, new domain:** what does $k$ control in a low-rank approximation of image-patch embeddings before a ViT? |
| **P6** | teach-back | A | Explain to a peer **without** saying "attention matrix": how $Q,K,V$ produce a weighted mix of value vectors. Use one concrete $T=3$ sentence. |
| **P7** | adversarial-trick | A | "If $A$ is invertible, eigenvalues of $A$ and $A^\top$ are identical, so eigendecomposition always suffices for SVD." **Agree or disagree?** What breaks for a general (non-square) embedding matrix $X \in \mathbb{R}^{n \times d}$? |
| **P8** | predict-the-output | A | $Q,K \in \mathbb{R}^{B \times T \times d}$. Per batch item, shape of $QK^\top$? If $T=128, d=64$, order of magnitude of entries in $QK^\top$ before scaling if entries of $Q,K$ are i.i.d. $\mathcal{N}(0,1)$? |
| **P9** | failure-mode | B | Training CE ↓ but validation CE ↑ after epoch 5. **Name two distinct mechanisms** (not "overfitting" alone — what *operational* thing do you inspect?). |
| **P10** | predict-the-output | B | Mini-batch gradient is unbiased, per-sample variance $\sigma^2$, batch size $B$. Variance of the **batch-mean** gradient? If you double $B$, what happens to gradient noise and wall-clock per epoch (qualitative)? |
| **P11** | inversion | B | Two events are **independent**. Which equality must hold: $P(A|B)=P(A)$, $P(A,B)=P(A)+P(B)$, or both? Give a scenario where the wrong choice would mislead an A/B test. |
| **P12** | failure-mode | B | Pretrain LAION → fine-tune MSR-VTT → eval MSR-VTT test (IDs held out). Val accuracy still looks **too good**. **Two leakage paths** that do not require test IDs in the train split. |
| **P13** | transfer | B | Cross-entropy $H(p,q)$ on one-hot $p$. **Transfer:** show how this equals $-\log q_{\text{correct class}}$. Why is CE **not** symmetric in $p$ and $q$? |
| **P14** | teach-back | B | A colleague reports "82% ± 0.1% accuracy." Explain in one paragraph why that precision is misleading on one split, and what you'd report instead. |
| **P15** | adversarial-trick | B | "p-value 0.01 means the alternative is 99% likely true." Correct this **without** jargon soup. When would a low p-value still not justify deploying model B over A? |
| **P16** | predict-the-output | B | Compare two CLIP runs differing only in temperature $\tau$. **List four** non-$\tau$ factors that must be fixed for a fair comparison. |
| **P17** | failure-mode | C | `loss.backward()` called **twice** without `zero_grad()`. What happens to `.grad` tensors? What symptom in logged weight norms might you see? |
| **P18** | predict-the-output | C | `x` shape `[64, 3, 32, 32]`, `nn.Conv2d(3, 16, 3, padding=1)`. Output shape? If you `permute(0,2,3,1)` then call `.view(64, -1)`, when can `.view` **fail**? |
| **P19** | failure-mode | C | Bug hunt — name **two** issues (one subtle):<br>`model.train()`<br>`for x,y in loader:`<br>&nbsp;&nbsp;`optimizer.zero_grad()`<br>&nbsp;&nbsp;`logits = model(x)`<br>&nbsp;&nbsp;`loss = F.cross_entropy(logits, y)`<br>&nbsp;&nbsp;`loss.backward()`<br>&nbsp;&nbsp;`optimizer.step()`<br>&nbsp;&nbsp;`scheduler.step()` # CosineAnnealingLR |
| **P20** | inversion | C | Mixed precision (AMP): **which ops stay fp32** and why? What failure mode appears if loss scaling is wrong? |
| **P21** | transfer | C | DataLoader: `num_workers=4`, `pin_memory=True`, `shuffle=True`. **Transfer** to a multi-GPU setup: which of these flags change meaning or require pairing with another mechanism? |
| **P22** | teach-back | C | Walk through a minimal `train_one_epoch` (device transfer, forward, backward, **grad clip norm 1.0**, step). One sentence: where do `model.eval()` and `torch.no_grad()` go for validation? |
| **P23** | predict-the-output | C | OOM on larger batch, **no architecture change**. Name **four** levers. Which preserves effective batch size while cutting memory? |
| **P24** | transfer | C+D | **Rung 1 capstone design:** ≤10 bullets — CIFAR-10 classifier (splits, augmentations, optimizer/schedule, metrics, logging, seeds). If val acc stalls at 60%, **one** diagnostic you'd run first and what outcomes would mean. |

---

## 4. Learner responses

*(Paste answers here. Template per probe:)*

```
P1: [answer]
Mechanism: [...]
Confidence: [1-5] — [...]
```

### Responses


---

## 5. Score sheet (grader fills after submission)

Score labels: `correct-with-mechanism` · `correct-but-shallow` · `partial` · `wrong-and-knows-it` · `wrong-with-confidence`

| ID | Score | Notes (mechanism quality, misconception pattern if any) |
|----|-------|----------------------------------------------------------|
| P1 | | |
| P2 | | |
| P3 | | |
| P4 | | |
| P5 | | |
| P6 | | |
| P7 | | |
| P8 | | |
| P9 | | |
| P10 | | |
| P11 | | |
| P12 | | |
| P13 | | |
| P14 | | |
| P15 | | |
| P16 | | |
| P17 | | |
| P18 | | |
| P19 | | |
| P20 | | |
| P21 | | |
| P22 | | |
| P23 | | |
| P24 | | |

### Pillar rollup

| Pillar | Probes | CWM | Shallow | Partial | Wrong (honest) | Wrong (confident) |
|--------|--------|-----|---------|---------|----------------|-------------------|
| A — Linear algebra | P1–P8 | | | | | |
| B — Probability & experiments | P9–P16 | | | | | |
| C — PyTorch & repro | P17–P24 | | | | | |

### Level mapping (post-grade)

| Pattern | Likely level | Rung 1 implication |
|---------|--------------|------------------|
| Mostly wrong-and-knows-it | L1–L2 | Full foundations block (sources ranks 1–7) |
| Mix shallow + partial | L2–L3 | Targeted refresh + capstone |
| Repeated CWM on standard cases | L3 | Pass Rung 1 with capstone |
| CWM + transfer on P5,P13,P21,P24 | L3–L4 | Accelerate toward Rung 2 |

---

## 6. Grader answer key (hidden until attempt)

<details>
<summary>Reveal after attempting probes</summary>

- **P1:** $>2$; $\|q+k\|^2 = 2 + 2(0.6) = 3.2$; $\cos\theta = 0.6$
- **P2:** $Y \in \mathbb{R}^{B \times h}$, $b \in \mathbb{R}^{h}$; MACs $\approx Bdh = 32 \cdot 768 \cdot 256 \approx 6.3\text{M}$
- **P3:** $\sqrt{d}$ scaling; temperature/softmax clip; fp16 overflow; init scale; layernorm placement
- **P4:** Unit norms; e.g. $[1,0]\cdot[2,0]=2 \neq \cos$ without normalization
- **P5:** Rank-$k$ subspace capturing most variance; compression vs reconstruction error
- **P6:** Scores from $q,k$; softmax weights on $v_i$; weighted sum — no hand-wave "attention"
- **P7:** Disagree for SVD story; need SVD of $X$, not eigendecomp of non-square $X$ directly; $A^\top A$ trick for right singular vectors
- **P8:** $T \times T$; entries scale ~ $\mathcal{N}(0, d)$ before `/√d` → unit variance-ish
- **P9:** Overfit; bad augment/leakage; LR too high late; broken eval (train mode); label noise mismatch
- **P10:** $\sigma^2/B$; noise ↓, more compute per epoch
- **P11:** First only; sum rule wrong for joint; false A/B if dependence ignored
- **P12:** Near-duplicate captions in LAION; benchmark memorization; hyperparam tuning on test; temporal/frame leakage across splits
- **P13:** One-hot kills sum; asymmetric roles (true vs model)
- **P14:** Single-split; binomial CI / bootstrap / multiple seeds
- **P15:** p-value ≠ posterior; small effect, underpowered, peeking, multiple comparisons, useless metric
- **P16:** Seed, batch size, augment, data order, eval protocol, weight init, precision, etc.
- **P17:** Gradients accumulate (2×); exploding effective step
- **P18:** `[64,16,32,32]`; view fails if non-contiguous after permute
- **P19:** Scheduler step per-batch vs per-epoch; missing device transfer; no val eval mode — pick two valid
- **P20:** Loss scaling, softmax, reductions often fp32; underflow/NaN in fp16 grads
- **P21:** `DistributedSampler` replaces shuffle on each rank; pin_memory still helps H2D
- **P22:** Standard loop + `clip_grad_norm_`; val: `eval()` + `no_grad()`
- **P23:** Smaller batch, AMP, grad accumulation, checkpointing, empty_cache; accumulation preserves effective batch
- **P24:** Standard CIFAR recipe + confusion matrix / LR finder / overfit single batch test

</details>

---

## 7. Changelog

| Date | Event |
|------|-------|
| 2026-05-28 | Initial instrument (non-skill format) |
| 2026-05-28 | Rebuilt per `knowledge-diagnostician` — 24 mechanism probes, L2–L3 prior, awaiting responses |
| 2026-05-28 | Skill blueprint steps 1–3 complete; steps 4–7 blocked on learner responses |
| 2026-05-29 | Session resumed — `knowledge-diagnostician` SKILL.md added; P1 opened in chat |
| 2026-05-29 | Re-invoked — instrument verified complete (steps 1–3 ✅); steps 4–7 blocked on learner answers |
| 2026-05-29 | Added START HERE (P1 inline) for immediate probe entry |
| 2026-05-29 | Full probe list echoed in chat for batch reply |

### Skill blueprint status

| Step | Status |
|------|--------|
| 1. Confirm topic + mode | ✅ Rung 1 · thorough (24 probes) |
| 2. Delivery preference | ✅ Batch default (§3–§4); one-at-a-time on request in chat |
| 3. Build probes (all 6 types) | ✅ predict×8 · failure×6 · inversion×3 · transfer×4 · teach-back×3 · adversarial×2 |
| 4. Confidence follow-up per answer | ⏳ Awaiting first response |
| 5. Score each probe | ⏳ 0/24 |
| 6. Track confident-wrong | ⏳ |
| 7. Final calibrated report | ⏳ Preliminary only (§ Diagnostic Report) |

---

*Next: complete §4 → request grading → updated Diagnostic Report + `weak-spots.md` + invoke `ultimate-teacher`.*
