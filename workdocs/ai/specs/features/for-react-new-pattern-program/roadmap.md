# for-react new pattern - roadmap

Rewrites `@decaf-ts/for-react` to the current pattern of `@decaf-ts/for-angular`. Rules: [POLICY.md](POLICY.md). Every
component, directive, service and module with its action: [inventory.md](inventory.md). File ownership: [scopes.json](scopes.json).

- **Starting point.** for-react `9b91152` (`master`), branch `DECAF-895_newForReact`. It holds a full port of an older
  for-angular, made on 2026-11-19: 12 entries and 22 components in `src/lib`. Tags and much of the pure TypeScript match;
  engine, theming, routes, form elements and shell do not.
- **Reference.** for-angular `b618a724` (`DECAF-26_newForAngular`). It is a moving branch: the planner of each row compares the
  row's reference paths with this commit, updates the inventory, and records the new commit in the row's plan.
- **Status.** `pending`, `planned <spec>`, `in progress <spec>`, `done <commit>`. The planner takes the first `pending` row whose
  dependencies are `done`.

## Rows - `src/lib`

| Row | Area | Delivers | Removes | Contract specs closed | Depends on | Status |
| --- | --- | --- | --- | --- | --- | --- |
| R01 | `engine-core` | decoration readers and selection statics, registry, pure render tree, session, node handle, handler and event resolution, visibility, React binding, `src/lib/shared` | nothing (additive) | `ui-decorators`, `ui-decorators-fields`, `ui-decorators-modes`, `ui-decorators-child-instance`, `engine-selection`, `model-support`, `node-change-dispatch`, `base-directive-findelement`, `operation-visibility` | Q1, Q2 | planned react-engine-core |
| R02 | `services-i18n-storage` | media (scheme, `dcf-palette-dark`), menu, router and translate services, whole catalogs, pipes, storage, rest of the shared helpers, `useRgxBase` | `utils/window.ts` | - | R01 | pending |
| R03 | `forms` | form store owned by the session, validators, control kinds, `useRgxForm`, `useRgxField`, `useRgxSelectorField`, `useRgxParent` | nothing; the static form registry stays beside the new store until R13 | `form-display-elements`, `read-delete-no-form-group` | R01, R02 | pending |
| R04 | `data-and-transactions` | repository, model and list hooks, event handler base, transaction pipeline, adapters, providers, service and repository injection as hooks | `RgxRepositoryDirective`, no-op `Dynamic`, `DecafAxiosHttpAdapter` (Q9) | - | R03, Q9 | pending |
| R05 | `styling-foundation` | Tailwind 4 theme and tokens, dark variant, compiled `styles.css`, icons sprite, `expectThemeOverrideRendered` for React, Storybook | nothing yet; each component deletes its own CSS | - | R02, Q3, Q4, Q5 | pending |
| R06 | `primitives` | button, icon, badge, spinner, loading, progress, text, link, logo, `useRgxSvg`. The button is the pattern every later component copies | `RgxSvgDirective` | - | R05, Q6 | pending |
| R07 | `surfaces` | card and its four parts, container, alert, empty state, image and its four grids | old markup of card, container, empty state | - | R06 | pending |
| R08 | `layout-and-positioning` | layout, grid, flex, col, `useRgxGrid`, overlay panel, tooltip, visible-when, dropdown and item, tab | old tooltip and layout markup; the new layout still accepts legacy `childrenDefinitions` until R13 | - | R06 | pending |
| R09 | `overlays` | modal, modal confirm, offcanvas, toast, spinner and toast services, engine `getModal` / `getToast` / `getSpinner` | `presentModalBridge` in the engine; modal content renders through `RgxComponentRenderer` until R13 | - | R07, R08 | pending |
| R10 | `form-elements-text` | label, field error, input, password, text area, pin, checkbox, radio, range | - | - | R03, R09 | pending |
| R11 | `form-elements-pickers` | select, multi select, multi input, date picker, time picker, file input, folder input | - | - | R10 | pending |
| R12 | `renderer` | `RgxRenderer` (`ngx-decaf-renderer`) and `useRgxRenderable`: model, tag and definition sources, record refresh, session ownership; proven with fixture components | nothing; the old renderers feed the old CRUD form until R13 | `renderer-update-read`, `render-hook` | R04, R06 | pending |
| R13 | `crud` | crud field, crud form, section, fieldset, crud wizard, add properties, file upload | `RgxSteppedForm`, `RgxComponentRenderer`, `RgxModelRenderer` (also used by the charts, the dashboard, the agent settings drawer and the demo), the legacy engine path and the static form registry | `child-model`, `crud-form-read-hook`, `multiple-fieldset-nesting`, `root-tag` | R11, R12 | pending |
| R14 | `lists-and-tables` | list, list item, table, editable table, pagination, searchbar, filter | old versions | `list-model-handlers`, `list-row-mapper` | R13 | pending |
| R15 | `routes-page-shell` | route decorators, `toReactRoutes`, `RgxGuard`, page, header, shell, menu, imenu, menu list, language and theme toggles, not found | - | `crud-route`, `page-component-selection`, `route-data-precedence`, `route-handlers`, `views-route`, `route-access-doc` | R14 | pending |
| R16 | `lib-close` | final barrels, `registerDefaultComponents`, surface spec, `workdocs/5-HowToUse.md`, scan for leftovers of the old pattern | the seven `Rgx*Directive` classes with `RgxEventEmitter` (one inheritance chain, extended by no component), `DynamicModule`, any remaining old file or CSS in `src/lib` | - | R15, Q9 | pending |

