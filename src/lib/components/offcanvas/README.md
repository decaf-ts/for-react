# DecafOffcanvas

Guide for LLM agents using this component. Read this before writing consumer code or
touching the component internals.

## What it is

Tailwind-only side panel modelled on the UIkit Offcanvas. No Ionic overlay (`ion-modal`,
`ion-menu`, `ion-popover`) is involved: the component animates only its own subtree. It exposes
`DecafOffcanvasHandle { open, close, toggle }` through the React 19 `ref` prop and emits
lifecycle callbacks `onWillOpen`, `onOpen`, `onWillClose`, `onClose` and `onIsOpenChange`.

## Consumer API

| Prop               | Type                           | Default          | Meaning                                                                              |
| ------------------ | ------------------------------ | ---------------- | ------------------------------------------------------------------------------------ |
| `isOpen`           | `boolean`                      | `false`          | Open state; the ref handle writes it and `onIsOpenChange` reports changes.            |
| `side`             | `'left' \| 'right'`            | `'right'`        | Anchored edge. Replaces UIkit `flip`. No top/bottom.                                  |
| `mode`             | `'slide' \| 'push' \| 'none'`  | `'slide'`        | Presentation mode (see below).                                                        |
| `overlay`          | `boolean`                      | `false`          | Full-viewport page mask while open. Never rendered in `push`.                         |
| `width`            | `string`                       | `'290px'`        | Panel width (any CSS length), capped at the viewport width.                           |
| `maxHeight`        | `string \| undefined`          | —                | Panel maximum height; the body scrolls. Ignored while `fullscreen` is on.            |
| `offsetTop`        | `string \| undefined`          | —                | Distance from the panel's default top edge; caps height at `calc(100% - offsetTop)`. Ignored while `fullscreen` is on. |
| `escClose`         | `boolean`                      | `true`           | Escape closes the open panel. An Escape an inner control already claimed (`defaultPrevented`) is honoured. |
| `bgClose`          | `boolean`                      | `true`           | Outside click closes the panel (armed on `pointerdown`, confirmed on `click`). Ignored in `push`. |
| `closeButton`      | `'icon' \| 'button' \| 'none'` | `'icon'`         | Header close control: icon-only button, text button with the translated close label, or none. |
| `closeButtonProps` | `IOffcanvasCloseButtonProps`   | `{}`             | Close-button overrides: `color`, `fill`, `size`, `icon` (NAME), `text` (label), `ariaLabel`, `className`. |
| `fullscreen`       | `boolean`                      | `false`          | Open panel covers the whole viewport height through the Popover API top layer.        |
| `title`            | `string`                       | `''`             | Dialog title, translated, rendered as TEXT (never HTML) and used as the accessible name. |
| `translatable`     | `boolean`                      | `true`           | Whether the title is translated.                                                      |
| `tag`              | `string \| undefined`          | —                | Component rendered in the body through `DecafRenderer`.                        |
| `model`            | `Model \| undefined`           | —                | Decorated model rendered in the body through `DecafRenderer`.                  |
| `globals`          | `KeyValue \| undefined`        | —                | Renderer globals for `tag` or `model`.                                                |
| `className`        | `string`                       | `''`             | Extra classes appended to the root.                                                   |
| `header`           | `ReactNode`                    | —                | Header slot content rendered after the title.                                         |
| `footer`           | `ReactNode`                    | —                | Footer slot content; the footer row renders only when content exists.                 |
| `ref`              | `Ref<DecafOffcanvasHandle>`    | —                | Imperative `open()`, `close()` and `toggle()`.                                        |

| Callback        | Meaning                                                                                         |
| --------------- | ----------------------------------------------------------------------------------------------- |
| `onWillOpen`    | Before the open state is applied. Not cancellable.                                              |
| `onOpen`        | After the open state and the scroll lock are applied; the focus move lands one microtask later. |
| `onWillClose`   | Before the close state is applied. Not cancellable.                                             |
| `onClose`       | After the close state and the focus restore are applied.                                        |
| `onIsOpenChange`| Whenever the open state changes (`true` on open, `false` on close).                             |

The header renders when there is a title, a close control (`closeButton` ≠ `none`) or a `header`
prop. Without any body content source the body shows the translated `component.offcanvas.empty`
message.

## Modes

- `slide` — root `position: fixed` on the chosen edge; the panel translates in/out over the page.
- `push` — root stays in flow (`position: relative`); its width animates `0 → width`, pushing the
  flex sibling by layout reflow. No mask, `body` is never touched and an outside click never
  closes the panel (`bgClose` is ignored). Escape and the close button still close it.
- `none` — same fixed placement as `slide`, no transition.

## Fullscreen

With `fullscreen` on, the open panel leaves the page containment and covers the whole viewport:

- While open in `slide`/`none` mode the root is shown with `popover="manual"` + `showPopover()`
  (the `rootFullscreen` theme slot neutralizes the UA `[popover]` styles).
- On close `hidePopover()` and the attribute removal are deferred until a `transform`
  `transitionend` or a 320 ms fallback; re-showing cancels the pending hide.
- Toggling `fullscreen` while open enters or leaves the layer immediately.
- `push` mode and a closed panel never enter the layer; unmount cancels a pending hide.
- Hosts without the Popover API keep the fixed behaviour; a failed show removes the attribute
  again because an unshown popover renders `display: none`.

## Accessibility

- Panel: `role="dialog"`, `aria-modal="true"` only while the mask is active, `aria-labelledby`
  pointing at the title, or a translated `aria-label` when there is no title.
- Focus moves into the panel on open (first `[autofocus]`, else the first focusable element, else
  the panel) and returns to the element that owned it before opening — only when focus is still
  in the panel, on the panel itself or nowhere.
- With the mask, Tab is contained inside the panel and focus that leaves is pulled back.
- Escape closes, the icon-variant close button carries a translated `aria-label`, and the closed
  panel is `inert` + `aria-hidden`, so it leaves the tab order and the accessibility tree.
- Transitions are disabled by the global `prefers-reduced-motion` guard and the
  `motion-reduce:transition-none` utilities in the theme.

## Gotchas (do not regress)

- **The panel shadow is state-driven (`panelState`), never part of the `panel` base.** A base
  `shadow-xl` still paints while the panel is translated off-screen; `closed` carries
  `shadow-none`, `open` carries `shadow-xl`, and `push` paints none.
- **Scroll lock writes `body.style.overflow`.** The previous inline value is saved and restored
  exactly on close and on unmount; `push` never touches `body`.
- **The outside close is confirmed on `click`, not `pointerup`.** A drag, a lone `pointerup`, a
  `defaultPrevented` click, `bgClose=false` and every outside click in `push` never close.
- **Focus restore is conditional.** Closing from an outside control leaves the user's focus
  untouched.
- **`fullscreen` never moves the DOM** and never shows `popover` without removing the attribute on
  failure.

## Testing

Spec: `tests/unit/components/offcanvas.spec.tsx`. Run:

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/offcanvas.spec.tsx
```

Story: `src/lib/components/offcanvas/DecafOffcanvas.stories.tsx` (imports `offcanvas.css`).

## Theme override (`theme` prop)

`theme` accepts a partial of `offcanvasTheme`; `mergeTheme` merges it one level deep over the
default theme constant. Setting `theme` to `undefined` restores the defaults.
