import React from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

interface Props {
  /** Reset the boundary when this value changes (e.g. the active view id). */
  resetKey?: string;
  children: React.ReactNode;
}

interface State {
  error: Error | null;
}

/**
 * Catches render/runtime errors in a subtree so one broken view can't take
 * down the whole app. Shows an inline, recoverable fallback with a retry that
 * re-mounts the subtree. Auto-resets when `resetKey` changes (navigation).
 */
export class ErrorBoundary extends React.Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidUpdate(prev: Props) {
    if (prev.resetKey !== this.props.resetKey && this.state.error) {
      this.setState({ error: null });
    }
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("[ErrorBoundary]", error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="h-full flex items-center justify-center p-8">
          <div className="max-w-md w-full rounded-xl border border-danger/40 bg-danger/5 p-5">
            <div className="flex items-center gap-2 text-[13px] font-semibold text-danger">
              <AlertTriangle size={15} /> This section hit an error
            </div>
            <p className="mt-1.5 text-[12.5px] text-text-muted break-words">
              {this.state.error.message || "An unexpected error occurred while rendering this view."}
            </p>
            <button
              onClick={() => this.setState({ error: null })}
              className="mt-3 inline-flex items-center gap-1.5 h-7 px-2.5 rounded text-[12px] border border-border bg-bg-surface hover:border-accent hover:text-accent"
            >
              <RotateCcw size={13} /> Reload this section
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
