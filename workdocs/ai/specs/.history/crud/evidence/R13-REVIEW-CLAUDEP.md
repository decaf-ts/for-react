# R13 independent review - CRUD

**Reviewer:** claudep independent review (delegate, read-only on code)
**Checkout:** `/home/demerson/development/pdm/decaf/decaf-ts/for-react`, branch `DECAF-895_newForReact`, in place
**Base commit:** `4cc6fe0e154df721705036649e6473f568f9497e`
**Spec:** `workdocs/ai/specs/features/crud/plan.md` (Approved 2026-12-29) and `checks.md` at `d428392`
(no change to either after `e12ad2c`, see Scope note below)

## Scope and inputs read

- `plan.md` (Problem, Shape, Landing doors 1-12, Criteria AC1-AC46, Differences, Regression test), `checks.md`
  (C1-C46), `REVIEWER-PROMPT.md`, `REPORT.md` (planner sections + run A/B/S5/S6/S7 completion reports) and
  `evidence/{baseline-gates,reference-delta,R13-RUN-A-CLAUDEP,R13-RUN-B-CLAUDEP,R13-S5-CLAUDEP,R13-S6-CLAUDEP,R13-S7-CLAUDEP}.md`.
- Diff reviewed: `git diff 4cc6fe0 --stat` (59 tracked files changed: 596 insertions, 3624 deletions) plus every
  untracked R13 implementation and test file (`git status --porcelain`):
  `src/lib/components/{add-properties,crud-field,crud-form,crud-wizard,fieldset,file-upload,section}/` (31 files)
  and `tests/unit/components/{add-properties,crud-contract,crud-field,crud-form,crud-theme-parity,crud-wizard,fieldset,file-upload,section}.spec.*`,
  `tests/unit/engine/support/crud-fixtures.tsx`, `tests/unit/engine/contract/{child-model,crud-form-read-hook,multiple-fieldset-nesting,root-tag}.spec.tsx`.
- Files outside the task left untouched: `workdocs/ai/reports/for-react-r01-review2.md`, `workdocs/ai/sessions/`,
  `.agents/`, `.claude/`, `workdocs/ai/specs/.history/**`, archived handoff.
- Spec drift: `git diff e12ad2c..HEAD -- workdocs/ai/specs/features/crud/plan.md workdocs/ai/specs/features/crud/checks.md`
  is empty; `plan.md` and `checks.md` are identical to the committed Approved version (no criterion, check, proof,
  scope or Approved line changed or added).
- Code index: `Code index: no index - used the prompt code map paths` (`graphify-out/` and `.codegraph/` are both
  absent in this checkout).

## Reviewer steps - live scenario (checks.md proofs at the head)

Command:

```
NODE_ENV=test npx jest --watchman=false --runInBand \
  tests/unit/components/crud-field.spec.tsx tests/unit/components/crud-form.spec.tsx \
  tests/unit/components/section.spec.tsx tests/unit/components/crud-wizard.spec.tsx \
  tests/unit/components/fieldset.spec.tsx tests/unit/components/add-properties.spec.tsx \
  tests/unit/components/file-upload.spec.tsx tests/unit/components/crud-contract.spec.tsx \
  tests/unit/components/crud-theme-parity.spec.ts \
  tests/unit/engine/contract/child-model.spec.tsx tests/unit/engine/contract/crud-form-read-hook.spec.tsx \
  tests/unit/engine/contract/multiple-fieldset-nesting.spec.tsx tests/unit/engine/contract/root-tag.spec.tsx
```

Output (tail):

```
Test Suites: 13 passed, 13 total
Tests:       60 passed, 60 total
Snapshots:   0 total
Time:        4.87 s, estimated 8 s
```

Counts match `checks.md` (crud-field 7, crud-form 6, section 4, crud-wizard 5, fieldset 8, add-properties 7,
file-upload 5, crud-contract 4, crud-theme-parity 1, child-model 9, crud-form-read-hook 1,
multiple-fieldset-nesting 1, root-tag 2 = 60). Test names match the C1-C46 proof names.

## Reviewer steps - gates at the head

One heavy command at a time, in order:

