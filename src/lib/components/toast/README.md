# DecafToast

Guide for LLM agents using this component. Read this before writing consumer code or
touching the component internals.

## What it is

Standalone toast notification with a Flowbite-inspired layout and Ionic-compatible overlay
lifecycle. The React 19 `ref` prop exposes `DecafToastHandle { present, dismiss, onWillDismiss,
onDidDismiss }`; Angular outputs become callback props `onWillPresent`, `onPresent`,
`onWillDismiss` and `onDidDismiss`. The component renders nothing while closed.

## Consumer API

```tsx
<DecafToast
  isOpen={open}                        // true presents, false dismisses
  message="Operation completed"
  header="Saved"
  color="success"                      // ToastColor; drives palette + default status icon
  icon="check"                         // overrides the color-derived icon
  duration={3000}                      // ms; 0 = indefinite; timeout role on auto-dismiss
  position="bottom"                    // 'top' | 'bottom' | 'middle'
  layout="baseline"                    // 'baseline' | 'stacked'
  buttons={[{ text: 'Undo', handler, role: 'confirm', icon: 'undo', color: 'primary', fill: 'solid', side: 'end' }]}
  animated                           // 200ms enter / 250ms exit; false = instant
  translucent={false}
  keyboardClose={false}
  borders={false}                      // true: surface border takes the icon color
  className="extra"
  baseClassName=""                     // overrides the theme base slot
  onWillPresent={() => undefined}
  onPresent={() => undefined}
  onWillDismiss={(detail) => undefined} // IToastEventDetail { data, role }
  onDidDismiss={(detail) => undefined}
  onIsOpenChange={(isOpen) => undefined}
/>
```

Imperative component API through the `ref` prop: `present()`, `dismiss(data?, role?)` →
`Promise<boolean>`, `onWillDismiss()`, `onDidDismiss()` → `Promise<IToastEventDetail>`. Use the
shared toast helper to create and present an overlay:

```ts
const toast = getRgxToast({ duration: 5000 });   // ToastOptions seeds the defaults
await toast.show("Saved", { color: "success" }); // any subset; the rest merges over the toast defaults
await toast.create({ message: "Saved" });        // no complete options object needed
```

`ToastOptions` (exported from `src/lib/shared/types.ts`) is the accepted parameter type of
`getRgxToast`, `RgxToast` (`constructor`, `show`, `create`, `inform`) and
`RgxRenderingEngine.getToast`: every member is optional, `duration` takes any number, and the
`cssClass` key is the legacy alias of `className`. Omitted keys resolve to `DEFAULT_TOAST_OPTIONS`
(`duration: 3000`, `position: 'top'`, `animated: true`); a complete `DecafToastOptions` object
stays assignable. `RgxToast` mounts `DecafToast` through `overlay-host.ts` and unmounts its host
50 ms after `didDismiss`.

### Behavior contracts

- **`isOpen` is the single source of truth**: the effect presents/dismisses on flips; both paths
  write the state back through `onIsOpenChange`. Concurrent transitions are guarded no-ops.
- **Animated transitions**: present waits a double `requestAnimationFrame` + 200 ms enter window;
  dismiss runs a 250 ms exit (`toast-hiding`) before unrendering. `animated: false` skips both.
- **Buttons**: string shorthand normalizes to `{ text }`; `start`/`end` partition by `side`; a
  button `handler` runs first and returning exactly `false` suppresses dismissal; otherwise the
  toast dismisses with `role: btn.role ?? 'cancel'`. Button color falls back to `'medium'` for
  `role: 'cancel'`, then to the toast color, then `'primary'`.
- **Contextual icons**: `success`→`check`, `danger`→`x`, `warning`→`alert-triangle`, everything
  else→`info-circle`; a caller `icon` always wins. The Flowbite-style icon/text divider renders
  only in `baseline` layout with an icon.
- **Duration**: a positive value auto-dismisses with role `'timeout'`; the timer is cleared on any
  dismissal or re-present.

## Gotchas (do not regress)

- **`onWillDismiss`/`onDidDismiss` replay the last detail** after dismissal completes.
- **`dismiss` returns `false` when nothing is rendered** or a dismissal is in flight.
- **The divider vs plain content classes hinge on layout + icon presence** — stacked layout and
  icon-less toasts keep the plain start margin.
- **Unknown `color` values fall back to the `default` theme entries** for both icon badge and
  border.
- **`RgxToast.create()` forwards only the enumerated option keys** (`message`, `header`, `color`,
  `duration`, `position`, `animated`, `className`, `buttons`, `icon`, `layout`, `translucent`) with
  `cssClass` mapped to `className`; adding a new input requires extending both.
- **Auto-destroy is deferred 50 ms after dismiss** so the exit animation finishes.
- **Close button box** is `max(1.5rem, T*8/9)`; margins and padding stay fixed spacing.
- **Stacking band**: the fixed container is `z-index: 50000`, above Ionic overlays (`20000 + n`)
  and the loading spinner (`40000`). Do not lower it into either band.
- **Inline context**: `.dcf-toast-inline` keeps the container in the host flow (galleries/tests).

## Testing

Spec: `tests/unit/components/toast.spec.tsx` — default props, surface/content/icon/button layouts,
present/dismiss lifecycle and callbacks, double-rAF enter, duration auto-dismiss,
`onWillDismiss`/`onDidDismiss` replay, ref handle, StrictMode/SSR and theme contracts. Run:

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/toast.spec.tsx
```

Story: `src/lib/components/toast/DecafToast.stories.tsx` (imports `toast.css`).

## Theme override (`theme` prop)

`theme` accepts a partial of `toastTheme`; `mergeTheme` merges it one level deep over the default
theme constant, so only the given slots change. Nested maps merge one level (overriding one key
keeps its siblings), and setting `theme` to `undefined` restores the defaults.
