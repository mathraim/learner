# Lesson 03 — The Training Loop as a State Machine: Reproducibility, Debugging, and the OOM War

Imagine inheriting a video-language training codebase with 12,000 lines of PyTorch. Training starts, loss decreases for six hours, then validation accuracy collapses to 12% (random baseline is 10%). You suspect `model.train()` stayed on during evaluation—BatchNorm statistics drifted, dropout remained active. You fix that. Next run: Out Of Memory at epoch 3. You decrease batch size; now gradients explode instead. You add gradient clipping; now learning rate seems wrong. After 47 configuration permutations, you discover three bugs simultaneously: `scheduler.step()` was called every batch instead of every epoch, `pin_memory=True` without `non_blocking=True` transfers caused GPU idle time that masked a synchronization bug, and your seed-setting function forgot `torch.cuda.manual_seed_all()`. The codebase worked for the previous researcher because their exact driver version, PyTorch 1.13, and two-GPU setup accidentally avoided the race condition. This is not debugging. This is archaeology through a garbage heap. The training loop is a state machine with 8–12 critical state transitions; every bug is a transition executed at the wrong time or forgotten entirely. This lesson installs that state machine in your head—executable, inspectable, and reproducible.

---

## 1. The training loop as a formal state machine

Consider the minimal honest training loop not as Python syntax but as a sequence of state transitions on four memory arenas: **parameters** $\theta$ (model weights), **optimizer state** (momentum buffers, adaptive learning rate estimates), **gradients** $\nabla_\theta L$ (transient, zeroed before backward), and **data pipeline state** (shuffle RNG, augmentation RNG, worker processes).

The canonical sequence:

1. **Initialize:** $\theta \leftarrow \theta_0$ (seeded initialization or checkpoint load). Optimizer state $\leftarrow 0$ or loaded. RNG seeds fixed for Python, NumPy, Torch CPU, Torch CUDA.

2. **Epoch begin:** Data loader shuffles (if training), worker processes fork or spawn with inherited RNG state.

3. **Batch load:** Host tensors created; `pin_memory` copies to page-locked host RAM if enabled.

4. **Device transfer:** Tensors move GPU; `non_blocking=True` allows overlap with compute if `pin_memory=True`.

5. **Forward:** $\hat{y} = f(x; \theta)$. Autograd builds computation graph.

6. **Loss compute:** $L = \mathcal{L}(\hat{y}, y)$.

7. **Backward:** $\nabla_\theta L$ accumulated into `.grad` attributes (note: accumulated, not overwritten—this matters).

8. **Optimizer step:** $\theta \leftarrow \theta - \eta \cdot \text{update}(\nabla_\theta L, \text{optimizer state})$.

9. **Scheduler step (epoch-level):** $\eta \leftarrow \text{schedule}(\eta, \text{epoch})$.

10. **Validation:** Model in eval mode; no grad; metrics computed.

11. **Checkpoint:** $\theta$, optimizer state, RNG state, epoch counter atomically written.

Every bug is a violation of this protocol: calling step 8 before step 7 (optimizer step without gradients), calling step 9 at batch frequency (learning rate schedule destroyed), forgetting step 4's `non_blocking` (GPU idle, performance lie), or executing step 5 in the wrong mode (train vs eval) causing parameter updates to wrong statistics.

---

## 2. Reproducibility: the four RNG domains and their coupling

PyTorch reproducibility requires controlling four separate random number generators: Python's `random` module (affecting data loader worker initialization and some augmentations), NumPy's global RNG (used by many dataset transforms and preprocessing utilities), PyTorch's CPU RNG (for initialization, dropout, data shuffling), and PyTorch's CUDA RNG (for GPU kernels including dropout, sampling, and some convolution algorithms). Each domain has independent state; setting only one produces apparent reproducibility that breaks when data augmentation changes or when moving from CPU to GPU.

The complete seeding function:

```python
def seed_all(seed: int):
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)
    torch.cuda.manual_seed_all(seed)
    torch.backends.cudnn.deterministic = True
    torch.backends.cudnn.benchmark = False
    os.environ['PYTHONHASHSEED'] = str(seed)
```

