# DecafLayout

Guide for LLM agents using this component. Read this before writing consumer code or touching
the component internals.

## What it is

Responsive row orchestrator for metadata-driven children. Groups children into rows, resolves
each cell's width under the upstream width contract and renders every cell through the layout
primitives: `DecafGrid` (`grid/`), `DecafCol` (`col/`) and the plain row block. Sibling
primitives live in the same folder: `grid/` (`DecafGrid`), `flex/` (`DecafFlex`) and `col/`
(`DecafCol`).

## The `@uilayout` decorator drives the engine path

Consumers decorate the MODEL; the engine materializes `ngx-decaf-layout` — never set `flexMode`
by hand:

```ts
@uilayout('ngx-decaf-layout', colsMode, rows, props)
```

- `colsMode: boolean` → `{ flexMode: true, cols: 1 }` (FLEX mode; widths from the row weight).
- `colsMode: number` → `{ flexMode: false, cols: colsMode }` (GRID mode; widths from the
  declared count).
- `rows`: number or array (strings become row titles); `props` merges as component inputs.
- Child placement: `@uilayoutprop(col, row)` — FIRST ARG IS COL.

On the engine path `DecafLayout` reads `node.children` and renders each cell with
`<RgxNodeView node={child}/>`; `childrenDefinitions` is ignored while a node is present.

## Consumer API

```tsx
<DecafLayout
  rows={2}                       // number or array of titles/row objects; default 1
  cols={2}                       // declared grid column count; boolean counts as 1; default 1
  gap="collapse"                 // LayoutGridGap | string; default 'collapse'
  grid={true}                    // wrap rows in DecafGrid
  flexMode={false}               // flex width math and the dcf-flex-mode row marker
  maxColsLength={6}              // caps the child-count branch only
  wrapItems={false}              // wrap each cell content in a dcf-list-item element
  borders={false}                // dcf-grid-bordered on the row grid
  match={false}                  // dcf-grid-match on the row grid
  breakpoint="medium"            // forwarded to columns (dcf-width-*@m/@l/...)
  className=""                   // extra classes handed to the row grid host
  enableDarkMode={true}          // root carries dcf-palette-dark when the scheme is dark
  operation="create"             // forwarded to legacy definitions
  includeHidden={false}          // render hidden definitions visually hidden
  parentForm={...}               // forwarded to legacy definitions
  childrenDefinitions={[...]}    // legacy definitions until R13
  formProvider={...}             // accepted for compatibility until R13
  cardBody="small"               // card padding when wrapping a ngx-decaf-crud-form
  cardType="shadow"              // card shadow mode when wrapping a ngx-decaf-crud-form
  theme={...}                    // ThemeOverride<ILayoutTheme>
  ref={elementRef}               // React 19 ref on the root section
/>
```

## Width and row contracts (upstream parity — do not "fix")

- **Rows**: a child groups by `props.row` (1-based; non-finite/0 defaults to 1). A child with
  `props.order === UIKeys.LAST` and no `props.row` lands on the final effective row; an explicit
  row always wins. In flex mode with exactly one declared row, ordinary child rows grow the row
  list first, then LAST children join the final row. Grid mode clamps a child row above the
  declared count into the last row. Rows without cells are omitted.
- **Grid denominator**: the child-count branch is `Math.min(row child count, maxColsLength)`;
  when it differs from the declared `cols`, the declared column count is the denominator. Cells
  without `props.col` use the declared count. Grid fractions are raw (`2-4`, `1-9`) and collapse
  to `1-1` at or above the declared count.
- **Flex denominator**: when the denominator differs from the declared count, the row weight
  sum decides: numeric columns contribute themselves, non-numeric columns contribute 1 on a
  multi-row layout, `full` contributes 0 and any other string is concatenated with JavaScript
  `+` on a single-row layout.
- **Row containers**: `grid` true renders a `DecafGrid` with `gap`, `match`, `bordered={borders}`
  and `className` equal to the caller class plus `layoutTheme.flexMode` when `flexMode` is true;
  `grid` false renders a plain `div` carrying `layoutTheme.row` (plus `layoutTheme.flexMode`
  when flex mode is active).
- **Titles**: a titled row renders a first full-width `DecafCol` (`breakpoint`, `first`,
  `layoutTheme.title`) holding a translated `h3` that follows language changes.
- **Legacy definitions**: filtered with `resolveDefinitionVisibility` (`shouldSkip` entries are
  omitted), rendered through `getRgxRenderingEngine().renderFieldDefinition` with the layout
  `operation` forwarded, `ngx-decaf-crud-form` wrapped in `DecafCard` (`size={cardBody}`,
  `boxShadow={cardType === 'shadow' ? 'default' : 'none'}`) and a deep-frozen input array kept
  unmutated.
- **Raw React children** are not distributed into rows; use the grid/flex/col primitives for
  direct composition.
- **No Ionic elements**: layout renders zero `ion-*` tags.

## Gotchas (do not regress)

- Never mutate the `childrenDefinitions` input; the spec renders a deep-frozen array.
- `layout.css` never declares a `:root` palette and no rule reaches a nested grid.
- The uid shown in an engine node is owned by the node; the root section renders no duplicate id.
- Spacing between rows comes from the row grid gap (`gap`); a caller that wants vertical rhythm
  between wrapped columns passes a row-gap utility through `className`.

## Testing

Spec: `tests/unit/components/layout.spec.tsx` (row grouping, LAST placement, declared-count
widths, raw fractions, flex growth and weights, borders binding, plain-row fallback, translated
titles, breakpoint/first/hidden, frozen definitions, empty-row omission, clamping,
wrapItems, Ionic-free DOM, theme override, engine node path and the `@uilayout` decorator
contract). Story: `src/lib/components/layout/DecafLayout.stories.tsx`.

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/layout.spec.tsx
```
