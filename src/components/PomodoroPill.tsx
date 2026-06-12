import React, { useEffect, useMemo, useState } from "react";
import { Timer, Pause, Play, RotateCcw } from "lucide-react";

const STORAGE_KEY = "pom:v1";
const FOCUS_MS = 25 * 60 * 1000;
const BREAK_MS = 5 * 60 * 1000;
const IDLE_MS = 60 * 1000;

type Phase = "focus" | "break";

interface Persisted {
  phase: Phase;
  running: boolean;
  /** Wall-clock anchor: when running, ms remaining at the moment the
   *  timer was last started. */
  remainingAtStart: number;
  startedAt: number | null;
}

function load(): Persisted {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return { phase: "focus", running: false, remainingAtStart: FOCUS_MS, startedAt: null };
}

function save(s: Persisted): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  } catch {
    // ignore
  }
}

/**
 * Compact 25/5 Pomodoro pill. Persists across reloads, auto-pauses after
 * 60s of no user interaction (mousemove/keydown), auto-flips focus↔break
 * when the timer hits zero. Click the time to start/pause; click ↺ to
 * reset the current phase.
 */
export function PomodoroPill() {
  const [state, setState] = useState<Persisted>(() => load());
  const [now, setNow] = useState(() => Date.now());

  const remaining = useMemo(() => {
    if (!state.running || !state.startedAt) return state.remainingAtStart;
    const elapsed = now - state.startedAt;
    return Math.max(0, state.remainingAtStart - elapsed);
  }, [state, now]);

  // Tick every second while running.
  useEffect(() => {
    if (!state.running) return;
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [state.running]);

  // Persist.
  useEffect(() => {
    save(state);
  }, [state]);

  // Phase flip when remaining hits zero.
  useEffect(() => {
    if (!state.running || remaining > 0) return;
    const next: Phase = state.phase === "focus" ? "break" : "focus";
    setState({
      phase: next,
      running: false,
      remainingAtStart: next === "focus" ? FOCUS_MS : BREAK_MS,
      startedAt: null,
    });
  }, [remaining, state.running, state.phase]);

  // Auto-pause on idle while running.
  useEffect(() => {
    if (!state.running) return;
    let last = Date.now();
    const bump = () => {
      last = Date.now();
    };
    window.addEventListener("mousemove", bump, { passive: true });
    window.addEventListener("keydown", bump, { passive: true });
    const t = window.setInterval(() => {
      if (Date.now() - last > IDLE_MS) {
        const elapsed = Date.now() - (state.startedAt ?? Date.now());
        setState({
          phase: state.phase,
          running: false,
          remainingAtStart: Math.max(0, state.remainingAtStart - elapsed),
          startedAt: null,
        });
      }
    }, 5000);
    return () => {
      window.removeEventListener("mousemove", bump);
      window.removeEventListener("keydown", bump);
      window.clearInterval(t);
    };
  }, [state.running, state.startedAt, state.phase, state.remainingAtStart]);

  const toggle = () => {
    if (state.running) {
      const elapsed = Date.now() - (state.startedAt ?? Date.now());
      setState({
        phase: state.phase,
        running: false,
        remainingAtStart: Math.max(0, state.remainingAtStart - elapsed),
        startedAt: null,
      });
    } else {
      setState({
        phase: state.phase,
        running: true,
        remainingAtStart: state.remainingAtStart,
        startedAt: Date.now(),
      });
    }
  };

  const reset = () => {
    setState({
      phase: state.phase,
      running: false,
      remainingAtStart: state.phase === "focus" ? FOCUS_MS : BREAK_MS,
      startedAt: null,
    });
  };

  const m = Math.floor(remaining / 60000);
  const s = Math.floor((remaining % 60000) / 1000);
  const label = `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  const phaseTone =
    state.phase === "focus"
      ? "text-accent border-accent/30"
      : "text-success border-success/30";

  return (
    <div
      className={`inline-flex items-center h-7 rounded border ${phaseTone} bg-bg-surface text-[11.5px]`}
      title={`Pomodoro — ${state.phase === "focus" ? "Focus 25 min" : "Break 5 min"}. Auto-pauses after 60s idle.`}
    >
      <Timer size={11} className="ml-2" />
      <button
        onClick={toggle}
        className="px-2 h-full tabular-nums font-mono hover:bg-bg-subtle"
        aria-label={state.running ? "Pause pomodoro" : "Start pomodoro"}
      >
        {label}
      </button>
      <button
        onClick={toggle}
        className="px-1 h-full text-text-muted hover:text-text-primary"
        aria-label={state.running ? "Pause" : "Play"}
      >
        {state.running ? <Pause size={11} /> : <Play size={11} />}
      </button>
      <button
        onClick={reset}
        className="px-1 h-full text-text-muted hover:text-text-primary mr-1"
        title="Reset current phase"
        aria-label="Reset"
      >
        <RotateCcw size={10} />
      </button>
    </div>
  );
}
