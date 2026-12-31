# DecafProgress

Accessible progressbar for determinate and indeterminate work. It is a standalone function
component exported from the components barrel.

## Consumer API

```tsx
<DecafProgress value={completed} max={total} label="Upload progress" />
<DecafProgress indeterminate ariaLabel="Loading results" />
<DecafProgress value={7} max={10} labelPosition="outside" ariaLabel="Indexing" />
<DecafProgress value={40} gradient labelPosition="inside" size="large" />
<DecafProgress
  value={score}
  palette={[
    { rule: "< 25", color: "bg-error-500" },
    { rule: "< 50", color: "bg-warning-500" },
    { rule: ">= 50", color: "bg-success-500" },
  ]}
/>
```

- `value` defaults to `0`; non-finite or non-numeric runtime values resolve to `0`.
- `max` defaults to `100`; non-finite or non-positive runtime values resolve to `100`.
- Determinate values are clamped between `0` and the resolved maximum. `aria-valuenow` and the
  visible fill use that clamped value; `aria-valuetext` carries the rounded percent.
- `indeterminate` defaults to `false`. When true, the fill animates, `aria-valuenow` and
  `aria-valuetext` are omitted, and no percent label renders in either position.
- `label` optionally renders visible text above the bar.
- `labelPosition` defaults to `'above'` and accepts `'above' | 'outside' | 'inside'`: `outside`
  renders the rounded percent at the end of the bar row, `inside` renders it white and centered in
  the fill. The visible `label` stays above the bar for every position.
- `size` defaults to `'default'` and accepts `'small' | 'default' | 'medium' | 'large' | 'xlarge'`,
  mapping to track heights `h-1.5`, `h-2`, `h-3`, `h-4` and `h-5`. `default` keeps the historical
  `h-2` height, so an absent prop renders exactly as before.
- `gradient` defaults to `false`; when true the determinate fill uses the
  `bg-linear-to-r from-primary-500 to-primary-700` slot instead of the solid default.
- Give the progressbar an accessible name with `ariaLabel` or `ariaLabelledBy`. When neither is set,
  the visible `label` supplies the accessible name.
- `refreshing` is a contract-only prop kept for for-angular parity (the reference template does
  not render it); it defaults to false and does not change the rendered output.
- `className` appends classes to the wrapper. `enableDarkMode` defaults to true and follows the
  media service; set it false to ignore palette changes.

## Palette rules

`palette` accepts an ordered array of `IProgressPaletteEntry` (`{ color: string; rule: string }`)
and defaults to `[]`.

- The rule grammar is `<`, `>`, `<=` or `>=` followed by a decimal threshold, compared against the
  ROUNDED displayed percent on the 0-100 scale (the number the label shows), e.g. `< 50`, `>= 80.5`.
  A consumer whose `max` differs from 100 still writes 0-100 thresholds.
- The FIRST entry in declaration order whose rule matches wins; later matches are ignored. An empty
  array or no match keeps the default fill.
- An unparsable rule, or an entry with an empty colour, is skipped without throwing and the
  remaining entries are still evaluated. The fill always keeps a colour.
- A `color` matching `#rgb`, `#rrggbb` or `#rrggbbaa` is applied as an inline `background-color`;
  any other value is applied as class tokens on the fill. A palette match drops both the default
  `bg-primary-500` and the gradient, so exactly one colour source renders.
- Class colours must be emitted by the consumer's Tailwind build; a hex always works.
- Class colours may carry `dark:` variants. A hex applies unchanged in both palettes — it is one
  authored colour, and the consumer picks it.
- Palette resolution applies to determinate progress only; indeterminate keeps its own animation
  slot.

## Theme and accessibility contracts

The `progressTheme` and `progressSizes` maps in `theme.ts` own all visual classes. Each slot renders
in the markup; the dark palette uses Tailwind `dark:` utilities. The inner track carries
`role="progressbar"`, `aria-valuemin="0"`, the resolved `aria-valuemax`, and a determinate
`aria-valuenow` plus `aria-valuetext` only. The white inner label reaches at least 4.5:1 contrast on
both gradient stops (`primary-500` is `#5b2ecc`, 7.77:1 on white; `primary-700` is darker).

## Do not regress

- Keep invalid values safe and clamp determinate values to the range.
- Keep `aria-valuenow` and `aria-valuetext` absent in indeterminate mode.
- Keep exactly one fill colour source per render (palette, gradient or default — never two).
- Keep `default` at `h-2` and `gradient` off by default, so existing consumers render unchanged.
- Keep all `theme.ts` slots represented in the DOM and toggle the `dcf-palette-dark` root class only
  when `enableDarkMode` is true.

## Tests and story

Spec: `tests/unit/components/progress.spec.tsx` — range semantics, naming, percent placement, sizes,
gradient, palette parsing and precedence, hex versus class application, indeterminate behaviour,
every theme slot and size key, dark-mode reaction and theme overrides.

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/progress.spec.tsx
```

Story: `src/lib/components/progress/DecafProgress.stories.tsx`.

## Theme override (`theme` prop)

`theme` accepts a partial of the component theme map; it is merged one level deep over
the default theme constant through `mergeTheme`, so only the given slots change.

```tsx
<DecafProgress value={40} theme={{ base: "custom-class" }} />
```

Nested maps merge one level (overriding one key keeps its siblings), and setting `theme` to
`undefined` restores the defaults.
