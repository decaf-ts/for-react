# R13 run B - S3 and S4 implementation report

**Run:** claudep run B, slices S3 (`DecafCrudWizard`) and S4 (`DecafFieldset`), in place on
`DECAF-895_newForReact`. No commit, push, install, worktree, branch or unrelated edit was made (page prompt
forbids committing). Pre-existing untracked/modified files outside this task were left untouched.

## Reference Map (files opened in this run)

- Target S3: `src/lib/components/crud-wizard/DecafCrudWizard.tsx` (new), `theme.ts` (new), `README.md` (new),
  `DecafCrudWizard.stories.tsx` (new), `tests/unit/components/crud-wizard.spec.tsx` (new).
- Target S4: `src/lib/components/fieldset/DecafFieldset.tsx` (new), `theme.ts` (new), `README.md` (new),
  `DecafFieldset.stories.tsx` (new), `tests/unit/components/fieldset.spec.tsx` (new).
- Angular analog: `../for-angular/src/lib/components/crud-wizard/crud-wizard.component.html:1`,
  `../for-angular/src/lib/components/crud-wizard/theme.ts:1`,
  `../for-angular/src/lib/components/crud-wizard/crud-wizard.stories.ts:221`,
  `../for-angular/src/lib/components/fieldset/fieldset.component.ts:1`,
  `../for-angular/src/lib/components/fieldset/fieldset.component.html:1`,
  `../for-angular/src/lib/components/fieldset/theme.ts:1`,
  `../for-angular/src/lib/components/fieldset/fieldset.stories.ts:139`,
  `../for-angular/src/lib/components/fieldset/README.md:1`,
  `../for-angular/src/lib/components/fieldset/fieldset.component.spec.ts:960,1170,1244,1760`,
  `../for-angular/src/lib/components/list/list-item/list-item.component.html:145`,
  `../for-angular/src/lib/directives/form/form.directive.ts:182,217`.
- React analogs and kit primitives: `src/lib/components/crud-form/DecafCrudForm.tsx:1`,
  `src/lib/components/section/DecafSection.tsx:1`, `src/lib/components/layout/DecafLayout.tsx:233`,
  `src/lib/components/button/DecafButton.tsx:156`, `src/lib/components/card/DecafCard.tsx:1`,
  `src/lib/components/card/DecafCardTitle.tsx:1`, `src/lib/components/card/DecafCardDescription.tsx:1`,
  `src/lib/components/icon/DecafIcon.tsx:95`, `src/lib/components/spinner/DecafSpinner.tsx:95`,
  `src/lib/components/form-elements/multi-input/DecafMultiInput.tsx:279,389`,
  `src/lib/components/modal/modal.helpers.ts:194`, `src/lib/components/modal/DecafModal.tsx:400,839`,
  `src/lib/components/form-elements/form-field-props.ts:38`.
- Engine and hooks: `src/lib/hooks/useRgxForm.ts:95`, `src/lib/hooks/useRgxRenderable.ts:1`,
  `src/lib/engine/form-controls.ts:130,508,663`, `src/lib/engine/RgxFormService.ts:224,250,322,475,533,758`,
  `src/lib/engine/render-tree.ts:86,219,526`, `src/lib/engine/RgxNodeView.tsx:1`,
  `src/lib/engine/RgxRenderingEngine.tsx:538`, `src/lib/engine/ComponentRegistry.ts:1`,
  `src/lib/engine/constants.ts:37,82,157`, `src/lib/engine/interfaces.ts:83,95`,
  `src/lib/engine/types.ts:14,188`.
- Helpers and services: `src/lib/utils/helpers.ts:478,693,919,954,986,1005`,
  `src/lib/utils/constants.ts:108,128`, `src/lib/services/RgxContext.tsx:161`,
  `src/lib/i18n/Loader.ts:1`, `src/lib/i18n/data/en.json:1`, `src/lib/shared/theme-testing.ts:65`.
- Styles and tokens: `crudWizardTheme` (25 slots, copied byte for byte from the for-angular
  `crud-wizard/theme.ts`) and `fieldsetTheme` (20 slots, `layoutRowGap` all five members, `maxMessage` pending and
  reached, copied byte for byte from the for-angular `fieldset/theme.ts`). No new CSS file and no hard-coded
  colour/size where a theme slot exists.
