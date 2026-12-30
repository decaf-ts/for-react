# R14 integration S8 evidence

- Base commit: `d42839210fd30e6b0f590e90489b445699e421cd`
- Branch: `DECAF-895_newForReact`, in place (no commit, no push, no install, no worktree, no subagent; per task page)
- Task page: `prompts/for-react-r14-integration.md` (`page_id 01a2c570-d773-73e5-bb98-fc66447254a4`, not truncated)
- Spec: `workdocs/ai/specs/features/lists-and-tables/{plan.md,checks.md,IMPLEMENTER-PROMPT.md}`
- Reference: `../for-angular` at `60d5fd9b` (read-only)
- Date: 2026-12-30
- Code index: `not used: no Graphify (graphify-out/ absent) or CodeGraph (.codegraph/ absent) index in this checkout` - used the code map paths from IMPLEMENTER-PROMPT.md, the R14 lane evidence and the for-angular reference.

## Inputs read

- `workdocs/ai/specs/features/lists-and-tables/{plan.md,checks.md,IMPLEMENTER-PROMPT.md,REPORT.md}`
- Lane evidence: `R14-LANE-A.md`, `R14-HOOK.md`, `R14-LIST-ITEM.md`, `R14-LIST.md`, `R14-TABLES.md`,
  `baseline-gates.md`, `reference-delta.md`
- R13 review reports: `../crud/evidence/R13-REREVIEW.md` (APPROVED), `R13-REVIEW-FIXES.md`
- `for-angular` reference contracts at `60d5fd9b`: `list-row-mapper-contract.spec.ts`,
  `list-model-handlers-contract.spec.ts`, the seven component SCSS files, `table/table.stories.ts`
- Repository rules: `AGENTS.md`, `workdocs/ai/skills/decaf-react-component/SKILL.md`,
  `workdocs/ai/specs/features/for-react-new-pattern-program/POLICY.md` via the spec

## Reference Map (S8 integration work)

- Targets: legacy deletions, barrel/registration (`src/lib/components/index.ts`,
  `src/lib/components/register-defaults.ts`), caller/guard migrations, four new specs, component sizing
  stylesheets and story CSS wiring, `REPORT.md`.
- Analog:
  - Reference component SCSS at `60d5fd9b`: `pagination/pagination.component.scss`,
    `searchbar/searchbar.component.scss`, `filter/filter.component.scss`,
    `list/list.component.scss`, `list/list-item/list-item.component.scss` (no extra rules;
    `src/assets/theme/overrides/ionic.scss:342` already carries the item skin),
    `table/table.component.scss`, `editable-table/editable-table.component.scss` (`:host` only).
  - Reference stories: `table/table.stories.ts` (catalog-backed fixture keys
    `id/name/email/role/status/lastLogin`), `list/list.stories.ts`, `editable-table/editable-table.stories.ts`.
  - Reference contracts: `src/lib/engine/contract/list-row-mapper-contract.spec.ts:65`,
    `list-model-handlers-contract.spec.ts:63`.
  - Existing for-react CSS/story convention: `src/lib/components/alert/DecafAlert.stories.tsx:12`
    imports its CSS; `src/lib/components/container/container.css` etc. ship in the root styles bundle
    (`scripts/bundle-styles.mjs`).
- Kit primitives composed: `DecafPagination`, `DecafSearchbar`, `DecafFilter`, `DecafListItem`,
  `DecafList`, `DecafTable`, `DecafEditableTable` (lanes A-C), `RgxComponentRegistry`,
  `RgxRenderingEngine.toItemDefinition`, `DecafRenderer`, `RgxServicesProvider`; tokens are the
  `--dcf-control-height`/`--dcf-color-*` variables from `src/assets/theme/variables.scss` and the
  for-angular class strings copied into the theme modules by the lanes.
- Repository rules applied: `AGENTS.md` for-react (gates, commit format, generated output read-only),
  `decaf-react-component` (folder layout, theme parity, stories/specs/READMEs, barrels/registration),
  POLICY S1/S2 (HTML sinks), W3 (shared files edited only in S8), W5/W6 (legacy removal, no aliases).
- Gaps / deviations: the approved plan's `## Files to change` has no entries for the component sizing
  CSS files or story CSS imports; they were added to close Lane A flagged decision 5 and match the
  existing for-react component CSS convention (flagged below). The approved `checks.md` C34 grep literal
  is absent from the frozen `plan.md` (flagged below).

