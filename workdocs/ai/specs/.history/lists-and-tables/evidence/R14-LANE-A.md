# R14 Lane A - leaf controls (S1-S3)

- Base commit: `d42839210fd30e6b0f590e90489b445699e421cd` (working tree with uncommitted R13 preserved)
- Lane: A - `pagination/`, `searchbar/`, `filter/` folders and their focused unit specs
- Spec: `workdocs/ai/specs/features/lists-and-tables/plan.md` doors 3-5, AC1-AC13;
  `checks.md` C1-C13; `IMPLEMENTER-PROMPT.md` Lane A
- Reference: `../for-angular` at `60d5fd9b` (read-only)
- Date: 2026-12-30

## Code index

`Code index: not used: no .codegraph index in this checkout (codegraph answered not indexed; see
IMPLEMENTER-PROMPT.md Code map). Used the enumerated paths from the spec and the for-angular reference.`

## Reference Map (written before the first edit)

### Target

- `/home/demerson/development/pdm/decaf/decaf-ts/for-react/src/lib/components/pagination/DecafPagination.tsx` (new)
- `/home/demerson/development/pdm/decaf/decaf-ts/for-react/src/lib/components/pagination/theme.ts` (new)
- `/home/demerson/development/pdm/decaf/decaf-ts/for-react/src/lib/components/pagination/README.md` (new)
- `/home/demerson/development/pdm/decaf/decaf-ts/for-react/src/lib/components/pagination/DecafPagination.stories.tsx` (new)
- `/home/demerson/development/pdm/decaf/decaf-ts/for-react/src/lib/components/searchbar/DecafSearchbar.tsx` (new)
- `/home/demerson/development/pdm/decaf/decaf-ts/for-react/src/lib/components/searchbar/theme.ts` (new)
- `/home/demerson/development/pdm/decaf/decaf-ts/for-react/src/lib/components/searchbar/README.md` (new)
- `/home/demerson/development/pdm/decaf/decaf-ts/for-react/src/lib/components/searchbar/DecafSearchbar.stories.tsx` (new)
- `/home/demerson/development/pdm/decaf/decaf-ts/for-react/src/lib/components/filter/DecafFilter.tsx` (new)
- `/home/demerson/development/pdm/decaf/decaf-ts/for-react/src/lib/components/filter/theme.ts` (new)
- `/home/demerson/development/pdm/decaf/decaf-ts/for-react/src/lib/components/filter/README.md` (new)
- `/home/demerson/development/pdm/decaf/decaf-ts/for-react/src/lib/components/filter/DecafFilter.stories.tsx` (new)
- `tests/unit/components/pagination.spec.tsx`, `tests/unit/components/searchbar.spec.tsx`,
  `tests/unit/components/filter.spec.tsx` (new, 3 / 5 / 5 cases)

### Analog (for-angular, read-only)

- Pagination: `../for-angular/src/lib/components/pagination/pagination.component.ts:110`
  (`getPages` `:358`, `next` `:439`, `previous` `:482`, `navigate` `:513`),
  `pagination.component.html:1`, `pagination/theme.ts:41`, `pagination/README.md:1`,
  `pagination.stories.ts:25`.
- Searchbar: `../for-angular/src/lib/components/searchbar/searchbar.component.ts:97`
  (controlled `value` mirror `:512-522`, visibility toggle `:633`, `search` `:652`,
  `handleClear` `:667`, `handleNativeInput` `:696`, `emitEvent` `:735`),
  `searchbar.component.html:1`, `searchbar/theme.ts:61`, `searchbar/README.md:1`,
  `searchbar.stories.ts:23`.
- Filter: `../for-angular/src/lib/components/filter/filter.component.ts:173`
  (`handleInput` `:616`, `handleComboboxKeydown` `:624`, `handleEnter` `:649`, `handleFocus`
  `:670`, `handleBlur` `:687`, `addFilter` `:789`, `removeFilter` `:889`, `cancelDraft`
  `:913`, `onBackspace` `:931`, `reset` `:949`, `submit` `:988`, `handleSortChange` `:1028`,
  `filterOptions` `:1076`, `restoreSuggestions` `:1103`),
  `filter.component.html:1`, `filter/theme.ts:60`, `filter/README.md:1`, `filter.stories.ts:21`.

