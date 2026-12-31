# `DecafAsciiBanner` (`ngx-decaf-ascii-banner`)

Renders text as an ascii banner using the ported upstream `banner()`, then delegates drawing to
`DecafAscii`/`mount()`. Every `BannerOptions` field is accepted as a prop and/or through the
`options` prop. It registers itself through `registerAsciiComponents()` when called by the host.

## Consumer API

```tsx
<DecafAsciiBanner text="hello" options={{ color: "#f97316", shadow: "rounded" }} />
<DecafAsciiBanner text="hello" color={["#f97316", "#f778ba"]} effect="type" />
<DecafAsciiBanner text="hello" mono fps={12} />
```

| Prop | Default | Meaning |
| --- | --- | --- |
| `text` | `""` | Text drawn in block letters. |
| `options` | `{}` | `BannerOptions` passed to `banner()`. |
| `font`, `pixel`, `gap`, `shadow`, `fill`, `effect`, `speed`, `glint`, `type`, `color`, `shadowColor`, `pad`, `size`, `max`, `name` | unset | Individual `banner()` options; a defined prop overrides the same key in `options`. |
| `label` | `undefined` | Accessible name; defaults to the banner `meta.name` (`options.name` or the drawable text). |
| `mono` | `false` | Force a coloured banner into a `<pre>`. |
| `fps` | `undefined` | Frame-rate override passed to the inner ascii component. |
| `theme` | `undefined` | Partial `IAsciiBannerTheme` merged into `asciiBannerTheme`. |
| `className` | `""` | Extra classes appended to the banner root. |
| `uid` | generated | Written to the root `data-uid` attribute. |
| `locale`, `refreshing`, `enableDarkMode`, `node` | | Shared component contract. |

## Behavior contracts

- `banner(text, mergedOptions)` builds the piece; coloured banners draw on `<canvas>` unless `mono`
  is true, matching `DecafAscii`.
- When `banner()` rejects the text or options, the component logs
  `console.warn('<ngx-decaf-ascii-banner> could not draw:', error)` and renders no wrapper or
  surface, matching upstream React `<Banner>`.
- The accessible name lives on the inner `<pre>`/`<canvas>` (`role="img"`, `aria-label`).
- The component applies the dark palette class when `enableDarkMode` is true and the media service
  reports dark mode.

## Gotchas (do not regress)

- `text` that the selected font cannot draw throws inside `banner()` and therefore warns and renders
  nothing; this is upstream behavior, not a silent blank banner.
- The `options` object is merged shallowly; individual props win key by key.
- Keep the component thin: mount lifecycle, surface choice and a11y live in `DecafAscii`.
