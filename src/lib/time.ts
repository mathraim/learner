/**
 * Tiny relative-time formatter. Avoids pulling in Intl.RelativeTimeFormat
 * gymnastics — we only need 6 thresholds.
 */
export function formatRelative(iso: string | number | Date | undefined): string {
  if (!iso) return "";
  const t = typeof iso === "number" ? iso : new Date(iso).getTime();
  if (!Number.isFinite(t)) return "";
  const delta = Date.now() - t;
  const abs = Math.abs(delta);
  const future = delta < 0;
  const fmt = (n: number, unit: string) =>
    future ? `in ${n} ${unit}${n === 1 ? "" : "s"}` : `${n} ${unit}${n === 1 ? "" : "s"} ago`;
  if (abs < 45_000) return future ? "in a few seconds" : "just now";
  if (abs < 90_000) return future ? "in a minute" : "a minute ago";
  if (abs < 3_600_000) return fmt(Math.round(abs / 60_000), "minute");
  if (abs < 86_400_000) return fmt(Math.round(abs / 3_600_000), "hour");
  if (abs < 7 * 86_400_000) return fmt(Math.round(abs / 86_400_000), "day");
  if (abs < 30 * 86_400_000) return fmt(Math.round(abs / (7 * 86_400_000)), "week");
  if (abs < 365 * 86_400_000) return fmt(Math.round(abs / (30 * 86_400_000)), "month");
  return fmt(Math.round(abs / (365 * 86_400_000)), "year");
}

export function formatDuration(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) return "0s";
  const sec = Math.round(ms / 1000);
  if (sec < 60) return `${sec}s`;
  const min = Math.floor(sec / 60);
  const s = sec % 60;
  if (min < 60) return s === 0 ? `${min}m` : `${min}m ${s}s`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export function timeOfDayGreeting(d: Date = new Date()): string {
  const h = d.getHours();
  if (h < 5) return "Up late";
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  if (h < 21) return "Good evening";
  return "Up late";
}
