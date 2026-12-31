# `@decaf-ts/for-react/ascii`

Animated ASCII art for React, a faithful browser-targeted port of
[`bas3line/ascii`](https://github.com/bas3line/ascii) (`ascii.rest` v0.4.0, MIT) plus two React
components: `DecafAscii` (`ngx-decaf-ascii`) and `DecafAsciiBanner` (`ngx-decaf-ascii-banner`).
Everything the upstream browser renderer does is ported unchanged: frame math, ramps, glyph data,
palettes, easing, banner fonts/shadows, SVG output and the kit.

The port is split across three related secondary entry points:

| Entry | Contents | Use it for |
| --- | --- | --- |
| `@decaf-ts/for-react/ascii` | Pieces, `load`/`names`/`canvas`/`isPiece`, `mount`, `svg`, `banner`, the piece types, `UPSTREAM`, `DecafAscii` and `DecafAsciiBanner`. | Rendering pieces and mounting them in React. |
| `@decaf-ts/for-react/ascii-kit` | All of upstream `ascii.rest/kit` as named exports and as the `kit` namespace (`kit.sea(...)` and `sea(...)` both work). | Authoring custom pieces: recipes plus the draw, field, vector, particle, image and FX modules. |
| `@decaf-ts/for-react/ascii-core` | The piece contract types (`Category`, `Env`, `Frame`, `Meta`, `Options`, `Piece`) and `banner()` plus its types. | Sharing the piece contract or building banners without the full `ascii` entry. |

Upstream attribution: `ascii.rest` by [@bas3line](https://github.com/bas3line), MIT licensed.
The upstream license text is kept in `src/ascii/UPSTREAM-LICENSE.md` and shipped with the package
as `ascii/UPSTREAM-LICENSE.md`; the package `NOTICE` carries the attribution entry. The split into
`ascii-core` and `ascii-kit` does not change the attribution or scope: all ported source files
retain their upstream headers and comments.

## Consumer API

The preferred kit import is `@decaf-ts/for-react/ascii-kit`; both the namespace and named styles
are supported:

```ts
// Namespace style
import { kit } from "@decaf-ts/for-react/ascii-kit";

const ocean = kit.sea({ palette: "ocean" });

// Named style
import { sea, spinning, torus } from "@decaf-ts/for-react/ascii-kit";

const donut = spinning(torus(), { speed: "slow" });
```

`import { kit } from "@decaf-ts/for-react/ascii"` remains as a compatibility re-export for one
minor and is deprecated; prefer `@decaf-ts/for-react/ascii-kit`:

```ts
// Deprecated for one minor: import { kit } from "@decaf-ts/for-react/ascii-kit" instead
import { kit } from "@decaf-ts/for-react/ascii";
```

`banner` and the piece contract types are still exported from `@decaf-ts/for-react/ascii`; its
`src/ascii/banner.ts` and `src/ascii/types.ts` shims re-export them from
`@decaf-ts/for-react/ascii-core`.

Import the pieces, mounting helpers, SVG output and React components from the `ascii` entry point:

```tsx
import {
  banner,
  canvas,
  isPiece,
  load,
  mount,
  names,
  svg,
  DecafAscii,
  DecafAsciiBanner,
  registerAsciiComponents,
} from "@decaf-ts/for-react/ascii";

registerAsciiComponents();

const stop = mount(document.querySelector("pre")!, await load["donut"]());
```

### `DecafAscii` (`ngx-decaf-ascii`)

| Prop | Default | Meaning |
| --- | --- | --- |
| `piece` | `undefined` | A piece object/module (`{ meta, default }`) or a piece name; names load lazily through `load`, handling late resolution and unmount. |
| `options` | `undefined` | `MountOptions` forwarded to `mount()`; only a real (serialized) change restarts the piece. |
| `label` | `undefined` | Accessible name; defaults to the piece `meta.name` (or the requested name before load). |
| `mono` | `false` | Forces a coloured piece into a `<pre>` as text in one ink. |
| `fps` | `undefined` | Frame-rate override; wins over `options.fps`. |
| `theme` | `undefined` | Partial `IAsciiTheme` merged over `asciiTheme`. |
| `className` | `""` | Extra classes for the rendered surface. |
| `uid` | generated | Stable `data-uid` written to the surface. |
| `locale`, `refreshing`, `enableDarkMode` | | Shared component contract; `enableDarkMode` follows the media service dark palette (default `true`). |

`surfaceClass` is the theme root plus the `pre` or `canvas` slot plus `className`; the rendered
`<pre>`/`<canvas>` carries `role="img"` and `aria-label`.

### `DecafAsciiBanner` (`ngx-decaf-ascii-banner`)

| Prop | Default | Meaning |
| --- | --- | --- |
| `text` | `""` | The text, in block letters. |
| `options` | `{}` | `BannerOptions` forwarded to `banner()`. |
| `font`, `pixel`, `gap`, `shadow`, `fill`, `effect`, `speed`, `glint`, `type`, `color`, `shadowColor`, `pad`, `size`, `max`, `name` | unset | Individual `banner()` options; a defined prop overrides the same key in `options`. |
| `label` | `undefined` | Accessible name override. |
| `mono` | `false` | Forces a coloured banner into a `<pre>`. |
| `fps` | `undefined` | Frame-rate override for the inner `DecafAscii`. |
| `theme` | `undefined` | Partial `IAsciiBannerTheme` merged over `asciiBannerTheme`. |
| `className` | `""` | Extra classes for the banner root. |
| `uid` | generated | Stable `data-uid` written to the root. |

When `banner()` rejects the text or options, the component logs a warning and renders nothing.

## Behavior contracts

- No DOM is touched at import time; mounting is guarded for SSR and only runs in the browser.
- `mount()` stops and restarts whenever the piece, options, frame rate or surface element changes,
  and on unmount.
- Components register explicitly through `registerAsciiComponents()` (`ngx-decaf-ascii` and
  `ngx-decaf-ascii-banner`, both `display`); importing the subpath has no registration side effect.
- Invalid or missing pieces render nothing; a failed dynamic import logs a warning and stays idle.

## Attribution and license

Port of [`bas3line/ascii`](https://github.com/bas3line/ascii) (`ascii.rest` v0.4.0, MIT). The
upstream MIT license text is kept in `src/ascii/UPSTREAM-LICENSE.md`. The pinned baseline, update
steps and intentional deviations live in `src/ascii/upstream-baseline.json` and `UPSTREAM`.
