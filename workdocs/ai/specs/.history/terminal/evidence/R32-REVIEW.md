# R32 terminal review

- Reviewer run: 2026-12-30, work folder `/home/demerson/development/pdm/decaf/decaf-ts/for-react`,
  branch `DECAF-895_newForReact`, HEAD `d42839210fd30e6b0f590e90489b445699e421cd` (the row is uncommitted).
- Spec route: `plan.md`, `checks.md` C1-C21, `REPORT.md`, `evidence/{baseline-gates,reference-delta,PLAN,PROPOSALS,R32-COMPONENTS,R32-INTEGRATION}.md`.
- Reference: for-angular `f359ab49` (read-only).
- Verdict: **CHANGES REQUESTED** (2 refusing findings: 1 Blocker, 1 Major).

## Refusing findings

### Blocker - free-text rows confirm/submit on every keydown and block typing

`src/terminal/components/terminal-approval/DecafTerminalApproval.tsx:259-262` and `:492`,
`src/terminal/components/terminal-question/DecafTerminalQuestion.tsx:222-225` and `:401`.

Both components bind `onKeyDown={handleEnter}` on the free-text row (`[data-terminal-approval-input]` /
`[data-terminal-question-input]`) and `handleEnter` does not check `event.key`:

```tsx
const handleEnter = (event: React.KeyboardEvent<HTMLElement>): void => {
  event.preventDefault();
  confirm(); // question: submit();
};
```

Every printable keydown from the composed `DecafInputField`/`DecafPasswordField` input bubbles to
that row, is `preventDefault()`-ed and triggers `confirm()`/`submit()`. The for-angular reference at
`f359ab49` binds `(keydown.enter)` only (`terminal-approval.component.html`,
`terminal-question.component.html`); the React port lost the key filter.

Proof at the head (Playwright live scenario against `storybook-static` served from the head build):

- Question `Entries/Terminal/Question` `Default` (`http://localhost:6087/iframe.html?id=entries-terminal-question--default&viewMode=story`):
  clicked the `textbox "Enter your answer…"`, pressed `a`. Snapshot:
  `alert [ref=f25e37]: Select an option or type an answer.` and the input stayed empty. The key was
  swallowed and `submit()` ran instead.
- Approval `Entries/Terminal/Approval` `Default` (`...id=entries-terminal-approval--default&viewMode=story`):
  clicked the `textbox "Tell the model what to do instead…"`, pressed `a`. DOM query:
  `{ value: "", denyChecked: "3.DenyReject it for now" }` - the key was swallowed and `confirm()`
  emitted `{ approved: false }` for the default Deny row.

Required output: typing in either free-text input inserts characters and only `Enter` confirms/submits.
Current behaviour makes the question free-text/secret answer and the approval "instead" alternative
unusable and emits premature decisions/answers on the first keystroke.