| Gate | Command | Result |
| --- | --- | --- |
| Lint | `npm run lint` | exit 0 (no findings) |
| Typecheck | `npx tsc --noEmit -p tsconfig.json` | exit 0 (no output) |
| Circular | `npm run test:circular` | exit 0: `no circular dependency was found in your project.` |
| Program | `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | exit 0: `ok: 34 rows, 357 for-angular sources, 25 contracts` |
| Full suite | `npm run test:all` | exit 0: `Test Suites: 283 passed, 283 total`, `Tests: 3648 passed, 3648 total` (140.89 s) |
| Build | `npm run build:prod` | exit 0 (`[patch-barcode-exports] marked "./barcode" ESM-only`) |
| Built-artifact gate | `npm run test:lib` | exit 0: `test:lib OK — 13 esm, 12 cjs and 50 declared targets verified` |
| Storybook | `npm run build-storybook` | exit 0 (`Storybook build completed successfully`) |
| Demo | `npm run build:demo` | exit 0 (`✓ built in 21.85s`) |

Built-package surface (from `lib/cjs/index.cjs` and `lib/types/lib/components/index.d.cts`):

- Runtime: `DecafCrudField`, `DecafCrudForm`, `DecafSection`, `DecafCrudWizard`, `DecafFieldset`,
  `DecafAddProperties`, `DecafFileUpload`, `crudFieldTheme`, `crudFormTheme`, `sectionTheme`, `crudWizardTheme`,
  `fieldsetTheme`, `addPropertiesTheme`, `fileUploadTheme`, `CrudFormComponentClass`,
  `createRgxFieldOptionsStore` all present (`ok`).
- Types: `ICrudFieldTheme`, `ICrudFormTheme`, `ISectionTheme`, `ICrudWizardTheme`, `IFieldsetTheme`,
  `IAddPropertiesTheme`, `IFileUploadTheme`, `SectionPadding`, `AddPropertiesFocusTarget`,
  `CrudFormFieldOptions`, `RgxFieldOptionsStore`, `IAddPropertiesRow`, `FileUploadEntry` all emitted.
- Registration: `src/lib/components/register-defaults.ts:73,83,84,85,88,89,126` registers
  `ngx-decaf-add-properties`, `ngx-decaf-crud-field`, `ngx-decaf-crud-form`, `ngx-decaf-crud-wizard`,
  `ngx-decaf-fieldset`, `ngx-decaf-file-upload`, `ngx-decaf-section` to the seven components.

POLICY S2 specs are green inside `npm run test:all` (suite total 283) and in the implementer's focused run
(`Test Suites: 5 passed, 5 total`, `Tests: 44 passed, 44 total`).

## Diff review against plan.md

- **Door 1-2 (folders, names, tags, themes, stories, READMEs, specs):** all seven folders contain
  `Decaf<Name>.tsx`, `theme.ts`, `README.md`, `Decaf<Name>.stories.tsx`; specs at the named paths; the four
  contracts and `crud-fixtures.tsx`. No `forwardRef` in any CRUD component source (scanned with grep and
  proven by `crud-contract.spec.tsx`). All theme modules `import type` only and deep-equal the for-angular
  entries at `a78bb4da` (proven by `crud-theme-parity.spec.ts` and `crud-contract.spec.tsx`).
  Story exports: crud-field 20 (Default, Types, States, TextField, NumberField, PasswordField, TextareaField,
  RadioField, SelectField, MultiSelectField, FileField, FileUploadField, Disabled, ValidationError,
  ValidationMessage, ErrorPrefix, OptionSources, OptionsMapper, ThemeOverride, DarkMode), crud-form 15,
  section 6, crud-wizard 11, fieldset 8, add-properties 7, file-upload 9; no React story uses `name:` (repo
  convention, see Notes).
- **Door 3 (session fallback, handle, store, renderable):** `useRgxField.ts:177-212`, `useRgxForm.ts:114-116`,
  `useRgxSelectorField.ts:89-93` implement `formGroup ?? node?.session?.formGroup`; existing explicit
  `formGroup` callers unchanged (diff is additive). `DecafCrudFormHandle` on the React 19 `ref`;
  `createRgxFieldOptionsStore` in `session.globals["fieldOptionsRegistry"]`; field joins via
  `useSyncExternalStore`; fieldset renders active/read layouts through
  `useRgxRenderable({ definition, session, node })` injecting `activeFormGroupIndex`, `arrayItem`,
  `formGroup`, `formControl`, `value` and leaving child `props.multiple` untouched (see Notes on `parentForm`).
- **Doors 4-10:** each component was read end to end against the door literals (dispatch table, options
  pipeline and SELECT empty option matching the reference `crud-field.component.ts:479-538`; crud-form
  branches/buttons/submit/registry/reset; section framing/layout; wizard titles/clamp/gate/busy/ValidationError/
  projected actions; fieldset FormArray init/add/update/cancel/remove confirm/DELETE event/reorder/read/
  retention/clear; add-properties composition/drafts/tombstones/readonly/focus/live region; file-upload
  validation/serialization/restore/preview/drag/read branch and locale namespace). The two planned
  differences (fieldset inline Edit/Delete row actions; file-upload own read rows) are the only departures
  and are recorded in `REPORT.md`.
- **Door 11 (legacy removal + caller migration):** deleted folders/files present in the diff; `RgxRenderingEngine`
  exposes no `render`/`fromFieldDefinition`/`renderFieldDefinition`/`renderChildren` (proven by the contract
  spec; engine now extends `(RenderingEngine as any)` with an eslint-disable, see Notes); `RgxFormService` keeps
  only static helpers (contract spec asserts `Object.getOwnPropertyNames(RgxFormService.prototype)` is
  `["constructor"]` and the 12 statics remain); `RgxFormDirective.formProvider` dropped; `DecafLayout` legacy
  props/branch removed; `DecafModal`, `DecafOffcanvas`, `RgxDashboard`, `BaseChart`, `DswSettingsDrawer` and the
  demo pages/DemoForm migrated with import/call updates only (`BaseChart` unwraps `event.data`); seven
  `Rgx*Directive` classes untouched. Deleted tests `components-behavior.spec.tsx` and `visibility.spec.tsx`
  only exercised removed components/paths; survivors ported with assertions kept (`engine.spec.ts`,
  `validation.spec.ts`, `rendering.spec.tsx`, `components.spec.tsx`, `layout.spec.tsx`, `tree.spec.tsx`,
  `surface.spec.ts`, `form-validation-parity.spec.tsx`, `crud-field-provider-sync.spec.tsx`).
- **Door 12 (registration, barrels, guards, fixtures):** `register-defaults.ts`, `components/index.ts`,
  `surface.spec.ts`, `rendering.spec.tsx` updated; `crud-fixtures.tsx` registers only `ngx-decaf-spec-list`,
  `ngx-decaf-spec-switcher` and reuses `registerRendererFixtures` for `ngx-decaf-spec-item`; no production
  selector is overridden.
- **Regression test:** `REPORT.md` says `required`; all named guard specs and the 13 row specs are green at head.
- **Security:** `git diff` added lines and all untracked R13 sources/specs/evidence scanned for
  credential/key/token/connection-string patterns: none found. File-upload preview regexes
  (`DecafFileUpload.tsx:783,274`) reject quotes/angle brackets; hostile XML/quote tests pass in
  `file-upload.spec.tsx`. No prompt-injection text found in the diff or evidence.
- **Visual evidence:** `REPORT.md` records the Storybook AFTER check (28/28 canvases at 375/1280 px light/dark,
  no console/page errors, screenshots outside the repo) per POLICY gates; no screenshots committed. Storybook
  build succeeds at head.
- **Translation catalogs:** every new visible key used by the seven components exists in both `en.json` and
  `pt.json` (checked programmatically; only `component.crud_form.read` is absent and is never rendered - read
  uses the READ/DELETE branch without a submit label).

## Quality Gate Scoring (supporting evidence)

`pr_analyzer.py` was not run: the delivery is uncommitted work on top of the base commit, so a git range
(`4cc6fe0..HEAD`) contains only the spec/handoff docs and not the R13 tree. `code_quality_checker.py` was run
per new component folder (structural heuristics only):

| Folder | Avg score | Grade | High/critical smells |
| --- | --- | --- | --- |
| add-properties | 91.3 | A | 1 high (DecafAddProperties.tsx, score 80) |
| crud-field | 87.3 | B | none (DecafCrudField.tsx 74) |
| crud-form | 94.5 | A | 1 high (DecafCrudForm.tsx, score 74) |
| crud-wizard | 75.3 | C | 1 high (DecafCrudWizard.tsx, score 73) |
| fieldset | 81.7 | B | 1 high (DecafFieldset.tsx, score 73) |
| file-upload | 66.3 | D | none (DecafFileUpload.tsx 57, theme.ts 54) |
| section | 98.7 | A | none |

The high smells are long-function / parameter-count structural heuristics (component render functions exceed
50 lines / 5 params); no critical issue (no secret, no injection) is reported. Per the review method these are
notes, not refusing findings.

## Refusing findings

None. Every `checks.md` proof and every row gate exits 0 at the head; the spec is unchanged from the approved
version; no sensitive data is present; the `## Regression test` is `required` and its guard specs are green.

