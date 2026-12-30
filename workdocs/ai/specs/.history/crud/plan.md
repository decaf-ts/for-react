# CRUD

**Approved**: 2026-12-29 - user: "Pronto, segue sem narrar. Só me diz X% de 100% feito, previsão, N horas. Commit puxa cada entrega." (team mode: plan review waived; verification is the team reviewer's)

Row R13 of [the program roadmap](../for-react-new-pattern-program/roadmap.md). Rules: [POLICY.md](../for-react-new-pattern-program/POLICY.md).
Checks: [checks.md](checks.md). Reference: for-angular `a78bb4da` (`DECAF-26_newForAngular`; moved from `b618a724`;
no R13 reference path changed between the two commits - `evidence/reference-delta.md`).

## Problem

An application that uses `@decaf-ts/for-react` has no CRUD components on the current pattern: `src/lib/components/crud-field/`,
`crud-form/`, `fieldset/` and `file-upload/` hold only the legacy `RgxCrudField`, `RgxCrudForm`, `RgxFieldset` and
`RgxFileUpload` (old markup, `.css` files, the legacy `RgxFormService.get(id)` registry and `renderFieldDefinition`),
`stepped-form/RgxSteppedForm` is the legacy wizard, and `section/`, `crud-wizard/` and `add-properties/` do not exist.
The four for-angular contract files `child-model`, `crud-form-read-hook`, `multiple-fieldset-nesting` and `root-tag`
have no for-react counterpart. R03 shipped the form store and hooks, R06-R11 shipped the kit and every form element the
field must dispatch, and R12 shipped `DecafRenderer` and `useRgxRenderable`, but no component composes them into a
model-driven form: a decorated model rendered through `DecafRenderer` fails on the missing production selectors, and the
legacy engine path and static form registry that `RgxModelRenderer`, `RgxComponentRenderer`, `RgxLayout`,
`DecafModal`, `DecafOffcanvas`, `RgxDashboard`, the charts, the agent settings drawer and the demo still use were
deferred to this row (W5).

The people who pay are every model-driven screen and the rows that follow: R14 (list and table inside forms), R15
(pages, shell and route-rendered CRUD forms) and R18 (model builder composes add-properties). The evidence is the
absent component folders and contracts, the seven legacy components and their callers, and the R03/R08/R10/R11/R12
surfaces listed in `evidence/reference-delta.md`.

When this ships, an application renders a decorated model through `DecafRenderer` and gets the seven CRUD components
(`DecafCrudField`, `DecafCrudForm`, `DecafSection`, `DecafCrudWizard`, `DecafFieldset`, `DecafAddProperties`,
`DecafFileUpload`) with the for-angular input names, defaults, unions, Ionic 9 elements (I3), byte-identical themes,
stories, READMEs and specs; the four for-angular contracts are closed; and the legacy components, the legacy engine
render path and the static form registry are gone from the library and its callers.

## Shape

This reuses the R03 hooks (`useRgxForm`, `useRgxField`, `useRgxSelectorField`, `useRgxParent`) and the
`RgxFormService` statics, the R10/R11 form elements (`DecafInputField`, `DecafPasswordField`, `DecafPin`,
`DecafTextArea`, `DecafRadio`, `DecafSelect`, `DecafMultiSelect`, `DecafCheckbox`, `DecafFileInput`,
`DecafFieldError`), the R06/R07/R08 kit (`DecafButton`, `DecafIcon`, `DecafCard` and its parts, `DecafContainer`,
`DecafLayout`, `DecafCol`), the R09 modal helper (`presentModalConfirm`), the R12 renderer (`DecafRenderer`,
`useRgxRenderable`, `RgxNodeView`), the shipped i18n catalogs, `resolveHandler`, `mergeTheme`, `stripHTML`,
`dataMapper`, `resolveAcceptAttribute`, `validateFileConstraints`, `getModelAndRepository` and `useRgxBase`; it
duplicates none of them. The rules that change an outcome (option pipeline, button/submit resolution, wizard page
gate, fieldset FormArray activation and removal, add-properties row model, file validation/serialization/preview) run
in React hooks and pure helpers reachable by Jest without a browser.

1. `DecafRenderer` (exists) builds one engine tree; the root node resolves to one of the seven components through
   `RgxNodeView` (exists) - the component receives its `node` handle, props and `session.formGroup`
2. `DecafCrudForm` (door 5), `DecafSection` (door 6), `DecafCrudWizard` (door 7) and `DecafFieldset` (door 8) ->
   `useRgxForm`/`useRgxParent` (exists, door 3 fallback) - resolve the group, validate, submit through
   `node.emit("submitEvent", payload)` and render their children through `DecafLayout` (exists) or a definition
   rendered by `useRgxRenderable` (exists, door 3) for fieldset active pages
3. `DecafCrudField` (door 4) -> `useRgxField`/`useRgxSelectorField` (exists, door 3 fallback) and the R10/R11 form
   elements (exists) - dispatch by `type`, run the options pipeline, join the crud-form field-options store
   (door 3), render error and helper through `DecafFieldError` (exists) inside `RgxCrudFieldHostContext` (exists)
4. `DecafFieldset` (door 8) -> `presentModalConfirm` (exists) and the R06 kit (exists) - confirm persisted removals
   and emit DELETE submit events; `IonList`/`IonReorderGroup`/`IonReorder`/`IonSpinner` (exists) render the list
5. `DecafAddProperties` (door 9) -> `DecafInputField`, `DecafButton`, `DecafIcon` (exists) - compose the four input
   positions and four round actions, announce and move focus
6. `DecafFileUpload` (door 10) -> `resolveAcceptAttribute`, `validateFileConstraints`, `presentModal` (exists) and
   `IonLabel`/`IonSkeletonText` (exists) - validate, serialize, restore and preview files
7. `registerDefaultComponents`, `src/lib/components/index.ts` and `src/lib/public-apis.ts` (exists) register and
   export the seven tags and their themes (door 12); the legacy removal (door 11) deletes the old components, the
   legacy engine render path and the static form registry, and moves their callers to `DecafRenderer`/the new forms

```mermaid
flowchart TD
    A["DecafRenderer (exists)"] -->|1| B["DecafCrudForm, DecafSection, DecafCrudWizard, DecafFieldset (doors 5-8)"]
    A -->|1| C["DecafCrudField (door 4)"]
    A -->|1| D["DecafAddProperties (door 9)"]
    A -->|1| E["DecafFileUpload (door 10)"]
    B -->|2| F["useRgxForm, useRgxParent (exists, door 3)"]
    B -->|2| G["DecafLayout, useRgxRenderable (exists, door 3)"]
    C -->|3| H["useRgxField, useRgxSelectorField (exists, door 3)"]
    C -->|3| I["R10/R11 form elements, DecafFieldError (exists)"]
    D -->|5| J["DecafInputField, DecafButton, DecafIcon (exists)"]
    E -->|6| K["presentModal, validateFileConstraints (exists)"]
    B -->|4| L["presentModalConfirm, IonList, IonReorderGroup (exists)"]
    M["registerDefaultComponents, barrels, public-apis.ts (exists)"] -->|7| B
    N["legacy removal (door 11)"] -->|7| M
```

**Changes underneath**

| Front | What changes |
| --- | --- |
| domain | "crud form/field/fieldset/wizard/file upload" meant the legacy `Rgx*` components on the `RgxFormService.get(id)` registry and `renderFieldDefinition`; they now mean the seven `Decaf*` components on the session form store of R03, the R12 renderer and the R10/R11 elements. The legacy engine render path and static form registry leave the library |
| shared hooks | `useRgxField`, `useRgxSelectorField` and `useRgxForm` fall back to `options.node?.session?.formGroup` when no `formGroup` prop is supplied (door 3); existing callers that pass a group keep their behaviour |
| shared renderer/runtime | `DecafLayout` loses `childrenDefinitions`, `formProvider`, `operation` forwarding and the legacy definition branch, and renders only node children; `DecafModal`, `DecafOffcanvas`, `RgxDashboard`, `BaseChart`, `DswSettingsDrawer` and the demo pages/DemoForm call `DecafRenderer`/`DecafCrudForm`/`DecafCrudField` (import and call updates only, W2) |
| legacy engine | `RgxRenderingEngine.render`, `fromFieldDefinition`, `renderFieldDefinition`, `renderChildren` removed; `RgxFormService.get`, `remove`, `mountFormIdPath` and the legacy instance half removed (`RgxFormDirective.formProvider` type dropped; the seven legacy directive classes stay for R16); legacy tests that proved the removed code leave with it, the rest are ported |
| stored data | nothing to migrate - the components render props and the in-memory session form store; no persisted schema, storage key or repository record changes |
| readers | `src/lib/components/register-defaults.ts`, `src/lib/components/index.ts`, `src/lib/public-apis.ts`, `tests/unit/surface.spec.ts`, `tests/unit/rendering.spec.tsx`, the new specs/contracts and the updated legacy specs read the new names; the existing `tests/unit/engine/core/**`, `tests/unit/engine/contract/**` (11 files) and `tests/unit/hooks/**` stay green |

Data: none - the components render form controls and file metadata in memory through the R03 store; no persisted
entity, schema, storage key or repository record is changed.

```mermaid
stateDiagram-v2
    [*] --> Edit : create/update or single mode
    Edit --> Validating : add / next / submit
    Validating --> Edit : invalid (errors shown)
    Validating --> Edit : duplicate (not_unique)
    Validating --> Read : read/delete multiple fieldset
    Read --> Edit : operation changes
    Edit --> Clear : handleClear / last item removed
    Clear --> Edit : reopened
```

## Surface

None - no HTTP route. The exported TypeScript surface (components, props, themes, handles, contracts) is in
`Landing`.

## Landing

| One-way door | Literal shape | Alternative rejected |
| --- | --- | --- |
| 1. Component folders, names, tags, files, outputs and stories | `src/lib/components/crud-field/{DecafCrudField.tsx,theme.ts,README.md,DecafCrudField.stories.tsx}`, `crud-form/{DecafCrudForm.tsx,theme.ts,README.md,DecafCrudForm.stories.tsx}`, `section/{DecafSection.tsx,theme.ts,README.md,DecafSection.stories.tsx}`, `crud-wizard/{DecafCrudWizard.tsx,theme.ts,README.md,DecafCrudWizard.stories.tsx}`, `fieldset/{DecafFieldset.tsx,theme.ts,README.md,DecafFieldset.stories.tsx}`, `add-properties/{DecafAddProperties.tsx,theme.ts,README.md,DecafAddProperties.stories.tsx}`, `file-upload/{DecafFileUpload.tsx,theme.ts,README.md,DecafFileUpload.stories.tsx}`; tags `ngx-decaf-crud-field`, `ngx-decaf-crud-form`, `ngx-decaf-section`, `ngx-decaf-crud-wizard`, `ngx-decaf-fieldset`, `ngx-decaf-add-properties`, `ngx-decaf-file-upload`; every component is a function component (no `forwardRef`), accepts `theme`, `className`, `locale`, `uid`, and outputs map by POLICY E8 (`submitEvent` -> `onSubmit`, `submitInvalidEvent` -> `onSubmitInvalid`, `pageEvent` -> `onPage`, `objectBuildEvent` -> `onObjectBuild`, `changeEvent` -> `onChange`, `inputEvent` -> `onInput`, `blurEvent` -> `onBlur`, `focusEvent` -> `onFocus`, `localeChange` -> `onLocaleChange`, `refreshingChange` -> `onRefreshingChange`, `listenEvent` -> `onListen`) plus `node.emit("<outputName>", payload)`; specs live at `tests/unit/components/{crud-field,crud-form,section,crud-wizard,fieldset,add-properties,file-upload}.spec.tsx`, `crud-contract.spec.tsx`, `crud-theme-parity.spec.ts` and the four contracts at `tests/unit/engine/contract/{child-model,crud-form-read-hook,multiple-fieldset-nesting,root-tag}.spec.tsx` with `tests/unit/engine/support/crud-fixtures.tsx` | Keeping `Dcf<Name>Component` (AD-015), old `Rgx*` aliases (W6), Angular `EventEmitter` props (E8) or class inheritance between section/crud-form (React function components) |
| 2. Themes, unions and constants | `crud-field/theme.ts` (`ICrudFieldTheme { field: string; helper?: string }`, `crudFieldTheme`), `crud-form/theme.ts` (`ICrudFormTheme { buttonsGrid, helperText, layoutGrid, layoutRowGap: Readonly<Record<FormLayoutGap, string>> }`, `crudFormTheme`, `CrudFormComponentClass = 'dcf-crud-form-component'`), `section/theme.ts` (`SectionPadding = 'blank' \| 'small' \| 'default' \| 'large'`, `ISectionTheme { root, outline, rounded, padding(padding: SectionPadding): string, layout, centered, match, flex }`, `sectionTheme`), `crud-wizard/theme.ts` (`ICrudWizardTheme` with the 23 slots of the reference, `crudWizardTheme`), `fieldset/theme.ts` (`IFieldsetTheme` with the 20 slots and `maxMessage: Readonly<Record<'pending' \| 'reached', string>>`, `fieldsetTheme`), `add-properties/theme.ts` (`IAddPropertiesTheme { root, row, field, actions, addRow }`, `IAddPropertiesRow { key, value, readonly }`, `AddPropertiesFocusTarget`, `addPropertiesTheme`), `file-upload/theme.ts` (`IFileUploadTheme` with the 36 slots and `dropArea: Readonly<Record<'base' \| 'dragging' \| 'hasFiles' \| 'empty', string>>`, `fileUploadTheme`); every module uses `import type` only, copies the reference class strings byte for byte and deep-equals the reference at `a78bb4da` in `crud-theme-parity.spec.ts` | Reusing R10/R11 theme imports into a new theme (C3 type-only), hard-coded colours (C4), or omitting the small add-properties row models (testability) |
| 3. Engine session fallback and field-options store | `useRgxField`, `useRgxSelectorField`, `useRgxForm` use `options.formGroup ?? options.node?.session?.formGroup` and, for selector fields, the same group for the selector lookup; `DecafCrudForm` exposes a React 19 ref handle `DecafCrudFormHandle { setDisabled(action: "submit" \| "secondary", disabled: boolean \| undefined): void; resetDisabled(): void; setFieldOption(name: string, options: CrudFormFieldOptions): void; resetFieldOptions(): void; getDisabled(action: "submit" \| "secondary"): boolean \| undefined }` and publishes a `RgxFieldOptionsStore { subscribe(listener: () => void): () => void; getSnapshot(): Record<string, CrudFormFieldOptions>; set(name: string, options: CrudFormFieldOptions): void; reset(): void }` in `session.globals["fieldOptionsRegistry"]`; `DecafCrudField` reads the registry entry by `name` from the prop or session globals through `useSyncExternalStore`; the fieldset renders its active-page layout definition through `useRgxRenderable({ definition, session: node.session, node })` with `activeFormGroupIndex`, `arrayItem`, `formGroup`, `formControl`, `value` and `parentForm` injected into child definitions | Cloning/rebuilding child nodes in every form (A-P1: duplicate controls and render hooks) or moving form injection into `RenderTree` (A-P3: R01-owned core, breaks tree contracts) |
| 4. `DecafCrudField` contract | `DecafCrudField` accepts `IFormFieldBaseProps` plus `theme?: ThemeOverride<ICrudFieldTheme>`, `pager`-free props `options?: CrudFormFieldOptions`, `optionsMapper?: KeyValue \| ((option: KeyValue) => InputOption)` (default `{}`), `fieldOptionsRegistry?`, `mode?: RadioMode` (default `"default"`), `switcher?: boolean` (default `false`), `accept?: string \| string[]`, `valueType?: "base64" \| "files"` (default `"base64"`), `maxFileSize?: number` (default `1`), `length?: number` (default `4`), `isCodeHidden?: boolean` (default `true`), `onlyNumbers?: boolean` (default `true`), `mustConfirmCode?: boolean` (default `false`), `reasonText?`, `reasonPosition?` (default `"above"`), `showIcon?: boolean` (default `false`); control lookup `path \|\| name`; dispatch: `pin` -> `DecafPin`, `password` -> `DecafPasswordField`, `textarea` -> `DecafTextArea`, `radio` -> `DecafRadio` (`mode`), `select` + `multiple` -> `DecafMultiSelect` (selection array through `onChange`/`node.emit("changeEvent", { value })`), `select` -> `DecafSelect`, `file` + `multiple` -> `DecafFileUpload` (`accept` default `["image/*"]`), `file` -> `DecafFileInput`, `checkbox` -> `DecafCheckbox` (`switcher`), else `DecafInputField` with `type \|\| "text"`; every child receives `name`, `formGroup`, `formControl`, `label`, `value`, `readonly`, `disabled`, `required`, `className`, `operation`, `ariaDescribedBy` (helper id while `helperText`) and its type props; `handleChildInput`/`handleChildChange`/`handleChildSelection`/`handleChildBlur`/`handleChildFocus` update `value` and the control (set + dirty when changed; single-file forwards without writing the control) and emit the callbacks plus `node.emit`; options pipeline order: source `registryEntry ?? options` (resolver invoked per new reference, results dropped when stale/destroyed, rejection keeps the fallback), model-class result queried via `getModelAndRepository(name)` without the instance then `repository.select().orderBy(updatedAt \| createdAt \| pk, OrderDirection.DSC).execute()`, `optionsMapper` (function per row; key map through `dataMapper`; `{}` defaults `{ value: pk, text: pk }` only for the repository source), translation when `translatable` (text containing `options` translated as-is; else `getLocaleContextByKey(label.toLowerCase().replace("label","options"), text)`), `stripHTML`, normalized `{ value, text, checked, hidden, disabled }`, SELECT-only `{ value: "", text: "", disabled: required }` prepended when `!required \|\| (length > 1 && startEmpty)` and empty non-required select clears value to `""`; string source renders no options and hides the closest `.dcf-grid-col`; checkbox group seeds from `checked` options when value is not an array; wrapper renders `div[data-testid="field"][data-name][data-type]` with theme `field` + `dcf-hidden`/`hidden` when `visibility.hidden === true`, `DecafFieldError` with `getErrors() \|\| errorMessage` while `error`, helper `p#<helperId>` with theme `helper` while `helperText`, inside `RgxCrudFieldHostContext.Provider value={{ inputId }}` (host id from props or generated) | Dispatching through `<ngx-decaf-*>` tag strings, duplicating the R03/R10 hook rules, applying the pipeline inside each selector child, or translating option HTML (stripHTML uniformly) |
| 5. `DecafCrudForm` contract | `DecafCrudForm` accepts `IFormFieldBaseProps` plus `theme?: ThemeOverride<ICrudFormTheme>`, `childrenDefinitions`-free `children?: ReactNode` (template-mounted content), `node?: IRgxNode`, `action?`, `handlers?`, `buttons?: ICrudFormButtons` (`submit`/`clear`/`delete`/`secondary` with `label`/`text`/`event`/`icon`/`iconSlot`/`expand`/`color`/`fill`/`disabled`), `showCancelButton?`, `helperText?: string \| ((model) => string)`, `gap?: FormLayoutGap`, `flexMode?`, `card?` (default `"blank"`), `fullscreen?` (default `false`), `target?` (default `"_self"`), `isModalChild?`, `ref?: React.Ref<DecafCrudFormHandle>`; root is `div.dcf-crud-form-component` + `className` in every branch wrapping one `DecafCard` (inside `DecafContainer fullscreen` when fullscreen); CREATE/UPDATE render `<form data-testid="crud-form" class="dcf-form-grid <operation>" id="container-<uid>" noValidate target>` with `DecafLayout` (`layoutGrid` + `layoutRowGap` classes, `gap`, `flexMode`, `match`, `borders`, `rows`, `cols`, `breakpoint`, `operation`, `modelId`, `parentForm`) over the node children, helper, and the buttons row (`buttonsGrid`): clear/back button, secondary button, submit button (`type="submit"`); READ/DELETE render `<section data-testid="crud-form" class="dcf-form-grid read\|delete" id="<uid>">` with layout, helper and clear + delete (only `operation === "delete" && modelId`); `resolvedFormGroup` = `formGroup ?? parentForm ?? node.session.formGroup`; `submitText` order action literal, `login` handler (or single login key), `buttons.submit.label` (strip `${locale}.` prefix), `operation.toLowerCase()`, `submit`, translated under `locale` (default `"component.crud_form"`) unless action literal; clear shown when `showCancelButton \|\| buttons.clear` truthy or both undefined, label `buttons.clear.text \|\| "common.back"`; button defaults submit `primary`/`solid`/expand `action ? "block" : "default"`, clear `default`/`clear`/`default`, delete `danger`/`solid`/`default` + text `"common.delete"` + icon `"trash"`, secondary `primary`/`solid`/`default`; icons slot before label unless `iconSlot === "end"`; submit resolves event name `eventName \|\| action \|\| login (when handler key) \|\| single handler key \|\| ComponentEventNames.Submit`; invalid submit returns `false`, emits `onSubmitInvalid` + `node.emit("submitInvalidEvent", payload)`; a registry-disabled submit never reaches `submit` and emits no invalid event; registry resets after submit completes and on operation change; `handleDelete` emits submit event with role `delete`; secondary click emits submit event named `buttons.secondary.event \|\| "secondary"`; `gap` = input ?? model props `gap` ?? `medium` through `resolveFormLayoutGap` with `FORM_LAYOUT_GRID_GAPS` and `layoutRowGap[gap]`; `flexMode` = input ?? model props `flexMode` ?? `false`; `fieldOptions` store published to `session.globals` and handle | For-angular Angular template syntax, re-creating a form group per render, a wrapper around the form besides the single root (className must survive every branch), or skipping the invalid event for a modal child |
| 6. `DecafSection` contract | `DecafSection` accepts `DecafCrudForm`-compatible layout props without form props: `theme?: ThemeOverride<ISectionTheme>`, `children?`, `node?`, `className?`, `framed?` (default `false`), `outline?`, `rounded?`, `padding?: SectionPadding`, `centered?` (default `true`), `match?` (default `false`), `borders?` (default `false`), `gap?: FormLayoutGap` (default `small`), `flexMode?`, `rows?`, `cols?`, `breakpoint?`, `includeHidden?`, `isModalChild?`, `uid?`, `locale?`, `enableDarkMode?`; renders one `<section data-testid="section" id={uid}>` with classes `root`, `outline` when `outline ?? framed`, `rounded` when `rounded ?? framed`, `padding(padding ?? (framed ? "default" : "blank"))`, `className`; inside one `DecafLayout` with classes `layout`, `match` (when match) else `centered` (when centered), `flex` only in flex mode, layout `operation="read"`, `gap` grid preset, `flexMode`, `rows`, `cols`, `borders`, `breakpoint`, `match`, `isModalChild`, `children` from node children; no form group, helper, button or card; `uid` on the host only | Extending `DecafCrudForm` through class inheritance or rendering its card/form branches (React function components; section has no form semantics), or duplicating the layout width rules |
| 7. `DecafCrudWizard` contract | `DecafCrudWizard` accepts `IFormFieldBaseProps` plus `theme?: ThemeOverride<ICrudWizardTheme>`, `paginated?` (default `true`), `notifyOnInvalidSubmit?` (default `false`), `pages?: number \| CrudWizardSection[]` (default `1`), `pageTitles?: CrudWizardSection[]` (default `[]`), `startPage?` (default `1`, coerced `\|\| 1`), `gap?`, `flexMode?`, `operation?` (default `"create"`), `locale?` (default `"component.crud_wizard"`), `handlers?` (`pageChange` gate), `onPage`, `onSubmit`, `onListen`, `ref`: `DecafCrudWizardHandle { handleNext(lastPage?: boolean): void; handleBack(): void }`; page titles resolve `pages` array -> `pageTitles` -> synthesized numeric pages (min 1); child `props.page` clamped `[1, total]`; `currentPage` from clamped `startPage`; paginated branch renders `nav[aria-label="component.crud_wizard.steps"]` with one badge per page (`stepActive`/`stepPassed`/`stepUpcoming`, `aria-current="step"` on the active page), connectors (`stepConnector`/`stepConnectorPassed`), translated step titles/descriptions, current-step heading, `DecafLayout` for the active page children, the buttons row: Back (`fill="outline"`, disabled page 1 or busy, clicks `handleBack`) and Next/Submit (`color="primary"`, disabled busy, clicks `handleNext(isLastPage)`), the busy spinner with `.saving` label inside Next, and projected `children` between Back and Next; sectioned branch (`paginated=false`) renders one `section` per title with section title/description and its page layout plus Cancel/Submit buttons, nothing projected; `handleNext`: validates the active group, invalid returns (modal child + `notifyOnInvalidSubmit` emits `ValidationError` under `ComponentEventNames.ValidationError`), valid emits `pageEvent { page, total, data: pageData(), completed: true, direction: "next" }`, then runs gate `handlers.pageChange` (`CRUD_WIZARD_PAGE_CHANGE_HANDLER`) bound to the component; synchronous `false`/throw keeps the page (throw logs), truthy/undefined advances, a promise sets busy (`aria-busy="true"`, disables both buttons, ignores further calls, rejection logs and clears, destroy ignores the answer); advancing emits shown-page `pageEvent { completed: false, direction: "next", data }` and on the last page emits submit with the merged flat payload `Object.assign({}, ...Object.values(getFormData(root)))` (FormArray root) and `action() \|\| ComponentEventNames.Submit`; `handleBack` is a no-op on page 1 or busy, moves to previous page and emits shown-page `pageEvent` (`direction: "back"`), in sectioned mode delegates reset; nested wizard resolves its own FormArray at `childOf`; hidden children (`visibility.hidden`/`renderSatisfied: false`) filtered unless `includeHidden`; `pageEvent` never reuses the `pageChange` key | Reusing the legacy `RgxSteppedForm`, a router-driven wizard, or calling the gate twice under a double click |
| 8. `DecafFieldset` contract | `DecafFieldset` accepts `IFormFieldBaseProps` plus `theme?: ThemeOverride<IFieldsetTheme>`, `name?` (default `"FieldsetComponent"`), `locale?` (default `"component.fieldset"`), `gap?`, `flexMode?`, `customTypes?`, `description?`, `multiple?` (default `true`), `max?`, `required?` (default `false`), `ordenable?` (default `true`), `editable?` (default `true`), `pk?` (default `""`), `repository?`, `_data?`, `childOf?`, `mapper?`, `title?`, `rows?`, `cols?`, `borders?`, `breakpoint?`, `includeHidden?`, `isModalChild?`, `ref`: `DecafFieldsetHandle { handleCreateItem(): Promise<void \| boolean>; handleUpdateItem(index: number): void; handleCancelUpdateItem(): void; handleRemoveItem(index: number, confirmed?: boolean, value?: KeyValue): Promise<void>; handleClear(event?: Event): void; handleReorderItems(event: { detail: { from: number; to: number; complete?: () => void } }): void; handleItemAction(index: number, event: { action?: string }): Promise<void> }; init forces `multiple=false` when `max===1` and `ordenable=false` when not multiple, resolves its own group through `childOf` (walking dotted path to the FormArray) or a direct FormArray `parentForm`/session group, disables only that FormArray while multiple, and records whether `pk` was bound explicitly (`pkExplicit`); mapper derives `{ title: pk \| first key, description: second distinct key, index: "index" }` and gains `{ [pk]: pk }` when `pk` is bound; edit branch (`create`/`update` or `!multiple`): `div` with `component` class + operation class, `dcf-empty` when no items, `dcf-open` while open, id `<name.toLowerCase()>-fieldset`, role `group` in form operations else `region`, one `DecafCard` (`color="transparent"`, `boxShadow="none"`, size `borders ? "small" : "blank"`, `borders`, `divider=false`) containing header row (`DecafCardTitle` with `ariaLevel={3}` and `content` title/name translated, description, clear button for `!required && create && multiple` with `fill="clear"` `size="small"`, `invisible` while closed, `aria-label` `locale.clear_items`/`locale.hidden_form`), form area (`formArea`, hidden when `items.length === max && !updatingItem`) rendering the active-page layout definition (door 3), item list when `multiple && items.length` inside `IonList` (`fieldsList`, `lines="none"`) -> `IonReorderGroup` (`disabled={!!updatingItem}`, `onIonReorderEnd` -> handleReorderItems) with one row per item (`itemCard` plus `not-unique`/`updating` states, `title` attribute pk), `itemWrap` holding the item title/description, edit/delete `DecafButton` with `DecafIcon` (`aria-label` translated), and when `ordenable` an `IonReorder` handle (`dragHandle`) with a focusable `DecafIcon` (`switch-vertical`, `data-fieldset-handle`, disabled under 2 items or updating, `ariaLabel` `locale.reorder`, ArrowUp/ArrowDown -> `handleKeyReorder` moving items + FormArray controls and focusing the landed handle), not-unique box (`notUniqueContainer`/`notUniqueIcon`/`notUniqueText` with `locale.not_unique` `{ "0": value }`), max message (`maxMessageContainer`/`maxMessageText`/`maxMessage.pending\|reached` with `locale.max_items`/`locale.max_items_reached` `{ "0": max }`), buttons row (`buttonsRow`, add button `fill="light"` `color="primary"` `addButton` with `ti-code-plus`, aria-label `locale.create_item`, label `locale.add`/`add_first`/`show_form`, hidden at max; updating row shows cancel/update buttons); read branch (`read`/`delete` with `multiple`): refreshing renders `loadingContainer` `role="status"` `aria-busy="true"` translated `loadingLabel` with `IonSpinner name="crescent" color="primary"`, else one `DecafCard` (`size` from borders, transparent, no shadow) with title/description and each item in `readItem` (`dcf-accordion` when multiple) rendering a `DecafLayout` over that entry's child definitions (gap `collapse`, per-item flexMode/borders, session, operation, model, modelId); `handleCreateItem`: opens the form on first call, ignores an empty group, validates the active group (`validateFields`), checks uniqueness (`isUniqueOnGroup` with create/update + updating index), duplicates set `isUniqueError = value[k] \|\| undefined` and add nothing, valid commits via `setValue` and appends a group bounded by `max` (update saves in place and re-points active index to the trailing group); `handleUpdateItem` snapshots the group, sets `updatingItem` with `index`, activates; `handleCancelUpdateItem` patches the snapshot back, clears updating, re-points the trailing group; `handleRemoveItem`: persisted (`pkExplicit` + non-empty pk value + repository) and not confirmed asks `presentModalConfirm({ data: { item: translated title \| name, pk, uid: value[pk] } }, ActionRoles.delete)`, confirm recurses with `confirmed=true`, cancel keeps; removes from items and FormArray (`removeAt`, or clears the only group's controls), calls `setValue`, emits DELETE submit event once for repository-backed UPDATE persisted values (`listenEvent` payload `{ name: SubmitEvent, role: delete, component: name, handler: handlers[Submit] \|\| undefined, data: value, context: { repository, modelName: name } }`), opens a trailing empty group when items remain and max allows, else `handleClear`; `handleClear` disables the group, opens false, clears items/value/activePage/index; refresh from `_data`: READ/DELETE maps each entry to its visible child definitions with `value`, CREATE/UPDATE fills FormArray groups (adding when data exceeds), applies `setValue` retention filter (keep `group.disabled \|\| group.valid \|\| persisted \|\| (index < lastIndex && hasValue)` and non-empty values), objects without a parser run as values; `activatePage` copies child definitions with `activeFormGroupIndex`, `arrayItem: multiple`, and when `multiple && create/update` the active group `formGroup`, `formControl = group.get(child.props.name)` and `value`; restores declared child `props.multiple` untouched; `handle` exposes theme override over every slot | Using the legacy `RgxFieldset` or `RgxListItem` (B-P1: old pattern, R14 rewrites it), skipping the confirm modal for persisted items, or overwriting child `multiple` with the array-item marker (BUG-22-12-2026-06) |
| 9. `DecafAddProperties` contract | `DecafAddProperties` accepts `className?` (default `""`), `enableDarkMode?` (default `true`), `uid?` (default `""`), `locale?` (default `""`), `refreshing?` (default `false`), `inputObject?: Record<string, unknown>` (default `{}`), `readonlyProperties?: readonly string[]` (default `[]`), `theme?: ThemeOverride<IAddPropertiesTheme>`, `onObjectBuild`, `onLocaleChange`, `onRefreshingChange`, `onListen`; state: `newKey`, `newValue`, `builtObject`, `rowDrafts`, `deletedKeys`; `rows()` derives `{ key, value: draft ?? formatValue(snapshot[key]), readonly }` from `{ ...inputObject, ...builtObject }` minus deleted keys; `snapshot` excludes deleted keys (tombstones inherited keys so they never resurrect); `modifyProperty(key, value)` ignores empty/readonly keys, commits the value, clears the draft and emits the built object; `deleteProperty(key)` ignores empty/readonly, tombstones the key, clears the draft, emits, announces `component.add_properties.property_removed { name }` and requests focus; `buildObject()` adds the new pair (clearing the tombstone of a re-added key), emits, announces `property_added { name }`, focuses the new row value and resets both new inputs (signals and field values); `resetNewProperty()` clears both inputs and focuses the add-row name; `constructObject(newKey, newValue)`, `objectKeys()`, `builtObjectValue(key)`, `handleNewKeyChange`, `handleNewValueChange`, `handleRowValueChange` exported behaviourally; markup composes four `DecafInputField` positions (existing row name readonly, existing row value editable unless readonly, new name, new value) and four round clear `DecafButton` (`shape="round"`, `fill="clear"`, colors `success`/`error`/`success`/`error`) wrapping `DecafIcon` `check`/`x`/`check`/`x` with `aria-hidden="true"`, `ariaLabel` translated `component.add_properties.{save,delete,add,cancel}` with `{ name }`, `data-add-properties-*` markers; readonly rows render a separate translated `DecafLabel` caption (no `for`) + readonly input and disabled actions; new rows render only when `newKey` is non-empty; one `div[role="status"][aria-live="polite"]` `sr-only` region cleared then set; labels/placeholders from `component.add_properties.*` in en and pt; focus targets resolved after render through the `data-add-properties-*` markers, falling back to the add-row name input when disabled/missing | Keeping control-owned theme slots (`label`, `input`, `saveButton`, `removeButton`), raw `<input>`/`<button>`, or `[label]` on a readonly field (dangling `for`) |
| 10. `DecafFileUpload` contract | `DecafFileUpload` accepts `IFormFieldBaseProps` plus `theme?: ThemeOverride<IFileUploadTheme>`, `name?` (default `"FileUploadComponent"`), `locale?` (default `"component.file_upload"`), `subType?` (default `"text"`), `multiple?` (default `false`), `valueType?: "base64" \| "files"` (default `"base64"`), `buttonLabel?`, `size?: "large" \| "small" \| "default"` (default `"large"`), `position?: FlexPosition` (default `"center"`), `accept?: string \| string[]` (default `["image/*"]`), `showIcon?` (default `true`), `enableDirectoryMode?` (default `false`, forces `multiple`), `previewHandler?`, `maxFileSize?: number` (default `1`, MB converted once to bytes without mutating the prop); hidden `<input type="file" id="<inputId>-file-input" accept=resolveAcceptAttribute(accept) multiple? webkitdirectory? hidden onChange>`; `handleSelection` clears errors, `handleSelectionConfirm` validates each file with `validateFileConstraints(file, accept, bytes)` (valid files kept; rejected push `{ name, error, size }`), appends when multiple/directory else replaces with `validFiles[0] \|\| []`, sorts images after non-images, serializes to `value` and control (`setValue`), refreshes previews, emits `onChange { value, name: ComponentEventNames.Change, component: name }`, resets input value; accept label formats `*` -> `any`, `mime/*` -> capitalized family, extension/exact mime without dot; `dropArea` classes `base + dcf-flex-{position} + dcf-text-{position} + dcf-{size} + one of dragging/hasFiles/empty`; dragenter/over/leave counter, a non-empty list never re-enters drag and ignores drops, drop processes like a selection; serialization: base64 JSON string of data URLs, files JSON string of `{ name, size, type, source }`, an unreadable entry serializes `undefined`; restore parses JSON, non-JSON logs and degrades empty, data-URL strings restore as `{ name: "file", type: mime, source }`, files records restore metadata intact, invalid strings drop; `handleClear` clears files/preview/errors, `setValue(null)` and emits; clear-all never opens the picker; `handleRemove(i)` drops entry i, re-serializes (`null` when empty), refreshes preview when `files.length <= 2`, emits once; preview: `previewHandler(component, { data: file })` checked before every branch, image only for validated `data:image/*;base64` -> `presentModal` lightbox with `dcf-file-preview`, XML decoded via `atob` + `escapeHtml` in `<pre>` inline modal, undecodable/non-image no-op; READ branch (`read`/`delete`? reference is `operation !== create && !== update` i.e. `read` and `delete`; keep `["create","update"].includes(operation)` as the edit branch): no drop area, `IonLabel` with translated label, empty message or `IonSkeletonText` while `refreshing`/not initialized, one row per file with `readRow`/`readThumb`/`readThumbImage`/`readName`/`readEnd` and click/Enter/Space preview; per-file errors render as error cards beside the selection in single mode too; destroy resets local state only; theme slot `removeIconSize` feeds the remove icon size | The legacy `RgxFileUpload`, raw HTML parsing of stored XML into the modal sink, accepting any string as a data URL, or turning the label into a locale anchor (`name` is the field name) |
| 11. Legacy removal and caller migration | Delete `src/lib/components/stepped-form/` (`RgxSteppedForm`), `component-renderer/` (`RgxComponentRenderer`), `model-renderer/` (`RgxModelRenderer`), `crud-field/RgxCrudField.tsx` + `crud-field.component.css`, `crud-form/RgxCrudForm.tsx` + `crud-form.component.css`, `fieldset/RgxFieldset.tsx`, `file-upload/RgxFileUpload.tsx`; remove `RgxRenderingEngine.render`, `fromFieldDefinition`, `renderFieldDefinition`, `renderChildren`; remove `RgxFormService.get`, `remove`, `mountFormIdPath` and the legacy instance half (constructor, `controls`, `values`, `validation`, `listeners`, `revision`, `formId`, `parent`, `hiddenControlPaths`, `getFormIdPath`, `getParent`, `addChild`, `addFormControl`, `registerHiddenControl`, `clearHiddenControl`, `isHiddenControlPath`, instance `validateFields`, `getParsedData`, `reset`, `setValue`, `getValue`, `validate`, `isValid`, `subscribe`/notify); drop `formProvider` from `RgxFormDirective`; `DecafLayout` drops `childrenDefinitions`, `formProvider`, `operation` and its legacy definition branch; migrate `DecafModal` (`:716`, `:724`), `DecafOffcanvas` (`:666`, `:672`), `RgxDashboard` (`:417`), `BaseChart` (`:202`), `DswSettingsDrawer` (`:167`) and `demo/pages/{DashboardPage,FieldsetPage,StepsFormPage,ModelPage}.tsx` + `demo/components/DemoForm.tsx` to `DecafRenderer`, `DecafCrudForm`, `DecafCrudField` with import/call updates only; delete legacy tests proven by the removed code and port the survivors (`tests/unit/components.spec.tsx`, `components-behavior.spec.tsx`, `crud-field-provider-sync.spec.tsx`, `form-validation-parity.spec.tsx`, `engine.spec.ts`, `validation.spec.ts`, `rendering.spec.tsx`, `visibility.spec.tsx`, `components/layout.spec.tsx`, `components/modal.spec.tsx`, `engine/core/tree.spec.tsx`) | Keeping the legacy components/engine path/static registry (C-P1: fails the row deliverables, tag collision) or deleting the seven `Rgx*Directive` classes now (C-P3: R16 scope, breaks R15) |
| 12. Registration, barrels, guards and contract fixtures | `register-defaults.ts` registers the seven tags to the seven components; `src/lib/components/index.ts` exports the seven components, their props types, theme constants/interfaces and `SectionPadding`/`AddPropertiesFocusTarget`/`CrudFormComponentClass`; `src/lib/public-apis.ts` keeps re-exporting the barrels; `tests/unit/surface.spec.ts` lists the seven components and the seven theme constants and drops the removed `Rgx*` names; `tests/unit/rendering.spec.tsx` lists the seven tags and drops the legacy ones; `tests/unit/engine/support/crud-fixtures.tsx` registers `ngx-decaf-spec-list` (list-like fixture rendering `model`/`operation`/`title`) and `ngx-decaf-spec-switcher` (renders one `DecafRenderer` per child definition with `parentForm`, `children`, `operation`, `globals`), reuses `registerRendererFixtures` from `renderer-fixtures.tsx` for `ngx-decaf-spec-item` and never claims a production selector | Exporting only per-folder, aliases for old names (W6), or registering fixture tags over production selectors |

- Nothing else in this change is hard to reverse (components, hooks and specs are source; theme constants are data).

## Criteria

"Contract <name>" is the for-angular file `src/lib/engine/contract/<name>-contract.spec.ts`; its cases are ported to
`tests/unit/engine/contract/<name>.spec.tsx` (React fixtures where for-angular uses list/switcher components). Test
names in `checks.md` are the names the specs must use. Every component is a function component with no `forwardRef`,
renders under `StrictMode` and on the server without `window`, and exposes `theme` overrides through `mergeTheme`.

### S1: `DecafCrudField` (P1)

The field adapter dispatches by type, resolves its control, runs the options pipeline and renders error and helper.

**Acceptance Criteria**

1. The `src/lib/components/crud-field/` folder SHALL contain `DecafCrudField.tsx`, `theme.ts`, `README.md` and
   `DecafCrudField.stories.tsx`; `theme.ts` SHALL export `ICrudFieldTheme` and `crudFieldTheme` with the door 2
   slots, only `import type` lines, deep-equal to the reference; `DecafCrudField` SHALL be registered as
   `ngx-decaf-crud-field`, accept door 4 props and callbacks, and expose the stories of the reference set (Default,
   Types, States, TextField, NumberField, PasswordField, TextareaField, RadioField, SelectField, MultiSelectField,
   FileField, FileUploadField, Disabled, Validation error, Validation message, Error prefix, Option sources,
   Options mapper, Theme override, Dark mode).
2. WHEN `DecafCrudField` renders a type THEN the component SHALL dispatch to `DecafPin` (forwards `length`/`isCodeHidden`/
   `onlyNumbers`/`mustConfirmCode`/`reasonText`/`reasonPosition`/`showIcon`), `DecafPasswordField`, `DecafTextArea`,
   `DecafRadio` (`mode`), `DecafSelect` or `DecafMultiSelect` (`multiple`), `DecafCheckbox` (`switcher`),
   `DecafFileUpload` (`multiple`, `accept` default `["image/*"]`), `DecafFileInput` (`accept`), or `DecafInputField`
   for every other type, forwarding `name`, `formGroup`, `formControl`, `label`, `value`, `readonly`, `disabled`,
   `required`, `className`, `operation`, `ariaDescribedBy` (helper id while `helperText`) and the type props.
3. WHEN the control is resolved THEN it SHALL follow `formGroup ?? parentForm ?? node.session.formGroup` with lookup
   `path || name`, seed a checkbox group from `checked` options when the value is not an array, and update both the
   field value and the control (set + dirty when changed) on child input/change/selection events while forwarding
   `onInput`/`onChange`/`onBlur`/`onFocus` and `node.emit`; a single-file child SHALL carry only the name without
   overwriting the control.
4. WHEN selector options resolve THEN the single source `registryEntry ?? options` SHALL win; a resolver SHALL run
   once per new function reference and stale/destroyed settlements SHALL be dropped; a rejected resolver, a model
   class without repository or a non-array result SHALL keep the fallback and throw nothing; a model-class result
   SHALL query its repository with `orderBy(updatedAt | createdAt | pk, OrderDirection.DSC)`.
5. WHEN option rows pass the pipeline THEN the pipeline SHALL run `optionsMapper` (function per row or key map through `dataMapper`; `{}`
   defaulting to `{ value: pk, text: pk }` only for the repository source) first, then translation when
   `translatable` (text containing `options` translated as-is, else the label-derived key), `stripHTML`, and flag
   normalization `{ value, text, checked: false, hidden: false, disabled: false }`; a SELECT non-required row SHALL
   prepend `{ value: "", text: "", disabled: required }` and clear an empty non-required value to `""`; a string
   source SHALL render no options and hide the closest `.dcf-grid-col`.
6. WHEN the field is invalid THEN it SHALL render `DecafFieldError` with `getErrors() || errorMessage` alongside the
   translated helper (both while invalid, helper alone once valid), one error message per field whose text follows the
   currently failing validator, with instance-unique error/helper ids linked by `aria-describedby` (error id then
   helper id) and the error carrying `role="alert"`; attributes SHALL be absent once valid.
7. WHEN the field visibility resolves `visibility.hidden === true` THEN the wrapper SHALL render hidden and
   `dcf-hidden`; an authored boolean `hidden` SHALL be ignored; the wrapper SHALL provide
   `RgxCrudFieldHostContext` with its instance `inputId`; and a `theme` override SHALL replace every slot through
   `expectThemeOverrideRendered`.

### S2: `DecafCrudForm` and `DecafSection` (P1)

The form container renders its branches, buttons and submit contract; the section renders a themed layout wrapper.

**Acceptance Criteria**

8. The `crud-form` and `section` folders SHALL each contain `Decaf<Name>.tsx`, `theme.ts`, `README.md` and
   `Decaf<Name>.stories.tsx`; `theme.ts` SHALL export the door 2 interfaces/constants with only `import type` lines,
   deep-equal to the reference; both SHALL be registered (`ngx-decaf-crud-form`, `ngx-decaf-section`) and shipped with
   their reference stories plus a `DecafSection` story (AD-008).
9. WHEN `DecafCrudForm` renders THEN the root `div.dcf-crud-form-component` SHALL carry `className` in every branch
   and wrap one `DecafCard` of size `card` (default `blank`) inside `DecafContainer fullscreen` only when `fullscreen`;
   CREATE/UPDATE SHALL render `<form data-testid="crud-form" class="dcf-form-grid <operation>" id="container-<uid>"
   noValidate target>` with `DecafLayout` over the node children (`layoutGrid` + `layoutRowGap`), translated helper,
   and the buttons row; READ/DELETE SHALL render `<section data-testid="crud-form" class="dcf-form-grid read|delete"
   id="<uid>">` with layout, helper, clear button and the delete button only when `operation === "delete" && modelId`.
10. WHEN `DecafCrudForm` resolves its labels THEN the submit label SHALL follow action literal, `login` handler (or
    sole handler key), `buttons.submit.label` with the `${locale}.` prefix stripped, `operation.toLowerCase()`,
    `submit`, translated under `locale` (default `component.crud_form`); the clear button SHALL render when
    `showCancelButton || buttons.clear` is truthy or both are undefined, label `buttons.clear.text || "common.back"`;
    every button SHALL resolve defaults submit `primary`/`solid`/expand `action ? "block" : "default"`, clear
    `default`/`clear`/`default`, delete `danger`/`solid`/`default` with `common.delete` and icon `trash`, secondary
    `primary`/`solid`/`default`; configured icon/iconSlot SHALL place the `DecafIcon` before or after the label.
11. WHEN the form submits THEN `useRgxForm.submit` SHALL run with event name `action || login (handler) || sole
    handler key || ComponentEventNames.Submit`; an invalid form SHALL return `false` and emit `onSubmitInvalid` plus
    `node.emit("submitInvalidEvent", payload)`; a registry-disabled submit SHALL be a hard gate that never reaches
    validation and emits no invalid event; the runtime registry SHALL reset after submit completes and on operation
    change; clicking Delete SHALL emit one submit event with role `delete`; clicking the secondary button SHALL emit
    one submit event named `buttons.secondary.event || "secondary"` and never reuse `action`.
12. WHEN `fieldOptions` changes through the ref handle (`setFieldOption`/`resetFieldOptions`) THEN the store SHALL
    publish to `session.globals.fieldOptionsRegistry`, `DecafCrudField` of that name SHALL re-render with the new
    options (array immediately, resolver when settled, new reference re-run), and resetting SHALL fall back to the
    declared options.
13. WHEN `DecafCrudForm` resolves layout THEN `gap` SHALL be `input ?? model props.gap ?? "medium"` mapped through
    `resolveFormLayoutGap` and `FORM_LAYOUT_GRID_GAPS` with `layoutRowGap[gap]`, `flexMode` SHALL be `input ?? model
    props.flexMode ?? false` (input wins both directions), nested grids SHALL keep their own gap, and a `theme`
    override SHALL replace every slot through `expectThemeOverrideRendered`.
14. WHEN `DecafSection` renders THEN it SHALL render one `<section data-testid="section" id={uid}>` with `root`,
    `outline` (`outline ?? framed`), `rounded` (`rounded ?? framed`), `padding(padding ?? (framed ? "default" :
    "blank"))` and `className`; inside one `DecafLayout` with `operation="read"`, `gap` (default `small`), `flexMode`
    (`input ?? model props.flexMode ?? false`), `rows`, `cols`, `match`, `borders`, `breakpoint`, `isModalChild` and
    children from the node children, carrying `layout`, `centered` (default true, dropped when false or when match),
    `match` and `flex` only in flex mode; it SHALL render no form group, helper, button or card, and `uid` SHALL appear
    on the host only; a `theme` override SHALL replace every slot.

### S3: `DecafCrudWizard` (P1)

The wizard paginates, gates and submits, and projects actions.

**Acceptance Criteria**

15. The `crud-wizard` folder SHALL contain `DecafCrudWizard.tsx`, `theme.ts`, `README.md` and
    `DecafCrudWizard.stories.tsx`; `theme.ts` SHALL export `ICrudWizardTheme` and `crudWizardTheme` (23 slots,
    `layoutRowGap` map) with only `import type` lines, deep-equal to the reference; the component SHALL be registered
    as `ngx-decaf-crud-wizard` and ship the reference stories plus Theme override.
16. WHEN paginated THEN the wizard SHALL resolve titles (`pages` array -> `pageTitles` -> synthesized numeric pages
    min 1), clamp each child `props.page` to `[1, total]`, start at clamped `startPage || 1`, render the step list
    (`nav` `aria-label` translated `component.crud_wizard.steps`, badge tokens `stepActive`/`stepPassed`/
    `stepUpcoming`, `aria-current="step"` on the active page, `stepConnector`/`stepConnectorPassed`, translated step
    titles/descriptions), the current-step title/description, the active-page `DecafLayout`, Back (`fill="outline"`,
    disabled on page 1 or busy) and Next/Submit (`color="primary"`, disabled busy, busy `DecafSpinner` label
    `locale.saving`); Back SHALL move to the previous page on a page > 1 without validating.
17. WHEN Next runs on a valid page THEN the wizard SHALL emit `pageEvent` `{ page, total, data: pageData(),
    completed: true, direction: "next" }` before the gate; when no gate exists it SHALL advance (emitting
    `pageEvent { completed: false, direction: "next", data }` for the new page) or, on the last page, emit one submit
    event with `Object.assign({}, ...Object.values(getFormData(root)))` and `action || ComponentEventNames.Submit`;
    Back SHALL emit `pageEvent { completed: false, direction: "back", data }`; an invalid page SHALL advance nothing and
    an invalid modal child with `notifyOnInvalidSubmit` on the final page (or sectioned Submit) SHALL emit
    `ValidationError` under `ComponentEventNames.ValidationError` instead of submitting.
18. WHEN the page gate (`CRUD_WIZARD_PAGE_CHANGE_HANDLER = "pageChange"`) runs THEN the wizard SHALL keep the page and its data only for `false`, a rejected promise or
    a synchronous throw (throw/rejection logged); `true`/`undefined` SHALL advance;
    while a promise is pending the wizard SHALL be busy (`aria-busy="true"`, both buttons disabled, further
    `handleNext`/`handleBack` ignored), a rejection SHALL clear busy and log, and a destroy SHALL ignore the settled
    answer; with no gate the move SHALL be synchronous.
19. WHEN `paginated` is false THEN the wizard SHALL render every section (title, description, its page layout) at
    once, Back SHALL delegate reset (`handleReset`), Submit SHALL run the same `handleNext(true)` path once (one
    completed `pageEvent` with every section data, then submit), and nothing SHALL be projected; in paginated mode
    projected `children` SHALL render between Back and Next on every page and the row SHALL keep Back and Next only
    when nothing is projected; a nested wizard SHALL resolve its own FormArray at `childOf`; hidden children
    (`visibility.hidden`/`renderSatisfied: false`) SHALL be filtered unless `includeHidden`; a `theme` override SHALL
    replace every slot.

### S4: `DecafFieldset` (P1)

The fieldset manages its FormArray across edit, read, reorder, confirm and clear flows.

**Acceptance Criteria**

20. The `fieldset` folder SHALL contain `DecafFieldset.tsx`, `theme.ts`, `README.md` and
    `DecafFieldset.stories.tsx`; `theme.ts` SHALL export `IFieldsetTheme` and `fieldsetTheme` (20 slots,
    `layoutRowGap`, `maxMessage` pending/reached) with only `import type` lines, deep-equal to the reference; the
    component SHALL be registered as `ngx-decaf-fieldset`, accept door 8 props and a `DecafFieldsetHandle`, and ship
    the reference stories plus Theme override.
21. WHEN the fieldset initializes THEN `max === 1` SHALL force `multiple` false, not-multiple SHALL force `ordenable`
    false, the own group SHALL resolve through `childOf` (dotted path walk to the FormArray) or a direct FormArray
    `parentForm`/session group, the FormArray SHALL be the only control disabled while multiple, `pk` SHALL be
    recorded as explicit before the mapper gains `{ [pk]: pk }`, the mapper SHALL derive `title` (explicit pk or first
    key), `description` (second distinct key) and `index`, and the locale SHALL default to `component.fieldset` (never
    the field `name`).
22. WHILE the edit branch renders (`create`/`update` or `!multiple`) THEN the root `div` SHALL carry the `component`
    class, the operation class, `dcf-empty` when no items, `dcf-open` while open, id `<name.toLowerCase()>-fieldset`,
    role `group` in form operations else `region`; one `DecafCard` (`color="transparent"`, `boxShadow="none"`, size
    `small` when `borders` else `blank`, `borders`, `divider=false`) SHALL carry the header (level-3 heading title
    `title || name` translated, optional description, clear button for `!required && create && multiple` with
    `aria-label` `locale.clear_items`/`locale.hidden_form`, `invisible` while closed), the form area (`formArea`,
    hidden when at `max` and not updating) with the active-page layout definition, the item list, the not-unique box
    (`locale.not_unique` `{ "0": value }`), the max message (`pending`/`reached`, `locale.max_items`/
    `locale.max_items_reached` `{ "0": max }`), and the buttons row (add button `fill="light"` `color="primary"`
    with `ti-code-plus`, `aria-label` `locale.create_item`, hidden at max; cancel/update buttons while updating).
23. WHEN the user adds or edits THEN the first add SHALL open the form without appending; an empty group SHALL add
    nothing; an invalid group SHALL add nothing; a duplicate (`isUniqueOnGroup` with create/update index) SHALL set
    `isUniqueError` to `value[pk] || undefined` and add nothing; a valid create SHALL append a group bounded by `max`
    and re-activate; an update SHALL save in place and re-point the active index at the trailing group; cancel SHALL
    patch the snapshot back and re-point; each active-page child SHALL carry `activeFormGroupIndex`, `arrayItem:
    multiple`, `formGroup`, `formControl` and `value` while its declared `props.multiple` stays untouched.
24. WHEN an item is removed THEN the fieldset SHALL open `presentModalConfirm` with `{ item: translated title || name, pk, uid: value[pk] }` under
    `ActionRoles.delete` for a persisted item (`pk` explicit + non-empty value + repository) not confirmed;
    `ActionRoles.delete`; cancel SHALL keep it and confirm SHALL recurse; a non-persisted item (or no repository) SHALL
    remove immediately with no modal and no event; a persisted removal in UPDATE with a repository SHALL emit one
    DELETE submit event (`name` SubmitEvent, `role` delete, `component` name, `handler` handlers[Submit], `data`
    value, `context { repository, modelName: name }`) and guards SHALL emit nothing; removing the first item SHALL
    preserve the second; removing the last item SHALL clear; removing at max SHALL open a fresh trailing group.
25. WHEN items are reordered THEN the fieldset SHALL move both the displayed items and the
    FormArray controls through drag (`handleReorderItems` from `IonReorderGroup` `onIonReorderEnd`) and keyboard
    (`ArrowUp`/`ArrowDown` on a focused handle, `data-fieldset-handle`), renumber 1-based indices, call `setValue`
    and move focus to the landed handle; the handle SHALL render only when `ordenable` inside `IonReorder` on the
    far right of the row and be disabled under 2 items or while updating.
26. WHILE the read branch renders (`read`/`delete` with `multiple`) THEN `refreshing` SHALL render the
    `loadingContainer` (`role="status"`, `aria-busy="true"`, translated loading label, `IonSpinner` `crescent`) and
    no item; otherwise one `DecafCard` (borders size, transparent, no shadow) SHALL render the title/description and
    one `readItem` per entry (`dcf-accordion` when multiple) with a `DecafLayout` of that entry's visible child
    definitions (gap `collapse`, per-item `flexMode`/`borders`, `operation`, `session`, `model`, `modelId`, entry
    values); an empty list SHALL show the translated `locale.empty`; hidden children SHALL be filtered unless
    `includeHidden`.
27. WHEN `_data` refreshes THEN READ/DELETE SHALL map each entry (a non-array foreign array normalizes to one block)
    to its visible child definitions with values; CREATE/UPDATE SHALL fill the FormArray groups (adding groups when
    data exceeds), run `setValue` retention (keep `disabled || valid || persisted || (index < lastIndex && hasValue)`
    and non-empty values, drop an invalid empty trailing group), and treat object entries as raw values without calling
    their parser; `handleClear` SHALL disable the group, close the fieldset and clear items, value, activePage and
    index; extraction SHALL serialize the FormArray as an ordered array omitting untouched rows and keeping partial
    and persisted rows; `theme` override SHALL replace every slot (including `maxMessage.pending/reached` and every
    `layoutRowGap` member).

### S5: `DecafAddProperties` (P1)

The properties editor composes the kit, keeps drafts and tombstones, and manages focus and announcements.

**Acceptance Criteria**

28. The `add-properties` folder SHALL contain `DecafAddProperties.tsx`, `theme.ts`, `README.md` and
    `DecafAddProperties.stories.tsx`; `theme.ts` SHALL export `IAddPropertiesTheme` (five layout slots),
    `IAddPropertiesRow`, `AddPropertiesFocusTarget` and `addPropertiesTheme` with only `import type` lines,
    deep-equal to the reference; the component SHALL be registered as `ngx-decaf-add-properties`, accept door 9 props
    and ship the reference stories.
29. WHEN the component renders THEN it SHALL compose four `DecafInputField` positions (existing row name always
    readonly, existing row value editable unless the key is in `readonlyProperties`, new-property name and value) and
    four round clear `DecafButton` actions (`shape="round"`, `fill="clear"`, colors `success`/`error`/`success`/`error`)
    wrapping `DecafIcon` (`check`/`x`/`check`/`x`, `aria-hidden="true"`), with zero raw `<input>` or `<button>` tags,
    each action carrying a unique translated accessible name with the row/draft name, and readonly keys enforced both
    in the template and in `modifyProperty`/`deleteProperty`.
30. WHEN rows render THEN `rows` SHALL derive one `{ key, value, readonly }` row per key of `{ ...inputObject,
    ...builtObject }` minus `deletedKeys` (draft value when present, committed value stringified otherwise), tracked by
    `key`; typing a row value SHALL update only its draft; saving SHALL commit via `modifyProperty` (clear the draft
    and emit through `onObjectBuild`/`node.emit("objectBuildEvent")`); deleting a key inherited from `inputObject`
    SHALL tombstone it so it leaves rows, `objectKeys()` and emitted objects until re-added through the new-property
    row.
31. WHEN the new-property row is used THEN a non-empty name SHALL reveal add and discard; add SHALL merge the pair,
    clear both inputs (signals and field values) and emit, re-enabling a previously deleted key; discard SHALL clear
    both inputs and focus the add-row name; both resets SHALL clear a value typed before the render saw it.
32. WHEN a field is labelled THEN editable fields SHALL pass `label` to `DecafInputField` whose label resolves the
    inner input id, readonly fields SHALL render a translated `DecafLabel` caption without `for`, and the rendered DOM
    SHALL contain no dangling `for`/`aria-describedby`/`aria-labelledby` and no duplicate ids; every icon action name
    SHALL be unique per row in both en and pt; the i18n keys SHALL exist in both catalogs.
33. WHEN add or delete happens THEN focus SHALL move to the new row value input after add and, after delete, to the
    next focusable row delete action else the previous focusable row delete action else the add-row name input
    (readonly rows skipped) with fallback to the add-row name when the target is disabled/missing; a single
    `aria-live="polite"` `sr-only` region SHALL announce `property_added`/`property_removed` cleared then set; a
    `theme` override SHALL replace every slot, `className` SHALL append to the root, `enableDarkMode`/dark palette SHALL
    work, control boxes SHALL derive from `--dcf-control-height`, and axe SHALL pass in light and dark.

### S6: `DecafFileUpload` (P1)

The file upload validates, serializes, restores and previews files across its branches.

**Acceptance Criteria**

34. The `file-upload` folder SHALL contain `DecafFileUpload.tsx`, `theme.ts`, `README.md` and
    `DecafFileUpload.stories.tsx`; `theme.ts` SHALL export `IFileUploadTheme` and `fileUploadTheme` (36 slots,
    `dropArea` state record, `removeIconSize`) with only `import type` lines, deep-equal to the reference; the
    component SHALL be registered as `ngx-decaf-file-upload`, accept door 10 props and ship the reference stories.
35. WHEN files are selected or dropped THEN an accepted and an oversized file SHALL keep only the accepted one,
    record the rejection, reset the input and emit `onChange`/`changeEvent` once; `accept` SHALL match `*`, `mime/*`,
    exact mime and extension forms; `multiple`/`enableDirectoryMode` SHALL append (directory forces multiple and
    `webkitdirectory`) while single SHALL replace; images SHALL sort after non-images; the select button and
    add-more SHALL click the hidden input whatever its id; the drop area SHALL be a `role="group"` with a translated
    `aria-label` and errors announced (`role="alert"`) without duplicate activation; a click with no root element
    SHALL be a no-op.
36. WHEN files serialize THEN the value SHALL be a JSON string of base64 data URLs or `{ name, size, type, source }`
    records, `previewFile` SHALL hold the first image data URL, an unreadable entry SHALL serialize `undefined`;
    restore SHALL parse the JSON (unparseable logs and degrades empty), map data-URL strings to `{ name: "file", type:
    mime, source }`, keep files-mode metadata and drop invalid strings; `handleClear` SHALL empty files, preview and
    errors and set the control to `null`; clear-all SHALL never open the picker; `handleRemove(i)` SHALL drop the
    entry, re-serialize (`null` when empty), refresh the preview when `files.length <= 2` and emit once; a files-mode
    value SHALL round-trip and adding a file SHALL keep the restored source.
37. WHEN files are previewed THEN `previewHandler` SHALL run before every branch; an image SHALL open the lightbox
    modal only for validated `data:image/*;base64` markup; XML SHALL open the inline modal as escaped `<pre>` text;
    invalid data URLs SHALL resolve `undefined` and never reach the value or event; non-image or undecodable content
    SHALL no-op; a hostile stored XML payload SHALL render inert and a quote-bearing URL SHALL never reach the lightbox
    markup; per-file errors SHALL render as cards (name and translated `max_size` with MB or `not_allowed` with the
    extension) in single mode too.
38. WHILE the edit branch renders THEN the drop area SHALL carry `base + dcf-flex-{position} + dcf-text-{position} +
    dcf-{size}` and exactly one state slot (`dragging`/`hasFiles`/`empty`), dragenter/over/leave SHALL use a counter and
    a non-empty list SHALL ignore drops and never re-enter dragging; the loading/empty hint SHALL show the translated
    drag description, accept label and size; AND in the READ branch (`read`/`delete`) no drop area SHALL render,
    `IonLabel` SHALL carry the translated label, empty SHALL show `locale.empty`, refreshing SHALL show
    `IonSkeletonText` and stored files SHALL render one row per entry (`readRow`/`readThumb`/`readThumbImage`/
    `readName`/`readEnd`) previewing on click/Enter/Space; destroy SHALL reset local state without touching the
    control; `name` SHALL never anchor the locale; a `theme` override SHALL replace every slot, the removal button
    SHALL carry an `aria-label`, and the rendered DOM SHALL have no dangling `for`/`id`.

### S7: legacy removal, contracts, guards and row gates (P1)

The legacy path is gone, callers are migrated, the four contracts close and the gates stay green.

**Acceptance Criteria**

39. WHEN the row completes THEN the tree SHALL contain no `src/lib/components/stepped-form/`, `component-renderer/` or
    `model-renderer/`, nor the old
    `RgxCrudField.tsx`/`crud-field.component.css`, `RgxCrudForm.tsx`/`crud-form.component.css`, `RgxFieldset.tsx` and
    `RgxFileUpload.tsx` SHALL be absent; `RgxRenderingEngine` SHALL expose no `render`, `fromFieldDefinition`,
    `renderFieldDefinition` or `renderChildren`; `RgxFormService` SHALL expose no `get`, `remove`, `mountFormIdPath`,
    constructor or legacy instance method while keeping the R03 statics; `RgxFormDirective` SHALL carry no
    `formProvider`; `DecafLayout` SHALL expose no `childrenDefinitions`, `formProvider` or legacy definition branch.
40. WHEN the library builds THEN the remaining callers SHALL render through
    `DecafRenderer`/`DecafCrudForm`/`DecafCrudField` with no import of a removed symbol -
    `DecafModal`, `DecafOffcanvas`, `RgxDashboard`, `BaseChart`, `DswSettingsDrawer`,
    `demo/pages/{DashboardPage,FieldsetPage,StepsFormPage,ModelPage}.tsx` and `demo/components/DemoForm.tsx`;
    `npm run typecheck` and `npm run build:prod` SHALL exit 0; the legacy tests proven by the removed code SHALL be
    deleted and the survivors ported with their assertions kept.
41. WHEN `tests/unit/engine/contract/child-model.spec.tsx` runs THEN it SHALL pass the for-angular cases (child own
    model kept, grid/flex layout inside fieldset from the child model, `@uichild` props beating the child decoration,
    declared props reaching the child, explicit READ fieldset under a CREATE root, list child keeping declared
    model/operation and sibling inheritance under UPDATE/READ) with the fixture list/switcher components.
42. WHEN `tests/unit/engine/contract/crud-form-read-hook.spec.tsx` runs THEN it SHALL pass the 1 case: a `@uichild`
    fieldset renders once in READ and in UPDATE and its `@uionrender` hook runs once per operation.
43. WHEN `tests/unit/engine/contract/multiple-fieldset-nesting.spec.tsx` runs THEN it SHALL pass the 1 case: nested
    multiple fieldsets keep their FormArrays, operations and enabled state isolated across add operations.
44. WHEN `tests/unit/engine/contract/root-tag.spec.tsx` runs THEN it SHALL pass the 2 cases: `ngx-decaf-layout` root
    renders one flex row with a column per field; `ngx-decaf-crud-form` root embeds the layout and renders the same
    columns.
45. WHEN registration and guards run THEN `registerDefaultComponents` SHALL register the seven tags,
    `src/lib/components/index.ts` SHALL export the seven components, theme constants/interfaces and the door 2 types,
    `tests/unit/surface.spec.ts` SHALL list them and drop the removed `Rgx*` names, `tests/unit/rendering.spec.tsx`
    SHALL list the seven tags and drop the legacy ones, and `crud-contract.spec.tsx` SHALL prove the folder pattern,
    type-only themes, SSR/StrictMode and no `forwardRef`.
46. WHEN the row gates run THEN the commands SHALL exit 0: `npm run lint`, `npx tsc --noEmit -p tsconfig.json`, `npm run test:all`,
    `npm run build:prod && npm run test:lib`, `npm run test:circular`, `node
    workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`, `npm run build-storybook` and `npm run
    build:demo` SHALL each exit 0; the five POLICY S2 specs SHALL stay green; the Storybook visual check SHALL open the
    new stories in light and dark at 375 px and 1280 px and its result SHALL be recorded in `REPORT.md` with no
    committed screenshots.

## Out of scope

| Excluded | Why |
| --- | --- |
| Rewriting `DecafListItem` and composing it inside fieldset/file-upload | R14 owns `list-item` (`src/lib/components/list-item/`); R13 renders its own rows (B-P2) and leaves `RgxListItem` untouched |
| List, table, pagination, searchbar, filter and `list`-driven components | R14 owns them; the child-model contract uses fixture list components until then |
| Removing the seven legacy `Rgx*Directive` classes, `DynamicModule`, `RgxEventEmitter` and the remaining old files/CSS | R16 (`lib-close`) owns them; R13 only drops the `RgxFormDirective.formProvider` type |
| Rebuilding the demo pages on the new shell/routes | R33 owns the demo rebuild; R13 makes the minimum import/call updates to keep the build green |
| `src/agent` removal, charts/calendar rewrites, builders entry | R17-R33 own them; R13 updates only their `RgxModelRenderer`/`RgxComponentRenderer` calls |
| `src/diagrams/**` | Out of the program (AD-010, W8) |
| Adding new dependencies or peer changes | None needed: `@ionic/react` 9.1+ and every React/Ionic package are already installed |

## Assumptions

| Assumption | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Engine form store resolution | `useRgxField`, `useRgxSelectorField`, `useRgxForm` fall back to `node.session?.formGroup`; the form/fieldset/wizard read it from the node; no new prop | The engine builds the child nodes and registers controls in `session.formGroup` before the form mounts; the R03 store is already on the session (`IRgxRenderSession.formGroup`) and the node handle exposes `session` | y |
| Field-options registry channel | A small store (`subscribe`/`getSnapshot`/`set`/`reset`) in `session.globals.fieldOptionsRegistry` plus a crud-form ref handle; the field reads it through `useSyncExternalStore` | R03 left `RgxCrudFieldHostContext` for R13; session globals reach any depth and a store subscribes without re-materializing the tree (for-angular uses a signal; React needs a subscription) | y |
| Handler-controlled disabled and field options channel | `DecafCrudFormHandle` on the React 19 `ref` prop (`setDisabled`/`resetDisabled`/`setFieldOption`/`resetFieldOptions`/`getDisabled`) | AD-004/E4 replaces the Angular component instance; function components with a `ref` prop are the repo pattern (`DecafSelectHandle`, `DecafLoadingHandle`) | y |
| Fieldset item actions without `DecafListItem` | Inline translated Edit/Delete actions on the item row with the theme classes, preserving the popover's READ/UPDATE/DELETE semantics and the confirm flow | R14 owns `DecafListItem` and R13 depends on R11/R12 only; B-P2 avoids coupling to a legacy component; listed in Differences | y |
| File-upload READ rows without `DecafListItem` | Own `readList`/`readRow`/`readThumb`/`readName`/`readEnd` rows with `IonLabel`/`IonSkeletonText` | Same reason as the fieldset; the theme slots already exist and the row is a plain click target | y |
| Contract fixtures | `tests/unit/engine/support/crud-fixtures.tsx` registers `ngx-decaf-spec-list` and `ngx-decaf-spec-switcher` and reuses R12's `registerRendererFixtures` for `ngx-decaf-spec-item`; never overrides a production selector | R12 proved the factory with fixture components; `ngx-decaf-list` is R14-owned and still the legacy `RgxList` | y |
| Legacy test handling | Delete tests whose only subject was the removed code; port surviving assertions to the new specs; keep the 11 existing contract files unchanged | W5: a row deletes what it replaces with the tests that proved it; `crud-form-read-hook` etc. are new files, the 11 existing contracts stay green | y |
| Output naming for model state | `useSyncExternalStore`-driven values for controlled props; model writes emit `on<Prop>Change` (`onLocaleChange`, `onRefreshingChange`) per the component skill | E8 and the `decaf-react-component` skill (`model` writes -> `on<Prop>Change`) | y |
| Storybook visual verification | New stories opened in light and dark at 375 px and 1280 px; recorded in `REPORT.md` with no committed screenshots | POLICY gates (screenshots not committed) and AD-008 (story per component) | y |
| Reference commit | Reference for this row is `a78bb4da`; the R13 reference path delta from `b618a724` and `14b1b470` is empty | The branch moved; the planner compared the R13 paths and updated `inventory.md` (`evidence/reference-delta.md`) | y |

**Open questions:** none - every point is covered by the owner decisions in `workdocs/ai/specs/STATE.md`, the POLICY
rules and the assumptions above.

## Differences from the source

- `DecafFieldset` renders its item row actions (Edit/Delete) inline with `DecafButton`/`DecafIcon` instead of nesting
  the list-item popover, because `DecafListItem` belongs to R14 (`ngx-decaf-list-item` remains the legacy
  `RgxListItem` until then); the item actions, confirm flow, DELETE event and theme slots match the reference.
- `DecafFileUpload` renders its READ rows with its own theme slots instead of projecting into `ngx-decaf-list-item`,
  for the same R14 reason.
- The `child-model` contract's list parts use the fixture `ngx-decaf-spec-list` and `ngx-decaf-spec-item` instead of
  the production `ngx-decaf-list`/`ngx-decaf-list-item`, which R14 owns; the `@uichild` precedence, declared model and
  operation claims are preserved.
- React components replace Angular signals/component instances with hooks, a `ref` handle (`DecafCrudFormHandle`,
  `DecafFieldsetHandle`, `DecafCrudWizardHandle`) and callback props mapped by E8; `node.emit` carries the same event
  names as the for-angular outputs.
- The field-options registry is a subscribable store in session globals instead of an Angular writable signal, and the
  crud-field host id travels through `RgxCrudFieldHostContext` (already in R03) instead of an Angular injection token.
- `DecafSection` ships a CSF3 story even though the for-angular section folder has none, to satisfy AD-008/C1.

## Sources

- [POLICY.md](../for-react-new-pattern-program/POLICY.md) - E1-E14, C1-C12, I3, S1, S2, W2-W8, gates of every row
- [STATE.md](../../STATE.md) - AD-004, AD-005, AD-008, AD-009, AD-014, AD-015 and the owner approval of remaining rows
- [roadmap.md](../for-react-new-pattern-program/roadmap.md) - row R13 (`crud`) deliverables, removals and contracts
- [inventory.md](../for-react-new-pattern-program/inventory.md) - R13 rows and the reference snapshot note updated to `a78bb4da`
- for-angular `a78bb4da`: the seven components, their themes/READMEs/stories/specs and the four contracts listed in
  `evidence/reference-delta.md`
- `workdocs/ai/specs/features/crud/evidence/` - `PLAN.md`, `PROPOSALS.md`, `baseline-gates.md`, `reference-delta.md`
- `workdocs/ai/skills/decaf-react-component/SKILL.md` - the repository component pattern
- `/home/demerson/development/saaskit/utils/ai/skills/spec-lean/references/plan.md` and `checks.md` - spec schema

## Skills

Repository-local first: `workdocs/ai/skills/decaf-react-component/SKILL.md` (folder layout, type-only `theme.ts`,
props/output mapping, accessibility, i18n, registration, README, story and spec rules). Every skill that suits the row,
collected from the global catalog and the for-angular reference skills:

- `decaf-react-component` - the React component pattern for the seven components and their folders.
- `spec-lean` - plan, checks, proofs and the slice discipline of this row.
- `typescript` - typed props, hooks, ref handles, theme modules and barrels.
- `context7-mcp` - current React 19 `useSyncExternalStore`, refs, StrictMode/SSR, Ionic 9 React and Testing Library
  facts before writing them.
- for-angular `decaf-angular-renderer` - engine contract, form/directive/fieldset/CRUD wizard behaviour (reference;
  Angular syntax does not apply).
- for-angular `decaf-angular-component` - component folder layout, `theme.ts` contract, README and naming rules (reference).
- for-angular `decaf-angular-styling` - tokens, dark variant, compensation classes and no hard-coded values (reference).
- for-angular `decaf-angular-testing` - spec coverage against the reference cases (adapted to Jest/RTL).
- for-angular `decaf-angular-storybook` - story coverage rule and canonical story set (adapted to React CSF3).
- for-angular `decaf-code-smells` - smells to keep out of the new components and hooks.
- `frontend-design` - craft and critique pass; the analog and the kit win over aesthetics.
- `accessibility-audit` - WCAG 2.2 AA checks for fieldset actions/reorder, add-properties focus/live region and
  file-upload drop area/rows.
- `security-check` - HTML/URL sink review for file-upload previews (S1/S2) and options text.
- `playwright-cli` and `playwright-tests` - the Storybook visual check.
- `vitest` - reference only; Jest stays the runner.
- `code-reviewer` - the reviewer's review method; not used by the implementer.

## Complexity

- Score: 9
- Justification: seven new React components with themes, READMEs, stories and specs (crud-field dispatch and options
  pipeline, crud-form submit/buttons/registries, section, crud-wizard pages/gate/events, fieldset FormArray/reorder/
  confirm/read branch, add-properties composition/focus/live region, file-upload validation/serialization/preview), an
  additive session fallback in three R03 hooks, four ported for-angular contracts with fixtures, and the removal of
  the legacy components, engine render path, static form registry and legacy layout branch with caller migration and
  legacy test updates; 12 one-way doors, 46 criteria and 85 changed/created/deleted paths in the task's file list;
  behaviour-heavy integration with no data migration and no new dependency.

## Regression test

required: the existing `tests/unit/engine/core/**`, the 11 existing `tests/unit/engine/contract/**` files,
`tests/unit/hooks/**`, `tests/unit/components/form-elements-*.spec.*`, `tests/unit/components/theme-contract.spec.tsx`,
`tests/unit/components/theme-parity.spec.ts`, `tests/unit/surface.spec.ts`, `tests/unit/rendering.spec.tsx` and the
POLICY S2 specs guard the engine core, the hooks the CRUD components compose, the form elements they dispatch, the
component pattern and the sanitizer/URL sinks; the new `tests/unit/components/{crud-field,crud-form,section,
crud-wizard,fieldset,add-properties,file-upload}.spec.tsx`, `crud-contract.spec.tsx`, `crud-theme-parity.spec.ts` and
the four contracts guard the new components, the session fallback, the field-options store, the legacy removal and
the closed contracts; `npm run build:prod && npm run test:lib`, `npm run build-storybook` and `npm run build:demo`
guard the emitted package surface, the stories and the migrated demo. `checks.md` C45-C46 are the added checks whose
proofs include those guard specs and gates.
