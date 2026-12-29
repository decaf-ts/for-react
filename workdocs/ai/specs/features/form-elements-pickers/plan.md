# Form elements - pickers

**Approved**: 2026-12-29 - user: "Pronto, segue sem narrar. Só me diz X% de 100% feito, previsão, N horas. Commit puxa cada entrega." (team mode: plan review waived; verification is the team reviewer's)
**Break the plan:** round 1 - critical: 0 - the break pass checked the seven reference components against the R03 hooks, the R08 overlay panel, the R09 modal and the Ionic 9 React types; it added the flatpickr dependency and CSS import rule, the Ionic 9 `SelectInterface` `modal` fact, the deferred list-backed select modal (R14), the folder-input single-alert composition and handler fallback, the date-picker native `required` spec conflict, and the reference theme literal expansion.

Row R11 of [the program roadmap](../for-react-new-pattern-program/roadmap.md). Rules: [POLICY.md](../for-react-new-pattern-program/POLICY.md).
Checks: [checks.md](checks.md). Reference: for-angular `720db8f6` (`DECAF-26_newForAngular`; moved from `8d9202f1`;
the R11 reference paths and shared form/i18n sources are unchanged between the two commits -
`evidence/reference-delta.md`).

## Problem

An application that uses `@decaf-ts/for-react` has no picker form elements: `src/lib/components/form-elements/`
holds only the R10 text elements (`label`, `error-message`, `input-field`, `password-field`, `text-area`, `pin`,
`checkbox`, `radio`, `range`), so there is no `DecafSelect`, `DecafMultiSelect`, `DecafMultiInput`,
`DecafDatePicker`, `DecafTimePicker`, `DecafFileInput` or `DecafFolderInput`, no folder path helpers and no
`pickFolderFromBrowser`. R03 shipped `useRgxField` and `useRgxSelectorField`, R08 shipped `useRgxOverlayPanel`, R09
shipped the modal helper, R05 ported the Ionic overrides (`ion-select.dcf-select`, `.dcf-select-popover`) and the
shipped catalogs already carry every R11 key; no component consumes them for a picker yet. The legacy
`RgxCrudField` and `RgxFieldset` render their own markup until R13, and `package.json` has no `flatpickr`
dependency, so the date and time pickers cannot bind the reference picker engine. The parity source is the
for-angular `src/lib/components/form-elements/` set at `720db8f6` (select, multi-select, multi-input, date-picker,
time-picker, file-input, folder-input and `folder-input/paths.ts`, with their themes, READMEs, stories and specs),
the shared form-field directives and the shipped catalogs.

The people who pay are application authors and the later component rows R13 (CRUD field dispatch renders the
pickers by tag), R14 (list and filter reuse the select combobox conventions; the select modal waits for its list),
R18 (model builder uses select and multi-input) and R33 (demo forms). The evidence is the for-angular sources at
`720db8f6`, the R03 hooks (`src/lib/hooks/useRgxField.ts`, `useRgxSelectorField.ts`), the R10 helpers
(`src/lib/components/form-elements/form-field-props.ts`), the R06 kit (`DecafButton`, `DecafIcon`, `DecafImage`),
the R08 overlay panel hook, the R09 modal helpers and the existing `resolveAcceptAttribute`,
`validateFileConstraints`, `InputComponentErrors` and `resolveHandler` helpers.

When this ships, an application renders the seven pickers with the for-angular input names, defaults, unions and
widgets (single select with a custom combobox or Ionic select, multi-select with chips and toggle panel,
repeatable text inputs with add/remove/reorder, date and time pickers on flatpickr, file chooser with preview and
validation, folder path field with chooser and tree panel), bound to the R03 hooks, with byte-identical theme
class maps, `theme` overrides, translated strings, WCAG 2.2 AA keyboard and ARIA contracts, SSR-safe rendering,
theme parity and contract specs and the registry/barrel/root exports.

## Must never

| Must never | Mechanism | Criterion |
| --- | --- | --- |
| An option, label, chip, file name or folder name renders as markup | text nodes only, no `dangerouslySetInnerHTML` in any R11 component; React escapes by default; file thumbnails only through `DecafImage` (`safeImageSrc`) | 6, 7, 15, 26, 47 |
| A server render reads `window` or `document` | reads and listeners only in effects or event handlers; flatpickr and the folder browser chooser load only in effects/handlers; `renderToStaticMarkup` check without `window` | 4, 30, 37, 47 |
| A component calls `forwardRef` | React 19 `ref` prop with `useImperativeHandle` (`DecafSelectHandle`) | 5, 14, 47 |
| A theme constant diverges from for-angular | type-only `theme.ts`, deep-equal parity spec against `../for-angular` at `720db8f6` | 46 |
| A caller prop or option array is mutated | pure derivations; deep-frozen props case; resolved options never mutate the caller array | 2, 47 |
| A native `required` attribute is emitted | `aria-required` only, as the R10 fields and the reference READMEs state | 6, 15, 23, 32, 34 |
| A picker keeps the legacy default `changeEvent` on multi-select | multi-select emits `onSelectionChange` with the full array and never the single-select change event | 16 |
| A folder input points `aria-describedby` at a missing id | described-by built only from rendered ids (validation error, handler error, helper) | 43 |
| A rejected file mutates the previous value or control value | validation failure sets the error only, marks the control dirty first | 25 |

## External behavior

All seven components are React function components bound to the R03 hooks through the R10 shared props and the
R10 label/error/input elements. `DecafSelect` has two branches (`native: true` custom combobox by default and
`native: false` Ionic `IonSelect`/`IonSelectOption`), `DecafMultiSelect` renders chips over the shared combobox
hook, `DecafMultiInput` renders rows inside `IonReorderGroup`/`IonReorder` with keyboard reorder, `DecafDatePicker`
and `DecafTimePicker` bind `flatpickr` in effects, `DecafFileInput` validates and previews one file, and
`DecafFolderInput` composes `DecafInputField`, `DecafButton` and `DecafIcon` with a folder tree driven by the
`listFolders`/`createFolder`/`pickFolder` handlers and the exported path helpers. `flatpickr` is added as a
runtime dependency (`^4.6.13`, same as for-angular); its stylesheet is imported by the date-picker story and
documented for consumers, while `date-picker.css` and `multi-input.css` are bundled into `lib/styles.css`.

## Shape

This reuses the R03 hooks (`useRgxField`, `useRgxSelectorField`, `RgxFormControl`, `RgxFormGroup`), the R10
`form-field-props.ts` helpers, the R10 `DecafLabel`/`DecafFieldError`/`DecafInputField` components, the R06 kit
(`DecafButton`, `DecafIcon`, `DecafImage`), the R08 `useRgxOverlayPanel`, the R09 modal helper (unchanged), the R05
Ionic overrides, `resolveAcceptAttribute`, `validateFileConstraints`, `InputComponentErrors`, `resolveHandler`,
`useRgxBase`, `useTranslate`, `mergeTheme` and the shipped catalogs; it duplicates none of them. The rules that
change an outcome (combobox state/keyboard/search/filter, interface resolution, row payload cleaning, flatpickr
parsing and formatting, file validation serialization, folder path parsing and request-token dropping) run in
pure helpers or hooks reachable by Jest without a browser, and every class map lives in a type-only theme module.

1. a consumer, story or engine node passes the for-angular input names plus `theme`, callbacks and `ref` to one of
   the seven components; the components map props into `useRgxField`/`useRgxSelectorField` (exists), resolve
   described-by ids with `resolveDescribedBy` (exists), merge themes with `mergeTheme` (exists) and resolve
   read-only, disabled and dark state (exists)
2. `DecafSelect` and `DecafMultiSelect` share `useRgxCombobox` (door 1) for open/active/search/highlight state,
   top-layer panel placement through `useRgxOverlayPanel` (exists) and keyboard handling; `DecafSelect` renders
   the combobox or `IonSelect`/`IonSelectOption` (door 4), `DecafMultiSelect` renders chips and toggles (door 5)
3. `DecafMultiInput` (door 6) renders rows in `IonReorderGroup`/`IonReorder`, composes `DecafButton` and
   `DecafIcon` (exists) and keeps the clean payload separate from the editing rows
4. `DecafDatePicker` and `DecafTimePicker` (doors 7, 8) bind `flatpickr` (door 12) in effects, commit ISO or `H:i`
   values, and ship `date-picker.css`/theme slots (door 3)
5. `DecafFileInput` (door 9) validates through `resolveAcceptAttribute`/`validateFileConstraints` (exists), reads
   with `FileReader` and composes `DecafImage`, `DecafButton` and `DecafIcon` (exists)
6. `DecafFolderInput` (doors 10, 11) resolves handlers through `resolveHandler` and the node registry (exists),
   runs the `paths.ts` helpers (door 10) and composes `DecafInputField`, `DecafButton`, `DecafIcon`, `DecafLabel`
   and `DecafFieldError` (exists)
7. `presentModal` (exists) is unchanged; the select `modal` pseudo-interface keeps its resolution and binds the
   Ionic select interface directly until R14 (Out of scope)
8. `registerDefaultComponents` (exists) registers the seven tags and the barrels (exists) export the components,
   themes and helpers (door 13); the ported CSS (door 3) reaches `lib/styles.css` through `scripts/bundle-styles.mjs`
   (exists) and `flatpickr` (door 12) is resolved from `package.json` (exists)

```mermaid
flowchart TD
    A["consumer, story or engine node (exists)"] -->|1| B["DecafSelect, DecafMultiSelect, DecafMultiInput, DecafDatePicker, DecafTimePicker, DecafFileInput, DecafFolderInput (doors 2, 4-11)"]
    B -->|1| C["useRgxField, useRgxSelectorField, form-field-props.ts, mergeTheme, useRgxBase (exists)"]
    B -->|2| D["useRgxCombobox (door 1)"]
    D -->|2| E["useRgxOverlayPanel (exists)"]
    D -->|2| F["IonSelect, IonSelectOption (exists, door 4)"]
    B -->|3| G["IonReorderGroup, IonReorder, DecafButton, DecafIcon (exists, door 6)"]
    B -->|4| H["flatpickr (door 12)"]
    B -->|5| I["resolveAcceptAttribute, validateFileConstraints, DecafImage, FileReader (exists, door 9)"]
    B -->|6| J["paths.ts, resolveHandler, node.handlers, DecafInputField, DecafLabel, DecafFieldError (exists, doors 10-11)"]
    K["registerDefaultComponents, components/index.ts (exists)"] -->|8| B
    L["date-picker.css, multi-input.css (door 3)"] -->|8| M["scripts/bundle-styles.mjs (exists)"]
    N["package.json flatpickr dependency (door 12)"] -->|8| H
    O["presentModal (exists, unchanged; R14 list modal deferred)"] -.->|7| B
```

**Changes underneath**

| Front | What changes |
| --- | --- |
| domain | "form elements" gains seven picker components: select (custom combobox or Ionic select), multi-select (chips and toggles), multi-input (repeatable rows with reorder), date/time pickers (flatpickr), file input (single file with preview and validation) and folder input (typed path with chooser and folder tree); the R10 field props helpers stay the shared vocabulary |
| shared types | R11 adds no member to `src/lib/shared/types.ts`; each picker folder exports its own props/theme/helper types (doors 2-11), and `SelectOption`/`SelectCompareFn` stay in `useRgxSelectorField` (R03) |
| stored data | nothing to migrate - the components render props and in-memory form controls; no persisted schema, storage key or repository record changes |
| readers | `src/lib/components/index.ts`, `src/lib/components/register-defaults.ts`, `tests/unit/surface.spec.ts`, `tests/unit/rendering.spec.tsx` read the new names; `package.json`/`package-lock.json` carry `flatpickr`; `src/lib/public-apis.ts` keeps re-exporting the barrels; `tests/unit/components/form-elements-pickers-theme-parity.spec.ts` and `form-elements-pickers-contract.spec.tsx` read the folders and the reference |
| shared code | new folders under `src/lib/components/form-elements/{select,multi-select,multi-input,date-picker,time-picker,file-input,folder-input}/` (doors 2-12); new `select/select-combobox.ts` (door 1); new `folder-input/paths.ts` (door 10); new `date-picker.css` and `multi-input.css` (door 3); `form-field-props.ts`, `label`, `error-message`, `input-field` and the R03 hooks are consumed unchanged |

Data: none - the components render props and in-memory controls; no stored entity, schema or browser key is written.

```mermaid
stateDiagram-v2
    [*] --> Closed
    Closed --> Loading : toggle chevron opened (listFolders called)
    Loading --> Listed : listing resolves
    Loading --> Failed : listing rejects
    Failed --> Loading : Retry
    Listed --> Loading : enter folder / crumb / up
    Listed --> Creating : New folder
    Creating --> Listed : createFolder resolves (listing reloaded)
    Creating --> Listed : Cancel
    Listed --> Closed : choose row / Use this folder / Escape
    Failed --> Closed : Escape
```

## Surface

None - the seven components, their themes, the path helpers, `pickFolderFromBrowser`, the handler constants and
the select combobox hook are package exports; their prop and module contracts are the `Landing` doors and the
`Criteria` sections.

## Landing

| One-way door | Literal shape | Alternative rejected |
| --- | --- | --- |
| 1. Shared combobox hook and select vocabulary | `src/lib/components/form-elements/select/select-combobox.ts` exports `useRgxCombobox(options: IRgxComboboxOptions): IRgxCombobox` with `IRgxComboboxOptions` (`inputId`, `disabled?`, `readonly?`, `options`, `labelOf(option): string`, `compareValues(a, b)`, `initialActiveIndex(): number`, `onOpen?()`, `onDismiss?()`) and `IRgxCombobox` (`isOpen`, `activeIndex`, `searchTerm`, `searchable`, `visibleOptions`, `comboboxRef`, `panelRef`, `activeOptionId`, `listboxId`, `toggleDropdown()`, `moveActive(delta)`, `setActive(index)`, `handleTriggerEnter(event)`, `handleTriggerArrow(event, delta)`, `handleEscape()`, `handleTab()`, `handleFocusOut(event)`, `handleSearch(event)`, `selectActive(): unknown`); `visibleOptions` filters `options` case-insensitively on `labelOf` and equals `options` while the trimmed term is empty; `searchable` is `options.length > SELECT_SEARCH_THRESHOLD` (6, exported from `select/theme.ts`); opening sets the active index from `initialActiveIndex()`, closing clears `searchTerm`; `panelRef` is `useRgxOverlayPanel({ open: isOpen, anchor: comboboxRef, align: "auto", placement: "auto", matchWidth: false })`; `activeOptionId` is `${inputId}-option-${activeIndex}` and `listboxId` is `${inputId}-listbox`; `handleEscape` closes the panel and refocuses the trigger; `handleFocusOut` closes only when `relatedTarget` is outside the wrapper; a disabled or readonly control never opens | Duplicating the combobox state, keyboard model, search and top-layer wiring in `DecafSelect` and `DecafMultiSelect` (two copies drift; the reference shares them through the `DcfSelectComponent` inheritance that React function components do not have) or building a generic kit listbox primitive (new primitive outside the analog and R11 ownership) |
| 2. Component folders, React names, tags, files, outputs, ref handles and `onListenEvent` forwarding | `select/{DecafSelect.tsx,theme.ts,select-combobox.ts,README.md,DecafSelect.stories.tsx}`, `multi-select/{DecafMultiSelect.tsx,theme.ts,README.md,DecafMultiSelect.stories.tsx}`, `multi-input/{DecafMultiInput.tsx,theme.ts,multi-input.css,README.md,DecafMultiInput.stories.tsx}`, `date-picker/{DecafDatePicker.tsx,theme.ts,date-picker.css,README.md,DecafDatePicker.stories.tsx}`, `time-picker/{DecafTimePicker.tsx,theme.ts,README.md,DecafTimePicker.stories.tsx}`, `file-input/{DecafFileInput.tsx,theme.ts,README.md,DecafFileInput.stories.tsx}`, `folder-input/{DecafFolderInput.tsx,theme.ts,paths.ts,README.md,DecafFolderInput.stories.tsx}`; tags `ngx-decaf-select` (`DecafSelect`), `ngx-decaf-multi-select` (`DecafMultiSelect`), `ngx-decaf-multi-input` (`DecafMultiInput`), `ngx-decaf-date-picker` (`DecafDatePicker`), `ngx-decaf-time-picker` (`DecafTimePicker`), `ngx-decaf-file-input` (`DecafFileInput`), `ngx-decaf-folder-input` (`DecafFolderInput`); every component is a function component (no `forwardRef`), accepts `theme?: ThemeOverride<I<Name>Theme>`, `className`, `locale`, `uid`, `enableDarkMode`; outputs map to `on<Name>` callbacks (`changeEvent` -> `onChange`, `openEvent` -> `onOpen`, `cancelEvent` -> `onCancel`, `dismissEvent` -> `onDismiss`, `blurEvent` -> `onBlur`, `focusEvent` -> `onFocus`, `inputEvent` -> `onInput`, `selectionChangeEvent` -> `onSelectionChange`, `dateChangeEvent` -> `onDateChange`, `timeChangeEvent` -> `onTimeChange`, `folderChosenEvent` -> `onFolderChosen`) and model writes to `on<Prop>Change` (`value` -> `onValueChange`, `selected` -> `onSelectedChange`); every component accepts `onListenEvent?: (event: unknown) => void` and forwards each output as `{ name: "<outputEventName>", component: "<ComponentName>", ...detail }`; `DecafSelect` and `DecafMultiSelect` expose the React 19 `ref` handle `DecafSelectHandle { open(event?): Promise<unknown>; close(): Promise<void>; toggleDropdown(): void }`; specs live at `tests/unit/components/{select,multi-select,multi-input,date-picker,time-picker,file-input,folder-input}.spec.tsx`, `folder-paths.spec.ts`, `form-elements-pickers-contract.spec.tsx` and `form-elements-pickers-theme-parity.spec.ts` | Keeping the `Dcf<Name>Component` names (AD-015), old `Rgx*` aliases (W6), Angular `@Output`/`EventEmitter` shapes (POLICY E8), class inheritance between select and multi-select (React function components) or exposing Angular template methods as class APIs (ref handle instead) |
| 3. Themes, unions, constants and ported stylesheets | `select/theme.ts` (`ISelectTheme`, `selectTheme`, `SELECT_SEARCH_THRESHOLD = 6`), `multi-select/theme.ts` (`IMultiSelectTheme`, `multiSelectTheme`; nested `trigger` state record plus the selected/unselected/option/hint slots; reference `selectTheme` strings expanded inline), `multi-input/theme.ts` (`IMultiInputTheme`, `IMultiInputRowStates`, `multiInputTheme` with `rowStates` and `maxMessage` maps expanded inline), `date-picker/theme.ts` (`IDatePickerTheme`, `datePickerTheme`), `time-picker/theme.ts` (`ITimePickerTheme`, `timePickerTheme`), `file-input/theme.ts` (`IFileInputTheme`, `fileInputTheme`, disabled classes expanded inline), `folder-input/theme.ts` (`IFolderInputTheme`, `folderInputTheme`, `FOLDER_INPUT_ICON_SIZE = 'calc(var(--dcf-control-height)*1/2)'`); every theme module has only `import type` lines; `date-picker.css` carries `.flatpickr-wrapper { width: 100%; }` (adapted from the reference `:host ::ng-deep` rule); `multi-input.css` carries `ion-reorder::part(icon) { display: none; }`; the date-picker story imports `flatpickr/dist/flatpickr.min.css` and the README documents the consumer import; no other R11 component has a stylesheet | Importing `selectTheme` or shared constants into a theme module (C3 type-only), keeping `:host`/SCSS (plain CSS is bundled by path), copying flatpickr's vendor CSS into the repository, or relying on the reference `angular.json` styles entry (React consumers own their CSS imports) |
| 4. Select contract | `DecafSelect` accepts `IFormSelectorFieldBaseProps` plus `theme?: ThemeOverride<ISelectTheme>`, `native?: boolean` (default `true`), `controlled?: boolean` (default `false`), `interface?: SelectInterface` (default `"popover"`), `interfaceOptions?: unknown` (default `{}`), `cancelText?: string` (default `"Cancel"`), `okText?: string` (default `"OK"`), `selectedText?: string \| null`, `ref?: React.Ref<DecafSelectHandle>`; its pure `resolveSelectInterface(requested, count)` returns `"modal"` when `count > 10 && requested === "popover"`, `"popover"` when `count <= 1`, else `requested`; native branch: `role="combobox"` trigger with `aria-haspopup="listbox"`, `aria-expanded`, `aria-controls` only while open, `aria-labelledby` (`${inputId}-label` when labelled) else `aria-label` placeholder or translated `common.select`, `aria-required` only while `required`, `aria-disabled`, `aria-invalid`, `aria-describedby` from `resolveDescribedBy`, `aria-activedescendant` only while open and not searchable, `tabIndex -1` while disabled; trigger text = selected option translated when `translatable` (matched by `compareValues`) else placeholder; chevron `DecafIcon` `chevron-down` `aria-hidden` with `chevronIcon`/`chevronOpen`; panel (`dropdown` + `dropdownGap`) with the search box only when `searchable` (`aria-label` `component.select.search`, focused on open), `role="listbox"` list with `role="option"` rows (`id` `${inputId}-option-${index}`, `aria-selected` by `compareValues`, `aria-disabled`, selected/unselected/active/disabled slots, check `DecafIcon` when selected), empty `role="status"` row `component.select.no_results`; selection writes value/onValueChange and the active control (`setValue`, `markAsDirty`) unless `controlled`, emits `onChange { value: originalValue, event }` and closes/refocuses the trigger; disabled options skipped; `controlled` emits the requested value while displaying the host value; zero value matches nothing and stays placeholder; clear strip (`clearButton` at start with `component.select.clear` and `DecafIcon` `x`) renders while `!disableClear && (clearInput \|\| (!required && shownValue)) && shownValue && !disabled && !readonly` and clears value to `undefined` and the control to `null` (also the group control when not forwarded) marking dirty; READ/DELETE/`readonly` renders only `readonlyGroup` + `readonlyText` (matched label translated when `translatable && hasSelectedOption`, else raw matched label or value or `"-"`); native=false branch renders `IonSelect` (`ionicTrigger` + `dcf-select-clearable` while clear shows + `dcf-select-error`/`dcf-select-success`/`dcf-select-disabled`, `aria-required`, `aria-invalid`, `aria-describedby`, `interface` = resolved interface (Ionic 9 includes `"modal"`), `interfaceOptions` with `cssClass: "dcf-select-popover"` injected under caller options, `value`, translated `placeholder`, `disabled`, `cancelText`, `okText`, `selectedText`, `name`), `IonSelectOption` per resolved option (`value`, `disabled`, translated text), overlay chevron and clear strip; `onIonChange` writes value/control (unless `controlled`) and emits `onChange`; `onIonFocus`/`onIonBlur` emit `onFocus`/`onBlur`; `onIonDismiss` closes the open state; `DecafSelectHandle` delegates `open`/`close` to the ion element when present else toggles the panel, and `close` emits `onDismiss` once; the `parseSelectLabel` shadow-DOM rewrite is not ported | Rendering a native `<select>`, hiding non-selected options or intercepting the `modal` interface now (needs R14's list; Out of scope), using the legacy Angular inheritance, or dropping the `controlled` mirror |
| 5. Multi-select contract | `DecafMultiSelect` accepts `IFormSelectorFieldBaseProps` plus `theme?: ThemeOverride<IMultiSelectTheme>`, `selected?: (string \| number)[]` (default `[]`), `onSelectedChange?`, `onSelectionChange?`, `onOpen?`, `onDismiss?`, `ref?: React.Ref<DecafSelectHandle>`; internal `selectedOptions` state initializes from `selected` (else the array `value`) and resyncs when the prop changes; `selectedValuesText` maps selected values to translated (`translatable`) or raw option labels omitting unknown/empty entries; `handleSelect` toggles membership and `removeOption` removes one; both write `selectedOptions`, `selected`/`onSelectedChange`, `value`/`onValueChange`, the bound control (`setValue`, `markAsDirty`) and emit `onSelectionChange(next)` (never the single-select change event); editable branch renders label (with required mark), `row`, `dropdownWrap` raised to `z-30` while open, `role="combobox"` trigger (`aria-expanded`, `aria-controls`, `aria-labelledby`, `aria-invalid` while error, `aria-required` only while required, `aria-describedby` from `resolveDescribedBy`, `aria-activedescendant` only while open and not searchable, `tabIndex -1` while disabled, trigger state classes `trigger.base` + disabled/error/default + `triggerWrap` + `className`), `chipsWrap` with one chip per selected text (`chip`, `chipText`, remove `role="button"` focusable with `tabIndex 0`, `aria-label` `component.multi_select.remove_option` with `{ option }`, Enter/Space/click removing and stopping propagation, `chipRemove` + `chipRemoveIcon` + `dcf-touch-target-hit`, hidden while disabled/readonly), or the placeholder (`placeholder` + `placeholderDisabled` while disabled, default key `common.select`), the chevron toggle button (`chevronButton`, `aria-label` `component.multi_select.toggle_options`, `aria-expanded`); panel (`dropdown`, `dropdownInner`, search above 6 options, `role="listbox"` with `aria-multiselectable="true"` and `role="option"` rows with `aria-selected`, selected/unselected accent + check glyph `optionCheck`, no-results row), selection never closes the panel, focusout closes only outside the wrapper, Escape closes and refocuses; READ/DELETE/`readonly` renders `readonlyGroup`, label, `readonlyChipsRow` with `chipStatic` spans or `readonlyEmpty` `"-"`, no dropdown; standalone error only while `error && !inCrudField`, hint per `hint` slot, described-by order from `resolveDescribedBy` | Exposing the unused inherited select interface props (`interface`, `interfaceOptions`, `cancelText`, `okText`, `selectedText`, `onCancel`) on multi-select (the custom panel never uses them; listed in Differences), emitting the single-select `changeEvent`, closing the panel on select, or replacing chips with a text summary |
| 6. Multi-input contract | `DecafMultiInput` accepts `IFormFieldBaseProps` plus `theme?: ThemeOverride<IMultiInputTheme>`, `maxItems?: number`, `ordenable?: boolean` (default `true`), with `name` default `"MultiInputComponent"`, `locale` default `"component.multi_input"`, `type` default `"text"`; internal `rows` editing state starts `[""]`, external `value` writes rebuild rows only when the clean projections differ (`clean(rows)` vs `clean(toItems(value))`); `toItems` maps arrays entry-wise to strings, scalars to one row, empty to `[""]`; `payload()` drops null/undefined/blank rows and parses numbers when `type === "number"`; editable branch renders label (with required mark), `component`, `rowsList` + `IonReorderGroup` (`reorderGroup` classes, `disabled={!ordenable \|\| isDisabled}`, `onIonReorderEnd` applies `{ from, to }` and calls `detail.complete(false)`, no-op with `from === to`), one row per editing row (`row` + `rowStateClasses` disabled/error/success/default), each row: borderless input (`rowInput`, `type`, `id` only on row 0, `value`, translated placeholder, `maxlength`, `pattern`, `autocomplete`, `inputmode`, `spellcheck`, `disabled`, `aria-label` from `rowAriaLabel(index)` = translated label + 1-based position or `locale` + `.row_label` with `{ "0": index + 1 }`, `aria-required` only on row 0 while required, `aria-invalid`, `aria-describedby` from `resolveDescribedBy`), remove `DecafIcon` (`ti-trash`, `button`, size 16, `className` `removeButton`, `ariaLabel` `locale.remove`) while `rows.length > 1 && !isDisabled`, `IonReorder` handle (`dragHandle`) holding `DecafIcon` (`switch-vertical`, `button`, size 16, `dragHandleButton`, `disabled={rows.length < 2}`, `ariaLabel` `locale.reorder`, ArrowUp/ArrowDown keyboard reorder through the same reorder path, focus moved to the landed handle) while `ordenable && !isDisabled`; typing patches the row, writes the clean payload to value/onValueChange and the bound control (if any), emits `onInput { value: rawRow, event }`; blur emits `onChange { value: payload }` and `onBlur`; Enter on a row input is prevented; add button (`DecafButton` small/light/primary, `addButton`, `ti-code-plus` icon, text `locale.add_first` while `readValues` empty else `locale.add`) renders only while `canAdd` (`!isDisabled && (!maxItems \|\| rows.length < maxItems)`); `maxItems` message renders `locale.max_items` (pending palette) below the cap or `locale.max_items_reached` (reached palette) at the cap with `{ "0": maxItems }`; removing the last row resets to `[""]`; structural mutations emit `onChange { value: payload }`; read branch (`READ`/`DELETE`/`readonly`) renders `readonlyGroup`, label, one `readonlyText` per `readValues` entry or `"-"` when empty; error only while `error && !inCrudField`, hint per `hint` slot, described-by from `resolveDescribedBy`; it never participates in FormArray machinery | Using the base `multiple`/FormArray coordination (the value contract is the flat model), comparing raw row arrays on external writes (a trailing typed row would vanish), or adding a native reorder list without Ionic (POLICY I3 names reorder/reorder group) |
| 7. Date-picker contract | `DecafDatePicker` accepts `IFormFieldBaseProps` plus `theme?: ThemeOverride<IDatePickerTheme>`, `mode?: "single" \| "multiple" \| "range" \| "time"` (default `"single"`), `defaultDate?: string \| Date \| string[] \| Date[]`, `onDateChange?: (detail: { selectedDates: Date[]; dateStr: string; instance: flatpickr.Instance }) => void`; its effect lazily imports `flatpickr` (dynamic `import("flatpickr")`, never loaded during server render) and initializes `flatpickr(input, { mode, static: true, monthSelectorType: "static", dateFormat: "Y-m-d", altInput: true, altFormat, allowInput: true, locale, defaultDate: defaultDate \|\| value, onChange, onReady, onClose })` with `altFormat` `"m/d/Y"` for English and `"d/m/Y"` with the dynamically imported Portuguese locale for `pt`/`pt-*`, re-applied on language change, and destroys the instance on cleanup; a pending typed value keeps invalid text visible (flatpickr restore on close and Enter blocked when unparsable) and a valid typed date commits on Enter or blur; a committed value is ISO `Y-m-d` written to value/onValueChange and the bound control (`setValue`, `markAsDirty`), emits `onChange { value: dateStr }` and `onDateChange { selectedDates, dateStr, instance }`; the visible alt input mirrors `id`, translated placeholder, `disabled`, `readOnly`, `aria-required` only while required (never native `required`), `aria-invalid`, `aria-describedby` from `resolveDescribedBy`, `aria-label`/`aria-labelledby`, the `control` class and `controlClearable` while the clear shows; clear strip (`clearButton`, `component.date_picker.clear`, `DecafIcon` `x`) while `!disableClear && (clearInput \|\| (!required && !!value)) && !!value && !isDisabled && !readonly` calls the hook clear and `instance.clear()`; editable branch renders label with required mark, `group.form`/`group.standalone`, `inputWrap` with the native input, clear strip, `iconWrap` + `DecafIcon` `calendar`, standalone error and hint; read branch renders `readonlyGroup` + `readonlyText` with `value \|\| "-"` and no input/flatpickr; error only while `error && !inCrudField` | Native `<input type="date">` (loses range/multiple/time modes, localized alt format and typed invalid-text rules), `react-day-picker` re-implementation (Fork A rejected), or forcing the native `required` attribute (the reference spec line conflicts with its README and the sibling fields; reported in the row report) |
| 8. Time-picker contract | `DecafTimePicker` accepts `IFormFieldBaseProps` plus `theme?: ThemeOverride<ITimePickerTheme>`, `defaultTime?: string \| Date`, `onTimeChange?: (time: string) => void`; its effect lazily imports `flatpickr` (dynamic `import("flatpickr")`, never loaded during server render) and initializes `flatpickr(input, { enableTime: true, noCalendar: true, dateFormat: "H:i", time_24hr: false, minuteIncrement: 1, defaultDate: defaultTime \|\| value, onChange })`, destroying the instance on cleanup; `defaultTime` is read only at initialization; a selection writes the `H:i` string to value/onValueChange and the bound control (`setValue`, `markAsDirty`), emits `onChange { value: dateStr }` and `onTimeChange(dateStr)`; clear strip (`component.time_picker.clear`) clears the hook value and calls `instance.clear()`; editable branch renders label with required mark, `group.form`/`group.standalone`, `inputWrap` with the native input (`aria-required` only while required, `aria-invalid`, `aria-describedby`, `control` + `controlClearable` while clear shows), clear strip, `iconWrap` + `DecafIcon` `clock`, standalone error and hint; read branch renders `readonlyGroup` + `readonlyText` with `value \|\| "-"` | A custom time listbox (the reference uses flatpickr `noCalendar`; the vendor is already added for date-picker), or 12-hour AM/PM suffixes in the emitted value (`dateFormat: "H:i"` emits 24-hour `HH:mm` regardless of the picker UI) |
| 9. File-input contract | `DecafFileInput` accepts `IFormFieldBaseProps` plus `theme?: ThemeOverride<IFileInputTheme>`, `accept?: string \| string[]`, `valueType?: "base64" \| "files"` (default `"base64"`), `maxFileSize?: number` (MB, default `1`, converted once to bytes internally without mutating props), `selectionPreview?: boolean` (default `true`); bound control is followed through its snapshot/subscription (`value`, `disabled`, reset); `current` is the control value when a control is bound else `value`; `chosen = selectionPreview && !multiple && !isEmptyFile(current)` where empty is null/undefined/`""`/empty FileList/empty array; `readView` is READ/DELETE/`readonly`; `readFile` is non-empty and (not a string or a `data:` string); `thumbnailSrc` is `data:image/*;base64` only; `previewName` is the picked file name tied to the value it produced, else the last URL/path segment decoded, else the first `File.name`, else null (fallback translated `component.file_input.selected_file`); `handleChange` validates with `validateFileConstraints(file, accept, bytes)`; on failure it marks the control dirty first, sets `{ [not_allowed \| max_size]: "component.file_upload.errors.<key>\|<argument>" }` (MB limit for `max_size`, extension after the last dot or whole name for `not_allowed`) and leaves value/control unchanged; on success `base64` reads a data URL via `FileReader` (error logs and resolves `undefined`) and writes value/control/emitted value to the data URL, `files` writes the `FileList` to the control while value and emitted value carry `file.name`; emits `onChange { value, event }` and `onBlur` (blur marks control touched); editable branch renders label (`for` omitted while chosen), `group`, `inputWrap` with either the native `<input type="file">` (`id`, `name`, `accept`, `multiple`, `disabled` from prop or control, `aria-required` only while required (never native `required`), `aria-invalid`, `aria-describedby`, `input` + `inputDefault`/`inputDisabled` + `className`) or the preview row (`role="group"`, `aria-label` label translated when labelled, `aria-describedby` when not read view, `previewRow`, `DecafImage` `previewThumb` with alt `""` for the thumbnail else `DecafIcon` `ti-file-text`, `previewName`, Remove `DecafButton` outline/light/small in the read-independent chosen state only, `previewRemove`/`previewRemoveButton`, disabled while `isDisabled`, `ariaLabel` `component.file_input.remove_named` with `{ name }`, text `component.file_upload.buttons.remove`), standalone error and hint, and one polite `role="status"` live region always in the DOM announcing `component.file_input.chosen` `{ name }` and `component.file_input.removed`; focus moves to Remove after a user choice and to the input after Remove, never on preset/code writes; Remove clears value/control to `undefined` after dirty, emits `{ value: undefined, event }`; read branch renders `readonlyGroup`, label (no `for`), the shared file row (no Remove, no input, no focus move) for a data URL or file object, else `readonlyText` with `current \|\| "-"`; the native input never binds `formControlName`/`value` | Binding a native file input through a control value writer (the DOM only accepts `""` there; reference gotcha), merging `files` mode value and control (name vs FileList diverge intentionally), or changing the surface to a drag-drop grid (that is `file-upload`, R13) |
| 10. Folder path helpers | `src/lib/components/form-elements/folder-input/paths.ts` exports `FolderStep { label: string; path: string }`, `folderRoot(path)` (`/` for POSIX, `\\`+drive root `C:\` for `^[A-Za-z]:(?=[\\/]\|$)`, `\\\\server\\share\\` for UNC, `""` for relative), `folderSeparator(path)` (`\` for a Windows root, `/` otherwise), `normalizeFolderPath(path)` (canonical separators for the path kind, no trailing separator except at a root, collapsed repeats, relative paths keep their segments without leading/trailing slash, `""` stays `""`), `isRootFolder(path)` (no parts), `childFolder(parent, name)` (separator of the parent), `parentFolder(path)` (`string \| null`, `null` at a root or relative path), `folderName(path)` (last segment, or the root itself when no part), `folderSteps(path)` (`FolderStep[]` from the root or relative start, folder itself last), `isInsideFolder(path, root)` (true for equal or nested paths, Windows comparisons case-insensitive, POSIX case-sensitive, false for empty) | Reimplementing path parsing inside the component, using only POSIX separators, or calling the server/browser for path math (nothing here decides access; the server does) |
| 11. Folder-input contract | `src/lib/components/form-elements/folder-input/DecafFolderInput.tsx` exports `FOLDER_INPUT_LIST_FOLDERS_HANDLER = "listFolders"`, `FOLDER_INPUT_CREATE_FOLDER_HANDLER = "createFolder"`, `FOLDER_INPUT_PICK_FOLDER_HANDLER = "pickFolder"`, `pickFolderFromBrowser(value?)`, `IFolderInputEntry { name, path, badge?, icon? }`, `IFolderInputListing { path, folders, parent?, truncated? }`, `IFolderInputFolder { name, path?, handle? }`, `FolderInputPickAnswer`, `FolderInputListFoldersHandler`, `FolderInputCreateFolderHandler`, `FolderInputPickFolderHandler`; `DecafFolderInput` accepts `IFormFieldBaseProps` plus `theme?: ThemeOverride<IFolderInputTheme>`, `browse?: boolean` (default `true`), `startPath?`, `rootPath?`, `newFolder?: boolean` (default `true`), `handlers?: Record<string, HandlerLike>`, `onFolderChosen?`; handlers resolve through `resolveHandler(key, value)` and fall back to `node.handlers.get(key)`; `pickFolder` falls back to `pickFolderFromBrowser` (`window.showDirectoryPicker` only, `AbortError` = cancel, unavailable = `null`, returns `{ name, handle }`); tree opens with `startPath` else typed text else handler default; `listFolders(path?)` normalizes the answer path (`answer.path \|\| path \|\| ""`), derived parent, entries (missing path derived with `childFolder`), `truncated`, and drops stale answers with request tokens (also on close/unmount); crumb steps are cut at `rootPath` when inside it, `upTarget` derives the parent (clamped to `rootPath`, `null` at root/loading/outside root), `canUse` requires a listed path and no loading/failure; choosing writes `folder.path ?? folder.name` to value/onValueChange and the active control (`setValue`, `markAsDirty`), emits `onChange { value: path }` and `onFolderChosen(folder)`, closes the tree, announces `component.folder_input.chosen { name }` and refocuses the input; inline New folder row (`newFolder && createFolder && listedPath`) uses a small `DecafInputField` labelled `component.folder_input.new_folder_name`, Create disabled while busy/blank, Enter creates, success announces `component.folder_input.created { name }` and reloads the parent listing, failure keeps the name and shows the message, Cancel refocuses New folder; handler errors show verbatim in a `role="alert"` `p` with `handlerErrorDomId` and clear on the next action; list failure shows the message + Retry in the panel; `pickFolder` failure shows the message, cancel is a no-op; keyboard model: ArrowUp/ArrowDown between row name buttons with wrap, Home/End, Enter chooses, ArrowRight enters, ArrowLeft goes up, Escape closes and returns focus to the chevron, keys inside text inputs ignored; focus moves to the first row (or Use this folder) after a listing, to Retry after failure, to the field after choosing; empty state `component.folder_input.empty`, loading skeleton rows with `aria-busy`, truncated note `component.folder_input.truncated { count }`, live status region; read branch (`READ`/`DELETE`/`readonly`) renders `readonlyGroup` + `readonlyText` with `text \|\| "-"`; editable branch composes `DecafInputField` (no duplicate validation alert; label outside or sr-only `component.folder_input.field`, `controlClasses` reserving `controlPick` and `controlOneAction`), the `pickHost`/`pickButton` folder strip (DecafButton `unstyled`, `folder-open` icon, `ariaLabel` `component.folder_input.pick`) only while `browse && pickHandler`, the `actions`/`actionHost`/`actionButton` chevron (`chevron-down`, `ariaLabel` `component.folder_input.browse`, `ariaExpanded`, `ariaControls` panelId only while open) only while `browse && listHandler`, `panelId = ${uid}-folder-panel`, `newFolderInputId = ${uid}-new-folder`, `handlerErrorDomId = ${fieldDomId}-folder-error`; described-by lists the validation error id (while error && (inCrudField \|\| formControl)), the handler error id (while set) and the helper id last; outputs: typing `onInput { value, event }`, commit `onChange { value, event }`, blur marks touched + `onBlur`, `onFocus`, `onFolderChosen`; every output forwards through `onListenEvent` as `{ name, component: "DecafFolderInput", ...detail }` | Adding a new input-field API to suppress its error or rendering a raw `<input>` (Fork D rejected), reading handlers only from the prop without the node fallback (Fork C rejected), or putting folder logic in the engine/service layer (Fork C-P3 rejected) |
| 12. Date/time picker dependency | `package.json` adds `"flatpickr": "^4.6.13"` to `dependencies` (same package and range as for-angular) and no other package; `package-lock.json` changes only through `npm run do-install` (never hand-edited); no install in R11 adds anything to `peerDependencies`; `flatpickr` and `flatpickr/dist/l10n/pt` are loaded lazily from effects (never at module load, so server render without `window` stays safe; POLICY P2 heavy-vendor rule) and `flatpickr/dist/flatpickr.min.css` is imported by the date-picker story and documented for consumers | Native inputs or `react-day-picker` (Fork A rejected: lose modes, localized alt format, typed invalid-text rules and the `instance` payload), a pinned exact version or a peer dependency (the reference declares it as a runtime dependency; tests and consumers both need it), or vendoring flatpickr CSS in the repository |
| 13. Registration, barrels and root surface | `src/lib/components/register-defaults.ts` registers exactly the seven R11 tags; `src/lib/components/index.ts` exports `DecafSelect`, `DecafMultiSelect`, `DecafMultiInput`, `DecafDatePicker`, `DecafTimePicker`, `DecafFileInput`, `DecafFolderInput`, every theme constant and interface, the select combobox hook/types, the folder constants, `pickFolderFromBrowser`, the path helpers and the folder types; `src/lib/public-apis.ts` keeps re-exporting the barrels and `src/lib/shared/types.ts`; no legacy alias for these pickers exists (W6) | Exporting only from folder barrels, a separate entry export, or aliases for old names |

- Nothing else in this change is hard to reverse (components, themes, helpers, CSS and specs are plain source; theme
  constants are data).

## Criteria

### S1: shared combobox, select and multi-select (P1)

The single and multi selectors render their branches, keyboard/search/overlay contracts and events.

**Acceptance Criteria**

1. The `select` folder SHALL contain `DecafSelect.tsx`, `theme.ts`, `select-combobox.ts`, `README.md` and
   `DecafSelect.stories.tsx`; `theme.ts` SHALL export `ISelectTheme`, `selectTheme` and
   `SELECT_SEARCH_THRESHOLD = 6` with every slot of door 3, and `select-combobox.ts` SHALL export
   `useRgxCombobox` with every state field and handler of door 1.
2. WHEN `useRgxCombobox` is given options and a rendered-text label function THEN it SHALL compute `visibleOptions`
   case-insensitively on the rendered text (translated when `translatable`, raw otherwise), make `searchable` true
   only when the option count is strictly greater than 6, return the full list while the trimmed term is empty,
   reset `searchTerm` on close, start `activeIndex` from `initialActiveIndex` (selected option or first), and
   expose `activeOptionId` `${inputId}-option-${activeIndex}` and `listboxId` `${inputId}-listbox`.
3. WHEN the combobox keyboard model receives events THEN it SHALL open a closed panel on Enter, Space and
   ArrowDown, move the active option with ArrowUp/ArrowDown wrap-around, jump with Home/End, return the active
   option on Enter so the caller selects it once through the click path, close on Escape and refocus the trigger,
   close on Tab without trapping focus, and close on focusout only when focus leaves the wrapper; disabled or
   readonly controls SHALL never open.
4. WHEN the panel opens THEN `useRgxCombobox` SHALL promote it through `useRgxOverlayPanel` with align `auto`,
   placement `auto` and `matchWidth: false`, keep the absolute panel classes as the no-Popover-API fallback, and
   focus the search box when `searchable` is true.
5. The `DecafSelect` component SHALL accept `IFormSelectorFieldBaseProps` plus `theme`, `native` (`true`), `controlled`
   (`false`), `interface` (`"popover"`), `interfaceOptions` (`{}`), `cancelText` (`"Cancel"`), `okText` (`"OK"`),
   `selectedText`, `ref` (`DecafSelectHandle`) and the callbacks `onOpen`, `onCancel`, `onDismiss`, `onBlur`,
   `onFocus`, `onListenEvent`; every other `IFormFieldBaseProps` key SHALL keep its door 1 default.
6. WHILE `DecafSelect` renders the default `native` branch THEN it SHALL render the label (with required mark),
   the `row`/`formRow` wrapper chosen by `resolvedFormGroup`, the `role="combobox"` trigger at `id=inputId` with
   `aria-haspopup="listbox"`, `aria-expanded`, `aria-controls` only while open, `aria-labelledby`
   `${inputId}-label` when labelled else `aria-label` placeholder or translated `common.select`,
   `aria-required` only while `required`, `aria-disabled` while disabled, `aria-invalid` while error,
   `aria-describedby` from `resolveDescribedBy`, `aria-activedescendant` only while open and not searchable,
   `tabIndex` `-1` while disabled, the selected option text (translated when `translatable`) or the placeholder,
   the `DecafIcon` `chevron-down` (`aria-hidden`) with `chevronIcon`/`chevronOpen`, and never a native `<select>`.
7. WHEN the panel is open THEN `DecafSelect` SHALL render the search box only when `searchable` with
   `aria-label` `component.select.search`, the `role="listbox"` list with `role="option"` rows carrying `id`
   `${inputId}-option-${index}`, `aria-selected` by `compareValues`, `aria-disabled` for disabled options, the
   selected/unselected/active/disabled slots, the translated or raw option text, the check `DecafIcon` for the
   selected row, and the `role="status"` row `component.select.no_results` when nothing matches.
8. WHEN a user selects an enabled option THEN `DecafSelect` SHALL write value/onValueChange and the bound control
   (direct or group control at `path || name`, `setValue`, `markAsDirty`) unless `controlled`, emit `onChange`
   with the option's original value `{ value, event }` and forward `changeEvent` through `onListenEvent`, close
   the panel and refocus the trigger; disabled options SHALL be ignored; in `controlled` mode it SHALL emit the
   requested value while displaying the host value until the host changes it.
9. WHEN the selector opens, closes, cancels or dismisses THEN `DecafSelect` SHALL emit `onOpen`/`onDismiss` on
   panel toggle, `onCancel`/`onDismiss` from the Ionic cancel/dismiss events, and its `DecafSelectHandle` SHALL
   expose `open(event?)`, `close()` and `toggleDropdown()`, delegating to the ion element when present and
   otherwise toggling the panel, with `close()` emitting `onDismiss` once.
10. WHEN the clear rule matches THEN `DecafSelect` SHALL render a clear strip, and otherwise render none: the rule is
    `!disableClear`, `clearInput` or `(!required && shownValue)`, a shown value, not disabled, not readonly; the strip is
    a `type="button"` button with `aria-label`
    `component.select.clear` and `DecafIcon` `x` at the start with the `clearButton` slot, pad the trigger with
    `triggerClearable` only while it shows, and on click clear value to `undefined` and the bound control to
    `null` (including the group control when no control is forwarded) marking it dirty; otherwise (required
    without `clearInput`, `disableClear`, disabled, readonly or empty) it SHALL render no clear button.
11. WHILE `operation` is `read` or `delete` or `readonly` is true THEN `DecafSelect` SHALL render only the
    `readonlyGroup` label (no required mark) and `readonlyText` with the matched option label translated when
    `translatable && hasSelectedOption` else the raw matched label or value or `"-"`, and no combobox or ion
    control.
12. WHEN `native` is false THEN `DecafSelect` SHALL render `IonSelect` with the `ionicTrigger` classes,
    `dcf-select-clearable` while the clear shows, `dcf-select-error`/`dcf-select-success`/`dcf-select-disabled`,
    `aria-required`, `aria-invalid`, `aria-describedby`, the resolved interface, `interfaceOptions` with
    `cssClass: "dcf-select-popover"` injected under the caller options, `value`, translated `placeholder`,
    `disabled`, `cancelText`, `okText`, `selectedText` and `name`, one `IonSelectOption` per resolved option with
    its value, disabled flag and translated text, the overlay chevron and the clear strip; `onIonChange` SHALL
    write value/control (unless `controlled`) and emit `onChange`; `onIonFocus`/`onIonBlur` SHALL emit
    `onFocus`/`onBlur` (blur marks the control touched); `onIonDismiss` SHALL close the open state.
13. WHEN the Ionic interface resolves THEN `resolveSelectInterface(requested, count)` SHALL return `"modal"` when
    `count > 10` and `requested === "popover"`, `"popover"` when `count <= 1`, and `requested` otherwise; the
    `IonSelect` branch SHALL bind that resolved interface directly (Ionic 9 accepts `"modal"`) and SHALL render
    all resolved options until the R14 list arrives; the Angular `parseSelectLabel` shadow-DOM rewrite SHALL not
    be ported.
14. The `multi-select` folder SHALL contain `DecafMultiSelect.tsx`, `theme.ts`, `README.md` and
    `DecafMultiSelect.stories.tsx`; `DecafMultiSelect` SHALL accept `IFormSelectorFieldBaseProps` plus `theme`,
    `selected` (`(string | number)[]`, default `[]`), `ref` (`DecafSelectHandle`), `onSelectedChange`,
    `onSelectionChange`, `onOpen`, `onDismiss` and `onListenEvent`, and SHALL use `useRgxCombobox`.
15. WHEN `DecafMultiSelect` renders the editable branch THEN it SHALL render the label (with required mark), the
    `dropdownWrap` raised to `z-30` while open, the `role="combobox"` trigger (`aria-expanded`, `aria-controls`
    `${inputId}-listbox`, `aria-labelledby` `${inputId}-label`, `aria-invalid` while error, `aria-required`
    only while required, `aria-describedby` from `resolveDescribedBy`, `aria-activedescendant` only while open
    and not searchable, `tabIndex -1` while disabled, the trigger state classes), `chipsWrap` with one chip per
    `selectedValuesText` entry (translated when `translatable`, raw otherwise, unknown values omitted) each with
    a focusable `role="button"` remove named `component.multi_select.remove_option` with `{ option }`, removing
    on click/Enter/Space and stopping propagation, hidden while disabled or readonly, or the placeholder
    (`placeholderDisabled` while disabled, default `common.select`), and the chevron toggle button named
    `component.multi_select.toggle_options` with `aria-expanded`.
16. WHEN a user toggles an option or removes a chip THEN `DecafMultiSelect` SHALL update `selectedOptions`,
    `selected`/`onSelectedChange`, `value`/`onValueChange`, the bound control (`setValue`, `markAsDirty`) and
    emit `onSelectionChange` with the full array (never the single-select `changeEvent`), keep the panel open
    when selecting, ignore disabled options, render the `role="listbox"` with `aria-multiselectable="true"` and
    `role="option"` rows with `aria-selected`, selected accent and check glyph, keep selected rows in the
    filtered list, render the search box above 6 options and the no-results row, and resynchronize
    `selectedOptions` from the `selected` prop (or array `value`) on external changes.
17. WHILE `DecafMultiSelect` renders the read branch or receives disabled/error/hint THEN it SHALL render the
    `readonlyGroup` label and `readonlyChipsRow` with `chipStatic` spans (or `readonlyEmpty` `"-"` when empty),
    the hint slot, the standalone `DecafFieldError` only while `error && !inCrudField`, described-by ids from
    `resolveDescribedBy`, and no dropdown/input; disabled or empty states SHALL paint `placeholderDisabled` where
    applicable and never open.

### S2: multi-input and file-input (P1)

The repeatable input and the file picker render their branches, value contracts and events.

**Acceptance Criteria**

18. The `multi-input` folder SHALL contain `DecafMultiInput.tsx`, `theme.ts`, `multi-input.css`, `README.md` and
    `DecafMultiInput.stories.tsx`; `DecafMultiInput` SHALL accept `IFormFieldBaseProps` with defaults `name`
    `"MultiInputComponent"`, `locale` `"component.multi_input"`, `type` `"text"`, plus `theme`, `maxItems`,
    `ordenable` (`true`) and `ariaDescribedBy`; `theme.ts` SHALL export `IMultiInputTheme`,
    `IMultiInputRowStates` and `multiInputTheme` (expanded inline), and `multi-input.css` SHALL hide
    `ion-reorder::part(icon)`.
19. WHEN `DecafMultiInput` renders the editable branch THEN it SHALL render the label (with required mark), an
    `IonReorderGroup` (disabled when `!ordenable` or disabled, `onIonReorderEnd` completing with
    `detail.complete(false)`) wrapping one row surface per editing row in the `reorderGroup` column, each row
    containing a borderless input (`id` `inputId` only on row 0, `aria-label` from `rowAriaLabel`, `aria-required`
    only on row 0 while required, `aria-invalid` while error, `aria-describedby` from `resolveDescribedBy`,
    `maxlength`/`pattern`/`autocomplete`/`inputmode`/`spellcheck`/`placeholder` mapped, disabled while disabled),
    the remove `DecafIcon` button (`ti-trash`, `ariaLabel` `locale.remove`, only while more than one row and not
    disabled) and the `IonReorder` drag handle with a `switch-vertical` `DecafIcon` button (`ariaLabel`
    `locale.reorder`, disabled below two rows, ArrowUp/ArrowDown keyboard reorder moving focus to the landed
    handle).
20. WHEN a user edits, adds, removes or reorders rows THEN `DecafMultiInput` SHALL keep the editing rows (always
    at least one row) separate from the clean payload (blank rows filtered, numbers parsed when `type` is
    `"number"`), write the clean payload into the value/onValueChange and the bound control on every keystroke
    and structural mutation, emit `onInput` with the raw row `{ value, event }` on typing and `onChange` with
    the payload on add/remove/reorder/blur, prevent Enter from submitting a form, emit `onBlur` on blur, and
    hide add/remove/reorder affordances while disabled.
21. WHEN `maxItems` is set THEN `DecafMultiInput` SHALL hide the add button at the limit and render the max
    message with `component.multi_input.max_items` (pending palette) below the cap and `max_items_reached`
    (reached palette) at the cap with `{ "0": maxItems }`; `maxItems=1` SHALL render one row without an add
    button; the add button SHALL render only while `canAdd`, showing `locale.add_first` while `readValues` is
    empty and `locale.add` otherwise with the `ti-code-plus` icon.
22. WHEN external value writes change the value THEN `DecafMultiInput` SHALL rebuild the rows only when the clean
    projections differ (so a user-typed trailing empty row survives), normalizing arrays entry-wise to strings,
    scalars to one row and empty to one empty row; the read branch (`READ`/`DELETE`/`readonly`) SHALL render the
    label, `readonlyGroup` and one `readonlyText` line per `readValues` entry or `"-"` when empty, with no
    inputs or controls.
23. The `file-input` folder SHALL contain `DecafFileInput.tsx`, `theme.ts`, `README.md` and
    `DecafFileInput.stories.tsx`; `DecafFileInput` SHALL accept `IFormFieldBaseProps` plus `theme`, `accept`
    (`string | string[]`), `valueType` (`"base64" | "files"`, default `"base64"`), `maxFileSize` (MB, default
    `1`, converted once internally without mutating props), `selectionPreview` (`true`) and `ariaDescribedBy`,
    and SHALL render no native `required` attribute (`aria-required` only).
24. WHEN the value is empty THEN `DecafFileInput` SHALL render the native `<input type="file">` (`id`, `name`,
    `accept` from `resolveAcceptAttribute`, `multiple`, disabled from the prop or bound control, `aria-required`,
    `aria-invalid`, `aria-describedby`, `input` + `inputDefault`/`inputDisabled` + `className`) and no preview;
    WHEN a file is chosen with `selectionPreview` true and `multiple` false THEN it SHALL render the preview row
    and no native input; with `selectionPreview` false or `multiple` true it SHALL keep the native input.
25. WHEN a user chooses a file THEN `DecafFileInput` SHALL validate it with `validateFileConstraints` against
    `accept` and the converted `maxFileSize`; on failure it SHALL mark the control dirty first, set the control
    error `{ [not_allowed | max_size]: "component.file_upload.errors.<key>|<argument>" }` (MB limit for
    `max_size`, extension after the last dot or whole name for `not_allowed`) and leave the previous value and
    control value untouched; on success with `base64` it SHALL read a data URL with `FileReader`, set value,
    control and emitted value to the data URL and emit `onChange { value: dataUrl, event }`, and with `files` it
    SHALL set the control to the native `FileList` while value and emitted value carry `file.name`.
26. WHEN a file is chosen or removed THEN `DecafFileInput` SHALL show the preview row (`role="group"`, aria-label
    the translated label when labelled, `aria-describedby` outside the read view, thumbnail `DecafImage` with
    alt `""` for a `data:image/*;base64` value else the `ti-file-text` `DecafIcon`, name from the chosen file
    else the URL/path last segment decoded else `component.file_input.selected_file`, Remove only outside the
    read branch), move focus to Remove after a user choice and to the input after Remove (never on a preset or
    code value), and announce `component.file_input.chosen { name }` and `component.file_input.removed` in one
    polite `role="status"` live region always in the DOM.
27. WHEN Remove is clicked THEN `DecafFileInput` SHALL set value and control to `undefined` after marking the
    control dirty, emit `onChange { value: undefined, event }`, return the input box, and ignore the click while
    disabled; an empty selection SHALL clear the same way; Remove's accessible name SHALL be
    `component.file_input.remove_named` with `{ name }`.
28. WHILE `operation` is `read` or `delete` or `readonly` is true THEN `DecafFileInput` SHALL render the
    `readonlyGroup` label (no `for`) and the shared file row (no Remove, no input, no focus move) for a data URL
    or file object, else `readonlyText` with `current || "-"`; the value source SHALL be the bound control value
    when a control exists (following its value, reset and disabled changes) else `value`; described-by SHALL list
    the validation error id (while `error && (inCrudField || formControl)`) and the helper id; blur SHALL mark
    the control touched and emit `onBlur`; the hint SHALL render below in the editable branch.

### S3: date-picker and time-picker (P1)

The flatpickr-backed date and time pickers render their branches, typed/selected commits and events.

**Acceptance Criteria**

29. The `date-picker` folder SHALL contain `DecafDatePicker.tsx`, `theme.ts`, `date-picker.css`, `README.md` and
    `DecafDatePicker.stories.tsx`; `DecafDatePicker` SHALL accept `IFormFieldBaseProps` plus `theme`, `mode`
    (`"single" | "multiple" | "range" | "time"`, default `"single"`), `defaultDate` and `onDateChange`; the
    `time-picker` folder SHALL contain `DecafTimePicker.tsx`, `theme.ts`, `README.md` and
    `DecafTimePicker.stories.tsx`; `DecafTimePicker` SHALL accept `IFormFieldBaseProps` plus `theme`,
    `defaultTime` and `onTimeChange`; `package.json` SHALL add `flatpickr` `^4.6.13` to `dependencies` and no
    other package, with the lockfile refreshed only by `npm run do-install`.
30. WHEN `DecafDatePicker` mounts an editable branch THEN an effect SHALL lazily import flatpickr (never at module load) and initialize it on the input with
    `mode`, `static: true`, `monthSelectorType: "static"`, `dateFormat: "Y-m-d"`, `altInput: true`,
    `altFormat` `"m/d/Y"` for English and `"d/m/Y"` with the dynamic Portuguese locale chunk, `allowInput: true`,
    `locale` and `defaultDate` `defaultDate || value`, and destroy the instance on unmount; it SHALL re-apply
    locale and alt format when the app language changes.
31. WHEN a date is selected or typed in `DecafDatePicker` THEN a valid typed date SHALL commit on Enter or blur
    as ISO `Y-m-d`, an invalid typed value SHALL keep the previous value and control value unchanged and keep
    the invalid text visible, a committed ISO value SHALL be written to value/onValueChange and the bound
    control (mark dirty), `onChange` SHALL emit `{ value: dateStr }` and `onDateChange` SHALL emit
    `{ selectedDates, dateStr, instance }`, and the clear button SHALL clear value/control and call
    `instance.clear()`.
32. WHILE `DecafDatePicker` renders THEN the visible flatpickr alt input SHALL receive the input id (label
    association), the translated placeholder, disabled, readOnly, `aria-required` only while required (never
    native `required`), `aria-invalid` while error, `aria-describedby` from `resolveDescribedBy`, and the
    `control` + `controlClearable` classes; the clear strip SHALL render only per the clear rule (`!disableClear`,
    `clearInput` or `(!required && !!value)`, a value, enabled, not readonly) with `aria-label`
    `component.date_picker.clear`; described-by, standalone error and hint SHALL follow the shared contract; the
    read branch SHALL render `readonlyGroup`/`readonlyText` with `value || "-"`; `date-picker.css` SHALL stretch
    `.flatpickr-wrapper` to 100%; the story SHALL import `flatpickr/dist/flatpickr.min.css` and the README SHALL
    document the consumer import.
33. WHEN `DecafTimePicker` mounts an editable branch THEN an effect SHALL lazily import flatpickr (never at module load) and initialize it with
    `enableTime: true`, `noCalendar: true`, `dateFormat: "H:i"`, `time_24hr: false`, `minuteIncrement: 1`,
    `defaultDate` `defaultTime || value` and destroy it on unmount; a selection SHALL write the `H:i` string to
    value/onValueChange and the bound control (mark dirty) and emit `onChange { value: dateStr }` and
    `onTimeChange(dateStr)`; the clear button SHALL clear value/control and call `instance.clear()`; `defaultTime`
    SHALL be read only at initialization.
34. WHILE `DecafTimePicker` renders THEN it SHALL follow door 8: label with required mark, `group.form`/
    `group.standalone` wrapper, `inputWrap`, native input with mapped attributes (`aria-required` only, never
    native `required`, `aria-invalid`, `aria-describedby`), clear strip with `aria-label`
    `component.time_picker.clear` and `controlClearable` padding only while shown, the clock `DecafIcon`,
    standalone error, hint and read branch with `value || "-"`; both pickers SHALL forward
    `changeEvent`/`dateChangeEvent`/`timeChangeEvent` through `onListenEvent` with `{ name, component, ...detail }`.

### S4: folder input (P1)

The folder path field renders its chooser, tree panel, states, keyboard model and handlers.

**Acceptance Criteria**

35. The `folder-input` folder SHALL contain `DecafFolderInput.tsx`, `theme.ts`, `paths.ts`, `README.md` and
    `DecafFolderInput.stories.tsx`; `paths.ts` SHALL export `FolderStep` and `folderRoot`, `folderSeparator`,
    `normalizeFolderPath`, `isRootFolder`, `childFolder`, `parentFolder`, `folderName`, `folderSteps`,
    `isInsideFolder`; `DecafFolderInput.tsx` SHALL export `FOLDER_INPUT_LIST_FOLDERS_HANDLER` (`"listFolders"`),
    `FOLDER_INPUT_CREATE_FOLDER_HANDLER` (`"createFolder"`), `FOLDER_INPUT_PICK_FOLDER_HANDLER` (`"pickFolder"`),
    `pickFolderFromBrowser` and the entry/listing/folder/answer/handler types; `theme.ts` SHALL export
    `IFolderInputTheme`, `folderInputTheme` and `FOLDER_INPUT_ICON_SIZE`.
36. WHEN the path helpers receive Linux, Windows drive or UNC paths THEN `folderRoot` SHALL return `/`, `C:\` or
    `\\server\share\` (empty for relative), `folderSeparator` SHALL return `\` for Windows roots and `/`
    otherwise, `normalizeFolderPath` SHALL canonicalize separators without a trailing separator except at roots
    and keep empty paths empty, and `parentFolder`, `folderName`, `folderSteps`, `childFolder`, `isRootFolder`
    and `isInsideFolder` SHALL apply the reference rules (Windows comparisons case-insensitive, POSIX
    case-sensitive).
37. WHEN `DecafFolderInput` renders THEN it SHALL accept `IFormFieldBaseProps` plus `theme`, `browse` (`true`),
    `startPath`, `rootPath`, `newFolder` (`true`), `handlers` (`Record<string, HandlerLike>`) and `onFolderChosen`;
    it SHALL render the label (or a translated sr-only label `component.folder_input.field` when unlabeled), the
    composed `DecafInputField` text field with no duplicate validation alert, the folder chooser strip
    (`DecafButton` unstyled, `folder-open` `DecafIcon`, `ariaLabel` `component.folder_input.pick`) only while
    `browse` and a pick handler exists, the tree chevron `DecafButton` (`chevron-down` `DecafIcon`, `ariaLabel`
    `component.folder_input.browse`, `aria-expanded`, `aria-controls` `panelId` only while open) only while
    `browse` and a `listFolders` handler exists, the live status region, the validation error, the handler error
    alert (`role="alert"`, `id` `handlerErrorDomId`) and the hint; `controlPick`/`controlOneAction` padding SHALL
    reserve space for the shown buttons; the read branch SHALL render the static path or `"-"`.
38. WHEN the tree opens THEN `DecafFolderInput` SHALL call `listFolders` with `startPath`, else the typed text,
    else no argument; successful listings SHALL normalize the path/parent/entries (missing paths derived with
    `childFolder`), render the crumbs cut at `rootPath` with `folderSeparator` between steps and
    `aria-current="location"` on the last, the up row (disabled at `rootPath`, loading or without a target,
    clamping a declared parent to `rootPath`), the folder rows (name button choosing, enter button named
    `component.folder_input.enter` `{name}`, icon and badge), the truncated note
    `component.folder_input.truncated` `{count}`, and the loading skeleton rows/empty state/failed state with
    Retry; choosing a row SHALL write `folder.path ?? folder.name`, emit `onChange` and `onFolderChosen`, close
    the tree, announce `component.folder_input.chosen` `{name}` and refocus the input.
39. WHEN "Use this folder" is clicked or Enter chooses a row THEN `DecafFolderInput` SHALL write the listed
    folder while usable (a listed path, not loading, not failed); WHEN the `pickFolder` handler (or the browser
    chooser) settles THEN a path or folder answer SHALL write `path ?? name`, emit `onChange` and
    `onFolderChosen` and announce the choice, a null/undefined/empty answer or `AbortError` SHALL be a no-op, and
    a thrown error SHALL show its message under the field without changing the value.
40. WHEN the inline New folder row is offered THEN DecafFolderInput SHALL render and open it with a focused name
    input while `newFolder && createFolder && listedPath` (`DecafInputField` small, labelled
    `component.folder_input.new_folder_name`), Create (disabled while busy or blank) or Enter SHALL call
    `createFolder(parent, trimmed name)`, on success announce `component.folder_input.created` `{name}` and
    reload the parent listing, on failure keep the typed name and show the message, and Cancel SHALL close the
    row and refocus New folder; listing, creation and picking answers arriving after close, a newer request or
    unmount SHALL be dropped.
41. WHEN a user drives the folder tree by keyboard THEN ArrowUp/ArrowDown SHALL move between row name buttons
    with wrap, Home/End SHALL jump to the ends, Enter SHALL choose the focused row, ArrowRight SHALL enter it,
    ArrowLeft SHALL go up, Escape SHALL close the tree and return focus to the toggle button, and keys typed in
    a text input SHALL be left to it; after a listing resolves focus SHALL move to the first row (or Use this
    folder when none), after a failure to Retry, and after choosing back to the field.
42. WHEN `DecafFolderInput` emits outputs THEN typing SHALL emit `onInput { value, event }`, committing SHALL
    emit `onChange { value, event }`, blur SHALL mark the active control touched and emit `onBlur`, focus SHALL
    emit `onFocus`, choosing/creating SHALL emit `onFolderChosen` (`{ name, path?, handle? }`), and every output
    SHALL forward through `onListenEvent` as `{ name, component: "DecafFolderInput", ...detail }`; the
    `handlers` prop SHALL resolve through `resolveHandler` with a fallback to `node.handlers.get(key)` when the
    prop lacks the key.
43. WHILE `DecafFolderInput` renders messages THEN described-by SHALL list the validation error id (while
    `error && (inCrudField || formControl)`), the handler error id (while `handlerError` is set) and the helper
    id last, deduplicated; the hint SHALL render below and the validation error only while
    `error && !inCrudField`.

### S5: parity, contract, registration and gates (P1)

The row ships its parity and contract specs, registration and the green gates.

**Acceptance Criteria**

44. WHEN `registerDefaultComponents` runs THEN `src/lib/components/register-defaults.ts` SHALL register
    `ngx-decaf-select` -> `DecafSelect`, `ngx-decaf-multi-select` -> `DecafMultiSelect`, `ngx-decaf-multi-input`
    -> `DecafMultiInput`, `ngx-decaf-date-picker` -> `DecafDatePicker`, `ngx-decaf-time-picker` ->
    `DecafTimePicker`, `ngx-decaf-file-input` -> `DecafFileInput` and `ngx-decaf-folder-input` ->
    `DecafFolderInput`, and nothing else new; `src/lib/components/index.ts` SHALL export the seven components,
    their theme constants and interfaces, the select combobox exports, the paths exports, `pickFolderFromBrowser`,
    the handler constants and types, and `src/lib/public-apis.ts` SHALL expose them from the package root.
45. WHEN `tests/unit/surface.spec.ts` and `tests/unit/rendering.spec.tsx` run THEN the surface list SHALL include
    the seven components and the tag list SHALL include the seven tags, and no legacy alias for them SHALL exist.
46. WHEN `tests/unit/components/form-elements-pickers-theme-parity.spec.ts` runs THEN it SHALL deep-equal every R11 theme
    constant (`selectTheme`, `multiSelectTheme`, `multiInputTheme`, `datePickerTheme`, `timePickerTheme`,
    `fileInputTheme`, `folderInputTheme`), `SELECT_SEARCH_THRESHOLD` and `FOLDER_INPUT_ICON_SIZE` SHALL
    deep-equal the for-angular values at `../for-angular` (expanding the reference runtime imports), and every
    R11 `theme.ts` SHALL contain only `import type` lines.
47. WHEN `tests/unit/components/form-elements-pickers-contract.spec.tsx` runs THEN it SHALL prove the folder
    pattern files exist and are non-empty for the seven components, every `theme.ts` is type-only, no component
    uses `forwardRef` or `dangerouslySetInnerHTML`, every component renders under `StrictMode` and on the server
    without `window` (including the `IonSelect` and `IonReorderGroup` branches, the flatpickr pickers and the
    folder tree), a deep-frozen props object renders unchanged, `onListenEvent` receives each output with its
    event name, and only shipped catalog keys are used for visible strings.
48. WHEN `npm run build:prod && npm run test:lib` runs THEN `lib/styles.css` SHALL contain the
    `.flatpickr-wrapper` width rule and the `ion-reorder::part(icon)` rule, the built package SHALL resolve
    `flatpickr` from the manifest, and `npm run build-storybook` SHALL exit 0.
49. WHEN the existing guard specs run THEN they SHALL stay green: `tests/unit/surface.spec.ts`, `tests/unit/rendering.spec.tsx`,
    `tests/unit/components/theme-contract.spec.tsx`, `tests/unit/components/theme-parity.spec.ts`,
    `tests/unit/components/form-elements-contract.spec.tsx`,
    `tests/unit/components/form-elements-theme-parity.spec.ts`, `tests/unit/engine/core/exports.spec.ts`,
    `tests/unit/styling/styles-bundle.spec.ts` and the five POLICY S2 specs SHALL stay green (regression guard).
50. WHEN the row gates run THEN they SHALL all exit 0: `npm run lint`, `npx tsc --noEmit -p tsconfig.json`, `npm run test:all`,
    `npm run build:prod && npm run test:lib`, `npm run test:circular`,
    `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` and
    `npm run build-storybook` SHALL exit 0, and the seven new stories SHALL be opened in light and dark at
    375 px and 1280 px with the check recorded in `REPORT.md` (screenshots not committed, POLICY gates).

## Out of scope

| Excluded | Why |
| --- | --- |
| List-backed selection modal for the select `modal` pseudo-interface (click interception, hidden non-selected options, list modal) | R14 owns the new `DecafList`; R11 keeps `resolveSelectInterface` and binds the Ionic select interface directly (Ionic 9 accepts `"modal"`), rendering all options until then (`REPORT.md` flagged decision) |
| Select `parseSelectLabel` shadow-DOM label rewrite | Angular/Ionic shadow-DOM workaround for the binding timing; Ionic React renders the translated option children directly |
| Wiring the pickers into `RgxCrudField`, `RgxFieldset`, `RgxComponentRenderer` or the legacy renderers | R12 owns the renderer and R13 the CRUD field dispatch |
| Swapping the legacy `RgxFileUpload` / fieldset file controls for `DecafFileInput` | R13 owns file upload and fieldset |
| Bundling flatpickr's vendor stylesheet into `lib/styles.css` | The reference app loads `flatpickr/dist/flatpickr.min.css` globally; for-react documents the consumer import in the date-picker README and imports it in the story; only the adapted `.flatpickr-wrapper` rule lives in `date-picker.css` |
| Editing R10-owned shared modules (`form-field-props.ts`, `input-field`, `label`, `error-message`) | R11 consumes them unchanged; composition keeps the folder input single-error without touching R10 code |
| Rows R12-R33, `src/diagrams/**` (AD-010, W8) | Program scope |
| Errors: `input`/`change` on `IonSelect` controlled-mode DOM guard listener | The Angular `document ionChange` capture workaround depends on Ionic's Angular binding order; React binds value/controlled state through props (see Differences) |

## Assumptions

| Assumption | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Date/time picker vendor | Add `flatpickr` `^4.6.13` (same as for-angular) and keep the reference config/payloads | Exact contract (modes, localized alt format, typed invalid text, `instance` payload) with the smallest vendor; Fork A-P2 chosen | y |
| Select/multi-select shared combobox | One `useRgxCombobox` hook in `select/select-combobox.ts` | React function components share behaviour through a hook instead of class inheritance; Fork B-P2 chosen | y |
| Select `modal` pseudo-interface | Deferred to R14: resolve it, bind Ionic interface directly, render all options | Needs `DecafList`; avoids legacy list or a new modal body; Fork E-P1 chosen | y |
| Folder-input single validation alert | Compose `DecafInputField` and keep one validation error in the DOM (handler error is a second alert) | POLICY C5 kit reuse; reference template would duplicate the alert; Fork D-P2 chosen | y |
| Folder-input handler resolution | `handlers` prop through `resolveHandler`, fallback to `node.handlers.get(key)` | Works standalone and through the engine registry; Fork C-P2 chosen | y |
| Multi-select unused inherited props | Omit `interface`, `interfaceOptions`, `cancelText`, `okText`, `selectedText`, `onCancel` | The reference marks them inherited but unused by the custom multi panel; omitting dead props keeps the React API honest | y |
| Date-picker native `required` conflict | Follow the README and sibling fields: `aria-required` only, never native `required` | `date-picker.component.spec.ts:64` contradicts its README and every other form element; recorded in `evidence/reference-delta.md` and the row report | y |
| Flatpickr stylesheet import | Story imports `flatpickr/dist/flatpickr.min.css`; README documents the consumer import; `date-picker.css` holds only the wrapper width rule | The reference loads flatpickr CSS through `angular.json`; a React library cannot inject a consumer's global CSS | y |
| Select `open`/`close`/`toggleDropdown` | Exposed through `DecafSelectHandle` on the React 19 `ref` prop | Function components have no template methods; the reference README documents open/close and shared state | y |
| File max size conversion | `maxFileSize` prop stays in MB; the component converts to bytes once internally without mutating props | React props are read-only; the reference mutates its model once guarded by `initialized()` | y |
| Storybook visual check | Seven stories opened in light and dark at 375 px and 1280 px; recorded in `REPORT.md` without committed screenshots | POLICY gates say screenshots are not committed; AD-008 requires one story per component | y |

**Open questions:** none - all decisions are covered by the owner decisions in `workdocs/ai/specs/STATE.md`, the
POLICY rules, the for-angular reference and the assumptions above.

## Answers

- Owner's approval of the row (team mode, plan review waived): "Pronto, segue sem narrar. Só me diz X% de 100%
  feito, previsão, N horas. Commit puxa cada entrega." - the Approved line; the Assumptions rows and criteria
  below carry the defaults under the team-mode waiver.

## Differences from the source

- `flatpickr` `^4.6.13` is added as a runtime dependency; its stylesheet is a consumer/story import documented in
  the README instead of the Angular `angular.json` styles entry (door 12, Assumptions).
- Select renders the `IonSelect` branch with the resolved interface bound directly (Ionic 9 accepts `"modal"`);
  the list-backed modal interception and hidden non-selected options wait for R14 (door 4, Out of scope).
- Select drops `parseSelectLabel` (shadow-DOM label rewrite) (door 4, Assumptions).
- Select and multi-select expose `open`/`close`/`toggleDropdown` through `DecafSelectHandle` on the `ref` prop
  instead of class methods; shared state lives in `useRgxCombobox` instead of inheritance (doors 1, 2, 4, 5).
- Multi-select omits the unused inherited select interface props (door 5, Assumptions).
- Multi-input reads the control through the R03 snapshot and completes reorders with `detail.complete(false)`
  (door 6); Ionic 9 React emits `onIonReorderEnd` with `ReorderEndEventDetail`.
- Date-picker never emits a native `required` attribute (the reference README and sibling fields win over the
  conflicting spec line) and mirrors attributes onto flatpickr's `altInput` through React effects (door 7).
- File-input follows the R03 control snapshot/subscription instead of Angular control event classes and never
  binds `formControlName` to the native file input (door 9).
- Folder-input composes `DecafInputField` and keeps one validation error in the DOM (no duplicated alert);
  handlers resolve through the `handlers` prop with a `node.handlers` fallback (doors 10, 11, Assumptions).
- Theme modules expand the reference runtime imports inline (`selectTheme` strings and disabled classes) to stay
  type-only (door 3).
- The React components have no `[formGroup]` wrapper element; the hooks resolve the control while the
  `group.form`/`group.standalone` or `formRow`/`row` class is still chosen when `resolvedFormGroup` exists
  (doors 4-8).

## Sources

- [POLICY.md](../for-react-new-pattern-program/POLICY.md) - E4, E7, E8, E11, E13, C1-C12, I3, I6, S1, S2, P1-P3, W2, W3, W5, W6, W7, gates
- [STATE.md](../../STATE.md) - AD-005, AD-008, AD-009, AD-014, AD-015 and the owner approval of remaining rows
- [roadmap.md](../for-react-new-pattern-program/roadmap.md) - row R11 deliverables and removals
- [inventory.md](../for-react-new-pattern-program/inventory.md) - R11 rows (`Dcf*Component` create entries, paths.ts) and the reference snapshot note
- for-angular `720db8f6`: `src/lib/components/form-elements/{select,multi-select,multi-input,date-picker,time-picker,file-input,folder-input}/` (component ts/html/scss, `theme.ts`, `README.md`, stories, specs; `folder-input/paths.ts`), `src/lib/directives/form-field/form-field.directive.ts`, `src/lib/directives/form-selector-field/form-selector-field.directive.ts`, `src/lib/shared/{types,constants,helpers}.ts`, `src/lib/i18n/data/{en,pt}.json`, `package.json`, `angular.json`
- `workdocs/ai/specs/.history/form-elements-text/` - R10 plan, checks, REPORT, prompt style and the shared field props
- `workdocs/ai/specs/.history/forms/` - R03 hooks; `overlays/` - R09 modal helpers; `layout-and-positioning/` - R08 overlay panel
- `workdocs/ai/skills/decaf-react-component/SKILL.md` - the repository component pattern
- `workdocs/ai/specs/features/form-elements-pickers/evidence/` - `PLAN.md`, `PROPOSALS.md`, `baseline-gates.md`, `reference-delta.md`
- `/home/demerson/development/saaskit/utils/ai/skills/spec-lean/references/plan.md` and `checks.md` - spec schema

## Skills

Repository-local skill first: `workdocs/ai/skills/decaf-react-component/SKILL.md` (R06 pattern: folder layout,
type-only `theme.ts` contract, props/output mapping, composition, accessibility, i18n, security, registration,
README, story and spec rules). Every skill that suits the row, collected from the global catalog and the
for-angular reference skills:

- `decaf-react-component` - the React component pattern every R11 component obeys (repository-local).
- `spec-lean` - plan, checks, proofs and the slice discipline of this row.
- `typescript` - typed props and unions, `import type`, ref handles, flatpickr types and the shared helpers.
- `context7-mcp` - current React 19 `ref`/`useImperativeHandle`, Ionic React 9 `IonSelect`/`IonReorderGroup`,
  flatpickr and Jest/RTL behaviour before writing them.
- for-angular `decaf-angular-component` - component folder layout, `theme.ts` contract, README and naming rules
  (reference; Angular syntax does not apply).
- for-angular `decaf-angular-styling` - tokens, dark variant, control-size fractions and no hard-coded values
  (reference).
- for-angular `decaf-angular-testing` - spec coverage against the reference cases, theme-slot DOM assertions and
  accessibility proofs, adapted from Vitest to Jest.
- for-angular `decaf-angular-storybook` - story coverage rule and canonical story set, adapted to React CSF3.
- for-angular `decaf-code-smells` - smells to keep out of the new component code.
- `frontend-design` - craft and self-critique pass; the analog and the kit win over aesthetics.
- `accessibility-audit` - WCAG 2.2 AA names, roles, keyboard paths, focus and contrast for combobox, listbox,
  reorder, file input and folder tree.
- `security-check` - text-only labels/options/chips/paths and the file thumbnail through `DecafImage`
  (`safeImageSrc`), no HTML sink (POLICY S1).
- `playwright-cli`, `playwright-tests` - the Storybook visual check and e2e reference for the UI row.
- `vitest` - reference only; Jest stays the runner.
- `code-reviewer` - the reviewer's review method; not used by the implementer.

## Complexity

- Score: 9
- Justification: seven React picker components with their themes, READMEs, stories and specs, a shared combobox
  hook, a path helper module, two Ionic branches (IonSelect and IonReorderGroup), a flatpickr dependency and two
  ported stylesheets, the registration/barrel/surface updates and the parity/contract specs; 13 one-way doors,
  50 checks and about 45 changed source/spec files; wide UI/accessibility/keyboard/Ionic/form-binding surface
  with no data migration or engine rewrite.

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
and the stories.