## Rows - other folders of `src`

| Row | Area | Delivers | Removes | Depends on | Status |
| --- | --- | --- | --- | --- | --- |
| R17 | `agent-removal` | nothing | `src/agent` (47 components), `./agent` and `./agent/styles.css` exports, its block in `scripts/bundle-styles.mjs`, `demo/pages/AgentPage.tsx` with its route, menu item and CSS import, `tests/integration/agent`, `tests/playwright/agent-*.spec.ts`, its README sections. Dependencies used only there: `ai`, `@ai-sdk/react`, `zustand`, `zod` (the row re-checks each before removing it) | R16, Q8 | pending |
| R18 | `builders` | new entry `./builders`: dashboard builder and its catalog service, model builder | `RgxDashboard` and `RgxModelBuilder` from `src/lib` | R16 | pending |
| R19 | `barcode` | barcode | - | R16 | pending |
| R20 | `math` | math input, virtual keyboard | - | R16 | pending |
| R21 | `code-editor` | code editor | - | R16 | pending |
| R22 | `charts-echarts` | chart base, bar, line, pie, scatter, curve editor, presets, sanitize | - | R16 | pending |
| R23 | `charts-apex` | new family: apex base and nine charts | - | R22 | pending |
| R24 | `calendar` | calendar | - | R16 | pending |
| R25 | `cron` | cron builder, cron selector field | `CronSelector` | R16 | pending |
| R26 | `kanban` | board, column, card, render props | - | R16 | pending |
| R27 | `scrum` | backlog, sprint board, sprint selector | - | R26 | pending |
| R28 | `gantt` | gantt, task detail handler and model, render props | - | R16 | pending |
| R29 | `storyboard` | tutorial, engine, serialization | - | R16 | pending |
| R30 | `camera` | new entry `./camera` | - | R16 | pending |
| R31 | `scanner` | new entry `./scanner` | - | R16 | pending |
| R32 | `terminal` | new entry `./terminal`: approval, emulator, question, surface | - | R16 | pending |
| R33 | `diagrams-data` | capabilities, catalog, document, execution, runs, services, validation, n8n import, templates | `modelBuilderStructuredDefinitionOf` moves here from `src/lib/utils` | R18, R21, Q7 | pending |
| R34 | `diagrams-ui` | graph editor components, parameter renderers, design tokens | `diagrams.css` rules replaced by themes | R33 | pending |
| R35 | `demo-and-release-close` | demo rebuilt on the new shell and routes, docs, clean-consumer check, archive of the program | old demo layouts and pages | every other row | pending |

All 25 contract specs of for-angular are closed by exactly one row. Two files have a part that waits for a later row: the route
case of `model-support` ("expands list-only models to CRUD routes") is added by R15, and the enabling and disabling of the
sibling's form control in `node-change-dispatch` is added by R03. R01 ports the rest of both.

## Engine adaptation by row

