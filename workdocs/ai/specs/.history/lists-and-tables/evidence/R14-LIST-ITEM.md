# R14 list-item evidence

## Scope

Row R14 slice S4 (`DecafListItem`, criteria AC14-AC17, checks C14-C17) implemented according to
`workdocs/ai/specs/features/lists-and-tables/plan.md`, `checks.md` and
`IMPLEMENTER-PROMPT.md`, following the task page `prompts/for-react-r14-list-item.md`
(`page_id 01a2c54f-65fb-7344-b641-ba18a8976d4f`, not truncated).

Exclusive write scope respected: only the four new files under
`src/lib/components/list-item/`, the new `tests/unit/components/list-item.spec.tsx` and this
evidence file were created. No legacy file, shared barrel, registration, `REPORT.md`, other
component or other test was edited. No commit, push, install, build, worktree or delegation was
performed (the task page forbids commits; the orchestration common rules' commit-per-slice step
was superseded by that explicit boundary).

Base: commit `d42839210fd30e6b0f590e90489b445699e421cd` plus the uncommitted working tree
(R13 and concurrent R14 delegates), preserved unchanged.

Code index: not used: no Graphify (`graphify-out/` absent) or CodeGraph (`.codegraph/` absent)
index in this checkout; the code map paths of `IMPLEMENTER-PROMPT.md` were used.

## Reference Map

Interface work (new screen has no BEFORE screenshot; new component, not visually verified):

- Target: `src/lib/components/list-item/DecafListItem.tsx` + `theme.ts` + `README.md` +
  `DecafListItem.stories.tsx`, spec `tests/unit/components/list-item.spec.tsx`.
- Analog (for-angular, read-only): `../for-angular/src/lib/components/list/list-item/list-item.component.ts:108`
  (`DcfListItemComponent`; `resolved` at `:374-430`, `resolvedUid` at `:480-491`, `handleAction`
  at `:504-528`, `redirect` at `:537-539`, `presentActionsMenu` at `:547-554`, popover teardown
  at `:351-362`), `list-item.component.html:1-214`, `list-item/theme.ts:55`,
  `list-item/README.md:1-59`, `list-item.component.spec.ts:57-556`, `list-item.stories.ts:15-101`.
- Kit primitives composed (for-react):
  `src/lib/components/button/DecafButton.tsx:156` (function component, props contract at
  `:33-106`, `aria-label` translation at `:199-202`), `src/lib/components/icon/DecafIcon.tsx:95`
  (`ti-` stripping at `:114`), `src/lib/hooks/useRgxBase.ts:74` (`changeOperation` at
  `:165-182`), `src/lib/services/RgxContext.tsx:118` (`RgxServicesProvider`),
  `src/lib/services/RgxTranslateService.ts:47` (`RgxTranslateService`), Ionic React elements
  `IonItemSliding`/`IonItemOptions`/`IonItemOption`/`IonItem`/`IonLabel`/`IonPopover`/`IonContent`/
  `IonList`/`IonListHeader` from `@ionic/react` (Ionic 9.1.2 installed), `formatDate` at
  `src/lib/utils/helpers.ts:394`, `windowEventEmitter` at `src/lib/utils/helpers.ts:114`,
  `mergeTheme` at `src/lib/utils/helpers.ts:1005`, `sanitizeHtmlContent` at
  `src/lib/pipes/safe-html.tsx:284`, `ListItemCustomEvent` at `src/lib/engine/interfaces.ts:178`,
  `ComponentEventNames.CLICK` at `src/lib/engine/constants.ts:82-90`.
- Styles/tokens inherited: `listItemTheme = { base: "dcf-list-item" }` copied byte for byte from
  for-angular `list-item/theme.ts:55-57`; layout classes from the reference template
  (`dcf-icon-container me-2 flex shrink-0 items-center justify-center self-center text-primary-500 dark:text-primary-400`,
  `dcf-lines-full|inset|none`, `dcf-modal-child`, `dcf-item-row`, `dcf-label`, `dcf-item-title`,
  `dcf-description`, `dcf-info`, `dcf-info-main`, `dcf-subinfo`, `dcf-actions-cell`,
  `dcf-actions`, `dcf-actions-inline`, `dcf-actions-popover`, `dcf-update`, `dcf-delete`), all
  carrying light/dark tokens inside the same strings. Theme override through `mergeTheme` and
  `expectThemeOverrideRendered` (`src/lib/shared/theme-testing.ts:65`).
