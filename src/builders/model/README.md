# DecafModelBuilder (`ngx-decaf-model-builder`)

Guide for LLM agents using this component. Read this before writing consumer code or
touching the component internals.

## What it is

Interactive builder that assembles a Decaf model at runtime: model-level settings (name,
description, `uimodel`/`uilayout`/`uilistmodel` tags plus per-render-component extras) and a
property list where each entry configures validators, `@uielement`, `@uilayoutprop`,
`@uiorder`, `@hideOn`, `pk()` and `@uilistprop` decorators. Building runs the `ModelBuilder`
pipeline; with `preview` enabled the built instance renders live through `DecafRenderer` in
CREATE mode. React port of the for-angular `DcfModelBuilderComponent`; composes the library
controls (`DecafButton`, `DecafIcon`, `DecafInputField`, `DecafSelect`, `DecafCheckbox`,
`DecafTextArea`, `DecafAddProperties`, `DecafRenderer`) and the Ionic reorder group.

Lives in the secondary entry point `@decaf-ts/for-react/builders` (source `src/builders/`).
Register it with `registerBuilderComponents()` (`ngx-decaf-model-builder`, kind `display`).

## Consumer API

```tsx
import React from "react";
import {
  DecafModelBuilder,
  ModelBuilderBlacklist,
} from "@decaf-ts/for-react/builders";

export function ModelAuthoring() {
  return (
    <DecafModelBuilder
      theme={{ root: "custom-root" }}                  // Partial<IModelBuilderTheme>
      preview                                          // live preview panel (default true)
      flavour="ram"                                    // uses() flavour on the built class
      blacklist={[ModelBuilderBlacklist.HIDEON]}       // sections hidden (kept in DOM with `hidden`)
      inputModelConstructor={MyModel}                  // load editor state from a class
      inputModel={modelInstance}                       // or from an instance (constructor wins)
      structuredOutputMode={false}                     // true adds the editor state to the output
      definition={savedDefinition}                     // object or JSON string with a model name
      onStructuredOutputChange={(d) => console.log(d)} // { model } after a successful build
      onModelBuild={(built) => console.log(built)}     // Model on every build
      onChildErrors={(e) => console.log(e)}            // InnerModelErrors from nested builders
    />
  );
}
```

Props mirror the for-angular inputs (`theme`, `preview`, `flavour`, `blacklist`,
`inputModelConstructor`, `inputModel`, `structuredOutputMode`, `definition`) plus the common
React props (`node`, `className`, `uid`, `locale`, `enableDarkMode`, `refreshing`,
`onLocaleChange`, `onRefreshingChange`, `onListen`). Angular outputs map to callbacks:
`structuredOutputChangeEvent` -> `onStructuredOutputChange`, `modelBuildEvent` ->
`onModelBuild`, `childErrorsEvent` -> `onChildErrors`.

Exported types: `DecafModelBuilderProps`, `IModelBuilderTheme`, `ModelConfig`, `PropertyConfig`,
`ValidatorConfig`, `UIElementConfig`, `UILayoutConfig`, `UiChildConfig`, `InnerModelErrors`,
`ModelBuilderDefinitionState`, `ModelBuilderBlacklistKey`, `PropType`, `ComponentTag`,
`LayoutCol`, `OrderValue`, `RenderComponentExtra`, `RenderComponentExtraKind`,
`RenderComponentOption`. `modelBuilderTheme` is the default class map and
`ModelBuilderBlacklist` the section keys accepted by `blacklist`.

The `onStructuredOutputChange` callback fires exactly once at the end of each successful
build. Off by default (`structuredOutputMode` false) the payload is exactly
`{ model: "<trimmed model name>" }`; with `structuredOutputMode` true it is
`{ model, modelConfig, properties }` plus any extra fields loaded through `definition`
(e.g. `instructions`), so a graph node reopened with the saved value shows the authored
definition again. It does not emit when a build fails. The fingerprint of the last applied or
emitted definition skips the builder's own echo, so binding the value back never reloads or
wipes user edits.

The optional `definition` prop (object or JSON string carrying a non-empty string `model`)
restores the editor state without building or emitting: `modelConfig` and `properties`
restore the full definition, a definition with only `model` restores the model name, and
invalid or empty values are ignored. Clearing `definition` while the builder is open is
ignored too. Constructors are not serialized, so a child `model` property comes back with its
saved settings but without the built child: build the child again before the parent, or the
build fails with `errors.missing_child_model`.

## Behavior contracts

- **Build pipeline** (`buildModel`): class decorators first — `uimodel(renderTag)`,
  `uilayout(layoutTag || renderTag, cols, rows, resolvedExtras)` only while the `hasUilayout`
  toggle is set (off clears the `uilayout` metadata instead of decorating, so the
  render-component extras do not apply either), optional `uilistmodel`, optional model
  description (an empty one clears the class description), and `uses(flavour)` when `flavour`
  is set; then per property the primitive attribute (`string`/`number`/`date`/`instance` for
  boolean, or the child constructor for `model` — a `model` property without a built child
  fails with the localized `errors.missing_child_model`), the validators
  (required/min/max/minlength/maxlength/pattern/email/url) and one optional decorator per
  toggle — each applies or CLEARS its metadata when switched off: `description()` (empty
  description clears), `uielement` (off also resets `hideOn` to `[]`), `uilayoutprop(col,row)`,
  the `pk()` primary-key decorator, and `uilistprop(listProp, extraProps)` (kept last so the
  list mapping lands on the final decorated attribute), then optional `uiorder` and
  `hideOn(...)`. After the loop the build sweeps the stale metadata of every renamed property
  (`previousPropertyNames`) out of both the `properties` and the UI reflect buckets. A model
  without any primary key fails with the localized `errors.missing_primary_key`. Failures
  populate `buildError` (rendered with `role="alert"`) and clear `builtModel`; successes fill
  `buildInfo`.
