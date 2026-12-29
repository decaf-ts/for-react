# REPORT - R11 form-elements-pickers

**Base commit:** 8caaf023a83814b52d7956e48b61443644bdc3e4

## Playbook

feature

## Throughput

- **Blocking first steps:** S1 must land first because select and multi-select share `select/select-combobox.ts` and
  the R11 contract/parity specs start there; R10's `form-field-props.ts`, `DecafLabel`, `DecafFieldError`,
  `DecafInputField`, the R03 hooks, the R08 overlay hook, the R09 modal helper, the R06 kit and the catalogs
  already exist (R10 verified); S3 owns the one forced exception to W3 ordering: `package.json` adds `flatpickr`
  and `npm run do-install` refreshes the lockfile before date/time picker code and tests (the same forced
  exception R10 had for `InputFieldSize`).
- **Independent workstreams:** after S1, S2 (multi-input, file-input), S3 (date-picker, time-picker) and S4
  (folder-input) touch disjoint folders; the task page requires a single thread and no subagents, so the
  implementer runs the slices in order.
- **Shared mutable state:** `package.json`/`package-lock.json` (flatpickr, S3),
  `src/lib/components/index.ts`, `src/lib/components/register-defaults.ts`, `tests/unit/surface.spec.ts`,
  `tests/unit/rendering.spec.tsx`; one writer, S5 serialises the shared edits on top of the branch tip.
- **Smallest safe decomposition:** one implementer, five slices matching `checks.md` (S1 combobox/select/multi-select;
  S2 multi-input/file-input; S3 date/time pickers; S4 folder input; S5 parity/contract/registration/gates).

## Decision

Chosen lens: **at the boundary (P2)** for every shape fork (`evidence/PROPOSALS.md`).

- A-P2 (add `flatpickr` `^4.6.13` as a runtime dependency and bind it through one lazy effect per picker) won;
  A-P1 (native inputs) lost: loses range/multiple/time modes, localized alt format and typed invalid-text rules;
  A-P3 (`react-day-picker` + `date-fns` engine) lost: re-implements the vendor contract and cannot carry the
  flatpickr instance payload.
- B-P2 (`useRgxCombobox` hook in `select/select-combobox.ts` shared by `DecafSelect` and `DecafMultiSelect`) won;
  B-P1 (duplicate state per component) lost: two copies of keyboard/search/overlay rules drift; B-P3 (generic kit
  listbox primitive) lost: new primitive outside the analog and R11 ownership.
- C-P2 (folder-input `handlers` prop through `resolveHandler` with `node.handlers` fallback) won; C-P1 (prop only)
  lost: nodes rendered from `@uihandlers`/route handlers would not see the registry; C-P3 (new handler provider
  service) lost: shared engine API for one customer.
- D-P2 (compose `DecafInputField` and keep one validation alert) won; D-P1 (raw styled input) lost: bypasses the
  kit input (POLICY C5); D-P3 (add an error-suppression prop to `DecafInputField`) lost: edits R10-owned public API.
- E-P1 (keep `resolveSelectInterface`, bind the Ionic select interface directly, render all options; defer the
  list-backed modal to R14) won; E-P2 (own option-list modal body) lost: new modal content not in the analog,
  dead at R14; E-P3 (legacy `RgxList` select modal) lost: depends on the legacy list R14 rewrites and edits R09
  helpers.

DECISION FLAGGED FOR REVIEW: add `flatpickr` `^4.6.13` as a runtime dependency vs native inputs or the existing
`react-day-picker` peer - the reference config (modes, localized `altFormat`, typed invalid text, `dateChangeEvent`
instance) requires flatpickr; the implementer runs `npm run do-install` (token never printed).

DECISION FLAGGED FOR REVIEW: select `interface="modal"` presentation waits for R14's `DecafList` vs building or
hooking a list modal now - R11 binds Ionic 9's own `modal` interface directly (all options rendered) and keeps the
reference resolution rules; the hidden non-selected options and list modal are listed in Out of scope and the row
report (POLICY C11 exclusion).

DECISION FLAGGED FOR REVIEW: folder-input composes `DecafInputField` and keeps one validation alert vs the
reference template's duplicated alert - the reference passes `[error]` to the inner input while also rendering its
own field error; React lets the composed input own the validation alert and the folder input adds only the handler
error alert.

