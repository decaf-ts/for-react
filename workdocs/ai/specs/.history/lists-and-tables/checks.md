# Lists and tables checks

Build: `npm run lint`; `npx tsc --noEmit -p tsconfig.json`
Run pagination: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/pagination.spec.tsx`
Run searchbar: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/searchbar.spec.tsx`
Run filter: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/filter.spec.tsx`
Run list-item: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/list-item.spec.tsx`
Run list: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/list.spec.tsx`
Run table: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/table.spec.tsx`
Run editable-table: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/editable-table.spec.tsx`
Run contract: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/lists-contract.spec.tsx`
Run parity: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/lists-theme-parity.spec.ts`
Run row-mapper: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/contract/list-row-mapper.spec.tsx`
Run list-handlers: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/contract/list-model-handlers.spec.tsx`
Run guards: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/surface.spec.ts tests/unit/rendering.spec.tsx tests/unit/components/theme-contract.spec.tsx tests/unit/components/layout-contract.spec.tsx tests/integration/fa1-empty-state-xss.spec.tsx tests/unit/hooks/useRgxList.spec.tsx tests/unit/engine/contract/engine-selection.spec.tsx`
Run s2: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/security-f2-html-sinks.spec.tsx tests/unit/security-f3-url-allowlist.spec.tsx tests/unit/barcode-sink-gate.spec.tsx tests/integration/fa1-empty-state-xss.spec.tsx tests/integration/fa2-svg-sanitizer.spec.tsx`
Run circular: `npm run test:circular`
Run program: `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`
Run lib: `npm run test:lib`
Run full: `npm run test:all`
Run storybook: `npm run build-storybook`
Run demo: `npm run build:demo`
Plan: `workdocs/ai/specs/features/lists-and-tables/plan.md`

35 checks in 8 slices · 13 one-way doors · 0 open, of which 0 block

The new specs live at `tests/unit/components/{pagination,searchbar,filter,list-item,list,table,editable-table}.spec.tsx`,
`tests/unit/components/lists-contract.spec.tsx`, `tests/unit/components/lists-theme-parity.spec.ts`,
`tests/unit/engine/contract/list-row-mapper.spec.tsx` and
`tests/unit/engine/contract/list-model-handlers.spec.tsx`. Test names in the proofs below are the names the specs
must use; the implementer keeps them as written. Test counts: pagination 3, searchbar 5, filter 5, list-item 5, list 6,
table 6, editable-table 3, lists-contract 4, lists-theme-parity 1, list-row-mapper 5, list-model-handlers 4.

## Checks

### S1 - `DecafPagination`

**C1** - The pagination folder ships its files, type-only parity theme, registration, door 3 props and reference stories and overrides every slot (AC 1)
Proof: run pagination | ✓ ships its folder theme parity stories registration and overrides every slot

**C2** - getPages generates the zero-padded truncated window, both ellipses, edge totals and forced truncation (AC 2)
Proof: run pagination | ✓ generates the truncated page window and edge totals

**C3** - Navigation emits once with direction and page, focuses table, gates bookmark mode and marks active/disabled controls (AC 3)
Proof: run pagination | ✓ navigates emits focuses the table and gates bookmark mode

### S2 - `DecafSearchbar`

**C4** - The searchbar folder ships its files, type-only parity theme, registration, door 4 props and reference stories and overrides every slot (AC 4)
Proof: run searchbar | ✓ ships its folder theme parity stories registration and overrides every slot

**C5** - Exactly one shell and own input carry the bound attributes, theme slots and size classes with no ion-searchbar and the start clear strip (AC 5)
Proof: run searchbar | ✓ renders the shell input attributes sizes and clear strip

**C6** - Debounce re-arms and emits only on changed values, clear and search emit, Enter prevents default and the window event follows emitEventToWindow (AC 6)
Proof: run searchbar | ✓ debounces emissions clears and dispatches the window event

**C7** - Unbound and bound placeholders resolve model attributes, literals, translatable and language changes (AC 7)
Proof: run searchbar | ✓ resolves the translated and bound placeholder across language changes

**C8** - Cancel, clear, shortcut badge, visibility toggle and controlled value behave per door 4 and override every theme slot (AC 8)
Proof: run searchbar | ✓ handles cancel clear shortcut visibility toggle and bound value

### S3 - `DecafFilter`

**C9** - The filter folder ships its files, type-only parity theme, registration, door 5 props and reference stories and overrides every slot (AC 9)
Proof: run filter | ✓ ships its folder theme parity stories registration and overrides every slot

**C10** - The three-step builder advances index, condition and value, commits on Enter, enforces multiple=false and translates placeholders (AC 10)
Proof: run filter | ✓ runs the three step builder commits and enforces single mode

**C11** - Committed and draft chips render, removal is positional, Backspace handles draft and reset, and clear submits after reset (AC 11)
Proof: run filter | ✓ renders committed and draft chips removes positionally and resets

**C12** - Suggestions narrow and restore, blur is two-phase and the combobox keyboard, roles, status and unique id follow door 5 (AC 12)
Proof: run filter | ✓ narrows suggestions restores no-suggestions and runs the combobox keyboard model

**C13** - Submit emits copied complete filters and sort envelopes, sort select and direction emit, searchbar-only fallback and theme override apply (AC 13)
Proof: run filter | ✓ submits complete filter copies and sort envelopes from select and direction toggle

### S4 - `DecafListItem`

**C14** - The list-item folder ships its files, type-only parity theme, registration, door 6 props and reference stories and overrides every slot (AC 14)
Proof: run list-item | ✓ ships its folder theme parity stories registration and overrides every slot

**C15** - Positions resolve from option, explicit, mapper and entry, dates format per language, and structured/projected branches follow door 6 (AC 15)
Proof: run list-item | ✓ resolves positions from mapper and option formats dates and re-renders on language switch

**C16** - Row activation emits and broadcasts or navigates by route, modal children always emit, uid gates actions and read gating applies (AC 16)
Proof: run list-item | ✓ emits row actions navigates when routed and keeps modal children emitting

**C17** - Inline, popover and slide actions carry translated labels, popover teardown runs on unmount and hostile labels render sanitized (AC 16, AC 17)
Proof: run list-item | ✓ renders inline popover and slide actions and tears down orphan popovers
Proof: run list-item | ✓ renders projected content and sanitizes title markup

### S5 - `DecafList`

**C18** - The list folder ships its files, type-only parity theme, registration, door 7 props and reference stories, keeps the root class in every state and overrides every slot (AC 18)
Proof: run list | ✓ ships its folder theme parity stories registration and overrides every slot

**C19** - First fetch, skeletons, empty, search-empty, create gating, list-only narrowing and escaped search text follow door 7 (AC 19)
Proof: run list | ✓ fetches renders skeletons empty and search empty states with escaped search text

**C20** - Paginated/infinite controls, refresher reset, searchbar wiring, observation reactions, renderer items and projected children follow door 7 (AC 20)
Proof: run list | ✓ paginates infinite scrolls refreshes searches observes rows and renders tagged items

**C21** - Metadata derives with explicit precedence, bookmark cursor latches and out-of-bounds pagination does not refetch (AC 21)
Proof: run list | ✓ derives and preserves metadata latches bookmark pagination and guards out of bounds

### S6 - `DecafTable`

**C22** - The table folder ships its files, type-only parity theme, registration, door 8 props and reference stories and overrides every slot (AC 22)
Proof: run table | ✓ ships its folder theme parity stories registration and overrides every slot
Proof: run table | ✓ resolves the caption from tableCaption before the locale title

**C23** - Columns order by sequence and actions gating, rows map with parsers and child events and raw records, and hidden columns skip (AC 23)
Proof: run table | ✓ derives sequenced columns maps rows through parsers and child events and gates actions

**C24** - Query-param restore, function filterModel, Equal filter search and reset/clear semantics follow door 8 (AC 24)
Proof: run table | ✓ initializes query param searches resolves filter models and applies or clears the filter

**C25** - Cell handlers and READ fallback, row action navigation, update refresh, infinite append and bookmark cursor follow door 8 (AC 25)
Proof: run table | ✓ handles cell and row actions refreshes on update and completes infinite scroll

**C26** - Cell markup passes the sanitizer, truncated tooltips stay visual, cells are keyboard reachable with names, empty states show and theme overrides apply (AC 26)
Proof: run table | ✓ keeps cells keyboard reachable names action cells and passes cell markup through the sanitizer

### S7 - `DecafEditableTable`

**C27** - The editable-table folder ships its files, type-only parity theme, registration, door 9 props with inline defaults and reference stories and overrides every slot (AC 27)
Proof: run editable-table | ✓ ships its folder theme parity stories registration and overrides every slot

**C28** - Columns resolve explicit over mapper over first row, cells render with paired labels and ids, and readonly/disabled/add/remove gating applies (AC 28)
Proof: run editable-table | ✓ renders inline editable cells with paired labels and gates add remove readonly and disabled

**C29** - Cell edits coerce numbers, add and remove emit row events, render hooks run and model rows hydrate (AC 29)
Proof: run editable-table | ✓ edits coerces adds and removes rows emits events runs render hooks and hydrates model rows

### S8 - integration, contracts and row gates

**C30** - Legacy files are removed, ListModelPage and the affected guards/specs move to the new components (AC 30)
Proof: run guards | ✓ removes the legacy list table filter searchbar pagination and list-item and migrates callers and guards
Proof: run list | ✓ renders the demo ListModelPage sample rows when a model is bound

**C31** - The seven components, themes and public interfaces export and the seven tags register to the Decaf components (AC 31)
Proof: run guards | ✓ exports the seven components and themes registers all seven tags and drops the legacy names

**C32** - The lists contract proves surface/tags, folders, StrictMode/SSR/no forwardRef, type-only themes and theme parity (AC 32)
Proof: run contract | ✓ exports the lists surface and registers the seven tags
Proof: run contract | ✓ gives every list component its folder README story and spec
Proof: run contract | ✓ renders the components under StrictMode and on the server without window and never uses forwardRef
Proof: run contract | ✓ keeps every list theme module type only and matches the for-angular reference
Proof: run parity | ✓ matches every list theme constant to the for-angular reference

**C33** - The list row mapper contract pins entry shapes, parser references, column entries, dropped props and independent cached copies (AC 33)
Proof: run row-mapper | ✓ LRM-C1: keeps plain strings for plain and non-column sequence decorations
Proof: run row-mapper | ✓ LRM-C2: stores parser entries with their source property and parser reference
Proof: run row-mapper | ✓ LRM-C3: stores table columns with sequence and optional parser only
Proof: run row-mapper | ✓ LRM-C4: drops mapper props outside the row entry contract
Proof: run row-mapper | ✓ LRM-C5: reuses the cached read and returns independent mapper copies

**C34** - The list model handlers contract pins model handlers on the list, CRUD form precedence, request override and direct-tag exclusion, and records the R15 route transport obligation (AC 34)
Proof: run list-handlers | ✓ passes model handlers to a list rendered through the renderer
Proof: run list-handlers | ✓ keeps model handlers on the crud form
Proof: run list-handlers | ✓ lets request handlers override matching model handlers on the list node
Proof: run list-handlers | ✓ renders an explicit list tag as a direct component without model handlers
Proof: `grep -q "R15 route-handlers" workdocs/ai/specs/features/lists-and-tables/plan.md`

**C35** - Every row gate exits 0, the five POLICY S2 specs stay green and the Storybook visual check is recorded with no committed screenshots (AC 35)
Proof: run guards | ✓ exports the seven components and themes registers all seven tags and drops the legacy names
Proof: run s2 | Test Suites: 5 passed, 5 total
Proof: run circular | no circular dependency was found
Proof: run program | ok: 34 rows
Proof: run lib | test:lib OK
Proof: run full | Test Suites:
Proof: run full | Tests:
Proof: run storybook | Storybook build completed successfully
Proof: run demo | built in
Proof: `npm run lint`
Proof: `npx tsc --noEmit -p tsconfig.json`
Proof: `npm run build:prod && npm run test:lib`

## Coverage

| Set (size) | Member -> proof | Unproven |
| --- | --- | --- |
| one-way doors (13) | folders and stories C1 · type-only themes C1 · pagination C1 · searchbar C4 · filter C9 · list-item C14 · list C18 · table C22 · editable-table C27 · transformResults C23 · legacy removal C30 · registration C31 · contracts C33 | - |
| components (7) | DecafPagination C1 · DecafSearchbar C4 · DecafFilter C9 · DecafListItem C14 · DecafList C18 · DecafTable C22 · DecafEditableTable C27 | - |
| list states (4) | refreshing skeleton C19 · empty C19 · search-empty C19 · create gating C19 | - |
| list modes (2) | paginated C20 · infinite C20 | - |
| pagination windows (4) | total under six C2 · truncatePages false C2 · truncated window C2 · invalid total C2 | - |
| pagination navigation guards (4) | next past total C3 · previous below one C3 · current re-click C3 · navigate null C3 | - |
| searchbar modes (3) | cancel always C8 · cancel focus C8 · cancel never C8 | - |
| filter builder steps (3) | index C10 · condition C10 · value C10 | - |
| filter emission cases (4) | committed copy C13 · partial excluded C13 · undefined query C13 · sort envelope C13 | - |
| list-item action modes (3) | inline C17 · popover C17 · slide C17 | - |
| table filter paths (4) | query param restore C24 · function filterModel C24 · equal filter C24 · clear reset C24 | - |
| table cell states (3) | plain cell C26 · action cell C26 · truncated tooltip C26 | - |
| editable column types (2) | number coercion C29 · text C28 | - |
| contracts closed (2) | list-model-handlers C34 · list-row-mapper C33 | - |
| removed legacy symbols (6) | RgxList C30 · RgxListItem C30 · RgxTable C30 · RgxPagination C30 · RgxSearchbar C30 · RgxFilter C30 | - |
| migrated callers and guards (4) | ListModelPage C30 · fa1-empty-state-xss C30 · theme-contract C30 · layout-contract C30 | - |
| components exported (7) | DecafPagination C31 · DecafSearchbar C31 · DecafFilter C31 · DecafListItem C31 · DecafList C31 · DecafTable C31 · DecafEditableTable C31 | - |
| tags registered (7) | ngx-decaf-pagination C31 · ngx-decaf-searchbar C31 · ngx-decaf-filter C31 · ngx-decaf-list-item C31 · ngx-decaf-list C31 · ngx-decaf-table C31 · ngx-decaf-editable-table C31 | - |
| row specs (11) | pagination C1 · searchbar C4 · filter C9 · list-item C14 · list C18 · table C22 · editable-table C27 · lists-contract C32 · lists-theme-parity C32 · list-row-mapper C33 · list-model-handlers C34 | - |
| POLICY S2 specs (5) | security-f2-html-sinks C35 · security-f3-url-allowlist C35 · barcode-sink-gate C35 · fa1-empty-state-xss C35 · fa2-svg-sanitizer C35 | - |
| row gates (9) | lint C35 · tsc C35 · test:all C35 · build:prod C35 · test:lib C35 · circular C35 · check-program C35 · storybook C35 · build:demo C35 | - |
| R14/R15 route-handler dependency (2) | renderer boundary precedence C34 · route transport obligation C34 | - |

## Swept

- validation: C5, C17, C19, C26, C29
- failure modes: C6, C12, C19, C23
- idempotency: C6, C11, C12, C21
- authorization: existing - route guards arrive with R15; operation gating proven in C19, C23, C28, C34
- concurrency: existing - async fetch/search and observation debounce guards are in `tests/unit/hooks/useRgxList.spec.tsx`; component timers proven in C6, C8, C12
- data lifecycle: C20, C28, C29
- dependency failure: C6, C23, C35
- state transitions: C2, C3, C10, C11, C20, C21
- observability: existing - R01 engine logs handler failures; `REPORT.md` records the Storybook visual check and gate output

## Handoff

- **Settled mid-build:** none; the build has not started
- **Before the build:** baseline gates green at `d42839210fd30e6b0f590e90489b445699e421cd` with the approved R13
  implementation in the working tree (`evidence/baseline-gates.md`); reference delta recorded (`evidence/reference-delta.md`);
  shape proposals written and judged (`evidence/PROPOSALS.md`, `REPORT.md` `## Decision`)
- **Dispatched:** none
- **Boundary:** none closed yet
- **Abandoned:** none
- **Walked:** none yet
