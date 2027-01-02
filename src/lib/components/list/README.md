# DecafList (`ngx-decaf-list`)

Guide for LLM agents using this component. Read this before writing consumer code or
touching the component internals.

## What it is

Model list renderer: an `IonList` fed by a Decaf repository (or explicit data through the
headless `useRgxList` hook) with pull-to-refresh, infinite scroll or pagination controls, a
`DecafSearchbar`, skeleton loading, empty/search-empty states, an optional create button, and
item rendering through `DecafRenderer`. Rendering/view wiring lives here; fetching, pagination
bookkeeping, search parsing and repository observation reactions live in `useRgxList`.
React function component (no `forwardRef`); registered as `ngx-decaf-list` by the components
registry.

## Consumer API

```tsx
<DecafList
  model={Product}                       // Model instance or registered model name
  limit={10}                            // page size (hook default 10)
  type="infinite"                       // "infinite" | "paginated" (default "paginated")
  item={{ tag: "ngx-decaf-list-item", icon: "folder-open" }}
  route="products"                      // prefix for create and item action URLs
  operations={["read", "create"]}
  showSearchbar={true}
  searchbarPlaceholder="Find..."
  showShortcutBadge={false}
  searchbarHeight="2.75rem"             // optional CSS height; default follows --dcf-control-height
  showRefresher={true}
  lines="full"                          // "inset" | "full" | "none"
  inset={false}
  createButton={true}                   // requires CREATE in effective operations
  disablePaginationPages={false}
  truncatePaginationPages={true}
  empty={{ title: "empty.title", icon: "ti-inbox" }}
  className="custom-list"               // appended to the always-rendered list root
  onClick={(event) => onItemClick(event)}
  onRefresh={(event) => onRefresh(event)}
  onListen={(event) => onItemEvent(event)}  // unmatched item events bubble here
  onCreate={(event) => onCreate(event)}
/>
```

- `item` / `mapper`: `item.tag` selects the component used to render each mapped item through
  `DecafRenderer`; without a tag, projected `children` render inside the `IonList`.
- `@uilistmodel`/`@uilistprop` decorations fill an omitted or empty `item.tag` and an empty
  `mapper` automatically. An explicit `item.tag`, explicit `mapper` and function mapper always
  win; a model switch re-derives only the tag the previous model supplied.

### Behavior contracts

- **Two loading modes**: `paginated` replaces items with the requested page and renders
  `DecafPagination` (`dcf-list-pager`, hidden while searching); `infinite` appends pages on
  scroll (`IonInfiniteScroll`, hidden while searching) and removes the control at the end.
- **Pull-to-refresh resets accumulation** (`currentPage` -> 1, `items` -> []) before the forced
  refetch and completes the refresher after 200 ms.
- **States**: refreshing with no items -> a `role="status"` region with `aria-busy="true"`, an
  `sr-only` loading text and one `aria-hidden` row per `skeletonData` entry (two by default:
  circle avatar plus two text bars, each skeleton `aria-hidden` so the outer status region is the
  single exposed live region, the second bar `20%` wide with `dcf-list-skeleton-meta`);
  searching with no match -> `data-testid="list-search-empty"` block whose subtitle interpolates
  the escaped search term as inert text over the catalog `{0}` placeholder; empty repository ->
  `data-testid="list-empty"` block with icon (`ti-` prefix stripped), translated title/subtitle
  and an optional create button.
- **Create action**: the create button renders only with `createButton` and `CREATE` in the
  effective operations; it emits `onCreate` and, when the caller supplies no `onCreate`
  handler, navigates to `/{route}/create` through `useRgxBase().changeOperation` (a supplied
  handler owns the navigation). The empty state offers the same action only when `route` and
  `CREATE` are present (`empty.showButton` and a resolved link).
- **Effective operations**: list-only models without `@uimodel` narrow operations to `READ`;
  models with `@uimodel` keep the caller operations.
- **Search**: the embedded `DecafSearchbar` debounces 500 ms (800 ms as a modal child) and feeds
  `useRgxList().handleSearch`; the clear-search button calls `clearSearch`.
- **Live updates**: repository observation reactions remove and prepend rows in place.
- **`className` styling**: applied to the always-rendered root (`dcf-list-component`), so it
  stays present while the list is empty, loading or searching.
- **Bookmark/cursor pagination**: latched forward-only; the forward control disables on the last
  page and out-of-bounds pagination never refetches.

## Gotchas (do not regress)

- **Item props stay memoized over `items`** — the rendered entries exist so the renderer props
  keep stable identities between fetches; a per-render props object re-renders every item.
- **`uid` lives on the host only** — the inner `IonList` never repeats the bare uid; derive a
  new inner id from the uid if one is needed.
- **The search term never becomes markup** — the search-empty subtitle escapes the term with
  `escapeHtml` and passes the composed string through `sanitizeHtmlContent`.
- **Metadata derivation is an effect, not an init pass** — switching the model re-derives the
  decorated tag without touching explicit tags or mappers.

## Testing

Spec: `tests/unit/components/list.spec.tsx` (4 cases: folder/theme parity/stories/registration
readiness/theme override, fetch/skeleton/empty/search-empty states with escaped text, paginated
and infinite controls with refresher/search/observation/renderer items, metadata derivation with
bookmark latching and out-of-bounds guards).

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/list.spec.tsx
```

Story: `src/lib/components/list/DecafList.stories.tsx`.

## Theme override (`theme` prop)

`theme` accepts a partial of the component theme map; it is merged one level deep over
`listTheme`, so only the given slots change.

```tsx
<DecafList model={Product} theme={{ base: "dcf-list-component custom-list" }} />
```

Nested maps merge one level (overriding one key keeps its siblings), and setting `theme` to
`undefined` restores the defaults.
