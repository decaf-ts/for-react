# Planner trace - R14 lists-and-tables

## Classification and route

- Route: **spec** (`plan.md` + `checks.md`) because the task is a feature row of the program roadmap touching more
  than 10 files (7 component folders with theme/README/story/spec, one shared hook, 2 contracts, legacy removal and
  callers/guards, demo migration). No data migration and no completed spec exists for R14.
- Playbook: **feature** (new/changed behaviour built from a named data shape, proven on the real surface).
- R13 (`crud`) is approved in the working tree but uncommitted; its files are preserved and not touched by this
  planning run. R14 consumes its `DecafCrudField`/`DecafCrudForm`/`DecafSection`/`DecafFieldset`/`DecafFileUpload` and
  the `DecafRenderer` path.

## Trace: what exists today

- Legacy components: `RgxList` (`src/lib/components/list/RgxList.tsx:104`), `RgxListItem`
  (`list-item/RgxListItem.tsx:59`), `RgxTable` (`table/RgxTable.tsx:73`), `RgxFilter` (`filter/RgxFilter.tsx:58`),
  `RgxSearchbar` (`searchbar/RgxSearchbar.tsx:37`), `RgxPagination` (`pagination/RgxPagination.tsx:58`); own CSS in
  `pagination/pagination.component.css` and `searchbar/searchbar.component.css`; no `editable-table/` folder.
- Registered tags: `src/lib/components/register-defaults.ts:90,115,116,124,125,128`; barrel
  `src/lib/components/index.ts:34,86,87,97,98,102`; `ngx-decaf-editable-table` is absent.
- Headless list pipeline (R04): `useRgxList` (`src/lib/hooks/useRgxList.ts:172`, options at `:66`, API at `:86`,
  `mapResults` at `:403`, `parseResult` at `:495`, `handleCreate` at `:768`, `handleUpdate` at `:782`,
  `handleSearch` at `:877`, `handlePaginate` at `:925`, `handlePagination`/observation reactions inside the same file).
  It already reads `@uilistmodel`/`@uilistprop` metadata through `RgxRenderingEngine.toItemDefinition`
  (`src/lib/engine/RgxRenderingEngine.tsx:154`) and supports repository, preloaded data and live snapshot sources,
  paging, bookmark cursors, search, structured filters, mapping and observation reactions. It has no per-component
  result transform option; tables need one for the cell-row shape (door 10 `transformResults`).
- Engine statics: `modelSupport` at `RgxRenderingEngine.tsx:118`, `resolveModelComponent` at `:218`,
  `renderRequest` at `:359` (merges request `handlers` over decorated handlers at `:428-438` and `:480-486`);
  list container constant `LIST_CONTAINER_TAG = "ngx-decaf-list"` in `src/lib/engine/model-resolution.ts:20`.
- Renderer: `DecafRenderer` (`src/lib/components/renderer/DecafRenderer.tsx:97`, props `:33`) and `useRgxRenderable`
  (`src/lib/hooks/useRgxRenderable.ts:121`, options `:56`) provide model/tag/definition rendering, session ownership,
  event bubbling and the `handlers` prop.
- Kit available to compose: `DecafButton`, `DecafIcon`, `DecafEmptyState` (`empty-state/DecafEmptyState.tsx:112`),
  `DecafSelect` (`form-elements/select/DecafSelect.tsx:123`), `DecafInputField` (`input-field/DecafInputField.tsx:112`),
  `DecafTooltip` (`directives/tooltip/DecafTooltip.tsx:483`), `useRgxBase` (`hooks/useRgxBase.ts:74`, with
  `changeOperation` at `:165`), `mergeTheme` (`utils/helpers.ts:1005`), `expectThemeOverrideRendered`
  (`shared/theme-testing.ts:65`), `sanitizeHtmlContent`/`escapeHtml`/`windowEventEmitter`/`formatDate` (`utils/helpers.ts`).
- i18n catalogs already carry `component.{list,list_item,pagination,searchbar,filter,table,editable_table}` in `en.json`
  and `pt.json` (R02 copied the for-angular catalogs whole).
- Legacy callers and guards: `demo/pages/ListModelPage.tsx:2,52`, `tests/unit/components.spec.tsx:6-13,46-117`,
  `tests/integration/fa1-empty-state-xss.spec.tsx:20,73-86`, `tests/unit/surface.spec.ts:76-82`,
  `tests/unit/rendering.spec.tsx:99-138`, `tests/unit/components/theme-contract.spec.tsx:131`,
  `tests/unit/components/layout-contract.spec.tsx:244`.

## Data shape named first

- List item mapped entry: `{ uid, title, description?, info?, subinfo?, icon?, model, pk, isModalChild, mapper? }`
  (object mapper spreads positions; function mapper nests a parsed `option`).
- Table row: `{ _data: record, "<index>": { prop, value, index, handler? }, uid: { prop, value } }`; columns are the
  mapper keys carrying `sequence` ordered `FIRST` -> number -> `LAST`, plus `actions` only when operations survive.
- Editable table row: `rows: Record<string, unknown>[]` plus `columns: IEditableTableColumn[]`; cell events carry
  `{ rowIndex, column, rawValue, value, row }`; row events carry `{ rowIndex, row, rows }`.
- Filter envelope: `IFilterQuery = { query?: IFilterQueryItem[], sort?: { value, direction } }`; committed filters
  `{ index, condition, value }`; the emitted query is a copy of complete committed items only.
- Pagination state: `totalPages`/`current`/`nextBookmark` driving the page window and bookmark gating.

## R14/R15 route-handler dependency

The for-angular `list-model-handlers` contract drives four scenarios through `provideDecafRoutes` + `DcfPageComponent`
(generated routes). for-react R15 owns routes/page (`toReactRoutes`, `RgxGuard`, page) and depends on R14 (W4), so
R14 cannot use production routes. Resolution (flagged in `plan.md` Assumptions):

1. R14 ports all four assertions at the engine/`DecafRenderer` `handlers` boundary: the `handlers` prop is the exact
   channel R15 will fill from `IDcfUiRouteConfig.handlers` (the engine already merges request handlers over decorated
   handlers in `renderRequest`).
2. R15's `route-handlers` contract must add the generated-route list case (model `@uihandlers` list, route handlers
   override, explicit list tag) when it ports its contract; the obligation is recorded in `plan.md` and `REPORT.md`.
3. No reference assertion is dropped; `C34` proves the precedence semantics and `C35`/handoff carry the R15 bridge.

## Lanes

- Lane A (S1-S3): leaf controls `pagination/`, `searchbar/`, `filter/` (`filter` composes `searchbar`).
- Lane B (S4-S5): `list-item/`, `list/` (needs Lane A's searchbar/pagination).
- Lane C (S6-S7): `table/` (shared table hook + `DecafTable`), `editable-table/` (composes the table hook) and
  `src/lib/hooks/useRgxList.ts` door 10; disjoint folders from Lane B, runs after Lane A.
- Integration S8: legacy removal, demo migration, registration/barrels/guards, contracts and gates, serialized on top
  of the branch tip (W3 shared files edited last).
