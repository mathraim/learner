import React from "react";
import * as Popover from "@radix-ui/react-popover";
import { ChevronDown, DollarSign, Circle } from "lucide-react";
import { useUI } from "@/state/ui";
import type { ModelSelection } from "../../electron/fs/schemas";
import { cn } from "@/lib/cn";

interface Props {
  value: ModelSelection;
  onChange: (m: ModelSelection) => void;
  align?: "start" | "center" | "end";
}

export function ModelPicker({ value, onChange, align = "end" }: Props) {
  const { models } = useUI();
  const current = models.find((m) => m.id === value.id);

  const everyday = models.filter((m) => m.group === "everyday");
  const premium = models.filter((m) => m.group === "premium");

  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <button
          className="h-7 px-2 inline-flex items-center gap-1 text-[12px] text-text-secondary hover:text-text-primary border-l border-border"
          title="Choose model"
        >
          <span className="max-w-[140px] truncate">
            {current?.label ?? value.id}
          </span>
          <ChevronDown size={12} />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align={align}
          sideOffset={6}
          className="z-50 w-[320px] rounded-md border border-border bg-bg-elevated p-2 shadow-xl outline-none text-[13px]"
        >
          <Section title="Everyday (Auto + Composer)">
            {everyday.map((m) => (
              <ModelRow
                key={m.id}
                label={m.label}
                selected={m.id === value.id}
                onClick={() => onChange({ id: m.id })}
              />
            ))}
          </Section>
          <Section title="Premium (API pool)">
            {premium.map((m) => (
              <ModelRow
                key={m.id}
                label={m.label}
                premium
                dots={m.costDots}
                selected={m.id === value.id}
                onClick={() => onChange({ id: m.id })}
              />
            ))}
          </Section>
          <div className="px-2 py-2 text-[11px] text-text-muted border-t border-border-subtle mt-2">
            Composer is included in your plan. Premium models draw from your API
            allowance.
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-1">
      <div className="text-[10px] uppercase tracking-wider text-text-muted px-2 py-1">
        {title}
      </div>
      <div>{children}</div>
    </div>
  );
}

function ModelRow({
  label,
  selected,
  onClick,
  premium,
  dots,
}: {
  label: string;
  selected: boolean;
  onClick: () => void;
  premium?: boolean;
  dots?: 1 | 2 | 3 | 4;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "w-full flex items-center justify-between px-2 py-1.5 rounded hover:bg-bg-subtle",
        selected && "bg-bg-subtle text-accent"
      )}
    >
      <span className="truncate">{label}</span>
      <span className="flex items-center gap-1 text-text-muted">
        {premium && <DollarSign size={11} />}
        {dots &&
          Array.from({ length: dots }).map((_, i) => (
            <Circle key={i} size={5} fill="currentColor" />
          ))}
      </span>
    </button>
  );
}
