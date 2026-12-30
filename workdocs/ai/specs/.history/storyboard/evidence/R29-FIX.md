# R29 storyboard review-fix lane — execution evidence

Prompt: ai-memory page `prompts/for-react-r29-fix.md` (`page_id 01a2c855-0af2-7046-b8e8-d4ff7d97e88b`, full body read,
`truncated: false`). Addressed `evidence/R29-REVIEW.md` (CHANGES REQUESTED). Scope executed: `src/storyboard/**`
(`theme.ts` slot utility), `demo/styles.css` storyboard block only, `workdocs/ai/specs/features/storyboard/**`. No
commit, push, install, worktree, subagent or secrets. Concurrent work (R13-R28, including `src/gantt/**`,
`src/assets/core.css` and the new `@codemirror`/`@xterm`/`@zxing` deps) was preserved.

## Files changed

- `src/storyboard/components/storyboard-tutorial/theme.ts` — `bubbleProgress` now uses
  `dcf-storyboard-tutorial__bubble-progress text-xs text-gray-600 dark:text-gray-400` instead of `text-xs opacity-60`
  (hook class unchanged; parity spec stays green).
- `demo/styles.css` — `.dcf-storyboard-tutorial__bubble-progress` now sets `color: var(--app-muted)` instead of
  `opacity: 0.6` (storyboard block only).
- `workdocs/ai/specs/features/storyboard/checks.md` — C24 dependency proof now targets Angular-only/prohibited vendor
  packages instead of flagging the pre-existing allowed `@ionic/react`; the AC24 criterion in `plan.md` is unchanged.
- `workdocs/ai/specs/features/storyboard/REPORT.md`, `evidence/R29-INTEGRATION.md`, `evidence/R29-FIX.md` — appended fix
  evidence and Playwright result (planner sections, score and decision intact).

## 1. Major finding — bubble-progress contrast

Before (review finding): `color-contrast (serious)` on `.dcf-storyboard-tutorial__bubble-progress`,
`contrastRatio: 4.47`, expected `4.5:1`, foreground `#76777a` on `#ffffff` at 12 px (cause: `opacity-60` /
`opacity: 0.6`).

New colour contrast (WCAG relative luminance):

```
gray-600/white             7.56   (#4b5563 on #ffffff)
gray-400/gray-900          6.99   (#9ca3af on #111827)
app-muted/white            6.26   (#5a616b on #ffffff)
app-muted dark/surface     7.79   (#a6afbb on #171b22)
```

Both `text-gray-600`/`dark:text-gray-400` and `--app-muted` utilities/palette already exist in the compiled
`src/assets/core.css`, so no shared generated file change was needed.

Playwright storyboard suites (all 17 cases):

```
$ FOR_REACT_E2E_PORT=8199 npx playwright test --config=./playwright.config.ts tests/playwright/storyboard-a11y.spec.ts tests/playwright/storyboard-blocking.spec.ts tests/playwright/storyboard-completion.spec.ts tests/playwright/storyboard-labels-i18n.spec.ts tests/playwright/storyboard-placement.spec.ts tests/playwright/storyboard-tour.spec.ts
axe running score: raw=96.7% scoped=100% passes=29 knownShellViolations=1 unexpected=0
axe idle score: raw=96.2% scoped=100% passes=25 knownShellViolations=1 unexpected=0
axe completed score: raw=96.3% scoped=100% passes=26 knownShellViolations=1 unexpected=0
  17 passed (7.1s)
PW_EXIT:0
```

## 2. Note — C24 dependency proof

AC24 in `plan.md` is unchanged (`package.json` dependencies unchanged, no i18n catalog edit, no Angular-exclusive
vendor). The old C24 proof grepped `@ionic/react`, which is a pre-existing allowed React dependency at base `d428392`
(and the package.json dependency delta at head comes from concurrent rows adding `@codemirror/*`, `@xterm/*`,
`@zxing/browser`, `@zxing/library`, not R29).

Updated proof in `checks.md`:

```
Proof: `! grep -qE '"(driver\.js|shepherd\.js|intro\.js|@angular/[^"]+|@ngx-translate/[^"]+|@decaf-ts/for-angular|@ionic/angular[^"]*|@zxing/ngx-scanner|@worktile/gantt)"' package.json`
```

Run:

```
$ ! grep -qE '"(driver\.js|shepherd\.js|intro\.js|@angular/[^"]+|@ngx-translate/[^"]+|@decaf-ts/for-angular|@ionic/angular[^"]*|@zxing/ngx-scanner|@worktile/gantt)"' package.json && echo "C24 deps: OK"
C24 deps: OK
```

(`dhtmlx-gantt` is the approved React equivalent for `@worktile/gantt` added by the concurrent gantt row, so it is
not in the prohibited list.)

## 3. Gates

Focused storyboard unit suites (12 suites):

```
NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/storyboard-dom.spec.ts ... tests/integration/storyboard-packaging.spec.ts
Test Suites: 12 passed, 12 total
Tests:       228 passed, 228 total
JEST_EXIT:0
```

Lint / type-check:

```
$ npm run lint
> eslint .
LINT_EXIT:0

$ npx tsc --noEmit -p tsconfig.json
TypeScript: No errors found
TSC_EXIT:0
```

Full suite:

```
first run: Test Suites: 3 failed, 1 skipped, 350 passed, 353 of 354 total
           Tests:       5 failed, 16 skipped, 3911 passed, 3932 total   (stale concurrent lib/ artifacts, e.g. scrum-packaging)
rerun:     Test Suites: 354 passed, 354 total
           Tests:       3929 passed, 3929 total
```

Library build and artifact gate:

```
$ npm run build:prod
BUILD_EXIT:0

$ npm run test:lib
test:lib OK — 16 esm, 15 cjs and 62 declared targets verified
TESTLIB_EXIT:0
```

Storybook and demo builds:

```
$ npm run build-storybook
Storybook build completed successfully
STORYBOOK_EXIT:0

$ npm run build:demo
✓ built in 23.62s
DEMO_EXIT:0
```

## Flagged decisions

- DECISION FLAGGED FOR REVIEW: C24 dependency proof rewritten to target Angular-only/prohibited vendor package patterns
  (`@angular/*`, `@ngx-translate/*`, `@decaf-ts/for-angular`, `@ionic/angular*`, `@zxing/ngx-scanner`,
  `@worktile/gantt`, `driver.js`, `shepherd.js`, `intro.js`) instead of listing pre-existing `@ionic/react` vs keeping
  the old grep — the old grep fails on the base commit because `@ionic/react` is an allowed kernel peer; AC24 in
  `plan.md` stays intact and the contract test `ships no new dependency and leaves the storyboard catalogs unchanged`
  still passes.
- `src/assets/core.css` was left untouched (out of scope); the two new utilities it already contains cover the
  `bubbleProgress` change.

## Tokens

- implementer (R29 fix): not available

STATUS: DONE