DECISION FLAGGED FOR REVIEW: the date-picker reference spec (`date-picker.component.spec.ts:64`) expects a native
`required` attribute while its README and every sibling form element state the opposite; R11 follows the README
(`aria-required` only) and reports the conflict in `evidence/reference-delta.md` and the row report.

DECISION FLAGGED FOR REVIEW: flatpickr is lazily imported inside a React effect (`import("flatpickr")`) vs a
static top-level import - lazy loading keeps server rendering without `window` safe and follows POLICY P2's
heavy-vendor rule.

## Complexity

- Score: 9
- Justification: seven React picker components with themes, READMEs, stories and specs, a shared combobox hook,
  a path helper module, two Ionic branches (IonSelect and IonReorderGroup), a flatpickr dependency and two ported
  stylesheets, the registration/barrel/surface updates and the parity/contract specs; 13 one-way doors, 50 checks
  and about 45 changed source/spec files; wide UI/accessibility/keyboard/Ionic/form-binding surface with no data
  migration or engine rewrite.

## Regression test

required: the existing `tests/unit/surface.spec.ts`, `tests/unit/rendering.spec.tsx`,
`tests/unit/components/theme-contract.spec.tsx`, `tests/unit/components/theme-parity.spec.ts`,
`tests/unit/components/form-elements-contract.spec.tsx`, `tests/unit/components/form-elements-theme-parity.spec.ts`,
`tests/unit/engine/core/exports.spec.ts` and `tests/unit/styling/styles-bundle.spec.ts` guard the root surface,
the registered tags, the R06/R10 pattern, the theme parity, the stylesheet walker, the shared form hooks and the
R06-R10 components this row composes; the POLICY S2 specs (`security-f2-html-sinks`, `security-f3-url-allowlist`,
`barcode-sink-gate`, `fa1-empty-state-xss`, `fa2-svg-sanitizer`) guard the sanitizer and URL sinks; the new
`tests/unit/components/{select,multi-select,multi-input,date-picker,time-picker,file-input,folder-input,folder-paths}.spec.tsx`
(`folder-paths` may be `.ts`), `form-elements-pickers-contract.spec.tsx` and
`form-elements-pickers-theme-parity.spec.ts` guard the seven picker contracts, the shared combobox, the path
helpers, the registry entries and the theme parity with for-angular; `npm run build:prod && npm run test:lib` and
`npm run build-storybook` guard the emitted package surface, the bundled stylesheet, the flatpickr dependency
and the stories. `checks.md` C49 is the added check whose proofs are those existing guard specs.

## Baseline gates

All green at base `8caaf023a83814b52d7956e48b61443644bdc3e4` (see `evidence/baseline-gates.md`): `npm run lint` exit 0;
`npx tsc --noEmit -p tsconfig.json` exit 0; `npm run test:all` 257 suites / 3459 tests passed (80.114 s);
`npm run build:prod` exit 0 and `npm run test:lib` `test:lib OK — 13 esm, 12 cjs and 50 declared targets verified`
(20.767 s); `npm run test:circular` exit 0; `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`
`ok: 34 rows, 357 for-angular sources, 25 contracts`.

## Tokens

- planner: not available
- implementer: not available (harness exposes none)
- reviewer: not available (harness exposes none)

## Implementer report - S1 to S3 (partial run)

Code index: no index - use the paths below -> no `.codegraph/` or `graphify-out/` exists in this checkout; the
prompt's Code map paths, the for-angular reference files and the R10 React files were read directly.

### Commits

- S1 select and multi-select: `6d6b263dbb20144c4d300b68783e8d76f66c3535`
- S2 multi-input and file-input: `c4658dd8b88e49b888bad748ed28baf75266eccd`
- S3 date-picker and time-picker (with the forced `flatpickr` `^4.6.13` dependency and `npm run do-install`
  lockfile refresh): `6b7280d6a7f4f93a694d0738d70569475f60f67d`

### What was built

- S1: `select/select-combobox.ts` (`useRgxCombobox` shared hook), `select/theme.ts`, `select/DecafSelect.tsx`
  (native combobox and Ionic `IonSelect` branches, `resolveSelectInterface`, `DecafSelectHandle`, clear strip,
  read branch, `onListenEvent`), `multi-select/theme.ts`, `multi-select/DecafMultiSelect.tsx` (chips, removable
  selection, multiselectable panel, selection change contract), READMEs, CSF3 stories, `select.spec.tsx`,
  `multi-select.spec.tsx`, `form-elements-pickers-contract.spec.tsx`, `form-elements-pickers-theme-parity.spec.ts`.
