# DecafEditableTable (`ngx-decaf-editable-table`)

Guide for LLM agents using this component. Read this before writing consumer code or
touching the component internals.

## What it is

Inline-editable table extending `DecafTable` (`ngx-decaf-table`). It renders every cell as a
`DecafInputField` paired with a visually hidden `<label for>`, a per-row remove icon button
(`DecafIcon`), and an add-row action button (`DecafButton`) below the table. The component is a
React 19 function component (no `forwardRef`) registered as `ngx-decaf-editable-table`.

## Consumer API

```tsx
<DecafEditableTable
  columns={columns}                  // IEditableTableColumn[] ({ key, labelKey?, type? })
  rows={rows}                        // Record<string, unknown>[]
  newRowFactory={createRow}          // (rows, columns) => Record<string, unknown>
  addRowLabel="component.editable_table.add_row"
  removeRowLabel="component.editable_table.remove_row"
  removeColumnLabel="component.editable_table.remove_column"
  tableCaption="component.editable_table.title"
  allowAdd                             // default true
  allowRemove                          // default true
  readonly={false}                     // hides add/remove and renders readonly cells
  disabled={false}                     // disables inputs and add/remove buttons
  required                             // default true; forwarded to cell inputs
  onCellEdit={onEdit}                  // { rowIndex, column, rawValue, value, row }
  onRowAdded={onAdd}                   // { rowIndex, row, rows }
  onRowRemoved={onRemove}              // { rowIndex, row, rows }
  onRowsChange={onRowsChange}          // full updated rows array
/>
```

### Behavior contracts

- **Handler-driven state**: `rows`, `columns`, `allowAdd`, `allowRemove`, `readonly`,
  `disabled`, and inherited `handlers`/`events` follow the shared table hook. `@uionrender`
  handlers fire on engine materialization and can call `node.setInput("rows", ...)` to seed rows.
- **Column resolution**: explicit `columns` wins and skips model derivation. When empty, columns
  resolve from `mapper` / `@uitablecol`, defaulting each cell to `type: "text"`; when neither is
  present, the first row keys define the columns.
- **Inline and repository modes**: inline mode (explicit columns or rows, or no model/source)
  renders rows without a repository fetch. Repository mode hydrates `rows` from the mapped
  `_data` records.
- **Numeric coercion**: `type: "number"` columns coerce non-finite raw input values (`""`,
  `"NaN"`, `"abc"`) to `0` before updating `rows` and emitting `onCellEdit` (`rawValue` preserves
  the original input string; `value` holds the coerced value).
- **Row addition and removal**: `handleAddRow()` appends the `newRowFactory()` result (or an
  object with `0` for numeric columns and `""` otherwise), updates `rows`, and emits
  `onRowAdded`. `handleRemoveRow(rowIndex)` removes that row, updates `rows`, and emits
  `onRowRemoved`. Both are no-ops when `readonly` or `disabled`, or when `allowAdd` /
  `allowRemove` is false (for the matching action).
- **Accessibility**: every cell `<label className="sr-only">` pairs with `htmlFor`
  (`{uid}-{key}-{rowIndex}`); remove buttons carry a translated `aria-label` with `{index}`
  (1-based).
- **Outputs**: callbacks map the Angular outputs (`cellEditEvent` -> `onCellEdit`,
  `rowAddedEvent` -> `onRowAdded`, `rowRemovedEvent` -> `onRowRemoved`) and also emit through
  `node.emit("<outputName>", payload)`.

## Gotchas (do not regress)

- **Do not reset `rows` on unmount**: `rows` is caller-owned state; clearing it on cleanup would
  overwrite parent state.
- **`showSearchbar` and `allowOperations` default to `false`**: inline editable tables do not
  show the searchbar or CRUD navigation icons unless explicitly opted in.
- **Stable default arrays**: `rows` and `columns` default to module-level empty constants so the
  prop-sync effect does not reset state on every render.

## Testing

Spec: `tests/unit/components/editable-table.spec.tsx` — folder/theme parity/stories/registration
and theme override, column/row rendering with paired labels and ids, readonly/disabled/add/remove
gating, cell edits with numeric coercion, add/remove row events and `newRowFactory`, mapper
derivation, `@uionrender` hook execution and repository hydration. Run:

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/editable-table.spec.tsx
```

Story: `src/lib/components/editable-table/DecafEditableTable.stories.tsx`.

## Theme override (`theme` prop)

`theme` accepts a partial of the component theme map; it is merged one level deep over
`editableTableTheme`, so only the given slots change.

```tsx
<DecafEditableTable theme={{ bodyCell: "custom-class" }} />
```
