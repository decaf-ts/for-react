# R14 list evidence

## Scope

Row R14 slice S5 (`DecafList`, criteria AC18-AC21, checks C18-C21) implemented according to
`workdocs/ai/specs/features/lists-and-tables/plan.md`, `checks.md` and
`IMPLEMENTER-PROMPT.md`, following the task page `prompts/for-react-r14-list.md`
(`page_id 01a2c559-fb1c-74cd-8d7b-65978a8e9c04`, not truncated).

Exclusive write scope respected: only the four new files under `src/lib/components/list/`
(`DecafList.tsx`, `theme.ts`, `README.md`, `DecafList.stories.tsx`), the new
`tests/unit/components/list.spec.tsx` and this evidence file were created. No legacy file,
shared barrel, registration, `REPORT.md`, other component or other test was edited. No commit,
push, install, build, worktree or delegation was performed (the task page forbids commits and
builds; the orchestration common rules' commit-per-slice step and `REPORT.md` report were
superseded by that explicit boundary, same as `R14-LANE-A.md` and `R14-LIST-ITEM.md`).

Base: commit `d42839210fd30e6b0f590e90489b445699e421cd` plus the uncommitted working tree
(R13, R14 Lane A, R14 list-item, R14 hook and concurrent table delegates), preserved unchanged.

Code index: `not used: no Graphify (graphify-out/ absent) or CodeGraph (.codegraph/ absent) index
in this checkout; the code map paths of IMPLEMENTER-PROMPT.md were used.`

## Reference Map

New component, not visually verified (the task page forbids builds; no Storybook/dev server was
started).

- Target: `src/lib/components/list/DecafList.tsx` + `theme.ts` + `README.md` +
  `DecafList.stories.tsx`, spec `tests/unit/components/list.spec.tsx`.
- Analog (for-angular, read-only): `../for-angular/src/lib/components/list/list.component.ts:130`
  (`DcfListComponent`; `handleRefresh` `:343`, `handleInfinite` `:357`, `renderedItems` `:370`,
  `propsFor` `:382`, `normalizeIcon` `:405`, `searchSubtitle` `:415`),
  `list.component.html:1-166`, `list/theme.ts:34,53`, `list/README.md:1`,
  `list.component.spec.ts:1-850`, `list.stories.ts:1-215`,
  `../for-angular/src/lib/directives/list/list.directive.ts:271,290,405,993,1059`.
- Kit primitives composed (for-react):
  `src/lib/components/list-item/DecafListItem.tsx:276` (item renderer through the renderer),
  `src/lib/components/searchbar/DecafSearchbar.tsx:186` (embedded searchbar),
  `src/lib/components/pagination/DecafPagination.tsx:181` (pager),
  `src/lib/components/renderer/DecafRenderer.tsx:97` (`tag` + `props` + `onListen`),
  `src/lib/components/button/DecafButton.tsx:156` (create/clear/create-empty actions),
  `src/lib/components/icon/DecafIcon.tsx:95` (empty/search icons, `ti-` stripping),
  `src/lib/hooks/useRgxList.ts:66,172,240,413,511,522,764,795,832,853,904,952,961`
  (fetching, paging, search, observation, click debounce, `trackItemFn`),
  `src/lib/hooks/useRgxRepository.ts:203,273,367,456,478` (paging, observation, repository),
  `src/lib/hooks/useRgxBase.ts:74,165` (`locale`, `translateKey`, `changeOperation`),
  `src/lib/hooks/useRgxRenderable.ts:56` (renderer session/events),
  `src/lib/engine/RgxRenderingEngine.tsx:154` (`toItemDefinition` derivation),
  `src/lib/engine/model-resolution.ts:20` (`LIST_CONTAINER_TAG`),
  `src/lib/engine/ComponentRegistry.ts:41,60` (registration readiness),
  `src/lib/engine/constants.ts:113,141` (`ListComponentsTypes`, `DefaultListEmptyOptions`),
  `src/lib/engine/interfaces.ts:168,189,303` (refresh/base events, empty options),
  `src/lib/utils/helpers.ts:877,1005` (`escapeHtml`, `mergeTheme`),
  `src/lib/pipes/safe-html.tsx:284` (`sanitizeHtmlContent`),
  `src/lib/shared/theme-testing.ts:65` (`expectThemeOverrideRendered`),
  `src/lib/i18n/data/en.json:878` and `pt.json:878` (`component.list.*` catalogs),
  Ionic React elements `IonRefresher`, `IonRefresherContent`, `IonInfiniteScroll`,
  `IonInfiniteScrollContent`, `IonList`, `IonItem`, `IonThumbnail`, `IonSkeletonText`,
  `IonLabel` from `@ionic/react` (Ionic 9.1.2 installed).