`torch.backends.cudnn.deterministic = True` forces CuDNN to use only deterministic convolution algorithms; some algorithms are faster but produce different results on different runs due to floating-point reduction order. `torch.backends.cudnn.benchmark = False` disables autotuning that measures kernel timings and selects different algorithms per run based on hardware timing noise. The `PYTHONHASHSEED` controls Python's string hashing, affecting data loader worker initialization ordering in some PyTorch versions.

**Worked example (numerical).** Train a 2-layer MLP on MNIST for 3 epochs with seed 42, full determinism. Save checkpoint after epoch 2. Resume from checkpoint with identical seed. Final epoch 3 loss must match within $10^{-6}$ relative. If it differs by $>0.1\%$, one of: (a) RNG state not saved/restored, (b) DataLoader worker RNG not controlled, (c) CuDNN nondeterminism, or (d) BatchNorm running statistics not properly handled in eval during checkpoint validation.

**Hidden depth:** Even with full seeding, `torch.utils.data.DataLoader` with `num_workers > 0` uses process spawning that inherits RNG state at fork time. If you seed after DataLoader creation, workers have stale RNG. Correct order: seed, then create DataLoader, then iterate. Some augmentations use OpenCV or PIL randomness not captured by PyTorch seeding; these require explicit seeding in worker initialization functions.

---

## 3. The train/eval mode transition and its hidden state

`model.train()` and `model.eval()` are not documentation hints; they are mode switches affecting layer behavior. In training mode: Dropout layers randomly zero activations with probability $p$; BatchNorm layers use current batch statistics ($\mu_B, \sigma_B^2$) for normalization and update running statistics $(\mu_{run}, \sigma_{run}^2)$ via exponential moving average with momentum $\alpha$:

$$\mu_{run} \leftarrow (1-\alpha)\mu_{run} + \alpha\mu_B, \quad \sigma_{run}^2 \leftarrow (1-\alpha)\sigma_{run}^2 + \alpha\sigma_B^2.$$

In evaluation mode: Dropout becomes identity; BatchNorm uses frozen running statistics: $\hat{x} = (x - \mu_{run})/\sqrt{\sigma_{run}^2 + \epsilon}$.

**Failure mode: The validation loss lie.** If you forget `model.eval()` during validation, BatchNorm updates its running statistics on validation batches—typically smaller, potentially different distribution. After several epochs, running statistics drift from training distribution; validation loss becomes unpredictable and often lower (artifact of batch statistics matching evaluation data better). The model appears to improve while actually degrading.

**Diagnostic:** Plot BatchNorm running mean variance across epochs. Healthy: smooth convergence. Validation-without-eval bug: sudden jumps at epoch boundaries coinciding with validation phases.

---

## 4. Optimizer step, scheduler step, and the per-epoch contract

The SGD update rule with momentum:

$$v_{t+1} = \beta v_t + \nabla_\theta L_t, \quad \theta_{t+1} = \theta_t - \eta v_{t+1}.$$

The optimizer step computes this; the scheduler step modifies $\eta$. Critical invariant: optimizer steps per epoch = batches per epoch; scheduler steps per epoch = 1 (for epoch-level schedulers) or batches per epoch (for batch-level schedulers like one-cycle). Calling `scheduler.step()` every batch with `CosineAnnealingLR` designed for epoch-level decay reduces learning rate to near-zero by epoch 2; training stalls silently. Calling it never leaves learning rate at initial value; convergence is wrong-speed, not obviously broken.

**Commit-then-reveal:** You train 5 epochs, batch size 64, dataset size 12,800. Cosine annealing with $T_{max}=5$. Predict: how many optimizer steps? How many scheduler steps? 

Optimizer steps: $5 \times (12800/64) = 1000$. Scheduler steps (epoch-level): 5. If your code accidentally calls `scheduler.step()` every batch, you execute 1000 scheduler steps; learning rate follows $\cos^2(1000 \cdot \pi / (2 \cdot 5))$ which has completed 100 full cosine periods and lands at effectively random phase. Training becomes non-monotonic in a way that masquerades as "needs more tuning."