## Implemented

### Legacy removal and caller migration (AC30)

- Deleted `src/lib/components/list/RgxList.tsx`, `src/lib/components/list-item/RgxListItem.tsx`,
  `src/lib/components/table/RgxTable.tsx`, `src/lib/components/pagination/RgxPagination.tsx`,
  `src/lib/components/pagination/pagination.component.css`,
  `src/lib/components/searchbar/RgxSearchbar.tsx`,
  `src/lib/components/searchbar/searchbar.component.css`,
  `src/lib/components/filter/RgxFilter.tsx`.
- Removed the two legacy CSS imports from `demo/main.tsx`; migrated
  `demo/pages/ListModelPage.tsx` to `DecafList` (`type`/`model`/`data`/`mapper` unchanged,
  `pageSize` -> `limit={4}`, `enableFilter={false}` -> `showSearchbar={false}`).
- `tests/unit/components.spec.tsx`: removed the six legacy cases and their imports.
- `tests/integration/fa1-empty-state-xss.spec.tsx`: ported to `DecafList`/`DecafTable` with
  `customSource` + `data={[]}` + explicit `searchbarPlaceholder="Search"`; async debounce advance
  under `act`; the `DecafList` branch reads `.dcf-list-empty-subtitle`, the `DecafTable` branch keeps
  the `DecafEmptyState` `p[role='heading']` sink; every inert-text / no-executable-node assertion kept.
- `tests/unit/components/theme-contract.spec.tsx`: dropped the deleted `RgxListItem` caller entry.
- `tests/unit/components/layout-contract.spec.tsx`: table guard now reads
  `src/lib/components/table/DecafTable.tsx` (uses `DecafTooltip`, no `RgxTooltip`).

### Registration, barrels and guards (AC31)

- `src/lib/components/register-defaults.ts`: imports and registers the seven `Decaf*` components under
  `ngx-decaf-pagination`, `ngx-decaf-searchbar`, `ngx-decaf-filter`, `ngx-decaf-list-item`,
  `ngx-decaf-list`, `ngx-decaf-table` and `ngx-decaf-editable-table`; no `Rgx*` import remains.
- `src/lib/components/index.ts`: exports the seven components, their theme modules and public
  interfaces (the shared `table/useTable.ts` stays internal, never exported publicly); `public-apis.ts`
  re-exports through the barrel.
- `tests/unit/surface.spec.ts`: lists the seven components and theme constants, drops the six removed
  `Rgx*` names, adds the two guard tests named by checks C30/C31
  (`removes the legacy list table filter searchbar pagination and list-item and migrates callers and guards`,
  `exports the seven components and themes registers all seven tags and drops the legacy names`).
- `tests/unit/rendering.spec.tsx`: adds `ngx-decaf-editable-table` to the registered selector list.

### New specs (AC32-AC34)

- `tests/unit/components/lists-contract.spec.tsx` (4 cases): surface/tags, folder README/story/spec,
  StrictMode + SSR without `window` + no `forwardRef`, type-only theme modules matching the reference.
- `tests/unit/components/lists-theme-parity.spec.ts` (1 case): deep-equals `paginationTheme`,
  `searchbarTheme`, `filterTheme`, `listItemTheme`, `listTheme`, `ListComponentClass`, `tableTheme`
  and `editableTableTheme` to for-angular `60d5fd9b` (reference loader resolves the runtime
  `tableTheme` spread used by `editableTableTheme`).
- `tests/unit/engine/contract/list-row-mapper.spec.tsx` (5 cases LRM-C1..LRM-C5, exact names from
  `checks.md`): ports the reference mapper contract against `RgxRenderingEngine.toItemDefinition`.
- `tests/unit/engine/contract/list-model-handlers.spec.tsx` (4 cases, exact names from `checks.md`):
  renders the production `DecafRenderer`/`DecafList`/`DecafCrudForm` boundary (no fake page/router
  harness), proving model `@uihandlers` reach the list, the CRUD form keeps them, `handlers` override
  matching keys only (model render hook silent), and an explicit `ngx-decaf-list` direct component
  receives none.
- R15 obligation recorded: R15's `route-handlers` contract must add the generated-route list case
  (model `@uihandlers` list, route handlers override, explicit list tag) when it ports its contract.

