# Shape proposals - R13 crud

Written before the criteria, per `skt-teams` playbook README ("Fix proposals: the planner writes three
fixed lenses"). Each fork lists the three lenses; the judgement lives in `REPORT.md` `## Decision`.

## Fork A - how engine-rendered CRUD components reach the session form store

- **A-P1 minimal and local:** components read only the props they receive (`formGroup`, `formControl`, `parentForm`);
  the crud-form re-renders its children through a fresh request with `parentForm` injected into each child's
  definition props, and the fieldset/file-upload/wizard ignore the engine tree children and rebuild theirs.
  Where it changes: `src/lib/components/crud-*`, `fieldset`, `crud-wizard`. Blast radius: R13 folders only. Pros:
  no R03 hook change; mirrors the for-angular `decoratedChildren` injection. Cons: the engine already built the
  child nodes and registered their controls in `session.formGroup` before the form mounts; rebuilding a second tree
  duplicates nodes, ids and registrations, and the original child nodes stay dead in the DOM; template-mounted
  forms (no session) still have no group. Risk: duplicate controls and double render hooks (breaks
  `crud-form-read-hook`).
- **A-P2 at the boundary:** the R03 hooks accept the session store as a fallback: `useRgxField`,
  `useRgxSelectorField` and `useRgxForm` use `options.formGroup ?? options.node?.session?.formGroup` when no prop is
  supplied; `DecafCrudForm`, `DecafFieldset` and `DecafCrudWizard` read `node.session.formGroup` the same way; the
  crud-form publishes its `fieldOptions` registry store (`subscribe`/`getSnapshot`/`set`, `useSyncExternalStore` in
  the field) to `session.globals.fieldOptionsRegistry`; the fieldset builds its active-page layout as a definition
  rendered through `useRgxRenderable({ definition, session: node.session, node })` with the active group, control and
  value injected into the child definitions (the for-angular `activatePage` contract). Where it changes: additive
  fallback in `src/lib/hooks/useRgxField.ts`, `useRgxSelectorField.ts`, `useRgxForm.ts`; the seven new component
  folders; `DecafCrudField` reads the registry store from session globals. Blast radius: R03 hooks (additive, existing
  callers unaffected when they pass a prop), R13 folders and specs. Pros: one tree, one control registration, works for
  engine and template usage, testable in Jest without a browser, no new engine API. Cons: three shared hook files
  touched. Risk: low.
- **A-P3 structural:** teach `RgxRenderingEngine`/`RenderTree` to inject `parentForm`/`formControl` into every
  descendant node and add a child-rebuild API for the form's `decoratedChildren` contract.
  Where it changes: `src/lib/engine/render-tree.ts`, `RgxRenderingEngine.tsx` and their R01 specs. Blast radius:
  R01-owned engine core used by every row. Pros: engine owns node wiring. Cons: changes shared tree semantics and
  every R01 contract; duplicates what the session store already holds. Risk: medium-high.

## Fork B - fieldset item rows and file-upload read rows without R14 `DecafListItem`

- **B-P1 minimal and local:** compose the existing legacy `RgxListItem` (`ngx-decaf-list-item`) inside the new
  fieldset and file-upload components. Where it changes: `DecafFieldset.tsx`, `DecafFileUpload.tsx`.
  Blast radius: R13 folders; depends on `src/lib/components/list-item/` (R14-owned). Pros: reuses the registered
  component. Cons: `RgxListItem` is the old pattern (no `children` projection, so file-upload's row wrapper cannot
  render its projected content), its popover is a plain div of icons, and R14 rewrites/deletes it, breaking R13
  callers immediately after. Risk: high coupling to a component R13 does not own.
- **B-P2 at the boundary:** the two components render their own rows from their theme slots: `DecafFieldset`
  renders the `IonList`/`IonReorderGroup`/`IonReorder` list (I3) with one `itemCard` per item holding the
  title/description and `DecafButton`/`DecafIcon` edit and delete actions (replacing the nested list-item
  popover), the far-right reorder handle with the ArrowUp/ArrowDown keyboard path, the not-unique alert, max
  message and action buttons; `DecafFileUpload` renders the read branch with `IonLabel`, `IonSkeletonText` and
  its own `readList`/`readRow`/`readThumb`/`readName`/`readEnd` rows. Both keep the for-angular component
  behaviour, events (`handleItemAction` semantics through the inline actions) and theme slots. Where it changes:
  `DecafFieldset.tsx`, `DecafFileUpload.tsx`, their specs and the plan's `Differences from the source`. Blast
  radius: R13 folders only. Pros: no dependency on R14, no legacy component in new code, all theme slots exercised,
  keyboard/ARIA testable. Cons: the fieldset's item-action interaction differs from the nested list-item popover
  (documented difference, flagged decision). Risk: low.
- **B-P3 structural:** rewrite `DecafListItem` in R13 to the new pattern and compose it in fieldset and
  file-upload. Where it changes: `src/lib/components/list-item/` (R14 target) and its specs/registration.
  Pros: the shared row component exists early. Cons: pulls R14 work into R13, conflicts with R14 ownership and
  the row contract (swipe actions, popover, route navigation) which belongs to R14. Risk: high scope violation.

## Fork C - scope of the legacy removal and caller migration

- **C-P1 minimal and local:** delete only `RgxSteppedForm`, `RgxComponentRenderer` and `RgxModelRenderer`; keep the
  legacy `RgxCrudField`/`RgxCrudForm`/`RgxFieldset`/`RgxFileUpload` beside the new components, keep
  `RgxRenderingEngine.render*` and the `RgxFormService.get(id)` instance registry. Where it changes: barrels and
  register-defaults only. Pros: smallest diff, legacy tests stay. Cons: contradicts the roadmap row ("removes the
  legacy engine path and the static form registry"), keeps two components per tag (registry tag collision in
  `register-defaults`), and forces another removal row that does not exist. Risk: fails the row deliverable.
- **C-P2 at the boundary:** delete the three components plus the old `RgxCrudField`/`RgxCrudForm`/`RgxFieldset`/
  `RgxFileUpload` sources and their CSS; remove `RgxRenderingEngine.render`/`fromFieldDefinition`/
  `renderFieldDefinition`/`renderChildren`; remove the `RgxFormService` registry statics (`get`, `remove`,
  `mountFormIdPath`) and the legacy instance half (the R03 statics used by `useRgxForm`/`useRgxField`/`render-tree`
  stay); remove the layout's `childrenDefinitions`/`formProvider` legacy path; migrate the remaining callers
  (`DecafModal`, `DecafOffcanvas`, `RgxDashboard`, `BaseChart`, `DswSettingsDrawer`, demo pages and `DemoForm`) with
  import/call updates only; delete or port the legacy tests that proved the removed code; port the four contracts
  using fixture list/switcher components for the parts R14 owns (`ngx-decaf-list`). Where it changes: the R13
  folders, `src/lib/engine/RgxRenderingEngine.tsx`, `src/lib/engine/RgxFormService.ts`, `src/lib/components/layout/
  DecafLayout.tsx`, caller files, barrels/registration, guards and legacy specs. Blast radius: wide but controlled
  by W2 (import/call updates only in other rows' files). Pros: matches the row deliverables and W5 (branch green at
  every commit). Cons: many files in the closing slice. Risk: medium, mitigated by slice order (remove after the
  new components and contracts are green).
- **C-P3 structural:** also delete the seven legacy `Rgx*Directive` classes, `DynamicModule`, `RgxEventEmitter`
  and every remaining old file/CSS in `src/lib` in the same pass. Where it changes: `src/lib/engine/**`.
  Pros: finishes R16's cleanup early. Cons: R16 owns that cleanup; deleting directives breaks `R15` consumers before
  their hooks exist. Risk: high scope violation.