---

## 5. Gradient accumulation: trading memory for effective batch size

When a single batch of size $B$ causes OOM, gradient accumulation splits $B$ into $N$ micro-batches of size $B/N$, computes gradients for each, accumulates into `.grad` without calling `optimizer.step()`, then steps once after the $N$-th micro-batch. Effective batch size remains $B$; memory consumption reduces to $B/N$ forward/backward graphs simultaneously held.

The implementation contract:

```python
for i, (x, y) in enumerate(loader):
    is_accumulation_step = (i % accumulation_steps != 0)
    
    with torch.cuda.amp.autocast(enabled=use_amp):
        logits = model(x)
        loss = loss_fn(logits, y) / accumulation_steps  # Scale loss!
    
    scaler.scale(loss).backward()
    
    if not is_accumulation_step:
        scaler.step(optimizer)
        scaler.update()
        optimizer.zero_grad(set_to_none=True)
```

Loss scaling by $1/N$ is essential: `backward()` accumulates gradients; summing $N$ unscaled losses produces gradients $N$× larger than single-batch training. The optimizer step then over-shoots; effective learning rate increases $N$-fold silently.

**Quantitative bound.** With accumulation steps $N=4$, effective batch size quadruples. If base learning rate $\eta=0.001$ worked for $B=32$, naive accumulation without loss scaling behaves like $\eta_{effective}=0.004$; convergence may diverge or plateau. With proper scaling, dynamics match $B=128$ training from step 1; warmup may be needed if first steps are too aggressive for accumulated statistics.

---

## 6. AMP (Automatic Mixed Precision): the scale dance

AMP trains with FP16 weights and gradients where safe, FP32 for reduction-sensitive operations. The critical mechanism is loss scaling: gradients underflow in FP16's $2^{-24} \approx 6 \times 10^{-8}$ minimum representable. AMP multiplies loss by scale factor $S$ (default 65536), backpropagates, divides gradients by $S$ before optimizer step. If any gradient overflows (becomes Inf/NaN), the step is skipped and $S$ is halved; if no overflow for 2000 steps, $S$ doubles up to maximum $2^{24}$.

**Production failure mode: The silent underflow.** If your loss is naturally small (0.01), scaling to 655.36 may not prevent underflow in final layer gradients. Gradients become exactly zero; weights don't update; training loss plateaus at initialization level. Standard logs show "training proceeding normally." Diagnostic: check `scaler.get_scale()` history; if flat at minimum for thousands of steps while loss flat, underflow suspected. Check gradient histograms for exact zeros in FP16 ranges.

**Worked numerical regime.** Loss = 0.1, FP16 minimum normal = $6.1 \times 10^{-5}$. Gradient of loss w.r.t. logits (softmax Jacobian) is $q - p$, bounded in $[-1, 1]$. Chain rule through layers: gradient product can reach $10^{-10}$ in deep networks. With scale 65536, smallest representable gradient after descaling is $10^{-10} / 65536 \approx 1.5 \times 10^{-15}$, below FP32 but above FP16 underflow. In practice, 10+ layer gradients in early layers frequently underflow without scaling. With scale, safe; without, zero.

---

## 7. OOM: memory accounting and the four levers

GPU memory consumption in training comprises: (1) model parameters and optimizer state, (2) forward activation tensors saved for backward, (3) temporary buffers for cuDNN/cuBLAS operations, (4) fragmentation overhead. When OOM strikes, four levers exist:

**Lever 1: Reduce batch size.** Simplest; reduces (2) linearly but changes optimization dynamics. Effective learning rate decreases $\propto 1/B$ for SGD unless adjusted; second-order statistics in Adam change.

**Lever 2: Gradient checkpointing.** Trade compute for memory: forward pass recomputes activations during backward instead of storing. Memory drops to $O(1)$ in sequence length for Transformers; compute increases ~30% (one extra forward per layer). In PyTorch: `torch.utils.checkpoint.checkpoint()`.

**Lever 3: Mixed precision.** FP16 weights and activations halve memory for (1) and (2); enabled via AMP. Numerical stability tradeoffs as above.

