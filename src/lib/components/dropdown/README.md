# DecafDropdown

Guide for LLM agents using this component. Read this before writing consumer code or touching
the component internals.

## What it is

Conditional dropdown menu panel (`role="menu"`). The consumer owns the trigger button; the panel
renders nothing while `isOpen` is false and is lifted into the top layer through
`useRgxOverlayPanel` (`align="auto"`, `placement="auto"`, `matchWidth={false}`) while open.
`DecafDropdownItem` (`item/`) renders the menu rows. Neither component is registered as an
engine tag.

## Consumer API

```tsx
<button
  type="button"
  aria-haspopup="menu"
  aria-controls="account-menu"
  aria-expanded={open}
  className="dropdown-toggle"
  onClick={() => setOpen(!open)}
>
  Account
</button>
<DecafDropdown
  id="account-menu"                       // optional id on the role=menu panel
  role="menu"                             // menu (default) or dialog for a searchable listbox
  isOpen={open}                           // false renders nothing
  ariaLabel="Account"                     // optional accessible name
  ariaLabelledBy="trigger-label"          // optional naming id
  anchor={triggerRef}                     // explicit anchor; else previous element sibling, else parent
  baseClassName="..."                     // replaces dropdownTheme.base
  className="extra"
  enableDarkMode={true}                   // adds dcf-palette-dark on a dark scheme
  theme={...}                             // ThemeOverride<IDropdownTheme>
  ref={panelRef}                          // React 19 ref on the panel root
  onClose={() => setOpen(false)}          // outside mousedown, Escape, Tab and item choice
>
  <DecafDropdownItem onClick={save}>Save</DecafDropdownItem>
  <DecafDropdownItem disabled>Disabled</DecafDropdownItem>
  <DecafDropdownItem route="/settings">Settings</DecafDropdownItem>
</DecafDropdown>
```

- Class list: `${baseClassName || dropdownTheme.base} ${className}` plus `dcf-palette-dark` when
  the active scheme is dark and `enableDarkMode` is true.
- `id`, `aria-label` and `aria-labelledby` are rendered only when given.

## Behavior contracts

- Opening captures the previously focused element and focuses the first enabled
  `[role="menuitem"], [role="menuitemradio"]` button (or the panel when none). Roving tabindex
  keeps `0` on the focused enabled item and `-1` on every other enabled or disabled item.
- While focus is in the panel, ArrowDown and ArrowUp wrap among the enabled items, Home and End
  jump to the enabled boundaries, each moving focus and the roving tabindex.
- Escape prevents default, calls `onClose` and returns focus to the captured element. Tab calls
  `onClose` without returning focus. Clicking an enabled item closes and returns focus.
- A document `mousedown` outside the panel and outside this dropdown's own toggle calls
  `onClose` once. The own toggle is the trigger whose `aria-controls` list contains the panel
  `id` (or the legacy `.dropdown-toggle` closest ancestor) found from the element focused when
  the menu opened, falling back to the panel's previous element sibling. The listeners are
  removed when the panel closes or the component unmounts.

## Gotchas (do not regress)

- Keep both toggle lookups: `aria-controls` matching the panel `id` is the preferred contract
  and the `.dropdown-toggle` fallback stays for existing consumers.
- Focus must be on the trigger when opening the menu so the outside handler can identify the own
  toggle when it renders elsewhere from the panel.

## Testing

Spec: `tests/unit/components/dropdown.spec.tsx`. Story: `DecafDropdown.stories.tsx`.

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/dropdown.spec.tsx
```
