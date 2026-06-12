/**
 * Lightweight milestone celebration: 40-particle DOM confetti burst + a
 * quiet WebAudio chime. Both honor `prefers-reduced-motion` (no confetti)
 * and the optional `soundOnMilestone` preference (off by default).
 *
 * No external deps — the confetti is just `<div>` elements with
 * `transform: translate(...)` animated by CSS, then removed.
 */

const COLORS = [
  "#6c8cff",
  "#9d8cff",
  "#48d597",
  "#ffd166",
  "#f87a73",
  "#76c2ff",
];

let injected = false;
function ensureStyles() {
  if (injected || typeof document === "undefined") return;
  const css = `
@keyframes ml-confetti {
  0%   { transform: translate(0, 0) rotate(0deg);   opacity: 1; }
  100% { transform: translate(var(--mx), var(--my)) rotate(var(--mr)); opacity: 0; }
}
.ml-confetti-piece {
  position: fixed;
  width: 8px;
  height: 12px;
  border-radius: 2px;
  pointer-events: none;
  z-index: 9999;
  animation: ml-confetti var(--dur) cubic-bezier(.2,.8,.2,1) both;
}
@media (prefers-reduced-motion: reduce) {
  .ml-confetti-piece { display: none; }
}
`;
  const style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);
  injected = true;
}

/**
 * Honor the OS "reduce motion" accessibility setting. Exported so it can be
 * unit-tested and reused by any other animated affordance.
 */
export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

export function celebrate(opts?: { sound?: boolean }): void {
  if (typeof document === "undefined") return;
  // Authoritative JS gate: under reduced-motion we skip the confetti work
  // entirely (no DOM churn, no timers) rather than rendering 48 nodes that
  // the CSS would only hide. The opt-in chime is not motion, so it still
  // plays if the user enabled it.
  if (prefersReducedMotion()) {
    if (opts?.sound) playChime();
    return;
  }
  ensureStyles();
  const cx = window.innerWidth / 2;
  const cy = window.innerHeight * 0.35;
  const COUNT = 48;
  for (let i = 0; i < COUNT; i++) {
    const piece = document.createElement("div");
    piece.className = "ml-confetti-piece";
    const angle = (Math.PI * 2 * i) / COUNT + Math.random() * 0.3;
    const dist = 260 + Math.random() * 220;
    const mx = Math.cos(angle) * dist;
    const my = Math.sin(angle) * dist + 220; // gravity bias
    const mr = (Math.random() - 0.5) * 720;
    const dur = 900 + Math.random() * 700;
    piece.style.left = `${cx}px`;
    piece.style.top = `${cy}px`;
    piece.style.background = COLORS[i % COLORS.length];
    piece.style.setProperty("--mx", `${mx}px`);
    piece.style.setProperty("--my", `${my}px`);
    piece.style.setProperty("--mr", `${mr}deg`);
    piece.style.setProperty("--dur", `${dur}ms`);
    document.body.appendChild(piece);
    window.setTimeout(() => piece.remove(), dur + 50);
  }
  if (opts?.sound) playChime();
}

function playChime(): void {
  try {
    const Ctx =
      (window as any).AudioContext || (window as any).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const notes = [659.25, 783.99, 987.77]; // E5 G5 B5 — short arpeggio
    let t = ctx.currentTime;
    for (const f of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = f;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.12, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.2);
      t += 0.09;
    }
    window.setTimeout(() => ctx.close().catch(() => {}), 700);
  } catch {
    // ignore — audio is decorative
  }
}