- S2: `multi-input/theme.ts`, `multi-input/multi-input.css`, `multi-input/DecafMultiInput.tsx` (IonReorderGroup
  rows, clean payload, keyboard reorder, maxItems counter, read branch), `file-input/theme.ts`,
  `file-input/DecafFileInput.tsx` (validation, base64/files serialization, preview row, focus moves, live region,
  read branch), READMEs, stories, `multi-input.spec.tsx`, `file-input.spec.tsx`, contract/parity extended.
- S3: `package.json` adds `"flatpickr": "^4.6.13"` in `dependencies` (only entry changed; `package-lock.json`
  refreshed by `npm run do-install`), `date-picker/theme.ts`, `date-picker/date-picker.css`,
  `date-picker/DecafDatePicker.tsx` (lazy Flatpickr effect, localized alt formats, typed invalid-text guard,
  clear strip, visible alt-input attribute sync), `time-picker/theme.ts`, `time-picker/DecafTimePicker.tsx`
  (lazy time-only Flatpickr, `H:i` contract), READMEs, stories (date-picker story imports
  `flatpickr/dist/flatpickr.min.css`), `date-picker.spec.tsx`, `time-picker.spec.tsx`, contract/parity extended.

### Proofs run (verbatim results)

```text
=== form-elements-pickers-contract.spec.tsx
PASS tests/unit/components/form-elements-pickers-contract.spec.tsx
Test Suites: 1 passed, 1 total
Tests:       8 passed, 8 total
Time:        0.803 s, estimated 1 s
=== form-elements-pickers-theme-parity.spec.ts
PASS tests/unit/components/form-elements-pickers-theme-parity.spec.ts
Test Suites: 1 passed, 1 total
Tests:       2 passed, 2 total
Time:        0.615 s, estimated 1 s
=== select.spec.tsx
PASS tests/unit/components/select.spec.tsx
Test Suites: 1 passed, 1 total
Tests:       20 passed, 20 total
Time:        0.858 s, estimated 1 s
=== multi-select.spec.tsx
PASS tests/unit/components/multi-select.spec.tsx
Test Suites: 1 passed, 1 total
Tests:       11 passed, 11 total
Time:        0.702 s, estimated 1 s
=== multi-input.spec.tsx
PASS tests/unit/components/multi-input.spec.tsx
Test Suites: 1 passed, 1 total
Tests:       13 passed, 13 total
Time:        0.798 s, estimated 1 s
=== file-input.spec.tsx
PASS tests/unit/components/file-input.spec.tsx
Test Suites: 1 passed, 1 total
Tests:       17 passed, 17 total
Time:        0.731 s, estimated 1 s
=== date-picker.spec.tsx
PASS tests/unit/components/date-picker.spec.tsx
Test Suites: 1 passed, 1 total
Tests:       11 passed, 11 total
Time:        0.764 s, estimated 1 s
=== time-picker.spec.tsx
PASS tests/unit/components/time-picker.spec.tsx
Test Suites: 1 passed, 1 total
Tests:       8 passed, 8 total
Time:        1.125 s
=== tsc
TypeScript: No errors found
tsc exit=0
```

Scoped ESLint on all S1-S3 component folders and specs: `ESLint: No issues found`. A temporary real-Flatpickr
smoke spec (jsdom init/value formatting/unmount plus typed valid/invalid Enter) passed and was removed before the
S3 commit. Full row gates (`npm run test:all`, `npm run build:prod && npm run test:lib`, `npm run test:circular`,
`check-program.mjs`, `npm run build-storybook`) and S4/S5 proofs are left for S5.

### Deviations and flagged decisions

DECISION FLAGGED FOR REVIEW: parity spec carries the partial test name `matches SELECT_SEARCH_THRESHOLD to the
for-angular reference` in S1-S3 vs the final checks name `matches SELECT_SEARCH_THRESHOLD and
FOLDER_INPUT_ICON_SIZE to the for-angular reference` - `folder-input/theme.ts` does not exist before S4, so the
FOLDER_INPUT_ICON_SIZE assertion and the combined test name are deferred to S4/S5.

