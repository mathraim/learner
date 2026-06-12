/**
 * Markdown normalization helpers shared by every markdown surface.
 *
 * The most important job is `normalizeMath`: agents (and `AGENTS.md`) ask
 * for `$...$` and `$$...$$` math delimiters, but in practice agents still
 * emit `\(...\)` and `\[...\]` and sometimes ` ```math … ``` ` blocks.
 * Standard markdown previewers — including `react-markdown` + `remark-math`
 * — render those literally, which is exactly what made review cards look
 * "weird".
 *
 * Also handles cloze deletion syntax: `{{c1::answer}}` → `▢▢▢` on the
 * front, `**answer**` on the back. Other small fixups: smart-quote
 * wrappers around code, stripping trailing `|` from cloze tail markers.
 */
/**
 * Replace `[[term]]` with markdown links to `#gloss:<term>` so the Md
 * component's `<a>` handler can render a hover-popover. Skips occurrences
 * inside fenced code blocks and inline code so prose-authored terms don't
 * collide with code that happens to use the syntax.
 */
export function transformGlossaryTerms(input: string): string {
  if (!input || !input.includes("[[")) return input;
  // Strip fenced code, replace, then put them back.
  const fences: string[] = [];
  const withoutFences = input.replace(/```[\s\S]*?```/g, (m) => {
    fences.push(m);
    return `\u0000FENCE${fences.length - 1}\u0000`;
  });
  const inlines: string[] = [];
  const withoutInline = withoutFences.replace(/`[^`\n]+`/g, (m) => {
    inlines.push(m);
    return `\u0000INL${inlines.length - 1}\u0000`;
  });
  const replaced = withoutInline.replace(
    /\[\[([^[\]\n]{1,80})\]\]/g,
    (_m, term: string) => {
      const safe = term.trim().replace(/\s+/g, " ");
      if (!safe) return _m;
      return `[${safe}](#gloss:${encodeURIComponent(safe)})`;
    }
  );
  return (
    replaced
      // eslint-disable-next-line no-control-regex -- NUL sentinels guard inline/fence spans
      .replace(/\u0000INL(\d+)\u0000/g, (_m, i) => inlines[parseInt(i, 10)] ?? _m)
      // eslint-disable-next-line no-control-regex -- NUL sentinels guard inline/fence spans
      .replace(/\u0000FENCE(\d+)\u0000/g, (_m, i) => fences[parseInt(i, 10)] ?? _m)
  );
}

export function normalizeMath(input: string): string {
  if (!input) return "";
  let s = input;

  // Unwrap ```math ... ``` and ```latex ... ``` fenced blocks into $$ ... $$.
  s = s.replace(/```(?:math|latex|tex)\s*\n([\s\S]*?)\n?```/g, (_m, body) => {
    return `\n$$\n${String(body).trim()}\n$$\n`;
  });

  // \[ ... \] → $$ ... $$
  s = s.replace(/\\\[([\s\S]+?)\\\]/g, (_m, body) => `$$${String(body).trim()}$$`);

  // \( ... \) → $ ... $
  s = s.replace(/\\\(([\s\S]+?)\\\)/g, (_m, body) => `$${String(body).trim()}$`);

  // Some agents emit `$$...$$` with no spaces inside; that's fine for KaTeX.
  // Some emit `$<digit>` in prose which KaTeX parses as math start. We leave
  // it alone — false positives there are rarer than the alternative.

  return s;
}

/**
 * Render a cloze card. On the front, `{{c1::hidden}}` becomes a styled
 * blank. On the back, the same span is bolded.
 */
export function renderCloze(input: string, mode: "front" | "back"): string {
  if (!input) return "";
  if (mode === "front") {
    return input.replace(/\{\{c\d+::([^}]+)\}\}/g, (_m, _hidden) => "▢▢▢");
  }
  return input.replace(/\{\{c\d+::([^}]+)\}\}/g, (_m, hidden) => `**${hidden}**`);
}

/**
 * Cards sometimes arrive with stray trailing pipes or whitespace from
 * the agent's table-style emission.
 */
export function trimCard(s: string): string {
  return s.replace(/^\|+\s*|\s*\|+$/gm, "").trim();
}

/**
 * One-shot prep used by the review queue.
 */
export function prepareCardText(
  input: string,
  opts: { kind?: "cloze" | "other"; side: "front" | "back" }
): string {
  let s = trimCard(input ?? "");
  if (opts.kind === "cloze") s = renderCloze(s, opts.side);
  return normalizeMath(s);
}
