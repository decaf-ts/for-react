# DecafSpinner

Guide for LLM agents using this component. Read this before writing consumer code or
touching the component internals.

## What it is

First-party SVG/CSS loading indicator with an **`ion-spinner`-compatible API**: three
designs (`crescent` rotating arc, `dots` hopping circles, `pulse` breathing circle),
semantic palette colors, duration and pause control, plus the Flowbite accessibility
contract (`role="status"` wrapper, decorative svg, `sr-only` announcement).

## Consumer API

```tsx
<DecafSpinner
  name="dots"                          // 'crescent' (default) | 'dots' | 'pulse'; unknown falls back to crescent
  color="success"                      // ElementColor applied as text-* classes; svg paints via currentColor
  duration={2000}                      // animation-duration in ms; unset = design default
  paused={false}                       // toggles animation-play-state
  size="large"                         // 'small' | 'default' | 'large' preset or a pixel number
  stroke={2}                           // crescent stroke / dots radius; ignored by pulse
  label="Fetching records..."          // sr-only text; default: component.spinner.loading catalog
  className="h-8 w-8"                  // resizes the wrapper box (size.default preset, 24px, when unset)
  enableDarkMode={true}
/>
```

### Behavior contracts

- **Paint path**: `color` puts the palette's `text-*` classes on the wrapper; the svg
  inherits through `currentColor`, so strokes and fills follow in every variant.
- **Sizing is the wrapper box**: the svg fills it. `size` preset applies theme
  width/height classes and an unset `size` applies the `size.default` preset (`h-6 w-6`);
  the `base` slot carries no fixed box, so a named size never competes with the default
  24px pair; a numeric `size` bypasses the map with explicit pixel styles and no size
  class; `className="h-8 w-8"` also works.
- **Stroke geometry**: the crescent radius shrinks as `stroke` grows so the stroke never
  clips the 24-unit viewBox; the crescent renders a gray track circle behind the accent
  arc.
- **Animation classes live per variant**: crescent's rotation is on the svg; dots and
  pulse animate their inner circles instead of the svg box.
- **A11y**: wrapper is `role="status"` with a visually hidden announcement — the `label`
  prop verbatim, else the translated `component.spinner.loading` catalog value.
- **Dark mode**: the root carries `dcf-palette-dark` while the active scheme is dark,
  gated by `enableDarkMode`.

## Gotchas (do not regress)

- **Unknown `name` values must fall back to `crescent`** — do not pass unknown names
  through to the markup.
- **`duration` and `paused` bind as styles on the animated elements**, not classes; an
  unset `duration` must leave `animation-duration` absent.
- **Dots/pulse animation classes must stay off the svg box** — moving them onto the svg
  breaks the animation targets.
- **`stroke` overflow compensation is intentional**: large values shrink the crescent
  radius; do not clamp the input instead.
- **`resolvedLabel` resolves synchronously through `useTranslate`** — a missing translation
  surfaces the raw catalog key by design.

## Testing

Spec: `tests/unit/components/spinner.spec.tsx` — status wrapper and hidden svg, translated
announcement and `label` override, language change, every `ElementColor`, per-variant
animation placement, size presets and pixel sizing, stroke geometry, duration/paused
styles, unknown-name fallback, dark palette class and the theme override helper.

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/spinner.spec.tsx
```

Story: `src/lib/components/spinner/DecafSpinner.stories.tsx`.

## Theme override (`theme` prop)

`theme` accepts a partial of the component theme map; it is merged one level deep over
the default theme constant through `mergeTheme`, so only the given slots change.

```tsx
<DecafSpinner theme={{ base: "custom-class" }} />
```

Nested maps merge one level (overriding one key keeps its siblings), and setting `theme` to
`undefined` restores the defaults.

## Stylesheet

`spinner.css` ports the for-angular `spinner.component.scss`: `.dcf-spinner` sets `line-height: 0`,
`.dcf-spinner-svg` displays the svg as a block and `.dcf-spinner-dot:nth-of-type(n)` staggers the
dots delays (0s, 150ms, 300ms). The wrapper carries `dcf-spinner` and the svg carries
`dcf-spinner-svg` alongside the theme slots.