DECISION FLAGGED FOR REVIEW: `DecafDatePicker` renders the Flatpickr source input with an explicit
`type="hidden"` prop vs letting Flatpickr toggle the type imperatively - React re-renders cleared Flatpickr's
runtime `type="hidden"`, leaving two visible inputs; the explicit hidden prop keeps only the synced visible alt
input rendered after initialization.

DECISION FLAGGED FOR REVIEW: the S1-S3 contract and parity specs cover the components delivered so far (select,
multi-select, multi-input, file-input, date-picker, time-picker); the folder-input entry and
`FOLDER_INPUT_ICON_SIZE` parity assertion complete them in S4/S5.

The date-picker component imports `date-picker.css` itself (in addition to the stylesheet being picked up by
`scripts/bundle-styles.mjs`) so the `.flatpickr-wrapper` width rule also reaches Storybook and consumers;
`flatpickr/dist/flatpickr.min.css` remains a story/consumer import per the plan.

### Frontend report

Reference Map:

- Target components: `src/lib/components/form-elements/{select,multi-select,multi-input,date-picker,time-picker,file-input}/`
  (S4 folder-input remains).
- Analog: `../for-angular/src/lib/components/form-elements/select/select.component.ts:84`,
  `../for-angular/src/lib/components/form-elements/select/select.component.html:1`,
  `../for-angular/src/lib/components/form-elements/select/theme.ts:94`,
  `../for-angular/src/lib/components/form-elements/multi-select/multi-select.component.ts:68`,
  `../for-angular/src/lib/components/form-elements/multi-input/multi-input.component.ts:72`,
  `../for-angular/src/lib/components/form-elements/file-input/file-input.component.ts:85`,
  `../for-angular/src/lib/components/form-elements/date-picker/date-picker.component.ts:72`,
  `../for-angular/src/lib/components/form-elements/time-picker/time-picker.component.ts:65`.
- React analogs consumed: `src/lib/components/form-elements/input-field/DecafInputField.tsx:112`,
  `src/lib/components/form-elements/label/DecafLabel.tsx:70`,
  `src/lib/components/form-elements/error-message/DecafFieldError.tsx:50`,
  `src/lib/components/form-elements/form-field-props.ts:38,184,232,271,301,317`,
  `src/lib/hooks/useRgxField.ts:145`, `src/lib/hooks/useRgxSelectorField.ts:85`,
  `src/lib/hooks/useRgxOverlayPanel.ts:71`, `src/lib/components/dropdown/DecafDropdown.tsx:183`.
- Kit primitives composed: `src/lib/components/button/DecafButton.tsx:156`,
  `src/lib/components/icon/DecafIcon.tsx:95`, `src/lib/components/image/DecafImage.tsx:52`, plus the shared
  label/error/input-field components and Ionic `IonSelect`/`IonSelectOption`/`IonReorderGroup`/`IonReorder`.
- Styles and tokens inherited: `src/lib/engine/form-field-config.ts:43` (`formFieldTheme`),
  `src/lib/components/form-elements/input-field/theme.ts:66`, `src/lib/utils/helpers.ts:1005` (`mergeTheme`),
  `src/lib/engine/constants.ts:27` (`ReactEngineKeys.DARK_PALETTE_CLASS`), `src/lib/services/RgxContext.tsx:161`
  (`useTranslate`), `src/lib/services/RgxContext.tsx:181` (`useCurrentLang`).
- Repository rules applied: `workdocs/ai/skills/decaf-react-component/SKILL.md:18` (folder layout, type-only
  themes, function components, `ref` handle), `AGENTS.md` gate list and commit format.

Deviations from the analog and why:

- Angular class inheritance between select and multi-select is replaced by the shared `useRgxCombobox` hook
  (`select-combobox.ts`); React function components expose `open`/`close`/`toggleDropdown` through the React 19
  `ref` handle instead of template methods; `parseSelectLabel` is intentionally not ported (plan doors 1, 2, 4).
- Multi-select omits the unused inherited select interface props (plan door 5).
- Date picker hides the source input explicitly and syncs attributes/classes onto Flatpickr's visible alt input;
  the Angular `required` spec conflict is resolved as `aria-required` only (plan assumptions).