- Repository rules applied: `AGENTS.md` (for-react), `workdocs/ai/skills/decaf-react-component/SKILL.md`
  (folder layout, type-only theme, output-to-callback mapping, no `forwardRef`, tests/stories/README),
  `workdocs/ai/specs/features/lists-and-tables/POLICY.md` via the spec, `skt-code-documenter`
  consulted for the JSDoc/TSDoc blocks of every new symbol.
- Gaps / decisions: see "Decisions flagged for review".

## Files created

- `src/lib/components/list-item/theme.ts` - `IListItemResolved`, `PopoverElement`,
  `IListItemTheme`, `listItemTheme` (`as const satisfies`, no import lines; parity with
  for-angular `60d5fd9b`).
- `src/lib/components/list-item/DecafListItem.tsx` - `DecafListItem` React 19 function component,
  `DecafListItemProps`, `IListItemCustomEvent` (alias of engine `ListItemCustomEvent`),
  `IListItemOption`; position resolution, date formatting with active language, structured/bare
  branches, click emission + `ListItemClickEvent` broadcast, route navigation via
  `useRgxBase().changeOperation`, inline/popover/slide actions, sanitized title, popover orphan
  teardown, theme override.
- `src/lib/components/list-item/README.md` - consumer guide, execution contract, popover
  teardown invariant, theme override and testing commands.
- `src/lib/components/list-item/DecafListItem.stories.tsx` - CSF3 stories `Default`,
  `ReadNavigation`, `ModalChild`, `ReadDisabled`, `MutableActions`, `PopoverActions`,
  `ProjectedContent`, `LineVariants`, `ThemeOverride`.
- `tests/unit/components/list-item.spec.tsx` - 5 cases with the exact `checks.md` names:
  - `ships its folder theme parity stories registration and overrides every slot`
  - `resolves positions from mapper and option formats dates and re-renders on language switch`
  - `emits row actions navigates when routed and keeps modal children emitting`
  - `renders inline popover and slide actions and tears down orphan popovers`
  - `renders projected content and sanitizes title markup`
- `workdocs/ai/specs/features/lists-and-tables/evidence/R14-LIST-ITEM.md` - this file.

## Behavior notes

- Positions resolve in order `option` -> explicit input -> mapper over record (explicit `mapper`
  prop over nested entry `mapper`, string entries only; parser results already stored in the
  entry slot render) -> entry field. Explicit `title` wins over the mapper. `Date` values render
  through `formatDate(raw, activeLanguage)` and re-render on `translate.use(...)`.
- Row click emits `{ target, action: "read", pk, data: uid, name: "ClickEvent",
  component: "ngx-decaf-list-item" }`, broadcasts `ListItemClickEvent` on `window`, then calls
  `onClick`. No `READ` renders the row non-clickable. With `route` and neither `emitEvent` nor
  `isModalChild` it calls `changeOperation(action, id)` -> `/{route}/{action}/{uid}`. Modal
  children and `emitEvent` always emit. Empty resolved uid is a no-op.
- Inline `UPDATE`/`DELETE` use `DecafButton` (translated `aria-label` keys under
  `component.list_item.operations.*`); popover uses `dots-vertical` + `IonPopover`/`IonContent`/
  `IonList`/`IonListHeader` with translated action labels, dismisses before emitting and runs
  the unmount teardown (`isOpen = false`, `dismiss()`, `present` stub, one `requestAnimationFrame`
  then `remove()`). Viewport `<= 639` with mutable operations renders `IonItemOptions`/
  `IonItemOption` slide options with translated `aria-label`; read-only items hide them.
- Title (after optional translation) passes through `sanitizeHtmlContent` before
  `dangerouslySetInnerHTML`; `description`/`info`/`subinfo` render as React text (inert);
  untranslated title and other labels with hostile markup create no executable node/handler.
- `uid` defaults to `useId()` (stripped), never random during render; ids are `item-<resolvedUid>`
  and unique across repeated items.
- Registration in `src/lib/components/register-defaults.ts` remains the existing legacy mapping
  until S8, as the task page's exclusive write scope forbids touching registration/barrels; the
  component carries the `ngx-decaf-list-item` tag identity in its event payload and the S8
  `lists-contract`/registration update owns the registry swap.

## DECISION FLAGGED FOR REVIEW entries

