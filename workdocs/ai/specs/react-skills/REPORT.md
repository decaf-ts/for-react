# React skills — implementation report

Date: 2026-12-31
Branch: DECAF-895_newForReact
Source prompt: ai-memory page `prompts/fr-react-skills-s1.md` (page_id `01a2ce17-08f2-7333-ab27-1410c6eeabf9`, not truncated).

Rule applied throughout: same structure and rule set as the for-angular skills, ported to React
without reinventing the wheel. Every path, component name, prop, command and example was checked
against this checkout; anything with no React counterpart is marked `gap` inline and collected
below. Nothing was committed, pushed or installed.

## Skills written

All under `workdocs/ai/skills/` unless noted. Sources are the matching for-angular skill
(`../for-angular/workdocs/ai/skills/<name>/`) or `skills/decaf-angular-ui/`.

| Skill | Files | Source |
| --- | --- | --- |
| `decaf-react` (entry point) | `SKILL.md` + `references/{app-component-template,bootstrap,components,library-gaps,theming,verification}.md` | `decaf-angular` |
| `decaf-react-component` (extended) | `SKILL.md` (extended, 117 → ~550 lines) + `references/{directive,theme-example}.md` | `decaf-angular-component` |
| `decaf-react-pages` | `SKILL.md` + `references/{form-template,menu-footer,modal-template,model-template,model-version-of-a-page,page-model-template,page-types,route-declaration-variants,route-views-and-handlers,template}.md` | `decaf-angular-pages` |
| `decaf-react-renderer` | `SKILL.md` + `references/{contract-ground-truth,decorators-engine-contract,handler-driven-state,model-decorators,renderer-architecture,renderer-examples}.md` | `decaf-angular-renderer` |
| `decaf-react-styling` | `SKILL.md` + `references/menu-theming.md` | `decaf-angular-styling` |
| `decaf-react-storybook` | `SKILL.md` + `references/{meta-pattern,template}.md` | `decaf-angular-storybook` |
| `decaf-react-testing` | `SKILL.md` | `decaf-angular-testing` |
| `decaf-react-route-access` | `SKILL.md` + `references/examples.md` | `decaf-angular-route-access` |
| `decaf-react-providers` | `SKILL.md` | `decaf-angular-providers` |
| `decaf-react-overrides` | `SKILL.md` | `decaf-angular-overrides` |
| `decaf-react-code-smells` | `SKILL.md` + `references/{card-surfaces,virtual-lists}.md` | `decaf-code-smells` (React-local copy; chosen over appending a React section because the Angular catalog is template/SCSS-centric) |
| `decaf-react-ui` (consumer-facing) | `skills/decaf-react-ui/`: `SKILL.md`, `guidelines.md`, `INDEX.md`, `api.json` (105 entries + `_meta`), `components/*.md` (93 guides), `blocks/` (7 React blocks + `block.md` + sample models/forms), `scripts/{build.mjs,check.mjs,guides.json}`, `evals/prompts.json`; symlink `workdocs/ai/skills/decaf-react-ui -> ../../../skills/decaf-react-ui` | `skills/decaf-angular-ui` |

`decaf-angular-consumer-migration` was skipped as instructed; `decaf-react/SKILL.md` states the gap.

`AGENTS.md` now carries the for-angular style skill section: documentation-leaves-with-the-component
rule, the mandatory project-local skill table (`decaf-react*`, `decaf-react-ui`,
`decaf-react-code-smells`), folder/directory-map rows, and the program-rules pointer to the React
skills.

## Verification

- `workdocs/ai/skills/decaf-react-component/SKILL.md`: keeps every token asserted by
  `tests/unit/lib-close.spec.ts` and `tests/unit/components/theme-contract.spec.tsx`; does not
  contain `RgxComponentRegistry`.
- `workdocs/ai/skills/decaf-react-route-access/SKILL.md`: contains every token asserted by
  `tests/unit/engine/contract/route-access-doc.spec.tsx`.
- Jest: `tests/unit/engine/contract/route-access-doc.spec.tsx`,
  `tests/unit/components/theme-contract.spec.tsx`, `tests/unit/lib-close.spec.ts` → PASS.
