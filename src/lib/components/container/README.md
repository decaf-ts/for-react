# DecafContainer

Guide for LLM agents using this component. Read this before writing consumer code or
touching the component internals.

## What it is

UIKit-style layout container: a single `<div class="dcf-container">` with width size
modifiers, optional flex positioning of content, vertical padding control and a
fullscreen (viewport height) mode. Styling comes from `containerTheme` (`theme.ts`) and
`container.css`, which ports the for-angular `container.component.scss` utilities.

## Consumer API

```tsx
<DecafContainer
  size="small"                  // ContainerSizes; default 'expand' (no max-width)
  flex={true}                   // flex layout; default true
  position="center"             // FlexPosition; default 'center'
  verticalPadding="small"       // boolean | ContainerSizes; default 'small'
  fullscreen={false}            // min-h-screen; default false
  className="extra"
  theme={...}                   // ThemeOverride<IContainerTheme>
  ref={elementRef}              // React 19 ref on the root div
>
  Content
</DecafContainer>
```

- Size modifiers: `xsmall` (750px), `small` (900px), `large` (1400px), `xlarge` (1600px),
  `expand` (no max-width). Sizes without a dedicated modifier keep the default 1200px.
- `position` only styles positions that have a `dcf-flex-*` utility (left, center, right,
  between, around); others resolve to an inert class.
- `verticalPadding`: `true` = responsive padding, `false` = none, a size = its matching
  padding scale; `expand` keeps the responsive padding.
- `elementClass` is `` `dcf-container ${sizeClass} ${verticalPaddingClass} ${flexClass} ${fullscreenClass} ${className}`.trim() ``.

## Gotchas (do not regress)

- **`.dcf-container` must not set `display` unconditionally.** `container.css` is unlayered
  and would beat both the `flex` utility and `dcf-flex`; the `flow-root` rule is gated by
  `:not(.flex):not(.dcf-flex)`.
- **`container.css` never declares a `:root` palette.** Breakpoints are literals (`640px`,
  `992px`) taken from `src/assets/theme/breakpoints.scss`.
- The `DecafContainer.stories.tsx` story imports `container.css` so the utilities load in
  Storybook; `scripts/bundle-styles.mjs` concatenates the sheet into `lib/styles.css`.

## Testing

Spec: `tests/unit/components/container.spec.tsx` — default classes, size modifiers, fallback
max-width, flex on/off, positions, fullscreen, className append, content projection, every
`ContainerSizes` size and vertical padding slot, theme overrides and the stylesheet contract.

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/container.spec.tsx
```

Stories: `src/lib/components/container/DecafContainer.stories.tsx`.

## Theme override (`theme` prop)

`theme` accepts a partial of the component theme map; it is merged one level deep over
`containerTheme` through `mergeTheme`, so only the given slots change.

```tsx
<DecafContainer theme={{ size: { large: "custom-class" } }}>…</DecafContainer>
```

Nested maps merge one level (overriding one key keeps its siblings), and setting `theme` to
`undefined` restores the defaults.
