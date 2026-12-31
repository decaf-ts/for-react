# DecafLoading

Guide for LLM agents using this component. Read this before writing consumer code or
touching the component internals.

## What it is

Full-viewport loading overlay with an **`ion-loading`-compatible API**: dimmed backdrop,
focus traps, and a centered card hosting the first-party `DecafSpinner` plus an optional
message. Closed renders nothing; open renders a `role="dialog"` overlay and unmounts on
close. `animated` binds the keyframe enter classes (`dcf-loading-backdrop-enter`,
`dcf-loading-wrapper-enter`) defined in `loading.css`; `translucent` applies the blur
treatment through `loading.css` on the overlay class `dcf-loading-translucent`.

## Consumer API

```tsx
<DecafLoading
  isOpen={loading}                     // controlled: true presents, false dismisses
  spinner="dots"                       // 'crescent' | 'dots' | 'pulse' | null (no spinner)
  spinnerColor="primary"               // ElementColor forwarded to the spinner
  message="Loading records..."         // blank or undefined renders no message
  duration={5000}                      // ms; 0 = open until dismissed; timeout role on auto-dismiss
  showBackdrop={true}
  backdropDismiss={false}
  translucent={false}
  animated={true}
  keyboardClose={true}
  overlayIndex={0}                     // raise when stacking overlays (message id)
  className="extra"
  htmlAttributes={{ "data-x": 1 }}
  onWillPresent={() => undefined}
  onPresent={() => undefined}
  onWillDismiss={(detail) => undefined} // ILoadingEventDetail { data, role }
  onDidDismiss={(detail) => undefined}
  onIsOpenChange={(open) => undefined}
/>
```

Imperative API through a React 19 `ref` prop: `present()`,
`dismiss(data?, role?)` -> `Promise<boolean>`, `willDismiss()`, `didDismiss()` ->
`Promise<ILoadingEventDetail>`.

```tsx
const ref = React.createRef<DecafLoadingHandle>();
<DecafLoading ref={ref} message="Loading" />;
await ref.current?.present();
await ref.current?.dismiss(undefined, "cancel");
```

### Behavior contracts

- **`isOpen` is the controlled open state**: flipping it presents or dismisses; `present()`
  and `dismiss()` call `onIsOpenChange` with the new state. Concurrent calls are no-ops.
- **Lifecycle callbacks**: `onWillPresent` -> `onIsOpenChange(true)` -> `onPresent` on
  present; `onWillDismiss`/`willDismiss()` -> `onIsOpenChange(false)` -> `onDidDismiss`/
  `didDismiss()` on dismiss, all carrying `{ data, role }` (`backdrop` from the backdrop,
  `timeout` from the duration).
- **Leave hold**: when `animated` is true and the Web Animations API is present, dismissal
  switches backdrop and card to the leave classes (`dcf-loading-backdrop-leave`,
  `dcf-loading-wrapper-leave`) and keeps the overlay in the DOM until its `animationend` (or a
  250 ms fallback); without Web Animations support or with `animated` false it unmounts at
  once, matching the for-angular `animate.leave` fallback.
- **Translucent**: the root gets `dcf-loading-translucent`; `loading.css` paints the wrapper
  with the translucent light/dark background and `backdrop-filter` (dark through
  `dcf-palette-dark` on the root).
- **A11y**: the root is `role="dialog"` `aria-modal="true"` `tabindex="-1"` with
  `aria-labelledby` pointing at `loading-<overlayIndex>-msg` only while a message exists;
  the card carries `role="status"` `aria-busy="true"` and an `sr-only` translation;
  `keyboardClose` blurs the active element on present.
- **`message` updates live** with the prop; undefined, empty and whitespace-only values
  render no message and drop `aria-labelledby`.

## Gotchas (do not regress)

- **`spinner: null` removes the spinner slot entirely**; `undefined` shows the default
  `crescent`. Keep that distinction.
- **`htmlAttributes` skips the reserved `class`, `id` and `style` keys** on purpose; the
  className/id props own those attributes.
- **`dismiss` returns `false` when nothing is presented** — callers relying on `true`
  must handle the not-presented case.
- **`willDismiss()`/`didDismiss()` replay the last detail** when called after dismissal.
- **Never use `forwardRef`**: the handle is exposed through the React 19 `ref` prop and
  `useImperativeHandle`.

## Testing

Spec: `tests/unit/components/loading.spec.tsx` — closed rendering, presentation with
spinner/message/aria-labelledby, reserved attributes, status semantics, lifecycle
callbacks, dismissal promises, isOpen/ref toggling, concurrency guards, live message
updates, backdrop/Enter/Space dismissal, duration timeout, transition/translucent
treatment, keyboard close, dark palette class and theme overrides.

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/loading.spec.tsx
```

Story: `src/lib/components/loading/DecafLoading.stories.tsx`.

## Theme override (`theme` prop)

`theme` accepts a partial of the component theme map; it is merged one level deep over
the default theme constant through `mergeTheme`, so only the given slots change.

```tsx
<DecafLoading isOpen theme={{ wrapper: "custom-class" }} />
```

Nested maps merge one level (overriding one key keeps its siblings), and setting `theme` to
`undefined` restores the defaults.
