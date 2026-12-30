# Reference delta - R14 lists-and-tables

- Reference checkout: `../for-angular`, branch `DECAF-26_newForAngular`, HEAD
  `60d5fd9b28cae147844c8784875d06f5e7b788fe` (`60d5fd9b DECAF-26 feat(graph): align command palette with node palette
  header`), inspected 2026-12-30.
- The roadmap records `b618a724`. `git -C ../for-angular diff --name-only b618a724..60d5fd9b -- src/lib/components/list src/lib/components/table src/lib/components/editable-table src/lib/components/pagination src/lib/components/searchbar src/lib/components/filter src/lib/engine src/lib/directives/list src/lib/directives/repository src/lib/directives/base src/lib/shared src/lib/i18n src/lib/services src/lib/engine/contract/list-model-handlers-contract.spec.ts src/lib/engine/contract/list-row-mapper-contract.spec.ts`
  printed only:
  - `src/lib/components/searchbar/README.md` (+7 lines: controlled inherited `value` mirrors into the input)
  - `src/lib/components/searchbar/searchbar.component.ts` (+21/-2: constructor effect mirroring a bound `value` string,
    cancelling a pending debounce and emitting nothing; existing callers unchanged)
  - `src/lib/components/searchbar/searchbar.stories.ts` (+1: `value: undefined` arg)
  No other R14 reference path changed. `git log --oneline 470072bb..60d5fd9b` shows one commit
  (`60d5fd9b DECAF-26 feat(graph): ...`) with no R14 path diff.
- The reference working tree is dirty with unrelated in-progress edits (`src/lib/components/{image,modal,offcanvas}/...`
  and others); this plan reads the committed state at `60d5fd9b`, read-only. The R14 reference files are identical to
  `470072bb`.
- R14 reference paths inspected at `60d5fd9b` (read-only):
  - `src/lib/components/list/{list.component.ts,list.component.html,list.component.spec.ts,list.stories.ts,theme.ts,README.md}`
  - `src/lib/components/list/list-item/{list-item.component.ts,list-item.component.html,list-item.component.spec.ts,list-item.stories.ts,theme.ts,README.md}` (for-react keeps the existing separate folder `src/lib/components/list-item/`; tag `ngx-decaf-list-item` unchanged)
  - `src/lib/components/table/{table.component.ts,table.component.html,table.component.spec.ts,table.stories.ts,theme.ts,README.md}`
  - `src/lib/components/editable-table/{editable-table.component.ts,editable-table.component.html,editable-table.component.spec.ts,editable-table.stories.ts,theme.ts,README.md}`
  - `src/lib/components/pagination/{pagination.component.ts,pagination.component.html,pagination.component.spec.ts,pagination.stories.ts,theme.ts,README.md}`
  - `src/lib/components/searchbar/{searchbar.component.ts,searchbar.component.html,searchbar.component.spec.ts,searchbar.stories.ts,theme.ts,README.md}`
  - `src/lib/components/filter/{filter.component.ts,filter.component.html,filter.component.spec.ts,filter.stories.ts,theme.ts,README.md}`
  - `src/lib/engine/contract/{list-model-handlers-contract.spec.ts,list-row-mapper-contract.spec.ts}`
  - supporting behaviour read for adaptation: `src/lib/directives/list/list.directive.ts`,
    `src/lib/directives/repository/repository.directive.ts`, `src/lib/directives/base/base.directive.ts`,
    `src/lib/engine/NgxRenderingEngine.ts`, `src/lib/shared/{constants,types}.ts`.
