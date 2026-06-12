import React from "react";
import { SKILLS, skillColorClasses } from "@/lib/skills";

interface Props {
  skillId: string | undefined;
  size?: "xs" | "sm";
  showDot?: boolean;
  className?: string;
  label?: string;
  title?: string;
}

/**
 * A pill that consistently identifies an agent skill across the app.
 * The hue comes from `SKILL_COLOR` in `src/lib/skills.ts`, so chips,
 * status-bar run pills, history rows, etc. all share one visual language.
 */
export function SkillChip({
  skillId,
  size = "sm",
  showDot = true,
  className = "",
  label,
  title,
}: Props) {
  const c = skillColorClasses(skillId);
  const text = label ?? (skillId ? SKILLS[skillId]?.label ?? skillId : "unknown");
  const padding = size === "xs" ? "h-4 px-1.5 text-[9.5px]" : "h-5 px-2 text-[10.5px]";
  return (
    <span
      title={title ?? text}
      className={`inline-flex items-center gap-1 rounded border ${c.bg} ${c.text} ${c.border} ${padding} ${className}`}
    >
      {showDot && <span className={`w-1.5 h-1.5 rounded-full ${c.dot}`} />}
      <span className="truncate max-w-[160px]">{text}</span>
    </span>
  );
}