### Kit primitives composed

- `DecafIcon` (`src/lib/components/icon/DecafIcon.tsx:95`): pagination chevrons, searchbar
  leading/clear icons (18 px), filter chip remove / trash / search / sort-direction icons.
- `DecafSelect` (`src/lib/components/form-elements/select/DecafSelect.tsx:123`): filter sort
  select (`className` lands on the trigger via `useRgxField` `elementClass`).
- `DecafSearchbar` (`src/lib/components/searchbar/DecafSearchbar.tsx:186`): filter no-index
  fallback.
- `IonChip` (`@ionic/react`): filter committed/draft chips.
- `useRgxBase` (`src/lib/hooks/useRgxBase.ts:74`): locale anchor, translate reactivity,
  dark-mode palette (`isDarkMode`).
- `useTranslate` (`src/lib/services/RgxContext.tsx:161`): searchbar translation reactivity.
- `mergeTheme` (`src/lib/utils/helpers.ts:1005`): theme overrides on every component.
- `windowEventEmitter` (`src/lib/utils/helpers.ts:114`): `searchbarEvent` window channel.
- `getModelAndRepository` (`src/lib/engine/helpers.ts:86`): searchbar `name` model attributes,
  filter sort pk default.
- `sanitizeHtmlContent` (`src/lib/pipes/safe-html.tsx:284`): pagination resume HTML.
- `expectThemeOverrideRendered` (`src/lib/shared/theme-testing.ts:65`): spec theme probes.
- Event/type contracts: `ComponentEventNames` (`src/lib/engine/constants.ts:82`),
  `IPaginationCustomEvent` (`src/lib/engine/interfaces.ts:246`), `IFilterQuery` `:129`,
  `IFilterQueryItem` `:107`, `IBaseCustomEvent` `:189`.

### Styles and tokens inherited

- Theme class strings copied byte for byte from the reference `theme.ts` files (pagination 5
  slots, searchbar 11 slots including the `size` map, filter 17 slots); dark variants live in
  the same `dark:` strings. No new colour/size/spacing literals were introduced; the filter
  and pagination visual rules (`--dcf-control-height`, chip size) remain the shared
  `dcf-*` stylesheet contract carried by the class hooks (see flagged decision 5).

### Repository rules applied

- `workdocs/ai/skills/decaf-react-component/SKILL.md:31` (theme.ts contract, type-only imports,
  deep-equal parity), `:42` (props/callback mapping, no `forwardRef`, React 19 ref +
  `useImperativeHandle`), `:57` (compose ready siblings), `:62` (a11y/i18n/sanitization),
  `:73` (barrel/registration - deferred to S8, shared files forbidden in this lane).
- `IMPLEMENTER-PROMPT.md` boundaries: legacy files, shared barrels, registrations, REPORT.md
  and other tests untouched; no commit, build, install, worktree or delegation.

### Gaps

- No `ngx-decaf-icon` Angular input differences; the Ionic `IonChip` wrapper replaces
  `<ion-chip>`.
- No for-react global stylesheet for `dcf-filter`/`dcf-pagination`/`dcf-searchbar` class hooks
  (legacy CSS files are removed in S8); class hooks are applied, sizing CSS is not added in
  this lane (flagged decision 5).

## Implemented

### S1 `DecafPagination`

- `theme.ts`: `IPaginationTheme` + `paginationTheme` (5 slots, byte-equal to reference).
- `DecafPagination.tsx`: `getPages(total, current?, truncate?)` pure helper with the reference
  window/dedupe (both ellipses: leading class `button`, trailing `separator`, zero-padded
  numbers, `[]` for `0`/`NaN`/untouched); props door 3; internal `current` updated on accepted
  navigation plus optional `onCurrentChange`; `onClick` payload
  `{ name: ComponentEventNames.CLICK, data: { direction, page }, component }`; `table` focus
  accepts element, React ref or `{ nativeElement }`; bookmark/nav-only gating; `dcf-active`,
  `aria-current="page"`, `dcf-disabled`, `aria-disabled="true"`, no `tabindex` on exhausted
  controls; Enter/Space activation; sanitized resume line.
