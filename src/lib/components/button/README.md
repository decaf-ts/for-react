# DecafButton

Guide for LLM agents using this component. Read this before writing consumer code or
touching the component internals.

## What it is

Semantic action control that renders a native `<button>` or `<a>` depending on `href`.
Styling comes from `buttonTheme` (`theme.ts`); interaction gating (disabled) and the
sanitized icon slots and ARIA forwarding live in the component.

## Consumer API

```tsx
<DecafButton
  color="primary"          // ElementColor; default 'primary' ('danger' aliases 'error')
  fill="solid"             // 'solid' (default) | 'light' | 'outline' | 'clear'
  size="default"           // 'small' | 'default' | 'large'; default 'default'
  shape=""                 // ElementShape; '' | 'round' | ... ; default ''
  expand="default"         // 'default' | 'block' | 'full'; default 'default'
  flex="none"              // 'none' (default) | 'start' | 'center' | 'end'
  strong={false}           // bold text; default false
  disabled={false}         // blocks clicks + disabled styling; default false
  type="submit"            // native button type; default 'button'
  form="login-form"        // native form association (button branch only)
  href={url}               // presence switches rendering to an <a>
  target="_blank"          // anchor target (anchor branch only)
  rel="external"
  download={false}         // string | boolean
  autofocus={false}
  className="extra"        // appended after generated classes
  unstyled={false}         // caller classes replace generated presentation classes
  label="component.save"   // translated visible text; replaces children and names control by default
  startIcon="<svg/>"       // sanitized HTML
  endIcon="<svg/>"
  ariaLabel="Close dialog" // aria-label also works; wins over label and is translated
  ariaDescribedBy="description"
  ariaControls="controlled-panel"
  ariaHasPopup="menu"      // boolean | 'menu' | 'listbox' | 'tree' | 'grid' | 'dialog'
  ariaPressed={pressed}    // boolean | 'true' | 'false' | 'mixed'; native button only
  tabIndex={-1}            // optional native control tab order
  onClick={(event) => save(event)}
>
  Save
</DecafButton>
```

`ariaLabel` (and the native `aria-label` alias) is translated like `label`: a locale key becomes
its text and raw text is kept. It overrides the translated `label`; if omitted, the label supplies
the accessible name. When a translation exists but resolves empty, the accessible name falls back
to the raw `ariaLabel`/`label` value. Both the camelCase and kebab bindings are accepted for
`aria-label`, `aria-expanded` and `aria-haspopup`.
`ariaPressed` forwards its value to the rendered native `<button>`; its default `undefined` leaves
`aria-pressed` absent. `tabIndex` forwards an optional tab order to the rendered native control.
`ariaControls` forwards IDs to `aria-controls` on the rendered native button or anchor; its default
`undefined` leaves the attribute absent.
`unstyled` defaults to false. When true, `className` is the complete class list, while the native
button semantics, disabled behavior, click callback and accessibility inputs remain active.

### Behavior contracts

- Anchor branch: `href` present renders `<a>` and ignores `type`; when `disabled`, the anchor's
  `href` attribute is dropped, `aria-disabled="true"` and `tabindex="-1"` are set, and the click
  is prevented without calling `onClick`.
- Anchor `target="_blank"` always yields `noopener` and `noreferrer` in `rel`, appended to any
  caller tokens without duplicates; an empty token list omits the `rel` attribute.
- Theme override: `theme={{ size: { large: "px-8 py-4" }, color: { primary: { solid: "bg-primary-600" } } }}`
  is merged one level deep over `buttonTheme` by `mergeTheme`.
- Disabled buttons never call `onClick`.
- The engine passes a `node` handle to routed buttons: an enabled click calls `node.handleClick`
  when the node exposes one (`@uionclick`), otherwise emits the `clickEvent` output through
  `node.emit`; disabled clicks only prevent the default action.
- `elementClass` combines base/expand/flex/shape/weight/size/`color[fill]`/interaction plus
  `className`; a `round` button keeps the shape slot's box and ignores `size`.
- In forced-colors mode, keyboard focus uses a solid `Highlight` outline. Heights come from
  `--dcf-control-height`: `default` uses it, `small` is 0.5rem less, `large` 0.75rem more; a `round`
  button is always the default square.
- `shape: 'round'` maps to the theme's `round` slot; any other value (including `''`) uses the
  `default` slot.
- Inline `startIcon`/`endIcon` markup passes `sanitizeHtmlContent` before
  `dangerouslySetInnerHTML`, so hostile markup is stripped; `href` passes `safeHref`, so unsafe
  URL schemes never reach the DOM.
- Every `clear`, `outline`, `light` and `solid` slot keeps at least 4.5:1 text contrast and 3:1
  UI boundary contrast across light and dark surfaces.

## Gotchas (do not regress)

1. `aria-label` is mirrored onto the inner native control (`ariaLabel` or the `aria-label` alias)
   so icon-only buttons stay named; an empty translation falls back to the raw value.
2. `type` is ignored on the anchor branch and normalized to `button` or `submit` on the native
   button so invalid metadata cannot submit an enclosing form.
3. `buttonTheme.color.danger` must stay an alias of `color.error` (spec asserts identity).
4. A `round` button ignores `size`; its box comes from the shape slot.

## Testing

Spec: `tests/unit/components/button.spec.tsx` — branch rendering, aria-label, aria-haspopup and
aria-pressed mirroring, tab order, unstyled caller classes, variant classes, focus ring contrast,
the dark text pairing of the `clear` and `outline` slots, disabled click suppression, sanitized
icon slots, URL allowlisting and exhaustive theme contract sweeps (color x fill, size, expand,
flex, shape, weight, interaction) plus the theme override helper.

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/button.spec.tsx
```

Stories: `src/lib/components/button/DecafButton.stories.tsx`.

## Theme override (`theme` prop)

`theme` accepts a partial of the component theme map; it is merged one level deep over the
default theme constant through `mergeTheme`, so only the given slots change.

```tsx
<DecafButton theme={{ base: "custom-class" }}>Save</DecafButton>
```

Nested maps merge one level (overriding one key keeps its siblings), and setting `theme` to
`undefined` restores the defaults.

## Stylesheet

`button.css` ports the applicable for-angular `button.component.scss` rule: `.dcf-button`
applies `text-transform: capitalize`. Angular host display/expansion rules are carried by the
theme `expand` slot (`inline-flex` default, `flex w-full` for `block`/`full`), and the Angular
wrapper `div` does not exist in the React DOM.
