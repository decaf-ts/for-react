# DecafLogo

Guide for LLM agents using this component. Read this before writing consumer code or
touching the component internals.

## What it is

Standalone brand/logo block for the menu header (`menuHeader` slot) or the app header,
following the app-sidebar reference: the square icon logo and the full logo + text block
share the same stage, one over the other, and are **exclusive in every settled state**.
While the host menu rail is collapsed, only the icon is shown; when the menu expands — or
while the collapsed rail is hover/focus expanded — the icon crossfades out and the full
block fades in and is revealed left to right (`clip-path`), in step with the menu width.

## Consumer API

```tsx
<DecafLogo
  collapsed={collapsed}                 // host menu rail state; drives the swap
  title="Decaf App"                     // visible text block + alt fallback
  alt="Decaf company logo"              // independent image alternative text
  subtitle="v1.0.0"                     // optional muted line under the title
  iconSrc="assets/images/decaf-logo-icon.svg"
  logoSrc="assets/images/decaf-logo.svg"
  logoSrcDark="assets/images/decaf-logo-white.svg"
  logoWidth={150}                       // optional full-logo width in pixels or CSS
  logoHeight={69}                       // optional full-logo height in pixels or CSS
  iconSize={48}                         // optional square icon size in pixels or CSS
  className="extra"
/>
```

Dimension inputs also accept CSS lengths such as `'9.375rem'`. When omitted, the full logo
is 7/9 of `--dcf-control-height` high and 7/3 wide, matching the taller logo's aspect and the collapsed icon is a 2/3 square.
The resolved widths also feed the `--dcf-logo-icon-w` and `--dcf-logo-logo-w` custom properties
bound on the root, which size the shared stage and anchor the text block in both states.

Typical placement — inside a `menuHeader` slot, where the menu panel provides the
`group` class that powers the hover/focus reveal.

### Image paths

`iconSrc`, `logoSrc` and `logoSrcDark` are optional. Each resolves on its own:

| Prop | Then `window.ENV.logo` | Then built-in |
| --- | --- | --- |
| `iconSrc` | `icon` | `assets/images/decaf-logo-icon.svg` |
| `logoSrc` | `src` | `assets/images/decaf-logo.svg` |
| `logoSrcDark` | `srcDark`, then `src` | `assets/images/decaf-logo-white.svg` |

The environment is read from `window.ENV.logo` through `BrowserEnvKey`. An explicit `undefined`
falls through, and only non-empty strings are taken from the environment. Every resolved source
passes `safeImageSrc`; a rejected value falls back to the built-in asset.

### Behavior contracts

- **Stacked stage**: the icon is absolutely positioned over the root (`left-1/2` centered while
  collapsed, `left-0` while expanded); the full logo sits in flow inside the shared stage
  (`w-(--dcf-logo-icon-w)` collapsed, `w-(--dcf-logo-logo-w)` expanded). The text block uses
  `ml-3` when expanded and a compensating
  `calc(var(--dcf-logo-logo-w) - var(--dcf-logo-icon-w) + 0.75rem)` margin when collapsed.
- **Rail state** (`collapsed: true`): the icon renders with `visible opacity-100` and the
  `group-hover:`/`group-focus-within:` classes that fade it out; the full-logo and text blocks
  are `invisible opacity-0` with `clip-path: inset(0 100% 0 0)` and are revealed by the same
  group variants with `delay-200`.
- **Expanded state**: the icon is `invisible opacity-0`; the full logo renders with optional
  `logoWidth`/`logoHeight` and a light/dark source swap (`dark:hidden` on the light img,
  `hidden dark:block` on the dark one) plus the optional title/subtitle text block (each
  rendered only when non-empty).
- **Reveal motion** (CSS only): `transition-[opacity,visibility,clip-path] duration-150
  ease-in-out`. The hidden layer leaves the accessibility tree through `visibility`, so each
  settled state exposes one accessible logo image.
- **Image alt text**: `alt` is independent of the visible `title`; when omitted, images use
  `title || 'Logo'`. An explicit empty `alt` remains empty.
- **Color scheme**: the root carries `dcf-palette-dark` while the active scheme is dark.

## Gotchas (do not regress)

- **The collapsed hover/focus reveal only works inside a Tailwind `group` ancestor.**
- **The icon and the wordmark must stay exclusive in every settled state** — one
  visible/accessible logo image at a time; the crossfade uses `visibility`, never `opacity`
  alone.
- **`collapsed` is a prop, not wired to the menu service** — the consumer passes the rail state.
- **Do not put `relative` on the stage or switch the hidden layers to `display: none`** — the
  absolute icon anchors on the root and `display` swaps would kill the transition.

## Testing

Spec: `tests/unit/components/logo.spec.tsx` — stage widths, dimensions, state swapping,
alternative text, environment resolution, unsafe URL rejection, theme slots, light/dark
image classes, dark palette class and theme overrides.

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/logo.spec.tsx
```

Story: `src/lib/components/utils/logo/DecafLogo.stories.tsx`.

## Theme override (`theme` prop)

`theme` accepts a partial of the component theme map; it is merged one level deep over
the default theme constant through `mergeTheme`, so only the given slots change.

```tsx
<DecafLogo theme={{ root: "custom-class" }} />
```

Nested maps merge one level (overriding one key keeps its siblings), and setting `theme` to
`undefined` restores the defaults.
