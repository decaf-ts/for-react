# DecafNotFound

Guide for LLM agents using this component. Read this before writing consumer code or touching
the component internals.

## What it is

Standalone 404 page: full-screen error state with the 404 artwork inlined as SVG (painted with
the design's `text-error-500`, no external asset), translatable copy and a back-home button.
Render it on a `**` wildcard route.

## Consumer API

```tsx
<DecafNotFound
  appName="SaasKit"       // footer line; footer hidden when empty
  homeRoute="/dashboard"  // back-button target, default '/'
/>
```

Typical route wiring:

```tsx
<Route path="**" element={<DecafNotFound appName="Decaf" />} />
```

### Behavior contracts

- **Copy is translatable**: heading `notFound.title`, message `notFound.message`, button
  `notFound.back`, resolved through `useTranslate`.
- **Back button** navigates through the shared router service `navigate(homeRoute)` — no
  history back, no external outputs.
- **Footer** renders only when `appName` is set: `© <currentYear> - <appName>`, captured at
  render time.
- **Artwork** carries `role="img"` and `aria-label="404"`.

## Gotchas (do not regress)

- **The artwork is inlined on purpose** — do not extract it to an asset file; the module
  comment pins "no external asset dependency".
- **`currentYear` is computed once per render** — acceptable for a 404 page.
- **Theme override**: `theme` merges one level deep over `notFoundTheme` via `mergeTheme`.

## Testing

Spec: `tests/unit/components/not-found.spec.tsx` — folder/theme/story/override, translated
heading/artwork/message/button, home-route navigation, footer hidden without `appName` and
rendered with app name and current year.

Story: `src/lib/components/utils/not-found/DecafNotFound.stories.tsx`.
