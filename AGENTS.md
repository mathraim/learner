# Agent conventions for this workspace

## Default: run subagents in the background and tail the log

When launching a `Task` subagent in this workspace, prefer the **background + live tail** pattern so the user has live visibility into progress instead of waiting silently for a single consolidated result.

### Pattern

1. Launch the subagent with `run_in_background: true`. This returns an `output_file` path.
2. Immediately open a shell that tails that file, with `notify_on_output` watching for meaningful progress lines (e.g. `^##`, `step`, `error`, `done`, tool-call boundaries, etc.). Use `block_until_ms: 0` so the tail runs in the background and streams live into the IDE's terminal panel.
3. Tell the user where to watch (the terminal tab) and what the subagent is doing.
4. Continue with other productive work or end the turn — rely on the subagent's completion notification rather than polling with `AwaitShell`.
5. When the completion notification arrives, the user has already seen the streamed progress, so only add commentary if there is a blocker, a synthesis across multiple subagents, or the user explicitly asks.

### When to skip this pattern

- Trivial subagent tasks expected to finish in a few seconds — just run in foreground.
- Tasks where the user explicitly asks for a foreground/blocking run.
- Read-only `explore` subagents whose only deliverable is the final report.

### Shell commands run directly (not via a subagent)

For long-running shell work (builds, test suites, scripts), launch with `block_until_ms: 0` so the terminal streams live in the IDE. Use `notify_on_output` only when the user explicitly asks for monitoring.

### Multi-step work done by the parent agent itself

Maintain a `TodoWrite` list and update statuses in real time so the user sees step-by-step progress in the UI.

## Math notation in markdown output

Learning artifacts in this workspace (diagnostics, lessons, reviews, journals, exercises, probe batches, answer keys, skill outputs — anything written to `courses/**/*.md` or shown in chat) are read in standard markdown previewers (Cursor markdown view, GitHub, VS Code preview). Those previewers **do not** render `\( ... \)` or `\[ ... \]`; they show the literal backslashes and the formula becomes unreadable.

**Rule:** Always use dollar-delimited math in markdown.

- Inline math: `$ ... $` (e.g. `$q^\top k = 0.6$`)
- Display math: `$$ ... $$` on its own lines
- Never emit `\( ... \)` or `\[ ... \]` in any `.md` file or chat message in this workspace.
- This applies to **all skills** — `knowledge-diagnostician`, `socratic-examiner`, `ultimate-teacher`, `drill-master`, `feynman-coach`, `spaced-repetition-scheduler`, `progress-tracker`, etc.
- Inside fenced code blocks, leave math as plain text (no delimiters).
- When editing an existing artifact that uses the old delimiters, convert it to `$...$` / `$$...$$` as part of the edit.
