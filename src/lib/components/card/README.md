# DecafCard (`ngx-decaf-card`) + content companions

Guide for LLM agents using this component. Read this before writing consumer code or
touching the component internals.

## What it is

Tailwind-styled card surface with ion-card compatible attributes. Renders as a static
surface, a clickable button or an anchor (`button` / `href` props). This folder also hosts
the content companions `DecafCardTitle` (`ngx-decaf-card-title`), `DecafCardSubtitle`
(`ngx-decaf-card-subtitle`), `DecafCardDescription` (`ngx-decaf-card-description`) and
`DecafCardMeta` (`ngx-decaf-card-meta`). Class strings live in `theme.ts` and are copied
byte for byte from the for-angular reference.

## Consumer API

```tsx
<DecafCard
  title="Invoice"                 // non-empty renders the header block; translated by default
  translatable={true}             // false renders the title verbatim
  description="Muted text"        // rendered only together with a title; never translated
  divider={true}                  // header/body hairline; default true
  image={src}                     // image placed at imagePosition (safeImageSrc allowlist)
  imagePosition="left"            // 'top' (default) | 'bottom' | 'left' | 'right'
  imageAlt="alt text"
  button={true}                   // renders a native button + interactive treatment
  href={url}                      // renders an anchor; internal routes go through the router
  target="_blank"                 // target present => href is NOT routed internally
  rel="noopener"                  // merged with noopener noreferrer for target _blank
  download={false}                // string | boolean
  type="button"                   // native type on the button branch
  color={color}                   // colored surface; 'transparent' = surfaceless card
  borders={true}                  // undefined follows the surface
  boxShadow="default"             // 'none' | 'small' | 'default' (default) | 'medium' | 'large'
  disabled={disabled}
  routerDirection="forward"       // router state for internal navigation
  className="extra"
  enableDarkMode={true}           // adds dcf-palette-dark on the root in dark scheme
  onClick={(event) => open(event)}
  ref={cardRef}                   // React 19 ref on the rendered root
>
  <DecafCardTitle ariaLevel="2" content="Weekly report" />
  <DecafCardSubtitle>Last 7 days</DecafCardSubtitle>
  <DecafCardDescription content={["Line one", "Line <b>two</b>"]} />
  <DecafCardMeta>Task</DecafCardMeta>
</DecafCard>
```

All companions accept `className` appended to their fixed classes and a `theme` override;
`DecafCardTitle` additionally accepts `content` and `ariaLevel` (default `'1'`) and renders
`role="heading"` with `aria-level`. `DecafCardSubtitle` is hard-wired to level 3.
`DecafCardDescription` accepts `content` (`string | readonly string[]`, default `''`) and
`translatable` (boolean, default `false`): a non-empty `content` replaces the projected
children, each item renders on its own `<span class="block">` inside the single `<p>`, empty
or whitespace items are skipped, and an empty or all-blank value falls back to children.
`content` is HTML sanitized by `sanitizeHtmlContent`: `b`, `br` and safe `a href` survive;
scripts, event handlers, iframes, unsafe styles and SMIL elements are stripped.

### Title translation

`title` (default `''`) and `translatable` (default `true`) translate through `useTranslate`
in all three branches (anchor/button/static) and follow language changes;
`translatable={false}` renders the title verbatim. Literal titles without a matching key
render unchanged. `description` is not translated.

### Behavior contracts

- **Internal routing**: an `href` starting with `/` (but not `//`) without an explicit
  `target` calls `useRgxBase().router.navigate(href, undefined, { state: { navigationDirection: routerDirection } })`;
  external URLs stay native anchors. The `href` passes `safeHref`; an unsafe scheme drops the
  attribute.
- **Border default**: `borders` defaults to `undefined` and follows the surface — default and
  `light` surfaces carry the outline, colored and `transparent` surfaces don't. Explicit
  `true`/`false` forces either way.
- **Colored surfaces** switch title/description to contrast text and use
  `CARD_BORDER_SHADES[color]` for the divider.
- Side images (`left`/`right`) switch the root to `flex-row` and wrap content in a column;
  top/bottom keep a full-width image over a column layout.
- Disabled cards prevent the click, drop the anchor `href` attribute, set `aria-disabled`
  (and `tabindex="-1"` on the anchor), and never call `onClick`.
- `size="blank"` forces the transparent surface and drops the border and divider unless
  `borders` is true.

## Gotchas (do not regress)

1. **Header block requires a non-empty `title`** — `description` alone renders nothing.
2. **Divider requires a non-empty `title`** — cards with projected body content and no title
   have no divider.
3. **`routerAnimation` is accepted but unused** (API parity with ion-card). Do not wire it up
   silently.
4. `href` starting with `//` is treated as external on purpose (protocol-relative URL).
5. **`size="blank"` ignores `color`**: the `transparent` surface wins. Use `className` or a
   non-blank size for a background.
6. The card image passes `safeImageSrc`; an unsafe source renders no `<img>`.

## Testing

Specs: `tests/unit/components/{card,card-title,card-subtitle,card-description,card-meta}.spec.tsx`
— branches, image placement, surface/border/divider matrix, router navigation, disabled
gating, engine-materialized node contract, theme sweeps, companion contracts and the theme
override helper.

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/card.spec.tsx
```

Stories: `src/lib/components/card/DecafCard.stories.tsx` and one story per companion.

## Theme override (`theme` prop)

`theme` accepts a partial of the component theme map; it is merged one level deep over the
default theme constant through `mergeTheme`, so only the given slots change.

```tsx
<DecafCard theme={{ titleWrap: "p-4" }} />
<DecafCardMeta theme={{ base: "custom-class" }}>Meta</DecafCardMeta>
```

Nested maps merge one level (overriding one key keeps its siblings), and setting `theme` to
`undefined` restores the defaults.
