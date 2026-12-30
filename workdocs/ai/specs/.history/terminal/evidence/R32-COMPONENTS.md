# R32 components implementation evidence

- Base commit: `d42839210fd30e6b0f590e90489b445699e421cd` (`DECAF-895: docs(handoff): hand off the for-react rewrite before R13 run A`), branch `DECAF-895_newForReact`.
- Working folder: `/home/demerson/development/pdm/decaf/decaf-ts/for-react`.
- Run: 2026-12-30. Work done in place; existing uncommitted concurrent work was left untouched (no commit, push, install, worktree or subagent).

## Implemented files

Exclusive scope only (`src/terminal/**`, dedicated terminal unit specs, this evidence file):

- `src/terminal/types.ts` - all 20 reference interaction/question/approval/emulator types copied from for-angular `f359ab49`.
- `src/terminal/components/terminal-approval/{DecafTerminalApproval.tsx,theme.ts,README.md,DecafTerminalApproval.stories.tsx}`
- `src/terminal/components/terminal-question/{DecafTerminalQuestion.tsx,theme.ts,README.md,DecafTerminalQuestion.stories.tsx}`
- `src/terminal/components/terminal-surface/{DecafTerminalSurface.tsx,theme.ts,README.md,DecafTerminalSurface.stories.tsx}`
- `src/terminal/components/terminal-emulator/{DecafTerminalEmulator.tsx,theme.ts,README.md,DecafTerminalEmulator.stories.tsx,terminal-xterm-loader.ts,terminal-theme.ts,terminal-cursor.ts,terminal-ime.ts}`
- `src/terminal/terminal.css` - starts with `@import "@xterm/xterm/css/xterm.css";`; data-attribute scoped host, `.xterm` height/font/viewport and cursor custom-property/keyframe rules.
- `src/terminal/register-terminal.ts` - explicit idempotent `registerTerminalComponents()` registering the four `ngx-decaf-terminal-*` tags as kind `display`; not called at import.
- `src/terminal/public-api.ts` - nine runtime exports plus the documented 30 type exports.
- `src/terminal/index.ts` - namespace JSDoc and `export * from "./public-api.js";`.
- `src/terminal/xterm.d.ts` - minimal ambient build-time shapes for `@xterm/xterm` and `@xterm/addon-fit` (packages not installed).
- `src/terminal/README.md` - entry contracts, optional xterm peers install/unavailable fallback, nine runtime exports, registration, themes/catalog, stylesheet and gotchas.
- `tests/unit/terminal-theme-parity.spec.ts` (5 fixed tests)
- `tests/unit/terminal-emulator-helpers.spec.ts` (4 fixed tests)
- `tests/unit/terminal/xterm.stub.ts` (test double replacing the lazy loader)
- `tests/unit/terminal-entry.spec.tsx` (8 fixed tests)
- `tests/unit/components/terminal-approval.spec.tsx` (14 fixed tests)
- `tests/unit/components/terminal-question.spec.tsx` (15 fixed tests)
- `tests/unit/components/terminal-surface.spec.tsx` (12 fixed tests)
- `tests/unit/components/terminal-emulator.spec.tsx` (15 fixed tests)

No edits to `package.json`, `package-lock.json`, `scripts/**`, `src/tailwind.lib.css`, `src/assets/core.css`, demo files, `tests/integration/**`, shared guards, catalogs `src/lib/i18n/data/{en,pt}.json`, other rows or `workdocs/ai/specs/features/terminal/REPORT.md`.

## Focused proofs (run from the working folder)

Command:

```bash
NODE_ENV=test rtk proxy npx jest --watchman=false --verbose --runInBand \
  tests/unit/terminal-entry.spec.tsx \
  tests/unit/terminal-theme-parity.spec.ts \
  tests/unit/components/terminal-approval.spec.tsx \
  tests/unit/components/terminal-question.spec.tsx \
  tests/unit/components/terminal-surface.spec.tsx \
  tests/unit/components/terminal-emulator.spec.tsx \
  tests/unit/terminal-emulator-helpers.spec.ts
```

Result:

