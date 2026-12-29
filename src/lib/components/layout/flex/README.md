# DecafFlex

Guide for LLM agents using this component. Read this before writing consumer code or touching
the component internals.

## What it is

UIKit-style flex container: a single root element whose class list carries `dcf-flex` plus one
`dcf-flex-*` modifier per configured input and an optional `dcf-grid-<gap>` class. The utility
rules live in `src/lib/components/layout/flex.css` (ported from the for-angular
`src/assets/theme/utils/flex.scss`).

## Consumer API

```tsx
<DecafFlex
  justify="between"          // left | center | right | between | around
  align="middle"             // stretch | top | middle | bottom
  direction="row"            // row | row-reverse | column | column-reverse
  wrap="wrap"                // wrap | nowrap | wrap-reverse
  gap="small"                // LayoutGridGap | string; default '' (no gap class)
  className="extra"
  theme={...}                // ThemeOverride<IFlexTheme>
  ref={elementRef}           // React 19 ref on the root element
>
  <span>Left</span>
  <span>Right</span>
</DecafFlex>
```

- With no inputs the class list is exactly `dcf-flex`.
- `theme` merges one level into `flexTheme` (`base` slot).

## Gotchas (do not regress)

- Classes are the for-angular class contract byte for byte; only configured modifiers render.
- `flex.css` never declares a `:root` palette; breakpoints are literals.
- The story imports `flex.css` and the width utilities it renders; `scripts/bundle-styles.mjs`
  concatenates every sheet into `lib/styles.css`.

## Testing

Spec: `tests/unit/components/flex.spec.tsx`. Story:
`src/lib/components/layout/flex/DecafFlex.stories.tsx`.

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/flex.spec.tsx
```