- Repository rules applied: `workdocs/ai/skills/decaf-react-component/SKILL.md` (function components, no
  `forwardRef`, type-only `theme.ts`, ref handles, callback mapping), `AGENTS.md` gates,
  `workdocs/ai/specs/features/crud/plan.md:265` and `checks.md:90-131`, `POLICY.md`.
- Gaps found: shared W3 files (`register-defaults.ts`, `components/index.ts`, `public-apis.ts`,
  `surface.spec.ts`, `rendering.spec.tsx`) stay for S7 (same run A precedent); the legacy registry still maps
  `ngx-decaf-fieldset` to `RgxFieldset` until S7; `RgxFormControl` has no Angular `FormControl({ value, disabled })`
  object constructor, so refresh creates `new RgxFormControl(val, { disabled: false })`; `RgxFormGroup` has
  `setValue` (no `patchValue`); `IDecafModal` adapter has no `onDidDismiss`; `DecafIcon` does not forward
  arbitrary data attributes.

## What was changed

- `DecafCrudWizard`: door 7 props, `DecafCrudWizardHandle` on the React 19 `ref` prop, `CRUD_WIZARD_PAGE_CHANGE_HANDLER`
  (`pageChange`), `ICrudWizardSection`, `ICrudWizardPageEvent`; page title resolution (`pages` array ->
  `pageTitles` -> synthesized numeric pages, min 1), start page coerced and clamped, child `props.page` clamped
  `[1, total]`; paginated branch (`nav` steps with active/passed/upcoming badges, `aria-current="step"`, connectors,
  current-step heading/description, active-page `DecafLayout`, Back/Next buttons with busy spinner and projected
  children between them); sectioned branch (one `section` per title with heading/description/layout and
  Cancel/Submit); `handleNext` validation, completed and shown `pageEvent` emission, `pageChange` gate (sync throw
  logged and kept, `false` keeps, promise busy guard ignoring further calls/back and late settlement after destroy,
  rejection logs and clears), merged flat submit payload (`Object.assign({}, ...Object.values(getFormData(root)))`)
  for FormArray roots, nested `childOf` resolution, `ValidationError` emission for invalid modal children with
  `notifyOnInvalidSubmit`, hidden child filtering via `resolveDefinitionVisibility`, theme override.
- `DecafFieldset`: door 8 props, `DecafFieldsetHandle` on `ref`; init forces `multiple=false` at `max === 1` and
  `ordenable=false` when not multiple, resolves its own FormArray through `childOf` (dotted path) or a direct
  FormArray `parentForm`/session group, disables only its FormArray while multiple, records explicit `pk` before
  the mapper gains `{ [pk]: pk }`, derives mapper title (pk or first key), description (second distinct key) and
  1-based index, defaults `locale` to `component.fieldset` (name never a locale anchor); edit branch card/header/
  clear button/form area through `useRgxRenderable({ definition, session, node })` + `RgxNodeView`/`IonList`/
  `IonReorderGroup`/`IonReorder` inline translated Edit/Delete `DecafButton`+`DecafIcon` actions/not-unique box/
  max message/add/cancel/update buttons; read branch loading status (`role="status"`, `aria-busy="true"`,
  translated label, `IonSpinner` crescent), empty text and one read layout per entry with hidden filtering; add
  validation/uniqueness (positional `not_unique` interpolation)/bounded append/update-in-place/cancel snapshot
  revert/active-page binding of `activeFormGroupIndex`, `arrayItem`, `formGroup`, `formControl`, `value` without
  overwriting declared `multiple`; persisted removal confirm through `presentModalConfirm` under `ActionRoles.delete`
  with DELETE `SubmitEvent` payload emitted via `node.emit("listenEvent", payload)`/`onListen` for repository-backed
  UPDATE removals; drag and keyboard (ArrowUp/ArrowDown on `data-fieldset-handle`) reorder moving items and
  FormArray controls with handle focus; refresh from `_data` (READ/DELETE entries to child definitions; CREATE/
  UPDATE FormArray fill and `setValue` retention, raw object values without parser); `handleClear`; theme override.
- Specs: `tests/unit/components/crud-wizard.spec.tsx` (5 cases with the exact `checks.md` names) and
  `tests/unit/components/fieldset.spec.tsx` (8 cases with the exact `checks.md` names).