### Stylesheet sizing and story fixes (Lane A flagged decision 5 integration)

- Added flattened component sizing stylesheets (ported from the pinned for-angular component SCSS,
  Angular host/`::ng-deep`/`:host-context` syntax adapted to the React class hooks):
  `src/lib/components/{pagination/pagination.css,searchbar/searchbar.css,filter/filter.css,list/list.css,table/table.css}`.
  They are bundled into the published root `lib/styles.css` by `scripts/bundle-styles.mjs`.
- Imported the component CSS in the R14 stories (same convention as `DecafAlert.stories.tsx:12`):
  pagination, searchbar, filter (+ searchbar), list (+ pagination + searchbar), table (+ pagination +
  searchbar), editable-table (+ table + pagination + searchbar), so Storybook renders the sizing.
- `DecafTable.stories.tsx`: replaced the fixture column keys (`category`/`price`, absent from the catalog
  and rendered raw as `component.list.category.label`) with catalog-backed user columns
  (`id/name/email/role/status/lastLogin`) and matching filter options, mirroring the reference
  `table/table.stories.ts`; the truncation story data uses catalog columns too.

## Files created / changed by S8

Deleted:
- `src/lib/components/list/RgxList.tsx`
- `src/lib/components/list-item/RgxListItem.tsx`
- `src/lib/components/table/RgxTable.tsx`
- `src/lib/components/pagination/RgxPagination.tsx`
- `src/lib/components/pagination/pagination.component.css`
- `src/lib/components/searchbar/RgxSearchbar.tsx`
- `src/lib/components/searchbar/searchbar.component.css`
- `src/lib/components/filter/RgxFilter.tsx`

Created:
- `src/lib/components/pagination/pagination.css`
- `src/lib/components/searchbar/searchbar.css`
- `src/lib/components/filter/filter.css`
- `src/lib/components/list/list.css`
- `src/lib/components/table/table.css`
- `tests/unit/components/lists-contract.spec.tsx`
- `tests/unit/components/lists-theme-parity.spec.ts`
- `tests/unit/engine/contract/list-row-mapper.spec.tsx`
- `tests/unit/engine/contract/list-model-handlers.spec.tsx`
- `workdocs/ai/specs/features/lists-and-tables/evidence/R14-INTEGRATION.md` (this file)

Modified:
- `src/lib/components/index.ts`
- `src/lib/components/register-defaults.ts`
- `demo/main.tsx`
- `demo/pages/ListModelPage.tsx`
- `tests/unit/components.spec.tsx`
- `tests/unit/components/theme-contract.spec.tsx`
- `tests/unit/components/layout-contract.spec.tsx`
- `tests/integration/fa1-empty-state-xss.spec.tsx`
- `tests/unit/surface.spec.ts`
- `tests/unit/rendering.spec.tsx`
- `src/lib/components/pagination/DecafPagination.stories.tsx`
- `src/lib/components/searchbar/DecafSearchbar.stories.tsx`
- `src/lib/components/filter/DecafFilter.stories.tsx`
- `src/lib/components/list/DecafList.stories.tsx`
- `src/lib/components/table/DecafTable.stories.tsx`
- `src/lib/components/editable-table/DecafEditableTable.stories.tsx`
- `workdocs/ai/specs/features/lists-and-tables/REPORT.md`

Preserved untouched: every R13 change, the R14 lane components/tests, and all unrelated untracked files
(`.agents/`, `.claude/`, archived `.history/`, R13 evidence/reports).

## Deviations and flagged decisions

- DECISION FLAGGED FOR REVIEW: component sizing CSS files added under `src/lib/components/*/` and
  imported by the R14 stories vs leaving Lane A flagged decision 5 open - the task page names
  "stylesheet sizing" as an S8 integration item, the files follow the existing for-react component CSS
  convention (alert/container/layout/... ship a `.css` next to the component, bundled by
  `bundle-styles.mjs`), and the reference SCSS carries the `--dcf-control-height` sizing; the approved
  plan's `## Files to change` did not list them.
- DECISION FLAGGED FOR REVIEW: `DecafTable.stories.tsx` fixture alignment (`id/name/email/role/status/
  lastLogin` and filter options) vs keeping the lane's `category`/`price` keys - the Storybook visual
  check exposed untranslated raw catalog keys on screen (`component.list.category.label`), and the
  reference `table/table.stories.ts` documents that every fixture key must exist in the catalog.
