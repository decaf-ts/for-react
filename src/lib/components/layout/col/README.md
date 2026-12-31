# DecafCol

Guide for LLM agents using this component. Read this before writing consumer code or touching
the component internals.

## What it is

Layout column cell for `DecafGrid` and `DecafFlex` containers: a single root element carrying
the width fraction at the breakpoint, the first-column and hidden helper classes and the caller
classes. The width and visibility rules live in the mirrored for-angular utilities under
`src/assets/theme/utils/width.scss` and `src/assets/theme/utils/visibility.scss` (compiled into
the shared theme stack).

## Consumer API

```tsx
<DecafCol
  width="1-3"                // raw fraction; 'half' -> 1-2, 'full' -> 1-1
  breakpoint="medium"        // small | medium | large | xlarge (or raw suffix); default 'medium'
  first={false}              // adds dcf-first-column
  hidden={false}             // adds dcf-hidden
  className="extra"
  theme={...}                // ThemeOverride<IColTheme>
  ref={elementRef}           // React 19 ref on the root element
>
  Content
</DecafCol>
```

- `width` is a passthrough: the layout hands over already-resolved fractions, so only
  `half`/`full` are mapped here (for standalone use).
- `breakpoint` maps `small`/`medium`/`large`/`xlarge` to `s`/`m`/`l`/`xl`; any other value is
  used verbatim, producing `dcf-width-<width>@<suffix>` when the resolved width is non-empty.
- `theme` merges one level into `colTheme` (`base` slot; default empty).

## Gotchas (do not regress)

- Width classes stop at 6 columns: `width.css` ships every fraction with a denominator up to 6
  in each breakpoint block (`@s`, `@m`, `@l`, `@xl`).
- `width.css` and `visibility.css` never declare a `:root` palette; breakpoints are literals.
- The story imports the sheets it renders; `scripts/bundle-styles.mjs` concatenates every sheet
  into `lib/styles.css`.

## Testing

Spec: `tests/unit/components/col.spec.tsx`. Story:
`src/lib/components/layout/col/DecafCol.stories.tsx`.

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/col.spec.tsx
```