- DECISION FLAGGED FOR REVIEW: bare `content` when no positions resolve vs Angular template
  wrapping `content` in `IonItem` — followed plan door 6 / AC15 ("without positions and with
  content the content SHALL render bare") and `evidence/reference-delta.md` ("projected content
  when titled or bare when no positions"); titled content keeps the Ionic chrome and replaces
  description/info.
- DECISION FLAGGED FOR REVIEW: `IonPopover alignment="start"` vs Angular `alignment="left"` —
  Ionic 9 React types (`PositionAlign`) accept `start | center | end`; `left` is a compile
  error, `start` is the RTL-aware equivalent.
- DECISION FLAGGED FOR REVIEW: task page boundary (no commit, no `REPORT.md` edit) vs
  orchestration common rules (commit per slice, completion report in `REPORT.md`) — followed the
  task page authorization: no commit was made and this evidence file is the completion report.
- DECISION FLAGGED FOR REVIEW: `useId()` default host uid vs reference `generateRandomValue(8,
  true)` — followed POLICY C9 and plan door 6 ("stable per-instance id, never `Math.random`
  during render").

## Proofs

Run: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/list-item.spec.tsx`

```
ts-jest[config] (WARN) 
    The "ts-jest" config option "isolatedModules" is deprecated and will be removed in v30.0.0. Please use "isolatedModules: true" in /home/demerson/development/pdm/decaf/decaf-ts/for-react/tsconfig.jest.json instead, see https://www.typescriptlang.org/tsconfig/#isolatedModules
  
PASS tests/unit/components/list-item.spec.tsx
  DecafListItem
    ✓ ships its folder theme parity stories registration and overrides every slot (89 ms)
    ✓ resolves positions from mapper and option formats dates and re-renders on language switch (76 ms)
    ✓ emits row actions navigates when routed and keeps modal children emitting (31 ms)
    ✓ renders inline popover and slide actions and tears down orphan popovers (171 ms)
    ✓ renders projected content and sanitizes title markup (13 ms)

Test Suites: 1 passed, 1 total
Tests:       5 passed, 5 total
Snapshots:   0 total
Time:        1.046 s
Ran all test suites matching /tests/unit/components/list-item.spec.tsx/i.
```

Run: `npx eslint src/lib/components/list-item/DecafListItem.tsx src/lib/components/list-item/theme.ts src/lib/components/list-item/DecafListItem.stories.tsx tests/unit/components/list-item.spec.tsx`

```
ESLint: No issues found
```

Run: `npx tsc --noEmit -p tsconfig.json`

```
src/lib/components/pagination/DecafPagination.tsx(336,23): error TS2322: Type 'unknown' is not assignable to type 'ReactNode'.
TypeScript: 1 errors in 1 files
```

No error in any list-item file; the single error is in `DecafPagination.tsx`, a concurrent
delegate's file outside this task's exclusive write scope (not modified). The R14 baseline
(`evidence/baseline-gates.md`) recorded `npx tsc --noEmit -p tsconfig.json` exit 0 before the
concurrent slice began.

Run: `npx tsc --noEmit -p tsconfig.jest.json` filtered to the new files

```
src/lib/components/list-item/DecafListItem.stories.tsx(9,37): error TS2307: Cannot find module '@storybook/react-vite' or its corresponding type declarations.
src/lib/components/list-item/DecafListItem.stories.tsx(11,20): error TS2307: Cannot find module 'storybook/test' or its corresponding type declarations.
```

The same `@storybook/react-vite` resolution error appears in 63 story files across the
repository under `tsconfig.jest.json` (baseline configuration, not introduced by this slice); no
type error is reported in `DecafListItem.tsx`, `theme.ts` or `list-item.spec.tsx`.

Visual check: not visually verified - the task page forbids builds (no `build-storybook`) and no
Storybook/dev server was running in this delegate; owner must open the new stories
(`Default`, `ReadNavigation`, `ModalChild`, `ReadDisabled`, `MutableActions`, `PopoverActions`,
`ProjectedContent`, `LineVariants`, `ThemeOverride`) in light and dark at 1280 px and 375 px.

## Documented symbols

- `src/lib/components/list-item/theme.ts`: `IListItemResolved`, `PopoverElement`,
  `IListItemTheme`, `listItemTheme`.
- `src/lib/components/list-item/DecafListItem.tsx`: `IListItemCustomEvent`, `IListItemOption`,
  `DecafListItemProps`, `hasMapperEntries`, `firstMapper`, `DecafListItem`, plus the module-level
  `updateOperation`/`deleteOperation`/`readOperation` constants.
- `src/lib/components/list-item/DecafListItem.stories.tsx`: every story export carries a JSDoc
  description matching the neighboring story convention.
- `tests/unit/components/list-item.spec.tsx`: `loadReference` helper and each test's purpose is
  documented in the module header.

## Tokens

- implementer: not available
- reviewer: not available