- Stories: `Default`, `Positions`, `States`, `Bookmarked`, `DarkMode`, `ThemeOverride`.
- Spec: 3 cases `ships its folder theme parity stories registration and overrides every slot`,
  `generates the truncated page window and edge totals`,
  `navigates emits focuses the table and gates bookmark mode`.

### S2 `DecafSearchbar`

- `theme.ts`: `DebounceReturnType`, `ISearchbarTheme`, `searchbarTheme` (11 slots including
  `size`, byte-equal to reference, only `import type`).
- `DecafSearchbar.tsx`: one `.dcf-searchbar-shell` + own `<input>` (no `ion-searchbar`);
  attributes/defaults (`type="search"`, `autocomplete="off"`, `spellcheck`, `inputmode`,
  `enterkeyhint`); 18 px leading icon with suffix stripping; start clear strip while text
  exists (`disableClear`, `showClearButton` union); debounce re-arm with changed-value dedupe
  (empty -> `undefined`); clear/search Cancel modes; Ctrl/Cmd+K shortcut with badge;
  `toggleSearchbarVisibility` flips `isVisible` and focuses after 125 ms (timer cleared on
  unmount); controlled `value` mirror cancelling pending debounce without emitting;
  `searchbarEvent` window channel under `emitEventToWindow`; placeholder resolution
  (translated fallback, `Model.defaultQueryAttributes` `search_by` with pk excluded, bound
  key/literal/`translatable=false`, language-change re-resolution); React 19 ref handle
  `DecafSearchbarHandle` (`search`, `setFocus`, `handleClear`, `handleCancel`).
- Stories: `Default`, `CancelModes`, `ClearModes`, `DisableClear`, `States`, `DarkMode`,
  `ThemeOverride`.
- Spec: 5 cases (`ships ...`, `renders the shell input attributes sizes and clear strip`,
  `debounces emissions clears and dispatches the window event`,
  `resolves the translated and bound placeholder across language changes`,
  `handles cancel clear shortcut visibility toggle and bound value`).

### S3 `DecafFilter`

- `theme.ts`: `IFilterTheme` + `filterTheme` (17 slots, byte-equal to reference).
- `DecafFilter.tsx`: three-step builder over ref-backed state (React counterpart of the
  reference `viewVersion` signal), model indexes via `Model.indexes`, default six conditions,
  commit/reset/refocus on Enter, empty-Enter blur+submit, `multiple=false` disable/blur/reject
  until reset; committed `IonChip` rows and `dcf-filter-draft` chips (no close icon);
  positional removal, Backspace rules, `reset(true)` 100 ms submit / `reset(false)` silent,
  trash clear + submit; suggestion narrowing from 2 chars / restore; two-phase blur (close,
  then clear options after 100 ms + 50 ms); combobox roles/aria/active descendant/status;
  unique input id `dcf-filter-field-<uid>`; submit envelope copies complete filters only
  (`query` undefined when none) plus `sort`; `DecafSelect` sort merge (pk default, translated
  labels), direction toggle (`onSortDirectionChange`), `disableSort`; popstate
  navigation-start clear; no-index `DecafSearchbar` fallback with builder `dcf-hidden` and
  unchanged term re-emit; React 19 ref handle `DecafFilterHandle` (`selectOption`, `addFilter`,
  `submit`, `reset`, `cancelDraft`, `removeFilter`, `restoreSuggestions`).
- Stories: `Default`, `States`, `WithoutModel`, `DarkMode`, `ThemeOverride`.
- Spec: 5 cases (`ships ...`, `runs the three step builder commits and enforces single mode`,
  `renders committed and draft chips removes positionally and resets`,
  `narrows suggestions restores no-suggestions and runs the combobox keyboard model`,
  `submits complete filter copies and sort envelopes from select and direction toggle`).