## Notes (non-refusing)

1. **`DecafSection` drops `isModalChild`** (`src/lib/components/section/DecafSection.tsx:110,143`): the prop is
   accepted and voided, not forwarded to `DecafLayout`; `DecafLayout` has no `isModalChild` prop in this row.
   AC14 lists `isModalChild` among the forwarded layout props, and the prop's JSDoc still says it renders the
   section as a modal child. No user-visible behaviour differs today (the layout does not consume it), so it
   is a doc/literal drift, not a failure. Doc fix deferred only because this review prompt forbids code/doc
   edits; recommendation: correct the JSDoc or add the pass-through with the layout prop in a later row.
2. **`DecafCrudWizard` `onListen` JSDoc** (`src/lib/components/crud-wizard/DecafCrudWizard.tsx:186-187`):
   declared and typed but never invoked (no `listenEvent` is emitted; the reference wizard only exposes
   `pageEvent`). Same class of stale doc comment; not a behaviour bug.
3. **`DecafCrudField` voids `uid`, `for`, and caller `ariaDescribedBy`**
   (`src/lib/components/crud-field/DecafCrudField.tsx:632-637`): accepted for base-prop parity; the child
   `aria-describedby` is composed by the field hooks (`errorId` then `helperId`, proven by C2/C6). Door 1's
   "accepts `uid`" is satisfied at the type level, not rendered on the wrapper.