- DECISION FLAGGED FOR REVIEW: no commits made vs the orchestration common rule commit-per-slice -
  the task page explicitly forbids commits; all changes stay in the working tree (legacy deletions
  staged by `git rm`, everything else unstaged/untracked).
- SPEC DEVIATION (proof impossible without editing the frozen plan): `checks.md` C34 proof
  `grep -q "R15 route-handlers" workdocs/ai/specs/features/lists-and-tables/plan.md` exits 1. The
  approved `plan.md` records the obligation as `R15's \`route-handlers\` contract` (lines 103, 250, 256,
  282) and `route-handler dependency` (line 103), never the contiguous literal `R15 route-handlers`.
  The task page forbids modifying approved plans, so `plan.md` was not edited; the obligation is also
  recorded in `REPORT.md`. Owner action: either accept the wording as satisfying the obligation or add
  the literal phrase to `plan.md` and rerun the grep.
- Persisted finding from `R14-LIST.md` (not fixed, outside S8 scope): `useRgxList` unmount cleanup
  clears `state.data`, so a `customSource`/`data`-only `DecafList` loses preloaded rows under
  StrictMode dev double-mount (repository-backed lists refetch and are unaffected). `lists-contract`
  uses a repository-free snapshot `source` for its StrictMode case.
- No sensitive data was read, printed, or written; no `.npmtoken`/`.token`/`.env*` accessed.

## Proofs (verbatim)

### Build

```
$ npm run lint
> @decaf-ts/for-react@0.0.1 lint
> eslint .
(exit 0, 8.1 s)
$ npx tsc --noEmit -p tsconfig.json
TypeScript: No errors found
(exit 0, 5.9 s)
```

### Run pagination (C1-C3)

```
PASS tests/unit/components/pagination.spec.tsx
  DecafPagination
    ✓ ships its folder theme parity stories registration and overrides every slot
    ✓ generates the truncated page window and edge totals
    ✓ navigates emits focuses the table and gates bookmark mode
Test Suites: 1 passed, 1 total
Tests:       3 passed, 3 total
```

### Run searchbar (C4-C8)

```
PASS tests/unit/components/searchbar.spec.tsx
  DecafSearchbar
    ✓ ships its folder theme parity stories registration and overrides every slot
    ✓ renders the shell input attributes sizes and clear strip
    ✓ debounces emissions clears and dispatches the window event
    ✓ resolves the translated and bound placeholder across language changes
    ✓ handles cancel clear shortcut visibility toggle and bound value
Test Suites: 1 passed, 1 total
Tests:       5 passed, 5 total
```

### Run filter (C9-C13)

```
PASS tests/unit/components/filter.spec.tsx
  DecafFilter
    ✓ ships its folder theme parity stories registration and overrides every slot
    ✓ runs the three step builder commits and enforces single mode
    ✓ renders committed and draft chips removes positionally and resets
    ✓ narrows suggestions restores no-suggestions and runs the combobox keyboard model
    ✓ submits complete filter copies and sort envelopes from select and direction toggle
Test Suites: 1 passed, 1 total
Tests:       5 passed, 5 total
```

### Run list-item (C14-C17)

```
PASS tests/unit/components/list-item.spec.tsx
  DecafListItem
    ✓ ships its folder theme parity stories registration and overrides every slot
    ✓ resolves positions from mapper and option formats dates and re-renders on language switch
    ✓ emits row actions navigates when routed and keeps modal children emitting
    ✓ renders inline popover and slide actions and tears down orphan popovers
    ✓ renders projected content and sanitizes title markup
Test Suites: 1 passed, 1 total
Tests:       5 passed, 5 total
```

### Run list (C18-C21)

```
PASS tests/unit/components/list.spec.tsx
  DecafList
    ✓ ships its folder theme parity stories registration and overrides every slot
    ✓ fetches renders skeletons empty and search empty states with escaped search text
    ✓ paginates infinite scrolls refreshes searches observes rows and renders tagged items
    ✓ derives and preserves metadata latches bookmark pagination and guards out of bounds
Test Suites: 1 passed, 1 total
Tests:       4 passed, 4 total
```