- Reference shapes observed for the row (all lines are the committed `60d5fd9b` files):
  - `DcfListComponent` (`ngx-decaf-list`, `list.component.ts:130`) extends the headless `DcfListDirective`; root
    `.dcf-list-component` + `className` in every state, rows wrapper `.dcf-list-rows`, actions row with
    `ngx-decaf-searchbar` (debounce 800 modal child / 500 otherwise) and `ngx-decaf-button.dcf-list-create`
    (`changeOperation(CREATE)` -> `/{route}/create/`), paginated `ngx-decaf-pagination` (hidden while searching),
    infinite `ion-infinite-scroll`/`ion-infinite-scroll-content`, pull-to-refresh resets `currentPage` 1 and `items`
    [] then completes after 200 ms, skeleton rows (`IonItem`/`IonThumbnail`/`IonSkeletonText`/`IonLabel`) while
    refreshing with no items, empty block (`data-testid="list-empty"`), search-empty block
    (`data-testid="list-search-empty"` with `escapeHtml(parseSearchValue())` interpolated in a translated subtitle),
    items through `ngx-decaf-renderer` with `propsFor(child)` (`item`, `option`, `model`, `pk`, `operations`, `route`,
    `locale`, `isModalChild`, `emitEvent`, `lines`, `mapper`) or projected content; `@uilistmodel`/`@uilistprop`
    metadata derives omitted tag/mapper via `NgxRenderingEngine.toItemDefinition`; create gating
    (`createButton && CREATE in effectiveOperations`), list-only models narrow to READ.
  - `DcfListItemComponent` (`ngx-decaf-list-item`, `list-item.component.ts:108`): resolves positions in the order
    `option` -> explicit input -> mapper over record -> entry; dates formatted by `formatDate` and re-formatted on
    language change; structured `ion-item-sliding`/`ion-item` chrome with `lines` classes, `dcf-modal-child`, unique
    id `item-<uid>`, icon slot, title (`translatable`, Angular-sanitized innerHTML), description, info, subinfo;
    projected content when titled or bare when no positions; click with READ emits `{ target, action: 'read', pk,
    data: uid, name: ClickEvent, component: 'ngx-decaf-list-item' }` and broadcasts
    `windowEventEmitter('ListItemClickEvent', payload)`; with `route` (and not `emitEvent`/`isModalChild`) navigates
    `/{route}/{action}/{uid}`; modal children always emit; empty uid is a no-op; `UPDATE`/`DELETE` inline icon
    buttons or popover menu (`dots-vertical`, `ion-popover`, dismiss before action, orphan popover teardown with one
    animation frame), slide options only at width `<= 639` with mutable operations, aria labels translated under
    `component.list_item`.
  - `DcfTableComponent` (`ngx-decaf-table`, `table.component.ts:95`) extends `DcfListComponent`: sequences columns
    `FIRST` -> numeric -> `LAST`, appends `actions` only when operations survive `isAllowed`, derives columns from
    `@uitablecol` when no mapper, maps rows `{ _data, '<index>': { prop, value, index }, uid: { prop, value } }` with
    `valueParserFn(component, propName, value, record)` and child `render`/`handleClick`/`handleAction` events (hidden
    columns skip even render hooks), restores `?filter=X&value=Y` before first fetch, function `filterModel` resolves
    options at init, filter select `ngx-decaf-select` with "All" reset + clear button suppress event, cell
    `innerHTML` (Angular sanitizer), `maxContentLength` tooltip `announce: false`, interactive cells keyboard
    reachable with `cellAriaLabel`, row action icons attach `uid`/`action` and navigate `/{route}/{action}/{uid}`,
    `handleUpdate` refetches, infinite scroll appends while `loadMoreData && !searching` and always completes, empty
    and search-empty `ngx-decaf-empty-state`.
  - `DcfEditableTableComponent` (`ngx-decaf-editable-table`, `editable-table.component.ts:91`) extends
    `DcfTableComponent`: `rows` model, `columns` (`IEditableTableColumn[]`) over mapper over first row keys,
    `newRowFactory`, label/caption keys, `allowAdd`/`allowRemove`/`disabled`/`required` models, inline mode renders
    without repository fetch and repository mode hydrates `rows`, cells are `ngx-decaf-input` with paired sr-only
    labels `cellId` `{uid}-{key}-{rowIndex}`, numeric coercion non-finite -> `0`, `cellEditEvent`/`rowAddedEvent`/
    `rowRemovedEvent` payloads, `@uionrender` writes rows/permissions, editable table theme slots.
  - `DcfPaginationComponent` (`ngx-decaf-pagination`, `pagination.component.ts:110`): `getPages` truncation window
    with deduping by class, `next()` against `last()`, `previous()` bounds, `navigate`, bookmark mode gating,
    focus `table` after navigation, keyboard Enter/Space, `aria-current`, `dcf-active`/`dcf-disabled`,
    `component.pagination.*` labels.
  - `DcfSearchbarComponent` (`ngx-decaf-searchbar`, `searchbar.component.ts:97`): first-party Tailwind shell, own
    visible input, debounce with changed-value dedupe, clear strip at start, cancel modes, shortcut badge Ctrl/Cmd+K,
    `toggleSearchbarVisibility` window event with 125 ms focus, placeholder resolution from
    `Model.defaultQueryAttributes` with section language setup, bound placeholder translation, controlled inherited
    `value` mirror, `searchbarEvent` window channel, theme sizes.
  - `DcfFilterComponent` (`ngx-decaf-filter`, `filter.component.ts:173`): three-step builder, draft chips at
    step > 1, positional chip removal, Backspace rules, reset 100 ms submit, submit copy of complete filters +
    sort envelope, suggestions narrowing from 2 chars, two-phase blur, combobox/listbox aria and keyboard model,
    no-indexes searchbar fallback, sort merge + direction toggle, `disableSort`, router `NavigationStart` clear,
    `--dcf-control-height` sizing.
  - Contracts: `list-row-mapper-contract.spec.ts:65` (5 cases LRM-C1..C5); `list-model-handlers-contract.spec.ts:63`
    (4 cases: model handlers on a list through page+renderer, model handlers kept on CRUD form, route handlers
    override matching model handlers on the list node, explicit list tag direct component receives no model handlers).
    The route hop uses `provideDecafRoutes`/`DcfPageComponent` (R15-owned in for-react) - see `PLAN.md`
    "R14/R15 route-handler dependency".