- No shared/engine/hook files were modified in this run. No new files outside the ten listed below.

## Deviations from the analog

- Wizard page children come from engine `node.children` filtered by clamped `page` and visibility; a synthetic
  layout node (`{ ...node, children: pageNodes }`) feeds `DecafLayout` instead of Angular's `[children]` binding.
- Wizard projected actions are React `children` excluding `RgxNodeView` elements (node children rendered through
  the layout), placed between Back and Next in paginated mode only.
- Wizard does not render the Angular `initialized` loading container: React components mount synchronously and no
  R12/S2 component carries an initialized phase; the `loadingContainer` theme slot stays in the byte-identical theme
  and the override probe skips inactive slots.
- Fieldset renders active-page and per-entry read layouts through a `FieldsetLayout` child component calling
  `useRgxRenderable({ definition, session, node })` with memoized layout definitions; when no node is passed a
  fallback `RgxRenderSession`/host node is created.
- Fieldset `getFormArrayIndex` snapshots each group's own disabled flag before enabling the array and restores
  individually disabled siblings afterwards, because `RgxAbstractControl.disabled` in for-react inherits the
  parent's disabled state; init clears children's own flags after disabling the array so only the FormArray own flag
  is set and persisted disabled groups survive activation.
- Fieldset waits for the confirm dismissal role through an `ionModalWillDismiss` listener on the adapter's `modal`
  element; `IDecafModal` has no `onDidDismiss` in the React adapter.
- Fieldset item rows use inline translated Edit/Delete `DecafButton`/`DecafIcon` actions (already flagged in
  `REPORT.md`, B-P2) rather than the nested list-item popover; the drag handle wrapper carries
  `data-fieldset-handle="true"` for keyboard focus because `DecafIcon` does not forward data attributes.
- Fieldset form area carries `data-testid="fieldset-form-area"` for test targeting.
- `DecafCard` size classes apply to the body wrapper (`p-3` / none), not to the card host; specs assert the rendered
  body class.

## Flagged decisions

DECISION FLAGGED FOR REVIEW: `DecafCrudWizard` renders page children from engine `node.children` through a synthetic
`DecafLayout` node vs rebuilding child definitions from `childrenDefinitions` — `node.children` keeps engine
`componentType` and avoids node rebuilds, and `childrenDefinitions` is removed in S7; the layout only reads
`node.children`.

DECISION FLAGGED FOR REVIEW: `DecafCrudWizard` keeps the byte-identical `loadingContainer` theme slot without
rendering it vs adding a mount-effect initialized gate — React components mount synchronously and the Angular
`initialized` signal came from a directive base unused by for-react; adding a loading phase would diverge from the
R12/S2 components and flash a spinner on every mount.

DECISION FLAGGED FOR REVIEW: `DecafFieldset` waits for confirm dismissal through an `ionModalWillDismiss` DOM event
listener on `modal.modal` vs adding `onDidDismiss` to the `IDecafModal` adapter — the adapter is R12-owned and
exposes no dismiss promise; the DOM event resolves `detail.role` (`confirm` recurses, `cancel` keeps) and a missing
adapter (SSR) keeps the item.

DECISION FLAGGED FOR REVIEW: `DecafFieldset` reads/writes the fork's own disabled flag (`_disabled`) in
`getFormArrayIndex` to preserve individually disabled persisted groups while enabling the active group — for-react
controls inherit parent disabled state, so plain `array.enable()`/`group.enable()` would clear or fail to clear the
right flags; the snapshot/restore is contained in one helper and verified by C27.

DECISION FLAGGED FOR REVIEW: `DecafFieldset` adds React-side props beyond the Angular directive inheritance
(`parentForm`, `modelId`, `refreshing`, `visibility`, `handlers`, `onListen`, `repository`, `_data`, `childOf`,
`mapper`) — AC21/AC24/AC26/AC27 require those resolution/loading/event paths and React has no directive inheritance
(same pattern as run A `parentForm`/`visibility`/`modelProps`).

DECISION FLAGGED FOR REVIEW: skipped editing the W3 shared files and S7 registration/barrel/contract specs = the
S3/S4 "registration" checks assert folder files, theme parity, story exports and the ref handles until S7 wires the
tags (same precedent as run A).