- `node skills/decaf-react-ui/scripts/build.mjs` → `api.json` (105 entries), `INDEX.md`, 93 guides.
- `node skills/decaf-react-ui/scripts/check.mjs --coverage` → `105 components covered` (pass).
- `node skills/decaf-react-ui/scripts/check.mjs skills/decaf-react-ui` and `.../blocks` → clean.
- `node skills/decaf-react-ui/scripts/check.mjs demo/pages` and `demo/pages demo/forms demo/layouts`
  → clean; whole `demo/` reports 2 real findings outside this task
  (`demo/models/DemoModel.ts:61`, `demo/models/UserModel.ts:35`: `collapsable` prop on
  `ngx-decaf-fieldset` not in the component API).

Baseline red already present in the checkout before this task (reported, not touched):
`tests/unit/docs-consistency.spec.ts` fails on the concurrent `ascii` package exports;
`check-program.mjs` reports files owned by 0 rows; `tsc` has errors in `src/ascii-kit`. Concurrent
session changes in `src/`, `demo/`, `package.json` are not part of this task.

## Gaps (for-angular feature with no for-react counterpart)

Registration and engine
- No `@Dynamic()` / `static ngxProviders` / `CPTKN` catalog: explicit
  `RgxRenderingEngine.registerComponent(tag, component, { kind, override? })`,
  `registerDefaultComponents()`, `register<Entry>Components()`.
- `provideDecafDynamicComponents(...)` registers nothing; it only sets the engine `LOADED` flag and
  returns the components.
- No `NgxRenderingEngine.environment`, `provideDecafEnvironment`, `DecafEnvConfig`, DI tokens
  (`CPTKN`, `ACCESS_RULES`, `DECAF_ENVIRONMENT`, `DECAF_MENU_CONFIG`,
  `DECAF_MODEL_TRANSACTION_HANDLER`), `injectProviders`, `attachHost`, `createHostComponent`; `window.ENV`
  is read only by `DecafLogo` (`logo`) and `RgxMenuService` (`app`).
- No `propsMapperFn` / `parseProps`; no `RenderSession.injector`, `componentRefs`, `subscriptions`,
  `track`/`untrack`, `addSubscription`/`addTeardown` (session exposes
  `mount/attach/destroyed/nodes/formGroup/globals`); no `DestroyRef` in handlers; no Angular
  signals / `ComponentRef` / `input.required()` (React: props, `IRgxNode` handle).
- No cached Ionic page render-hook behavior; no `window.ng.getComponent` probe in tests.

Providers and routes
- No `provideDecafRoutes`, `provideDecafMenu`, `provideDecafI18nConfig`, `provideDecafPageTransition`,
  `provideDecafAccessRules`, no `app.config.ts` and no per-route `providers` (React: `toReactRoutes`
  `pageComponent`, `DecafShell` props, `RgxI18nProvider`, `setupDecafIonic`, `RgxAccessRulesProvider`).
- No `src/app` reference app: the consumer reference in this repo is `demo/` (same relative layout).
- No `provideDecafMenu`: menu filtering goes through `DecafShell menuHandlers`,
  `ShellMenu.filterHandler` or `DecafMenu.filterHandler`/`refreshHandler`.

Access control
- No `*visibleWhen`: `DecafVisibleWhen` wrapper component; its access context has no route
  integration (`ctx.route` is `undefined`; `requires`/`operation` passed explicitly) and no automatic
  fallback to the active route's `requires`.
- Guard classes are instantiated with `new Guard()` per evaluation, without constructor arguments;
  `context.services` carries only translate/router/media/menu.
- `GuardOutcome` types only `Promise<boolean>` (string works at runtime via `await`, needs a cast).
- No `canMatch`-phase matching (guards run in the boundary before render); `canLoad`,
  `runGuardsAndResolvers`, `outlet`, `providers`, `matcher` are forwarded/ignored.
- Element-less parent routes (CRUD/group) mount no guard boundary: their own `canActivate`/
  `canDeactivate` do not run (use `canActivateChild` or inherited `canActivate`).
- `canDeactivate` runs on unmount after navigation; no `UrlTree`/`parseUrl`.
- `RgxRouteGuardBoundary` is internal, not exported; no `provideDecafAccessRules`.
- `@uiguard(undefined, ...)` writes no `uiguard`/`inheritKeys` metadata; reset needs a truthy config
  (`@uiguard({}, false)`).
