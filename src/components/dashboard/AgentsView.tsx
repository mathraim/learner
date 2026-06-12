import React, { useCallback, useEffect, useState } from "react";
import { Bot, RefreshCw, AlertTriangle } from "lucide-react";
import { Button } from "../ui/Button";
import { useUI } from "@/state/ui";
import { useSession } from "@/state/session";
import type { AgentSummary } from "../../../electron/ipc/channels";

/**
 * Tab-shaped view of every per-course Cursor agent this app has spawned,
 * with controls to Stop (force-cancel the active run + drop the cached
 * Agent), Resume (pre-warm Agent.resume on the persisted id), or Reset
 * (discard the persisted id so the next run creates a brand-new agent).
 *
 * This is the recovery surface for the `agent_busy` / "already has active
 * run" error: even when nothing is visibly running in the renderer, the
 * persisted `agentIds.current` and any cached Agent in main may still hold
 * a server-side run.
 */
/** Page wrapper: the dedicated rail section. The maintenance body itself is
 *  shared with the no-course modal (AgentsPanel) via `AgentsManager`. */
export function AgentsView() {
  return (
    <div className="h-full overflow-auto">
      <div className="max-w-3xl mx-auto p-6">
        <div className="flex items-center gap-2 mb-1">
          <Bot size={18} className="text-accent" />
          <h1 className="text-[18px] font-semibold text-text-primary">Agents</h1>
        </div>
        <AgentsManager />
      </div>
    </div>
  );
}

/**
 * The single agent-maintenance surface — intro, summary, per-course rows with
 * Stop / Resume / Reset, and a refresh control. Rendered both as the dedicated
 * Agents section and inside the no-course modal so there is exactly one
 * implementation to keep correct.
 */
