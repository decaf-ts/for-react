# Reference delta - R13 crud

- Reference checkout: `../for-angular`, branch `DECAF-26_newForAngular`, HEAD
  `a78bb4da7fc25a742ae7bc74d90ddd059488745b` (`a78bb4da DECAF-26 fix(graph): drop the external-link icon from the
  Docs tab`).
- The roadmap records `b618a724`; `inventory.md` recorded `14b1b470` through R12. `git -C ../for-angular diff --stat
  b618a724..a78bb4da -- src/lib/components/crud-field src/lib/components/crud-form src/lib/components/section
  src/lib/components/fieldset src/lib/components/crud-wizard src/lib/components/add-properties
  src/lib/components/file-upload src/lib/engine/contract/child-model-contract.spec.ts
  src/lib/engine/contract/crud-form-read-hook-contract.spec.ts
  src/lib/engine/contract/multiple-fieldset-nesting-contract.spec.ts src/lib/engine/contract/root-tag-contract.spec.ts
  src/lib/engine src/lib/directives src/lib/handlers src/lib/shared src/lib/services src/lib/i18n` printed nothing:
  no R13 reference path and none of the shared engine/form sources changed from `b618a724` to `a78bb4da`.
  `git -C ../for-angular diff --name-only 14b1b470..a78bb4da` touches only `src/app/pages/graph`, `src/assets`,
  `src/diagrams/**` and `src/terminal/**` (42 files), none of them R13 reference paths. The inventory snapshot note was
  updated to `a78bb4da`; the R13 rows did not change.
- R13 reference paths inspected at `a78bb4da` (read-only):
  - `src/lib/components/crud-field/{crud-field.component.ts,crud-field.component.html,crud-field.component.spec.ts,crud-field-multiple-fieldset.spec.ts,readonly-composition.spec.ts,crud-field.stories.ts,theme.ts,README.md}`
  - `src/lib/components/crud-form/{crud-form.component.ts,crud-form.component.html,crud-form.component.spec.ts,crud-form.stories.ts,theme.ts,README.md}`
  - `src/lib/components/section/{section.component.ts,section.component.html,section.component.spec.ts,theme.ts,README.md}`
  - `src/lib/components/fieldset/{fieldset.component.ts,fieldset.component.html,fieldset.component.spec.ts,fieldset.stories.ts,theme.ts,README.md}`
  - `src/lib/components/crud-wizard/{crud-wizard.component.ts,crud-wizard.component.html,crud-wizard.component.spec.ts,crud-wizard.stories.ts,theme.ts,README.md}`
  - `src/lib/components/add-properties/{add-properties.component.ts,add-properties.component.html,add-properties.component.spec.ts,add-properties.stories.ts,theme.ts,README.md}`
  - `src/lib/components/file-upload/{file-upload.component.ts,file-upload.component.html,file-upload.component.spec.ts,file-upload.stories.ts,theme.ts,README.md}`
  - `src/lib/engine/contract/{child-model-contract.spec.ts,crud-form-read-hook-contract.spec.ts,multiple-fieldset-nesting-contract.spec.ts,root-tag-contract.spec.ts}`
  - supporting behaviour read for adaptation: `src/lib/directives/form/form.directive.ts`,
    `src/lib/directives/form-field/form-field.directive.ts`, `src/lib/directives/parent-component/parent-component.directive.ts`,
    `src/lib/services/NgxFormService/NgxFormService.ts`, `src/lib/components/list/list-item/list-item.component.ts`,
    `src/lib/shared/constants.ts`, `src/lib/shared/interfaces.ts`.
