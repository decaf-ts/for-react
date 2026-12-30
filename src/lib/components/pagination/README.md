# DecafPagination (`ngx-decaf-pagination`)

Guide for LLM agents using this component. Read this before writing consumer code or
touching the component internals.

## What it is

Page navigation control for lists and tables: numbered page buttons with ellipsis
truncation, a translated "showing X of Y" resume line, previous/next chevrons, and a
bookmark (cursor) mode for paginators that cannot know their total. React function
component (no `forwardRef`); registered as `ngx-decaf-pagination` by the components
registry.

## Consumer API

```tsx
<DecafPagination
  totalPages={10}                     // required
  current={page}                      // default 1; advanced on every accepted navigation
  onCurrentChange={setPage}           // model write mirror (optional)
  truncatePages                     // ellipsis window for >5 pages (default true)
  disablePages={false}                // nav-only mode: hide numbers, show prev/next labels
  bookMarkPagination={false}          // cursor mode: no numbers, no resume; gated by nextBookmark
  nextBookmark="token-42"             // non-empty enables next() in bookmark mode
  table={tableRef}                    // element, ref or { nativeElement } focused after navigation
  className="extra"
  onClick={(event) => onPage(event)}  // { name: "ClickEvent", data: { direction, page }, component }
/>
```

Pure helper: `getPages(total, current?, truncate?)` returns `[]` for `0`/`NaN` totals,
zero-padded pages when truncation is off or `total <= 5`, and the truncated window
otherwise. Programmatic navigation is available through the rendered controls; clicks and
keyboard activation (Enter/Space) drive `navigate`, `next` and `previous`.

### Behavior contracts

- **Truncation window** (`getPages`): ≤5 pages render all; >5 renders `[1, 2, (…), current,
  (…), total-1, total]` — the leading ellipsis carries class `button`, the trailing one
  `separator`; both survive (dedupe compares class for the shared `null` index). Page
  numbers render zero-padded (`01`). Truncation is forced on while `bookMarkPagination ||
  disablePages`.
- **Navigation guards**: `next` compares against `totalPages`, never the truncated button
  count; `previous` stays within `1..totalPages`; `navigate(null)` and re-clicking the
  current page are no-ops. Rejected navigations emit nothing.
- **Accepted navigations** update the rendered `current`, emit `onClick` with
  `{ direction: 'next' | 'previous', page }`, and focus the bound `table` element (keyboard
  users keep their place).
- **Bookmark mode**: numbers and resume are hidden; previous is hidden while `nextBookmark`
  is `''`/`'nil'` (no cursor yet — cursors never go backwards); `next` advances only with a
  non-empty bookmark, even past `totalPages`.
- **Rendering gates**: no pager row for `totalPages <= 1`, `0`/`NaN`; `dcf-active` and
  `aria-current="page"` mark the current entry; exhausted chevrons carry `dcf-disabled`,
  `aria-disabled="true"` and no `tabindex`; keyboard activation via Enter/Space on every
  control.
- **i18n**: resume/labels resolve `component.pagination.*` through the `name` anchor
  (default `'PaginationComponent'`) or the explicit `locale` prop.

## Gotchas (do not regress)

- **The ellipsis dedupe must compare class as well as index** — a single-`null` dedupe
  dropped one of the two ellipses; `getPages(10, 5)` must yield both.
- **`next` must compare against `totalPages`, not the rendered button count** — the
  truncated array can be as few as five entries.
- **Exhausted controls are unfocusable** — `aria-disabled="true"` and no `tabindex`.
- **No duplicate id** — `uid` binds to the root `nav` only.

## Testing

Spec: `tests/unit/components/pagination.spec.tsx` (3 cases: folder/theme parity/stories/
registration readiness/theme override, the page window and edge totals, navigation/emission/
table focus/bookmark gating).

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/pagination.spec.tsx
```

Story: `src/lib/components/pagination/DecafPagination.stories.tsx`.

## Theme override (`theme` prop)

`theme` accepts a one-level partial of the component theme map merged over
`paginationTheme`, so only the given slots change; setting it back to `undefined` restores
the defaults.

```tsx
<DecafPagination totalPages={10} theme={{ pagination: "custom-pager" }} />
```
