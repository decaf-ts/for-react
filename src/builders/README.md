# `@decaf-ts/for-react/builders`

Runtime model authoring surfaces: the `DecafModelBuilder` panel (`ngx-decaf-model-builder`)
with live preview, its theme and types, and `registerBuilderComponents()`. Component docs:
[`model/README.md`](./model/README.md).

Mirrors the for-angular `builders` entry. The dashboard builder (`ngx-decaf-builder-dashboard`)
is not ported yet: it waits for the owner decision on installing `gridstack` (optional peer of
for-angular), so this entry imports no optional vendor and adds no dependency. The legacy
`RgxModelBuilder` stays exported from the root package as a deprecated compatibility surface;
`registerBuilderComponents()` replaces its default `ngx-decaf-model-builder` registration with
`DecafModelBuilder`.

## Install

```bash
npm install @decaf-ts/for-react
```

## Usage

```tsx
import React from "react";
import {
  DecafModelBuilder,
  registerBuilderComponents,
} from "@decaf-ts/for-react/builders";

registerBuilderComponents();

export function ModelAuthoring() {
  return (
    <DecafModelBuilder
      preview
      onStructuredOutputChange={(definition) => console.log(definition)}
    />
  );
}
```

## Public surface

| Export | Kind | Description |
| --- | --- | --- |
| `DecafModelBuilder` | component | Interactive model builder (`ngx-decaf-model-builder`) with live preview through `DecafRenderer` |
| `DecafModelBuilderProps` | type | Public props of the component |
| `modelBuilderTheme` | constant | Default `IModelBuilderTheme` class map |
| `IModelBuilderTheme` | type | Theme slot contract |
| `ModelBuilderBlacklist` | constant | Section keys accepted by the `blacklist` prop |
| `ModelBuilderBlacklistKey` | type | Union of the blacklist keys |
| `ModelConfig`, `PropertyConfig`, `ValidatorConfig`, `UIElementConfig`, `UILayoutConfig`, `UiChildConfig`, `InnerModelErrors`, `ModelBuilderDefinitionState`, `RenderComponentExtra`, `RenderComponentOption`, `RenderComponentExtraKind`, `PropType`, `ComponentTag`, `LayoutCol`, `OrderValue` | types | Builder configuration and event payloads |
| `registerBuilderComponents` | function | Registers `DecafModelBuilder` under `ngx-decaf-model-builder` as `display` |

## Compatibility

| Package | Tested range |
| --- | --- |
| `react` / `react-dom` | `>=19` |
| `@ionic/react` | `>=9.1 <10` (peer; reorder group) |
