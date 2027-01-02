# Reference inventory — `../for-angular` HEAD `8f89cebb` (read-only)

Reference is read-only: `ng serve` would write `.angular/cache`/dist outside this working folder,
so it is not booted. Proof for reference appearance comes from source + compiled CSS + the
existing Playwright/reference tests; proof for for-react comes from built/dev screenshots.

## Routes in `../for-angular/src/app/AppRoutes.ts` (57 path entries)

- `''` → redirect `login` (`:42-43`)
- `login`, `login` → `LogInLayout` + `LoginPage` (`:45-68`)
- `login-form` (`:71-78`)
- `dashboard` → `DashboardLayout`, `page.card: 'blank'`, title `menu.dashboard` (`:69-77`; note order in file)
- group `features` (`:79-233`): `scrum`, `kanban`, `math`, `storyboard`, `barcode-model`, `gantt`, `calendar`, `charts`, `code-editor`, `graph`, `diagrams`, `graph/create`, `graph/read/:workflowId`, `graph/update/:workflowId`, `workflows`, `workflows/:workflowId/runs`, `workflows/:workflowId`, `cron-selector`, `medication-schedule`, `steps-form`, `user-request`, `feature-flags`, `form-elements`
- top-level `graph` (`:223-233`)
- group `builders` (`:244-267`): `dashboard` (`DashboardBuilder`), `model` (`ModelBuilder`)
- group `demos` (`:269-334`): `categories`, `categoriesLazy`, `listOnly`, `fieldset`, `overrides`, `fieldsetCrud`, `noOperation`, `handlerForms`
- group `layouts` (`:336-356`): `grid`, `flex`
- group `handlers` (`:358-397`): `classes`, `property`, `route`, `children`, `visibility`
- group `access` (`:399-405`): `access`
- `model/:modelName`, `model/:modelName/:operation`, `model/:modelName/:operation/:modelId` (`:410-426`)
- `**` → `NotFound`

Menu: `src/app/app.config.ts:71` `provideDecafMenu({ handlers: { filter: appMenuFilter }, footer: AppMenuFooterComponent })`.

## for-react routes (`demo/AppRoutes.ts`, 22)

`''` (dashboard), `crud`, `fieldset`, `steps-form`, `model`, `list-model`, `model-builder`,
`dashboard-builder`, `components`, `code-editor`, `barcode`, `math`, `cron`, `gantt`, `calendar`,
`kanban`, `scrum`, `storyboard`, `charts`, `login` (no menu/header), `home` (redirect `/`), `**`.

## Mapping of existing pages

| Reference route | for-react route | Notes |
| --- | --- | --- |
| `login` | `login` | page frame parity S2 |
| `dashboard` | `''` and new `/dashboard` | move root → login redirect (flagged decision) |
| `features/steps-form` | `steps-form` | engine crash fix S3 |
| `demos/fieldset` | `fieldset` | |
| `demos/listOnly` + `model/:modelName` list view | `list-model` + `model` | list-model needs `ion-content` |
| `features/charts` | `charts` | page frame only |
| `features/calendar` | `calendar` | |
| `features/gantt` | `gantt` | |
| `features/code-editor` | `code-editor` | |
| `features/scrum`, `features/kanban`, `features/math`, `features/storyboard` | `scrum`, `kanban`, `math`, `storyboard` | |
| `features/barcode-model` | `barcode` | |
| builder routes | `dashboard-builder`, `model-builder` | |
| demo component gallery | `components` | no direct reference route (skip content change) |
| `features/cron-selector` | `cron` | only if page exists (it does); frame only |

## Deferred routes/pages (out of scope, not ported in this lane)

`login-form`, `features/{graph,diagrams,graph/create,graph/read/:workflowId,graph/update/:workflowId,workflows,workflows/:workflowId/runs,workflows/:workflowId,cron-selector,medication-schedule,user-request,feature-flags,form-elements}`, topology `graph`, `builders/*` renames, `demos/{categories,categoriesLazy,listOnly,overrides,fieldsetCrud,noOperation,handlerForms}`, `layouts/{grid,flex}` + `ProductLayout`/`ProductGridLayout`/`SideLayout`/`layout-replica`, `handlers/{classes,property,route,children,visibility}`, `access`, `model/:modelName/:operation/:modelId` parameterized model route, `Alfred` models.

## Assets and i18n delta

- `public/assets/images/decaf-logo-icon.svg` missing (reference `src/assets/images/decaf-logo-icon.svg`).
- Reference favicons `src/assets/icon/favicon.{svg,png}`; for-react has `public/assets/images/favicon.{svg,png}` and `public/favicon.ico`.
- Reference `src/assets/i18n/en.json` 1553 keys; for-react `public/i18n/en.json` 735 keys; add only keys for menus/pages touched (`menu.logout`, group labels if menu groups added).
- Theme files copy: `src/assets/theme/variables.scss` drifts (3 new tokens in reference); out of scope.

## Screenshots captured at base (evidence/)

- `head-dashboard-1440.png`, `head-dashboard-1280.png`, `head-dashboard-375.png`
- `head-mobile-menu-open-375.png`
- `head-steps-form-1440.png`
