# Rubric — Experience (navigation/IA, reader, feedback, a11y, theming, copy, onboarding)

Perfect = every dimension 10/10. Baseline from the 2026-06-09 audit.

## J. Navigation & information architecture

| # | Dimension | Hard bar (10/10) | Kill criterion | Baseline |
|---|-----------|------------------|----------------|----------|
| J1 | Mental model | Rail is phase-grouped around the learning cycle (Plan / Learn / Practice / Retain / Reflect); each functionality has one obvious home. | Flat list of 14 views with no grouping. | 4 |
| J2 | No "Reviews" catch-all | Reviews dissolved; Diagnose, Verify, Mentor each live in their proper section. | A generic "Reviews" bucket exists. | 3 |
| J3 | Always-available next action | "What's next" reachable from anywhere; never a dead screen. | User lands somewhere with no next step. | 5 |
| J4 | Rail badges | Counts + tone preserved even when collapsed (numeric mini-badge). | Collapsed badges degrade to one generic dot. | 3 |
| J5 | Context dock | A right dock shows context (outline, actions, background runs) without modal pile-ups. | Context only via stacked modals. | 4 |
| J6 | Wayfinding | Active section, breadcrumb, and back/forward are always clear. | User gets lost between views. | 5 |

## K. Reader

| # | Dimension | Hard bar (10/10) | Kill criterion | Baseline |
|---|-----------|------------------|----------------|----------|
| K1 | Structure | Auto TOC with scroll-sync + reading-progress bar. | No TOC for long docs. | 5 |
| K2 | Annotation | Multi-color highlights + attached notes, persisted and listed. | Single/no highlight color; notes lost. | 5 |
| K3 | Selection actions | Select text → Ask / Quiz / Explain / Highlight inline. | No selection actions. | 3 |
| K4 | Focus mode | Distraction-free reading toggle. | None. | 2 |
| K5 | Typography/theme | Font size, family, width, line-height, light/dark/sepia — applied and persisted. | Controls are dead UI. | 2 |
| K6 | Rich rendering | KaTeX, code copy, hovercards/glossary, real external links (middle-click/new-tab/screen-reader safe). | Links are `href="#"`. | 6 |
| K7 | Bidirectional links | Lesson ↔ sources/models/cards cross-links. | None. | 3 |
| K8 | Unified doc reader | Curriculum/sources/frontier/models prose use the same reader chrome, not raw dumps. | Each is a bare `<Md>` dump. | 3 |

## L. Feedback & states

| # | Dimension | Hard bar (10/10) | Kill criterion | Baseline |
|---|-----------|------------------|----------------|----------|
| L1 | Loading vs empty vs error | Every async view distinguishes loading (skeleton), empty (CTA), and error (retry). | Flash-of-empty-state before content. | 4 |
| L2 | Toasts | Per-toast auto-dismiss timers; correct stacking; dismissible; a11y labelled. | One toast resets all timers. | 4 |
| L3 | Optimistic + reconcile | Mutations show immediate feedback and reconcile/rollback on failure. | Silent no-op on failure. | 4 |
| L4 | Stale selection | Deleting the selected item resets selection; no blank pane. | Blank pane after delete. | 3 |
| L5 | Confirm + undo | Destructive actions confirm and offer undo where feasible. | Irreversible silent delete. | 3 |

## M. Accessibility

| # | Dimension | Hard bar (10/10) | Kill criterion | Baseline |
|---|-----------|------------------|----------------|----------|
| M1 | Labels | Every icon-only control has an `aria-label`. | Unlabelled icon buttons. | 4 |
| M2 | Dialogs | All overlays: `role=dialog`/`aria-modal`, focus trap, Escape, restore focus. | Modal without focus trap/Escape. | 4 |
| M3 | Tabs/toggles | Valid tablist/tab semantics; `aria-pressed` on toggles. | Invalid ARIA roles. | 4 |
| M4 | Keyboard | Full keyboard operation; visible focus ring; logical order. | Mouse-only flows. | 5 |
| M5 | Contrast | All text/controls meet WCAG AA in every theme. | Sub-AA text. | 6 |

## N. Theming & visual

| # | Dimension | Hard bar (10/10) | Kill criterion | Baseline |
|---|-----------|------------------|----------------|----------|
| N1 | Theme actually applies | Light/dark/sepia + base font size apply app-wide via tokens. | Theme setting is dead. | 2 |
| N2 | Token discipline | No hardcoded hex in graphs/heatmaps; all via theme tokens. | Graph breaks in light/sepia. | 5 |
| N3 | Persisted view state | Node positions, panel widths, last view persisted. | Layout resets each launch. | 5 |
| N4 | Visual consistency | Spacing/typography/color scale consistent across views. | Ad-hoc per-view styling. | 6 |

## O. Copy & microcopy

| # | Dimension | Hard bar (10/10) | Kill criterion | Baseline |
|---|-----------|------------------|----------------|----------|
| O1 | Accurate names | No stale "Reviews" references after IA change; rationale/hints match section names. | Copy references removed concepts. | 4 |
| O2 | Action clarity | Buttons say what they do ("Open Studio", not a mislabeled "Run"). | Mislabeled actions. | 5 |
| O3 | Honest status | Status text reflects real state (queued/streaming/error). | Misleading status. | 5 |

## P. Onboarding & courses

| # | Dimension | Hard bar (10/10) | Kill criterion | Baseline |
|---|-----------|------------------|----------------|----------|
| P1 | Key flow | Test key BEFORE persisting; delete on failure; color-coded; submit on Enter; link to get a key. | Bad key persisted, no feedback. | 4 |
| P2 | First-run guidance | Clear path from empty state → first course → first step. | User stranded at empty state. | 5 |
| P3 | Course CRUD | Create/open/delete courses with confirm, validation, and feedback; reset transient form state. | Open failure is silent. | 5 |
