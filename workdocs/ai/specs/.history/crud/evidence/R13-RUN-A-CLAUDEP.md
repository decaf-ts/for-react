# R13 run A - S1 and S2 implementation report

**Run:** claudep run A, slices S1 (`DecafCrudField`) and S2 (`DecafCrudForm` + `DecafSection`), in place on
`DECAF-895_newForReact`. No commit, push, install or unrelated edit was made (page prompt forbids committing).

## Reference Map (files opened in this run)

- Target S1: `src/lib/components/crud-field/DecafCrudField.tsx` (new), `theme.ts` (new), `README.md` (new),
  `DecafCrudField.stories.tsx` (new), `tests/unit/components/crud-field.spec.tsx` (new).
- Target S2: `src/lib/components/crud-form/DecafCrudForm.tsx` (new), `theme.ts` (new), `README.md` (new),
  `DecafCrudForm.stories.tsx` (new), `tests/unit/components/crud-form.spec.tsx` (new);
  `src/lib/components/section/DecafSection.tsx` (new), `theme.ts` (new), `README.md` (new),
  `DecafSection.stories.tsx` (new), `tests/unit/components/section.spec.tsx` (new).
- Angular analog: `../for-angular/src/lib/components/crud-field/crud-field.component.ts:94`,
  `crud-field.component.html:1`, `crud-field/theme.ts:36`, `crud-field/README.md:1`,
  `../for-angular/src/lib/components/crud-form/crud-form.component.ts:79`, `crud-form.component.html:1`,
  `crud-form/theme.ts:42`, `crud-form/README.md:1`,
  `../for-angular/src/lib/components/section/section.component.ts:40`, `section.component.html:1`,
  `section/theme.ts:49`, `section.component.spec.ts:11`.
- React analogs: `src/lib/components/form-elements/input-field/DecafInputField.tsx:112`,
  `src/lib/components/form-elements/form-field-props.ts:38,184,232`,
  `src/lib/components/renderer/DecafRenderer.tsx:97`, `src/lib/components/layout/DecafLayout.tsx:233`,
  `src/lib/components/button/DecafButton.tsx:156`, `src/lib/components/card/DecafCard.tsx:142`,
  `src/lib/components/form-elements/error-message/DecafFieldError.tsx:50`,
  `src/lib/components/icon/DecafIcon.tsx:95`, `src/lib/components/container/DecafContainer.tsx:61`,
  `src/lib/hooks/useRgxField.ts:145`, `src/lib/hooks/useRgxSelectorField.ts:85`, `src/lib/hooks/useRgxForm.ts:95`,
  `src/lib/engine/form-context.ts:27`, `src/lib/engine/render-tree.ts:219,526`,
  `src/lib/shared/theme-testing.ts:65`, `src/lib/utils/helpers.ts:523,664,986,1005`,
  `src/lib/utils/constants.ts:108`, `src/lib/i18n/Loader.ts:57`, `src/lib/services/RgxContext.tsx:161`,
  `src/lib/engine/interfaces.ts:234,463,479`.
- Kit primitives composed: `DecafInputField`, `DecafPasswordField`, `DecafPin`, `DecafTextArea`, `DecafRadio`,
  `DecafSelect`, `DecafMultiSelect`, `DecafCheckbox`, `DecafFileInput`, `DecafFileUpload` (placeholder, see flagged
  decisions), `DecafFieldError`, `DecafCard`, `DecafContainer`, `DecafButton`, `DecafIcon`, `DecafLayout`.
- Styles and tokens: `crudFieldTheme` (`dcf-crud-field`, `dcf-input-helper ...`), `crudFormTheme`
  (`buttonsGrid`, `helperText`, `layoutGrid`, `layoutRowGap`), `sectionTheme` (`root`, `outline`, `rounded`,
  `padding`, `layout`, `centered`, `match`, `flex`), copied byte for byte from the for-angular `theme.ts` files; no
  new CSS file and no hard-coded colour/size.
- Repository rules applied: `workdocs/ai/skills/decaf-react-component/SKILL.md` (function components, no
  `forwardRef`, type-only `theme.ts`, callback mapping, ref handles), `AGENTS.md` gates, `POLICY.md` E8/C1-C5,
  `spec-lean/references/build.md`.
- Gaps found: `DecafFileUpload` did not exist before S6 (placeholder created for the S1 dispatch); shared W3 files
  (`register-defaults.ts`, `components/index.ts`, `public-apis.ts`, `surface.spec.ts`, `rendering.spec.tsx`) stay
  for S7; `DecafLayout` has no `session`/`modelId`/`isModalChild` props yet; `FORM_LAYOUT_GRID_GAPS` was missing in
  `utils/constants.ts`.

