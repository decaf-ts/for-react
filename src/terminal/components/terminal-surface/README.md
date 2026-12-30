# DecafTerminalSurface (`ngx-decaf-terminal-surface`)

Guide for LLM agents using the terminal interaction surface. Read this before writing
consumer code or touching the component internals.

## What it is

Composition root of the terminal interaction surface. It receives the pending interactions of
one session, lists them in a rail, resolves the active row and delegates the detail region to
`DecafTerminalQuestion` or `DecafTerminalApproval`. The component is presentation-only: it
owns no state, performs no I/O and never calls the API itself — the host page settles the
interaction after the emitted answer or cancellation. Every visual class comes from
[`theme.ts`](./theme.ts) (`terminalSurfaceTheme`) and the host palette follows `useRgxBase`
(`dcf-palette-dark`).

## Consumer API

Lives in the secondary entry point `@decaf-ts/for-react/terminal`; standalone import works
too.

```ts
import { DecafTerminalSurface } from "@decaf-ts/for-react/terminal";
```

```tsx
<DecafTerminalSurface
  interactions={interactions} // TerminalInteractionSnapshot[]; default []
  activeId={activeId}         // requested id; default null
  title={selectedTitle}       // heading; default ''
  disabled={busy !== null}    // blocks every action; default false
  onSelect={(id) => select(id)}       // selected id + node.emit("selectEvent", id)
  onAnswer={(submission) => answer(submission)} // { id, answer } + node.emit("answerEvent", submission)
  onCancel={(request) => cancel(request)}       // { id } + node.emit("cancelEvent", request)
/>
```

Props: `theme` (`ThemeOverride<ITerminalSurfaceTheme>`), `node` (`IRgxNode`), `interactions`,
`activeId`, `title`, `disabled`, `className` (caller classes joined to the root slot), `uid`
(stable sanitized `useId` fallback written to `data-uid`), `locale`, `refreshing`,
`enableDarkMode` (default `true`), `onSelect`, `onAnswer` and `onCancel`. It is a React 19
function component, safe under `StrictMode` and SSR (server rendering). It never re-implements the
question or approval markup.

## Behavior contracts

- **Pending filter**: rows whose `status` is not `pending` are filtered out; a non-array or
  undefined `interactions` payload normalizes to an empty list (DECAF-895 guard) and renders
  the empty state and select prompt without throwing.
- **Active resolution**: the requested `activeId` when that row is still pending, otherwise
  the first pending row, otherwise `null`.
- **Rail labels**: approvals show the tool name; questions show the first question header,
  then its question text; both fall back to the interaction id.
- **Selection**: clicking a rail item emits `onSelect` and `node.emit("selectEvent", id)`; it
  never answers on its own.
- **Question answer**: the delegated question form emits an answer result, forwarded as
  `onAnswer` plus `node.emit("answerEvent", { id, answer: { answers } })` for the active row.
- **Approval decision**: the delegated card emits a decision, forwarded as `onAnswer` plus
  `node.emit("answerEvent", { id, answer: decision })`.
- **Cancel**: the delegated cancel (or Escape) emits `onCancel` plus
  `node.emit("cancelEvent", { id })`.
- **Disabled guard**: `disabled: true` blocks the answer, the decision and the cancel; the
  delegated controls are disabled too.

## DOM and selector contract

- Root: `[data-terminal-surface]` with `data-uid` and the `title` or translated
  `agent.terminal.surface.title` name.
- Count: the pending count keeps `role="status"` and `aria-live="polite"` with the translated
  `pendingOne`/`pendingMany` label.
- Rail items: one `[data-terminal-surface-item]` wrapper per pending row containing the
  unstyled `DecafButton` bound with `aria-pressed` and the active or default item classes.
- Empty rail: the shipped `DecafEmptyState` (`showIcon={false}`) with the translated
  `empty`/`emptyHint` strings when nothing is pending.
- Detail region: `[data-terminal-surface-detail]` with `role="region"` and the translated
  `detailLabel`; it holds the delegated question or approval or the dashed `selectPrompt`.
- Hook classes kept for existing selectors include `terminal-surface`,
  `terminal-surface__header`, `terminal-surface__heading`, `terminal-surface__title`,
  `terminal-surface__count`, `terminal-surface__count-value`, `terminal-surface__body`,
  `terminal-surface__rail`, `terminal-surface__list`, `terminal-surface__list-item`,
  `terminal-surface__item`, `terminal-surface__item--active`,
  `terminal-surface__item-kind`, `terminal-surface__item-label`,
  `terminal-surface__detail` and `terminal-surface__select-prompt`.

## Theme override

`theme` is an optional `ThemeOverride<ITerminalSurfaceTheme>` merged over
`terminalSurfaceTheme` with `mergeTheme` (one level). Absent, the rendered classes are
identical to the default theme. The 16 slots are documented in [`theme.ts`](./theme.ts).

## Gotchas (do not regress)

- Do not regress the DECAF-895 guard: the pending list must keep normalizing a non-array
  payload to `[]`.
- Each rail item binds one class string choosing `itemActive` or `item`; do not add a second
  full-string class binding.
- The body stacks at 720px (`max-[720px]:grid-cols-1`) and the rail caps its height there
  (`max-[720px]:max-h-60 max-[720px]:overflow-y-auto`); neither can be dropped.
- Keep the dark palette class on the root; the `dark:` utilities inside every slot stay beside
  their light classes.
- The `agent.terminal.surface.*` keys live in `src/lib/i18n/data/en.json` and `pt.json`; do
  not hardcode the copy into the component.
