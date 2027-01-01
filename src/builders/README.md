# `@decaf-ts/for-react/builders`

Runtime authors and builders: the `DecafModelBuilder` panel (`ngx-decaf-model-builder`) with
live preview, and the GridStack-powered `DecafBuilderDashboard` (`ngx-decaf-builder-dashboard`)
with the `@dashcomponent()` palette catalog, both with theme, types and
`registerBuilderComponents()`. Component docs: [`model/README.md`](./model/README.md) and
[`dashboard/README.md`](./dashboard/README.md).

Mirrors the for-angular `builders` entry. The entry is one bundle, so consumers install the
optional peer `gridstack` and load `gridstack/dist/gridstack.min.css` globally (the root
entrypoint never imports `gridstack`). The legacy `RgxModelBuilder` stays exported from the root
package as a deprecated compatibility surface; `registerBuilderComponents()` replaces its
default `ngx-decaf-model-builder` registration with `DecafModelBuilder` and registers
`ngx-decaf-builder-dashboard`.

## Install

```bash
npm install @decaf-ts/for-react
```

## Usage

```tsx
import React from "react";
import "gridstack/dist/gridstack.min.css";
import {
  DecafBuilderDashboard,
  DecafModelBuilder,
  registerBuilderComponents,
} from "@decaf-ts/for-react/builders";

registerBuilderComponents();

export function ModelAuthoring() {
  return (
    <>
      <DecafModelBuilder
        preview
        onStructuredOutputChange={(definition) => console.log(definition)}
      />
      <DecafBuilderDashboard
        operation="create"
        onSave={(document) => console.log(document)}
      />
    </>
  );
}
```

## Public surface

| Export | Kind | Description |
| --- | --- | --- |
| `DecafModelBuilder` | component | Interactive model builder (`ngx-decaf-model-builder`) with live preview through `DecafRenderer` |
| `DecafBuilderDashboard` | component | GridStack-powered editable dashboard (`ngx-decaf-builder-dashboard`) with palette, settings panel and view mode |
| `DecafBuilderDashboardProps`, `DecafBuilderDashboardHandle` | types | Props and imperative handle of the dashboard builder |
| `DashDocument`, `DashPlacement`, `DashPaletteEntry` | types | Dashboard persistence shape and palette entry |
| `builderDashboardTheme` | constant | Default `IBuilderDashboardTheme` class map |
| `IBuilderDashboardTheme`, `BuilderDashboardMode`, `BuilderDashboardEditButtonPosition`, `DashboardGap`, `DashboardDensity`, `DashboardLayout` | types | Dashboard theme and setting unions |
| `BUILDER_DASHBOARD_EDIT_BUTTON_POSITIONS`, `DASHBOARD_GAP_MARGINS`, `DASHBOARD_CELL_HEIGHTS`, `PALETTE_DRAG_CLASS`, `PALETTE_DRAG_SELECTOR` | constants | Dashboard tuning and palette drag hook constants |
| `dashboardCatalog`, `dashboardPalette`, `isDashboardTagRegistered`, `resolveDashboardEntry`, `DashboardCatalog` | catalog | Palette catalog over the `@dashcomponent()` registry |
| `placementToNode`, `gridNodesToPlacements`, `serializeDocument`, `buildDashboardModel` | functions | Dashboard placement/document/view-model helpers |
| `DecafModelBuilderProps` | type | Public props of the component |
| `modelBuilderTheme` | constant | Default `IModelBuilderTheme` class map |
| `IModelBuilderTheme` | type | Theme slot contract |
| `ModelBuilderBlacklist` | constant | Section keys accepted by the `blacklist` prop |
| `ModelBuilderBlacklistKey` | type | Union of the blacklist keys |
| `ModelConfig`, `PropertyConfig`, `ValidatorConfig`, `UIElementConfig`, `UILayoutConfig`, `UiChildConfig`, `InnerModelErrors`, `ModelBuilderDefinitionState`, `RenderComponentExtra`, `RenderComponentOption`, `RenderComponentExtraKind`, `PropType`, `ComponentTag`, `LayoutCol`, `OrderValue` | types | Builder configuration and event payloads |
| `registerBuilderComponents` | function | Registers `DecafModelBuilder` under `ngx-decaf-model-builder` and `DecafBuilderDashboard` under `ngx-decaf-builder-dashboard` as `display` |

## Compatibility

| Package | Tested range |
| --- | --- |
| `react` / `react-dom` | `>=19` |
| `@ionic/react` | `>=9.1 <10` (peer; reorder group) |
| `gridstack` | `^14` (optional peer; dashboard builder) |