export function AgentsManager() {
  const { pushToast } = useUI();
  const localRuns = useSession((s) => s.active);
  const [rows, setRows] = useState<AgentSummary[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const refresh = useCallback(async () => {
    if (!("api" in window)) return;
    setRefreshing(true);
    try {
      const list = await window.api.agents.list();
      setRows(list);
    } finally {
      setRefreshing(false);
    }
  }, []);

  // Event-driven refresh: pull on first mount, then re-pull whenever a run
  // event arrives (started / ended / error). A 10s safety interval catches
  // any state drift that wasn't event-driven (e.g. server-side cancel).
  useEffect(() => {
    void refresh();
    const offEv = window.api.run.onEvent((ev) => {
      if (
        ev.kind === "started" ||
        ev.kind === "ended" ||
        ev.kind === "error"
      ) {
        void refresh();
      }
    });
    const safety = window.setInterval(() => void refresh(), 10000);
    return () => {
      offEv();
      window.clearInterval(safety);
    };
  }, [refresh]);

  const onForceCancel = async (slug: string) => {
    setBusy(slug + ":cancel");
    try {
      const res = await window.api.agents.forceCancel(slug);
      pushToast({
        kind: "success",
        title: "Agent stopped",
        body: `${res.cancelledRuns} run(s) cancelled${res.closedAgent ? ", agent closed" : ""}.`,
      });
      await refresh();
    } catch (e: any) {
      pushToast({ kind: "error", title: "Stop failed", body: e?.message ?? String(e) });
    } finally {
      setBusy(null);
    }
  };

  const onResume = async (slug: string) => {
    setBusy(slug + ":resume");
    try {
      const res = await window.api.agents.resume(slug);
      if (res.ok) {
        pushToast({
          kind: "success",
          title: "Agent resumed",
          body: `Pre-warmed ${res.agentId}.`,
        });
      } else {
        pushToast({ kind: "warn", title: "Resume unavailable", body: res.reason });
      }
      await refresh();
    } catch (e: any) {
      pushToast({ kind: "error", title: "Resume failed", body: e?.message ?? String(e) });
    } finally {
      setBusy(null);
    }
  };

  const onReset = async (slug: string) => {
    setBusy(slug + ":reset");
    try {
      await window.api.agents.reset(slug);
      pushToast({
        kind: "success",
        title: "Agent reset",
        body: "Next run will create a fresh agent.",
      });
      await refresh();
    } catch (e: any) {
      pushToast({ kind: "error", title: "Reset failed", body: e?.message ?? String(e) });
    } finally {
      setBusy(null);
    }
  };

  const totalActive = rows?.reduce((n, r) => n + r.activeRuns.length, 0) ?? 0;
  const localActiveCount = Object.values(localRuns).filter(
    (r) => !r.done && !r.error
  ).length;

  return (
    <div>
      <div className="flex items-start justify-between gap-3 mb-3">
        <p className="text-[12.5px] text-text-muted">
          One Cursor agent is kept per course. If a run fails with{" "}
          <code className="font-mono text-text-secondary">agent_busy</code> /{" "}
          <span className="italic">already has active run</span>, use{" "}
          <span className="text-text-primary font-medium">Stop</span> to drop the
          in-flight run, <span className="text-text-primary font-medium">Resume</span>{" "}
          to re-attach to the persisted agent, or{" "}
          <span className="text-text-primary font-medium">Reset</span> to discard it
          entirely. Refreshes automatically on every run event.
        </p>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => void refresh()}
          disabled={refreshing}
          className="shrink-0"
        >
          <RefreshCw size={12} className={refreshing ? "animate-spin" : ""} />
          <span className="ml-1.5">Refresh</span>
        </Button>
      </div>

      <Summary
        totalActive={totalActive}
        localActiveCount={localActiveCount}
        courseCount={rows?.length ?? 0}
      />

      {rows === null ? (
        <div className="text-[13px] text-text-muted">Loading…</div>
      ) : rows.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="space-y-2.5">
          {rows.map((r) => (
            <AgentRow
              key={r.courseSlug}
              row={r}
              busy={busy}
              onForceCancel={() => onForceCancel(r.courseSlug)}
              onResume={() => onResume(r.courseSlug)}
              onReset={() => onReset(r.courseSlug)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function Summary({
  totalActive,
  localActiveCount,
  courseCount,
}: {
  totalActive: number;
  localActiveCount: number;
  courseCount: number;
}) {
  return (
    <div className="grid grid-cols-3 gap-2 mb-5">
      <Stat label="Courses with agents" value={courseCount} />
      <Stat
        label="Tracked active runs"
        value={totalActive}
        emphasis={totalActive > 0 ? "accent" : undefined}
      />
      <Stat
        label="This session"
        value={localActiveCount}
        emphasis={localActiveCount > 0 ? "accent" : undefined}
      />
    </div>
  );
}

function Stat({
  label,
  value,
  emphasis,
}: {
  label: string;
  value: number;
  emphasis?: "accent";
}) {
  return (
    <div className="rounded border border-border bg-bg-subtle px-3 py-2">
      <div className="text-[10.5px] uppercase tracking-wide text-text-muted">
        {label}
      </div>
      <div
        className={
          "text-[18px] font-semibold tabular-nums " +
          (emphasis === "accent" ? "text-accent" : "text-text-primary")
        }
      >
        {value}
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="rounded border border-border bg-bg-subtle px-4 py-8 text-center text-[13px] text-text-muted">
      No courses found. Create a course and run any skill to spawn an agent.
    </div>
  );
}

interface RowProps {
  row: AgentSummary;
  busy: string | null;
  onForceCancel: () => void;
  onResume: () => void;
  onReset: () => void;
}

function AgentRow({ row, busy, onForceCancel, onResume, onReset }: RowProps) {
  const hasAgent = !!row.agentId;
  const hasActiveRun = row.activeRuns.length > 0;
  const cancelBusy = busy === row.courseSlug + ":cancel";
  const resumeBusy = busy === row.courseSlug + ":resume";
  const resetBusy = busy === row.courseSlug + ":reset";

  return (
    <div className="border border-border rounded bg-bg-subtle px-3.5 py-3">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0 flex items-center gap-2">
          {hasActiveRun && (
            <span className="relative flex h-2 w-2 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent opacity-70" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-accent" />
            </span>
          )}
          <div className="min-w-0">
            <div className="text-[13.5px] font-medium text-text-primary truncate">
              {row.courseTitle}
            </div>
            <div className="text-[11px] text-text-muted font-mono truncate">
              {row.courseSlug}
            </div>
          </div>
        </div>
        <div className="flex gap-1.5 shrink-0">
          <Button
            variant="danger"
            size="sm"
            disabled={!hasAgent || cancelBusy}
            onClick={onForceCancel}
            title="Cancel the active run and drop the cached agent"
          >
            {cancelBusy ? "Stopping…" : "Stop"}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={!hasAgent || resumeBusy || hasActiveRun}
            onClick={onResume}
            title={
              hasActiveRun
                ? "A run is currently active; stop it first"
                : "Pre-warm Agent.resume on the persisted id"
            }
          >
            {resumeBusy ? "Resuming…" : "Resume"}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            disabled={!hasAgent || resetBusy}
            onClick={onReset}
            title="Discard the persisted agent id"
          >
            {resetBusy ? "Resetting…" : "Reset"}
          </Button>
        </div>
      </div>

      <div className="mt-2.5 grid grid-cols-[110px_1fr] gap-x-3 gap-y-1 text-[11.5px]">
        <div className="text-text-muted">Current agent</div>
        <div className="font-mono text-text-primary truncate">
          {row.agentId ?? <span className="text-text-muted">— none —</span>}
          {row.cachedInMemory && (
            <span className="ml-2 inline-block rounded bg-accent/15 text-accent px-1.5 py-px text-[10px]">
              cached
            </span>
          )}
        </div>

        <div className="text-text-muted">Active runs</div>
        <div>
          {row.activeRuns.length === 0 ? (
            <span className="text-text-muted">none tracked</span>
          ) : (
            <ul className="space-y-0.5">
              {row.activeRuns.map((r) => (
                <li key={r.runId} className="font-mono text-text-primary flex items-center gap-2">
                  <span className="truncate">{r.runId}</span>
                  <span className="text-text-muted tabular-nums">
                    {Math.round((Date.now() - r.startedAt) / 1000)}s
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {row.history.length > 0 && (
          <>
            <div className="text-text-muted">History</div>
            <div className="text-text-muted truncate" title={row.history.join("\n")}>
              {row.history.length} previous agent{row.history.length === 1 ? "" : "s"}
            </div>
          </>
        )}

        {!hasAgent && (
          <>
            <div className="text-text-muted flex items-start gap-1">
              <AlertTriangle size={11} className="mt-0.5" />
              Note
            </div>
            <div className="text-text-muted">
              No agent has been spawned yet for this course. Run any skill to create one.
            </div>
          </>
        )}
      </div>
    </div>
  );
}