| Topic | Today in for-react | What changes | Behaviour defined by | Row |
| --- | --- | --- | --- | --- |
| Decorator metadata | `toFieldDefinition` only; no `modelSupport`, `resolveOperation`, `toItemDefinition` or `resolveModelComponent` | the for-angular statics become the only readers | `ui-decorators*`, `engine-selection`, `model-support` | R01 |
| Dynamic registry | silent overwrite; an unknown tag only warns and renders `null` | duplicate and unknown tags throw; `kind` separates field from display | `NgxRenderingEngine.spec.ts`, `form-display-elements` | R01, R03 |
| Renderer | registers controls and creates random ids during render | pure tree, session mounted in an effect, one renderer component | `render-hook`, `renderer-update-read`, `child-model` | R01, R12, R13 |
| Forms | static registry `RgxFormService.get(id)`; a form for every operation | the session owns the store; none in READ and DELETE | `read-delete-no-form-group`, `form-display-elements`, `multiple-fieldset-nesting` | R03, R13 |
| Handlers and events | not resolved: `@uihandlers` and `@uion*` have no effect | resolved once by the engine and bound to the node; `submit` belongs to the root and the transaction handler | `render-hook`, `node-change-dispatch`, `list-model-handlers`, `route-handlers` | R01, R04, R13-R15 |
| Theming | one CSS file per component, no `theme.ts` | `theme.ts`, `mergeTheme`, Tailwind 4 tokens | `theme-contract.spec.ts`, `theme-testing.ts` | R05, then each component |
| i18n | own catalogs of about 400 lines | the for-angular catalogs and keys | `src/lib/i18n` specs | R02 |
| Dark mode | class `has-dark-mode` set by `provideDecafDarkMode` | media service toggles `dcf-palette-dark`; components read it through a hook | `media.service.spec.ts` | R02, R05 |
| Routes and access | hand-written demo routes | route decorators and `toReactRoutes` | `views-route`, `crud-route`, `route-data-precedence`, `route-access-doc` | R15 |

## Open questions for the owner

| Id | Question | Recommendation | Blocks |
| --- | --- | --- | --- |
| Q1 | A React function component has no instance, but for-angular handlers receive and change one (`this`, `component.value.set(...)`). Do handlers receive the node handle `IRgxNode` (`node.props.value`, `node.setInput('value', x)`), or an object that imitates Angular signals (`node.value()`, `node.value.set(x)`)? | The plain handle. Handler classes already import framework types, so imitation would save little and would hide how React updates | R01 |
| Q2 | Names: `Rgx` prefix for every component, entries included, with no `*Component` or unprefixed alias, and tags kept as `ngx-decaf-*`? | Yes to both. The tags are written in the models, so one model works in both libraries | R01 |
| Q3 | Tailwind 4 and `theme.ts`: copy the themes and tokens from for-angular, or publish them in a shared package such as `@decaf-ts/styles`? (left open to you in the analysis of 2026-09-24) | Copy now, with a script that reports drift; extract a package when both copies have stayed equal for some rows | R05 |
| Q4 | for-angular uses Ionic in lists, selects, modals, menu and shell. Use `@ionic/react` in the main library, or native and top-layer elements? | No Ionic in `src/lib`. Ionic React works with React Router 7 only from 9.1, and the lockfile has 9.0.12; today only the cron entry uses it | R05 |
| Q5 | Add Storybook (`@storybook/react-vite` 10) with one story per component? | Yes; it accepts the installed Vite 7 and React 19 and replaces most demo pages | R05 |
| Q6 | Raise the React peer from `>=18` to `>=19`? | Yes: `ref` is a normal prop in 19, so no `forwardRef`; the package is at 0.0.1 | R06 |
| Q7 | The graph editor stayed out of the for-angular port program ("nao inclui graph!"). Is it in this one? | Yes, last: bring it to the same features and tokens as for-angular, without forcing the component contract on it | R33 |
| Q8 | `./agent` leaves for-react because for-angular moved it to the harness. Delete it, or does the harness take the React version first? | Delete in R17; the code stays in git history at `9b91152` | R17 |
| Q9 | Two exports are not components and have no counterpart: `DecafAxiosHttpAdapter` and the re-export of `ModelBuilder` / `AttributeBuilder`. Keep them? | Remove the adapter; keep the re-export, which was added on purpose in November | R04, R16 |
| Q10 | for-react has no `AGENTS.md` and no skills. Create an `AGENTS.md` now and a `decaf-react-component` skill after R06? | Yes; until then POLICY.md is the rule | open |
