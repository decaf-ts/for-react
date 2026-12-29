# DecafGrid

Guide for LLM agents using this component. Read this before writing consumer code or touching
the component internals.

## What it is

UIKit-style grid container: a single root element whose class list carries the `dcf-grid`
contract plus the gap, match, divider, bordered and child-width modifiers. The utility rules
live in `src/lib/components/layout/grid.css` (ported from the for-angular
`src/assets/theme/utils/grid.scss`).

## Consumer API

```tsx
<DecafGrid
  gap="small"                // LayoutGridGap | string; default 'small'; '' drops the gap class
  match={false}              // dcf-grid-match: equal-height columns
  divider={false}            // dcf-grid-divider
  bordered={false}           // dcf-grid-bordered
  childWidth="1-2"           // dcf-child-width-<childWidth>
  className="extra"
  theme={...}                // ThemeOverride<IGridTheme>
  ref={elementRef}           // React 19 ref on the root element
>
  <DecafCol width="half">Left</DecafCol>
  <DecafCol width="half">Right</DecafCol>
</DecafGrid>
```

- The class list is `gridTheme.base` (`dcf-grid`), `dcf-grid-<gap>` when `gap` is truthy,
  `dcf-grid-match`, `dcf-grid-divider`, `dcf-grid-bordered`, `dcf-child-width-<childWidth>`
  when set and `className`.
- `gap=""` renders no gap modifier.
- `theme` merges one level into `gridTheme` (`base` slot).

## Gotchas (do not regress)

- Grid and flex classes are the for-angular class contract byte for byte; do not rename them.
- `grid.css` never declares a `:root` palette; breakpoints are literals.
- The story imports `grid.css` so Storybook loads the utilities; `scripts/bundle-styles.mjs`
  concatenates the sheet into `lib/styles.css`.

## Testing

Spec: `tests/unit/components/grid.spec.tsx`. Story:
`src/lib/components/layout/grid/DecafGrid.stories.tsx`.

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/grid.spec.tsx
```