- Styles/tokens inherited: `listTheme = { base: "dcf-list-component" }` and
  `ListComponentClass = "dcf-list-component"` copied from for-angular `list/theme.ts:34-55`
  (deep-equal in the spec); layout hooks carried from the reference template
  (`dcf-list-actions`, `dcf-list-rows`, `dcf-list-pager`, `dcf-list-empty`,
  `dcf-list-empty-icon`, `dcf-list-empty-title`, `dcf-list-empty-subtitle`,
  `dcf-list-skeleton-meta`, `dcf-list-search`, `dcf-list-create`, `dcf-searchbar`,
  `dcf-modal-child`); dark variants stay on the referenced classes' own strings. No new colour or
  spacing literals were introduced.
- Repository rules applied: `AGENTS.md` (for-react), `workdocs/ai/skills/decaf-react-component/SKILL.md`
  (folder layout, type-only theme, output-to-callback mapping, no `forwardRef`, README, story,
  spec), `IMPLEMENTER-PROMPT.md` boundaries.
- Test patterns reused: `tests/unit/components/list-item.spec.tsx:1`,
  `tests/unit/components/pagination.spec.tsx:1`, `tests/unit/hooks/useRgxList.spec.tsx:1`,
  `tests/setup.ts:86` (flat catalog keys), `src/lib/engine/helpers.ts:86`
  (`provideDecafDbAdapter`/`SessionRamAdapter` seed pattern).
- Gaps / decisions: see "DECISION FLAGGED FOR REVIEW" and "Findings".

## Files created

- `src/lib/components/list/theme.ts` - `IListMetadata` (typed against engine `MapperEntry`),
  `ListComponentClass`, `IListTheme`, `listTheme` (`as const satisfies IListTheme`, only
  `import type`).
- `src/lib/components/list/DecafList.tsx` - `DecafList` React 19 function component,
  `DecafListProps`, door 7 defaults/unions, `useRgxList` composition, always-rendered root,
  refresher, actions/searchbar/create button, rows/pager/infinite scroll, skeleton/empty/
  search-empty states, renderer-backed items with memoized props, projected children, theme
  override, observation/click wiring.
- `src/lib/components/list/README.md` - consumer guide, execution contracts, gotchas, testing
  command and theme override.
- `src/lib/components/list/DecafList.stories.tsx` - CSF3 stories `Default`, `WithActions`,
  `Infinite`, `Paginated`, `WithoutSearchbar`, `WithoutRefresher`, `InsetStyle`,
  `PaginationWithoutTruncate`, `Empty`, `ListOnlyModelRead`, `ProjectedContent`, `DarkMode`,
  `ThemeOverride`; registers `DecafListItem` under `ngx-decaf-list-item` inside the story module
  so the canvases render rows without the shared registration (owned by S8).
- `tests/unit/components/list.spec.tsx` - 4 cases with the exact `checks.md` names:
  - `ships its folder theme parity stories registration and overrides every slot`
  - `fetches renders skeletons empty and search empty states with escaped search text`
  - `paginates infinite scrolls refreshes searches observes rows and renders tagged items`
  - `derives and preserves metadata latches bookmark pagination and guards out of bounds`
- `workdocs/ai/specs/features/lists-and-tables/evidence/R14-LIST.md` - this file.

## Behavior notes

- Mount effect runs `useRgxList().initialize()` then `refresh()` once per mount (StrictMode
  safe cancellation) and `setModel(model ?? modelName)` whenever the model source prop changes,
  so a model switch re-derives the decorated tag through the hook effect without overriding an
  explicit `item.tag`.
- Root always renders `dcf-list-component` + `className` with `uid` on the root only; the inner
  `IonList` carries no id. Actions wrapper follows the reference `hidden` rule
  (`!items.length && !searching`); the searchbar wrapper carries `dcf-searchbar` and the
  optional `searchbarHeight`, the searchbar `dcf-list-search` with `emitEventToWindow=false` and
  debounce `800` (modal child) / `500`; create button `dcf-list-create`.