- **Decorator toggles**: `uielement` reads as ON when `undefined` (legacy configs);
  `uilayoutprop` and `uilistpropOn` read as OFF when `undefined`. When `uilistpropOn` is set,
  the list slot NAME comes from the `listProp` select and extra props come from the embedded
  `DecafAddProperties`.
- **Input model loading** (`inputModelConstructor` / `inputModel`): the constructor wins over
  the instance; `loadInputModel` reads the model-level `uimodel`/`uilayout`/`uilistmodel`
  tags and per-property `uielement`/`uilistprop`/`uilayoutprop`/`hidden`/`order`/description/
  validation/design-type metadata back into the editor, mapping the primary key through the
  `DBKeys.ID` property metadata. The effect only reacts to IDENTITY changes — re-setting the
  same instance never wipes user edits. After a build whose generated class name matches the
  input class, `mergeModelMetadata` folds the fresh `properties`/`validation`/`ui` buckets into
  the registered class (its repositories and database decorators stay).
- **Single primary key** (`handlePrimaryKeyChange`): a model declares at most one — checking
  one property clears the flag from every other; the property header shows the `pk` badge.
- **Default values**: each property may carry a default; the build coerces per type (empty
  string = no default, numbers must be finite, dates parse from string/number, booleans must
  be real booleans — an invalid value fails the build with a localized `errors.invalid_*`)
  and the built model is a subclass whose constructor re-assigns every default per instance
  (shared `Date` defaults are copied) while keeping the generated class name.
- **Extra render props**: booleans always carry (string `'true'` coerced), numbers fall back
  to declared defaults, texts must be non-empty, and page `titles` parse from a comma-separated
  raw string into section objects.
- **Label auto-sync**: renaming a property keeps the auto-generated capitalized label in sync
  until the user set an explicit label.
- **Numeric coercions**: empty layout row/`layoutCols`/`layoutRows` fall back to `1`; empty
  order number and validator bounds clear to `null`.
- **Child models** (`type: 'model'`): switching the data type to `model` resets the default
  value and wires `uiChild` (tag, isArray, serialize, extra props via `DecafAddProperties` with
  `readonlyProperties=['name','multiple']`, and a nested `DecafModelBuilder` with
  `flavour="ram"` and no preview). Nesting is detected through `ModelBuilderParentContext`
  (React replacement of the Angular `MODEL_BUILDER_PARENT` DI token): a nested builder hides
  its build button, shows the "built automatically" line and rebuilds on every configuration
  change through a 500 ms debounce; its errors join the parent's `canBuild` and button label.
- **Reorder**: `IonReorderGroup` drag (`onIonReorderEnd`) plus ArrowUp/ArrowDown on the drag
  handle (`[data-prop-handle] button`); every move renumbers `layout.orderNum` in lockstep
  with the list order.

## Gotchas (do not regress)

- **Extra render props must ride on the `uilayout` call, not `uimodel`**: the engine merge
  (`toFieldDefinition`) shallow-merges class decorators with the uilayout props object
  winning, so props on `uimodel` are dropped whenever a `uilayout` is present.
- **`listProp` is optional per property** — nothing enforces a slot at build time.
- **Metadata cleanup is build-time and rename-driven**: renaming a property queues the old
  name in `previousPropertyNames`; the NEXT build sweeps it.
- **Every tag the builder can render must be engine-registered before preview**
  (`registerDefaultComponents()`); removing entries breaks the preview at render time.
- **Property ordering matters**: decorators apply in array order; `uilistprop` is pushed last.
- **Hidden sections use the `hidden` attribute on native wrappers**, keeping labels in the
  DOM; `Decaf*` controls do not forward HTML attributes.
- **The build button label lists the errors** (`getErrors` join) while the model is not
  buildable and properties exist; it reads the standard label otherwise.
- **The build button stays at content width.** The Angular template passes `expand="block"`, but
  the Angular `ngx-decaf-button` host wraps the inner button in a content-sized `div`, so the
  rendered button is content width (`140.7 x 36` at 1280) inside the full-width flex column. The
  React `DecafButton` renders its `<button>` directly as a flex child, so it needs
  `className="self-start"` and no `expand="block"` to match that box (`M3` review fix); do not
  drop `self-start` or add `expand="block"` back.
- **Nested-builder detection is context-based**, never a DOM tag walk: the diagrams host
  wrapper shares the `ngx-decaf-model-builder` tag.
- **`structuredOutputMode` false keeps `{ model }` only**.
- **Definition echoes are fingerprint-skipped**.
- **Per-property action names are row-specific**: move up, move down, remove and reorder carry
  translated `aria-label`s built from the action and the row's property name (or `(unnamed)`).

## Testing

Spec: `tests/unit/builders/model-builder.spec.tsx` — property reordering, structured-output
emission, primary-key semantics, default values, decorator toggles and metadata cleanup, model
settings parity, input model loading, child builder detection and child models, blacklist,
a11y contracts and the i18n key contract. The ascii-kit ported upstream specs live under
`tests/unit/ascii-kit/kit/`.

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/builders/model-builder.spec.tsx
```

Stories: `src/builders/model/DecafModelBuilder.stories.tsx`.

## Theme override (`theme` prop)

`DecafModelBuilder` exposes `theme?: ThemeOverride<IModelBuilderTheme>`, merged one level deep
over `modelBuilderTheme` by `mergeTheme`; slots not overridden keep their defaults.
