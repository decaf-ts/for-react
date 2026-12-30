# DecafTerminalQuestion (`ngx-decaf-terminal-question`)

Guide for LLM agents using the terminal question form. Read this before writing consumer code
or touching the component internals.

## What it is

Form that collects answers for a batch of terminal questions. Each `TerminalQuestionItem`
renders as a `fieldset` with a `legend`, its single- or multi-select option list and an
always-present free-text "Other" field; questions without options render the free-text (or
secret) answer field. The form is presentation-only: it owns selection state, validates
locally and emits the collected answers; the host performs the API call. Every visual class
comes from [`theme.ts`](./theme.ts) (`terminalQuestionTheme`) and the host palette follows
`useRgxBase` (`dcf-palette-dark`).

## Consumer API

Lives in the secondary entry point `@decaf-ts/for-react/terminal`; `DecafTerminalSurface`
binds it, standalone import works too.

```ts
import { DecafTerminalQuestion } from "@decaf-ts/for-react/terminal";
```

```tsx
<DecafTerminalQuestion
  questions={activeQuestions} // TerminalQuestionItem[]; default []
  disabled={busy !== null}    // blocks every control; default false
  onAnswered={(result) => submitAnswer(result)} // TerminalQuestionResult + node.emit("answeredEvent", result)
  onCancel={() => cancelActive()}               // dismiss without answering + node.emit("cancelEvent")
/>
```

Props: `theme` (`ThemeOverride<ITerminalQuestionTheme>`), `node` (`IRgxNode`), `questions`,
`disabled`, `className` (caller classes joined to the root slot), `uid` (stable sanitized
`useId` fallback written to `data-uid` and used for per-instance ids and names), `locale`,
`refreshing`, `enableDarkMode` (default `true`), `onAnswered` and `onCancel`. It is a React 19
function component, safe under `StrictMode` and SSR (server rendering).

## Behavior contracts

- **Single-select**: choosing an option replaces the previous selection of that question and
  never submits.
- **Multi-select**: `multiSelect: true` toggles the chosen label in and out of the selection
  once, whether clicked from the checkbox or from the row (the row handler ignores clicks
  inside the checkbox wrapper).
- **Custom answer**: the free-text field is always present and stored per question; an option
  question offers it as "Other".
- **Validation**: submitting with any question that has neither a selection nor custom text
  sets `invalid`, renders the `role="alert"` error and emits nothing; the error clears on the
  next selection or custom input.
- **Submit**: a valid submit prevents the browser default and emits one result whose answers
  follow the question order; the custom text is trimmed before emission.
- **Reset**: changing `questions` resets selections, custom texts and `invalid`.
- **Disabled guard**: `disabled: true` blocks toggles, custom input, submit and cancel, and
  disables the inputs and buttons. Submit is also disabled while there are no questions.
- **Secret answers**: `secret: true` renders a password input with
  `autocomplete="new-password"`.

## DOM and selector contract

- Root: `[data-terminal-question]` on the `novalidate` form with `data-uid` and the
  translated `agent.terminal.question.form` name.
- Groups: one `[data-terminal-question-group]` `fieldset` per question with an `sr-only`
  legend, the `DecafBadge`-based header, the prompt and the option panel.
- Options: one `[data-terminal-question-option]` wrapper per option holding the unstyled
  `DecafButton` row (`aria-pressed`) or the `DecafCheckbox` row, inside
  `[data-terminal-question-options]` (the only vertical scroll list).
- Inputs: `[data-terminal-question-input]` on every own-answer row (the `DecafInputField` or
  `DecafPasswordField` wrapper); the own-answer row sits beside the scroll list, never inside
  it.
- Error: `[data-terminal-question-error]` on the `role="alert"` invalid paragraph.
- Per-instance ids: every generated id (`${uid}-q<index>-<suffix>`) and control `name`
  (`${uid}-q<index>`, `${uid}-q<index>-<n>` for checkbox options, `${uid}-q<index>-custom` for
  answer inputs) derives from the instance uid; two forms on one page never collide.
- Hook classes kept for existing selectors include `terminal-question`,
  `terminal-question__group`, `terminal-question__header`, `terminal-question__prompt`,
  `terminal-question__options`, `terminal-question__option`,
  `terminal-question__option-label`, `terminal-question__option-description`,
  `terminal-question__number`, `terminal-question__field`, `terminal-question__footer`,
  `terminal-question__hint`, `terminal-question__error` and `terminal-question__actions`.

## Theme override

`theme` is an optional `ThemeOverride<ITerminalQuestionTheme>` merged over
`terminalQuestionTheme` with `mergeTheme` (one level). Absent, the rendered classes are
identical to the default theme. The 22 slots are documented in [`theme.ts`](./theme.ts).

## Gotchas (do not regress)

- Never reintroduce a static per-index id or radio name; ids and names derive from the
  instance uid and every `for` must resolve to a rendered id.
- Do not regress the disabled guard in the selection, custom input, submit and cancel paths.
- The custom text stays raw in state and is trimmed only on submit.
- Never bring back `truncate` or `overflow-x-hidden`: the option label and full description
  stack in a column (`optionBody`), long words break (`break-words`) and the multi-select
  description is indented to align with its checkbox label.
- Keep `ml-auto` on the actions row and keep the option row height at least one control tall
  (`min-h-(--dcf-control-height)`).
- The `agent.terminal.question.*` keys live in `src/lib/i18n/data/en.json` and `pt.json`; do
  not hardcode the copy into the component.
- Keep `field` on a wrapper around the kit input so its borderless `[&_input]:...` rules reach
  the native input, and keep the dark palette class on the root.
