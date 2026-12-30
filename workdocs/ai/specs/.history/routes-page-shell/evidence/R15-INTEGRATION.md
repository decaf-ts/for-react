# R15 integration lane — S8 shared registration, contracts and row gates evidence

Date: 2026-12-30
Task: R15 slice S8 per `workdocs/ai/specs/features/routes-page-shell/{plan.md,checks.md,IMPLEMENTER-PROMPT.md}`
and the `R15 integration S8` prompt (`prompts/for-react-r15-integration.md`). Base:
`d42839210fd30e6b0f590e90489b445699e421cd` with the approved uncommitted R13/R14 implementations,
R15 lane A (S1-S3), lane B (S4) and lane C (S5-S7) work preserved. No commit, push, install,
worktree, delegation or secrets.

Code index: not used: no `.codegraph/` or `graphify-out/` index exists in this checkout; the
prompt's code map (`No index available; use the paths below.`) was followed.

## What changed

### Shared registration and barrels

- `src/lib/components/register-defaults.ts` — imports and registers the nine R15 tags:
  `ngx-decaf-page` -> `DecafPage`, `ngx-decaf-header` -> `DecafHeader`,
  `ngx-decaf-shell` -> `DecafShell`, `ngx-decaf-menu` -> `DecafMenu`,
  `ngx-decaf-menu-list` -> `DecafMenuList`, `ngx-decaf-imenu` -> `DecafIMenu`,
  `ngx-decaf-lang-toggle-button` -> `DecafLangToggleButton`,
  `ngx-decaf-theme-toggle-button` -> `DecafThemeToggleButton`,
  `ngx-decaf-not-found` -> `DecafNotFound`.
- `src/lib/components/index.ts` — exports the public R15 components and themes: `page/{DecafPage,pageTheme}`,
  `structure/header/{DecafHeader,headerTheme}`, `structure/shell/{DecafShell,ShellModel,ShellMenu,ShellHeader,ShellLogo,shellTheme,SHELL_CONTENT_ID}`,
  `menu/{DecafMenu,builMenu,filterRoutes,menuTheme,MENU_FALLBACK_ICON}`,
  `imenu/{DecafIMenu,imenuTheme,IMENU_HOVER_OPEN_DELAY,IMENU_HOVER_CLOSE_DELAY}`,
  `utils/lang-toggle/{DecafLangToggleButton,langToggleTheme}`,
  `utils/theme-toggle/{DecafThemeToggleButton,themeToggleTheme}` and
  `utils/not-found/{DecafNotFound,notFoundTheme}`. `DecafMenuList` stays internal (door 27).
- `src/lib/engine/index.ts` — exports `./uidecorators/index.js`, `./routes.js` and `../guards/index.js`.
- `src/lib/hooks/index.ts` — exports `./useRgxPage.js`.
- `src/lib/public-apis.ts` — unchanged: it already re-exports the components, engine and hooks
  barrels wildcard-style, so the new symbols are reachable with no edit.

### Integration contracts and guards

- `tests/unit/surface.spec.ts` — asserts the new component, theme and engine surface names.
- `tests/unit/rendering.spec.tsx` — expects the nine new tag registrations.
- `tests/unit/components/shell-contract.spec.tsx` — 4 cases: surface and tags, folders/README/story/spec,
  StrictMode + server render without window and no `forwardRef`, type-only themes matching
  for-angular `ab55080e`.
- `tests/unit/components/shell-theme-parity.spec.ts` — 1 case matching all seven route shell theme
  constants to `ab55080e`.
- `tests/unit/engine/contract/route-data-precedence.spec.tsx` — 10 cases ported to
  `toReactRoutes([...], { pageComponent })`.
- `tests/unit/engine/contract/crud-route.spec.tsx` — 4 cases using the default lazy `DecafPage`,
  `MemoryRouter`/`Routes`/`Suspense`, real `DecafList`/`DecafCrudForm` with default list props
  `createButton: true` and `type: "infinite"` plus view-prop override.
