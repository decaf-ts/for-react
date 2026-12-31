# DecafBadge

Guide for LLM agents using this component. Read this before writing consumer code or
touching the component internals.

## What it is

Compact semantic label (status/category chip) with optional leading and trailing icons.
Pure presentational: all styling comes from the computed Tailwind class string in
`theme.ts` (`badgeTheme`), which the compiler forces to cover every `BadgeColor` x
`ElementFill` pair.

## Consumer API

```tsx
<DecafBadge
  fill="light"         // 'clear' | 'outline' | 'light' | 'solid'; default 'light'
  shape="circled"      // 'circled' (pill) | 'rounded'; default 'circled'
  size="default"       // 'small' | 'default' | 'large'; default 'default'
  color="primary"      // BadgeColor; default 'primary'
  ariaLive="polite"    // optional: 'off' | 'polite' | 'assertive'
  startIcon="check"    // Tabler icon name or inline <svg>; optional
  endIcon="check"      // Tabler icon name or inline <svg>; optional
  className="shrink-0" // applied to the wrapper div around the badge span
  content="Active"     // replaces children when set
>
  Active
</DecafBadge>
```

- `BadgeColor` is the subset `primary | success | error | warning | info | light | dark`
  (`Extract` of `ElementColor`).
- `content` replaces `children` when set.
- `className` is applied to the wrapper `<div>` around the badge `<span>`, mirroring the
  for-angular template; the span itself carries only the generated classes. There are no user
  interaction outputs.
- `handlers` and `events` are contract-only registries kept for for-angular parity (the rendering
  engine writes them); the reference template does not render or invoke them.
- `ariaLive` optionally sets `aria-live` on the rendered span; when omitted the attribute stays
  absent.

### Behavior contracts

- Renders a wrapper `<div>` carrying `className` around one `<span>` carrying `badgeTheme.base`,
  `shape[shape]`, `size[size]` and `color[fill][color]`.
- Icons render only when non-empty, before/after the label. A registered Tabler icon name
  renders through `DecafIcon` with `size="small"`; inline `<svg` markup passes
  `sanitizeHtmlContent` before `dangerouslySetInnerHTML`, so hostile markup is stripped.
- **Dark palette text contrast**: every `clear` and `outline` slot keeps at least 4.5:1 on dark
  surfaces; the `light` fill with `primary` uses `dark:text-primary-300`.

## Testing

Spec: `tests/unit/components/badge.spec.tsx` — default and variant classes, `aria-live`,
`content` precedence, icon slots through `DecafIcon` and the sanitizer, the exhaustive
`badgeTheme` sweep over every `fill x color`, size and shape pair, and the theme override helper.

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/badge.spec.tsx
```

Story: `src/lib/components/badge/DecafBadge.stories.tsx`.

## Theme override (`theme` prop)

`theme` accepts a partial of the component theme map; it is merged one level deep over the
default theme constant through `mergeTheme`, so only the given slots change.

```tsx
<DecafBadge theme={{ base: "custom-class" }}>Active</DecafBadge>
```

Nested maps merge one level (overriding one key keeps its siblings), and setting `theme` to
`undefined` restores the defaults.