**Lever 4: Gradient accumulation.** Already covered; preserves effective batch size while reducing instantaneous memory.

**Preservation rule:** Only gradient accumulation preserves exact optimization trajectory (with proper loss scaling). Batch size change alters noise and normalization statistics; checkpointing changes numerics slightly due to floating-point non-associativity; AMP changes numerics significantly. For exact reproduction of published results, prefer accumulation; for speed, combine all four.

---

## 8. Logging and checkpointing: the audit trail

A checkpoint must capture sufficient state to resume training identically: model parameters $\theta$, optimizer state (momentum buffers, adaptive estimates), RNG states (Python, NumPy, Torch CPU, Torch CUDA per device), epoch/batch counters, and loss scaler state (AMP). Saving only $\theta$ permits resuming inference but loses training trajectory—you restart from epoch 0 with fresh optimizer state, destroying convergence dynamics.

**Atomic write protocol:** Write to temporary file on same filesystem, `fsync`, then atomic `rename`. Prevents corruption if interrupted mid-write. Checkpoints should include: Git commit hash, Python/PyTorch versions, CUDA driver version, full hyperparameter dictionary, and random seed. Without these, "reproducible" training is a claim, not a guarantee.

---

## 9. Misconception archaeology: "I just need to fix the learning rate"

**The wrong model, in likely learner words:** "Training loss is flat, not decreasing. I'll try learning rates 0.1, 0.01, 0.001, 0.0001 until something works. If nothing helps, the model is too small or data is bad."

**Partial truth producing it:** Learning rate does control step size; in convex quadratic models, too high diverges, too low converges slowly. The partial model is "optimization is about finding the right learning rate."

**Failure derivation:** Flat loss at initialization suggests gradients are exactly zero (dead ReLUs, underflow in AMP) or not reaching optimizer (forgot `backward`, `zero_grad` after step preventing accumulation). The learning rate sweep wastes compute while the real bug—`backward()` not called, or `loss.requires_grad=False` from detached computation—remains. A quick diagnostic would print `model.layer[0].weight.grad` after first backward; if None or all zeros, learning rate is irrelevant.

**Residue under fatigue:** Even experienced practitioners, when training stalls, reflexively adjust hyperparameters before verifying the gradient flow. The corrected habit is: **gradient check first, hyperparameter second.**

---

## 10. Production failure mode taxonomy

**Failure 1: The non-reproducible "reproducible" run.**  
*Signature:* Same seed, different results across machines or GPU counts.  
*Mechanism:* Forgot `torch.cuda.manual_seed_all()` (each GPU needs separate RNG state); or `DataLoader` `num_workers` differs changing worker RNG inheritance; or CuDNN version differs changing algorithm selection.  
*First-check:* Log full environment: `torch.__version__`, CUDA version, CuDNN version, GPU model, driver version. Verify `torch.allclose()` on first forward pass outputs across runs.

**Failure 2: The validation loss that improves while model degrades.**  
*Signature:* Validation loss < training loss consistently; final model performs worse than random on held-out test.  
*Mechanism:* `model.train()` left on during validation; BatchNorm statistics drift; Dropout active.  
*First-check:* Assert `model.training == False` before validation loop; plot BatchNorm running means for epoch-scale drift.

**Failure 3: The learning rate that dies or explodes silently.**  
*Signature:* Training loss flat for 10+ epochs then suddenly drops or diverges; learning rate schedule appears to have no effect.  
*Mechanism:* `scheduler.step()` called at wrong frequency (every batch vs every epoch) or `optimizer.step()` called before `scheduler.step()` (order matters for some schedulers).  
*First-check:* Log `scheduler.get_last_lr()[0]` every batch; verify cosine/sawtooth pattern matches expected epoch cycle.

---

## 11. Compression sentence

The training loop is a state machine with four memory arenas transitioning through twelve protocol steps; reproducibility requires controlling four RNG domains with explicit coupling; and every optimization failure is a state transition executed at the wrong time, detected by inspecting gradient existence before adjusting hyperparameters.

---

## 12. Transferability map