- `tests/unit/engine/contract/page-component-selection.spec.tsx` — 3 cases rendering `DecafPage`
  inside `MemoryRouter`/`RgxServicesProvider`, spying `DecafRenderer` for tag selection.
- `tests/unit/engine/contract/views-route.spec.tsx` — 12 cases covering list sources, raw views,
  CRUD tag overrides, repository persistence, renderer switching, loader caching and stale-discard.
- `tests/unit/engine/contract/route-handlers.spec.tsx` — 9 cases covering route handlers, decorator
  fallback, component output bubbling, default persistence, no handler leak, and the three R15
  obligation generated-route list cases (C31).
- `tests/unit/engine/contract/model-support.spec.tsx` — added the route case proving list-only
  models expand to CRUD routes while fixed-operation and form-only models stay single.
- `tests/unit/engine/contract/route-access-doc.spec.tsx` — 2 cases already landed with S3; verified
  green here without change.

### Integration fixes outside the S8 File list (DECISION FLAGGED FOR REVIEW)

- `src/lib/hooks/useRgxRepository.ts` — added a post-mount option-sync effect so changing `model`,
  `modelName` or `modelId` re-resolves the repository context and refreshes exposed state. Needed
  by `views-route` when the same page renderer switches from list to CRUD mode after mount; same
  `Model` constructor instances are treated as unchanged to avoid rerender loops in existing tests.
  JSDoc updated.
- `tests/unit/hooks/useRgxRepository.spec.tsx` — added the regression case
  `re-resolves the repository when the model option changes after mount`.
- `src/lib/components/structure/shell/ShellModel.ts` — moved decorators off exported class
  declarations (non-exported decorated classes plus bottom named export list) to fix the Storybook
  `react-docgen` Babel error `Decorators must be placed *after* the 'export' keyword`.
- `src/lib/components/page/DecafPage.stories.tsx` — added a `100vh` story decorator so the story
  renders visible content in Storybook (`ion-content` has `contain: size` and zero parent height
  otherwise).

## Exact proof

### C26

`NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/shell-contract.spec.tsx tests/unit/components/shell-theme-parity.spec.ts tests/unit/engine/contract/route-data-precedence.spec.tsx tests/unit/engine/contract/route-access-doc.spec.tsx tests/unit/engine/contract/crud-route.spec.tsx tests/unit/engine/contract/page-component-selection.spec.tsx tests/unit/engine/contract/views-route.spec.tsx tests/unit/engine/contract/route-handlers.spec.tsx tests/unit/engine/contract/model-support.spec.tsx`

```
PASS tests/unit/components/shell-contract.spec.tsx
  R15 route shell contract
    ✓ exports the shell surface and registers the nine tags (2 ms)
Test Suites: 9 passed, 9 total
Tests:       49 passed, 49 total
```

Run surface proof:

```
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/surface.spec.ts tests/unit/rendering.spec.tsx tests/unit/components/theme-contract.spec.tsx tests/unit/components/layout-contract.spec.tsx
PASS tests/unit/rendering.spec.tsx
PASS tests/unit/components/theme-contract.spec.tsx
PASS tests/unit/components/layout-contract.spec.tsx
PASS tests/unit/surface.spec.ts
Test Suites: 4 passed, 4 total
Tests:       30 passed, 30 total
```

### C27

```
    ✓ gives every route shell component its folder README story and spec (4 ms)
    ✓ renders the components under StrictMode and on the server without window and never uses forwardRef (43 ms)
    ✓ keeps every route shell theme module type only and matches the for-angular reference (97 ms)
PASS tests/unit/components/shell-theme-parity.spec.ts
  R15 route shell theme parity
    ✓ matches every route shell theme constant to the for-angular reference (64 ms)
```

### C28

```
PASS tests/unit/engine/contract/crud-route.spec.tsx
  crud route contract — routes to page to renderer
    ✓ the CRUD route path renders the LIST and no form (310 ms)
    ✓ operation renders the CRUD FORM through the model uimodel tag and no list (10 ms)
    ✓ the page list receives the default list props createButton true and infinite (13 ms)
    ✓ views list props overrides the default createButton value (7 ms)
```