## Gates / tests run (verbatim results)

- `npx tsc --noEmit -p tsconfig.json` -> exit 0, no output.
- `npm run lint` -> exit 0, clean (`> @decaf-ts/for-react@0.0.1 lint`, `> eslint .`, no findings).
- `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/crud-wizard.spec.tsx
  tests/unit/components/fieldset.spec.tsx` -> exit 0:
  `Test Suites: 2 passed, 2 total`, `Tests: 13 passed, 13 total` (wizard 5 passed, fieldset 8 passed).
- Spec counts match `checks.md`: crud-wizard 5 exact names, fieldset 8 exact names.
- No full `npm run test:all`, `build:prod`, `test:lib`, `test:circular`, `check-program.mjs` or Storybook build was
  run in this bounded run (page prompt: relevant tests, one heavy command at a time, no commit). Those full row
  gates remain S7's obligation after slices S5-S7.

## Tokens

- implementer: not available

## Quality checklist (frontend)

- Decoration: verified (no new CSS file; themes byte-identical to the reference; no reflexive decoration added).
- States: verified in code/tests for busy/disabled gates, invalid modal child, page gate refusal/throw/pending/
  rejection/destroy, empty/edit/read/loading branches, not-unique/max/updating states, persisted/non-persisted
  removal recovery, single/ordenable/unordered modes; Storybook visual states not checked (see below).
- Accessibility: verified by specs for `aria-current="step"`, `nav`/`button` labels translated, `role="group"`/
  `"region"`, level-3 heading, `aria-busy`/`role="status"` loading, unique translated item action and reorder
  labels with keyboard arrows and focus landing; axe not run in this run.
- Visual verification: not visually verified - new screens have no BEFORE; no Storybook build/server was started in
  this run. Owner must open the new stories for `crud-wizard` and `fieldset` in light and dark at 1280 px and
  375 px and check Default, States/sectioned/Slow save/Refused save, Without borders, SingleItem, ReadOnly,
  EngineChild, Gaps and Theme override canvases.
- BEFORE/AFTER screenshots: none (new screens; visual check deferred to the row gate in S7).

## Kit findings worth a ticket

- `IDecafModal` adapter has no `onDidDismiss`/dismiss promise; consumers must listen to `ionModalWillDismiss` on
  `modal.modal` to read the dismissal role.
- `DecafIcon` does not forward arbitrary data attributes (drag/keyboard handle markers need a wrapper span, as
  `DecafMultiInput` does).
- `DecafIcon` does not translate `ariaLabel`; callers must pass the translated string while `DecafButton` translates
  its `ariaLabel` prop itself.
- `DecafCrudWizard` accepts `loadingContainer` in the parity theme but no loading phase exists until a React
  initialized/loading contract is decided.
- `DecafCard` size classes live on the body wrapper, not the card host class list.

## Changed paths

- Created:
  - `src/lib/components/crud-wizard/DecafCrudWizard.tsx`
  - `src/lib/components/crud-wizard/theme.ts`
  - `src/lib/components/crud-wizard/README.md`
  - `src/lib/components/crud-wizard/DecafCrudWizard.stories.tsx`
  - `src/lib/components/fieldset/DecafFieldset.tsx`
  - `src/lib/components/fieldset/theme.ts`
  - `src/lib/components/fieldset/README.md`
  - `src/lib/components/fieldset/DecafFieldset.stories.tsx`
  - `tests/unit/components/crud-wizard.spec.tsx`
  - `tests/unit/components/fieldset.spec.tsx`
- Modified:
  - none in this run (pre-existing modified/untracked files outside this task left untouched).
- Not committed (prompt forbids commit).

## Documented symbols

`DecafCrudWizard`, `DecafCrudWizardProps`, `DecafCrudWizardHandle`, `ICrudWizardSection`,
`ICrudWizardPageEvent`, `CrudWizardPageChangeHandler`, `CRUD_WIZARD_PAGE_CHANGE_HANDLER`, `ICrudWizardTheme`,
`crudWizardTheme`, `DecafFieldset`, `DecafFieldsetProps`, `DecafFieldsetHandle`, `IFieldsetTheme`,
`fieldsetTheme`.

STATUS: DONE
