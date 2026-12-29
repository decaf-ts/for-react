# Reference delta - R10 form-elements-text

- Reference checkout: `../for-angular`, branch `DECAF-26_newForAngular`, HEAD
  `8d9202f1bb090390cb021c409a46db0b30423685` (`8d9202f1 DECAF-26 fix(app): hide the graph route from the demo menu`).
- The roadmap records `b618a724`; earlier rows and `inventory.md` recorded `dade7939`. The branch moved to
  `8d9202f1` through `2b6bc784` (app shell), `5b3f4578` (graph canvas) and `8091ce1e`/`8d9202f1` (graph/app): the full
  delta `dade7939..8d9202f1` touches only `src/app/*` and `src/diagrams/*`.
- `git -C ../for-angular diff --stat dade7939..8d9202f1 -- src/lib/components/form-elements
  src/lib/directives/form-field src/lib/directives/form-selector-field src/lib/directives/form src/lib/shared
  src/lib/i18n` printed nothing: no R10 reference path changed between the two commits. The inventory snapshot note
  was updated to `8d9202f1` with the same finding; the R10 rows did not change.
- R10 reference paths inspected at `8d9202f1` (read-only):
  - `src/lib/components/form-elements/label/{label.component.ts,label.component.html,label.component.scss,label.component.spec.ts,label.stories.ts,theme.ts,README.md}`
  - `src/lib/components/form-elements/error-message/{error.component.ts,error.component.html,error.component.scss,error.component.spec.ts,error-message.stories.ts,theme.ts,README.md}`
  - `src/lib/components/form-elements/input-field/{input-field.component.ts,input-field.component.html,input-field.component.spec.ts,input-field.stories.ts,theme.ts,README.md}`
  - `src/lib/components/form-elements/password-field/{password-field.component.ts,password-field.component.html,password-field.component.spec.ts,password-field.stories.ts,theme.ts,README.md,index.ts}`
  - `src/lib/components/form-elements/text-area/{text-area.component.ts,text-area.component.html,text-area.component.spec.ts,text-area.stories.ts,theme.ts,README.md}`
  - `src/lib/components/form-elements/pin/{pin.component.ts,pin.component.html,pin.component.spec.ts,pin.stories.ts,pin-modal.ts,theme.ts,README.md}`
  - `src/lib/components/form-elements/checkbox/{checkbox.component.ts,checkbox.component.html,checkbox.component.spec.ts,checkbox.stories.ts,theme.ts,README.md}`
  - `src/lib/components/form-elements/radio/{radio.component.ts,radio.component.html,radio.component.scss,radio.component.spec.ts,radio.stories.ts,theme.ts,README.md}`
  - `src/lib/components/form-elements/range/{range.component.ts,range.component.html,range.component.scss,range.component.spec.ts,range.stories.ts,theme.ts,README.md}`
  - `src/lib/directives/form-field/form-field.directive.ts`, `src/lib/directives/form-selector-field/form-selector-field.directive.ts`,
    `src/lib/directives/base/base.directive.ts`
  - `src/lib/shared/{types,constants}.ts`, `src/lib/i18n/data/{en,pt}.json`
  - `src/lib/components/modal/modal.component.ts` (`handleEvent`, `MODAL_FIELD_EVENTS`)
- Reference shape delta observed for the row:
  - No Ionic element in the nine components (POLICY I3 lists no form element); all render native HTML inputs.
  - For-react has no `src/lib/components/form-elements/` folder today (inventory: create, no legacy counterpart); the
    legacy `RgxCrudField` renders its own markup and is not migrated in R10.
  - `widget` themes import runtime constants in the reference (`DISABLED_FIELD_CLASSES`, `DISABLED_TEXT_CLASSES`,
    `checkboxTheme` in `radio/theme.ts`); for-react theme modules are type-only (POLICY C3), so those literals are
    expanded inline and the parity spec still deep-equals the resulting strings.
  - R03 hooks already expose `useRgxField`, `useRgxSelectorField`, `formFieldTheme`, `RgxCrudFieldHostContext`,
    `SelectOption`, `CheckboxOption`, `SelectCompareFn`; the `InputFieldSize` type is missing from for-react
    `src/lib/shared/types.ts`.
  - R09 `presentModal` returns a presented `IDecafModal` adapter and accepts `DecafModalProps` with `globals`;
    `presentModalPin` is built on it (no `presented` IonModal analog) and awaits dismissal through `onDidDismiss`.
  - R09 `DecafModal` passes `onListenEvent` in `globals` to the rendered component (`DecafModalConfirm` uses it);
    R10 fields accept `onListenEvent` to forward their outputs, and pin's `codeCompleteEvent` `{ code, data: code }`
    confirms the modal while `codeChangeEvent` is ignored (`MODAL_FIELD_EVENTS`).
  - The shipped catalogs already carry `component.input_field.clear`, `component.range.aria_label`,
    `component.pin.{intro,confirm,mismatch,digit}`, `common.show_password`, `common.hide_password`, `common.yes`,
    `common.no`, `common.enabled`, `common.disabled`.
  - `label.component.scss` holds only a comment (dropped); `error.component.scss` and `radio.component.scss` carry
    `:host`/nesting adapted to plain CSS; `range.component.scss` uses `&::-webkit-slider-thumb` nesting flattened to
    plain CSS; checkbox, text area, pin, input field and password field have no stylesheet.
