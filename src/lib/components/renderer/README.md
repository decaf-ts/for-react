# DecafRenderer (`ngx-decaf-renderer`)

The renderer turns a decorated model, an explicit tag or a prepared definition into a component
tree through the React rendering engine. `useRgxRenderable` owns selection, record loading,
event routing and session ownership; `DecafRenderer` adds the host element, theme override and
projected content.

## Inputs

```tsx
import { DecafRenderer } from "@decaf-ts/for-react";

<DecafRenderer model={product} operation="read" onListen={(event) => console.log(event)} />

<DecafRenderer tag="ngx-decaf-card" props={{ title: "Rendered by tag" }} />

<DecafRenderer model={product} tag="app-custom-form" operation="update" />

<DecafRenderer definition={childDefinition} session={parentSession} />
```

`model` accepts a model instance or a registered model name; `tag` accepts a registered selector
or a component type; `definition` renders a prepared child definition through a shared session.
`modelName`, `modelId`, `operation`, `handlers`, `props`, `globals`, `parentForm`, `session`,
`notification`, `transactionHandler`, `isModalChild`, `locale`, `uid`, `className`, `theme`,
`content` and `onListen` keep the renderer contract. `children` carries structural
`ReactFieldDefinition[]` for a direct component source; consumer markup uses `content`.

## Sources and selection

- A lone `tag` renders that component with the merged context as props and `children` as its
  child definitions.
- A lone `model` selects the component resolved by the model's `@uimodel` or `@uilistmodel`
  decoration.
- With both `model` and `tag`, an operation selects the model source with `tag` as the explicit
  component override; no operation selects the component source.
- Operation comes from `operation`, then `globals.operation`, then the model default (form-only
  models resolve to `create`; list models keep no operation).
- Props precedence is globals siblings, wrapped `globals.props`/`globals.item`, the `item` key,
  then `props`; the root node merges class props < globals < props.
- A model source root receives the rendered model as its `model` prop unless the caller supplied
  `model` in `props` or `globals`; a component source keeps a caller `model` prop unchanged.
- Without `model`, `tag` or `definition` the renderer renders nothing.

## Refresh

READ, UPDATE and DELETE model sources with a non-blank `modelId` call `load(modelId)` once per
refresh key `JSON.stringify([modelName, operation, String(modelId)])`. The hook returns no root
until that load resolves and builds the tree with the loaded record. Props and globals changes
keep the loaded record for the same key; a new model name, operation or id loads once again.
CREATE and non-CRUD operations do not load and render the supplied model instance. A failed or
missing read sets `errorMessage` to `errors.not_found`, renders the original model and drops any
previously loaded record. `refreshing` is true while a load is pending.

## Session ownership

A root renderer owns its render session and destroys it on unmount or when its inputs change
(`destroyed: true`). A definition renderer with a parent `session` builds its node through
`RgxRenderingEngine.renderNode`, attaches to the parent only while its view is mounted, installs
no second sink and never destroys the parent session.

## Projection

`content` is projected inside the resolved component after the node's own children, through the
optional `children` pass-through of `RgxNodeView`. A leaf component renders both its own title and
the projected content inside its own element.

## Event bubbling

The owned session sink normalizes each event to
`{ component, isModalChild, ...payload, name }`; a string payload `name` wins only when the
payload also carries one of `component`, `role`, `handler` or `handlers`. Declared and custom
handlers run through `useRgxModel.handleEvent`, `SubmitEvent` runs the transaction pipeline and
an unmatched event reaches `onListen` once with the normalized payload. Nothing bubbles after the
renderer unmounts.

## Theme override

`theme` accepts a partial of `IRendererTheme` merged one level over `rendererTheme` by
`mergeTheme`. The renderer has no visual slots of its own; the theme `base` and `className` are
applied to the host `<div>` carrying `id={uid}`.

```tsx
<DecafRenderer tag="ngx-decaf-card" theme={{ base: "custom-class" }} />
```

Specs: `tests/unit/components/renderer.spec.tsx`, `renderer-contract.spec.tsx` and
`tests/unit/hooks/useRgxRenderable.spec.tsx`. Story examples live in `DecafRenderer.stories.tsx`.