- Multi-input's Row inputs are controlled React inputs using the clean-payload comparison effect; Ionic reorder
  events use the Ionic 9 React `onIonReorderEnd` detail contract.
- File input follows the R03 control snapshot/subscription and never binds a control value writer to the native
  file input.

Quality checklist:

- Decoration: `verified` - no reflex decoration added; classes come from the for-angular theme constants byte for
  byte (parity specs pass).
- States and feedback: `verified` - editable/read branches, disabled, error, success, clearable, empty and
  loading-less S1-S3 states covered by the component specs; folder-input states remain for S4.
- Accessibility: `verified` - semantic roles, unique accessible names, keyboard models, focus moves/restores,
  live regions and described-by order proven in `select.spec.tsx`, `multi-select.spec.tsx`,
  `multi-input.spec.tsx`, `file-input.spec.tsx`, `date-picker.spec.tsx`, `time-picker.spec.tsx`.
- Visual verification: `not visually verified` - S4 folder-input stories do not exist yet and the Storybook
  build/visual pass belongs to S5 C50; owner must check the S1-S3 stories (`Form Elements/Select`,
  `Form Elements/Multi Select`, `Form Elements/Multi Input`, `Form Elements/File Input`,
  `Form Elements/Date Picker`, `Form Elements/Time Picker`) in light/dark at 375 px and 1280 px, the select
  combobox and Ionic branches, multi-select chips, multi-input add/remove/keyboard reorder, date picker
  calendar/typed commit/clear, time picker selection, file preview/removal and dark palette screenshots.

Kit findings worth a ticket: none from this partial run.

Tokens: implementer harness token usage not available.

## Implementer report - S4 and S5 (completion run)

Code index: no index - use the paths below -> no `.codegraph/` or `graphify-out/` exists in this checkout; the
prompt's Code map paths, the for-angular folder-input reference files and the R10 React files were read directly.

### Commits

- S4 folder input: `7392c04f368e61ec24f5ab40cd3328d72bfe4df9`
- S5 registration, barrels, contract and gates: `d3c670b94565d4a10da1bd33f61bf10ba7bfbcda`
- S5 gate fix (picker stylesheets moved to stories, dark story backgrounds, refreshed `src/assets/core.css`):
  `9283939032a52ba751b6e1419b576a7e1922d8ac`

### What was built (S4)

- `src/lib/components/form-elements/folder-input/paths.ts`: `FolderStep`, `folderRoot`, `folderSeparator`,
  `normalizeFolderPath`, `isRootFolder`, `childFolder`, `parentFolder`, `folderName`, `folderSteps`,
  `isInsideFolder` (POSIX, Windows drive and UNC paths; Windows comparisons case-insensitive).
- `folder-input/theme.ts`: `IFolderInputTheme`, `folderInputTheme` and `FOLDER_INPUT_ICON_SIZE` byte-identical to
  the for-angular reference, type-only module (no runtime imports).
- `folder-input/DecafFolderInput.tsx`: `DecafFolderInput` composing the kit `DecafInputField`, `DecafLabel` and
  unstyled `DecafButton`/`DecafIcon` controls; label or translated sr-only `component.folder_input.field`; folder
  chooser strip at the start and tree chevron at the end with reserved padding; folder tree panel with crumbs,
  up row, rows with name/badge/icon, enter button, loading skeletons, empty state, failure with Retry, truncated
  note, footer actions and inline small new-folder field; handler resolution through `resolveHandler` with a
  `node.handlers.get` fallback for `listFolders`, `createFolder` and `pickFolder`; browser chooser default
  `pickFolderFromBrowser` guarded for server render; request tokens drop stale list/create/pick answers on close,
  newer request and unmount; focus moves through a post-commit effect; keyboard model (ArrowUp/Down wrap,
  Home/End, Enter, ArrowRight, ArrowLeft, Escape refocus, text inputs ignored); outputs `onInput`, `onChange`,
  `onBlur`, `onFocus`, `onFolderChosen`, `onListenEvent` and the handler constants/types.
- `folder-input/README.md` and `folder-input/DecafFolderInput.stories.tsx` (default, states, side by side, browse
  options, tree open, new folder, loading, empty, error, root path, Windows paths, long content, theme override,
  dark mode and dark open).
- `tests/unit/components/folder-paths.spec.ts` (8 tests) and `tests/unit/components/folder-input.spec.tsx`
  (22 tests) proving C35-C43 with the exact test names of `checks.md`.