### Run table (C22-C26)

```
PASS tests/unit/components/table.spec.tsx
  DecafTable
    ✓ ships its folder theme parity stories registration and overrides every slot
    ✓ derives sequenced columns maps rows through parsers and child events and gates actions
    ✓ initializes query param searches resolves filter models and applies or clears the filter
    ✓ handles cell and row actions refreshes on update and completes infinite scroll
    ✓ keeps cells keyboard reachable names action cells and passes cell markup through the sanitizer
Test Suites: 1 passed, 1 total
Tests:       5 passed, 5 total
```

### Run editable-table (C27-C29)

```
PASS tests/unit/components/editable-table.spec.tsx
  DecafEditableTable
    ✓ ships its folder theme parity stories registration and overrides every slot
    ✓ renders inline editable cells with paired labels and gates add remove readonly and disabled
    ✓ edits coerces adds and removes rows emits events runs render hooks and hydrates model rows
Test Suites: 1 passed, 1 total
Tests:       3 passed, 3 total
```

### Run contract (C32)

```
PASS tests/unit/components/lists-contract.spec.tsx
  R14 lists contract
    ✓ exports the lists surface and registers the seven tags
    ✓ gives every list component its folder README story and spec
    ✓ renders the components under StrictMode and on the server without window and never uses forwardRef
    ✓ keeps every list theme module type only and matches the for-angular reference
Test Suites: 1 passed, 1 total
Tests:       4 passed, 4 total
```

### Run parity (C32)

```
PASS tests/unit/components/lists-theme-parity.spec.ts
  R14 lists theme parity
    ✓ matches every list theme constant to the for-angular reference
Test Suites: 1 passed, 1 total
Tests:       1 passed, 1 total
```

### Run row-mapper (C33)

```
PASS tests/unit/engine/contract/list-row-mapper.spec.tsx
  list row mapper contract
    ✓ LRM-C1: keeps plain strings for plain and non-column sequence decorations
    ✓ LRM-C2: stores parser entries with their source property and parser reference
    ✓ LRM-C3: stores table columns with sequence and optional parser only
    ✓ LRM-C4: drops mapper props outside the row entry contract
    ✓ LRM-C5: reuses the cached read and returns independent mapper copies
Test Suites: 1 passed, 1 total
Tests:       5 passed, 5 total
```

### Run list-handlers (C34)

```
PASS tests/unit/engine/contract/list-model-handlers.spec.tsx
  model handlers on list container contract
    ✓ passes model handlers to a list rendered through the renderer
    ✓ keeps model handlers on the crud form
    ✓ lets request handlers override matching model handlers on the list node
    ✓ renders an explicit list tag as a direct component without model handlers
Test Suites: 1 passed, 1 total
Tests:       4 passed, 4 total
```

Proof `grep -q "R15 route-handlers" workdocs/ai/specs/features/lists-and-tables/plan.md`:
exit 1 (no output) - see SPEC DEVIATION above; `plan.md` untouched.

### Run guards (C30, C31, C35)

```
Test Suites: 7 passed, 7 total
Tests:       95 passed, 95 total
✓ exports the seven components and themes registers all seven tags and drops the legacy names
✓ removes the legacy list table filter searchbar pagination and list-item and migrates callers and guards
```

### Run s2 (C35)

```
Test Suites: 5 passed, 5 total
Tests:       44 passed, 44 total
```

### Run circular (C35)

```
> @decaf-ts/for-react@0.0.1 test:circular
> dpdm -T --no-warning --no-tree --exit-code circular:1 ./src/index.ts
• Circular Dependencies
  ✅ Congratulations, no circular dependency was found in your project.
(exit 0, 1.8 s)
```

### Run program (C35)

```
$ node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs
ok: 34 rows, 357 for-angular sources, 25 contracts
(exit 0, 0.08 s)
```

### Run lib (C35)

```
$ npm run build:prod && npm run test:lib
PASS  assets/icons-sprites.svg emitted
PASS  esm and cjs subpath parity
test:lib OK — 13 esm, 12 cjs and 50 declared targets verified
(exit 0, 37.3 s)
```

### Run full (C35)

```
Test Suites: 294 passed, 294 total
Tests:       3690 passed, 3690 total
Snapshots:   0 total
Time:        103.785 s
Ran all test suites matching /tests.
(exit 0, 1m44.5 s wall)
```