- Reference shape observed for the row:
  - `DcfCrudFieldComponent` (`ngx-decaf-crud-field`) dispatches by `type`: pin, password, textarea, radio (+ `mode`),
    select (+ `multiple` -> multi-select), checkbox (+ `switcher`), file (+ `multiple` -> file-upload, else
    file-input), default text input. It resolves its control from `session.formGroup ?? parentForm` using
    `path || name`, forwards child events (marking the control dirty on a changed value), forwards the multi-select
    selection array as `changeEvent { value }`, renders the error (`getErrors() || errorMessage`) and helper text
    side by side with instance-unique ids, and runs the options pipeline (source `registryEntry ?? options`;
    resolver once per NEW reference; model-class resolver queries its repository `orderBy(updatedAt | createdAt | pk,
    DSC)`; `optionsMapper` function or key map with `{ value: pk, text: pk }` default for the repository source;
    translation key derivation and `stripHTML`; normalized `disabled`/`checked`/`hidden`; SELECT-only empty option
    and clear-value rule; string source hides `.dcf-grid-col`). It publishes/consumes the hosting crud-form
    `fieldOptions` registry channel.
  - `DcfCrudFormComponent` (`ngx-decaf-crud-form`) wraps one `ngx-decaf-card` (size `card`, default `blank`) in a
    `ngx-decaf-container [fullscreen]` when `fullscreen`; CREATE/UPDATE render a `<form>` with `dcf-form-grid` and
    the operation class plus `ngx-decaf-layout`, READ/DELETE a `<section>` with the layout; the root
    `dcf-crud-form-component` carries `className` in every branch; submit label, button props/icons, secondary
    action, handler-controlled `disabledRegistry`, `fieldOptions` registry publication to session globals and
    child props, helper text (string or function), `gap` (input, model prop, fallback `medium`) and `flexMode`
    (input, model prop, fallback grid) with nested grids isolated.
  - `DcfSectionComponent` (`ngx-decaf-section`) reuses the crud-form child pipeline but renders only a themed
    `<section>` around one `ngx-decaf-layout` in `read` operation: no form group, helper or buttons; `framed` is
    the master switch of `outline`/`rounded`/default padding with each knob forcing on/off; `centered` default
    true; `gap` default `small`; `flex` theme slot only in flex mode; `uid` on the host only.
  - `DcfCrudWizardComponent` (`ngx-decaf-crud-wizard`) splits children into pages by `props.page` (clamped),
    validates the active group before Next, emits `pageEvent` (`{ page, total, data, completed, direction }`),
    merges every page group into one flat payload on the final submit, emits `ValidationError` for an invalid
    modal child with `notifyOnInvalidSubmit`, renders all sections when `paginated` is false (Back delegates reset),
    runs the optional `pageChange` handler gate (`CRUD_WIZARD_PAGE_CHANGE_HANDLER`, sync/async/busy/destroy
    rules), and projects `wizardActions` between Back and Next in paginated mode.
  - `DcfFieldsetComponent` (`ngx-decaf-fieldset`) manages a FormArray: `max === 1` forces `multiple` off and
    not-multiple forces `ordenable` off; edit branch for CREATE/UPDATE or single mode, read branch for READ/DELETE
    multiple with `ion-spinner` while refreshing and one read layout per entry; add validates and checks uniqueness
    (`{ '0': value }`), removes persisted items through `presentModalConfirm` (pick `uid`/`pk`/`item`) and emits a
    DELETE submit event for repository-backed UPDATE removals; drag/keyboard reorder keeps items and FormArray
    aligned; `ion-list`/`ion-reorder-group`/`ion-reorder` on the far-right handle; card title is a level-3 heading,
    card `small` with borders else `blank`, `boxShadow none`; per-item actions come from the nested list item
    (popover READ/UPDATE/DELETE).
  - `DcfAddPropertiesComponent` (`ngx-decaf-add-properties`) composes four `ngx-decaf-input` and four round
    `ngx-decaf-button` actions (no raw controls), keeps the boundary row view model (`key`, `value`, `readonly`),
    per-row drafts, delete tombstones for inherited keys, readonly guards in code and template, the new-property
    row with add/discard resets pushing into the input models, unique row-specific translated accessible names,
    focus targets after add/delete/discard and the single polite live region; the theme has five layout slots.
  - `DcfFileUploadComponent` (`ngx-decaf-file-upload`) validates accept entries (`*`, `mime/*`, exact mime,
    extension) and max size, appends (multiple/directory) or replaces (single), sorts images after non-images,
    serializes base64 data URLs or `{name,size,type,source}` records, restores with `name: 'file'` from the mime and
    degrades unparseable values empty, previews images through the lightbox modal with strict data-image markup
    and XML as escaped `<pre>` text, honors `previewHandler` before every branch, renders READ rows through
    `ion-label`/`ion-skeleton-text` and the per-entry list rows, and keeps `ngx-decaf-file-upload` locale under
    `component.file_upload`.
  - Contracts: `child-model` (16 cases + 1 todo in for-angular: `@uichild` props beat the linked model decoration,
    declared model/operation survive over root operation, list parts need a list component), `crud-form-read-hook`
    (1 case: a `@uichild` fieldset renders once in READ and UPDATE and its `@uionrender` runs once with the
    operation), `multiple-fieldset-nesting` (1 case: nested multiple fieldsets keep arrays and isolate enabled
    state), `root-tag` (2 cases: layout root and crud-form root both lay two fields in one flex row with two
    columns).
  - for-react today: `RgxCrudField`, `RgxCrudForm`, `RgxFieldset`, `RgxFileUpload`, `RgxSteppedForm`,
    `RgxComponentRenderer`, `RgxModelRenderer` are the legacy ports; `src/lib/components/section`, `crud-wizard` and
    `add-properties` do not exist. R03 shipped `useRgxForm`, `useRgxField`, `useRgxSelectorField`, `useRgxParent`,
    the session form store (`RgxFormService` statics) and `RgxCrudFieldHostContext`; R06-R11 shipped the kit and
    every form element the field dispatches; R12 shipped `DecafRenderer`/`useRgxRenderable`; R08 layout keeps a
    legacy `childrenDefinitions`/`formProvider` path until R13. `package.json` has no new R13 dependency
    (`@ionic/react` 9.1+, `@ionic/core` and the React peer set are already installed; `IonList`, `IonReorder`,
    `IonReorderGroup`, `IonSpinner`, `IonLabel`, `IonSkeletonText` all resolve from `@ionic/react`).
  - Legacy callers found: `DecafModal`, `DecafOffcanvas`, `RgxDashboard`, `BaseChart`,
    `DswSettingsDrawer`, `demo/pages/{DashboardPage,FieldsetPage,StepsFormPage,ModelPage}.tsx`,
    `demo/components/DemoForm.tsx`, `DecafLayout.tsx` legacy branch, `RgxRenderingEngine` legacy
    `render`/`fromFieldDefinition`/`renderFieldDefinition`/`renderChildren`, `RgxFormService.get/remove/mountFormIdPath`
    and the legacy instance half, `tests/unit/{components,components-behavior,crud-field-provider-sync,engine,form-validation-parity,rendering,surface,validation,visibility}.spec.ts(x)`,
    `tests/unit/components/{layout,modal}.spec.tsx` and `tests/unit/engine/core/tree.spec.tsx`.
