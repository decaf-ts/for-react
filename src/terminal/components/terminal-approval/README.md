# DecafTerminalApproval (`ngx-decaf-terminal-approval`)

Guide for LLM agents using the terminal approval card. Read this before writing consumer code
or touching the component internals.

## What it is

Approval card for one pending tool call of the terminal surface. It shows the tool name, its
description, the shell command, the reason approval is required and the remaining arguments as
pretty-printed JSON, then emits the user's decision. The component is presentation-only: it
owns only local choice state, performs no I/O and never calls the API itself — the host
performs the call after the decision. Every visual class comes from [`theme.ts`](./theme.ts)
(`terminalApprovalTheme`) and the host palette follows `useRgxBase` (`dcf-palette-dark`).

## Consumer API

Lives in the secondary entry point `@decaf-ts/for-react/terminal`; `DecafTerminalSurface`
binds it, standalone import works too.

```ts
import { DecafTerminalApproval } from "@decaf-ts/for-react/terminal";
```

```tsx
<DecafTerminalApproval
  payload={activeApproval}       // TerminalApprovalPayload | null; default null
  reason={reason}                // host reason overriding the payload reason; default null
  disabled={busy !== null}       // blocks every decision and the cancel; default false
  onDecide={(decision) => decide(decision)} // TerminalApprovalDecision + node.emit("decideEvent", decision)
  onCancel={() => cancelActive()}           // dismiss without a decision + node.emit("cancelEvent")
/>
```

Props: `theme` (`ThemeOverride<ITerminalApprovalTheme>`), `node` (`IRgxNode`), `payload`,
`reason`, `disabled`, `className` (caller classes joined to the root slot), `uid` (stable
sanitized `useId` fallback written to `data-uid` and the input name), `locale`, `refreshing`,
`enableDarkMode` (default `true`), `onDecide` and `onCancel`. It is a React 19 function
component, safe under `StrictMode` and SSR (server rendering).

## Behavior contracts

- **Unknown tool fallback**: when no command is present, a missing or empty `toolName` renders
  the translated "Unknown tool" text, never an empty cell.
- **Gated rows**: the description, reason, command and arguments rows render only when their
  value exists; without arguments the stacked arguments row disappears entirely.
- **Decision**: the selected row emits through Confirm: Allow `{ approved: true }`, Always
  `{ approved: true, always: true }`, Choices `{ approved: true, choice }`, Deny
  `{ approved: false }` and the free-text row `{ approved: false, instead }` (plain deny when
  the text is blank).
- **Cancel**: the Escape key emits `onCancel` and `node.emit("cancelEvent")` once; there is no
  Cancel button.
- **Disabled guard**: `disabled: true` disables row selection, the choices picker, the
  free-text input and Confirm, and blocks every emission; Escape is not a bypass.
- **Reason precedence**: the `reason` prop wins over the payload `reason`; when both are absent
  the reason row is hidden.
- **Arguments rendering**: two-space `JSON.stringify` of the payload arguments, with a
  non-JSON value falling back to `String(value)`.
- **Reset**: a payload change resets the choice to Deny, clears the free text and selects
  `defaultChoice` or the first choice.

## DOM and selector contract

- Root: `[data-terminal-approval]` with `role="group"`, `data-uid` and the translated
  `agent.terminal.approval.title` name.
- Rows: one `[data-terminal-approval-row]` per rendered details row (the command row or, when
  no command exists, the tool-name row, then description and reason).
- Command: the `<code>` inside the command row carries `[data-terminal-approval-command]`.
- Arguments: the `<pre tabindex="0">` carries `[data-terminal-approval-arguments]`.
- Options: one `[data-terminal-approval-option]` `role="radio"` row per decision; the
  choices trigger wrapper carries `[data-terminal-approval-choices]`; the free-text row
  carries `[data-terminal-approval-input]`.
- Hook classes kept for existing selectors include `terminal-approval`,
  `terminal-approval__title`, `terminal-approval__status`, `terminal-approval__block`,
  `terminal-approval__block-line`, `terminal-approval__block-muted`, `terminal-approval__prompt`,
  `terminal-approval__arguments`, `terminal-approval__options`, `terminal-approval__option`,
  `terminal-approval__number`, `terminal-approval__option-label`,
  `terminal-approval__option-description`, `terminal-approval__select`,
  `terminal-approval__trigger`, `terminal-approval__field`, `terminal-approval__footer`,
  `terminal-approval__hint` and `terminal-approval__actions`. Prefer the `data-*` attributes
  or roles in new selectors.
- No static project-authored id exists on the card; `data-uid` is the per-instance id.

## Theme override

`theme` is an optional `ThemeOverride<ITerminalApprovalTheme>` merged over
`terminalApprovalTheme` with `mergeTheme` (one level: an object slot keeps its sibling keys).
Absent, the rendered classes are identical to the default theme. The 23 slots and the four
tone entries are documented in [`theme.ts`](./theme.ts).

## Gotchas (do not regress)

- Do not regress the disabled guard: selection, choices, free text, Confirm and Escape all
  block while disabled.
- The arguments `<pre>` keeps `tabIndex={0}` so keyboard users can scroll long JSON.
- Dark mode has two layers: the root class from `useRgxBase` (`dcf-palette-dark`) and the
  `dark:` utilities inside every slot.
- Choice tones come from the theme `tone` map (`default`, `primary`, `warning`, `danger`); do
  not swap or add colours.
- Enter on a row or in the input confirms, Space selects, arrow keys move focus and a row
  click focuses the input; keep the synchronous selection refs so selection and confirmation
  in one event see the same row.
- The `agent.terminal.approval.*` keys live in `src/lib/i18n/data/en.json` and `pt.json`; do
  not hardcode the copy into the component.
- Keep React 19 function components with the sanitized `useId` uid fallback; no random uid
  during render.