**To distributed systems consensus:** The "optimizer step as atomic transaction" metaphor applies directly. In distributed training (DDP), gradient synchronization is an all-reduce barrier; the equivalent of `zero_grad` is the commit point. Race conditions in distributed training (step before gradient sync completes) mirror the `scheduler.step()` timing bug—state transition order violations.

**To database transaction logs:** Checkpointing with RNG state is write-ahead logging. The atomic rename is the transaction commit. Resume from checkpoint is crash recovery. The WAL (write-ahead log) must record sufficient state (RNG, optimizer, scaler) to replay deterministically; recording only final parameters (weights) is like logging only the database state without the transaction history—insufficient for point-in-time recovery.

---

## 13. Bayesian prior-shift

**Prior entering:** "Training is about choosing model architecture and hyperparameters; the loop is boilerplate I can copy from tutorials; debugging is about trying different settings until something works."

**Prior leaving:** "The training loop is a state machine where every transition has a contract; reproducibility is a formal property requiring explicit RNG control and environmental logging; debugging proceeds by verifying state transitions in order (gradient exists? check. optimizer stepped? check. scheduler aligned? check.) before adjusting any hyperparameter; and OOM is a resource accounting problem with four tradeoff levers that must be selected based on which optimization properties must be preserved exactly."

---

## 14. Falsifiability hook

If the following empirical result were established, this lesson would require revision: "Modern large-batch training (Batch size $\geq 2^{13}$) consistently achieves better generalization with gradient accumulation (multiple small batches, true weight update once) than with native large batch, contradicting the equivalence claim for properly scaled loss." This would imply that optimizer state dynamics (momentum accumulation pattern, adaptive estimate update frequency) materially differ between accumulation and native batch despite mathematical equivalence of gradients, suggesting the state machine model needs refinement for stateful optimizers. Current evidence (established: accumulation equivalence for SGD with proper scaling; contested: exact equivalence for Adam with second-moment correction) does not clearly support this, but large-scale studies on vision-language pretraining might.

---

## 15. Marking my own work

I am confident in the state machine formalization and the four-RNG-domain analysis; these are standard PyTorch documentation synthesized. The numerical analysis of FP16 underflow thresholds and loss scaling arithmetic is elementary but I have not empirically verified the $10^{-10}$ gradient magnitude claim in a live 10+ layer network—it is an illustrative calculation, not a measured bound. The gradient accumulation equivalence claim assumes proper loss scaling; recent work (Yang et al. 2023, large-batch optimization) suggests Adam's second-moment estimates may not be perfectly equivalent under accumulation due to $\epsilon$ numerical behavior. The learner should verify accumulation equivalence for their specific optimizer before relying on it for exact reproduction of published results.

---

## 16. Operational transfer challenge

Implement a CIFAR-10 training script from scratch (no copying from tutorials) that satisfies:

1. **Determinism:** Run twice with seed 42; final epoch-10 validation accuracy must match within 0.1%.

2. **Resume:** Save checkpoint at epoch 5. Delete process. Resume. Final epoch-10 accuracy must match uninterrupted run within 0.1%.

3. **Gradient accumulation:** Implement accumulation steps=4 with proper loss scaling. Effective batch size 128 (micro-batch 32). Match native batch-128 accuracy within 0.5%.

4. **AMP:** Enable AMP. Verify no gradient underflow by logging `scaler.get_scale()` and checking for flat minimum.

5. **Bug injection and detection:** Deliberately introduce three bugs: (a) `model.train()` during validation, (b) `scheduler.step()` every batch, (c) `zero_grad()` after `step()` instead of before. Write diagnostics that detect each from logs without code inspection.

6. **OOM handling:** Artificially limit GPU memory (CUDA_VISIBLE_DEVICES with memory fraction or smaller GPU). Demonstrate recovery via gradient accumulation without changing effective batch size or hyperparameters.

Success threshold: You can explain why each bug produces its specific symptom using the state machine framework; you can verify determinism via bit-exact loss comparison; you can recover from OOM without restarting training or changing convergence trajectory.

Complete this challenge before requesting Rung 2: Modern Architectures.