Test gap: `terminal-approval.spec.tsx` ("confirms with Enter on a row and the free-text input while
Space only selects") and `terminal-question.spec.tsx` ("submits when Enter is pressed in the free-text
input and moves focus with arrow keys") only fire `Enter`; neither fires a printable keydown, so the
regression was not caught. Add a non-Enter keydown assertion for both free-text rows with the fix.

### Major - `package-lock.json` was not refreshed for the declared optional xterm peers

`package.json:290-291` (peerDependencies), `:335-336` (devDependencies), `:449-455`
(peerDependenciesMeta optional) declare `@xterm/xterm` `^6.0.0` and `@xterm/addon-fit` `^0.11.0`, but
`package-lock.json` has no `@xterm` entry:

```text
$ grep -n '"@xterm' package-lock.json
(no output)
```

The plan lists `package-lock.json` (offline lock refresh) under `Shape` -> `Changes underneath` and
`IMPLEMENTER-PROMPT.md` `## Files to change`; `REPORT.md:246-247` and
`evidence/R32-INTEGRATION.md:24` record the refresh as pending. The reference for-angular lock at
`f359ab49` carries both entries. Proof of failure: a clean offline install cannot resolve the new
peer/dev entries:

```text
$ npm ci --dry-run --ignore-scripts --offline
npm error code ENOTCACHED
npm error request to https://registry.npmjs.org/@xterm%2faddon-fit failed: cache mode is 'only-if-cached' but no cached response is available.
```

`npm ci` in CI/Linux builders (or any lock-synced install) fails or forces lock mutation. Refresh the
lock offline (`npm install --package-lock-only --offline --ignore-scripts`) in the shared commit
(owner/integration, no package install required) or add the lock entries.

## Gates rerun at the head (one heavy command at a time)

| Gate / proof group | Result | Duration |
| --- | --- | --- |
| `npm run lint` | exit 0, no output | 9.18 s |
| `npx tsc --noEmit -p tsconfig.json` | exit 0, no output | 7.43 s |
| terminal unit specs (7 suites) | 7 suites / 73 tests passed; per suite entry 8, parity 5, approval 14, question 15, surface 12, emulator 15, helpers 4 | 2.21 s |
| `tests/integration/terminal-packaging.spec.ts` | 1 suite / 6 tests passed | 2.35 s |
| guards (declaration resolution + i18n loader + styles-bundle) | 3 suites / 25 tests passed | 2.81 s |
| POLICY S2 specs (5 suites) | 5 suites / 45 tests passed | 1.36 s |
| `npm run test:all` | 353->354 suites / 3917->3926 tests passed; delta is concurrent row specs added after the implementer run (camera/scanner/gantt/cron/route files present untracked) | 132.6 s |
| `npm run test:circular` | exit 0, no circular dependency | - |
| `check-program.mjs` | exit 0, `ok: 34 rows, 357 for-angular sources, 25 contracts` | - |
| `npm run build:prod && npm run test:lib` | exit 0, `test:lib OK - 16 esm, 15 cjs and 62 declared targets verified`, `PASS ./terminal esm import`, `PASS ./terminal cjs require`, `esm and cjs subpath parity` | 24.85 s |
| `npm run build-storybook` | exit 0, `Storybook build completed successfully` | 17.06 s |
| `npm run build:demo` | exit 0, `built in 19.14s` | 19.72 s |

C19/C21 shell proofs all true (`./terminal`, `./terminal/styles.css`, `@xterm/xterm` in `package.json`,
`@source "./terminal`, `45dvh` in `core.css`, `terminal adapter styles` in `bundle-styles.mjs`,
`terminal` in `styles-bundle.spec.ts`, `DecafTerminalSurface` in the declaration spec, `@xterm/xterm` in
`.storybook/main.ts`, `Storybook visual check` and `Concurrent work preserved` in `REPORT.md`,
`! test -e demo/pages/TerminalPage.tsx`). Fixed test names and counts match `checks.md` (73 + 6).

## Landing doors and spec checks

- Door 1: `src/terminal/types.ts` has the 20 reference types; four `theme.ts` modules are type-only and
  deep-equal to for-angular `f359ab49` (parity spec passes); 36 `agent.terminal.*` keys equal in `en`/`pt`
  and byte-equal to the reference; catalogs carry only concurrent camera/scanner/cron edits, no terminal edit.
- Door 2: approval folder/props/markup/stories/README present; decisions, choices dropdown, disabled guard,
  payload reset, StrictMode/SSR and dark class pass the 14 fixed tests (free-text keydown defect above).
- Door 3: question folder/props/ids/selection/validation/secret field/stories/README present; 15 fixed
  tests pass (free-text keydown defect above).
- Door 4: surface folder/pending/active/delegation/non-array guard/stories/README present; 12 fixed tests pass.
- Door 5: emulator folder/helpers/loader/handle/stylesheet/stories/README present; 15 + 4 fixed tests pass;
  `terminal-xterm-loader.ts` is the only literal dynamic-import site; `xterm.d.ts` is the minimal shape;
  no substitute renderer; optional peers declared in `package.json` (lock finding above).
- Door 6: 9 runtime exports and 30 documented types; explicit idempotent four-tag `display` registration
  with no import side effect; dual ESM+CJS + styles export; Tailwind `@source`; regenerated `core.css`;
  `bundle-styles.mjs` and `styles-bundle.spec.ts` include `terminal`; declaration guard and Storybook
  external include terminal; READMEs document contracts. Root `README.md` terminal section is present
  (scoped as allowed by the reviewer prompt).
- No `@angular`/`@ionic/angular` or non-lazy xterm runtime import under `src/terminal` (entry spec passes).
- No HTML sink or `dangerouslySetInnerHTML` introduced; POLICY S2 suites green.
- Preservation: `git diff d428392 -- src/lib tests/unit/engine tests/unit/components demo src/lib/i18n/data`
  contains no terminal change; no `demo/pages/TerminalPage.tsx`; concurrent shared file edits belong to
  camera/scanner/gantt/cron/math rows.
- `## Regression test` present and required; the eight specs and the two updated guards exist and run green.
- `REPORT.md` carries `## Tokens` with `implementer: not available`, the visual check and
  `Concurrent work preserved` lines. `evidence/R32-COMPONENTS.md` + `R32-INTEGRATION.md` record all gates.

## Live scenario (head)

See `review-head-live.md`; 8 `review-head-*.png` screenshots saved in this folder (not committed).
Approval Default/OperationChoices (choices menu opens, default Plan mode, switching to Auto edit updates
the row), Question Default (single-select row highlights, Submit runs with no alert when answered, alert on
unanswered), Surface Default (rail item `aria-pressed`, delegated question detail), Emulator Default
(translated `Terminal emulator unavailable.` without the optional xterm peers), light and dark at 375 px
and 1280 px. The free-text keydown defect was reproduced in this same pass.

## Notes (non-refusing)

- Storybook `DarkMode` stories set `dcf-palette-dark` on `<html>` and the components' dark classes render
  through that ancestor; `useRgxBase` in the story harness reports light, so the root itself does not carry
  `dcf-palette-dark` there. The dark theme applies correctly (screenshots); not a component defect.
- `test:all` count drift (353/3917 in `REPORT.md` vs 354/3926 at review) comes from untracked concurrent
  row specs, not from R32.
- No sensitive data found in the diff, evidence or spec folder; only fictional story copy
  ("Deploy token for the target cluster" question label, not a credential). No allowlist entry needed.

## Documentation fixes

None. No stale doc comment or README line was changed by this review.

## Tokens

- reviewer: not available (harness exposes no token accounting to this run)
