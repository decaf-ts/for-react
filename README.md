[![Banner](./workdocs/assets/decaf-logo.svg)](https://github.com/decaf-ts/for-react)
## @decaf-ts/for-react

React rendering engine and Decaf component kit for the decaf-ts stack: model-driven forms, CRUD views, lists, shell and routes, hooks and services, runtime `ModelBuilder` tooling, and optional subpath exports for editors, diagrams, charts, calendars, boards, camera, scanner and terminal.


![Licence](https://img.shields.io/github/license/decaf-ts/for-react.svg?style=plastic)
![GitHub language count](https://img.shields.io/github/languages/count/decaf-ts/for-react?style=plastic)
![GitHub top language](https://img.shields.io/github/languages/top/decaf-ts/for-react?style=plastic)

[![Build & Test](https://github.com/decaf-ts/for-react/actions/workflows/nodejs-build-prod.yaml/badge.svg)](https://github.com/decaf-ts/for-react/actions/workflows/nodejs-build-prod.yaml)
[![CodeQL](https://github.com/decaf-ts/for-react/actions/workflows/codeql-analysis.yml/badge.svg)](https://github.com/decaf-ts/for-react/actions/workflows/codeql-analysis.yml)[![Snyk Analysis](https://github.com/decaf-ts/for-react/actions/workflows/snyk-analysis.yaml/badge.svg)](https://github.com/decaf-ts/for-react/actions/workflows/snyk-analysis.yaml)
[![Pages builder](https://github.com/decaf-ts/for-react/actions/workflows/pages.yaml/badge.svg)](https://github.com/decaf-ts/for-react/actions/workflows/pages.yaml)
[![.github/workflows/release-on-tag.yaml](https://github.com/decaf-ts/for-react/actions/workflows/release-on-tag.yaml/badge.svg?event=release)](https://github.com/decaf-ts/for-react/actions/workflows/release-on-tag.yaml)

![Open Issues](https://img.shields.io/github/issues/decaf-ts/for-react.svg)
![Closed Issues](https://img.shields.io/github/issues-closed/decaf-ts/for-react.svg)
![Pull Requests](https://img.shields.io/github/issues-pr-closed/decaf-ts/for-react.svg)
![Maintained](https://img.shields.io/badge/Maintained%3F-yes-green.svg)

![Forks](https://img.shields.io/github/forks/decaf-ts/for-react.svg)
![Stars](https://img.shields.io/github/stars/decaf-ts/for-react.svg)
![Watchers](https://img.shields.io/github/watchers/decaf-ts/for-react.svg)

![Node Version](https://img.shields.io/badge/dynamic/json.svg?url=https%3A%2F%2Fraw.githubusercontent.com%2Fbadges%2Fshields%2Fmaster%2Fpackage.json&label=Node&query=$.engines.node&colorB=blue)
![NPM Version](https://img.shields.io/badge/dynamic/json.svg?url=https%3A%2F%2Fraw.githubusercontent.com%2Fbadges%2Fshields%2Fmaster%2Fpackage.json&label=NPM&query=$.engines.npm&colorB=purple)

Documentation [here](https://decaf-ts.github.io/for-react/), Test results [here](https://decaf-ts.github.io/for-react/workdocs/reports/html/test-report.html) and Coverage [here](https://decaf-ts.github.io/for-react/workdocs/reports/coverage/lcov-report/index.html)



### Description

`@decaf-ts/for-react` is the React rendering engine and Decaf component kit for the decaf-ts stack. It ships:

- `RgxRenderingEngine` / `getRgxRenderingEngine()` and `registerDefaultComponents()` to render decorated Decaf models as React forms, fieldsets, lists and CRUD screens, plus the `DecafRenderer` component and the `useRgxRenderable` hook;
- the `Decaf*` component kit: form elements, pickers, CRUD field/form, section, fieldset, CRUD wizard, add-properties, file upload, lists and tables, pagination, searchbar, filter, layout, surfaces, overlays, and the shell and routes (`DecafShell`, `DecafIMenu`, `DecafMenu`, `DecafHeader`, `DecafLogo`, `DecafPage`, `DecafNotFound`, language and theme toggles, `@uiroutes`/`@uipage` with `toReactRoutes`/`renderReactRoutes`);
- React hooks and services: `useRgxBase`, `useRgxForm`, `useRgxField`, `useRgxSelectorField`, `useRgxParent`, `useRgxModel`, `useRgxRepository`, `useRgxList`, `useRgxSvg`, `RgxI18nProvider`, `RgxServicesProvider`, `RgxMenuService`, `RgxRouterService`, `RgxMediaService`, `RgxTranslateService` and the storage helpers;
- the fluent runtime `ModelBuilder` and `AttributeBuilder` re-exported from `@decaf-ts/decorator-validation`;
- optional subpath exports — `code-editor`, `gantt`, `diagrams`, `barcode`, `math`, `cron`, `calendar`, `camera`, `scanner`, `kanban`, `scrum`, `storyboard`, `charts` and `terminal` — so heavy third-party engines are loaded only by hosts that import them.

The root entry is dual ESM/CJS and ships required `react`/`react-dom` `>=19`, `@ionic/react` and `@ionic/react-router` (`>=9.1 <10`), and `react-router`/`react-router-dom` (`>=7.15 <8`) peers. The root component styles are bundled at `@decaf-ts/for-react/styles.css`; the `diagrams`, `gantt`, `cron`, `charts`, `math` and `terminal` subpaths also export a `<subpath>/styles.css` stylesheet.


### How to Use

- [Initial Setup](./workdocs/tutorials/For%20Developers.md#_initial-setup_)
- [Installation](./workdocs/tutorials/For%20Developers.md#installation)
- [Scripts](./workdocs/tutorials/For%20Developers.md#scripts)
- [Linting](./workdocs/tutorials/For%20Developers.md#linting)
- [CI/CD](./workdocs/tutorials/For%20Developers.md#continuous-integrationdeployment)
- [Publishing](./workdocs/tutorials/For%20Developers.md#publishing)
- [Structure](./workdocs/tutorials/For%20Developers.md#repository-structure)
- [IDE Integrations](./workdocs/tutorials/For%20Developers.md#ide-integrations)
  - [VSCode(ium)](./workdocs/tutorials/For%20Developers.md#visual-studio-code-vscode)
  - [WebStorm](./workdocs/tutorials/For%20Developers.md#webstorm)
- [Considerations](./workdocs/tutorials/For%20Developers.md#considerations)

### Basic usage (root entry)

```bash
npm install @decaf-ts/for-react react react-dom @ionic/react @ionic/react-router react-router react-router-dom
```

The package requires React `>= 19` plus the required Ionic (`@ionic/react` and
`@ionic/react-router`, `>=9.1 <10`) and React Router (`react-router` and
`react-router-dom`, `>=7.15 <8`) peers.

```tsx
import "@ionic/react/css/core.css";
import "@decaf-ts/styles/dist/main.min.css";
import "@decaf-ts/for-react/styles.css";
import { setupIonicReact } from "@ionic/react";
import {
  DecafRenderer,
  registerDefaultComponents,
  RgxI18nProvider,
} from "@decaf-ts/for-react";

setupIonicReact();
registerDefaultComponents();

// A decorated Decaf model (for example @uimodel + @uielement fields)
function UserForm({ user }: { user: UserProfileModel }) {
  return (
    <RgxI18nProvider lang="en" fallbackLang="en">
      <DecafRenderer model={user} />
    </RgxI18nProvider>
  );
}
```

`registerDefaultComponents()` registers 68 built-in tags strictly — 16 `field`
components and 52 `display` components — through
`RgxRenderingEngine.registerComponent(tag, component, { kind })`
(`ngx-decaf-crud-field`, `ngx-decaf-crud-form`, `ngx-decaf-fieldset`,
`ngx-decaf-dashboard`, …). Registering the same component again is idempotent
and the call restores every default after a registry clear; a different
component already registered under a default tag throws `InternalError`. Register
custom tags with `RgxRenderingEngine.registerComponent(tag, component, { kind })`.
The root entry includes no heavy third-party engine; import the subpath you need
below.

### Subpath exports

- [`@decaf-ts/for-react/code-editor`](./src/code-editor/README.md) — CodeMirror 6
  code/formula editor built directly on the optional `@codemirror/*` packages.
  Importing the subpath is the only thing that loads CodeMirror; the root package
  does not include it.
- [`@decaf-ts/for-react/gantt`](./src/gantt/README.md) — Typed Gantt timeline
  adapter over the dhtmlx-gantt Community renderer. Importing the subpath is
  the only thing that loads the renderer; the root package does not include it.
- [`@decaf-ts/for-react/diagrams`](./src/diagrams/README.md) — Graph/diagram
  editor surfaces over `@xyflow/react` (React Flow). Importing the subpath is
  the only thing that loads React Flow; the root package does not include it.
- [`@decaf-ts/for-react/barcode`](./src/barcode/README.md) — GS1 DataMatrix,
  DataMatrix and QR SVG rendering over `@bwip-js/browser`, plus the
  `DecafBarcode` React component and `registerBarcodeComponents()`. Importing the
  subpath is the only thing that loads the encoder; the root package does not
  include it.
- [`@decaf-ts/for-react/math`](./src/math/README.md) — MathLive-powered
  controlled math input field (`DecafMathInput`, `registerMathComponents()`).
  Importing the subpath is the only thing that loads MathLive; the root package
  does not include it.
- [`@decaf-ts/for-react/cron`](./src/cron/README.md) — Cron-expression
  authoring surfaces: the five-field `DecafCronBuilder` and the
  `DecafCronSelectorField` CRUD form adapter (there is no standalone selector),
  plus `registerCronComponents()`. Importing the subpath is the only thing that
  loads `cronstrue` and Ionic React; the root package does not include them.
- [`@decaf-ts/for-react/calendar`](./src/calendar/README.md) — Presentation-only
  controlled month-grid calendar over `react-day-picker` and `date-fns`
  (`DecafCalendar`, `registerCalendarComponents()`). Importing the subpath is the
  only thing that loads either library; the root package does not include them.
- [`@decaf-ts/for-react/camera`](./src/camera/README.md) — Live camera preview
  with device switching, torch control, still capture and mapped error reasons
  (`DecafCamera`, `registerCameraComponents()`). Importing the subpath adds no
  dependency: it uses the browser `getUserMedia` APIs and the shipped Ionic
  spinner peer.
- [`@decaf-ts/for-react/scanner`](./src/scanner/README.md) — Code scanner with
  format filtering, pause-after-scan, camera switch, torch control, mapped
  errors, translated error modal and manual entry (`DecafScanner`,
  `registerScannerComponents()`), over the optional `@zxing/browser` and
  `@zxing/library` peers. Importing the subpath is the only thing that loads the
  decoder; the root package does not include it.
- [`@decaf-ts/for-react/terminal`](./src/terminal/README.md) — Terminal surfaces:
  the presentation-only `DecafTerminalApproval` card, `DecafTerminalQuestion`
  form, `DecafTerminalSurface` queue and `DecafTerminalEmulator` terminal over
  the optional `@xterm/xterm` and `@xterm/addon-fit` peers, plus
  `registerTerminalComponents()`. Importing the subpath is the only thing that
  loads the xterm engine; the root package does not include it.
- [`@decaf-ts/for-react/kanban`](./src/kanban/README.md) — Accessible
  controlled Kanban board over `@dnd-kit/core` and `@dnd-kit/sortable`:
  `DecafKanbanBoard`, `DecafKanbanCard`, `DecafKanbanColumn` and
  `registerKanbanComponents()`. Importing the subpath is the only thing that
  loads dnd-kit; the root package does not include it.
- [`@decaf-ts/for-react/scrum`](./src/scrum/README.md) — Backlog and sprint
  views composed from the `/kanban` board: `DecafScrumSprintBoard`,
  `DecafScrumBacklog`, `DecafSprintSelector` and `registerScrumComponents()`.
  Importing the subpath adds no new dependency: it renders through the shared
  Kanban implementation.
- [`@decaf-ts/for-react/storyboard`](./src/storyboard/README.md) — Guided
  storyboard tutorial: the `DecafStoryboardTutorial` host,
  `registerStoryboardComponents()`, the module-singleton service with
  `useSyncExternalStore` hooks, the framework-agnostic engine,
  completion/action detection and the focus/message strategies. Importing the
  subpath adds no new dependency.
- [`@decaf-ts/for-react/charts`](./src/charts/README.md) — CRD-ready line, bar,
  pie and scatter chart components plus the controlled curve editor, over the
  optional `echarts` and `@cortex-js/compute-engine` peers. Importing the
  subpath is the only thing that loads either engine; the root package does not
  include them.
- [`@decaf-ts/for-react/ascii`](./src/ascii/README.md) — Animated ASCII art
  ported from `ascii.rest` v0.4.0: the pieces, `mount()`, `svg()`, `banner()`,
  the `DecafAscii` and `DecafAsciiBanner` components and
  `registerAsciiComponents()`. Importing the subpath adds no dependency.
- [`@decaf-ts/for-react/ascii-kit`](./src/ascii-kit/README.md) — The upstream
  `ascii.rest/kit` authoring toolkit (recipes plus draw, field, vector, image
  and FX modules) exported as named exports and as the `kit` namespace.
- [`@decaf-ts/for-react/ascii-core`](./src/ascii-core/README.md) — The shared
  piece contract types and the `banner()` builder, without the full piece
  registry or the components.
- [`@decaf-ts/for-react/builders`](./src/builders/README.md) — Runtime model
  authoring: the `DecafModelBuilder` panel (`ngx-decaf-model-builder`) with
  live preview, its theme and types, plus `registerBuilderComponents()`.
  Importing the subpath adds no dependency.

### Model building utilities

The root `@decaf-ts/for-react` entry point re-exports the model building
tooling from `@decaf-ts/decorator-validation`: the `ModelBuilder` and
`AttributeBuilder` runtime builders and the `DecorateOption` type. Importing
the root entry point also performs the `@decaf-ts/core` side-effect import,
which registers the core library in the decoration `Metadata` registry.

`ModelBuilder` composes a decorated decaf `Model` class at runtime: declare
attribute types on the builder (`string`, `number`, `date`, `bigint`,
`instance`, `model`, `listOf`) and chain the per-attribute validators exposed
by the returned `AttributeBuilder` (for example `required`):

```ts
import { ModelBuilder } from "@decaf-ts/for-react";

const User = ModelBuilder.builder()
  .setName("User")
  .string("name")
  .required()
  .build();

const user = new User({ name: "Ada" });
```

This is not a subpath export: the fluent `ModelBuilder` ships in the root
package (`src/lib/model-builder/`). It builds model classes and is unrelated to
the UI builders: `DecafModelBuilder` lives in the `./builders` subpath (with
`registerBuilderComponents()`), and the legacy `RgxModelBuilder` stays on the
root surface as a deprecated compatibility component.

### Diagrams

The `./diagrams` subpath hosts the graph/diagram editor: a canonical workflow
document store (`GraphWorkflowDocumentStore`) projected onto a `@xyflow/react`
canvas by `GraphRenderer`, with node/edge templates, toolbar and side panels,
inline editors, catalogue/manifest readers, execution and run surfaces,
parameter builders and the connection guard around it. See
[`src/diagrams/README.md`](./src/diagrams/README.md) for the full component and
service inventory. The package manifest declares `@decaf-ts/as-graph@^0.12.0` as the
optional peer (the separate `src/diagrams/README.md` file still mentions `^0.11.5`;
trust `package.json`).

Install requirements:

- `react`/`react-dom` `>= 19` are peer dependencies of the whole package, alongside the required `@ionic/react`, `@ionic/react-router`, `react-router` and `react-router-dom` peers.
- `@decaf-ts/as-graph@^0.12.0` is an **optional peer** of the package and is
  **required by this subpath**: every diagram document type comes from
  `@decaf-ts/as-graph/shared`, so hosts importing `./diagrams` must install it.
- `@xyflow/react@^13.0.2` is a regular dependency: it is installed with the
  package and is only loaded and evaluated when this subpath is imported.

Stylesheets are consumer-wired — the subpath never imports CSS itself:

```ts
import "@xyflow/react/dist/style.css"; // React Flow base
import "@decaf-ts/for-react/diagrams/styles.css"; // editor theme on top
```

The editor renders client-only: on a server it emits an empty placeholder and
no graph is initialized without a browser `window`.

Editing policy: the React Flow connection guard gives instant optimistic
feedback (unknown port, wrong direction, category mismatch, port already
occupied, duplicate or self connections), but the document mutation translator
is the authority — every canvas gesture becomes a document command validated
against the stored document (invalid mutations throw a Decaf `ValidationError`
before any optimistic change), and the canvas is re-projected from the stored
document, never the reverse. Loop-body containment edges are marked
`mandatory` and cannot be deleted or reconnected; their endpoint nodes, ghost
nodes and the input/output boundary nodes are protected from deletion.

i18n: the subpath ships no locale files. `GraphTranslateContract` and
`GraphTranslateService` let the host resolve editor strings through its own
translator, falling back to the supplied default when the translator is absent
or a key is not loaded.

Dependency line: the package's `@decaf-ts/*` dependencies track the current
line (`core ^1.0.0`, `db-decorators ^1.0.0`, `decoration ^1.0.0`,
`decorator-validation ^1.26.1`, `ui-decorators ^1.8.2`, `injectable-decorators ^1.23.0` — see `package.json` for the full list) and ship as regular dependencies — installed with the package, one copy per app. `react`/`react-dom` `>= 19`, `@ionic/react` and `@ionic/react-router` (`>=9.1 <10`), `react-router` and `react-router-dom` (`>=7.15 <8`) are the required peers; `@decaf-ts/as-graph`, `@bwip-js/browser`, `@cortex-js/compute-engine`, `@date-fns/tz`, `cronstrue`, `date-fns`, `echarts`, `mathlive` and `react-day-picker` are optional peers used only by the subpaths that need them. Keep the application on the same current `@decaf-ts` line so npm resolves a single copy of each module.

### Barcode

The `./barcode` subpath renders GS1 DataMatrix, DataMatrix and QR payloads to
validated SVG markup with `@bwip-js/browser` and exposes the `DecafBarcode`
React component and `registerBarcodeComponents()`. See
[`src/barcode/README.md`](./src/barcode/README.md) for the full component, helper
and validator contract.

Install requirements:

- `@bwip-js/browser@^4.11.4` is an **optional peer** of the package and is
  **required by this subpath**: install it only in applications that import
  `./barcode`; the root entry point never loads it.
- The subpath is **ESM-only**: `@bwip-js/browser@4.11.4` publishes only `types`
  and `import` export conditions, so `require('@decaf-ts/for-react/barcode')`
  throws `ERR_PACKAGE_PATH_NOT_EXPORTED`. CommonJS hosts must use a dynamic
  `import()`.

Rendering is client-only: `renderBarcodeSvg` produces validated SVG markup and
`DecafBarcode` binds it through `dangerouslySetInnerHTML`, so both require a browser
DOM. `validateBarcodeSvg` is a mandatory gate on every render path; it throws a
`ValidationError` instead of emitting unvalidated markup.

The demo app (`npm run dev`, `http://localhost:8111`) ships the barcode route:

| Route | What it exercises |
| --- | --- |
| `/barcode` | [`./barcode`](./src/barcode/README.md): `DecafBarcode` and `renderBarcodeSvg` over an editable payload with symbology (`BarcodeTypes`) and scale selectors, the validated SVG output and the error/empty states |

### Math

The `./math` subpath renders a controlled math input field backed by MathLive
and exposes the `DecafMathInput` React component and `registerMathComponents()`.
See [`src/math/README.md`](./src/math/README.md) for the full component contract.

Install requirements:

- `mathlive@^0.111.1` is an **optional peer** of the package and is
  **required by this subpath**: install it only in applications that import
  `./math`; the root entry point never loads it.
- The subpath is **dual ESM + CJS**: `mathlive` publishes `require` conditions
  alongside `import`, so `require('@decaf-ts/for-react/math')` works in
  CommonJS hosts without a dynamic `import()`.

Loading is lazy and failure-tolerant: `import('mathlive')` is memoized and
issued only after mount, the import promise is released on unmount, and a
failed load leaves the field inert instead of throwing — so server rendering
emits the empty field markup and never evaluates MathLive. The component is
fully controlled (`value`, `placeholder`, `disabled`), emits both `onChange`
and `onValueChange` per edit, skips no-op writes to preserve the cursor and
selection, and pins `mathVirtualKeyboardPolicy: 'manual'` so hosts keep
keyboard control.

The demo app (`npm run dev`, `http://localhost:8111`) ships the math route:

| Route | What it exercises |
| --- | --- |
| `/math` | [`./math`](./src/math/README.md): `DecafMathInput` over an editable formula with value/placeholder/disabled controls, both change callbacks, a read-only toggle and reset button, and the rendered preview |

### Cron

The `./cron` subpath hosts the cron-expression editing surfaces: the five-field
`DecafCronBuilder` (per-field editing with "every N" interval toggles, quick
presets, copy-to-clipboard and `multiple` accumulation) and the
`DecafCronSelectorField` CRUD adapter for the for-react form-provider contract
(there is no standalone selector component), plus `registerCronComponents()` to
register the components with the rendering engine for model-driven forms. See
[`src/cron/README.md`](./src/cron/README.md) for the full component, helper and
registration contract.

Install requirements:

- `cronstrue@^3` is an **optional peer** of the package and is **required by
  this subpath**: install it only in applications that import `./cron`; the
  root entry point never loads it. `@ionic/react` (`>=9.1 <10`) is a required
  peer of the package.
- The subpath is **dual ESM + CJS**: both `import` and `require` conditions are
  published, so `require('@decaf-ts/for-react/cron')` works in CommonJS hosts
  without a dynamic `import()`.

Styles are consumer-wired — the subpath never imports CSS itself:

```ts
import "@ionic/react/css/core.css"; // Ionic base styles required by the Ion components
import "@decaf-ts/for-react/cron/styles.css"; // cron theme on top
```

i18n: the `component.cron_selector`, `component.cron_builder`, `cron_selector`
and `date` dictionaries ship with the package's English and Portuguese
resources, so selector, builder and weekday/month labels — and the generated
cronstrue descriptions — re-render when the active language changes.

The demo app (`npm run dev`, `http://localhost:8111`) ships the cron route:

| Route | What it exercises |
| --- | --- |
| `/cron` | [`./cron`](./src/cron/README.md): `DecafCronSelectorField` and `DecafCronBuilder` with describe/disabled and hide-daily/interval/weekly toggles, and the generated expression output |

### Calendar

The `./calendar` subpath hosts a presentation-only, controlled month-grid
calendar over `react-day-picker`, with `date-fns` for the localized month,
weekday and date labels. It renders a fixed six-week grid with a single date
selection, host-owned event markers and month navigation, and owns no state:
the host supplies the year, month, selection and events and applies the
emitted `onDateSelected`/`onMonthChange` requests back. See
[`src/calendar/README.md`](./src/calendar/README.md) for the full component,
props and helper contract.

Install requirements:

- `react-day-picker@10.0.2` and `date-fns@^4.1.0` are **optional peers** of
  the package and are **required by this subpath**: install them only in
  applications that import `./calendar`; the root entry point never loads
  them. `@date-fns/tz` is an optional peer too, but the calendar itself
  imports only `react-day-picker` and `date-fns`, so install it only when the
  host uses it directly.
- The subpath is **dual ESM + CJS**: both `import` and `require` conditions
  are published, so `require('@decaf-ts/for-react/calendar')` works in
  CommonJS hosts without a dynamic `import()`.

The calendar is **prop-driven** — i18n is wired by the host, never by the
component:

- `locale` is a plain prop defaulting to `en-GB`: a BCP 47 tag mapped to the
  bundled `date-fns` locale table, with unknown tags falling back to the base
  language and finally to `enGB`.
- Every label prop (`label`, `previousMonthLabel`, `nextMonthLabel`,
  `todayLabel`) is a plain string with an English default. The subpath ships
  no locale files and never touches a translation provider.
- Applications that follow the surrounding language resolve the tag and the
  translated labels themselves — at the page level — and pass the resolved
  values down, as the demo page does.

Styles are consumer-wired — the subpath never imports CSS itself:

```ts
import "@decaf-ts/for-react/calendar/styles.css"; // calendar theme
```

The demo app (`npm run dev`, `http://localhost:8111`) ships the calendar
route:

| Route | What it exercises |
| --- | --- |
| `/calendar` | [`./calendar`](./src/calendar/README.md): `DecafCalendar` over host-owned year/month/selection state with event markers, a details panel for the selected day and the Today gesture — with the locale and label strings resolved by the demo page through its own i18n |

### Camera

The `./camera` subpath hosts a live camera preview ported from the for-angular
camera: one `getUserMedia` stream, device switching, torch control, still
capture, mapped error reasons and a type-only ten-slot theme. It owns no stored
state — every track is stopped on `stop()` and on unmount, and a captured frame
is returned as a `data:` URL. See
[`src/camera/README.md`](./src/camera/README.md) and
[`src/camera/components/camera/README.md`](./src/camera/components/camera/README.md)
for the full component, handle, theme and error contract.

Install requirements:

- No third-party camera or scanner package is required: the stream, device and
  capture rules use the browser `getUserMedia` / `enumerateDevices` /
  `HTMLCanvasElement` APIs and the loading spinner is the shipped `@ionic/react`
  `IonSpinner` peer. The camera never imports `@zxing/*`.
- The subpath is **dual ESM + CJS**: both `import` and `require` conditions are
  published, so `require('@decaf-ts/for-react/camera')` works in CommonJS hosts.
- `registerCameraComponents()` registers `ngx-decaf-camera` as kind `display`
  explicitly and idempotently; importing the subpath has no registration side
  effect.
- The component takes its colors from the shipped Tailwind utilities:

```ts
import "@decaf-ts/for-react/styles.css";
```

### Scanner

The `./scanner` subpath is the React port of the Angular
`@decaf-ts/for-angular/scanner` entry point: the `DecafScanner` component
(registered as `ngx-decaf-scanner` by the idempotent
`registerScannerComponents()`), the seven framework-neutral helpers
(`normalizeFormats`, `toZxingFormats`, `fromZxingFormat`, `isWithinPause`,
`limitManualInput`, `normalizeManualInput`, `nextScannerDeviceIndex`), the
constants/arrays (`SCANNER_FORMATS`, `DEFAULT_SCANNER_FORMATS`,
`SCANNER_PAUSE_AFTER_SCAN`, `SCANNER_MANUAL_MAX_LENGTH`, `scannerTheme`, the
twenty-slot theme map). It reads codes from the device camera, emits the raw
text, and builds in format filtering, a timestamp pause, camera switch, torch
control, mapped error reasons, a translated error modal and a manual-entry
modal. See [`src/scanner/README.md`](./src/scanner/README.md) and
[`src/scanner/components/scanner/README.md`](./src/scanner/components/scanner/README.md)
for the full props, outputs, states, theme-slot and error contract.

Install requirements:

- `@zxing/browser@^0.1.5` and `@zxing/library@^0.21.3` are **optional peers**
  of the package and are **required for live camera decoding**: install them
  only in applications that import `./scanner`. They are loaded lazily by
  `src/scanner/zxing-engine.ts` through a non-literal dynamic import, which is
  the only module naming the vendor; without them the entry still loads and the
  component reports the translated `unknown` error when started.
- The subpath is **dual ESM + CJS**: both `import` and `require` conditions are
  published, so `require('@decaf-ts/for-react/scanner')` works in CommonJS
  hosts without a dynamic `import()`.
- The entry has no stylesheet file and no styles export; the library Tailwind
  source scans `src/scanner/**` so the shipped `styles.css` carries the scanner
  utilities:

```ts
import "@decaf-ts/for-react/styles.css";
```

Registration and translations:

- Importing the subpath never registers a tag; hosts call
  `registerScannerComponents()` (idempotent) during application boot to register
  `ngx-decaf-scanner` as kind `display`.
- Visible strings resolve from the shipped `scanner.*` catalog keys in `en` and
  `pt` (`preview`, `loading`, `actions.*`, `manual.*`, `errors.*`).

### Kanban

The `./kanban` subpath hosts an accessible, controlled Kanban board over
`@dnd-kit/core` and `@dnd-kit/sortable`, mirroring the Angular
`@decaf-ts/for-angular/kanban` entry point. The board is **controlled and
emit-only**: it owns no data and never mutates a task. The host supplies the
task array, the task-to-column mapping and the column order/WIP limits
(`KanbanConfig`), and applies the typed events the board emits
(`onTaskMoved`, `onTaskReordered`, `onTaskSelected`, `onTaskEditRequested`,
`onSelectionCleared`, `onTaskMoveRejected`, `onRetryRequested`) back to its
own state. A refused interaction is never applied silently: the board calls
`onTaskMoveRejected` with a deterministic `reason` (`cancelled`, `disabled`,
`invalid-index`, `readonly`, `unchanged`, `unknown-column`, `wip-limit`) and
leaves the task where it was. See
[`src/kanban/README.md`](./src/kanban/README.md) for the full props, callbacks,
render props and accessibility contract.

Install requirements:

- `@dnd-kit/core@6.3.1` and `@dnd-kit/sortable@10.0.0` are **regular
  dependencies** of the package (the same model as `@xyflow/react` for
  `./diagrams`): installed with the package and only loaded and evaluated when
  this subpath is imported. Applications that import `./kanban` install
  nothing extra, and a consumer such as `/scrum` composes the board with zero
  new dependencies.
- The subpath is **dual ESM + CJS**: both `import` and `require` conditions
  are published, so `require('@decaf-ts/for-react/kanban')` works in CommonJS
  hosts without a dynamic `import()`.

Styles are consumer-wired — the subpath never imports CSS itself:

```ts
import "@decaf-ts/for-react/kanban/styles.css"; // kanban theme
```

The board is **prop-driven** — i18n is wired by the host, never by the
component:

- Every label prop (`label`, `emptyMessage`, `loadingMessage`, `errorMessage`,
  `retryLabel`, `keyboardHelp`) is a plain string with an English default. The
  subpath ships no locale files and never touches a translation provider.
- Applications that follow the surrounding language resolve the translated
  labels themselves — at the page level — and pass the resolved values down,
  as the demo page does.
- The Angular template directives (card / column-header / empty) become
  `renderCard`, `renderColumnHeader` and `renderEmpty` render props with
  identical context objects.

The demo app (`npm run dev`, `http://localhost:8111`) ships the kanban route:

| Route | What it exercises |
| --- | --- |
| `/kanban` | [`./kanban`](./src/kanban/README.md): `DecafKanbanBoard`/`DecafKanbanCard`/`DecafKanbanColumn` over host-owned task/selection/read-only/disabled/loading/error/filter state with add-card, reset and clear controls, an event log of emitted events and WIP-limit rejection feedback — with the label strings resolved by the demo page through its own i18n |

### Scrum

The `./scrum` subpath hosts backlog and sprint views for task-management
screens, composed from the [`./kanban`](./src/kanban/README.md) board instead
of shipping a second drag/drop engine: `DecafScrumSprintBoard` renders the
Kanban status columns scoped to one sprint, `DecafScrumBacklog` renders a single
backlog column with a per-card sprint-assignment select, and `DecafSprintSelector`
picks the sprint whose board is shown; `registerScrumComponents()` registers the
entry tags with the rendering engine. Both views are **controlled and
emit-only**: the host owns tasks, sprints, selection and assignment, and
applies the typed events the views emit (`onBacklogReordered`,
`onSprintAssignmentRequested`, `onTaskMoved`, `onTaskReordered`,
`onTaskSelected`, `onTaskEditRequested`, `onSelectionCleared`,
`onTaskMoveRejected`, `onRetryRequested`) back to its own state. A refused
interaction is never applied silently: backlog reorder refusals carry the
Kanban rejection `reason` (`cancelled`, `disabled`, `invalid-index`,
`readonly`, `unchanged`, `unknown-column`, `wip-limit`) and sprint-assignment
refusals carry a deterministic `ScrumAssignmentRejectionReason` (`disabled`,
`error`, `loading`, `readonly`, `unchanged`, `unknown-sprint`). Sprint ids are
host-owned — only `null`, `undefined` and `''` map a task to the backlog — and
every sprint-board event adds the board's `sprintId`. See
[`src/scrum/README.md`](./src/scrum/README.md) for the full props, callbacks,
rejection ladder and render-prop contract.

Install requirements:

- `@dnd-kit/core@6.3.1` and `@dnd-kit/sortable@10.0.0` are regular dependencies
  of the package already required by `./kanban`: `/scrum` composes the board
  with zero new dependencies, so applications that import `./scrum` install
  nothing extra, and the root FESM stays scrum-free.
- The subpath is **dual ESM + CJS**: both `import` and `require` conditions are
  published, so `require('@decaf-ts/for-react/scrum')` works in CommonJS hosts
  without a dynamic `import()`.

Styles are consumer-wired — the subpath never imports CSS itself:

```ts
import "@decaf-ts/for-react/kanban/styles.css"; // kanban theme
import "@decaf-ts/for-react/scrum/styles.css"; // scrum layout on top
```

The views are **prop-driven** — i18n is wired by the host, never by the
components:

- Every label prop (`label`, `columnTitle`, `emptyMessage`, `loadingMessage`,
  `errorMessage`, `retryLabel`, `assignmentLabel`, `assignmentPlaceholder`) is
  a plain string with an English default. The subpath ships no locale files and
  never touches a translation provider.
- Both views accept the same `filter` predicate as `/kanban`, so a host search
  box can feed selector, backlog and sprint board.
- The `readonly` prop name from the Angular entry point is also accepted as an
  alias for `readOnly`.

The demo app (`npm run dev`, `http://localhost:8111`) ships the scrum route:

| Route | What it exercises |
| --- | --- |
| `/scrum` | [`./scrum`](./src/scrum/README.md): `DecafSprintSelector`, `DecafScrumBacklog` and `DecafScrumSprintBoard` over host-owned task/sprint/selection state with read-only, disabled, loading and error toggles, a search filter, reset and clear controls, an event log of emitted events and sprint-assignment feedback — with the label strings resolved by the demo page through its own i18n |

### Storyboard

The `./storyboard` subpath is the React port of the Angular
`@decaf-ts/for-angular/storyboard` tutorial entry point. It ships the
`DecafStoryboardTutorial` host, `registerStoryboardComponents()`, the
module-singleton `StoryboardTutorialService` with `useStoryboardTutorial*` hooks
built on `useSyncExternalStore`, the framework-agnostic
`StoryboardTutorialEngine`, `resolveTutorialCompletion` and the DOM-aware
`StoryboardTutorialActionDetector`, plus the
`FadeFocusStrategy`/`HighlightFocusStrategy` and `BubbleMessageStrategy`
plug-ins.

- **Zero new runtime dependencies.** The port uses React 19's
  `useSyncExternalStore` and a module singleton instead of a third-party tour
  library; `react`, the package helpers and `@decaf-ts/db-decorators` are the
  only imports.
- The store is the Angular root service transliterated: it owns the engine,
  mirrors state/status, persists a serializable snapshot to `sessionStorage`
  (`dcf-storyboard-tutorial`) and survives host unmounts and route navigation.
  A new host instance re-binds and resumes the same step; an unmount never
  aborts the run.
- Props: `scenario`, `autoStart`, `persist`, `focusStrategy`,
  `messageStrategy`, `instanceId` and an optional isolated `store`; callbacks
  `onStarted`, `onStepped`, `onFinished`. Labels live on the scenario and have
  English defaults.
- Whichever step is active, the overlay blocks page pointer and keyboard
  interaction except the step's `whitelist` selectors (marked with
  `data-dcf-tutorial-whitelisted`, with clip-path holes over their bounds).
  Completion supports `timeout`, `minTime` and a `click`/`drag`/`input`/`keys`
  action, with per-step overrides and `completion: false`.
- **Trust and privacy:** step selectors are trusted app content (never derive
  them from user input), and with `persist` enabled (the default) the scenario
  `context` is serialized to `sessionStorage` — keep secrets and PII out of the
  tutorial context or run those scenarios with `persist: false`. See the
  security notes in [`src/storyboard/README.md`](./src/storyboard/README.md).

Styles are consumer-wired:

```ts
import "@decaf-ts/for-react/storyboard/styles.css";
```

See [`src/storyboard/README.md`](./src/storyboard/README.md) for the full props,
store, hooks and export surface.

The demo app (`npm run dev`, `http://localhost:8111`) ships the storyboard
route:

| Route | What it exercises |
| --- | --- |
| `/storyboard` | [`./storyboard`](./src/storyboard/README.md): the four-step translated feature tour over an interactive playground with a non-blocking soft-spotlight focus strategy, plus scenario switches for placements, timeout, click, input, keys and custom labels/panel message; start/next/previous/abort/end controls, live status/active-step/last-event projection |

### Charts

The `./charts` subpath is the React port of the Angular
`@decaf-ts/for-angular/charts` entry point: CRD-ready chart layout components
over Apache ECharts — the `<LineChart>`, `<BarChart>`, `<PieChart>` and
`<ScatterChart>` family wrappers, with `BaseChart` (aliases
`ChartComponent`/`RgxChart`) registered as `ngx-decaf-chart` and defaulting to
a line chart — plus the fully controlled `<CurveEditor>` with its imperative
`CurveEditorHandle` ref API, the `useECharts` hook and the `VirtualDataset`
query pavement. See [`src/charts/README.md`](./src/charts/README.md) for the
full props, callbacks, imperative API and helper contract.

Install requirements:

- `echarts@^6.1.0` and `@cortex-js/compute-engine@^0.147.0` are **optional
  peers** of the package and are **required by this subpath**: install them
  only in applications that import `./charts`; the root entry point never
  loads them. The compute engine evaluates the curve editor's LaTeX formulas
  against the control points; the editor still renders points when the formula
  is empty.
- The subpath is **dual ESM + CJS**: both `import` and `require` conditions are
  published, so `require('@decaf-ts/for-react/charts')` works in CommonJS
  hosts without a dynamic `import()`.

Styles are consumer-wired — the subpath never imports CSS itself:

```ts
import "@decaf-ts/for-react/charts/styles.css"; // chart theme
```

Registration: importing the subpath runs `registerChartComponents()` once
(idempotent), registering only the five chart tags — `ngx-decaf-chart`,
`ngx-decaf-line-chart`, `ngx-decaf-bar-chart`, `ngx-decaf-pie-chart` and
`ngx-decaf-scatter-chart` — with the component registry. In
`CREATE`/`UPDATE` operation the chart components render their decorated
configuration model through the standard React rendering engine, so hosts that
use the config form must also call `registerDefaultComponents()` from the root
entry point (as the demo app does); importing `./charts` never registers
those.

The demo app (`npm run dev`, `http://localhost:8111`) ships the charts route:

| Route | What it exercises |
| --- | --- |
| `/charts` | [`./charts`](./src/charts/README.md): the four chart families over an editable row grid (category/value/weight/series with add/remove row) with per-family option toggles (smoothing, area, stacking, legend, tooltip), plus the controlled `<CurveEditor>` with draggable control points, monotonic/linear interpolation and LaTeX formula sampling — with the label strings resolved by the demo page through its own i18n |

### Terminal

The `./terminal` subpath is the React port of the Angular
`@decaf-ts/for-angular/terminal` entry point: the presentation-only
`DecafTerminalApproval` card, `DecafTerminalQuestion` form,
`DecafTerminalSurface` queue and `DecafTerminalEmulator` terminal, plus their
four type-only themes, the shared payload types and the explicit idempotent
`registerTerminalComponents()`. See
[`src/terminal/README.md`](./src/terminal/README.md) for the full props,
callbacks and theme-slot contracts.

Install requirements:

- `@xterm/xterm@^6.0.0` and `@xterm/addon-fit@^0.11.0` are **optional peers**
  of the package and are **required for live emulator rendering**: install them
  only in applications that need the real terminal. They are loaded lazily
  through `terminal-xterm-loader.ts` and never statically imported; without
  them the emulator stays mounted, shows the translated
  `agent.terminal.emulator.unavailable` status and renders no substitute
  terminal. The entry imports no Angular or Ionic runtime.
- The subpath is **dual ESM + CJS**: both `import` and `require` conditions are
  published, so `require('@decaf-ts/for-react/terminal')` works in CommonJS
  hosts without a dynamic `import()`.

Styles are consumer-wired — the subpath never imports CSS itself; the adapter
stylesheet carries the xterm vendor import and the cursor rules scoped by
`[data-terminal-emulator]`:

```ts
import "@decaf-ts/for-react/styles.css";
import "@decaf-ts/for-react/terminal/styles.css";
```

Registration: importing the subpath never registers a tag; hosts call
`registerTerminalComponents()` (idempotent) during application boot to register
`ngx-decaf-terminal-approval`, `ngx-decaf-terminal-question`,
`ngx-decaf-terminal-surface` and `ngx-decaf-terminal-emulator` as kind
`display`.

### Dashboard builder demo

The demo app served by `npm run dev` (`http://localhost:8111`) ships a
`/dashboard-builder` route (sidebar entry "Dashboard Builder") exercising
`RgxDashboard` over a 4×4 grid with localStorage persistence — no backend
needed.

| Mode | Behaviour |
| --- | --- |
| Create | Empty 4×4 canvas; palette buttons insert a component into the first free cell; Save persists and switches to Read |
| Read | Renders the saved composition with no editing affordances (empty message when nothing is stored) |
| Update | Edits the saved composition; Save persists and switches to Read |
| Delete | Exposes the Delete button; deleting clears the stored composition and returns to Create |

The composition is stored in `localStorage` under the key
`dashboard-builder:composition` as a `DashDocument` JSON
(`{ name, cols, rows, placements }`); Read/Update/Delete load it on entry and
fall back to an empty document when the key is missing. A "Dashboard saved."
confirmation is announced after each save.

Palette components (registered as `display` components with
`RgxRenderingEngine.registerComponent(tag, component, { kind })` by the demo page):

| Tag | Label | Default size | Default config |
| --- | --- | --- | --- |
| `demo-stats` | Stat | 2×1 | `{ title: "Revenue", value: "$12,480" }` |
| `demo-list` | List | 2×2 | `{ title: "Top items", items: ["Alpha", "Bravo", "Charlie"] }` |
| `demo-note` | Note | 1×1 | `{ note: "Remember to review the composition." }` |

Editing (Create/Update): drag a tile by its header to move it and use the
corner handle to resize — both gestures snap to the grid and are rejected on
collision or out-of-bounds; the × button removes a tile after an explicit
confirm. Keyboard: tiles are focusable in edit modes (`role="group"`,
`tabindex="0"`) with an accessible position label ("Column {col}, row {row},
{cols} by {rows} cells") and a screen-reader hint; the arrow keys move the
focused tile one cell and Shift+Arrow resizes it, with invalid moves ignored.
Read mode removes every editing affordance, including tile focus.

Persisted compositions are restored through the public util
`restorePlacements(placements, allowedTags)`, exported from the root
`@decaf-ts/for-react` package: placements whose `tag` is not in the current
palette whitelist are dropped on restore, and prototype-pollution keys
(`__proto__`, `constructor`, `prototype`) are stripped from both the placement
and its `config`, so a tampered stored document cannot instantiate unregistered
components.

This is not a subpath export: the dashboard lives in the root package
(`src/lib/components/dashboard/`), so no export README under `src/` is needed.

End-to-end coverage runs through the minimal Playwright harness:
`npm run playwright` (alias `test:e2e`) boots the Vite dev server (port `8111`,
override with `FOR_REACT_E2E_PORT`) and runs the specs under
`tests/playwright/`; the Jest `test:all` suite excludes that folder. The
behaviour is additionally covered by `tests/unit/dashboard-parity.spec.tsx` and
`tests/integration/dashboard-builder-demo.spec.tsx`.

### FAQ / Known issues

- **Component styles are missing.** Import `@decaf-ts/for-react/styles.css`
  (root components) or the matching `<subpath>/styles.css` for subpaths that export
  one (`diagrams`, `gantt`, `cron`, `charts`, `math`, `terminal`) next to the
  component, plus `@decaf-ts/styles/dist/main.min.css` and the Ionic CSS files the
  components rely on. Stylesheets are consumer-wired, never imported by the subpaths;
  `code-editor`, `barcode`, `calendar`, `camera`, `kanban`, `scanner`, `scrum` and
  `storyboard` have no stylesheet export.
- **`@decaf-ts/for-react/barcode` fails with `ERR_PACKAGE_PATH_NOT_EXPORTED`.**
  The barcode subpath is ESM-only because `@bwip-js/browser@4.11.4` publishes
  no `require` condition. CommonJS hosts must use dynamic `import()`.
- **A subpath throws a missing optional peer error.** Install the peer for that
  subpath only: `@decaf-ts/as-graph` for `/diagrams` (React Flow is a regular
  dependency), `@bwip-js/browser` for `/barcode`, `mathlive` for `/math`, `cronstrue`
  for `/cron`, `react-day-picker` + `date-fns` for `/calendar`,
  `echarts` + `@cortex-js/compute-engine` for `/charts`.
- **Rendering on the server fails or initializes a graph.** `/diagrams`,
  `/barcode` and `/math` are browser-only: SSR emits placeholder markup and no
  engine is evaluated without `window`.
- **An unknown component tag renders nothing.** Call
  `registerDefaultComponents()` once at app startup, and register custom tags
  with `RgxRenderingEngine.registerComponent(tag, component, { kind })` before
  rendering.
- **`ModelBuilder` vs `DecafModelBuilder` / `RgxModelBuilder`.** `ModelBuilder`
  (root export) builds decorated model classes at runtime; `DecafModelBuilder`
  (`./builders` subpath, with `registerBuilderComponents()`) is the runtime
  model-builder UI with live preview; the legacy `RgxModelBuilder` remains on
  the root surface as a deprecated compatibility component.




### Related

- [decaf-ts/for-angular](https://github.com/decaf-ts/for-angular) — Angular counterpart of this rendering engine and component kit.
- [decaf-ts/ui-decorators](https://github.com/decaf-ts/ui-decorators) — UI metadata decorators consumed by the engine.
- [decaf-ts/as-graph](https://github.com/decaf-ts/as-graph) — graph workflow document model used by `@decaf-ts/for-react/diagrams`.
- [decaf-ts/styles](https://github.com/decaf-ts/styles) — shared design tokens and utility CSS.
- [decaf-ts/decaf-ts](https://github.com/decaf-ts/decaf-ts) — the full module and plugin catalogue.


### Social

[![LinkedIn](https://img.shields.io/badge/LinkedIn-0077B5?style=for-the-badge&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/TiagoVenceslau/)




#### Languages

![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![NodeJS](https://img.shields.io/badge/Node.js-43853D?style=for-the-badge&logo=node.js&logoColor=white)
![ShellScript](https://img.shields.io/badge/Shell_Script-121011?style=for-the-badge&logo=gnu-bash&logoColor=white)

## Getting help

If you have bug reports, questions or suggestions, please [create a new issue](https://github.com/decaf-ts/for-react/issues/new/choose).

## Contributing

I am grateful for any contributions made to this project. Please read [this](./workdocs/tutorials/Contributing.md) to get started.

## Supporting

The first and easiest way you can support it is by [Contributing](./workdocs/tutorials/Contributing.md). Even just finding a typo in the documentation is important.

Financial support is always welcome and helps keep both me and the project alive and healthy.

So if you can, if this project in any way. either by learning something or simply by helping you save precious time, please consider donating.

## License

This project is licensed under the [Mozilla Public License 2.0 (MPL-2.0)](./LICENSE.md).

By developers, for developers...