- `skeletonData` defaults to two placeholder rows rendered while `refreshing && !items.length`;
  `Array.from` keeps sparse `new Array(2)` callers rendering. Empty block merges `empty` over
  `DefaultListEmptyOptions`, strips `ti-` from the icon and renders title/subtitle plus the
  create action only when `showButton`, `route` and `CREATE` resolve a link. Search-empty block
  translates `search.title`, composes `search.subtitle` with `{0}` replaced by
  `escapeHtml(parseSearchValue())` and passes it through `sanitizeHtmlContent`, plus a
  clear-search button calling `clearSearch()`.
- Paginated mode renders `DecafPagination` (`pages`, `current`, disable/truncate, bookmark props,
  `onClick -> handlePaginate`) hidden while `hasSearch`; infinite mode renders
  `IonInfiniteScroll`/`IonInfiniteScrollContent` appending through `refresh(true)` and completing
  the control, hidden while searching and removed when `loadMoreData` is false. Pull-to-refresh
  resets to page 1 and refetches (infinite avoids the duplicate-page accumulation by
  `handleSearch(undefined)` when no search is active, otherwise `handlePaginate(1)`) and
  completes after 200 ms.
- Items with `item.tag` render through `DecafRenderer` with memoized `propsFor` bags (`item`,
  `option`, `model`, `pk`, `operations`, `route` blank for modal children, `locale`,
  `isModalChild`, `emitEvent`, `lines`, `mapper`, plus `onClick: handleEvent` for the React item
  callback bridge) keyed by `trackItemFn`; `onListen` forwards events and emits `listenEvent`.
  `ListItemClickEvent` window broadcasts feed the hook's debounced `handleClick` -> `onClick` /
  `clickEvent`. Without a tag, projected `children` render inside `IonList`.

## DECISION FLAGGED FOR REVIEW entries

- DECISION FLAGGED FOR REVIEW: `propsFor` adds `onClick: handleEvent` (emitting `onListen` and
  `node.emit("listenEvent")`) beyond the door 7 prop list vs strictly the reference keys - React
  `DecafListItem` emits its event through its `onClick` callback (it never calls `node.emit`),
  so forwarding item events to `onListen` on the React side needs that bridge; the window
  `ListItemClickEvent` listener still feeds `useRgxList().handleClick` -> `onClick`/`clickEvent`.
- DECISION FLAGGED FOR REVIEW: create button emits `onCreate` with
  `{ name: "createEvent", component: "ngx-decaf-list", data: items }` and `node.emit("createEvent", ...)`
  before `changeOperation(CREATE)` vs the reference template which only calls
  `changeOperation(OperationKeys.CREATE)` (its `createEvent` output is declared but never
  emitted) - door 7 maps the `createEvent` output to `onCreate`, so the callback fires; the
  navigation contract is unchanged and the empty-state create action calls `changeOperation`
  only, as in the reference.
- DECISION FLAGGED FOR REVIEW: `searchbarHeight` applies to a `dcf-searchbar` wrapper element
  around `DecafSearchbar` vs an inline style on the component host - `DecafSearchbar` (Lane A,
  outside this write scope) exposes no `style` prop; the wrapper carries the plan's
  `dcf-searchbar` hook and the height, and the searchbar carries `dcf-list-search`.
- DECISION FLAGGED FOR REVIEW: pull-to-refresh resets through public hook methods
  (`handleSearch(undefined)` in infinite mode without search, `handlePaginate(1)` otherwise) vs
  direct `currentPage`/`items` writes - `useRgxList.ts` is outside this write scope and exposes
  no state setters; in infinite mode without search `handleSearch(undefined)` performs exactly
  the reference reset (`currentPage 1`, `items []`, forced refetch), and in paginated/search
  modes `handlePaginate(1)` replaces items with page 1 while preserving the active search.
