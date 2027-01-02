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
- **Approval.** On 2026-12-28 the owner approved all remaining row plans in advance. Each row still writes plan.md and checks.md, then builds and verifies without waiting. A choice that changes scope, public API or behaviour and is not already decided is still asked.

## Rows - `src/lib`

| Row | Area | Delivers | Removes | Contract specs closed | Depends on | Status |
| --- | --- | --- | --- | --- | --- | --- |
| R00 | `repository-guidance` | `AGENTS.md`: folders, commands, gates, commit format, and a pointer to POLICY.md and the for-angular skills (AD-013) | - | - | - | done a985cd3 |
| R01 | `engine-core` | decoration readers and selection statics, registry, pure render tree, session, node handle, handler and event resolution, visibility, React binding, `src/lib/shared` | nothing (additive) | `ui-decorators`, `ui-decorators-fields`, `ui-decorators-modes`, `ui-decorators-child-instance`, `engine-selection`, `model-support`, `node-change-dispatch`, `base-directive-findelement`, `operation-visibility` | R00 | done e2fdafa |
| R02 | `services-i18n-storage` | media (scheme, `dcf-palette-dark`), menu, router and translate services, whole catalogs, pipes, storage, rest of the shared helpers, `useRgxBase` | `utils/window.ts` | - | R01 | done 5c94ed3 |
| R03 | `forms` | form store owned by the session, validators, control kinds, `useRgxForm`, `useRgxField`, `useRgxSelectorField`, `useRgxParent` | nothing; the static form registry stays beside the new store until R13 | `form-display-elements`, `read-delete-no-form-group` | R01, R02 | done 5ef2421 |
| R04 | `data-and-transactions` | repository, model and list hooks, event handler base, transaction pipeline, adapters, providers, service and repository injection as hooks | `RgxRepositoryDirective`, no-op `Dynamic`, `DecafAxiosHttpAdapter` | - | R03 | done d81d383 |
| R05 | `styling-foundation` | Ionic base (`@ionic/react` and `@ionic/react-router` `>=9.1`, React Router `>=7.15 <8`, all required peers; `setupIonicReact`, core CSS and the for-angular Ionic overrides), Tailwind 4 theme and tokens, dark variant, compiled `styles.css`, a script that reports drift between the copied themes and for-angular, icons sprite, `expectThemeOverrideRendered` for React, Storybook | nothing yet; each component deletes its own CSS | - | R02 | done a2a1e78 |
| R06 | `primitives` | button, icon, badge, spinner, loading, progress, text, link, logo, `useRgxSvg`. The button is the pattern every later component copies. Also the React peers at `>=19` and the skill `workdocs/ai/skills/decaf-react-component`, written from the finished button | `RgxSvgDirective` | - | R05 | done f0cbb3d |
| R07 | `surfaces` | card and its four parts, container, alert, empty state, image and its four grids | old markup of card, container, empty state | - | R06 | done 3b93ef6 |
| R08 | `layout-and-positioning` | layout, grid, flex, col, `useRgxGrid`, overlay panel, tooltip, visible-when, dropdown and item, tab | old tooltip and layout markup; the new layout still accepts legacy `childrenDefinitions` until R13 | - | R06 | done 852a2ba |
| R09 | `overlays` | modal, modal confirm, offcanvas, toast, spinner and toast services, engine `getModal` / `getToast` / `getSpinner` | `presentModalBridge` in the engine; modal content renders through `RgxComponentRenderer` until R13 | - | R07, R08 | done 7e16597 |
| R10 | `form-elements-text` | label, field error, input, password, text area, pin, checkbox, radio, range | - | - | R03, R09 | done 3b2797e |
| R11 | `form-elements-pickers` | select, multi select, multi input, date picker, time picker, file input, folder input | - | - | R10 | done 7507e58 |
| R12 | `renderer` | `DecafRenderer` (`ngx-decaf-renderer`) and `useRgxRenderable`: model, tag and definition sources, record refresh, session ownership; proven with fixture components | nothing; the old renderers feed the old CRUD form until R13 | `renderer-update-read`, `render-hook` | R04, R06 | done ab18c18 |
| R13 | `crud` | crud field, crud form, section, fieldset, crud wizard, add properties, file upload | `RgxSteppedForm`, `RgxComponentRenderer`, `RgxModelRenderer` (also used by the charts, the dashboard, the agent settings drawer and the demo), the legacy engine path and the static form registry | `child-model`, `crud-form-read-hook`, `multiple-fieldset-nesting`, `root-tag` | R11, R12 | done e199c17 |
| R14 | `lists-and-tables` | list, list item, table, editable table, pagination, searchbar, filter | old versions | `list-model-handlers`, `list-row-mapper` | R13 | done e199c17 |
| R15 | `routes-page-shell` | route decorators, `toReactRoutes` on `IonReactRouter` and `IonRouterOutlet`, `RgxGuard`, page, header, shell, menu, imenu, menu list, language and theme toggles, not found | - | `crud-route`, `page-component-selection`, `route-data-precedence`, `route-handlers`, `views-route`, `route-access-doc` | R14 | done e199c17 |
| R16 | `lib-close` | final barrels, `registerDefaultComponents`, surface spec, `workdocs/5-HowToUse.md`, scan for leftovers of the old pattern | the seven `Rgx*Directive` classes with `RgxEventEmitter` (one inheritance chain, extended by no component), `DynamicModule`, any remaining old file or CSS in `src/lib` | - | R15 | done e199c17 |