- The React demo has no guard/filter/rules example; app guard files in the skill are illustrative.

Pages, renderer, forms
- No `DcfPageComponent`/`DcfShellComponent`/`NgxEventHandler`/`getNgxToast`/
  `getNgxModalCrudComponent`/`getNgxModalComponent`, no `modal.onDidDismiss()` (React callback props
  `onDidDismiss`/`onWillDismiss`), no `NgxEventHandler.submit` (React: `Repository` or
  `RgxTransactionHandler` via `provideDecafModelTransactionHandler`).
- No Angular page `*PageModel.ts` twin in the demo (Kanban/Scrum are page components); view `global`
  is not read by `useRgxPage` (use `props`); route `showMenu`/`showHeader` are not propagated by the
  library (demo uses `RouteSync`).
- Shared-session `definition` branch does not re-forward `operation`/`parentForm` into `renderNode`
  (session carries them); standalone definition uses the request branch.
- `RgxModelBuilder` preview renders definition JSON (`renderPreview(definition)`), not a
  renderer-backed preview (`onModelBuild` exposes the built model for `<DecafRenderer model={...} />`).
- No package entry `./builders` (`RgxModelBuilder` lives in the root entry).

Styling, Storybook, testing, docs
- Styling: no `DESIGN.md`, no `refs/`/Figma design source, no `tokens.spec.ts` equivalent, no
  `:host-context()` (use `.dcf-palette-dark` descendant).
- Storybook: no `getStoryMeta`/`darkStory`/`storySections`/`dcfFrame`/`src/stories` helpers, no
  `stories-contract.spec.ts`, no story generator npm script, no RAM seed `setup`, no global
  `ion-app` preview wrapper, no `provideGraphBackendMock`.
- Testing: no Vitest, no Angular TestBed, no shared test render helper / `provideTestEngine` (each
  spec builds its local render with `RgxServicesProvider` and `MemoryRouter`).
- Code smells: Angular-only S3 bracket-literal `[size]="sm"` and S5 `*dcfVirtualFor`; React
  `virtual-lists.md` documents the gap and the closest verified approach (`DecafList` paginated /
  infinite + `DecafPagination`). React smells S6–S14 were added.
- No `safeHtml` bypass (sanitized by design: `safeHtml`/`sanitizeHtmlContent`).
- No consumer-migration skill or migration docs.
- `grid` / `overlay-panel` folders have no README; `LOCALE_ROOT_TOKEN` / `I18N_CONFIG_TOKEN` are
  exported but not read by a React provider.

Consumer UI skill (`skills/decaf-react-ui/`)
- `package.json` has no `build:ui-skill`, `check:ui-skill`, `check:ui-blocks`, `test:ui-skill`
  scripts (cannot be edited here); commands run directly:
  `node skills/decaf-react-ui/scripts/build.mjs` and
  `node skills/decaf-react-ui/scripts/check.mjs <files-or-dirs>`. The generator lives under
  `skills/`, not `bin/`; API extraction is TS-AST based, not `@Component` metadata based.
- Angular-only tags with no React equivalent (responsive/two-column/three-column image variants,
  builder-dashboard, apex-*, graph-*) were skipped; `notFor` references to them were dropped.
- `ngx-decaf-dashboard` and `ngx-decaf-model-builder` have no component README in for-react:
  examples/metadata live in `scripts/guides.json`.
- No `Decaf*` wrapper for `IonAlert`; `DecafAlert` is an inline block.
- `DecafList` does not expose `handleFilter`/`handleSearch` or a query prop; the `list-with-filters`
  block uses `DecafFilter` + `load()` + `DecafList data/customSource` (gap documented in block.md).
- Demo files import from `../../src/lib` instead of `@decaf-ts/for-react`; the checker validates
  their JSX/decorators but only resolves library imports for the package specifier.
- 8 READMEs without a `tsx` example got one via `scripts/guides.json` overrides.

Follow-ups outside the allowed write scope
- `src/lib/engine/uidecorators/README.md` (concurrently moved to `src/lib/guards/README.md` while
  this task ran) still says "There is no `decaf-react-route-access` skill in this repository";
  now stale — remove or adjust in `src/`.
