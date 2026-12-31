# DecafDialog (`ngx-decaf-dialog`)

Shared dialog frame: top-layer overlay (`popover="manual"`), focus handling, Escape and Tab
order between stacked dialogs, header/body/footer regions, width presets, fullscreen and resize.
The caller owns the content and the `open` state. `DecafDialogSection` is the companion content
block for the body. Registered for dynamic rendering as `ngx-decaf-dialog`.

## Consumer API

```tsx
<DecafDialog
  open={open}
  onOpenChange={setOpen}
  onClose={onDismissed}
  title="My dialog"
  description="Short description"
  size="large"
  fullscreenToggle
  resizable
  titleIcon={<DecafIcon name="folder" />}
  actions={<DecafButton>Export</DecafButton>}
  footer={<div><DecafButton onClick={() => setOpen(false)}>Close</DecafButton></div>}
>
  <p>Body content</p>
</DecafDialog>
```

| Prop | Default | Contract |
| --- | --- | --- |
| `open`, `onOpenChange` | `false` | `true` renders the dialog; the component calls `onOpenChange(false)` when the user closes it. |
| `title`, `description` | `""` | Text already translated. `title` is also the accessible name. Empty `description` renders nothing. |
| `titleClassName`, `contentClassName`, `className` | `""` | Extra classes for the `h2`, the body region and the dialog. |
| `size` | `"default"` | `small`, `default`, `large`, `xlarge`, `expand` or `full`. |
| `headless` | `false` | Default content alone in the dialog: no header, close button, body region, footer or handle. |
| `fullscreenToggle`, `resizable` | `false` | Header toggle and corner resize handle. No handle when headless, fullscreen or `size="full"`. |
| `maxHeight` | `"inherit"` | `inherit` limits the height by the size preset; `auto` grows with the content up to the screen. |
| `bodySize` | `"default"` | `blank` drops the body and side padding so the content reaches the dialog edges. |
| `backdropBlur` | `true` | Blur of the page behind the mask. |
| `animation` | `"slide-bottom"` | Surface preset: `slide-bottom`, `fade` or `scale`; unknown values fall back to `slide-bottom`. |
| `shortcutModal` | - | Shortcut scope, written to `data-shortcut-modal`. |
| `closeLabel`, `expandLabel`, `collapseLabel` | - | Replace the translated button labels, as given. |
| `closeOnEscape` | `true` | Whether Escape closes the dialog. |
| `closeDisabled` | `false` | Disables the close button and ignores Escape and mask clicks. |
| `onClose` | - | Once per user exit (close button, Escape, mask click); not called when the caller sets `open` to `false`. |
| `titleIcon`, `actions`, `footer` | - | Slots replacing `[dcfDialogTitleIcon]`, `[dcfDialogActions]` and `[dcfDialogFooter]`. |
| `theme` | - | Partial `IDialogTheme` merged one level deep over `dialogTheme`. |

## Behaviour contracts (do not regress)

- `role="dialog"`, `aria-modal="true"`, `aria-label` = `title`, `aria-describedby` = the description.
- The overlay is a `popover="manual"` element shown with `showPopover()` after render; without the
  Popover API (jsdom) it stays a fixed overlay.
- The overlay animates with the `dcf-animation-*` classes: the scrim rises `slide-bottom` small at
  `fast` speed entering and leaves at `slow` speed with `dcf-animation-reverse`; the surface preset
  drives `dcf-animation-child-<preset>`. The leaving overlay takes no pointer events.
- `dialog-layer-stack.ts` holds the open dialogs; only the last one reacts to Escape and Tab.
- Escape is heard on the document, ignored when `defaultPrevented`, and default-prevented when used.
- Focus returns to the opener; a lower dialog closing first hands its opener to the one above.
- A press that starts in the dialog and ends on the mask does not close it.
- Body and footer regions are absent when their content is empty.
- Fullscreen and the dragged size reset on close; fullscreen ignores both preset and drag.
- The resize handle is a focusable `role="separator"` named `component.dialog.resize`, with
  `aria-valuenow`, `aria-valuemin` and `aria-valuemax`; arrows resize by `theme.resizeStep`, Shift
  by `theme.resizeLargeStep`.
- `dialog-resize.ts` clamps a drag or key press between `theme.minSize` and the overlay without
  its padding.

## Gotchas

- Declare stacked dialogs as siblings, not nested.
- The dialog is centred, so while resizing the handle moves half the pointer distance.
- A `div` in `footer` with no class is transparent (`contents`); one with a class must arrange its
  own buttons.
- Declare an `ionModalPresent` confirmation over the dialog: the component raises the ion-modal to
  the top layer and leaves Tab/Escape to it until dismissed.

## Testids and translation keys

Testids: `dialog-dialog`, `dialog-header`, `dialog-description`, `dialog-controls`, `dialog-fullscreen`,
`dialog-close`, `dialog-body`, `dialog-footer`, `dialog-resize-handle`. Keys: `component.dialog.close`, `component.dialog.expand`,
`component.dialog.collapse`, `component.dialog.resize`.

## Spec

`tests/unit/components/dialog.spec.tsx`.
