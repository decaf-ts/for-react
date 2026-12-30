# R14 Lane C — table stack (S6–S7) evidence

## Scope

Row R14 Lane C (`DecafTable`, AC22–AC26 / checks C22–C26; `DecafEditableTable`, AC27–AC29 /
checks C27–C29) implemented per `workdocs/ai/specs/features/lists-and-tables/plan.md`,
`checks.md` and `IMPLEMENTER-PROMPT.md`, following the task page
`prompts/for-react-r14-tables.md` (`page_id 01a2c559-fe10-70d9-b896-6615f981c149`, not
truncated).

Exclusive write scope respected: only new files under `src/lib/components/table/` and
`src/lib/components/editable-table/`, the two new focused specs and this evidence file were
written. Legacy files, list component, `useRgxList`, other tests, barrels, registration,
`REPORT.md` and `plan.md`/`checks.md` were not touched. No commit, push, install, build,
worktree or delegation was performed (task page forbids commits; supersedes the common
commit-per-slice rule).

Base: commit `d42839210fd30e6b0f590e90489b445699e421cd` plus the uncommitted working tree
(R13 and concurrent R14 delegates: pagination, searchbar, filter, list-item, list,
`useRgxList` `transformResults`), preserved unchanged.

Code index: `not used: no Graphify (graphify-out/ absent) or CodeGraph (.codegraph/ absent)
index in this checkout; used the IMPLEMENTER-PROMPT.md code map and the pinned for-angular
reference.`

## Reference Map

- Target (new):
  - `src/lib/components/table/{theme.ts,useTable.ts,DecafTable.tsx,README.md,DecafTable.stories.tsx}`
  - `src/lib/components/editable-table/{theme.ts,DecafEditableTable.tsx,README.md,DecafEditableTable.stories.tsx}`
  - `tests/unit/components/table.spec.tsx`, `tests/unit/components/editable-table.spec.tsx`
- Analog (for-angular, read-only, opened via `git show 60d5fd9b:...`):
  - `src/lib/components/table/table.component.ts:95` (`DcfTableComponent`),
    `:268` (`handleFilterSelection`), `:312` (`handleFilterSelectChange`), `:324`
    (`clearFilter`), `:386` (`handleCellAction` READ fallback), `:398` (`handleInfinite`),
    `:414` (`handleUpdate`), `:421` (`resolveColumns`), `:588` (`handleRowAction`);
    `table.component.html:1`; `table/theme.ts:44`; `table/README.md:1`;
    `table/table.stories.ts:1`.
  - `src/lib/components/editable-table/editable-table.component.ts:91`
    (`DcfEditableTableComponent`), `:349` (`handleCellInput`), `:378` (`handleAddRow`),
    `:406` (`handleRemoveRow`), `:432` (`resolveColumns`), `:463` (`getFromModel` row
    hydration); `editable-table.component.html:1`; `editable-table/theme.ts:126`;
    `editable-table/README.md:1`; `editable-table/editable-table.stories.ts:1`;
    `editable-table.component.spec.ts:1-460`.
- Kit primitives composed (for-react):
  - `useRgxList` (`src/lib/hooks/useRgxList.ts`, `IRgxListOptions.transformResults`),
    `useRgxBase` (`src/lib/hooks/useRgxBase.ts:74`, `isAllowed`, `changeOperation`),
    `RgxRenderingEngine.toItemDefinition` (`src/lib/engine/RgxRenderingEngine.tsx:154`),
    `DecafSearchbar`, `DecafPagination` (door 3–4 siblings), `DecafSelect`,
    `DecafInputField`, `DecafButton`, `DecafIcon`, `DecafEmptyState`, `DecafTooltip`,
    `IonInfiniteScroll`/`IonInfiniteScrollContent`, `sanitizeHtmlContent`,
    `mergeTheme`, `RgxComponentRegistry.registerStrict`, `expectThemeOverrideRendered`.
- Styles/tokens inherited: byte-for-byte class strings from the reference `theme.ts`
  files — `tableTheme` (8 slots, deep-equal to `table/theme.ts:44`), `editableTableTheme`
  (18 keys: 8 table slots with the reference `tableContainer`/`table` overrides plus 10
  editable slots, deep-equal to `editable-table/theme.ts:126`); dark classes inside the
  same strings; `theme.ts` modules contain only `import type` lines.
- Repository rules applied: `workdocs/ai/skills/decaf-react-component/SKILL.md`
  (folder layout, type-only theme parity, outputs-to-callbacks + `node.emit`, React 19
  `ref` + `useImperativeHandle`, no `forwardRef`), `AGENTS.md` (for-react), POLICY via
  the spec (S8 owns barrels/registration/legacy removal; preserved here).
- Gaps: no Storybook visual run or screenshots (out of this delegate's scope; stories carry
  the required 9/8 story sets); legacy deletion, barrels, `register-defaults.ts`, surface
  and rendering guards, `REPORT.md` are S8 integration work, intentionally untouched.