- Contract and parity specs extended with the folder-input entry, the folder theme/constant deep-equal and the
  combined `matches SELECT_SEARCH_THRESHOLD and FOLDER_INPUT_ICON_SIZE to the for-angular reference` proof.

### What was built (S5)

- `src/lib/components/index.ts` exports the seven pickers, their themes, `useRgxCombobox`, `resolveSelectInterface`
  (through the select barrel), the folder handler constants/types in their component module, `pickFolderFromBrowser`
  and the path helpers; `src/lib/public-apis.ts` re-exports the barrel.
- `src/lib/components/register-defaults.ts` registers exactly the seven tags: `ngx-decaf-select`,
  `ngx-decaf-multi-select`, `ngx-decaf-multi-input`, `ngx-decaf-date-picker`, `ngx-decaf-time-picker`,
  `ngx-decaf-file-input`, `ngx-decaf-folder-input`.
- `tests/unit/surface.spec.ts` lists the seven components, seven theme constants and the two constants;
  `tests/unit/rendering.spec.tsx` lists the seven tags.
- `tests/unit/components/form-elements-pickers-contract.spec.tsx` adds the barrel/handler/path proof, renders
  `DecafFolderInput` under StrictMode and server render, forwards folder events through `onListenEvent`, and
  checks the shipped folder catalog keys.
- Gate fix (`9283939`): `DecafDatePicker.tsx` and `DecafMultiInput.tsx` no longer import their CSS directly (the
  built `test:lib` gate cannot resolve CSS modules from published JS); the date-picker and multi-input stories
  import `date-picker.css` / `multi-input.css` like the R10 pattern, the date-picker README states the story
  import, and the contract stylesheet proof checks the story import. The seven dark stories set the page background
  inline (`#030712`, `minHeight: 100vh`) because `src/tailwind.css` excludes story files from Tailwind sources, and
  `src/assets/core.css` was refreshed by `npm run build:prod`.

### Proofs run (verbatim results at final head `9283939`)

```text
=== form-elements-pickers-contract.spec.tsx
PASS tests/unit/components/form-elements-pickers-contract.spec.tsx
Test Suites: 1 passed, 1 total
Tests:       9 passed, 9 total
Time:        2.726 s
=== form-elements-pickers-theme-parity.spec.ts
PASS tests/unit/components/form-elements-pickers-theme-parity.spec.ts
Test Suites: 1 passed, 1 total
Tests:       2 passed, 2 total
Time:        0.617 s
=== select.spec.tsx
PASS tests/unit/components/select.spec.tsx
Test Suites: 1 passed, 1 total
Tests:       20 passed, 20 total
Time:        0.866 s
=== multi-select.spec.tsx
PASS tests/unit/components/multi-select.spec.tsx
Test Suites: 1 passed, 1 total
Tests:       11 passed, 11 total
Time:        0.731 s
=== multi-input.spec.tsx
PASS tests/unit/components/multi-input.spec.tsx
Test Suites: 1 passed, 1 total
Tests:       13 passed, 13 total
Time:        0.805 s
=== date-picker.spec.tsx
PASS tests/unit/components/date-picker.spec.tsx
Test Suites: 1 passed, 1 total
Tests:       11 passed, 11 total
Time:        0.686 s
=== time-picker.spec.tsx
PASS tests/unit/components/time-picker.spec.tsx
Test Suites: 1 passed, 1 total
Tests:       8 passed, 8 total
Time:        1.086 s
=== file-input.spec.tsx
PASS tests/unit/components/file-input.spec.tsx
Test Suites: 1 passed, 1 total
Tests:       17 passed, 17 total
Time:        0.781 s
=== folder-input.spec.tsx
PASS tests/unit/components/folder-input.spec.tsx
Test Suites: 1 passed, 1 total
Tests:       22 passed, 22 total
Time:        1.803 s
=== folder-paths.spec.ts
PASS tests/unit/components/folder-paths.spec.ts
Test Suites: 1 passed, 1 total
Tests:       8 passed, 8 total
Time:        0.479 s
=== guard group
PASS tests/unit/components/form-elements-contract.spec.tsx
PASS tests/unit/components/theme-contract.spec.tsx
PASS tests/unit/surface.spec.ts
PASS tests/unit/components/form-elements-theme-parity.spec.ts
PASS tests/unit/rendering.spec.tsx
PASS tests/unit/styling/styles-bundle.spec.ts
PASS tests/unit/engine/core/exports.spec.ts
PASS tests/unit/components/theme-parity.spec.ts
Test Suites: 8 passed, 8 total
Tests:       46 passed, 46 total
Time:        2.021 s
=== s2 group
PASS tests/unit/security-f3-url-allowlist.spec.tsx
PASS tests/unit/security-f2-html-sinks.spec.tsx
PASS tests/integration/fa2-svg-sanitizer.spec.tsx
PASS tests/unit/barcode-sink-gate.spec.tsx
PASS tests/integration/fa1-empty-state-xss.spec.tsx
Test Suites: 5 passed, 5 total
Tests:       44 passed, 44 total
Time:        2.573 s
```

