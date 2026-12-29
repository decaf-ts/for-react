# Reference delta - R11 form-elements-pickers

- Reference checkout: `../for-angular`, branch `DECAF-26_newForAngular`, HEAD
  `720db8f6718b34a425c4763855b28fedf1708198` (`720db8f6 DECAF-26 refactor(graph): rebuild the side dock and
  page shell on the kit`).
- The roadmap records `b618a724`; `inventory.md` recorded `8d9202f1` through R10. `git -C ../for-angular diff
  --stat 8d9202f1..720db8f6 -- src/lib/components/form-elements src/lib/directives/form-field
  src/lib/directives/form-selector-field src/lib/directives/form src/lib/shared src/lib/i18n` printed nothing:
  no R11 reference path and no shared form/i18n source changed between the two commits. The full delta touches
  only `src/app/**`, `src/diagrams/**` and the generated `src/assets/core.css`. The inventory snapshot note was
  updated to `720db8f6` with the same finding; the R11 rows did not change.
- R11 reference paths inspected at `720db8f6` (read-only):
  - `src/lib/components/form-elements/select/{select.component.ts,select.component.html,select.component.spec.ts,select.stories.ts,theme.ts,README.md}`
  - `src/lib/components/form-elements/multi-select/{multi-select.component.ts,multi-select.component.html,multi-select.component.spec.ts,multi-select.stories.ts,theme.ts,README.md}`
  - `src/lib/components/form-elements/multi-input/{multi-input.component.ts,multi-input.component.html,multi-input.component.scss,multi-input.component.spec.ts,multi-input.stories.ts,theme.ts,README.md}`
  - `src/lib/components/form-elements/date-picker/{date-picker.component.ts,date-picker.component.html,date-picker.component.scss,date-picker.component.spec.ts,date-picker.stories.ts,theme.ts,README.md}`
  - `src/lib/components/form-elements/time-picker/{time-picker.component.ts,time-picker.component.html,time-picker.component.spec.ts,time-picker.stories.ts,theme.ts,README.md}`
  - `src/lib/components/form-elements/file-input/{file-input.component.ts,file-input.component.html,file-input.component.spec.ts,file-input.stories.ts,theme.ts,README.md}`
  - `src/lib/components/form-elements/folder-input/{folder-input.component.ts,folder-input.component.html,folder-input.component.spec.ts,folder-input.paths.ts(paths.ts),paths.spec.ts,folder-input.stories.ts,theme.ts,README.md}`
  - `src/lib/directives/form-field/{form-field.directive.ts,config.ts}`, `src/lib/directives/form-selector-field/form-selector-field.directive.ts`
  - `src/lib/components/modal/modal.component.ts` (`getNgxSelectOptionsModal`), `src/lib/shared/{types,constants,helpers}.ts`,
    `src/lib/i18n/data/{en,pt}.json`, `package.json` (`flatpickr: ^4.6.13`), `angular.json` (global
    `node_modules/flatpickr/dist/flatpickr.min.css`).
- Reference shape delta observed for the row:
  - **Select** has two branches: `native: true` (default) is a custom combobox (`role="combobox"` trigger,
    `role="listbox"` panel, search above `SELECT_SEARCH_THRESHOLD = 6` options, clear strip, top-layer overlay
    panel); `native: false` renders `ion-select` / `ion-select-option` (Ionic 9, POLICY I3). Ionic 9
    `SelectInterface` already includes `'modal'`, so no cast is needed in for-react. The `modal` pseudo-interface
    resolves above 10 options (from `popover`) and presents a `ngx-decaf-list` modal through
    `getNgxSelectOptionsModal`; the React list arrives in R14, so R11 keeps the resolution and binds the Ionic
    branch without the list modal (Out of scope row; flagged decision).
  - **Multi-select** inherits `DcfSelectComponent`; React function components share a `useRgxCombobox` hook in
    the select folder instead of class inheritance. `selectionChangeEvent` is its only selection output (it never
    emits the single-select `changeEvent`).
  - **Multi-input** uses `ion-reorder-group` / `ion-reorder` (Ionic 9, POLICY I3) and completes reorders with
    `detail.complete(false)`; Ionic 9 React emits `onIonReorderEnd` with `ReorderEndEventDetail { from, to,
    complete }`. It intentionally ignores the base `multiple` FormArray machinery.
  - **Date/time pickers** are powered by `flatpickr` (`^4.6.13`), which for-react does not depend on yet. The
    reference app loads `flatpickr/dist/flatpickr.min.css` globally in `angular.json`; the for-react story
    imports it and the README documents the consumer import. `date-picker.component.scss` only stretches
    `.flatpickr-wrapper` to 100%; `multi-input.component.scss` only hides `ion-reorder::part(icon)`.
  - **File input** follows the Angular control event stream (`StatusChangeEvent`/`ValueChangeEvent`/
    `FormResetEvent`); React follows the R03 control snapshot/subscribe and `control.disabled`. The `value` prop
    and the control value intentionally diverge in `files` mode (name vs FileList).
  - **Folder input** composes the kit input, icon and button; its `handlers` registry keys are `listFolders`,
    `createFolder` and `pickFolder`, with `pickFolderFromBrowser` as the `pickFolder` fallback. In the reference
    template the inner `ngx-decaf-input` receives `[error]` while the folder input also renders its own
    `<ngx-decaf-field-error>`; for-react must keep a single `role="alert"` validation error.
  - **Conflict reported:** `date-picker.component.spec.ts:64` expects the standalone visible input to carry the
    native `required` attribute when `required` is true, while `date-picker/README.md` ("no native `required`
    attribute is emitted") and every sibling form element assert the opposite. React follows the README and the
    consistent contract (`aria-required` only, no native `required`); the conflict is recorded here and carried
    to the row report.
  - **Theme modules** in the reference import runtime constants (`selectTheme` into `multi-select/theme.ts`;
    `DISABLED_FIELD_CLASSES`/`DISABLED_TEXT_CLASSES` into `multi-select`, `multi-input` and `file-input`).
    for-react `theme.ts` modules are type-only (POLICY C3), so those literals are expanded inline and the parity
    spec still deep-equals every resulting string.
  - The for-react catalogs already carry every R11 key (`component.select.*`, `component.multi_select.*`,
    `component.multi_input.*`, `component.date_picker.clear`, `component.time_picker.clear`,
    `component.file_input.*`, `component.file_upload.errors.*`, `component.folder_input.*`, `common.select`).
  - for-react already has R03 (`useRgxField`, `useRgxSelectorField`), R06 kit (`DecafButton`, `DecafIcon`,
    `DecafImage`), R08 `useRgxOverlayPanel`, R09 `presentModal`/`DecafModal`, the Ionic overrides
    (`src/assets/theme/overrides/ionic.css`, including `ion-select.dcf-select` and `.dcf-select-popover`),
    `resolveAcceptAttribute`, `validateFileConstraints`, `InputComponentErrors` and `resolveHandler`.
  - No R11 folder exists under `src/lib/components/form-elements/` today (inventory: seven `create` rows).