```text
PASS tests/unit/terminal-emulator-helpers.spec.ts
PASS tests/unit/components/terminal-question.spec.tsx
PASS tests/unit/components/terminal-surface.spec.tsx
PASS tests/unit/components/terminal-approval.spec.tsx
PASS tests/unit/terminal-entry.spec.tsx
PASS tests/unit/components/terminal-emulator.spec.tsx
PASS tests/unit/terminal-theme-parity.spec.ts

Test Suites: 7 passed, 7 total
Tests:       73 passed, 73 total
Snapshots:   0 total
Time:        2.464 s, estimated 3 s
```

Per-suite fixed counts: entry 8, parity 5, approval 14, question 15, surface 12, emulator 15, helpers 4 (all 73 passed; fixed test names preserved).

Key fixed proofs recorded by the run:

- `tests/unit/terminal-entry.spec.tsx`: all 8 fixed tests passed, including `ships the terminal entry folders themes stories and READMEs`, `exports the nine runtime names and the documented types`, `does not register terminal tags on import and registers all four idempotently on request`, `documents the entry contracts optional peers and gotchas in the README`, `terminal theme modules contain only type imports`, `agent.terminal catalog has the same thirty-six keys in en and pt`, `terminal adapter stylesheet carries the xterm import cursor rules and scoped selectors`, `contains no Angular Ionic or non-lazy xterm runtime import`.
- `tests/unit/terminal-theme-parity.spec.ts`: the four `matches ... to the for-angular reference at f359ab49` tests and `terminal themes use a dark class for every colour it sets` passed (the reference was loaded with `git show f359ab49:<path>` + `typescript.transpileModule`).
- `tests/unit/components/terminal-approval.spec.tsx`: all 14 fixed tests passed, including decisions + node events, theme slots/overrides, choices popup, keyboard/focus, Escape-only cancel, disabled guard, payload reset, StrictMode/SSR and dark-class/UID.
- `tests/unit/components/terminal-question.spec.tsx`: all 15 fixed tests passed, including single/multi selection, checkbox/row single toggle, ordered trimmed submit, validation, reset, secret password field, uid-derived ids/names, disabled guard, StrictMode/SSR and dark-class/UID.
- `tests/unit/components/terminal-surface.spec.tsx`: all 12 fixed tests passed, including non-array/undefined DECAF-895 guard, pending filter, active resolution, row labels fallback, delegation, emissions and disabled guard.
- `tests/unit/components/terminal-emulator.spec.tsx`: all 15 fixed tests passed, including lazy xterm load, reference options, Tab/Shift+Tab release, input/font/scrollback/accessible-name behavior, read-only fitting, buffered write/reset/destroy, typed/resize heuristics, unavailable fallback, ref handle write/reset/unavailable, StrictMode/SSR, dark palette and no `forwardRef` source use.
- `tests/unit/terminal-emulator-helpers.spec.ts`: all 4 fixed tests passed (palette OSC layering, contrast cursor properties, IME commit forwarding/dedup).

## Difficulties and fixes during implementation

- Approval Enter confirmation read stale React state when the key event selected and confirmed in one event; added synchronous state refs (`choiceRef`, `insteadRef`, `selectedChoiceRef`) so Enter uses the current row.
- Question form defaulted `questions = []` in destructuring, which made the reset effect loop on every render; normalized with `Array.isArray(questions) ? questions : []` and effect dependency `[questions]` (undefined stable).
- Multi-select row deselection left the `DecafCheckbox` input visually checked because its internal value was touched; passed `value={selected}` alongside `checked={selected}` to keep it controlled.
- Removed invalid DOM nesting warnings by rendering status/hint as `div`, input/checkbox wrappers as `div`/`label`-safe structures and keeping single-option wrappers span-only around `DecafButton`.
- Terminal theme parity dark-class test initially treated `dark:focus-visible:outline-primary-400` as a light token; now ignores variant prefixes containing `dark` and uses a stricter colour-utility pattern.
- Jest does not support `expect(value, message)`; replaced with explicit `throw new Error(...)` guards in specs.
- Emulator spec source assertion for no `forwardRef` failed because the component JSDoc contained the word; reworded the JSDoc to describe the React 19 function component without the literal token.
- The entry spec first treated a `[data-terminal-emulator-screen]` selector as missing `[data-terminal-emulator]`; corrected the scoped-selector check to accept the `[data-terminal-emulator` prefix while still requiring `[data-terminal-emulator-screen]` for every `.xterm` selector.

## Deviations and flagged decisions

