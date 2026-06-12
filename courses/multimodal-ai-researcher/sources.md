# Sources — Multimodal AI Researcher

Curated for a PhD start in the **THOTH** team ([Cordelia Schmid](https://cordeliaschmid.github.io/), Inria), aligned with [curriculum.md](./curriculum.md). The group’s recent thread runs from **large-scale video–language pretraining** (Vid2Seq, streaming dense captioning) through **multimodal retrieval and reasoning** to **vision-language robotics**. This list weights that trajectory while keeping foundations first.

**Pace assumption:** 8–12 h/week. Finish Rung 1 before heavy paper volume; revisit entries marked ★ when you enter a rung.

---

## How to use this list

1. **Follow the rung reading orders below** — they are the primary path.
2. **Global rank** breaks ties within a rung (lower number = higher priority).
3. **Type key:** Book · Course · Docs · Paper · Survey · Blog · Code
4. **Time** is active study (read + notes + minimal reproduction), not calendar weeks.
5. After Rung 3, skim group papers ([THOTH publications](https://thoth.inrialpes.fr/publications.html)) alongside the ranked entries.

---

## Master ranked list (40 entries)

| Rank | Entry | Type | Primary rung(s) | Time | Link |
|------|-------|------|-----------------|------|------|
| 1 | *Mathematics for Machine Learning* — Deisenroth, Faisal, Ong (Ch 2–5, 6, 8–9) | Book | 1 | 25 h | [mml-book.com](https://mml-book.com/) |
| 2 | *Deep Learning* — Goodfellow, Bengio, Courville (Ch 2–6, 8–9) | Book | 1 | 30 h | [deeplearningbook.org](https://www.deeplearningbook.org/) |
| 3 | PyTorch: 60-Minute Blitz + `torch.utils.data` + AMP docs | Docs | 1 | 8 h | [pytorch.org/tutorials](https://pytorch.org/tutorials/) |
| 4 | *Dive into Deep Learning* — Zhang et al. (Ch 3–5, 10–11, 13) | Book/Course | 1 | 20 h | [d2l.ai](https://d2l.ai/) |
| 5 | Karpathy: *micrograd* + *nanoGPT* (read + run) | Code | 1 | 10 h | [github.com/karpathy](https://github.com/karpathy) |
| 6 | CS231n (Stanford) — 2024 lectures on backprop, CNNs, training | Course | 1–2 | 15 h | [cs231n.stanford.edu](https://cs231n.stanford.edu/) |
| 7 | NeurIPS / ML reproducibility checklist + experiment logging (W&B or MLflow) | Docs | 1, 5 | 3 h | [neurips.cc/Conferences/2023/CallForPapers](https://neurips.cc/Conferences/2023/CallForPapers) |
| 8 | **Attention Is All You Need** — Vaswani et al., 2017 | Paper | 2 | 4 h | [arXiv:1706.03762](https://arxiv.org/abs/1706.03762) |
| 9 | The Illustrated Transformer — Alammar | Blog | 2 | 1 h | [jalammar.github.io/illustrated-transformer](https://jalammar.github.io/illustrated-transformer/) |
| 10 | **Deep Residual Learning for Image Recognition** — He et al., 2016 | Paper | 2 | 3 h | [arXiv:1512.03385](https://arxiv.org/abs/1512.03385) |
| 11 | **An Image is Worth 16x16 Words** (ViT) — Dosovitskiy et al., 2021 | Paper | 2 | 3 h | [arXiv:2010.11929](https://arxiv.org/abs/2010.11929) |
| 12 | **Learning Spatio-Temporal Features with 3D CNNs** (C3D) — Tran et al., 2015 | Paper | 2 | 3 h | [arXiv:1412.0767](https://arxiv.org/abs/1412.0767) |
| 13 | **Quo Vadis, Action Recognition?** (I3D / Kinetics) — Carreira & Zisserman, 2017 | Paper | 2 | 3 h | [arXiv:1705.07750](https://arxiv.org/abs/1705.07750) |
| 14 | **wav2vec 2.0** — Baevski et al., 2020 | Paper | 2 | 3 h | [arXiv:2006.11477](https://arxiv.org/abs/2006.11477) |
| 15 | **FlashAttention** — Dao et al., 2022 | Paper | 2 | 2 h | [arXiv:2205.14135](https://arxiv.org/abs/2205.14135) |
| 16 | **Learning Transferable Visual Models From Natural Language Supervision** (CLIP) — Radford et al., 2021 | Paper | 3 | 4 h | [arXiv:2103.00020](https://arxiv.org/abs/2103.00020) |
| 17 | **Scaling Up Visual and Vision-Language Representation Learning With Noisy Text Supervision** (ALIGN) — Jia et al., 2021 | Paper | 3 | 3 h | [arXiv:2102.05918](https://arxiv.org/abs/2102.05918) |
| 18 | **BLIP: Bootstrapping Language-Image Pre-training** — Li et al., 2022 | Paper | 3 | 4 h | [arXiv:2201.12086](https://arxiv.org/abs/2201.12086) |
| 19 | ★ **Multi-modal Transformer for Video Retrieval** — Gabeur et al. (Schmid), ECCV 2020 | Paper | 3 | 4 h | [arXiv:2006.04231](https://arxiv.org/abs/2006.04231) |
| 20 | **Frozen in Time: A Joint Video and Image Encoder for End-to-End Retrieval** — Bărbie et al., 2021 | Paper | 3 | 3 h | [arXiv:2104.00650](https://arxiv.org/abs/2104.00650) |
| 21 | **Flamingo: a Visual Language Model for Few-Shot Learning** — Alayrac et al., 2022 | Paper | 3 | 5 h | [arXiv:2204.14198](https://arxiv.org/abs/2204.14198) |
| 22 | **BLIP-2: Bootstrapping Language-Image Pre-training with Frozen Image Encoders and LLMs** — Li et al., 2023 | Paper | 3–4 | 4 h | [arXiv:2301.12597](https://arxiv.org/abs/2301.12597) |
| 23 | OpenCLIP / LAION engineering notes (reproduce small contrastive run) | Code | 3 | 8 h | [github.com/mlfoundations/open_clip](https://github.com/mlfoundations/open_clip) |
| 24 | **Denoising Diffusion Probabilistic Models** — Ho et al., 2020 | Paper | 4 | 5 h | [arXiv:2006.11239](https://arxiv.org/abs/2006.11239) |
| 25 | **High-Resolution Image Synthesis with Latent Diffusion Models** (Stable Diffusion) — Rombach et al., 2022 | Paper | 4 | 4 h | [arXiv:2112.10752](https://arxiv.org/abs/2112.10752) |
| 26 | ★ **Vid2Seq: Large-Scale Pretraining of a Visual Language Model for Dense Video Captioning** — Yang et al. (Schmid), CVPR 2023 | Paper | 4 | 5 h | [arXiv:2302.14115](https://arxiv.org/abs/2302.14115) |
| 27 | ★ **Streaming Dense Video Captioning** — Zhou et al. (Schmid), CVPR 2024 | Paper | 4 | 4 h | [CVPR 2024](https://openaccess.thecvf.com/content/CVPR2024/html/Zhou_Streaming_Dense_Video_Captioning_CVPR_2024_paper.html) |
| 28 | **VideoPoet: A Large Language Model for Zero-Shot Video Generation** — Kondratyuk et al., 2024 | Paper | 4 | 4 h | [arXiv:2312.14125](https://arxiv.org/abs/2312.14125) |
| 29 | **Gemini 1.5: Unlocking multimodal understanding across millions of tokens of context** — Google, 2024 | Paper | 4–6 | 4 h | [arXiv:2403.05530](https://arxiv.org/abs/2403.05530) |
| 30 | **Revisiting the Evaluation of Video Understanding** — survey of metric design | Survey | 5 | 3 h | [arXiv:2401.07813](https://arxiv.org/abs/2401.07813) |
| 31 | **WILDS: A Benchmark of in-the-Wild Distribution Shifts** — Koh et al., 2021 | Paper | 5 | 3 h | [arXiv:2012.07421](https://arxiv.org/abs/2012.07421) |
| 32 | **Datasheets for Datasets** — Gebru et al., 2021 | Paper | 5 | 2 h | [arXiv:1803.09010](https://arxiv.org/abs/1803.09010) |
| 33 | **On the Opportunities and Risks of Foundation Models** — Bommasani et al., 2021 (§ on multimodal) | Report | 5 | 6 h | [crfm.stanford.edu](https://crfm.stanford.edu/) |
| 34 | **Scaling Laws for Neural Language Models** — Kaplan et al., 2020 | Paper | 6 | 3 h | [arXiv:2001.08361](https://arxiv.org/abs/2001.08361) |
| 35 | **Training Compute-Optimal Large Language Models** (Chinchilla) — Hoffmann et al., 2022 | Paper | 6 | 3 h | [arXiv:2203.15556](https://arxiv.org/abs/2203.15556) |
| 36 | **ReAct: Synergizing Reasoning and Acting in Language Models** — Yao et al., 2023 | Paper | 6 | 3 h | [arXiv:2210.03629](https://arxiv.org/abs/2210.03629) |
| 37 | ★ **Towards Generalizable Vision-Language Robotic Manipulation: A Benchmark and LLM-guided 3D Policy** — Garcia et al. (Schmid), ICRA 2025 | Paper | 6 | 4 h | [arXiv:2401.07243](https://arxiv.org/abs/2401.07243) |
| 38 | **Vision-Language Models: A Survey** — Yin et al., 2023 | Survey | 3–6 | 5 h | [arXiv:2305.10447](https://arxiv.org/abs/2305.10447) |
| 39 | ELLIS Unit Heidelberg — Multimodal Learning unit readings (curated pointers) | Course | 3–6 | 4 h | [ellis.eu/units/heidelberg](https://ellis.eu/units/heidelberg) |
| 40 | Distinctive Image Features from Scale-Invariant Keypoints (SIFT) — Lowe, 2004 *(historical lineage)* | Paper | 2 | 2 h | [DOI:10.1109/CVPR.2003.1211471](https://doi.org/10.1109/CVPR.2003.1211471) |

★ = direct THOTH / Schmid-group lineage — prioritize before adjacent work at that rung.

---

## Reading order by rung

### Rung 1 — Foundations

**Goal:** Math fluency, PyTorch muscle memory, reproducible experiment habits.

| Order | Rank | Entry | Notes |
|-------|------|-------|-------|
| 1 | 1 | *Mathematics for Machine Learning* (selected chapters) | Focus: vectors, eigendecomposition, SVD, probability, information theory basics |
| 2 | 2 | *Deep Learning* (Ch 2–6) | Optimization, regularization, capacity — skip generative chapters for now |
| 3 | 3 | PyTorch 60-Minute Blitz + DataLoader/AMP | Pair with a single-GPU training script you own |
| 4 | 4 | *Dive into Deep Learning* (selected chapters) | Use as lab companion to PyTorch |
| 5 | 5 | Karpathy *micrograd* → *nanoGPT* | Implement, don’t just watch |
| 6 | 7 | Reproducibility checklist + logging | Seed everything; log hyperparams from day one |
| 7 | 6 | CS231n (first half) | Backprop and CNN training loops — bridges to Rung 2 |

**Exit criterion:** Train a small classifier from scratch with fixed seeds, saved configs, and a one-page error analysis.

---

### Rung 2 — Modern Architectures

**Goal:** Transformer internals, vision backbones, video/audio representations.

| Order | Rank | Entry | Notes |
|-------|------|-------|-------|
| 1 | 8 | Attention Is All You Need | Derive attention complexity; implement scaled dot-product |
| 2 | 9 | Illustrated Transformer | Sanity-check mental model before ViT |
| 3 | 10 | ResNet | Baseline for “modern” vision pre-transformer |
| 4 | 11 | ViT | Patch embedding + positional encoding patterns reused everywhere |
| 5 | 40 | SIFT (historical) | Understand Schmid’s retrieval lineage → learned features |
| 6 | 12 | C3D | 3D conv feature tubes — context for video transformers |
| 7 | 13 | I3D / Kinetics | Two-stream → inflated 3D; group’s video roots |
| 8 | 14 | wav2vec 2.0 | Contrastive/self-supervised audio — parallels CLIP-style pretraining |
| 9 | 15 | FlashAttention | Memory/compute limits at scale |
| 10 | 6 | CS231n (second half) | Detection, localization, modern training tricks |

**Exit criterion:** Reimplement a minimal ViT on CIFAR; forward-pass a pretrained video backbone on 16 frames.

---

### Rung 3 — Multimodal Alignment

**Goal:** Contrastive objectives, joint embedding spaces, cross-modal fusion.

| Order | Rank | Entry | Notes |
|-------|------|-------|-------|
| 1 | 16 | CLIP | Core contrastive image–text template |
| 2 | 17 | ALIGN | Web-scale noisy supervision — data matters as much as loss |
| 3 | 23 | OpenCLIP reproduction | **Curriculum week-3 project:** toy CLIP on subset |
| 4 | 19 ★ | Multi-modal Transformer for Video Retrieval | Group’s fusion design for video–text |
| 5 | 20 | Frozen in Time | Joint image–video encoder; retrieval metrics |
| 6 | 18 | BLIP | Unified understanding + generation bridge |
| 7 | 21 | Flamingo | Cross-attention perceiver; few-shot multimodal |
| 8 | 22 | BLIP-2 | Q-Former as lightweight connector to LLMs |
| 9 | 38 | VLM Survey (§ alignment & retrieval) | Map the landscape; note open problems |

**Exit criterion:** Train/evaluate a CLIP-style model; report R@1/R@5 on a small video–text or image–text split.

---

### Rung 4 — Generative Multimodal Models

**Goal:** Diffusion, autoregressive multimodal models, conditioning and controllability.

| Order | Rank | Entry | Notes |
|-------|------|-------|-------|
| 1 | 24 | DDPM | Forward/reverse process, training objective |
| 2 | 25 | Latent Diffusion (Stable Diffusion) | Latent space + text conditioning |
| 3 | 26 ★ | Vid2Seq | Autoregressive visual-language pretraining for dense captions |
| 4 | 27 ★ | Streaming Dense Video Captioning | Online/streaming inference — group frontier |
| 5 | 28 | VideoPoet | Tokenized video + autoregressive LM |
| 6 | 29 | Gemini 1.5 (multimodal sections) | Long-context video understanding at scale |
| 7 | 22 | BLIP-2 (revisit) | Connector modules for conditioning LLMs |

**Exit criterion:** Sample from a pretrained diffusion model with guidance; summarize Vid2Seq architecture in one diagram.

---

### Rung 5 — Evaluation and Safety

**Goal:** Rigorous benchmarks, failure modes, data governance.

| Order | Rank | Entry | Notes |
|-------|------|-------|-------|
| 1 | 30 | Video understanding evaluation survey | Metric pitfalls (n-gram vs semantic, temporal grounding) |
| 2 | 31 | WILDS | Distribution shift — don’t overfit val |
| 3 | 32 | Datasheets for Datasets | Document provenance before training |
| 4 | 33 | Foundation Models report (multimodal §) | Capability vs risk framing |
| 5 | 7 | Reproducibility checklist (revisit) | Pre-submission habit |
| 6 | 38 | VLM Survey (§ evaluation) | Standard benchmarks: VQA, retrieval, captioning |

**Exit criterion:** Evaluation protocol doc for one task: metrics, splits, failure buckets, data card.

---

### Rung 6 — Frontier Research

**Goal:** Scaling, data curation, agents/reasoning, publishable project loop.

| Order | Rank | Entry | Notes |
|-------|------|-------|-------|
| 1 | 34 | Scaling laws (Kaplan) | Compute/data/model size tradeoffs |
| 2 | 35 | Chinchilla | Compute-optimal training — revise scaling intuition |
| 3 | 38 | VLM Survey (full) | Identify 2–3 open problems aligned with THOTH |
| 4 | 29 | Gemini 1.5 | Long-video multimodal context |
| 5 | 36 | ReAct | Tool use + reasoning loop |
| 6 | 37 ★ | VL robotic manipulation benchmark (Schmid) | Vision-language → action — group direction |
| 7 | 39 | ELLIS multimodal readings | European research network context (Schmid is ELLIS fellow) |
| 8 | — | THOTH publications page (latest 12 months) | Continuous; treat as rank 0 each semester |

**Exit criterion:** One-page research proposal with hypothesis, baseline (from Rungs 3–4), evaluation plan (Rung 5), and compute/data budget (Rung 6).

---

## Suggested first-semester spine (12 weeks @ ~10 h/week)

| Weeks | Rung | Focus |
|-------|------|-------|
| 1–2 | 1 | Ranks 1–3 + baseline knowledge map |
| 3–4 | 1–2 | Ranks 4–5, 8–9 |
| 5–6 | 2 | Ranks 10–13 |
| 7–8 | 3 | Ranks 16, 19 ★, 23 (CLIP reproduction) |
| 9–10 | 3–4 | Ranks 18, 26 ★ |
| 11–12 | 4–5 | Ranks 27 ★, 30–32 + draft eval protocol |

---

## Adjacent material (unranked)

- **How to read a paper:** [Approaching (Almost) Any Machine Learning Problem](https://github.com/abhishekkrthakur/approachingalmost) — Abhishek Thakur; paper-reading workflow.
- **PhD skills:** [How to Write a Great Research Paper](https://www.microsoft.com/en-us/research/academic-program/write-great-research-paper/) — Simon Peyton Jones.
- **Video grounding:** **Frozen in Time** follow-ups (InternVideo, UMT) once MMVT and Vid2Seq are solid.
- **Group context:** [MAR 2025 keynote](https://marworkshop.github.io/cvpr25/speaker-details.html) — Schmid on multi-stage video reasoning (when recording available).

---

## Maintenance

- Re-rank after your first supervisor meeting: swap entries toward your assigned subtopic (dense video captioning, retrieval, robotics, 3D).
- When a source is superseded (e.g., a new THOTH preprint), add it with rank tied to the paper it replaces and note the deprecation in *reviews/*.

*Last updated: 2026-05-28 — aligned to curriculum scaffold, currentRung: Rung 1.*
