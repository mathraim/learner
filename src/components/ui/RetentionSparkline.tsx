import React from "react";

interface Point {
  /** Days since today (negative = past). */
  x: number;
  /** Estimated retention probability 0..1. */
  y: number;
}

interface Props {
  points: Point[];
  width?: number;
  height?: number;
  className?: string;
  title?: string;
}

/**
 * Lightweight SVG sparkline. Used by the retention curve so we don't pull
 * recharts (~30 KB gz) for a 28×14px decoration. Coordinates are normalized
 * inside the box; a faint baseline at y=0.5 helps reading at-a-glance.
 */
export function RetentionSparkline({
  points,
  width = 56,
  height = 16,
  className,
  title,
}: Props) {
  if (points.length === 0) return null;
  const xs = points.map((p) => p.x);
  const xmin = Math.min(...xs);
  const xmax = Math.max(...xs);
  const dx = Math.max(1, xmax - xmin);
  const toX = (x: number) => ((x - xmin) / dx) * (width - 2) + 1;
  const toY = (y: number) =>
    height - 1 - Math.max(0, Math.min(1, y)) * (height - 2);
  const d = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${toX(p.x).toFixed(1)} ${toY(p.y).toFixed(1)}`)
    .join(" ");
  const last = points[points.length - 1];
  const color =
    last.y >= 0.85
      ? "rgb(var(--c-success))"
      : last.y >= 0.7
        ? "rgb(var(--c-accent))"
        : "rgb(var(--c-danger))";
  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={className}
      role="img"
      aria-label={title ?? "Retention sparkline"}
    >
      <line
        x1={1}
        y1={toY(0.5)}
        x2={width - 1}
        y2={toY(0.5)}
        stroke="currentColor"
        strokeOpacity={0.1}
        strokeWidth={1}
      />
      <path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth={1.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={toX(last.x)} cy={toY(last.y)} r={1.5} fill={color} />
    </svg>
  );
}

/**
 * Convert SR card state to a 30-day retention curve.
 *
 * Uses the standard "expected retention" model R(t) = exp(-t/S) where the
 * stability S is approximated from the card's current interval (lapse count
 * gently shortens stability). For a *group* of cards we average the curves
 * to get a per-lesson retention sparkline.
 */
export function retentionCurve(
  cards: { interval?: number; lapses?: number; due?: string }[]
): Point[] {
  if (cards.length === 0) return [];
  const days = 30;
  const today = Date.now();
  const out: Point[] = [];
  for (let dd = 0; dd <= days; dd++) {
    let sum = 0;
    for (const c of cards) {
      const I = Math.max(0.5, c.interval ?? 1);
      const lapsePenalty = 1 / (1 + 0.4 * (c.lapses ?? 0));
      const S = I * lapsePenalty;
      // days from last review = today + dd − due + interval
      const dueMs = c.due ? new Date(c.due).getTime() : today;
      const dayDelta =
        (today + dd * 86_400_000 - (dueMs - I * 86_400_000)) / 86_400_000;
      const t = Math.max(0, dayDelta);
      sum += Math.exp(-t / S);
    }
    out.push({ x: dd, y: sum / cards.length });
  }
  return out;
}
