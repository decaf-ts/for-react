# DecafCrudWizard (`ngx-decaf-crud-wizard`)

Metadata-driven multi-step CRUD wizard. Splits the node children by their `page` prop into pages
(or sections when `paginated` is false), validates the active page group before navigation, emits
`pageEvent` for completed and shown pages, runs the optional `pageChange` page gate with a busy
guard, and emits the merged final `submitEvent`.

## Consumer API

```tsx
<DecafCrudWizard
  ref={wizardRef}             // DecafCrudWizardHandle: handleNext, handleBack
  node={node}                 // engine node whose children carry props.page
  formGroup={pageArray}       // FormArray (one group per page) or flat FormGroup; session fallback
  parentForm={rootGroup}      // scanned for childOf path
  childOf="epi.strengths"     // dotted path of the FormArray a nested wizard owns
  pages={3}                   // number of pages, or [{ title, description }]
  pageTitles={sections}       // { title, description }[] used when pages is a number
  startPage={1}               // 1-based initial page, coerced (|| 1) and clamped
  paginated={true}            // false renders all sections at once
  operation="create"
  locale="component.crud_wizard"
  gap="medium"                // default | small | medium | large | none
  flexMode={false}
  handlers={{ pageChange: onPageChange }}   // optional page gate
  onPage={(event) => save(event.data)}       // pageEvent -> onPage
  onSubmit={(event) => submit(event.data)}   // submitEvent -> onSubmit
>
  <button type="button">Save draft</button>  {/* projected between Back and Next */}
</DecafCrudWizard>
```

- Titles resolve `pages` array -> `pageTitles` -> synthesized numeric pages (min 1). Child
  `props.page` is clamped to `[1, total]`; `startPage` starts at the clamped value.
- Paginated mode renders `nav[aria-label]` (`component.crud_wizard.steps`) with one badge per page
  (`stepActive` / `stepPassed` / `stepUpcoming`, `aria-current="step"` on the active page), the
  connectors, the translated titles and descriptions, the current-step heading, the active page
  `DecafLayout`, Back (`fill="outline"`, disabled on page 1 or busy) and Next/Submit (`primary`,
  disabled busy, busy `DecafSpinner` with the `.saving` label). Projected `children` render
  between Back and Next; nothing is projected in sectioned mode.
- Sectioned mode (`paginated={false}`) renders one `section` per title with its title,
  description and page layout, plus Cancel (delegates the form reset) and Submit.
- `handleNext(lastPage?)` validates the active group. An invalid modal child with
  `notifyOnInvalidSubmit` emits `ValidationError` under `ComponentEventNames.VALIDATION_ERROR`
  instead of submitting. A valid page emits `pageEvent { page, total, data: pageData(),
  completed: true, direction: "next" }` before the gate.
- The page gate is `handlers.pageChange` (`CRUD_WIZARD_PAGE_CHANGE_HANDLER`), called with the
  completed event. Only `false`, a rejected promise or a synchronous throw keeps the page (throw
  and rejection are logged). `true` or `undefined` advances synchronously or, for a promise,
  after settling with `aria-busy="true"`, both buttons disabled and further calls ignored. A
  destroyed wizard ignores a late settlement.
- Advancing emits `pageEvent { completed: false, direction: "next", data }` and, on the last
  page, one submit event with `Object.assign({}, ...Object.values(getFormData(root)))` (FormArray
  root), named by the base form hook resolver (`resolveSubmitEventName`: explicit, `action`,
  `login`, sole non-submit handler key, else `ComponentEventNames.SUBMIT`). Back moves to the
  previous page and emits
  `pageEvent { completed: false, direction: "back", data }`.
- `pageEvent` is a non-dismiss notification when the wizard is hosted inside `DecafModal`: the
  modal ignores it by name and by payload shape, so Next and Back keep the modal open even
  though the payload carries `data`; only the final submit reaches the modal through the
  transaction pipeline outcome.
- Hidden children (`visibility.hidden` / `renderSatisfied: false`) are filtered unless
  `includeHidden`; the page gate key is `pageChange`, never reused as the output name.
- `theme` replaces every slot of `crudWizardTheme` through `mergeTheme`.

## Stories

Default, States, wizard, startPageTwo, sectioned, SlowSave, RefusedSave, ProjectedActions, Gaps,
DarkMode, ThemeOverride.

## Spec

`tests/unit/components/crud-wizard.spec.tsx`
