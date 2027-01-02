# Review: for-react closing pass

Date: 2026-12-31
Reviewer: independent review, clean context
Commits reviewed (`DECAF-895_newForReact`): `3788af8`, `c5db36a` (`useRgxField` value-removal fix),
`29de078` (builders entry + legacy `RgxModelBuilder` compat), `2726113` (ascii skipped notes and
demo route), `a604740` (regenerated `core.css`), `1e85dbd` (lane C tickets and React skills
report), against `workdocs/ai/specs/angular-parity/REPORT-rest.md` RUN4 and `../for-angular`
(read-only reference).

## How verified

- `git log --diff-filter=D --name-status 456e58f..HEAD` and a full `git diff --name-status
  456e58f HEAD`: every deletion classified (see below).
- Restored `src/lib/components/model-builder/RgxModelBuilder.tsx` and
  `tests/unit/rgx-model-builder.spec.tsx` diffed against their pre-deletion blobs
  (`2c5b8bf^`): spec is byte-identical; the component differs only by the added `@deprecated`
  JSDoc block (4 lines). No code change.
- `src/lib/public-apis.ts` and `src/index.ts` have no diff since `456e58f`; `package.json` is
  additive only (`./builders`, `./ascii`, `./ascii-core`, `./ascii-kit`); `src/lib/directives/index.ts`
  is additive (virtual-for); `src/lib/engine/index.ts` replaces the local `uidecorators` layer with
  named re-exports from `@decaf-ts/ui-decorators` and re-exports `../guards/index.js`
  (`UiGuardFunction`, `UiGuardClass`, `IRgxGuardContext` still exported from
  `src/lib/guards/RgxGuard.ts`). No export lost.
- Secret/binary scan over `456e58f..HEAD`: no added `.png`/`.jpg`, no `.env`/token paths, no
  key/private-key patterns in the added lines.
- `useRgxField` fix: read the hook (`src/lib/hooks/useRgxField.ts:245-264`) and every call site
  (`DecafInputField`, `DecafDatePicker`, `DecafTimePicker`, `DecafPasswordField`, `DecafPin`,
  `DecafTextArea`, `DecafFileInput`, `DecafFolderInput`, `DecafMathInput`, `DecafCronSelectorField`
  pass `props` directly; `DecafMultiInput`, `DecafFileUpload`, `DecafCrudField`,
  `useRgxSelectorField` spread `props`/`options` into a new object, which preserves key presence).
  `hasIncomingValue` is `hasOwnProperty(options, "value")`, so it is true only when the prop was
  actually supplied.
- Demo on `http://localhost:8111` via `playwright-cli`: `/dashboard` renders the layout rows, the
  Employee ID / Employee name / Occupation form and the Period radio group (selected "All"),
  console errors 0; `/model-builder` renders the "Model builder" region with Model Name,
  Description, Form Component, Component Props and preview, console errors 0.
- Gates run once each: `npm run lint` exit 0; `npx tsc --noEmit -p tsconfig.json` exit 0;
  `npm run test:all` 361/361 suites, 4196 passed, 26 skipped, 0 failed; `npm run build:prod`
  exit 0.

## Findings

No blocking or major finding.

### Notes

- N1 `useRgxField` controlled/uncontrolled: with a bound `formControl`, removing the `value` prop
  keeps the control value (radio spec + new hook spec); with no control, the local value falls
  back to `undefined`. An explicit `value={undefined}` (key present) still counts as an external
  write and syncs the control to `undefined` — same as before the fix, matches controlled
  semantics. `DecafRadio`'s own `hasValueProp` guard and `field.control.value` read stay correct.
  Every other caller reads `value !== undefined ? value : field.value`, so the removal path now
  resolves to the control value instead of `undefined`; no caller relied on the old wipe.
- N2 Deletion audit since `456e58f`: `RgxModelBuilder.tsx` + spec (deleted in `2c5b8bf`, restored
  in `29de078`, compat kept); `demo/pages/{Barcode,Calendar,CodeEditor,Cron,Gantt,Math}Page.tsx`
  (replaced by the model/handler routes, their `models/*PageModel.ts` and `AppRoutes` entries
  exist); `src/lib/engine/uidecorators/*` (replaced by `@decaf-ts/ui-decorators`, no dangling
  imports); `REPORT-lane-c.md` (swept by `15cdb04`, restored by `78839de` with the lane C rows
  updated, not lost). Nothing lost at HEAD.
- N3 Working tree: `AGENTS.md`, `workdocs/ai/skills/**` and untracked `skills/` remain
  uncommitted by instruction; the untracked `skills/decaf-react-ui/scripts/build.mjs` carries the
  lint fix the green `npm run lint` depends on. Screenshots under
  `workdocs/ai/specs/.history/**/evidence/` remain untracked (not committed).
- N4 Demo `/model-builder` exercises `DecafModelBuilder` (`demo/pages/ModelBuilderPage.tsx`), not
  the legacy `RgxModelBuilder`; the legacy path is covered by `tests/unit/rgx-model-builder.spec.tsx`
  and `tests/unit/components.spec.tsx`, which pass.
- N5 `registerBuilderComponents()` uses `override: true` so it replaces the root default
  `RgxModelBuilder` registration under `ngx-decaf-model-builder`; boot order is
  `registerDefaultComponents()` then `registerBuilderComponents()` (documented in the builders
  README, asserted in `tests/unit/builders/model-builder.spec.tsx`).

## Verdict

`APPROVED` — the six commits are scoped to their own files, the `useRgxField` fix is correct for
bound and unbound fields across every caller, HEAD lost no file or public export, no screenshot
or secret was committed, `/dashboard` and `/model-builder` work on 8111, and lint, tsc,
`test:all` and `build:prod` are green.
