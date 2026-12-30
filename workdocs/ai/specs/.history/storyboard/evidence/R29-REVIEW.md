# R29 storyboard — independent review

Prompt: ai-memory page `prompts/for-react-r29-review.md` (`page_id 01a2c84a-002e-7625-b025-eb57b941727c`, full body, not
truncated). Base commit `d42839210fd30e6b0f590e90489b445699e421cd`. Reviewer is read-only on code; the only files written
are this evidence file and the `REPORT.md` spec folder is untouched.

## Scope reviewed

- Untracked new spec folder `workdocs/ai/specs/features/storyboard/` (`REPORT.md`, `plan.md`, `checks.md`, `evidence/*`)
  — no committed base version exists to diff the spec against; the approved plan is the working-tree copy.
- `src/storyboard/**` diff (deleted old `StoryboardTutorial.tsx`, `storyboard.{store,engine,completion,focus,message,types}.ts`,
  `storyboard.css`; new `components/storyboard-tutorial/*` + `register-storyboard.ts`; rewritten `public-api.ts`,
  `index.ts`, `README.md`), `tests/unit/storyboard*`, `tests/unit/components/storyboard*`,
  `tests/integration/storyboard-packaging.spec.ts`, `tests/playwright/storyboard-*` (unmodified).
- Shared integration lines: `package.json` (`./storyboard/styles.css` removed; dependency moves belong to concurrent
  rows), `src/tailwind.lib.css`, `src/assets/core.css`, `scripts/bundle-styles.mjs`, `demo/main.tsx`,
  `demo/pages/StoryboardPage.tsx`, `demo/styles.css`, root `README.md`.
- Code index: not used: no `.codegraph/` or `graphify-out/` in the repository; symbol/caller review done by direct source
  reads (grep used only for exact-text proofs).

## Checks run at head

Static proofs of `checks.md` (C1-C4, C5, C19, C20, C21, C22 counts, C23 report grep): all pass. C24 dependency grep
(`! grep -qE '"(driver\.js|shepherd\.js|intro\.js|@angular/core|@ionic/react)"' package.json`) fails because
`@ionic/react` is already present at base `d428392` (`package.json:249` and `:270` in the base); the row added no
dependency, so this is a pre-existing baseline defect of the check, not of the delivery. Storyboard tests pass with the
fixed counts (218: dom 3, completion 33, engine 35, serialization 15, focus 28, message 11, service 25, tutorial 58,
contract 9, parity 1). i18n catalogs changed only by concurrent `cron`/`camera`/`scanner` rows; the
`component.storyboard_tutorial.*` keys are unchanged in `en.json` and `pt.json`.

Gates (run sequentially, head):

- `npm run lint` -> exit 0.
- `npx tsc --noEmit -p tsconfig.json` -> exit 0 (the earlier R28 gantt diagnostics are gone).
- `npm run test:all` -> first run exit 1 (1 suite failed: `tests/integration/agent/agent-packaging.spec.ts`, caused by a
  concurrent lane's incomplete `lib/` output mid-build); rerun after `build:prod` -> exit 0, `Test Suites: 354 passed,
  354 total`, `Tests: 3929 passed, 3929 total`.
- `npm run build:prod` -> first run exit 1 on a concurrent terminal declaration race
  (`lib/types/terminal/components/terminal-surface/DecafTerminalSurface.d.mts` missing during `patchFiles`); retry ->
  exit 0.
- `npm run test:lib` -> exit 0, `test:lib OK — 16 esm, 15 cjs and 62 declared targets verified` (includes
  `PASS  ./storyboard cjs require`).
- `npm run test:circular` -> exit 0, `no circular dependency was found in your project`.
- `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` -> exit 0, `ok: 34 rows, 357
  for-angular sources, 25 contracts`.
- `npm run build-storybook` -> exit 0, `Storybook build completed successfully`.
- `npm run build:demo` -> exit 0.
- Playwright storyboard suite (not part of the listed row gates, run by this review because the specs are the AC22
  regression surface):
  `FOR_REACT_E2E_PORT=8199 npx playwright test --config=./playwright.config.ts tests/playwright/storyboard-a11y.spec.ts
  tests/playwright/storyboard-blocking.spec.ts tests/playwright/storyboard-completion.spec.ts
  tests/playwright/storyboard-labels-i18n.spec.ts tests/playwright/storyboard-placement.spec.ts
  tests/playwright/storyboard-tour.spec.ts` -> exit 1: **16 passed, 1 failed**
  (`storyboard-a11y.spec.ts:196`, running mid-tour axe).

## Sensitive data

Diff, `workdocs/ai/specs/features/storyboard/**`, tests and demo page scanned for credentials, tokens, keys, connection
strings, infrastructure details and PII: none found (only the word "tokens" from the report token lines and the
`sessionStorage` key `dcf-storyboard-tutorial`).

## Findings

### Major (refusing) — running-state axe color-contrast failure on `.dcf-storyboard-tutorial__bubble-progress`

- Where: `src/storyboard/components/storyboard-tutorial/theme.ts:134`
  (`"dcf-storyboard-tutorial__bubble-progress text-xs opacity-60"`) and `demo/styles.css:1760` (`opacity: 0.6`).
- Proof (head): Playwright run above, case `tests/playwright/storyboard-a11y.spec.ts:196` "scores by axe in the running
  mid-tour state" fails:
  `color-contrast (serious): Elements must meet minimum color contrast ratio thresholds ->
  .dcf-storyboard-tutorial__bubble-progress`, `contrastRatio: 4.47`, `expectedContrastRatio: 4.5:1`, foreground
  `#76777a` on `#ffffff` at 12 px.
- Required output: AC22 / checks.md C22 require the 17 Playwright storyboard cases to stay green against the new DOM
  hooks; base `storyboard.css:85-88` used `color: var(--dcf-muted-text, #5f6670)` (~5.8:1) which passed. The R29
  Tailwind port replaced that colour with `opacity-60` over the inherited text colour, dropping contrast below AA.
- Fix direction: use a darker muted text utility/token (e.g. a `text-gray-*`/`--dcf-muted-text` colour at >= 4.5:1
  instead of `opacity-60`) in both `theme.ts` `bubbleProgress` and the mirrored `demo/styles.css` rule; re-run the
  Playwright suite.

### Notes (not refusing)

- `checks.md` C24 dependency grep fails at base (`@ionic/react` in `package.json` at `d428392`); fix the proof to allow
  the pre-existing kernel peer, or record a baseline carve-out with an owner ticket.
- `REPORT.md` / `evidence/R29-INTEGRATION.md` record that the 17 Playwright cases could not be run because R28 blocked
  the demo build; at head `build:demo` succeeds and the suite is runnable, so the evidence line is stale.
- `tests/integration/agent/agent-packaging.spec.ts` transient failure and the first `build:prod`/`test:all` failures
  were concurrent-lane races (incomplete `lib/` during another lane's build), external to R29; both pass on rerun.
- Flagged decisions in `REPORT.md` (30-slot theme with `block!`/`!` overrides, context `theme` field, service rename,
  portal/imperative ref, `clearPersisted` always removing the key, W2 demo edits) match the delivered code; the
  `demo/styles.css` demo-only hook stylesheet is a documented deviation of the integration lane.

## Verdict

CHANGES REQUESTED — Major finding above (Playwright AC22 regression). No doc fixes were needed or made.

STATUS: DONE
