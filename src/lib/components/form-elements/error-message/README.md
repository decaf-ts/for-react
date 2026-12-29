# DecafFieldError

Standalone form field validation error component rendering the for-angular
`ngx-decaf-field-error` contract.

## What it is

Renders the validation message below a form control as a `role="alert"` region with the shared
error wrapper and a `<p>` holding the message text. While `error` is empty the component renders
nothing. The stylesheet `error-message.css` carries the ported for-angular rule (the `:host`
display/width rules move onto `.dcf-error-message`).

## Consumer API

```tsx
<DecafFieldError
  error="This field is required"    // empty hides the component
  errorId="email-error"             // id referenced by aria-describedby; omitted when empty
  className="mt-2"                  // appended to the alert wrapper
  theme={{ text: "text-error-500" }} // one-level theme override
/>
```

- Renders nothing while `error` is empty.
- The alert wrapper carries `errorMessageTheme.wrapper`, the `dcf-error-message` class (for
  the ported stylesheet), the dark palette class while in dark mode and the caller `className`.
- `errorId` is applied only when non-empty; the id feeds the field `aria-describedby` contract.
- The error string is rendered as a text node, never as markup.

## Gotchas (do not regress)

1. `role="alert"` and the `errorId` must stay on the rendered wrapper; R09's confirm code and
   every R10 field rely on the id for `aria-describedby`.
2. `errorMessageTheme` must stay byte-identical to the for-angular theme constant.
3. The error string never falls back to helper text; fields render both blocks independently.

## Testing

Spec: `tests/unit/components/field-error.spec.tsx` — empty rendering, alert role and id,
wrapper/text slots, caller classes, theme override and dark mode.

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/field-error.spec.tsx
```

Stories: `src/lib/components/form-elements/error-message/DecafFieldError.stories.tsx`
(imports `error-message.css`).

## Theme override (`theme` prop)

`theme` accepts a partial of `IErrorMessageTheme`, merged one level deep over
`errorMessageTheme` by `mergeTheme`; setting `theme` to `undefined` restores the defaults.

```tsx
<DecafFieldError error="Invalid value" theme={{ wrapper: "mt-2" }} />
```
