import React, { useEffect } from "react";
import * as Popover from "@radix-ui/react-popover";
import { Type, ChevronDown } from "lucide-react";
import { useUI } from "@/state/ui";
import { Button } from "./ui/Button";
import type { ReaderPrefs } from "../../electron/ipc/channels";

const DEFAULTS: ReaderPrefs = {
  widthCh: 72,
  fontSizePx: 17,
  fontFamily: "serif",
  lineHeight: 1.7,
  sepia: false,
};

const FONT_FAMILIES: Record<ReaderPrefs["fontFamily"], string> = {
  serif: '"Charter", "Source Serif Pro", ui-serif, Georgia, serif',
  sans: '"Inter", -apple-system, system-ui, sans-serif',
  mono: '"Berkeley Mono", "JetBrains Mono", ui-monospace, Menlo, monospace',
};

/**
 * Apply the current reader prefs to the document via CSS variables.
 * Called once at app startup and on every change so the prefs page +
 * reader popover act as a single source of truth.
 */
export function useReaderPrefsCssVars() {
  const prefs = useUI((s) => s.prefs);
  useEffect(() => {
    const r = prefs?.reader ?? DEFAULTS;
    const root = document.documentElement;
    root.style.setProperty("--reader-width", `${r.widthCh}ch`);
    root.style.setProperty("--reader-font-size", `${r.fontSizePx}px`);
    root.style.setProperty("--reader-line-height", String(r.lineHeight));
    root.style.setProperty("--reader-font-family", FONT_FAMILIES[r.fontFamily]);
  }, [prefs?.reader]);
}

interface Props {
  /** When provided, this scroller element gets the .reader-sepia class
   *  applied/removed automatically. */
  scrollerRef?: React.RefObject<HTMLElement>;
}

export function ReaderSettingsPopover({ scrollerRef }: Props) {
  const { prefs, setPrefs, pushToast } = useUI();
  const r: ReaderPrefs = prefs?.reader ?? DEFAULTS;

  // Apply sepia class to the scroller without re-rendering the whole tree.
  useEffect(() => {
    const el = scrollerRef?.current;
    if (!el) return;
    if (r.sepia) el.classList.add("reader-sepia");
    else el.classList.remove("reader-sepia");
  }, [r.sepia, scrollerRef]);

  const update = async (patch: Partial<ReaderPrefs>) => {
    if (!prefs) return;
    const next = { ...prefs, reader: { ...r, ...patch } };
    setPrefs(next);
    try {
      await window.api.app.setPrefs(next);
    } catch (e: any) {
      pushToast({
        kind: "error",
        title: "Couldn't save reader settings",
        body: e?.message ?? String(e),
      });
    }
  };

  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <button
          className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-[12px] text-text-muted hover:text-text-primary hover:bg-bg-subtle transition-[background-color,color] duration-100"
          title="Reader settings"
        >
          <Type size={12} />
          Reader
          <ChevronDown size={10} />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={6}
          className="z-50 w-[300px] rounded-md border border-border bg-bg-elevated p-3 shadow-xl outline-none text-[13px]"
        >
          <div className="space-y-3">
            <Row label="Width">
              <SegBtn
                options={[
                  { id: 58, label: "Narrow" },
                  { id: 72, label: "Medium" },
                  { id: 92, label: "Wide" },
                  { id: 110, label: "Full" },
                ]}
                value={r.widthCh}
                onChange={(v) => void update({ widthCh: v as ReaderPrefs["widthCh"] })}
              />
            </Row>
            <Row label="Font">
              <SegBtn
                options={[
                  { id: "serif", label: "Serif" },
                  { id: "sans", label: "Sans" },
                  { id: "mono", label: "Mono" },
                ]}
                value={r.fontFamily}
                onChange={(v) =>
                  void update({ fontFamily: v as ReaderPrefs["fontFamily"] })
                }
              />
            </Row>
            <Row label="Size">
              <div className="flex items-center gap-2 flex-1">
                <input
                  type="range"
                  min={14}
                  max={22}
                  value={r.fontSizePx}
                  onChange={(e) =>
                    void update({ fontSizePx: parseInt(e.target.value, 10) })
                  }
                  className="flex-1"
                />
                <span className="text-[11px] text-text-muted tabular-nums w-9 text-right">
                  {r.fontSizePx}px
                </span>
              </div>
            </Row>
            <Row label="Line height">
              <div className="flex items-center gap-2 flex-1">
                <input
                  type="range"
                  min={1.4}
                  max={1.9}
                  step={0.05}
                  value={r.lineHeight}
                  onChange={(e) =>
                    void update({ lineHeight: parseFloat(e.target.value) })
                  }
                  className="flex-1"
                />
                <span className="text-[11px] text-text-muted tabular-nums w-9 text-right">
                  {r.lineHeight.toFixed(2)}
                </span>
              </div>
            </Row>
            <div className="pt-2 border-t border-border-subtle flex items-center justify-between">
              <label className="text-[12.5px] inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={r.sepia}
                  onChange={(e) => void update({ sepia: e.target.checked })}
                />
                Sepia
              </label>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => void update(DEFAULTS)}
                title="Reset to defaults"
              >
                Reset
              </Button>
            </div>
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <div className="w-20 text-[11px] uppercase tracking-wider text-text-muted">
        {label}
      </div>
      <div className="flex-1 min-w-0 flex items-center">{children}</div>
    </div>
  );
}

function SegBtn<T extends string | number>({
  options,
  value,
  onChange,
}: {
  options: { id: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="inline-flex border border-border rounded overflow-hidden">
      {options.map((o) => (
        <button
          key={String(o.id)}
          onClick={() => onChange(o.id)}
          className={
            "px-2 h-7 text-[12px] " +
            (o.id === value
              ? "bg-accent text-bg-canvas"
              : "text-text-muted hover:text-text-primary hover:bg-bg-subtle")
          }
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