### C29

```
PASS tests/unit/engine/contract/views-route.spec.tsx
  views route contract
    ✓ renders the selected list model repository records for class instance loader and name sources (197 ms)
    ✓ binds raw views to the page input and leaves tag and props only list behavior unchanged (41 ms)
    ✓ leaves a route without views list model on its existing route model (49 ms)
    ✓ keeps CRUD operations on the route model and ignores the list model (25 ms)
    ✓ keeps update operation on the route model when the list model is configured (22 ms)
    ✓ uses the crud tag override for create read update and delete (73 ms)
    ✓ passes crud view props after page defaults (15 ms)
    ✓ loads a crud override through its repository for read and update (74 ms)
    ✓ resolves crud model from class instance loader and name sources (109 ms)
    ✓ switches the same page renderer to the crud repository after list to create input changes (68 ms)
    ✓ resolves a list loader once across list rendering (91 ms)
    ✓ discards a loader result completed after param only navigation to CRUD mode (34 ms)
```

### C30

```
PASS tests/unit/engine/contract/route-handlers.spec.tsx
  route handlers contract — route data to page to renderer to engine
    ✓ a model route without uihandlers sends form submit to the route handler (56 ms)
    ✓ route submit overrides only that key and the model render handler remains active (55 ms)
    ✓ a component by tag route receives route handlers and bubbles its output through the renderer (34 ms)
    ✓ a route without handlers keeps the model decorator handler behavior (51 ms)
    ✓ a model without a submit handler persists through the transaction pipeline (36 ms)
    ✓ route handlers do not leak when the same model is rendered on another route without handlers (60 ms)
```

### C31

```
    ✓ a generated model route passes model uihandlers list handlers to the list node (27 ms)
    ✓ route handlers override matching model uihandlers keys on the generated route list node (58 ms)
    ✓ an explicit list view tag on a generated route receives no model handlers (77 ms)
```

### C32

```
PASS tests/unit/engine/contract/model-support.spec.tsx
  model support contract
    ✓ expands list-only models to CRUD routes and keeps fixed-operation and form-only models single through toReactRoutes
```

### C33

`npm run lint` — exit 0 (`eslint .`).

`npx tsc --noEmit -p tsconfig.json` — exit 0.

`npm run test:all`:

```
Test Suites: 315 passed, 315 total
Tests:       3828 passed, 3828 total
Snapshots:   0 total
Time:        108.481 s
Ran all test suites matching /tests.
```

`npm run build:prod && npm run test:lib`:

```
[patch-barcode-exports] marked "./barcode" ESM-only (import condition only)
test:lib OK — 13 esm, 12 cjs and 50 declared targets verified
```

`npm run test:circular`:

```
✔ [260/260] Analyze done!
• Circular Dependencies
  ✅ Congratulations, no circular dependency was found in your project.
```

`node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`:

```
ok: 34 rows, 357 for-angular sources, 25 contracts
```

`npm run build-storybook`:

```
Vite ✓ built in 10.30s
◇  Output directory:
│  /home/demerson/development/pdm/decaf/decaf-ts/for-react/storybook-static
└  Storybook build completed successfully
```

`npm run build:demo`:

```
✓ built in 20.58s
```

POLICY S2 specs (`NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/security-f2-html-sinks.spec.tsx tests/unit/security-f3-url-allowlist.spec.tsx tests/unit/barcode-sink-gate.spec.tsx tests/integration/fa1-empty-state-xss.spec.tsx tests/integration/fa2-svg-sanitizer.spec.tsx`):

```
PASS tests/integration/fa1-empty-state-xss.spec.tsx
PASS tests/unit/security-f2-html-sinks.spec.tsx
PASS tests/unit/security-f3-url-allowlist.spec.tsx
PASS tests/integration/fa2-svg-sanitizer.spec.tsx
PASS tests/unit/barcode-sink-gate.spec.tsx
Test Suites: 5 passed, 5 total
Tests:       44 passed, 44 total
```