- `.gitignore` of for-react has no `/skills/` ignore rule (for-angular ignores its `/skills/` by
  owner decision). Decide whether `skills/decaf-react-ui` should be committed or ignored.
- Consider adding the four `*-ui-skill` npm scripts and a `bin/` generator if the owner wants the
  Angular packaging parity.
- Concurrent checkout baseline failures listed under Verification need owner tickets.

STATUS: DONE

## RUN2 — review fixes

Review: `workdocs/ai/specs/react-skills/REVIEW.md` (state includes commit `9ac109f` and the
concurrent ascii/math work). All findings fixed inside the skills; nothing committed.

- **F1** — every `src/lib/engine/uidecorators/*` citation replaced: README → `src/lib/guards/README.md`;
  decorators/readers → `@decaf-ts/ui-decorators` re-exported by `src/lib/engine/index.ts`;
  `UiGuardFunction`/`UiGuardClass` → `src/lib/guards/RgxGuard.ts`. Files: `decaf-react`,
  `decaf-react-overrides`, `decaf-react-pages` (+ `page-types.md`), `decaf-react-renderer`
  (`decorators-engine-contract.md`, `model-decorators.md`), `decaf-react-route-access`
  (+ `examples.md`).
- **F2** — entry skill sibling table now maps each existing skill to "Apply / Ignore" (same shape as
  `decaf-angular`), including `decaf-react-code-smells`; consumer-migration stays the only `gap`.
  Removed the "no React skill / sibling skills do not exist" claims from `library-gaps.md`,
  `theming.md`, `components.md`, `decaf-react-renderer`, `decaf-react-route-access` and the
  `decaf-react-component` gap bullet (now: generator/checker exist, npm scripts are the gap).
- **F3** — `diagrams` is now documented as import-only (`GraphRenderer`,
  `GraphWorkflowDocumentStore`; no `registerDiagramsComponents`, no engine tag) in
  `decaf-react-component` and `decaf-react/references/components.md`; the universal
  "every entry exports `register<Entry>Components()`" rule names the import-only exceptions.
- **F4** — `blocks/` (7) and `evals/prompts.json` no longer called empty; `--dcf-menu-muted`
  removed from the menu token list; `guidelines.md` catalog path corrected to `public/i18n/en.json`;
  `decaf-react-testing` theme-parity locations corrected to `tests/unit/components/*-theme-parity.spec.ts*`
  and `tests/unit/*-theme-parity.spec.ts*`.
- **F5** — `decaf-react-component` restored the add/remove focus row (polite live region), the
  shared-union widening rule, and the full field clear-button strip details (full-height strip,
  1px divider, conditional `pl`).
- **F6** — concurrent changes reflected: `ascii` / `ascii-core` / `ascii-kit` entries,
  `registerAsciiComponents` (`ngx-decaf-ascii`, `ngx-decaf-ascii-banner`) in the entry lists and
  register lists (`decaf-react-component`, `decaf-react-pages`, `decaf-react-providers`,
  `decaf-react/references/{components,bootstrap}.md`); `bootstrap.md` order now matches
  `demo/main.tsx` (including `registerMathComponents()`); `route-views-and-handlers.md` notes the
  math demo route is a model route (`demo/models/MathPageModel.ts`, `demo/handlers/MathHandler.ts`).

Verification (run2):
- `node skills/decaf-react-ui/scripts/build.mjs` → 105 entries, 93 guides (includes `ascii`,
  `ascii-banner` guides); `check.mjs --coverage` → 105 components covered; `check.mjs
  skills/decaf-react-ui` and `.../blocks` → clean.
- Jest: `route-access-doc.spec.tsx`, `theme-contract.spec.tsx`, `lib-close.spec.ts`,
  `docs-consistency.spec.ts` → 4 suites, 24 tests PASS.
- Required token greps in `decaf-react-component/SKILL.md` (incl. `RgxComponentRegistry` = 0) and
  `decaf-react-route-access/SKILL.md` → all present.
- Stale-reference grep over the skills (`uidecorators`, `no React skill exists`, `No React sibling`,
  `blocks/ ... empty`, `--dcf-menu-muted`, `demo/public/i18n`, `tests/unit/theme`, `all demo pages
  are component routes`) → no remaining hits (only the `uidecorators-package-adoption-contract`
  spec filename).

RUN2: DONE