## What was changed

- Door 3 additive session fallback: `useRgxField` and `useRgxForm` resolve `formGroup ?? node.session.formGroup`
  (with `useRgxSelectorField` passing the resolved group to the field hook). Existing explicit groups win.
- `DecafCrudField`: props of door 4; control resolution `formGroup ?? parentForm ?? node.session.formGroup` with
  `path || name`; dispatch to every R10/R11 element (pin, password, textarea, radio, select, multi-select,
  checkbox, file input, file upload, input field) with the shared props and event forwarding; options pipeline
  (registry entry precedence, resolver per new reference with stale/destroyed drop and rejection fallback,
  model-class repository query ordered DSC, mapper, translation, `stripHTML`, flag normalization, SELECT empty
  option, string source column hide); checkbox group seeding; `RgxCrudFieldHostContext` with the wrapper input id;
  `DecafFieldError` + translated helper with instance-unique ids; resolved `visibility.hidden` hiding; theme override.
- `DecafCrudForm`: props and `DecafCrudFormHandle` of door 5; `RgxFieldOptionsStore` created and published in
  `session.globals.fieldOptionsRegistry`; create/update `<form>` and read/delete `<section>` branches inside one
  card (fullscreen container optional); root `dcf-crud-form-component` carrying `className` in every branch;
  label/button/icon/secondary resolution and defaults; submit event name resolution, invalid event, disabled
  hard gate with registry reset on submit/operation change, delete and secondary submit events; layout gap/flexMode
  resolution; theme override.
- `DecafSection`: props and markup of door 6; themed `<section data-testid="section" id={uid}>` with framed/knob
  classes and className; one `DecafLayout` in `read` operation with layout/match/centered/flex classes and layout
  props; uid only on the section host; theme override.
- New shared files: `src/lib/components/crud-form/types.ts` (CrudFormFieldOptions, RgxFieldOptionsStore,
  ICrudFormButtons and secondary context), `src/lib/components/crud-form/field-options-store.ts`
  (`createRgxFieldOptionsStore`), `src/lib/components/file-upload/DecafFileUpload.tsx` (minimal placeholder for the
  S1 file+multiple dispatch; run C/S6 replaces it).
- Shared edits: `src/lib/engine/interfaces.ts` adds optional `globals` to `IRgxRenderSession`;
  `src/lib/utils/constants.ts` adds `FORM_LAYOUT_GRID_GAPS`; hooks fallback additions above.
- Specs: `tests/unit/components/crud-field.spec.tsx` (7 cases, exact checks.md names),
  `tests/unit/components/crud-form.spec.tsx` (6 cases), `tests/unit/components/section.spec.tsx` (4 cases).

## Deviations from the analog

- `DecafSection` keeps `uid` on its root `<section>` (the React component host) and never inside the layout,
  matching the React criterion C14; the Angular host was a separate element.
- `DecafCrudForm` renders node children through `DecafLayout node={node}` (no definition clones) and passes
  `children` only when no node is present; no `childrenDefinitions` legacy branch.
- `DecafCrudForm` supports optional `modelProps` for the `gap`/`flexMode` fallback of door 5 while the plain props
  remain the input.
- `DecafCrudField` adds `parentForm` and `visibility` props to express AC3/AC7 on React (the Angular version
  inherited them from directives); a single-file child's event updates the local value without writing the control.
- Buttons do not carry the Angular `data-testid="back-btn"`/`secondary-btn`/`submit-btn`/`delete-btn` attributes
  because `DecafButton` does not forward arbitrary attributes; tests query accessible button names instead.
- `node.emit("submitInvalidEvent", undefined)` maps the Angular void output per E8.
- Formatter/copy: `README.md` in English, JSDoc/TSDoc on every new exported component, prop interface, handle,
  type and helper.

## Flagged decisions

DECISION FLAGGED FOR REVIEW: created a minimal placeholder `src/lib/components/file-upload/DecafFileUpload.tsx`
vs leaving the S1 file+multiple dispatch unresolved until S6 — S1 AC2/C2 requires dispatching to `DecafFileUpload`,
which does not exist before S6; the placeholder only renders the hidden file input and MUST be replaced by the full
door 10 implementation in S6/run C (and may keep or adjust the crud-field dispatch test marker).

