import { useEffect } from "react";
import { useUI } from "@/state/ui";

/**
 * Vim-style two-key navigation. Press `g` then a destination letter within
 * 800 ms to jump:
 *   gh → overview (home)
 *   gl → lessons
 *   gc → curriculum
 *   gs → sources
 *   gr → review
 *   gp → progress
 *   gm → models
 *   ga → agents
 *   gy → history
 *   gx → exercises
 *   gj → projects
 *   gd → diagnose
 *   gv → verify
 *   gn → mentor
 *   gf → frontier
 *   g, → settings
 *
 * Suppressed while typing in inputs / textareas / contenteditable.
 */
const TARGETS: Record<string, string> = {
  h: "overview",
  l: "lessons",
  c: "curriculum",
  s: "sources",
  r: "review",
  p: "progress",
  m: "models",
  a: "agents",
  y: "history",
  x: "exercises",
  j: "projects",
  d: "diagnose",
  v: "verify",
  n: "mentor",
  f: "frontier",
  ",": "settings",
};

export function useGKeyNav() {
  const setActiveView = useUI((s) => s.setActiveView);
  useEffect(() => {
    let armed = false;
    let timer: number | null = null;
    const disarm = () => {
      armed = false;
      if (timer !== null) {
        window.clearTimeout(timer);
        timer = null;
      }
    };
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (
        t &&
        (t.tagName === "INPUT" ||
          t.tagName === "TEXTAREA" ||
          t.isContentEditable)
      )
        return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (!armed) {
        if (e.key === "g") {
          armed = true;
          timer = window.setTimeout(disarm, 800);
        }
        return;
      }
      // Already armed → consume the next key.
      const dest = TARGETS[e.key.toLowerCase()];
      disarm();
      if (dest) {
        e.preventDefault();
        setActiveView(dest);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      disarm();
    };
  }, [setActiveView]);
}
