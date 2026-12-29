# DecafDropdownItem

Guide for LLM agents using this component. Read this before writing consumer code or touching
the component internals.

## What it is

Single `<button type="button">` row rendered inside `DecafDropdown` (`../`). It renders either
`role="menuitem"` or, when `checked` is set, `role="menuitemradio"` with `aria-checked`. It is
not registered as an engine tag.

## Consumer API

```tsx
<DecafDropdownItem
  onClick={(event) => handle(event)}       // called once with the native event when no route
  route="/settings"                        // navigates through useRgxBase().router.navigate(route)
  disabled={false}
  ariaLabel="Top left (current)"           // required for icon-only items
  checked={true}                           // menuitemradio + aria-checked; omit for menuitem
  baseClassName="..."                      // replaces dropdownItemTheme.base
  className="extra"
  theme={...}                              // ThemeOverride<IDropdownItemTheme>
  ref={buttonRef}                          // React 19 ref on the button
>
  Top left
</DecafDropdownItem>
```

- Class list: `${baseClassName || dropdownItemTheme.base} ${className}` trimmed.
- `aria-label` renders only when given; `aria-checked` renders only when `checked` is a boolean;
  the button always carries `tabindex="-1"` and native `disabled` when disabled.

## Behavior contracts

- Clicking while disabled prevents default and does nothing.
- Clicking with a non-empty `route` navigates through `useRgxBase().router.navigate(route)` and
  emits no `onClick` (the shared `RgxRouterService`, not React Router).
- Any other click prevents default and calls `onClick` once with the native event.

## Gotchas (do not regress)

- The item must stay a single always-present button: conditional wrappers drop projectable
  children; route navigation stays imperative on purpose.

## Testing

Spec: `tests/unit/components/dropdown-item.spec.tsx`. Story: `DecafDropdownItem.stories.tsx`.

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/dropdown-item.spec.tsx
```
