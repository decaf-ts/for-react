# Baseline gates - R15 routes-page-shell

- Base commit: `d42839210fd30e6b0f590e90489b445699e421cd` (`DECAF-895: docs(handoff): hand off the for-react rewrite
  before R13 run A`, branch `DECAF-895_newForReact`).
- Working tree: carries the approved R13 `crud` and R14 `lists-and-tables` implementations (uncommitted) - preserved
  as-is, not committed and not altered by this planning run.
- Run from `/home/demerson/development/pdm/decaf/decaf-ts/for-react`, 2026-12-30, one heavy command at a time.
- Code index: no Graphify index (`graphify-out/` absent) and no CodeGraph index (`.codegraph/` absent; codegraph
  answered `not indexed` for this project). Mapping used the source and the for-angular reference tree.
- Reference: for-angular `DECAF-26_newForAngular` HEAD `ab55080e20c4d7f6cafb6a4b9f08eed4295772b6` (read-only; the
  branch moved from the roadmap's `b618a724` with only `menu`/`imenu` READMEs, `menu/theme.ts` and
  `menu.component.spec.ts` changed on the R15 paths - `evidence/reference-delta.md`).

| Gate | Command | Result |
| --- | --- | --- |
| Lint | `npm run lint` | exit 0, clean |
| Type-check | `npx tsc --noEmit -p tsconfig.json` | exit 0, no output |
| Scoped Jest (R15 area) | `NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/engine/contract tests/unit/components/renderer.spec.tsx tests/unit/components/renderer-contract.spec.tsx tests/unit/surface.spec.ts tests/unit/rendering.spec.tsx tests/unit/services` | exit 0, `Test Suites: 29 passed, 29 total`, `Tests: 259 passed, 259 total`, 13.79 s |
| All Jest tests | `npm run test:all` | exit 0, `Test Suites: 294 passed, 294 total`, `Tests: 3693 passed, 3693 total`, 201.662 s |
| Circular dependencies | `npm run test:circular` | exit 0, `no circular dependency was found in your project.` |
| Program gate | `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | exit 0, `ok: 34 rows, 357 for-angular sources, 25 contracts` |

Build-only gates (`npm run build:prod && npm run test:lib`, `npm run build-storybook`, `npm run build:demo`) were not
re-run by the planner because they write generated output (`lib/`, `storybook-static/`, `dist-demo/`, refreshed
`src/assets/core.css`) and this run may write only inside
`workdocs/ai/specs/features/routes-page-shell/`. The R14 completion report
(`../lists-and-tables/REPORT.md`) records all three green on this same working tree: `test:lib OK — 13 esm, 12 cjs
and 50 declared targets verified`, `Storybook build completed successfully`, then `npm run build:demo` `✓ built in
31.21s`.

No gate is red before the change.

Existing behaviour the row touches (included in the full run, all green):

- R04 engine and hooks reused by the row: `src/lib/engine/RgxRenderingEngine.tsx` (`modelSupport` at `:118`,
  `getDecoratedOperation` at `:88`, `modelNameOf` at `:105`, `resolveOperation` at `:138`, `resolveModelComponent`
  at `:218`), `src/lib/engine/decorators.ts:38` (`isModelLoader`), `src/lib/engine/decoration-readers.ts`
  (`uiModelOf`, `uiListModelOf`, `uiPropertiesOf`, `uiDecorationOf`), `src/lib/hooks/useRgxModel.ts:91`,
  `src/lib/hooks/useRgxRenderable.ts:121`, `src/lib/engine/providers.tsx`
- R02 services reused by the row: `src/lib/services/RgxMenuService.ts` (`setPageTitle` `:200`, `persistMenuState`
  `:267`, `applyChosenMenuState` `:289`, `setRouteSnapshot` `:320`, `register` `:385`, `unregister` `:398`,
  `toggle` `:411`), `src/lib/services/RgxMediaService.ts` (`toggleDarkMode` `:340`), `src/lib/services/RgxTranslateService.ts`
  (`use` `:173`), `src/lib/services/RgxRouterService.ts` (`navigate`, `backToLastPage`), `src/lib/services/RgxContext.tsx`
  (`RgxServicesProvider`, `useRgxBase`), `src/lib/storage/RgxStorage.ts`, `src/lib/utils/constants.ts:162`
  (`DCF_LANG_STORAGE_KEY`)
- R12 renderer and R14 lists/CRUD kit the page and routes compose: `src/lib/components/renderer/DecafRenderer.tsx:97`,
  `DecafList`, `DecafCrudForm`, `DecafCrudField`, `DecafFieldset`, `DecafTable`, `DecafSearchbar`, `DecafButton`,
  `DecafIcon`, `DecafDropdown`, `DecafDropdownItem`, `DecafContainer`, `DecafCard`, `DecafCardTitle`, `DecafLogo`
- i18n catalogs already carry `component.{menu,lang_toggle,theme_toggle,crud_form}`, `menu.*` and `notFound.*` in
  `src/lib/i18n/data/en.json` and `pt.json` (R02 copied the for-angular catalogs whole; the R15 reference adds no
  new key)
- legacy files the row leaves untouched until R16: `src/lib/engine/RgxPageDirective.ts`,
  `src/lib/engine/RgxModelPageDirective.ts` (R16 removes the seven legacy `Rgx*Directive` classes)
- guards that will be updated in the integration slice: `tests/unit/surface.spec.ts`, `tests/unit/rendering.spec.tsx`,
  `tests/unit/components/theme-contract.spec.tsx`, `tests/unit/components/layout-contract.spec.tsx`
- POLICY S2 specs: `security-f2-html-sinks`, `security-f3-url-allowlist`, `barcode-sink-gate`,
  `fa1-empty-state-xss`, `fa2-svg-sanitizer` (all included in the full run)
- installed routing peers: `@ionic/react` 9.1.2, `@ionic/react-router` 9.1.2, `react-router` 7.18.6,
  `react-router-dom` 7.18.6 (R05 peers already declared in `package.json`)