- DECISION FLAGGED FOR REVIEW: did not create `tests/integration/terminal-packaging.spec.ts` (6 fixed tests) vs the IMPLEMENTER-PROMPT S4 step asking for it - the row prompt explicitly forbids editing `tests/integration/**` and limits the exclusive scope to `src/terminal/**`, dedicated terminal unit specs and this evidence file. The integration/owner pass must add that spec.
- DECISION FLAGGED FOR REVIEW: did not edit the shared packaging/config files vs the IMPLEMENTER-PROMPT S4 list (`package.json` exports/peers, `package-lock.json` offline refresh, `src/tailwind.lib.css`, regenerated `src/assets/core.css`, `scripts/bundle-styles.mjs`, `tests/unit/styling/styles-bundle.spec.ts`, `tests/integration/for-react-declaration-resolution.spec.ts`, `.storybook/main.ts`) - the row prompt forbids package.json/package-lock, scripts, `src/tailwind.lib.css`, `src/assets/core.css`, shared guards and tests/integration and reserves them for integration/owner. All required integration values are listed below.
- DECISION FLAGGED FOR REVIEW: the React emulator adapts the reference with an optional `theme` prop (`ThemeOverride<ITerminalEmulatorTheme>` via `mergeTheme`), while the Angular reference exposes its class map directly; this keeps the React kit override convention and is documented in the emulator README.

## Blockers / pending for integration and owner

- `package.json` still has no `./terminal` export, no `./terminal/styles.css` export and no optional xterm peer/dev entries. Required: add `exports["./terminal"]` using the `./calendar` dual ESM+CJS shape pointing at `lib/types/terminal/index.d.mts`, `lib/esm/terminal/index.js`, `lib/types/terminal/index.d.cts`, `lib/cjs/terminal/index.cjs`, `lib/esm/terminal/index.js`, plus `"./terminal/styles.css": "./lib/terminal/styles.css"`; add `@xterm/xterm` `^6.0.0` and `@xterm/addon-fit` `^0.11.0` to `peerDependencies`, `peerDependenciesMeta` with `optional: true`, and `devDependencies`.
- `package-lock.json` offline refresh is pending (`npm install --package-lock-only --offline --ignore-scripts`); no install was run and `@xterm/xterm` / `@xterm/addon-fit` remain absent from `node_modules`. Specs prove the lazy-loader boundary and unavailable fallback using `tests/unit/terminal/xterm.stub.ts`; the optional peers must be installed for a live xterm render.
- Pending shared wiring: add `@source "./terminal/**/*.{ts,tsx}";` to `src/tailwind.lib.css`; add the terminal adapter stylesheet bundle to `scripts/bundle-styles.mjs` and `"terminal"` to `ENTRIES` in `tests/unit/styling/styles-bundle.spec.ts`; add the terminal declaration target/import/`DecafTerminalSurface` symbol to `tests/integration/for-react-declaration-resolution.spec.ts`; add the two xterm peers to `.storybook/main.ts` build externals; regenerate `src/assets/core.css` with `npm run build:lib-css` after merging.
- Pending integration spec: `tests/integration/terminal-packaging.spec.ts` (6 fixed tests) was not written because `tests/integration/**` is forbidden by the row prompt.
- Heavy global gates were not run because the row prompt says no heavy global gates and concurrent delegates are writing the shared tree: `npm run lint`, `npx tsc --noEmit -p tsconfig.json`, `npm run test:all`, `npm run build:prod && npm run test:lib`, `npm run test:circular`, `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`, `npm run build-storybook`, the shared guard suites (`tests/unit/i18n/loader.spec.ts`, `tests/unit/styling/styles-bundle.spec.ts`, `tests/integration/for-react-declaration-resolution.spec.ts`) and the POLICY S2 suites were not run here; the integration/owner pass must run them after shared wiring.
- Storybook visual check (light/dark at 375 px and 1280 px, including the emulator unavailable state without xterm peers) was not run: Storybook build/config changes are outside this row's allowed files and the row prompt forbids heavy gates; record it in `REPORT.md` during integration. No `REPORT.md` or `demo/pages/TerminalPage.tsx` was created or edited.
- `tests/unit/terminal-entry.spec.tsx` is the entry spec and proves README/entry contracts from source files; it does not create the forbidden `tests/integration` packaging spec.

## Tokens

Tokens: not available (harness exposes no token accounting to this delegate).