### Run storybook (C35)

```
Storybook build completed successfully
(exit 0, 11.4 s)
```

### Run demo (C35)

```
dist-demo/index.html                            0.65 kB │ gzip:     0.39 kB
...
✓ built in 31.21s
(exit 0, 32.2 s wall)
```

### Extra check

```
$ npm run check:theme-drift
ok src/tailwind.theme.css
ok src/assets/theme/breakpoints.scss
ok src/assets/theme/variables.scss
ok src/assets/theme/overrides/ionic.scss
(exit 0)
```

## Storybook visual verification

Real browser check against the built Storybook served with
`python3 -m http.server 6137 --directory storybook-static` and driven by Playwright Chromium (1280 px
and 375 px, light and `colorScheme:dark` globals; server stopped by PID after the run). No BEFORE
screenshots: every R14 component is a new screen. Screenshots saved under
`workdocs/ai/specs/features/lists-and-tables/evidence/` (not committed; POLICY gates):

```
after-r14-pagination-default-{light,dark}-{1280,375}.png
after-r14-searchbar-default-{light,dark}-{1280,375}.png
after-r14-filter-default-{light,dark}-{1280,375}.png
after-r14-list-item-default-{light,dark}-{1280,375}.png
after-r14-list-default-{light,dark}-{1280,375}.png
after-r14-table-default-{light,dark}-{1280,375}.png
after-r14-editable-table-default-{light,dark}-{1280,375}.png
```

- 28 screenshots captured; zero page errors. Only Ionic host warnings on the list story:
  `<ion-refresher> must be used inside ion-content.` and `<ion-infinite-scroll> must be used inside
  ion-content.` (Ionic console.error, story fixture not wrapped in `IonContent`; no test failure).
- Dark screenshots verified dark: `dcf-palette-dark` class present on `documentElement` for every
  dark run and PNG mean luminance 18-21 vs 251-255 for light runs.
- Visual review: pagination pager row, searchbar shell, filter builder/sort row, list-item chrome,
  list rows/empty-state spacing, table headers/cells/action icons and editable cells/remove/add
  controls render with the reference sizing after the CSS port; the table story now shows translated
  catalog headers and filter options instead of raw keys.
- Keyboard walk (Tab x6 on the Default story at 1280 light): pagination focuses page entries then
  Next; searchbar focuses the input; filter focuses the combobox, Apply filter, Sort by and Clear;
  list-item/list focus their rows/inputs; table focuses search then Update/Delete row actions; editable
  table focuses each cell input and the Remove row 1 button.
- No kit finding worth a ticket beyond the list story's Ionic host warning (story fixture, same as
  reference stories which wrap `ion-content`).

## Quality checklist

- Decoration: no reflex decoration introduced (verified in screenshots).
- States: default/empty/search-empty/dark/theme-override stories exist and render (verified).
- Accessibility: labels/roles/aria from lane specs stay green; tab order observed in keyboard walk;
  contrast follows the existing `dcf-*` tokens and dark palette (verified in screenshots; automated
  axe pass not run).
- Localization: table story fixture keys moved to catalog-backed labels; no raw key visible in the
  captured Default screenshots (verified).

## Documented symbols

New JSDoc/TSDoc added by S8: module headers and fixture/handler comments on
`tests/unit/components/lists-contract.spec.tsx`, `tests/unit/components/lists-theme-parity.spec.ts`,
`tests/unit/engine/contract/list-row-mapper.spec.tsx`,
`tests/unit/engine/contract/list-model-handlers.spec.tsx`; updated security-probe header on
`tests/integration/fa1-empty-state-xss.spec.tsx`; CSS comments on the five added stylesheets and
table story data header comments. No new public runtime symbol; lane symbols keep their existing
documentation.

## Tokens

- implementer: not available (harness exposes no token report for this run; not estimated)

STATUS: BLOCKED - spec: checks.md C34 grep proof - the frozen approved plan.md records the "R15's
route-handlers" / "route-transport" obligation but not the contiguous literal `R15 route-handlers`
required by `grep -q "R15 route-handlers" workdocs/ai/specs/features/lists-and-tables/plan.md`;
editing approved plans is forbidden by the task page. All other criteria, proofs, gates and the
Storybook visual check pass.