Full gate results at final head `9283939`:

```text
npm run lint -> exit 0 (6.226 s)
npx tsc --noEmit -p tsconfig.json -> exit 0 (5.240 s)
npm run test:all -> exit 0 (97.375 s)
Test Suites: 267 passed, 267 total
Tests:       3580 passed, 3580 total
Snapshots:   0 total
Time:        96.804 s
npm run build:prod -> exit 0; npm run test:lib -> exit 0 (21.889 s)
test:lib OK — 13 esm, 12 cjs and 50 declared targets verified
lib/styles.css: flatpickr-wrapper 2 matches; ion-reorder::part(icon) 1 match
npm run test:circular -> exit 0 (1.035 s)
Congratulations, no circular dependency was found in your project.
node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs -> exit 0
ok: 34 rows, 357 for-angular sources, 25 contracts
npm run build-storybook -> exit 0 (10.965 s)
Storybook build completed successfully
npm run build:demo -> exit 0 (20.624 s)
✓ built in 20.00s
```

### Deviations and flagged decisions (S4/S5)

DECISION FLAGGED FOR REVIEW: removed the component-level stylesheet imports from `DecafDatePicker.tsx` and
`DecafMultiInput.tsx` and moved them to their stories vs keeping the S3 deviation - publishing the pickers through
the root barrel made `test:lib` fail resolving `multi-input.css`/`date-picker.css` JS modules; the R10 story-import
pattern is restored and the contract stylesheet proof checks the story import.

DECISION FLAGGED FOR REVIEW: `DecafFolderInputProps.handlers` typed `Record<string, unknown>` vs the door 11
`Record<string, HandlerLike>` literal - `HandlerLike`'s `FunctionLike` rejects typed handler signatures under
`strictFunctionTypes`; the wider record accepts handler functions and handler classes and the component casts to
`HandlerLike` before `resolveHandler`.

DECISION FLAGGED FOR REVIEW: the folder chosen output forwards through `onListenEvent` as
`{ name: "folderChosenEvent", component: "DecafFolderInput", folder }` vs spreading the folder fields - the
folder's `name` would overwrite the output event name; the nested `folder` keeps both.

DECISION FLAGGED FOR REVIEW: the folder read branch labels the static path without a `for` attribute vs the
Angular template binding `inputId` - no input exists in the read branch and the attribute would dangle.

DECISION FLAGGED FOR REVIEW: `src/assets/core.css` was refreshed by `npm run build:prod` because of the new
folder-input theme classes and committed in `9283939` (R07-R10 precedent).

The seven dark story wrappers set `backgroundColor: "#030712"` and `minHeight: "100vh"` inline instead of the
`bg-gray-950` class because `src/tailwind.css` excludes story files from Tailwind sources; `wrapperBg` measured
`rgb(3, 7, 18)` in every dark story and no horizontal overflow occurred at 375 px or 1280 px.

### Frontend report (S4/S5)

Reference Map (files opened in this run):

- Target: `src/lib/components/form-elements/folder-input/{paths.ts,theme.ts,DecafFolderInput.tsx,README.md,DecafFolderInput.stories.tsx}`.
- Analog: `../for-angular/src/lib/components/form-elements/folder-input/folder-input.component.ts:252`,
  `../for-angular/src/lib/components/form-elements/folder-input/folder-input.component.html:1`,
  `../for-angular/src/lib/components/form-elements/folder-input/theme.ts:121`,
  `../for-angular/src/lib/components/form-elements/folder-input/paths.ts:30-194`,
  `../for-angular/src/lib/components/form-elements/folder-input/README.md:1`,
  `../for-angular/src/lib/components/form-elements/folder-input/folder-input.stories.ts:1`.
