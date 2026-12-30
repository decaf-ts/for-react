# R32 review live scenario - head

- Built Storybook from the head (`npm run build-storybook`, exit 0) and served `storybook-static` on
  `http://localhost:6087` with `python3 -m http.server` (PID 2556146, stopped after the run).
- Screenshots saved in this folder (not committed, `review-head-*.png`):
  `approval-default-1280`, `approval-dark-375`, `question-default-1280`, `surface-default-1280`,
  `surface-default-375`, `emulator-default-375`, `emulator-default-1280`, `emulator-dark-1280`.

## Observed

- Approval `Default` (1280 light): translated title `Permission required`, status `Awaiting approval`,
  `$ npm run test:fast` command block, description, reason, two-space JSON arguments, rows 1 Allow,
  2 Always, 3 Deny selected, 4 free-text row, footer hint and Confirm. Arrow keys/Enter/Space per tests.
- Approval `OperationChoices`: row 3 `Allow and switch to` with `Plan mode` trigger; clicking opens a
  `menu "Choices"` with Auto edit / Plan mode (checked) / Bypass permissions / Read only; picking Auto
  edit closes the menu and updates the row (`radio ... Auto edit` checked).
- Approval `DarkMode` at 375 px: dark palette classes applied through the `<html>` `dcf-palette-dark`
  ancestor; layout wraps cleanly.
- Question `Default` (1280 light): translated form name `Agent question`, badge `Deploy target`, prompt,
  flat numbered option rows with descriptions, free-text row 3, footer hint/Dismiss/Submit. Single-select
  click sets `aria-pressed` and never submits; Submit with a selection emits no alert.
- Question typing repro: clicking the free-text input and pressing `a` produced the `role="alert"`
  `Select an option or type an answer.` and the input stayed empty (keydown swallowed, `submit()` ran).
- Approval typing repro: clicking the free-text input and pressing `a` left the input empty and Deny
  selected (keydown swallowed, `confirm()` emitted `{ approved: false }`).
- Surface `Default` (1280 and 375): heading `Terminal`, `1 pending interaction`, rail item
  `Question Deploy target` with `aria-pressed`, detail region with the delegated question form; narrow
  layout stacks cleanly.
- Emulator `Default` (375 and 1280): without the optional peers `@xterm/xterm` and `@xterm/addon-fit`
  installed, the screen frame renders the translated `Terminal emulator unavailable.` status; no
  substitute renderer. `DarkMode` applies the dark palette via `<html>`.
- Console: no page errors from the terminal stories (the console buffer only holds stale entries from
  older servers on other ports).

## Reproduced findings

- Blocker: free-text row `onKeyDown={handleEnter}` in the approval and question components confirms/
  submits on every keydown and blocks typing; reference binds `(keydown.enter)` only. See `R32-REVIEW.md`.
- Major: `package-lock.json` lacks the `@xterm/xterm` and `@xterm/addon-fit` entries declared in
  `package.json`; `npm ci --dry-run --ignore-scripts --offline` fails with `ENOTCACHED` for
  `@xterm/addon-fit`. See `R32-REVIEW.md`.
