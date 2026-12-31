# DecafVirtualFor

Guide for LLM agents using this component. Read this before writing consumer code or touching
the component internals.

## What it is

React counterpart of the for-angular `*dcfVirtualFor` structural directive. It draws only the
rows around the viewport of a scroll container for long lists of variable-height rows. The
consumer keeps the row markup through a render function; the component renders the window plus
spacer elements (`data-dcf-virtual-spacer`, `aria-hidden="true"`) above, below and between
non-contiguous rows. It has no theme module and emits no class of its own.

## Consumer API

```tsx
const virtualRef = useRef<DecafVirtualForHandle>(null);

<div className="h-72 overflow-y-auto">
  <DecafVirtualFor
    ref={virtualRef}
    items={rows}
    keyOf={(row) => row.id}       // stable unique key; defaults to the index
    estimate={48}                 // px or (key, index) => px; defaults to 40
    overscan={160}                // px kept rendered above/below; defaults to 160
    scroller={customScroller}     // optional scroll container override
  >
    {(row) => (
      <div style={{ height: row.item.height }}>
        {row.item.label}
      </div>
    )}
  </DecafVirtualFor>
</div>

virtualRef.current?.scrollTo("item-80"); // true when the key exists
```

- `children` receives `(row, context)`. `row` is `{ index, key, item, top, height }`;
  `context` matches the for-angular embedded context: `$implicit` (the item), `index` and
  `key`.
- The returned row element is measured through its ref; intrinsic elements and React 19
  function components that forward `ref` work as row roots. Do not wrap the row element: the
  element you return is the measured row root.
- `keyOf` must return a unique key per row and stay stable for the same item; `1` and `"1"`
  collide because keys are stringified. When omitted the row index is used, so a filter keeps
  stale heights; always pass `keyOf` for filterable/sortable lists.

## Behavior contracts

- Only the rows intersecting `[scrollTop - overscan, scrollTop + viewport + overscan]` are
  drawn; rows outside the window render as spacer height.
- Heights start from `estimate`; the `ResizeObserver` of each rendered row replaces the estimate
  by the measured height of its key. Heights of keys that leave the list are dropped.
- The scroll container is `scroller` when set, else the nearest scrollable ancestor, else the
  page scroller. A content host (`ion-content`, or any element exposing `getScrollElement()` or
  a shadow `.inner-scroll`) resolves to its real scroll element.
- Content above the list inside the same scroller, wrapper padding and scroller border are
  accounted for in the scroll offset; a hidden zero-layout rect is ignored until visible.
- The row holding keyboard focus stays rendered even when the window scrolls away, and focus is
  restored after a re-window if the browser dropped it.
- Without `ResizeObserver` rows keep the estimate and the list still windows on scroll.
- `scrollTo(key)` returns `false` for an unknown key or when no scroller is resolved.

## Files

- `config.ts` — key, row, context and spacer types plus the default estimate, overscan and
  fallback viewport.
- `virtual-list.ts` — pure helpers `windowRange`, `rowHeight`, `rowOffset` and the
  `VirtualRowObserver` ResizeObserver wrapper (ported byte-for-byte in behaviour from
  `../for-angular/src/lib/directives/virtual-for/virtual-list.ts`).
- `DecafVirtualFor.tsx` — the component and imperative handle.
- `DecafVirtualFor.stories.tsx`, `tests/unit/directives/virtual-for.spec.tsx`.
