# DecafIcon

Guide for LLM agents using this component. Read this before writing consumer code or
touching the component internals.

## What it is

Tabler icon primitive with an **`ion-icon`-compatible API**. Renders icons through an SVG
sprite (`assets/icons-sprites.svg`), accepts `name`/`color`/`size`/`flipRtl`, and adds optional
themed fill containers (`fill`/`shape`).

## Consumer API

```tsx
<DecafIcon
  name="home"                          // or legacy 'ti-home'; ti- prefix is stripped
  spritePath="assets/icons-sprites.svg"
  color="primary"                      // palette name or any CSS color
  size="large"                         // 'small' (18) | 'large' (32) | number | pixel or CSS length string; default 24
  stroke={1.5}
  flipRtl={true}
  ariaLabel="Home"                     // decorative aria-hidden when empty
  className="custom-icon"
/>
<DecafIcon name="home" button onClick={(event) => onClick(event)} />
<DecafIcon name="home" color="success" fill="light" shape="circled" />
```

When `button` is true the wrapper renders as a `<button>` (with `type`, default `'button'`) and
calls `onClick`; `disabled` blocks and suppresses the click.

### Behavior contracts

- **Sprite resolution**: `name` -> `${spritePath}#tabler-<cleanName>`; `cleanName` strips a
  legacy `ti-` prefix. The SVG carries `tabler-icon ti tabler-icon-<name> ti-<name>` classes and
  one `<use>` whose href passes `safeHref` so an unsafe `spritePath` never binds.
- **Sizing goes on the SVG**, never on the wrapper span: `small`=18, `large`=32, numbers
  and numeric strings pass through, everything else (including an unparsable string) defaults
  to 24.
- **Color resolution**: `var(--dcf-color-<name>, <raw>)` so palette names and raw CSS
  colors both work. Suppressed when a `fill` is active — the glyph then inherits the fill
  palette's text color via `currentColor`.
- **`borders` is an alias for `fill="outline"`**: an explicit `fill` always wins; both
  render through the same effective fill path.
- **Fill containers**: `fill` in `clear | outline | light | solid`; color must be one of
  `primary | success | error | warning | info | light | dark`, unknown values fall back to
  the `primary` palette. `shape` (`circled | rounded`) only applies with a `fill`.
- **Accessibility contract**: `ariaLabel` set -> `role="img"` + `aria-label`; empty ->
  `aria-hidden="true"`.
- **Button reset**: full box reset (`bg-transparent border-none p-0 m-0 cursor-pointer`) when
  no fill; with a fill the box resets are dropped so fill classes win the cascade (margin and
  cursor resets always stay).
- **Keyboard focus**: every `button` rendering carries `iconTheme.buttonFocus`.

## Gotchas (do not regress)

- **Do not reintroduce `.dcf-icon` / `.dcf-icon-button` legacy classes** — the spec asserts
  they are absent and that layout utilities live on the wrapper instead.
- **Sizing lives on the SVG** attributes and inline style, never wrapper size classes.
- **The resolved color stays `undefined` while a fill is active** — an inline
  `stroke`/`style.color` leak would paint solid-fill glyphs in the wrong color.
- **Fill coverage is compile-enforced**: `iconTheme.fill` is keyed by `ElementFill × IconColor`
  via `as const satisfies`.
- **`shape` without `fill` is a silent no-op**.
- **Never put `outline-none` in the button reset** — it cancels the `focus-visible:outline-*`
  indicator (spec-pinned).

## Testing

Spec: `tests/unit/components/icon.spec.tsx` — sprite href, `ti-` sanitization, sizing, stroke,
palette color resolution, labelled vs decorative a11y, `flipRtl`, wrapper/button utilities,
fill/shape/color contract, button click and suppression, sprite path allowlisting and the theme
override helper.

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/icon.spec.tsx
```

Story: `src/lib/components/icon/DecafIcon.stories.tsx`.

## Theme override (`theme` prop)

`theme` accepts a partial of the component theme map; it is merged one level deep over the
default theme constant through `mergeTheme`, so only the given slots change.

```tsx
<DecafIcon name="home" theme={{ fillBase: "custom-class" }} />
```

Nested maps merge one level (overriding one key keeps its siblings), and setting `theme` to
`undefined` restores the defaults.
