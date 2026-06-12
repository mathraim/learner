import React, { useState } from "react";
import { Modal } from "./ui/Modal";
import { Button } from "./ui/Button";

interface Props {
  onComplete: () => void;
}

type Status =
  | { kind: "idle" }
  | { kind: "busy"; message: string }
  | { kind: "ok"; message: string }
  | { kind: "error"; message: string };

export function Onboarding({ onComplete }: Props) {
  const [key, setKey] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  const busy = status.kind === "busy";

  const submit = async () => {
    const trimmed = key.trim();
    if (!trimmed || busy) return;
    setStatus({ kind: "busy", message: "Validating key…" });
    try {
      // Persist, then validate. If validation fails, roll the key back so an
      // invalid credential is never left on disk (which would otherwise wedge
      // every later API call with no obvious cause).
      await window.api.apiKey.set(trimmed);
      const test = await window.api.apiKey.test();
      if (test.ok) {
        setStatus({ kind: "ok", message: test.message || "Connected." });
        // Prefetch models so the next screen's picker isn't an empty spinner.
        try {
          await window.api.models.list();
        } catch {
          // best-effort
        }
        onComplete();
      } else {
        try {
          await window.api.apiKey.clear();
        } catch {
          // ignore
        }
        setStatus({
          kind: "error",
          message: test.message || "That key was rejected. Check it and retry.",
        });
      }
    } catch (e: any) {
      try {
        await window.api.apiKey.clear();
      } catch {
        // ignore
      }
      setStatus({
        kind: "error",
        message: e?.message || "Could not validate the key. Check your connection.",
      });
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      void submit();
    }
  };

  const borderClass =
    status.kind === "error"
      ? "border-danger focus:border-danger"
      : status.kind === "ok"
        ? "border-success focus:border-success"
        : "border-border focus:border-accent";

  return (
    <Modal open onClose={() => {}} title="Connect Cursor">
      <div className="text-[13px] text-text-secondary mb-3">
        Paste your Cursor API key. It is stored encrypted on this machine via
        Electron safeStorage and never leaves the main process.
      </div>
      <input
        type="password"
        value={key}
        onChange={(e) => {
          setKey(e.target.value);
          if (status.kind === "error" || status.kind === "ok") {
            setStatus({ kind: "idle" });
          }
        }}
        onKeyDown={onKeyDown}
        placeholder="key_..."
        autoFocus
        aria-label="Cursor API key"
        aria-invalid={status.kind === "error"}
        className={`w-full bg-bg-subtle border rounded px-3 h-9 text-[13px] outline-none font-mono ${borderClass}`}
      />
      <div className="mt-2 flex items-center justify-between gap-3">
        <a
          href="https://cursor.com/dashboard?tab=integrations"
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => {
            e.preventDefault();
            void window.api.app.openExternal(
              "https://cursor.com/dashboard?tab=integrations"
            );
          }}
          className="text-[12px] text-accent hover:underline"
        >
          Where do I find my key?
        </a>
        {status.kind !== "idle" && (
          <div
            role="status"
            aria-live="polite"
            className={`text-[12px] ${
              status.kind === "error"
                ? "text-danger"
                : status.kind === "ok"
                  ? "text-success"
                  : "text-text-muted"
            }`}
          >
            {status.message}
          </div>
        )}
      </div>
      <div className="flex justify-end mt-4">
        <Button variant="primary" onClick={submit} disabled={busy || !key.trim()}>
          {busy ? "Validating…" : "Continue"}
        </Button>
      </div>
    </Modal>
  );
}
