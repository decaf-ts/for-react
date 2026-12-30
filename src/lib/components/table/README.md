# DecafTable (`ngx-decaf-table`)

Guide for LLM agents using this component. Read this before writing consumer code or
touching the component internals.

## What it is

Model data table: renders fetched records as cell-structured rows driven by the mapper's
sequenced columns, with a searchbar, a filter select with "All" reset, row-level CRUD
actions column, cell click handlers / READ redirect, pagination or infinite scroll, and
empty states. Composes `useRgxList` (with the `transformResults` option) through the shared
table hook `useTable` in `src/lib/components/table/useTable.ts`, which `DecafEditableTable`
reuses.

## Consumer API

```tsx
<DecafTable
  model={Product}                       // or registered model name
  mapper={{ name: { sequence: 1 }, price: { sequence: 2 } }}
  route="products"                      // enables /{route}/{action}/{uid} row redirects
  source={liveSource}                   // live snapshot source; overrides customSource
  operations={["read", "update", "delete"]}
  allowOperations                        // false empties the actions column
  filterBy="category"                    // column the filter select searches
  filterModel={options}                  // SelectOption[] | Model | name | () => Promise<SelectOption[]>
  filterLabel="Category"
  filterOptionsMapper={fn}
  children={childDefinitions}            // per-column events (render/handleClick/handleAction)
  preserve={["userId"]}
  maxContentLength={-1}
  type="paginated"                       // 'paginated' | 'infinite'
  onSearch={(term) => load(term)}
  onFilter={(query) => load(query)}
  onClick={(event) => handleRow(event)}
/>
```

- Columns derive from the object `mapper` (keys carrying `sequence`), ordered `FIRST` ->
  numeric -> `LAST`; the `actions` column is appended only when `allowOperations` is true and
  `isAllowed` grants at least one of `READ`/`UPDATE`/`DELETE`. With no explicit mapper,
  `@uitablecol`/`@uilistprop` columns derive through `RgxRenderingEngine.toItemDefinition`.
- `children` entries keyed by `props.name` contribute `render` events (transform cell values)
  and `handleClick`/`handleAction` handlers (invoked with
  `(component, event, colName, uid, rawRecord)`; a returned function is called). Hidden
  columns (`props.visibility.hidden === true`) skip every event including `render`; with
  `includeHidden: true` the `handleClick`/`handleAction` handlers still attach while the render
  hook stays skipped.
- A `valueParserFn` on a mapper entry runs `(component, propName, value, record)` per cell.
- `?filter=X&value=Y` query params initialize an ascending `Equal` structured search before the
  first fetch. A function `filterModel` resolves its options during init. Selecting a value
  runs an `Equal` search on `filterBy`; the empty value maps to `undefined` and calls
  `clearSearch` only when a filter was active. The explicit clear button does the same and
  suppresses the originating event.
- Every data cell with a child handler is keyboard reachable (`tabindex=0`, `role="button"`,
  `aria-label` from the stripped cell text) and activates on click, Enter and Space. Without a
  handler the cell falls back to the READ redirect unless text is being selected.
- Row action icons (UPDATE `ti-edit`, READ `ti-eye` when READ is allowed without DELETE,
  DELETE `ti-trash`) carry translated `operations.*.title` labels, attach `uid` and `action`
  to the event and navigate `/{route}/{action}/{uid}` when a route, uid and allowed action
  exist.
- Cell values pass through `sanitizeHtmlContent`; markup never bypasses the sanitizer.
  With `maxContentLength > 0`, cells outside `preserve` truncate through `DecafTooltip` with
  `announce: false`, so plain cells stay cells and action cells keep their button role and
  name; short text writes nothing.
- `handleUpdate` refetches the page (a parser or child render handler can leave stale cells
  behind if patched in place). Infinite mode appends while `loadMoreData && !searching` and
  always completes the scroll control.
- The `ref` handle exposes `handleSearch`, `handleFilterSelection`, `clearFilter`,
  `handleUpdate`, `handleInfinite`, `handlePaginate`, `refresh`, `handleClick` and
  `handleCellAction` for programmatic control.

## Theme override (`theme` prop)

`theme` accepts a partial of `ITableTheme` merged one level deep over `tableTheme`
(`gridActions`, `filterContainer`, `filterSelect`, `tableContainer`, `table`, `colActions`,
`emptyState`, `pagination`). Setting `theme` to `undefined` restores the defaults.

## Gotchas (do not regress)

- **`handleCellAction` passes the raw record (`_data`), not the mapped row wrapper**, as the
  handler's model argument.
- **The `actions` column exists only when row operations survive `isAllowed`** — the header can
  never declare a column the body does not render.
- **Cell markup goes through `sanitizeHtmlContent` only**; never add a trusted-HTML bypass.
- **Filter reset via select vs clear button**: the select maps `""` to `undefined` and
  `clearSearch`; the clear button additionally suppresses the originating event.
- **Empty vs search-empty**: the search branch uses `component.list.search.title`/`subtitle`
  with `searchValue` preserved as inert text.

## Testing

Spec: `tests/unit/components/table.spec.tsx`. Story: `src/lib/components/table/DecafTable.stories.tsx`.

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/table.spec.tsx
```
