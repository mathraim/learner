import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./styles/globals.css";

interface BoundaryState {
  error: Error | null;
  info?: string;
}

class RootErrorBoundary extends React.Component<
  { children: React.ReactNode },
  BoundaryState
> {
  state: BoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): BoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("[RootErrorBoundary]", error, info);
    this.setState({ error, info: info.componentStack ?? undefined });
  }

  render() {
    if (this.state.error) {
      return (
        <div style={{
          padding: 24,
          fontFamily: "ui-monospace, Menlo, monospace",
          color: "#e6e8eb",
          background: "#0e0f12",
          minHeight: "100vh",
          overflow: "auto",
        }}>
          <h1 style={{ fontSize: 18, marginBottom: 8 }}>Renderer crashed</h1>
          <div style={{ color: "#ff8c8c", whiteSpace: "pre-wrap", marginBottom: 12 }}>
            {String(this.state.error?.stack ?? this.state.error?.message ?? this.state.error)}
          </div>
          {this.state.info && (
            <details>
              <summary style={{ cursor: "pointer", color: "#9aa0a6" }}>Component stack</summary>
              <pre style={{ whiteSpace: "pre-wrap", color: "#9aa0a6" }}>{this.state.info}</pre>
            </details>
          )}
        </div>
      );
    }
    return this.props.children;
  }
}

function installGlobalErrorOverlay() {
  const ensureBox = (): HTMLElement => {
    let box = document.getElementById("__global_err__");
    if (box) return box;
    box = document.createElement("div");
    box.id = "__global_err__";
    box.style.cssText =
      "position:fixed;left:0;right:0;bottom:0;max-height:50vh;overflow:auto;background:#3a0f0f;color:#ffd7d7;font:12px ui-monospace,Menlo,monospace;padding:8px 12px;z-index:99999;border-top:1px solid #7a1f1f;white-space:pre-wrap;";
    document.body.appendChild(box);
    return box;
  };
  const append = (msg: string) => {
    const box = ensureBox();
    const line = document.createElement("div");
    line.textContent = msg;
    box.appendChild(line);
  };
  window.addEventListener("error", (e) => {
    append(`[error] ${e.message} @ ${e.filename}:${e.lineno}:${e.colno}`);
  });
  window.addEventListener("unhandledrejection", (e) => {
    const r = e.reason;
    append(`[unhandledrejection] ${r?.stack ?? r?.message ?? String(r)}`);
  });
}

installGlobalErrorOverlay();

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <RootErrorBoundary>
      <App />
    </RootErrorBoundary>
  </React.StrictMode>
);
