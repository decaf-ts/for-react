# DecafAlert (`ngx-decaf-alert`)

Guide for LLM agents using this component. Read this before writing consumer code or
touching the component internals.

## What it is

The toast content (message, header, icon, color variants, buttons, layouts) as a persistent block in the
page flow: a normal `div`, not an overlay. No position, no timer, no present/dismiss lifecycle, never
moved to `document.body`. The close button hides the block with a short leave animation. Class strings
live in `theme.ts` (copied byte for byte from the for-angular reference) and the keyframes in `alert.css`.

## Consumer API

```tsx
<DecafAlert
  visible={true}                    // false renders nothing; the host owns the flag
  onVisibleChange={(visible) => setShow(visible)}
  header="Warning"
  message="Storage nearly full"
  color="warning"                   // ToastColor; palette, default icon, role
  icon="check"                      // overrides the color-derived icon
  layout="baseline"                 // 'baseline' | 'stacked'
  buttons={[{ text: 'Undo', handler, role, icon, color, fill, side }]}
  closable={true}                   // false: no close button
  animated={true}                   // false: no enter/leave animation
  borders={false}                   // true: border takes the color
  translatable={true}               // false renders header/message verbatim
  className="extra"
  baseClassName={...}               // overrides the theme base slot
  theme={...}
  ref={elementRef}                  // React 19 ref on the root block
  onClose={(detail) => onClose(detail)} // IToastEventDetail { data: undefined, role }
>
  projected content
</DecafAlert>
```

### Header and message translation

`translatable` (default `true`) drives both `header` and `message`. With the default, each renders
through `useTranslate` and follows language changes; `translatable={false}` renders the values verbatim.
Literal strings without a matching key render unchanged either way.

### Behavior contracts

- Close button (and any action button whose handler does not return `false`) calls
  `onVisibleChange(false)` and `onClose` once with the button role (`cancel` for the close button).
- Leave animation: when animated (default), the block keeps `alertTheme.animation.leave`
  (`dcf-alert-leave`, keyframes in `alert.css`) and unmounts on `animationend` or the 200 ms fallback;
  `onClose` still emits immediately. `animated={false}` removes the element right away.
- `prefers-reduced-motion: reduce` suppresses the animation in `alert.css`.
- Setting `visible` back to `true` renders the block again.
- Role: `role="alert"` for `danger` and `warning` (`ALERT_ASSERTIVE_COLORS` in `theme.ts`), `role="status"`
  otherwise.
- Close button accessible name: translated `component.alert.close`.
- Close button has a visible focus ring (`focus-visible:ring-2`); every class lives in `theme.ts` with
  `dark:` variants.

## Gotchas

- The style strings in `alertTheme` must stay single-spaced.
- Not hidden by a timer: the host owns `visible`.
- The close button is a `DecafButton` with a translated `sr-only` label and a `DecafIcon` `x` of size 24.
- `theme` is merged one level deep; setting it to `undefined` restores the defaults.

## Testing

Spec: `tests/unit/components/alert.spec.tsx` — defaults, content, close/reopen, leave animation,
roles, icon badge, action buttons, translation, theme slots, dark palette class, the theme override
helper and the engine-materialized alert node contract.

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/alert.spec.tsx
```

Stories: `src/lib/components/alert/DecafAlert.stories.tsx` (imports `alert.css`).

## Theme override (`theme` prop)

`theme` accepts a partial of the component theme map; it is merged one level deep over `alertTheme`
through `mergeTheme`, so only the given slots change.

```tsx
<DecafAlert theme={{ base: "custom-class" }} message="Hello" />
```

Nested maps merge one level (overriding one key keeps its siblings), and setting `theme` to
`undefined` restores the defaults.
