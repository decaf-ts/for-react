# DecafEmptyState (`ngx-decaf-empty-state`)

Guide for LLM agents using this component. Read this before writing consumer code or
touching the component internals.

## What it is

Card-backed empty-state block: icon, translated title and subtitle, optional action button and
a refresh skeleton. Built on `DecafCard`, `DecafCardTitle`, `DecafCardSubtitle`, `DecafIcon`,
`DecafButton` and `DecafSkeleton`. Registered for
dynamic rendering as `ngx-decaf-empty-state`.

The spinner wrapper is a `role="status"` live region that stays mounted with a translated
label; `aria-busy` follows `refreshing`, the wrapper renders no height while idle
(reserving `2rem` height only while refreshing), and a two-line `DecafSkeleton` renders only while `refreshing`.

## Consumer API

```tsx
<DecafEmptyState
  title="No invoices"               // translated when translatable (default true)
  subtitle="Nothing for {0}"        // translated with { 0: searchValue }; sanitized HTML
  searchValue="abc"                 // interpolated into the subtitle translation
  icon="folder-open"                // icon name; default 'folder-open'
  showIcon={true}                   // default true
  iconSize="large"                  // 'large' | 'small'
  iconColor="medium"                // ElementColor or raw class token
  titleColor="primary"              // optional dcf-color- token
  subtitleColor="dark"
  buttonText="Create"               // presence alone shows the button
  buttonLink="/invoices/create"     // string route OR () => void callback
  fill="solid" color="primary" size="default"
  translatable={true}
  refreshing={false}                // true renders the skeleton instead of the card
  className="extra"                 // forwarded to the card (text-center is appended)
  onButton={() => onAction()}
/>
```

- Button visibility (`showActionButton`): non-empty `buttonText`, OR a `buttonLink`, OR
  `model` + `route` set and CREATE is among the granted `operations` (default `[READ]`).
  Without `buttonText` the label falls back to the `component.empty_state.button_create`
  translation key.
- Click routing: string `buttonLink` passes `safeHref` and navigates through
  `useRgxBase().router`; function `buttonLink` is invoked; neither but `model` + `route`
  navigates to `/{route}/create`. `onButton` is emitted once on every click path.

### Behavior contracts

- While `refreshing` only the two-line skeleton (`w-full max-w-xs`, `aria-hidden="true"` so
  the outer status region is the single exposed live region) renders; the card is withheld.
- The card receives `title=""`, `description=""`, `enableDarkMode` forwarded and
  `className` equal to `className` plus `text-center`. Children render in order: icon
  (`mb-4 opacity-75`), title, subtitle and the action button inside a `mt-3` wrapper.
- The action button carries `emptyStateTheme.actionButton[size]` after the button size preset
  (`h-auto` plus a `min-h-*` token formula matching that preset). A label that wraps in a
  narrow container grows the pill instead of painting outside the preset's fixed height
  (BUG-10-12-2026-01).
- Subtitle translation receives the search term as `{ '0': escapeHtml(searchValue) }` and is
  sanitized with `sanitizeHtmlContent` before `dangerouslySetInnerHTML`.
  `translatable={false}` renders the subtitle as plain text.
- Title, subtitle and the action button render conditionally — all content blocks can be absent.
- `name` defaults to `'EmptyStateComponent'` (engine identity); `ref` attaches to the
  always-mounted status wrapper.

## Gotchas (do not regress)

1. The subtitle goes through `dangerouslySetInnerHTML` after translation and sanitization;
   the search value is HTML-escaped first so it stays inert text. Keep the template
   developer-controlled; the specs pin both the escaping and the sanitizer.
2. The create-by-model-route path silently depends on the granted `operations` list
   (default is READ only): a missing button with `model` + `route` set is usually a
   permissions default, not a rendering bug.
3. Do not pin a fixed height back onto the action button: the size preset's height from
   `--dcf-control-height` is neutralized by `emptyStateTheme.actionButton` and a wrapped label
   must be allowed to grow it (do not regress BUG-10-12-2026-01).

## Testing

Spec: `tests/unit/components/empty-state.spec.tsx` — defaults, ordered content, skeleton
gating, status region, subtitle interpolation and sanitization, action button visibility and
click paths, theme slots, dark palette class and the theme override helper.

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/empty-state.spec.tsx
```

Stories: `src/lib/components/empty-state/DecafEmptyState.stories.tsx`.

## Theme override (`theme` prop)

`theme` accepts a partial of the component theme map; it is merged one level deep over the
default theme constant through `mergeTheme`, so only the given slots change.

```tsx
<DecafEmptyState theme={{ spinnerContainer: "custom-class" }} />
```

Nested maps merge one level (overriding one key keeps its siblings), and setting `theme` to
`undefined` restores the defaults.