4. **`DecafFieldset` injects `formGroup`/`formControl`/`value`/`activeFormGroupIndex`/`arrayItem` into active
   child definitions but not `parentForm`** (`DecafFieldset.tsx:449-473`): `parentForm` travels on the layout
   definition instead (`:934`). Door 3 lists `parentForm` among the injected child props; no consumer needs it
   because `formGroup` is injected and `DecafCrudField` resolves `formGroup ?? parentForm ?? session`. Drift
   recorded, no fix.
5. **`useRgxRenderable` skips unregistered tags silently** (`src/lib/hooks/useRgxRenderable.ts:369-414`):
   flagged decision; it restores the legacy renderers' null fallback for the migrated callers while
   `RgxRenderingEngine.renderRequest` keeps the strict `No Component registered under <tag>` error. Silent
   failure mode for any hook consumer with a mis-typed tag; recommend a `getLogger` warning in a follow-up.
   Not refusing: the engine registry contract test is unchanged and green.
6. **`RgxRenderingEngine extends (RenderingEngine as any)`** (`src/lib/engine/RgxRenderingEngine.tsx:61-64`)
   with an eslint-disable to hide the base abstract `render` required gone by AC39: flagged decision, tsc and
   lint green, contract spec proves `render` is undefined at runtime. Maintainability smell only.
7. **`RgxRenderingEngine.getModal` computed import specifier** (`RgxRenderingEngine.tsx:633-638`): avoids the
   engine -> modal helper -> modal -> renderer -> engine cycle; `npm run test:circular` exits 0 and `test:lib`
   verifies both `.cjs` and esm builds. Recorded as accepted technical drift.
8. **Parity specs shell out to `git -C ../for-angular show <pinned sha>`** (`crud-theme-parity.spec.ts:28-32`,
   `crud-contract.spec.tsx:148-152`, `overlays-theme-parity.spec.ts:14-20`): makes the theme assertions immune
   to the moving/dirty sibling checkout, at the cost of depending on the sibling repo's history. Works at head;
   existing parity specs already depended on the sibling checkout being present.
9. **`DemoForm` accepts `onCancel` without calling it** (`demo/components/DemoForm.tsx:59`): flagged by the
   implementer; demo-only gap (the reference crud-form clear button also only calls `handleReset`).
   `DecafCrudForm` does not emit `onCancel`; record as a follow-up if the demo needs it.
10. **Story display names**: React stories export `ValidationError`, `ThemeOverride`, `DarkMode`, etc. without
    `name:` metadata, so Storybook displays identifiers rather than the reference's "Validation error" /
    "Theme override" / "Dark mode" labels. This follows the existing for-react story convention (no
    `name:` in any existing story file) and the tests assert the export names from `checks.md`; cosmetic.
11. **`DecafCrudWizard` has no `onSubmit` prop on the `<form>` element** (`DecafCrudWizard.tsx:721-725`): same
    as the for-angular reference (`crud-wizard.component.html:8-15`), which also submits through the button
    handlers only; parity, not a regression.
12. **Structural quality scores** for `DecafCrudWizard.tsx`, `DecafFieldset.tsx`, `DecafFileUpload.tsx`
    (`code_quality_checker.py` grades C/D on long functions and parameter counts) are heuristics, not defects.

## Flagged decisions reviewed (from REPORT.md)

All flagged decisions in `REPORT.md` / slice reports were checked against the implementation and are sound
(session fallback, ref handle + session store, fieldset/file-upload own rows and inline actions, fixture
list/switcher components, legacy test deletion, `hasPath`-only control registration in `RenderTree.build`,
`useRgxRenderable` unregistered-tag skip, computed modal specifier, `git show` parity references, out-of-file-list
edits). The planner's `## Decision` stands; nothing needs a new decision.

## Documentation symbols touched by this review

None - no code or documentation was modified by this review; only this evidence file was created.

## Tokens

- reviewer: not available

APPROVED
STATUS: DONE
