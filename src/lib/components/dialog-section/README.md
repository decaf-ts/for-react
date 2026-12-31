# DecafDialogSection (`ngx-decaf-dialog-section`)

Content block for the body of `DecafDialog` ([`../dialog/README.md`](../dialog/README.md)). It
wraps long lines (paths, ids) and scrolls only vertically, so its content never widens the
dialog. Registered for dynamic rendering as `ngx-decaf-dialog-section`.

## Consumer API

```tsx
<DecafDialogSection className="max-h-60">...</DecafDialogSection>
```

| Prop | Default | Contract |
| --- | --- | --- |
| `className` | `""` | Extra classes on the content block. |
| `theme` | - | Partial `IDialogSectionTheme` merged one level deep over `dialogSectionTheme`. |
| `children` | - | Any content. |
| `locale`, `enableDarkMode` | `true` | Standard surface; the dark palette class follows the active scheme. |

## Behaviour contracts (do not regress)

- The block carries `overflow-x-hidden`, `overflow-y-auto` and `wrap-anywhere`, and combines
  `theme.section` with the caller `className`.
- It carries `data-dialog-scroll`: when it scrolls and holds no control, the dialog focus trap
  counts it as a Tab stop.

## Gotchas

- It has no height limit of its own, so the dialog body scrolls first; pass a `max-h-*` class to
  scroll one section alone.
- Wide content that must scroll sideways is cut; put it directly in the dialog body.

## Spec

`tests/unit/components/dialog-section.spec.tsx`.
