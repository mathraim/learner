import React, { useEffect, useState } from "react";
import { Modal } from "./ui/Modal";
import { Button } from "./ui/Button";
import { ModelPicker } from "./ModelPicker";
import { useUI } from "@/state/ui";
import type { AppPrefs } from "../../electron/ipc/channels";

interface Props {
  open: boolean;
  onClose: () => void;
}

export function GlobalSettings({ open, onClose }: Props) {
  const { prefs, models, setPrefs, setModels, pushToast } = useUI();
  const [draft, setDraft] = useState<AppPrefs | null>(prefs);
  const [apiKey, setApiKey] = useState("");
  const [testStatus, setTestStatus] = useState<string | null>(null);

  useEffect(() => {
    if (open) setDraft(prefs);
  }, [open, prefs]);

  if (!open || !draft) return null;
  const defaultModelLabel =
    models.find((model) => model.id === draft.defaultModel.id)?.label ?? "Default model";

  const save = async () => {
    await window.api.app.setPrefs(draft);
    setPrefs(draft);
    pushToast({ kind: "success", title: "Settings saved" });
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title="Settings" width={620}>
      <div className="space-y-5">
        <Section title="API key">
          <div className="flex gap-2">
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="Paste new key to rotate…"
              className="flex-1 bg-bg-subtle border border-border rounded h-9 px-3 text-[12px] outline-none focus:border-accent font-mono"
            />
            <Button
              onClick={async () => {
                if (!apiKey.trim()) return;
                await window.api.apiKey.set(apiKey.trim());
                setApiKey("");
                pushToast({ kind: "success", title: "Key rotated" });
              }}
            >
              Rotate
            </Button>
            <Button
              variant="secondary"
              onClick={async () => {
                const t = await window.api.apiKey.test();
                setTestStatus(t.message);
              }}
            >
              Test
            </Button>
          </div>
          {testStatus && (
            <div className="text-[11px] text-text-muted mt-2">{testStatus}</div>
          )}
        </Section>

        <Section title="Default model">
          <div className="border border-border rounded flex items-center bg-bg-subtle h-9 max-w-sm">
            <div className="px-3 text-[13px] flex-1">{defaultModelLabel}</div>
            <ModelPicker
              value={draft.defaultModel}
              onChange={(m) => setDraft({ ...draft, defaultModel: m })}
            />
          </div>
        </Section>

        <Section title="Theme">
          <div className="flex gap-2">
            {(["dark", "dim", "light"] as const).map((t) => (
              <Button
                key={t}
                variant={draft.theme === t ? "primary" : "secondary"}
                size="sm"
                onClick={() => setDraft({ ...draft, theme: t })}
              >
                {t[0].toUpperCase() + t.slice(1)}
              </Button>
            ))}
          </div>
        </Section>

        <Section title="Default level">
          <select
            value={draft.defaultLevel}
            onChange={(e) =>
              setDraft({ ...draft, defaultLevel: e.target.value as AppPrefs["defaultLevel"] })
            }
            className="bg-bg-subtle border border-border rounded h-9 px-3 text-[13px] outline-none focus:border-accent"
          >
            {(["L1", "L2", "L3", "L4", "L5", "L6"] as const).map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </Section>

        <Section title="Body font size">
          <input
            type="range"
            min={14}
            max={22}
            value={draft.fontSizePx}
            onChange={(e) =>
              setDraft({ ...draft, fontSizePx: parseInt(e.target.value, 10) })
            }
          />
          <span className="text-[11px] text-text-muted ml-3">{draft.fontSizePx}px</span>
        </Section>

        <Section title="Reader">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <label className="text-[12px] text-text-muted w-28">Width</label>
              {[58, 72, 92, 110].map((w) => (
                <Button
                  key={w}
                  variant={draft.reader?.widthCh === w ? "primary" : "secondary"}
                  size="sm"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      reader: {
                        ...defaultReader(draft.reader),
                        widthCh: w as 58 | 72 | 92 | 110,
                      },
                    })
                  }
                >
                  {w} ch
                </Button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <label className="text-[12px] text-text-muted w-28">Line height</label>
              <input
                type="range"
                min={1.4}
                max={1.9}
                step={0.05}
                value={draft.reader?.lineHeight ?? 1.7}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    reader: {
                      ...defaultReader(draft.reader),
                      lineHeight: parseFloat(e.target.value),
                    },
                  })
                }
              />
              <span className="text-[11px] text-text-muted">
                {(draft.reader?.lineHeight ?? 1.7).toFixed(2)}
              </span>
            </div>
            <label className="flex items-center gap-2 text-[12.5px] cursor-pointer">
              <input
                type="checkbox"
                checked={!!draft.reader?.sepia}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    reader: { ...defaultReader(draft.reader), sepia: e.target.checked },
                  })
                }
              />
              Sepia (warm cream background while reading lessons)
            </label>
          </div>
        </Section>

        <Section title="Courses folder">
          <div className="flex gap-2 items-center">
            <input
              readOnly
              value={draft.coursesDir ?? "(default)"}
              className="flex-1 bg-bg-subtle border border-border rounded h-9 px-3 text-[12px] font-mono outline-none"
            />
            <Button
              variant="secondary"
              onClick={() => {
                if (draft.coursesDir) {
                  void window.api.app.openExternal(`file://${draft.coursesDir}`);
                }
              }}
              disabled={!draft.coursesDir}
            >
              Reveal
            </Button>
          </div>
          <div className="text-[11px] text-text-muted mt-1">
            Folder containing all course directories. Change via the
            <code className="font-mono mx-1">coursesDir</code> field below.
          </div>
          <input
            value={draft.coursesDir ?? ""}
            placeholder="(default: repo-local courses/ or app userData)"
            onChange={(e) =>
              setDraft({ ...draft, coursesDir: e.target.value.trim() || undefined })
            }
            className="mt-2 w-full bg-bg-subtle border border-border rounded h-9 px-3 text-[12px] font-mono outline-none focus:border-accent"
          />
        </Section>

        <Section title="Display name (optional)">
          <input
            value={draft.name ?? ""}
            placeholder="Used in greeting on Today"
            onChange={(e) => setDraft({ ...draft, name: e.target.value || undefined })}
            className="w-full bg-bg-subtle border border-border rounded h-9 px-3 text-[13px] outline-none focus:border-accent"
          />
        </Section>

        <Section title="Milestone celebration">
          <label className="flex items-start gap-2 text-[13px] cursor-pointer">
            <input
              type="checkbox"
              className="mt-0.5"
              checked={!!draft.soundOnMilestone}
              onChange={(e) =>
                setDraft({ ...draft, soundOnMilestone: e.target.checked })
              }
            />
            <span>
              Play a short chime when a lesson is verified or a rung advances.
              <span className="block text-[11px] text-text-muted mt-0.5">
                The confetti animation always plays unless your OS sets{" "}
                <code className="font-mono">prefers-reduced-motion</code>.
              </span>
            </span>
          </label>
        </Section>

        <Section title="Run confirmation">
          <label className="flex items-start gap-2 text-[13px] cursor-pointer">
            <input
              type="checkbox"
              className="mt-0.5"
              checked={draft.confirmRuns !== false}
              onChange={(e) => setDraft({ ...draft, confirmRuns: e.target.checked })}
            />
            <span>
              Confirm every AI run before it fires.
              <span className="block text-[11px] text-text-muted mt-0.5">
                On (recommended): every run opens a popover showing the skill, full
                prompt, model, estimated cost, and output target. Off: power-user
                one-click runs straight to the default model — the model menu on each
                button still lets you confirm or edit first.
              </span>
            </span>
          </label>
        </Section>

        <Section title="Agent lifecycle">
          <label className="flex items-start gap-2 text-[13px] cursor-pointer">
            <input
              type="checkbox"
              className="mt-0.5"
              checked={!!draft.closeAgentAfterRun}
              onChange={(e) =>
                setDraft({ ...draft, closeAgentAfterRun: e.target.checked })
              }
            />
            <span>
              Close the per-course agent after each run.
              <span className="block text-[11px] text-text-muted mt-0.5">
                Off (recommended): the agent is reused and sends are serialized,
                preserving context. On: a brand-new agent is created for every
                run — slower, no shared context, but guarantees no{" "}
                <code className="font-mono">agent_busy</code> state can persist.
              </span>
            </span>
          </label>
        </Section>

        <Section title="Models cache">
          <Button
            variant="secondary"
            onClick={async () => {
              const list = await window.api.models.list(true);
              setModels(list);
              pushToast({ kind: "success", title: `${list.length} models loaded` });
            }}
          >
            Refresh model list
          </Button>
        </Section>
      </div>
      <div className="flex justify-end gap-2 mt-5">
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button variant="primary" onClick={save}>
          Save
        </Button>
      </div>
    </Modal>
  );
}

function defaultReader(r: AppPrefs["reader"]) {
  return (
    r ?? {
      widthCh: 72 as 72,
      fontSizePx: 17,
      fontFamily: "serif" as const,
      lineHeight: 1.7,
      sepia: false,
    }
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-[11px] uppercase tracking-wider text-text-muted mb-1.5">
        {title}
      </div>
      {children}
    </div>
  );
}
