# `DecafAscii` (`ngx-decaf-ascii`)

Renders an ascii piece through the ported upstream `mount()`: `<pre>` for text pieces and
`<canvas>` for coloured pieces (`meta.palette`), unless `mono` forces text. It registers itself
through `registerAsciiComponents()` when called by the host; import the `/ascii` entry where the
component is used.

## Consumer API

```tsx
<DecafAscii piece="donut" />
<DecafAscii piece={rust} options={{ text: "hello" }} label="Rust logo" />
<DecafAscii piece="night-coast" mono fps={12} />
```

| Prop | Default | Meaning |
| --- | --- | --- |
| `piece` | `undefined` | Piece object/module (`{ meta, default }`) or piece name. A string name loads lazily through `load[name]()`; stale loads after a change or unmount are ignored. |
| `options` | `undefined` | `MountOptions` (piece options plus optional `fps`/`motion`). Only a real serialized change restarts the piece. |
| `label` | `undefined` | Accessible name; defaults to the loaded piece `meta.name`, or the requested name while loading. |
| `mono` | `false` | Force a coloured piece into a `<pre>` in one ink. |
| `fps` | `undefined` | Frame-rate override; wins over `options.fps`. |
| `theme` | `undefined` | Partial `IAsciiTheme` merged into `asciiTheme` via `mergeTheme`. |
| `className` | `""` | Extra classes appended to the surface theme classes. |
| `uid` | generated | Written to the surface `data-uid` attribute. |
| `locale`, `refreshing`, `enableDarkMode`, `node` | | Shared component contract. |

The rendered `<pre>`/`<canvas>` gets `surfaceClass()` (root + `pre` or `canvas` slot +
`className`), `role="img"` and `aria-label`.

## Behavior contracts

- Surface choice is synchronous for names through `canvas.has(name)` and for objects through
  `meta.palette`, so a coloured piece gets its `<canvas>` from the first render.
- The effect that mounts calls the unchanged upstream `mount()` on the resolved element and stops
  it whenever the piece, options, frame rate or surface element changes, and on unmount.
- No DOM access happens at import time; mounting is guarded so SSR is safe.
- The component applies the dark palette class (`dcf-palette-dark`) when `enableDarkMode` is true
  and the media service reports dark mode.
- Invalid or missing pieces render nothing; a failed dynamic import logs a warning and leaves the
  component idle.

## Gotchas (do not regress)

- `mount()` uses `ResizeObserver`, `IntersectionObserver`, `matchMedia`, `requestAnimationFrame`
  and `document` listeners. jsdom specs must stub those globals; missing globals are caught and
  warned, not turned into silent empty renders.
- Do not reimplement the renderer in the component; it stays a thin lifecycle wrapper over
  `mount()`.
- The `options` key is `JSON.stringify`-based, like upstream React `<Ascii>`; values that do not
  survive JSON serialization are not forwarded. Circular options fall back to empty options.
