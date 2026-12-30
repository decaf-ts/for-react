# R29 storyboard re-review

Prompt: ai-memory page `prompts/for-react-r29-rereview.md` (`page_id 01a2c85d-89bc-74f2-afdf-5bf499591ef9`, full body read,
`truncated: false`). Re-reviewed `evidence/R29-FIX.md` against `evidence/R29-REVIEW.md` (CHANGES REQUESTED). Read-only on
code; only this evidence file was written. No commit, push, install, worktree, subagent or secrets.

## 1. Major finding — bubble-progress contrast (fixed)

- `src/storyboard/components/storyboard-tutorial/theme.ts:134`: `bubbleProgress` is now
  `"dcf-storyboard-tutorial__bubble-progress text-xs text-gray-600 dark:text-gray-400"` (hook class intact; no `opacity-60`).
- `demo/styles.css:1758-1761`: `.dcf-storyboard-tutorial__bubble-progress` sets `color: var(--app-muted)` (no `opacity: 0.6`).
- `src/assets/core.css` contains the used utilities: `.text-gray-600{color:var(--color-gray-600)}`,
  `.dark\:text-gray-400:where(.dcf-palette-dark,…){color:var(--color-gray-400)}`, with
  `--color-gray-600:oklch(44.6% .03 256.802)` and `--color-gray-400:oklch(70.7% .022 261.325)`; `.dcf-palette-dark` present
  (1 match). `--app-muted` is defined in `demo/styles.css:6` (`#5a616b`) and `:23` (`#a6afbb`). `core.css` was not edited.
- Targeted Playwright storyboard suites (17 cases), head:

```
$ FOR_REACT_E2E_PORT=8199 npx playwright test --config=./playwright.config.ts tests/playwright/storyboard-a11y.spec.ts tests/playwright/storyboard-blocking.spec.ts tests/playwright/storyboard-completion.spec.ts tests/playwright/storyboard-labels-i18n.spec.ts tests/playwright/storyboard-placement.spec.ts tests/playwright/storyboard-tour.spec.ts
axe idle score: raw=96.2% scoped=100% passes=25 knownShellViolations=1 unexpected=0
axe running score: raw=96.7% scoped=100% passes=29 knownShellViolations=1 unexpected=0
axe completed score: raw=96.3% scoped=100% passes=26 knownShellViolations=1 unexpected=0
  ✓   4 [chromium] › tests/playwright/storyboard-a11y.spec.ts:196:3 › storyboard accessibility › scores by axe in the running mid-tour state
  17 passed (6.5s)
PW_EXIT:0
```

`scores by axe in the running mid-tour state` (line 196) now passes.

## 2. Note C24 — dependency proof (fixed, not weakened)

- `plan.md:203` AC24 text unchanged ("exclude no component and SHALL make no dependency or i18n catalog edit…").
- `checks.md:150` proof now targets Angular-only/prohibited vendor packages. Run at head:

```
$ ! grep -qE '"(driver\.js|shepherd\.js|intro\.js|@angular/[^"]+|@ngx-translate/[^"]+|@decaf-ts/for-angular|@ionic/angular[^"]*|@zxing/ngx-scanner|@worktile/gantt)"' package.json && echo "C24 deps: OK"
C24 deps: OK
```

- Regression check of the narrowed regex against injected prohibited deps (`@angular/core`, `@ngx-translate/core`,
  `driver.js`, `@worktile/gantt`, `@ionic/angular`): all 5 caught (`PROHIBITED CAUGHT`). Remaining C24 proofs pass:
  `C24 src: OK` (`src/storyboard` has no `@angular/@ionic/@ngx-translate/@decaf-ts/for-angular`), `C24 comp: OK`.
- Contract test `tests/unit/components/storyboard-contract.spec.tsx:444` "ships no new dependency and leaves the storyboard
  catalogs unchanged" still present and passing. `package.json` dependency delta vs base `d428392` belongs to concurrent
  rows (`./camera`, `./scanner`, `./terminal` exports/styles), not R29.

## 3. Gates at head (sequential)

- `npm run lint` -> exit 0.
- `npx tsc --noEmit -p tsconfig.json` -> exit 0.
- Storyboard unit/integration suites (12 suites): `Test Suites: 12 passed, 12 total`, `Tests: 228 passed, 228 total`,
  `JEST_EXIT:0`.
- Targeted Playwright storyboard suites (17 cases) -> exit 0 (see above).
- `npm run test:all` -> exit 0, `Test Suites: 354 passed, 354 total`, `Tests: 3929 passed, 3929 total`.
- `npm run build:prod` -> exit 0; `npm run test:lib` -> exit 0, `test:lib OK — 16 esm, 15 cjs and 62 declared targets
  verified`.
- `npm run test:circular` -> exit 0, `no circular dependency was found in your project`.

## Scope / sensitive data

Scope: only `theme.ts`, `demo/styles.css` storyboard block, storyboard spec evidence changed by the fix lane. No
regression or scope violation observed. Sensitive-data scan of `R29-FIX.md`, `R29-REVIEW.md`, `checks.md`, `plan.md` and
the diff: no credentials, tokens, keys, connection strings, infrastructure details or PII found.

## Verdict

APPROVED — Major finding fixed and Playwright AC22 surface green (17/17), C24 proof fixed without weakening, all gates
green at head. No doc fixes needed or made.

Tokens: not available.

STATUS: DONE