## Rows - other folders of `src`

| Row | Area | Delivers | Removes | Depends on | Status |
| --- | --- | --- | --- | --- | --- |
| R17 | `agent-removal` | nothing | `src/agent` (47 components), `./agent` and `./agent/styles.css` exports, its block in `scripts/bundle-styles.mjs`, `demo/pages/AgentPage.tsx` with its route, menu item and CSS import, `tests/integration/agent`, `tests/playwright/agent-*.spec.ts`, its README sections. Dependencies used only there: `ai`, `@ai-sdk/react`, `zustand`, `zod` (the row re-checks each before removing it) | R16 | done e199c17 |
| R18 | `builders` | new entry `./builders`: model builder (`DecafModelBuilder`, theme, helpers, stories) ported in RUN2; dashboard builder and its catalog service still pending | `RgxDashboard` and legacy `RgxModelBuilder` stay in `src/lib` until the dashboard/gridstack decision (legacy kept as deprecated root compatibility surface) | R16 | partial - owner reversed for model builder (RUN2); dashboard blocked on gridstack owner decision |
| R19 | `barcode` | barcode | - | R16 | done e199c17 |
| R20 | `math` | math input, virtual keyboard | - | R16 | done e199c17 |
| R21 | `code-editor` | code editor | - | R16 | done e199c17 |
| R22 | `charts-echarts` | chart base, bar, line, pie, scatter, curve editor, presets, sanitize | - | R16 | done e199c17 |
| R23 | `charts-apex` | new family: apex base and nine charts | - | R22 | done e199c17 |
| R24 | `calendar` | calendar | - | R16 | done e199c17 |
| R25 | `cron` | cron builder, cron selector field, without Ionic as in for-angular | `CronSelector`, the Ionic controls of the current cron components | R16 | done e199c17 |
| R26 | `kanban` | board, column, card, render props | - | R16 | done e199c17 |
| R27 | `scrum` | backlog, sprint board, sprint selector | - | R26 | done e199c17 |
| R28 | `gantt` | gantt, task detail handler and model, render props | - | R16 | done e199c17 |
| R29 | `storyboard` | tutorial, engine, serialization | - | R16 | done e199c17 |
| R30 | `camera` | new entry `./camera` | - | R16 | done e199c17 |
| R31 | `scanner` | new entry `./scanner` | - | R16 | done e199c17 |
| R32 | `terminal` | new entry `./terminal`: approval, emulator, question, surface | - | R16 | done e199c17 |
| R33 | `demo-and-release-close` | demo rebuilt on the new shell and routes, docs, clean-consumer check, archive of the program | old demo layouts and pages | every other row | done e199c17 |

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

## Answers of the owner

All questions of this program were answered on 2026-12-28. The decisions are in `workdocs/ai/specs/STATE.md`.

| Id | Answer | Decision | Rows |
| --- | --- | --- | --- |
| Q1 | Handlers receive the plain node handle | AD-004 | R01 |
| Q2 | `Rgx` prefix without aliases; tags stay `ngx-decaf-*` | AD-005 | R01, every component row |
| Q3 | Themes and tokens are copied from for-angular | AD-006 | R05 |
| Q4 | Ionic 9.1 or later in `src/lib`, where for-angular uses it (changed the same day; the first answer was no Ionic) | AD-014, replaces AD-007 | R05, R07, R09, R11, R13, R14, R15 |
| Q5 | Storybook, one story per component | AD-008 | R05 |
| Q6 | React 19 is required | AD-009 | R06 |
| Q7 | The graph editor is out | AD-010 | none |
| Q8 | `./agent` is deleted | AD-011 | R17 |
| Q9 | The adapter goes, the `ModelBuilder` re-export stays | AD-012 | R04, R16 |
| Q10 | `AGENTS.md` and a React component skill | AD-013 | R00, R06 |

The plan of R01 was approved on the same day; its `checks.md` is written and the build has not started.

## Out of the program

`src/diagrams` is the graph editor and nothing else, so the whole folder, the `./diagrams` export and their specs stay as they
are (AD-010, W8). The only part of the for-angular `src/diagrams` that is not the editor is the helper
`structured-output.ts`. In for-react the model builder imports it, so it goes with the model builder in R18.

R18 (`builders`) was excluded from the program by owner decision. In RUN2 (2026-12-31) the owner reversed that
decision for the model builder only: `src/builders/**` now ships the `./builders` entry exporting `DecafModelBuilder`
(`./builders` is exported, with `registerBuilderComponents()`), and the legacy `RgxModelBuilder` remains in `src/lib` as a
deprecated root compatibility surface (`src/lib/components/model-builder/RgxModelBuilder.tsx`, root export and default
`ngx-decaf-model-builder` registration kept). The dashboard builder (`src/builders/dashboard`) and its demo page migration
stay deferred and blocked until the owner decides on installing `gridstack`. The for-angular page-feature ports (`access`,
`feature-flags`, `form-elements`, `handler-forms`, `user-request`, `model/:modelName`, `layout-replica`, `category`,
`ram/seed.ts`, `handlers/**`, `graph`/`diagrams` pages and the menu footer component) are deferred by owner decision.