- DECISION FLAGGED FOR REVIEW: `DefaultListEmptyOptions` from for-react
  `src/lib/engine/constants.ts:141` (`showButton: false`, `icon: "folder-open-outline"`,
  `buttonText: "locale.empty.button"`) differs from the for-angular constant (`showButton: true`,
  `icon: "ti-folder-open"`, `buttonText: "component.list.empty.create"`) - the shared constant is
  outside this write scope and kept untouched; `DecafList` merges `empty` over the for-react
  constant, so the empty-state create action needs `empty.showButton` true (plus `route` and
  `CREATE`), as proven in the spec.
- DECISION FLAGGED FOR REVIEW: task page boundary (no commit, no `REPORT.md` edit) vs
  orchestration common rules (commit per slice, completion report in `REPORT.md`) - followed the
  task page authorization: no commit was made and this evidence file is the completion report.

## Findings outside the write scope

- `src/lib/hooks/useRgxList.ts` cleanup on unmount sets `state.data = []`
  (`tests` simulate unmount under `React.StrictMode` effect double-invocation) and never re-seeds
  `state.data` from `options.data`, so a `customSource`/`data` list rendered under StrictMode in
  development loses its preloaded rows after the simulated remount (repository-backed lists
  refetch and are unaffected). Hook file is outside this slice's exclusive write scope, so it is
  reported, not fixed; the StrictMode contract check in `list.spec.tsx` uses a repository-backed
  model. Worth a fix/ticket before `lists-contract.spec.tsx` pins StrictMode rendering for
  `customSource` lists.
- `tests/unit/components/list-item.spec.tsx` and other component specs emit Ionic `console.warn`
  noise (undefined `pullMin` / `lines` classes) in jsdom; cosmetic, no test failure.

## Proofs (verbatim)

### Run list (C18-C21)

Command: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/list.spec.tsx`

```
PASS tests/unit/components/list.spec.tsx
  DecafList
    ✓ ships its folder theme parity stories registration and overrides every slot (160 ms)
    ✓ fetches renders skeletons empty and search empty states with escaped search text (628 ms)
    ✓ paginates infinite scrolls refreshes searches observes rows and renders tagged items (1612 ms)
    ✓ derives and preserves metadata latches bookmark pagination and guards out of bounds (209 ms)

Test Suites: 1 passed, 1 total
Tests:       4 passed, 4 total
Snapshots:   0 total
Time:        3.619 s, estimated 4 s
Ran all test suites matching /tests/unit/components/list.spec.tsx/i.
```

### Lint (new files)

Command:
`npx eslint src/lib/components/list/DecafList.tsx src/lib/components/list/theme.ts src/lib/components/list/DecafList.stories.tsx tests/unit/components/list.spec.tsx`

```
ESLint: No issues found
```

### Type-check

Command: `npx tsc --noEmit -p tsconfig.json`

```
(no output, exit 0)
```

## Visual check

not visually verified - the task page forbids builds (`build-storybook`) and no Storybook/dev
server was running in this delegate; owner must open the new stories (`Default`, `WithActions`,
`Infinite`, `Paginated`, `WithoutSearchbar`, `WithoutRefresher`, `InsetStyle`,
`PaginationWithoutTruncate`, `Empty`, `ListOnlyModelRead`, `ProjectedContent`, `DarkMode`,
`ThemeOverride`) in light and dark at 1280 px and 375 px.

## Documented symbols

- `src/lib/components/list/theme.ts`: `IListMetadata`, `ListComponentClass`, `IListTheme`,
  `listTheme`.
- `src/lib/components/list/DecafList.tsx`: `CompletableTarget` (module type),
  `DEFAULT_SKELETON_DATA`, `DecafListProps`, `normalizeIcon`, `DecafList` (JSDoc with params,
  returns and example).
- `src/lib/components/list/DecafList.stories.tsx`: `StoryCategoryModel`, `StoryListOnlyModel`
  and every story export carry JSDoc descriptions matching neighbouring stories.
- `tests/unit/components/list.spec.tsx`: module header documents the four case contracts; fixture
  models, `CaptureItem`, `MockPaginator`, `mockSelect` carry JSDoc.

## Tokens

- implementer: not available
- reviewer: not available

## Scope check

- Did not touch legacy `RgxList` or other `Rgx*` files/CSS, shared barrels,
  `register-defaults.ts`, `public-apis.ts`, `REPORT.md`, `plan.md`, `checks.md`, other components
  or other tests.
- No commit, push, install, build, worktree or delegation performed (per task page).
- No secret read, printed or copied.

STATUS: DONE
