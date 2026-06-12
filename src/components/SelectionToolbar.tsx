import React from "react";
import {
  Sparkles,
  MessagesSquare,
  Network,
  HelpCircle,
  GraduationCap,
} from "lucide-react";
import { HIGHLIGHT_COLORS, type HighlightColor } from "@/lib/annotations";

interface Props {
  x: number;
  y: number;
  onHighlight: (c: HighlightColor) => void;
  onAddNote: () => void;
  onDefine: () => void;
  onExplainDeeper: () => void;
  onAsk: () => void;
  onQuiz: () => void;
  onAddToModels: () => void;
}

export function SelectionToolbar(props: Props) {
  return (
    <div
      className="selection-toolbar-enter fixed z-50 bg-bg-elevated border border-border rounded-md shadow-xl flex items-center gap-0.5 p-1 text-[12px]"
      style={{ left: props.x, top: props.y, transform: "translate(-50%, -100%)" }}
      onMouseDown={(e) => e.preventDefault()}
      role="toolbar"
      aria-label="Selection actions"
    >
      {HIGHLIGHT_COLORS.map((c) => (
        <button
          key={c}
          type="button"
          title={`Highlight ${c}`}
          aria-label={`Highlight ${c}`}
          onClick={() => props.onHighlight(c)}
          className={`h-6 w-6 rounded hl-${c} border border-border-subtle hover:scale-110 transition-transform`}
        />
      ))}
      <div className="w-px h-4 bg-border mx-1" />
      <ToolbarButton onClick={props.onAddNote} title="Add note">
        Note
      </ToolbarButton>
      <ToolbarButton onClick={props.onDefine} title="Define (confirmed run)">
        <Sparkles size={11} /> Define
      </ToolbarButton>
      <ToolbarButton onClick={props.onExplainDeeper} title="Explain deeper (confirmed run)">
        <MessagesSquare size={11} /> Deeper
      </ToolbarButton>
      <ToolbarButton onClick={props.onAsk} title="Ask a question about this selection">
        <HelpCircle size={11} /> Ask
      </ToolbarButton>
      <ToolbarButton onClick={props.onQuiz} title="Quiz me on this selection">
        <GraduationCap size={11} /> Quiz
      </ToolbarButton>
      <ToolbarButton onClick={props.onAddToModels} title="Add to models (confirmed run)">
        <Network size={11} /> Models
      </ToolbarButton>
    </div>
  );
}

function ToolbarButton({
  children,
  onClick,
  title,
}: {
  children: React.ReactNode;
  onClick: () => void;
  title?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-label={title}
      className="h-7 px-2 inline-flex items-center gap-1 rounded text-text-secondary hover:text-text-primary hover:bg-bg-subtle"
    >
      {children}
    </button>
  );
}