## Files created

- `src/lib/components/table/theme.ts` — `ITableTheme`, `tableTheme` (8 slots, parity).
- `src/lib/components/table/useTable.ts` — shared internal table hook (`useTable`) and
  helpers (`buildSimpleRow`, `resolveSequenceColumns`, `deriveTableMapper`,
  `resolveEmptyOptions`, `cellAriaLabel`) plus exported interfaces `ITableCell`,
  `ITableColumnContext`, `ITableHookOptions`, `ITableHook`.
- `src/lib/components/table/DecafTable.tsx` — `DecafTable<M>`, `DecafTableProps<M>`,
  `DecafTableHandle`.
- `src/lib/components/table/README.md`, `DecafTable.stories.tsx` — stories `Default`,
  `Empty`, `ReadOnly`, `ReadOnlyActions`, `TruncatedContent`, `WithFilter`, `Infinite`,
  `DarkMode`, `ThemeOverride`.
- `src/lib/components/editable-table/theme.ts` — `EditableTableColumnType`,
  `IEditableTableColumn`, `IEditableTableCellEditEvent`, `IEditableTableRowEvent`,
  `IEditableTableTheme`, `editableTableTheme` (18 keys, parity).
- `src/lib/components/editable-table/DecafEditableTable.tsx` — `DecafEditableTable<M>`,
  `DecafEditableTableProps<M>`, `DecafEditableTableHandle`.
- `src/lib/components/editable-table/README.md`, `DecafEditableTable.stories.tsx` —
  stories `Default`, `Empty`, `Readonly`, `Disabled`, `WithoutAddRemove`,
  `WithSearchAndPagination`, `DarkMode`, `ThemeOverride`.
- `tests/unit/components/table.spec.tsx` — 5 exact-named cases C22–C26.
- `tests/unit/components/editable-table.spec.tsx` — 3 exact-named cases C27–C29.
- `workdocs/ai/specs/features/lists-and-tables/evidence/R14-TABLES.md` — this file.

## Behavior notes

- `useTable` composes `useRgxList` with a `transformResults` that builds the cell-row shape
  `{ _data, "<index>": { prop, value, index, handler? }, uid: { prop, value } }`; function
  mappers pass records through; missing/empty mapper produces simple rows only in editable
  mode (`mapWithoutMapper: "rows"`), else passthrough; object mappers run `valueParserFn`
  per column and child `render`/`handleClick`/`handleAction` events (Angular
  `resolveEventHandlers` semantics); hidden child definitions skip events and rendering
  (`includeHidden` keeps handlers, skips render).
- Columns order `FIRST` → numeric sequence → `LAST`; unsequenced dropped in explicit mappers;
  derived columns come from `RgxRenderingEngine.toItemDefinition` when no non-empty explicit
  mapper and not skipped by editable explicit columns. Actions column renders only when
  `allowOperations` and `isAllowed` grants READ/UPDATE/DELETE.
- Table deep-link: query params `filter`/`value` restore a structured search and sort before
  the first fetch; `filterModel` resolves (function or model/name repository query) with the
  translated All option prepended; selection applies, empty selection clears only when a
  filter is active; explicit clear button suppresses the select event and clears.
- Cell/row actions: handler contract invokes `(tableApi, event, prop, uid, record)` and
  invokes a returned callback; without handler a cell click redirects READ unless there is
  an active text selection; row action icons navigate via `changeOperation(action, uid)`
  when route + uid + allowed operation, then emit click events (`onClick`/`node.emit`);
  keyboard activation on cells (Enter/Space, `target === currentTarget`); `handleUpdate`
  refetches (`refresh(true)`); infinite scroll refreshes and completes the event target.
- Sanitizer boundary: table cell markup goes through `sanitizeHtmlContent` before
  `dangerouslySetInnerHTML`; action cells carry translated `aria-label`s; long text wraps
  through `DecafTooltip` with `truncate`/`limit`/`announce: false` unless the prop is in
  `preserve` or `maxContentLength <= 0`.
- Editable table: explicit `columns` wins and skips model derivation, else
  `mapper`/`@uitablecol` columns become `type: "text"`, else first-row keys; inline mode
  renders rows without repository fetch; repository mode hydrates `rows` from mapped `_data`;
  each cell renders a `DecafInputField` with paired `sr-only` `<label for="{uid}-{key}-{rowIndex}">`
  translated column label plus 1-based row index; remove icon column only with
  `allowRemove && !readonly`, add button only with `allowAdd && !readonly`; readonly/disabled
  gate inputs and imperative handlers; numeric columns coerce non-finite raw strings to `0`
  preserving `rawValue`; add/remove emit `onRowAdded`/`onRowRemoved` (+ `onRowsChange`,
  `node.emit`); `showSearchbar` and `allowOperations` default `false`.
- Documented symbols: every new public interface, type, helper, component, prop, handle
  method and theme slot carries JSDoc/TSDoc; theme modules only `import type`.
