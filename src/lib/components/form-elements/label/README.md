# DecafLabel

Standalone form field label component rendering the for-angular `ngx-decaf-label` contract as
a native `<label>`.

## What it is

Presents the field caption above or beside a control: the translated `label || text` span,
projected `children`, the `for` control link, the required asterisk and the caller classes. It
is a presentational element with no form binding; the field components compose it.

## Consumer API

```tsx
<DecafLabel
  for="email-input"        // htmlFor; omitted when empty
  label="form.email"       // translation key or literal; translated
  text="Email"             // fallback when label is empty
  required                 // renders <span aria-hidden="true">*</span>
  className="mb-2"         // appended to the label classes
  theme={{ requiredMark: "text-error-700" }}
>
  <span>Extra content</span>
</DecafLabel>
```

- `label` wins over `text`; an empty display label renders no text span.
- The display label is a text node (translated through `useTranslate`); markup characters are
  printed literally, never parsed as HTML.
- `for` is rendered only when non-empty; `htmlFor` stays `undefined` otherwise.
- The required marker renders only while `required` is true and carries `aria-hidden="true"`.
- Default label classes: `mb-1.5 flex items-center text-sm font-medium text-gray-700
  dark:text-gray-400`; the dark palette class (`dcf-palette-dark`) is appended while
  `enableDarkMode` is true and the active scheme is dark.

## Gotchas (do not regress)

1. The label text never uses `dangerouslySetInnerHTML`; the text stays escaped.
2. `labelTheme.requiredMark` must stay byte-identical to the for-angular theme constant.
3. `enableDarkMode={false}` keeps the dark palette class off the element.

## Testing

Spec: `tests/unit/components/label.spec.tsx` — text precedence, literal text rendering,
`htmlFor` handling, required mark, caller classes, children, theme override and dark mode.

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/label.spec.tsx
```

Stories: `src/lib/components/form-elements/label/DecafLabel.stories.tsx`.

## Theme override (`theme` prop)

`theme` accepts a partial of `ILabelTheme`, merged one level deep over `labelTheme` by
`mergeTheme`; setting `theme` to `undefined` restores the defaults.

```tsx
<DecafLabel label="Name" required theme={{ requiredMark: "custom-mark" }} />
```
