# DecafSkeleton (`ngx-decaf-skeleton`)

Guide for LLM agents using this component. Read this before writing consumer code or
touching the component internals.

## What it is

First-party loading-placeholder primitive: pulsing Tailwind shapes (`text`, `rect`, `circle`)
with the shared accessibility contract (`role="status"` wrapper with `aria-busy` and an
`sr-only` loading announcement). No Ionic dependency. Registered for dynamic rendering as
`ngx-decaf-skeleton`.

## Consumer API

```tsx
<DecafSkeleton />                                  // one text line
<DecafSkeleton shape="text" lines={3} />           // three text bars
<DecafSkeleton shape="circle" width={48} height={48} />
<DecafSkeleton shape="rect" width="100%" height="120px" animated={false} />
<DecafSkeleton label="Fetching..." className="w-64" theme={{ fill: "bg-primary-200" }} />
```

- `shape`: `'text'` (default) | `'rect'` | `'circle'`; unknown values fall back to `text`.
- `lines`: text-line count, default `1`, clamped to at least one integer line (fractional, zero
  and negative counts collapse to one). `rect` and `circle` always render one shape.
- `width` / `height`: CSS length (`'60%'`) or pixel number (`48`); unset keeps the shape default.
- `animated`: adds `animate-pulse motion-reduce:animate-none`; `false` drops both classes.
- `label`: screen-reader text; defaults to the translated `component.skeleton.loading` key.
- `aria-hidden`: forwarded to the status wrapper; pass `"true"` when a host live region already
  announces the loading state (as `DecafEmptyState` and `DecafList` do).
- `className`, `enableDarkMode` (default `true`), `locale`, `uid`, `theme`.

## Gotchas (do not regress)

- Unknown `shape` values fall back to `text`.
- `lines` applies only to `text`; `rect` and `circle` stay single-shape.
- Keep the skeleton free of Ionic elements.
- Every visual bar is `aria-hidden`; the announcement lives in the `sr-only` span.

## Spec

`tests/unit/components/skeleton.spec.tsx`.
