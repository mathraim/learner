import React, { useEffect, useRef } from "react";
import { useUI } from "@/state/ui";
import { X, AlertCircle, AlertTriangle, CheckCircle2, Info, Copy } from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * Toast lifetimes:
 *   • success / info  — auto-dismiss after 4s.
 *   • warn            — auto-dismiss after 7s.
 *   • error           — sticky. The user has to dismiss explicitly so they
 *                       can actually read it. Includes a Copy button when a
 *                       debug payload is attached.
 */
const DURATION: Record<string, number | null> = {
  success: 4000,
  info: 4000,
  warn: 7000,
  error: null,
};

const TONE_CLASSES: Record<string, string> = {
  success: "border-success/40 text-success",
  info: "border-accent/40 text-accent",
  warn: "border-warning/40 text-warning",
  error: "border-danger/50 text-danger",
};

function Icon({ kind }: { kind: string }) {
  if (kind === "success") return <CheckCircle2 size={14} />;
  if (kind === "error") return <AlertCircle size={14} />;
  if (kind === "warn") return <AlertTriangle size={14} />;
  return <Info size={14} />;
}

export function Toasts() {
  const { toasts, dismissToast } = useUI();

  // Auto-dismiss timers. One per toast id. We reconcile additively: each
  // toast's timer is armed exactly once and only cleared when that specific
  // toast goes away (or on unmount). Previously a blanket clear ran on every
  // `toasts` change but the timers were never re-armed, so existing toasts
  // silently stopped auto-dismissing.
  const timersRef = useRef<Record<string, number>>({});
  useEffect(() => {
    const known = new Set(toasts.map((t) => t.id));
    // Clear + forget timers for toasts that no longer exist.
    for (const id of Object.keys(timersRef.current)) {
      if (!known.has(id)) {
        window.clearTimeout(timersRef.current[id]);
        delete timersRef.current[id];
      }
    }
    // Arm a timer for any toast that doesn't already have one.
    for (const t of toasts) {
      if (timersRef.current[t.id]) continue;
      const dur = DURATION[t.kind] ?? null;
      if (dur != null) {
        timersRef.current[t.id] = window.setTimeout(() => {
          dismissToast(t.id);
          delete timersRef.current[t.id];
        }, dur);
      }
    }
  }, [toasts, dismissToast]);

  // Unmount-only cleanup so a re-render never cancels live timers.
  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const id of Object.keys(timers)) window.clearTimeout(timers[id]);
    };
  }, []);

  // Show at most 4 toasts at once; older ones queue invisibly until newer
  // ones dismiss. Errors are always kept visible (sticky) by sorting them
  // to the front of the visible slice.
  const MAX_VISIBLE = 4;
  const sorted = [...toasts].sort((a, b) => {
    if (a.kind === "error" && b.kind !== "error") return -1;
    if (b.kind === "error" && a.kind !== "error") return 1;
    return 0;
  });
  const visible = sorted.slice(0, MAX_VISIBLE);
  const queued = sorted.length - visible.length;

  return (
    <div className="fixed top-4 right-4 z-[100] flex flex-col gap-2 w-[380px] pointer-events-none">
      {visible.map((t) => (
        <div
          key={t.id}
          role={t.kind === "error" ? "alert" : "status"}
          aria-live={t.kind === "error" ? "assertive" : "polite"}
          className={cn(
            "toast-enter pointer-events-auto bg-bg-elevated border rounded-md shadow-lg p-3 text-[13px]",
            TONE_CLASSES[t.kind] ?? "border-border text-text-primary"
          )}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 font-medium">
                <Icon kind={t.kind} />
                <span>{t.title}</span>
              </div>
              {t.body && (
                <div className="text-text-secondary text-[12px] mt-1 break-words">
                  {t.body}
                </div>
              )}
              {t.debug && (
                <button
                  className="mt-2 text-[11px] text-text-muted hover:text-text-primary inline-flex items-center gap-1"
                  onClick={() =>
                    navigator.clipboard
                      .writeText(t.debug ?? "")
                      .catch(() => {})
                  }
                >
                  <Copy size={10} /> Copy debug info
                </button>
              )}
            </div>
            <button
              onClick={() => dismissToast(t.id)}
              className="text-text-muted hover:text-text-primary -m-1 p-1"
              title="Dismiss"
              aria-label="Dismiss notification"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      ))}
      {queued > 0 && (
        <div className="pointer-events-auto text-[11px] text-text-muted text-center bg-bg-elevated/80 border border-border-subtle rounded px-2 py-1">
          +{queued} more queued
        </div>
      )}
    </div>
  );
}