DECISION FLAGGED FOR REVIEW: added `src/lib/components/crud-form/types.ts` and `field-options-store.ts` (not in
the planner's `## Files to change` list) — `CrudFormFieldOptions`, the store contract and `ICrudFormButtons` are
shared by `DecafCrudField` and `DecafCrudForm` and the store needs a runtime factory; S7 should export them from
the components barrel.

DECISION FLAGGED FOR REVIEW: added `FORM_LAYOUT_GRID_GAPS` to `src/lib/utils/constants.ts` and optional `globals`
to `IRgxRenderSession` in `src/lib/engine/interfaces.ts` — both are additive and required by door 5/gap mapping and
by the door 3 session globals channel.

DECISION FLAGGED FOR REVIEW: `DecafCrudField` accepts `parentForm` and `visibility` and `DecafCrudForm` reads an
optional `modelProps` object for gap/flexMode fallback, because React has no directive inheritance — AC3/AC5/AC13
explicitly require those resolution paths; plain props win as in the analog.

DECISION FLAGGED FOR REVIEW: skipped editing the W3 shared files (`register-defaults.ts`, `components/index.ts`,
`public-apis.ts`, `surface.spec.ts`, `rendering.spec.tsx`) and the S7 theme-parity/contract specs — the prompt
assigns them to the last commit of the row (S7); the S1/S2 spec assertions for “registration” check the folder,
theme, story set and door callbacks until S7 wires the tags.

## Gates / tests run (verbatim results)

- `npx tsc --noEmit -p tsconfig.json` -> exit 0, no output.
- `npm run lint` -> exit 0, clean.
- `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/crud-field.spec.tsx
  tests/unit/components/crud-form.spec.tsx tests/unit/components/section.spec.tsx tests/unit/hooks` -> exit 0:
  `Test Suites: 16 passed, 16 total`, `Tests: 183 passed, 183 total`, `Time: 4.926 s`.
- New spec counts: crud-field 7 passed, crud-form 6 passed, section 4 passed.
- No full `npm run test:all`, `build:prod`, `test:lib`, `build-storybook` or `build:demo` was run in this bounded
  run (page prompt: relevant tests; one heavy command at a time; no commit). The full row gates remain S7's
  obligation after slices S3-S7.

## Tokens

- implementer: not available

## Quality checklist (frontend)

- Decoration: verified (no new CSS, byte-identical theme strings; no reflexive decoration added).
- States: verified in code/tests for disabled, error, helper, hidden and operation branches; Storybook visual states
  not checked (see below).
- Accessibility: verified by specs for error/helper ids and `aria-describedby` order, `role="alert"`, unique
  instance ids, translated button/helper text and keyboard-focusable kit controls; axe not run in this run.
- Visual verification: not visually verified - new screens have no BEFORE; no Storybook build/server was started
  in this run. Owner must open the new stories for `crud-field`, `crud-form` and `section` in light and dark at
  1280 px and 375 px and check the Default, Types/States, Validation error/message, branch read/delete and Theme
  override canvases.
- BEFORE/AFTER screenshots: none (new screens; visual check deferred to the row gate in S7).

## Kit findings worth a ticket

- `DecafButton` does not forward `data-testid` or arbitrary data attributes; the crud-form spec uses accessible
  names instead.
- `DecafLayout` has no `session`, `modelId` or `isModalChild` props for the React node path (the node already
  carries the session); S7 may decide whether to add pass-throughs.
- `DecafFileUpload` is a placeholder until S6 (see flagged decision).

## Changed paths

- Modified:
  - `src/lib/engine/interfaces.ts`
  - `src/lib/hooks/useRgxField.ts`
  - `src/lib/hooks/useRgxForm.ts`
  - `src/lib/hooks/useRgxSelectorField.ts`
  - `src/lib/utils/constants.ts`
- Created:
  - `src/lib/components/crud-field/DecafCrudField.tsx`
  - `src/lib/components/crud-field/theme.ts`
  - `src/lib/components/crud-field/README.md`
  - `src/lib/components/crud-field/DecafCrudField.stories.tsx`
  - `src/lib/components/crud-form/DecafCrudForm.tsx`
  - `src/lib/components/crud-form/theme.ts`
  - `src/lib/components/crud-form/README.md`
  - `src/lib/components/crud-form/DecafCrudForm.stories.tsx`
  - `src/lib/components/crud-form/types.ts`
  - `src/lib/components/crud-form/field-options-store.ts`
  - `src/lib/components/section/DecafSection.tsx`
  - `src/lib/components/section/theme.ts`
  - `src/lib/components/section/README.md`
  - `src/lib/components/section/DecafSection.stories.tsx`
  - `src/lib/components/file-upload/DecafFileUpload.tsx` (placeholder — flagged)
  - `tests/unit/components/crud-field.spec.tsx`
  - `tests/unit/components/crud-form.spec.tsx`
  - `tests/unit/components/section.spec.tsx`
- Not committed (prompt forbids commit). Pre-existing untracked files left untouched.

STATUS: DONE
