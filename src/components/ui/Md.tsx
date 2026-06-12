import React, { memo, useEffect, useState } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import * as Tooltip from "@radix-ui/react-tooltip";
import { ExternalLink, BookOpen, Copy, Check } from "lucide-react";
import { normalizeMath, transformGlossaryTerms } from "@/lib/markdown";
import { cn } from "@/lib/cn";
import { useGlossary } from "@/state/glossary";

interface Props {
  children: string;
  /** Visual style. `"prose"` (default) wraps in `.prose-lesson`. `"compact"`
   *  emits a tighter inline-friendly block (used in cards, transcripts, tooltips). */
  variant?: "prose" | "compact" | "bare";
  className?: string;
  /** When true (default for prose) external links open in the user's browser. */
  openLinksExternally?: boolean;
  /** When provided, `[[term]]` syntax becomes a hover-popover glossary
   *  lookup against `courses/<slug>/lessons/<lessonId>/glossary.json`. */
  glossary?: { slug: string; lessonId: string };
}

function GlossaryTerm({
  term,
  slug,
  lessonId,
  children,
}: {
  term: string;
  slug: string;
  lessonId: string;
  children: React.ReactNode;
}) {
  const load = useGlossary((s) => s.load);
  const [def, setDef] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    void load(slug, lessonId).then((map) => {
      if (!live) return;
      setDef(map.get(term.toLowerCase()) ?? null);
    });
    return () => {
      live = false;
    };
  }, [slug, lessonId, term, load]);
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>
        <span className="border-b border-dotted border-accent/60 text-accent/90 cursor-help">
          {children}
        </span>
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content
          side="top"
          sideOffset={6}
          className="z-50 w-[300px] rounded-md border border-border bg-bg-elevated p-3 shadow-xl text-[12.5px] outline-none text-left"
        >
          <div className="flex items-center gap-2 mb-1 text-text-muted text-[10px] uppercase tracking-wider">
            <BookOpen size={10} /> Glossary
          </div>
          <div className="font-semibold text-text-primary mb-1">{term}</div>
          {def === undefined ? (
            <div className="text-text-muted italic">Looking up…</div>
          ) : def === null ? (
            <div className="text-text-muted italic">No definition recorded yet.</div>
          ) : (
            <div className="text-text-secondary leading-relaxed">{def}</div>
          )}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

/** Open an http(s)/mailto link through the OS, intercepting every click
 *  variant so the Electron renderer never navigates away from the app, while
 *  keeping a real `href` for hover preview, copy-link, and screen readers. */
function openExternal(href: string) {
  if (typeof window !== "undefined" && "api" in window) {
    void window.api.app.openExternal(href);
  }
}

/** Extract the raw text of a fenced code block from its rendered children so
 *  the copy button has something to write regardless of syntax wrapping. */
function codeText(node: React.ReactNode): string {
  if (node == null || node === false) return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(codeText).join("");
  if (React.isValidElement(node)) {
    return codeText((node.props as { children?: React.ReactNode }).children);
  }
  return "";
}

/** A fenced code block with a hover-revealed copy button. */
function CodeBlock({ children, ...rest }: React.HTMLAttributes<HTMLPreElement>) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(codeText(children).replace(/\n$/, ""));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // clipboard unavailable — silently no-op
    }
  };
  return (
    <div className="group/code relative">
      <button
        type="button"
        onClick={copy}
        aria-label={copied ? "Copied" : "Copy code"}
        title={copied ? "Copied" : "Copy code"}
        className="absolute top-2 right-2 z-10 inline-flex items-center gap-1 h-6 px-1.5 rounded border border-border-subtle bg-bg-elevated/90 text-[11px] text-text-muted opacity-0 group-hover/code:opacity-100 focus:opacity-100 hover:text-text-primary transition-opacity"
      >
        {copied ? <Check size={11} /> : <Copy size={11} />}
        {copied ? "Copied" : "Copy"}
      </button>
      <pre {...rest}>{children}</pre>
    </div>
  );
}

const linkComponents = (glossary?: Props["glossary"]): Components => ({
  pre: ({ children, ...rest }) => <CodeBlock {...rest}>{children}</CodeBlock>,
  a: ({ href, children, ...rest }) => {
    if (href?.startsWith("#gloss:") && glossary) {
      const term = decodeURIComponent(href.slice("#gloss:".length));
      return (
        <GlossaryTerm
          term={term}
          slug={glossary.slug}
          lessonId={glossary.lessonId}
        >
          {children}
        </GlossaryTerm>
      );
    }
    const isExternal = !!href && /^(https?:|mailto:)/i.test(href);
    return (
      <a
        {...rest}
        href={href}
        target={isExternal ? "_blank" : undefined}
        rel={isExternal ? "noopener noreferrer" : undefined}
        onClick={(e) => {
          if (!href) return;
          e.preventDefault();
          openExternal(href);
        }}
        onAuxClick={(e) => {
          // Middle-click / modified click would otherwise navigate the
          // renderer; route it through the shell too.
          if (!href) return;
          e.preventDefault();
          openExternal(href);
        }}
      >
        {children} <ExternalLink size={11} className="inline" />
      </a>
    );
  },
  h2: ({ children, ...rest }) => {
    const text = String(Array.isArray(children) ? children[0] : children ?? "");
    const cls = /expert/i.test(text)
      ? "lesson-section-expert"
      : /world.?class/i.test(text)
        ? "lesson-section-worldclass"
        : "";
    return (
      <h2 className={cls} {...rest}>
        {children}
      </h2>
    );
  },
});

/**
 * Single source of truth for rendering markdown. Normalizes math
 * delimiters (`\(…\)`/`\[…\]`/```math```→`$…$`/`$$…$$`), enables GFM,
 * KaTeX, and uniformly opens external links via the Electron shell so
 * the user never accidentally navigates the renderer process.
 */
export const Md = memo(function Md({
  children,
  variant = "prose",
  className,
  openLinksExternally = true,
  glossary,
}: Props) {
  const withGloss = glossary
    ? transformGlossaryTerms(children ?? "")
    : (children ?? "");
  const src = normalizeMath(withGloss);
  const wrapperCls =
    variant === "prose"
      ? "prose-lesson"
      : variant === "compact"
        ? "prose-compact"
        : "";
  const tree = (
    <ReactMarkdown
      remarkPlugins={[remarkGfm, remarkMath]}
      rehypePlugins={[rehypeKatex]}
      components={
        openLinksExternally || glossary ? linkComponents(glossary) : undefined
      }
    >
      {src}
    </ReactMarkdown>
  );
  return (
    <div className={cn(wrapperCls, className)}>
      {glossary ? (
        // A single Provider for the whole document instead of one per term.
        <Tooltip.Provider delayDuration={150} skipDelayDuration={200}>
          {tree}
        </Tooltip.Provider>
      ) : (
        tree
      )}
    </div>
  );
});