## DECISION FLAGGED FOR REVIEW

1. Pagination event name uses the for-react `ComponentEventNames.CLICK` (`"ClickEvent"`) vs
   the door 3 literal `name: "click"` - every for-react component (legacy `RgxPagination`,
   `RgxListItem`, `RgxTable`, engine `RgxComponentDirective`) emits `ComponentEventNames.CLICK`;
   the Angular reference's `ComponentEventNames.Click` also resolves to `"ClickEvent"`.
2. Searchbar `showClearButton="focus"` renders the strip while the input has text (same as
   `always`) and `never` hides it, vs strict focus-only visibility - the analog template only
   reads `disableClear` and text presence (its README documents `showClearButton` as declared
   but not read), and AC5 requires the strip while text exists unless `disableClear`.
3. React 19 ref imperative handles added to `DecafSearchbar` and `DecafFilter` vs DOM-only
   interaction - AC8 (`search()`), AC11 (`reset(false)`) and AC13 (`submit()` copies) require
   calling analog methods programmatically; the repository skill prescribes `useImperativeHandle`
   with a `ref` prop (no `forwardRef`).
4. Optional model-write callbacks `onCurrentChange` (pagination), `onIsVisibleChange`
   (searchbar) and `onSortDirectionChange` (filter) added beyond the door prop lists - the
   repository skill maps Angular model writes to `on<Prop>Change`; additive only.
5. Filter/pagination/searchbar visual sizing styles are NOT added in this lane: no stylesheet
   exists in the Files to change list and legacy CSS is removed in S8; the reference
   `--dcf-control-height` box/chip rules live in the Angular SCSS. The theme class hooks are
   applied unchanged; add shared CSS in S8 or a follow-up if the app needs the pixel sizing.
6. Lane A registration is proven as readiness (`RgxComponentRegistry.registerStrict(tag,
   component, { override: true, kind: "display" })` resolves the component); the real
   `register-defaults.ts`/barrel wiring is deferred to S8 because shared registration files
   are forbidden in this lane.
7. Searchbar `autocorrect` (not bound by the analog template) and `queryKeys`/`wrapper`/
   `wrapperColor` remain parity props only; `clearIcon`/`color` remain deprecated no-op stubs
   as in the reference.

## Proofs (verbatim)

### Build

```
$ npx tsc --noEmit -p tsconfig.json
TypeScript: No errors found
$ npm run lint
> @decaf-ts/for-react@0.0.1 lint
> eslint .
(exit 0, no errors)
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

### Combined lane run

```
Test Suites: 3 passed, 3 total
Tests:       13 passed, 13 total
Time:        1.708 s
```

## Documented symbols

- `src/lib/components/pagination/theme.ts`: `IPaginationTheme`, `paginationTheme`.
- `src/lib/components/pagination/DecafPagination.tsx`: `PaginationTableTarget`,
  `DecafPaginationProps`, `DecafPagination` (JSDoc with params/returns/example), `getPages`.
- `src/lib/components/searchbar/theme.ts`: `DebounceReturnType`, `ISearchbarTheme`,
  `searchbarTheme`.
- `src/lib/components/searchbar/DecafSearchbar.tsx`: `DecafSearchbarHandle`,
  `DecafSearchbarProps`, `DecafSearchbar`.
- `src/lib/components/filter/theme.ts`: `IFilterTheme`, `filterTheme`.
- `src/lib/components/filter/DecafFilter.tsx`: `DecafFilterHandle`, `DecafFilterProps`,
  `DecafFilter`.
- Stories components documented with module-level JSDoc per story; READMEs document the
  consumer API, behavior contracts and gotchas.

## Tokens

- implementer: not available (harness exposes none for this run; not estimated)

## Scope check

- Did not touch legacy `Rgx*` files, CSS files, shared barrels, `register-defaults.ts`,
  `public-apis.ts`, `REPORT.md`, `plan.md`, `checks.md`, other components or other tests.
- No commit, push, install, build, worktree or delegation performed (per lane instruction).
- No secret read, printed or copied.

STATUS: DONE