- Kit primitives composed: `src/lib/components/form-elements/input-field/DecafInputField.tsx:112`,
  `src/lib/components/form-elements/label/DecafLabel.tsx:70`,
  `src/lib/components/button/DecafButton.tsx:156`,
  `src/lib/components/icon/DecafIcon.tsx:95`
  (`DecafFieldError.tsx:50` is rendered by the composed `DecafInputField`, no duplicate alert).
- Hooks and engine: `src/lib/hooks/useRgxField.ts:145`, `src/lib/services/RgxContext.tsx:161` (`useTranslate`),
  `src/lib/engine/callback-registry.ts:39` (`resolveHandler`), `src/lib/engine/interfaces.ts:479` (`IRgxNode.handlers`),
  `src/lib/engine/RgxNodeView.tsx:54`.
- Styles and tokens inherited: `folder-input/theme.ts:121` (`folderInputTheme`, `FOLDER_INPUT_ICON_SIZE`),
  `input-field/theme.ts:74` (`size.default`), `engine/form-field-config.ts:43` (`formFieldTheme`),
  `utils/helpers.ts:1005` (`mergeTheme`), `engine/constants.ts:27` (`DARK_PALETTE_CLASS`),
  `src/lib/i18n/data/{en,pt}.json` folder-input catalog keys.
- Rules applied: `workdocs/ai/skills/decaf-react-component/SKILL.md:18` (folder layout, type-only theme, no
  `forwardRef`, React 19 ref convention), `AGENTS.md` gates and commit format, POLICY W3 ordering.

Deviations from the analog and why: Angular signals/templates/decorators become React state/JSX/effects; the
composed `DecafInputField` owns the validation alert and hint; the unlabeled field renders a translated `sr-only`
label and the read branch omits `for`; handlers resolve through `resolveHandler` with `node.handlers` fallback;
the browser chooser is guarded with `typeof window`; focus moves run in a post-commit effect; `onFolderChosen`
events bridge through `onListenEvent` under `folder`; `handlers` uses `Record<string, unknown>` for typed callbacks.

Quality checklist:

- Decoration: `verified` - no reflex decoration; classes come byte for byte from the for-angular theme (parity
  spec and theme-override probe pass).
- States and feedback: `verified` - loading skeletons, empty, failed with Retry, truncated note, disabled,
  read-only, error, success, handler error alert, chosen/created announcements, inline new-folder busy/disabled.
- Accessibility: `verified` - label association, labelled region/nav/list/status/alert, unique aria-labels
  (`Open ana`, `Choose folder`, `Browse folders`), keyboard model and focus moves proven in spec and browser,
  described-by order (validation error, handler error, helper), no dangling ids, 375 px no overflow.
- Visual verification: `verified` in Storybook static build served on `127.0.0.1:6006` (pre-existing server);
  all seven stories and galleries loaded with visible content in light and dark at 375 px and 1280 px; dark
  wrapper background measured `rgb(3, 7, 18)` and no horizontal overflow; browser interactions: select combobox
  open/select, searchable filter (`zzzz` -> 0 options + no-results; `option 1` -> 4 options), Ionic overlay opens;
  multi-select toggle (`Beta`) keeps the panel open and remove clears; multi-input add/remove and ArrowDown swap
  (`["beta","alpha",""]`) keeps focus on `Reorder item`; date picker opens calendar, picks `06/01/2024` and clears;
  time picker sets `10:00` and clears; file input previews `report.pdf`, announces chosen/removed and returns to
  the input; folder input opens the tree, enters `atlas`, creates `demo`, announces `Folder created: demo` and
  closes on Escape returning focus to the toggle. BEFORE: none (new components). AFTER screenshots (not committed;
  in `workdocs/ai/specs/features/form-elements-pickers/evidence/`):
  `after-{select,multi-select,multi-input,date-picker,time-picker,file-input,folder-input}-{light,dark}-{375,1280}.png`.
- Kit/Storybook finding: `src/tailwind.css` excludes story files from Tailwind sources, so story-only utility
  classes such as `bg-gray-950` were not emitted; the dark stories now set the background inline.
