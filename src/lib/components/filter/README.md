# DecafFilter (`ngx-decaf-filter`)

Guide for LLM agents using this component. Read this before writing consumer code or
touching the component internals.

## What it is

Three-step filter builder (index -> condition -> value) with a suggestion dropdown,
removable chips, a sort picker and an embedded `DecafSearchbar` fallback when no model
indexes resolve. Emits `IFilterQuery` envelopes through `onFilter` for repository queries.
React function component (no `forwardRef`); registered as `ngx-decaf-filter` by the
components registry.

## Consumer API

```tsx
<DecafFilter
  model={Category}                    // Model instance/class; indexes come from Model.indexes
  multiple={true}                     // false: one committed filter, input disables until reset
  conditions={["Equal", "Contains"]}  // default: the six FilterCondition entries
  sortOptions={[{ label, value }]}    // merged with translated model indexes
  disableSort={false}                 // true hides the whole sort block
  sortDirection={dir}                 // OrderDirection; writes via onSortDirectionChange
  value={text}                        // controlled input text mirror
  onFilter={(query) => load(query)}   // IFilterQuery | undefined (query undefined = cleared)
  onSearch={(term) => search(term)}   // forwarded from the embedded searchbar
/>
```

- Step machine: 1 = index selection, 2 = condition selection, 3 = free-text value +
  Enter. The dropdown offers the model indexes, then the conditions, then nothing.
- While building (step > 1) the draft renders as non-removable `dcf-filter-draft`
  chips; committed filters live in the chip row.
- Below the window-width breakpoint (debounced resize, 300 ms) the dropdown renders below
  the filter box; the search and trash icons submit/clear.

### Behavior contracts

- **Sizes follow `--dcf-control-height` (T)**: the filter box and its input are T high (same as
  the sort select beside it), the clear/search icon cells are T wide, chips are
  `max(1.5rem, T*2/3)` (24px WCAG 2.5.8 floor, `--dcf-filter-chip-size`). Overriding the token on
  `:root` scales all of them; never reintroduce fixed px heights.
- **Placeholder palette (owner decision 2026-12-10)**: the search input placeholder is
  `--dcf-color-gray-5` (4.84:1 on white) in light and `contrast-white` at 50% opacity
  (5.26:1 on the dark surface); gray-400 and 30% white fail WCAG 2.2 AA. The disabled
  input keeps its transparent placeholder.
- `submit()` emits a **copy** of committed filters only (never partials, never the live
  array); with none, `query` is `undefined` while `sort` still carries value + direction.
- Chip removal is positional (`removeFilter(index)`): removing one of two same-valued
  chips drops only that chip; removal restarts a mid-build and always resets step and
  `lastFilter`, re-enables and refocuses the input.
- Backspace on an empty input: cancels the draft while building, otherwise full
  `reset()` + delayed submit; Backspace with text leaves committed filters untouched.
- `multiple: false` rejects a second filter and disables/blurs the input until reset.
- The builder input has a translated accessible label; a live status announces when an open
  dropdown has no suggestions.
- Blur closes the dropdown in two phases (close, then clear options) so an option click
  inside the window still commits.
- Router navigation (`popstate`, including the navigation dispatched by `RgxRouterService`)
  clears the filter; `submit()` is guarded after unmount.
- State lives in a ref bumped through a render counter — the React counterpart of the
  reference `viewVersion` signal — so plain-field mutators and timers always re-render.

## Gotchas (do not regress)

1. **Input id must stay unique per instance** (`dcf-filter-field-<uid>`): a static id
   repeats document-wide with multiple filters and id-cached selectors return stale elements.
2. **`sortOptions` is a read-only prop** — the merged list lives in `mergedSortOptions`; never
   mutate props in place.
3. **Submit is guarded after unmount** — the reset timer may fire after teardown, so
   `destroyedRef` suppresses the emission.
4. The free-text input is a native element on purpose (suggestions, imperative focus/blur,
   composite chips+input box); the INPUT look lives on the `.dcf-filter` container.
5. Draft chips render from `lastFilter` while `step > 1`; committed filters only ever live
   in the chip row.

## Testing

Spec: `tests/unit/components/filter.spec.tsx` (5 cases: folder/theme parity/stories/
registration readiness/theme override, three-step builder with single-mode enforcement,
committed and draft chips with positional removal/reset/clear, suggestion narrowing and the
combobox keyboard model, submit copies and sort envelopes with the searchbar-only fallback).

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/filter.spec.tsx
```

Story: `src/lib/components/filter/DecafFilter.stories.tsx`.

## Theme override (`theme` prop)

`theme` accepts a one-level partial of the component theme map merged over `filterTheme`,
so only the given slots change; setting it back to `undefined` restores the defaults.

```tsx
<DecafFilter model={Category} theme={{ componentWrap: "custom-wrap" }} />
```
