# DecafTab

Guide for LLM agents using this component. Read this before writing consumer code or touching
the component internals.

## What it is

Accessible item-driven tab widget (`ngx-decaf-tab` is registered to `DecafTab`). It renders the
WAI-ARIA tablist/tab/panel contract, roving tabindex, keyboard navigation and two panel modes: a
`renderPanel` render prop (one panel per item) or projected `children` kept mounted while the
selected panel follows the active tab.

## Consumer API

```tsx
<DecafTab
  items={[                       // ITabItem[]; title is a direct translation key
    { title: "Overview", icon: "layout-dashboard" },
    { title: "Details", icon: "info-circle", value: "details" },
    { title: "Unavailable", disabled: true },
  ]}
  activeIndex={active}           // default 0
  onActiveIndexChange={setActive}
  onTabChange={({ index, item }) => handle(index, item)}
  ariaLabel="settings.tabs"      // tablist accessible name, translated like tab titles; omitted renders no aria-label
  handler={(index, item) => handleHandler(index, item)}
  position="top"                 // 'top' | 'left'
  mode="default"                 // 'default' | 'toggle' | 'button'
  uid="my-tab"                   // default: stable React useId-derived prefix
  className="extra"
  theme={...}                    // ThemeOverride<ITabTheme>
  renderPanel={(item, index) => <p>{index}: {item.title}</p>}
>
  Projected panel content
</DecafTab>
```

- Root class: `${tabTheme.root(position)} ${className}` trimmed, plus `dcf-palette-dark` when
  the active scheme is dark.
- Tab ids `${uid}-tab-${index}` and panel ids `${uid}-panel-${index}` link every
  `aria-controls` / `aria-labelledby` pair.
- Selected index: `activeIndex` when that item is not disabled, otherwise the first enabled item
  index (none when all items are disabled).

## Behavior contracts

- The tablist carries `role="tablist"`, `tabTheme.tabList(position, mode)`,
  `aria-orientation="vertical"` for `left` (`horizontal` otherwise) and `aria-label` when
  `ariaLabel` is set (resolved through the active translator like tab titles).
- Every item is one `button[type="button"][role="tab"]` with `aria-selected`, `aria-disabled`
  only when disabled, roving `tabindex` (`0` on the focused or selected tab), native `disabled`
  and the tab classes.
- Clicking an enabled, non-selected tab selects it, calls `onActiveIndexChange(index)` and
  `onTabChange({ index, item })` once, focuses it and then calls `handler(index, item)`. Clicks
  on the selected or a disabled tab do nothing.
- Arrow keys (ArrowRight/ArrowLeft for `top`, ArrowDown/ArrowUp for `left`) wrap over enabled
  tabs skipping disabled ones; Home and End jump to the enabled boundaries; Enter and Space
  prevent default and select the current tab; every handled key moves focus and the roving
  tabindex.
- `renderPanel` renders one `section[role="tabpanel"]` per item and hides inactive ones; without
  it a single projected panel stays mounted and follows the selected tab while hidden empty
  panels keep the other tab/panel associations.
- Item titles resolve through `useTranslate` and follow language changes; an item `icon` renders
  a `DecafIcon` hidden from assistive technology.
- Theme slots live in `theme.ts` and are copied byte for byte from for-angular.

## Gotchas (do not regress)

- Keep the `tabTheme` class strings and function outputs byte for byte; the parity spec
  deep-equals every position × mode output to the for-angular reference.
- Do not generate the default uid with `Math.random`; C9 forbids it and `useId` is SSR-safe.

## Testing

Spec: `tests/unit/components/tab.spec.tsx`. Story: `DecafTab.stories.tsx`.

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/tab.spec.tsx
```