### Visual check

Built `storybook-static` at the final tree served locally on port 6012 and captured every new R15
story with `playwright-core` in light and dark at 375 px and 1280 px. Result: 72 new stories x 2
viewports x 2 themes = 288 captures, `{"total":288,"statuses":{"ok":288},"failures":[]}` — no page
errors, no blank roots, no horizontal overflow, dark class applied where expected. The Page stories
initially rendered blank due to zero-height `ion-content`; the story decorator fix above was applied,
Storybook rebuilt and all 288 captures re-run green. Screenshots stayed outside the repository (no
committed screenshots); observation recorded in `REPORT.md`.

## Documented symbols

- Decorators/readers: `uiroutes`, `uipage`, `uiguard`, `uicanactivate`, `uicanactivatechild`,
  `uicanmatch`, `uicandeactivate`, `uiRoutesOf`, `uiRoutePropertiesOf`, `uiRouteDecorationOf`,
  `uiPageOf`, `uiPagesOf`, `uiGuardOf`, `uiCanActivateOf`, `uiCanActivateChildOf`,
  `uiCanMatchOf`, `uiCanDeactivateOf`.
- Routes/guards: `toReactRoutes`, `renderReactRoutes`, `absolutePath`, `IRgxRouteObject`,
  `IRgxRouteGuards`, `IRgxRoutesOptions`, `IDcfUiRouteConfig`, `UiRouteSource`, `RgxGuard`,
  `IRgxGuardContext`, `GuardOutcome`, `RgxGuardFn`.
- Page: `useRgxPage`, `IRgxPage`, `IRgxPageOptions`, `IDcfPageView`, `DecafPage`,
  `DecafPageProps`, `IPageTheme`, `pageTheme`.
- Components: `LangToggleOption`, `DecafLangToggleButtonProps`, `DecafLangToggleButton`,
  `ILangToggleTheme`, `langToggleTheme`; `DecafThemeToggleButtonProps`,
  `DecafThemeToggleButton`, `IThemeToggleTheme`, `themeToggleTheme`; `DecafNotFoundProps`,
  `DecafNotFound`, `INotFoundTheme`, `notFoundTheme`; `IDcfRouteOptionsMenu`,
  `IDcfRouteOptions`, `IDcfMenuItem`, `MenuFilterHandler`, `MenuBuildHandler`,
  `MenuRefreshHandler`, `filterRoutes`, `builMenu`; `IMenuTheme`, `menuTheme`,
  `MENU_FALLBACK_ICON`; `DecafMenuController`, `DecafMenuListProps`, `DecafMenuList`,
  `IDecafMenuControllerOptions`, `DecafMenuControllerApi`, `useDecafMenuController`,
  `DecafMenuHandle`, `DecafMenuProps`, `DecafMenu`; `IHeaderTheme`, `headerTheme`,
  `DecafHeaderProps`, `DecafHeader`; `IMENU_HOVER_OPEN_DELAY`, `IMENU_HOVER_CLOSE_DELAY`,
  `CollapseButtonPosition`, `MenuBorders`, `DecafIMenuProps`, `DecafIMenu`; `ShellMenu`,
  `ShellHeader`, `ShellLogo`, `ShellModel`, `IShellTheme`, `shellTheme`, `SHELL_CONTENT_ID`,
  `DecafShellMenuHandlers`, `DecafShellProps`, `DecafShell`.
- Hook JSDoc updated: `useRgxRepository` option re-resolution behaviour.

## Preservation

R13/R14 preserved: the approved R13 `crud` and R14 `lists-and-tables` working-tree changes and
unrelated files (`workdocs/ai/reports/`, `workdocs/ai/sessions/`, `.agents/`, `.claude/`, archived
`.history`) were not reverted, amended, reset or staged. No commit or push performed per prompt.

STATUS: DONE