- Tokens: `implementer: not available` (harness exposes no token report).

## DECISION FLAGGED FOR REVIEW

- DECISION FLAGGED FOR REVIEW: task-page boundary (no commit, no `REPORT.md` edit; this
  evidence file is the completion report) vs orchestration common rules (commit per slice,
  `REPORT.md` report) — followed the task page authorization.
- DECISION FLAGGED FOR REVIEW: React 19 ref imperative handles `DecafTableHandle` /
  `DecafEditableTableHandle` added (handleSearch, handleFilterSelection, clearFilter,
  handleUpdate, refresh, handlePaginate, handleInfinite, handleClick/handleCellAction;
  editable adds handleCellInput/handleAddRow/handleRemoveRow) vs DOM-only interaction — the
  analog methods are required by the specs (`handleUpdate`, `handleInfinite`,
  `handleCellInput`, `handleAddRow`, `handleRemoveRow`) and the repository skill prescribes
  `useImperativeHandle` with a React 19 `ref` prop (no `forwardRef`).
- DECISION FLAGGED FOR REVIEW: table `handleClick` both navigates via `changeOperation` and
  emits click events through `useRgxList.handleClick` (`onClick` + `node.emit("clickEvent")`)
  vs Angular route-only navigation — door 8/9 require the `clickEvent`/`onClick` output and
  the shared list pipeline owns the click emission; navigation stays gated by route + uid +
  allowed row operation.
- DECISION FLAGGED FOR REVIEW: table caption translates `${locale}.title` with fallback
  `component.table.title` (default `tableCaption`) vs door 8 literal
  `component.table.title` — matches the for-angular template caption behavior and keeps the
  editable caption override working.
- DECISION FLAGGED FOR REVIEW: editable theme prop typed `ThemeOverride<IEditableTableTheme>`
  (base props `theme` omitted and re-declared) vs inherited `ThemeOverride<ITableTheme>` —
  required so consumers can override the 10 editable slots and the stories ThemeOverride
  type-checks; runtime merge stays `mergeTheme(editableTableTheme, theme)`.
- DECISION FLAGGED FOR REVIEW: editable inline-mode search filters displayed rows
  client-side by term vs repository-backed refresh — inline rows have no repository source;
  client-side filtering keeps the searchbar functional without a fetch, and `@uionrender`
  rows/edits remain the source of truth.
- DECISION FLAGGED FOR REVIEW: additive `onRowsChange` callback on the editable table beyond
  the door 9 output list — mirrors Angular `[(rows)]` two-way model writes for React
  consumers; additive only alongside `onCellEdit`/`onRowAdded`/`onRowRemoved`.
- DECISION FLAGGED FOR REVIEW: registration readiness proven via
  `RgxComponentRegistry.registerStrict("ngx-decaf-table"/"ngx-decaf-editable-table", ...)`
  vs editing `register-defaults.ts`/barrels — shared registration and barrels are forbidden
  in this lane and owned by S8 integration.

## Blockers

None. No baseline failure was observed in the final focused runs (`tsc`, `eslint`, both
specs clean). No visual verification was performed in this delegate scope (no screenshot);
Storybook stories were added and compile-checked by `tsc`.

## Proofs

Run:
`NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/table.spec.tsx tests/unit/components/editable-table.spec.tsx`

```
PASS tests/unit/components/table.spec.tsx
  DecafTable
    ✓ ships its folder theme parity stories registration and overrides every slot (130 ms)
    ✓ derives sequenced columns maps rows through parsers and child events and gates actions (61 ms)
    ✓ initializes query param searches resolves filter models and applies or clears the filter (54 ms)
    ✓ handles cell and row actions refreshes on update and completes infinite scroll (73 ms)
    ✓ keeps cells keyboard reachable names action cells and passes cell markup through the sanitizer (217 ms)
PASS tests/unit/components/editable-table.spec.tsx
  DecafEditableTable
    ✓ ships its folder theme parity stories registration and overrides every slot (107 ms)
    ✓ renders inline editable cells with paired labels and gates add remove readonly and disabled (56 ms)
    ✓ edits coerces adds and removes rows emits events runs render hooks and hydrates model rows (107 ms)
Test Suites: 2 passed, 2 total
Tests:       8 passed, 8 total
```

Run:
`npx eslint --format compact src/lib/components/table/theme.ts src/lib/components/table/useTable.ts src/lib/components/table/DecafTable.tsx src/lib/components/table/DecafTable.stories.tsx src/lib/components/editable-table/theme.ts src/lib/components/editable-table/DecafEditableTable.tsx src/lib/components/editable-table/DecafEditableTable.stories.tsx tests/unit/components/table.spec.tsx tests/unit/components/editable-table.spec.tsx`

```
ESLINT_EXIT: 0
(no findings)
```

Run: `npx tsc --noEmit -p tsconfig.json`

```
TSC_EXIT: 0
(no errors)
```

STATUS: DONE
