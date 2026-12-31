# DecafModal

Guide for LLM agents using this component. Read this before writing consumer code or
touching the component internals.

## What it is

`DecafModal` renders one Ionic `IonModal` from `@ionic/react` with the for-angular Flowbite
panel: header row with close/expand controls, scrollable body, inline-content slots, loading
state and dynamic content rendered through `DecafRenderer` (a `model` or a `tag` plus
`globals`). `DecafModalConfirm` extends it with a translated confirmation message, an optional
typed confirmation code gate, alert layout and confirm/cancel buttons.

The folder also ships `modal.helpers.ts` (`presentModal`, `presentModalConfirm`,
`presentModalAlert`) mounting the modal through the overlay host and returning the
`IDecafModal` adapter.

## Consumer API

```tsx
<DecafModal
  isOpen={show}                         // controlled open state
  title="Confirmation"
  tag="ngx-decaf-my-component"          // component rendered via the renderer
  globals={{ operation: "create" }}     // props forwarded to the rendered component
  inlineContent="Are you sure?"         // string | HTMLElement | ReactNode
  inlineContentPosition="bottom"        // "top" | "bottom"
  fullscreen={false}
  expandable={false}
  lightBox={false}
  blank={false}                         // content over the backdrop, no panel surface/padding
  headerTransparent={false}
  headerBackground="transparent"
  showHeader
  showCloseButton
  borders
  options={{ canDismiss: true }}        // merged over DefaultModalOptions
  onWillDismiss={(detail) => undefined}
  onDidDismiss={(detail) => undefined}
  onIsOpenChange={(open) => undefined}
/>
```

Imperative controller (used by `modal.helpers` and tests) through `handleRef`:
`prepare(options?)`, `present()`, `create(props?)`, `cancel()`, `confirm(event?)`,
`handleEvent(event)`, `handleWillDismiss(event)`, `handleExpandToggle()`, `emitWillDismiss(value)`
and `getSnapshot()`. The React 19 `ref` prop is forwarded to the rendered `ion-modal` element.

`DecafModalConfirm` accepts every `DecafModal` prop plus `data`, `role`, `message`,
`alert`, `showCancelButton`, `showConfirmButton`, `buttonColor`, `icon` and
`requireConfirmCode`. Standalone it renders its own `DecafModal` with the title once in the
confirm body; when rendered inside `DecafModal` through the `ngx-decaf-modal-confirm` tag (the
`presentModalConfirm`/`presentModalAlert` and `engine.getModal` path) it renders only the
confirm body and routes its actions through the modal's `onListenEvent` bridge. The helpers
register that tag when the host has not called `registerDefaultComponents` yet.

## Behavior contracts

- **Host options**: `options` is merged over `DefaultModalOptions` and forwarded to the
  `IonModal` (`backdropDismiss`, `showBackdrop`, `animated`, `canDismiss`). Host classes apply
  the variant hooks (`dcf-modal-fullscreen`, `dcf-modal-no-borders`, `dcf-fullscreen-expanded`,
  `dcf-modal-lightbox`, `dcf-modal-expand`, `dcf-modal-no-header`,
  `dcf-modal-header-transparent`, `dcf-modal-no-title`) and the dark palette class.
- **Renderer hops**: `model` wins over `tag`; the model tag resolves through the shared
  `resolveModelComponent` helper in `src/lib/engine/model-resolution.ts` (the method
  `RgxRenderingEngine.resolveModelComponent` delegates to it; the component calls the helper
  directly to keep the engine -> modal helper -> modal component import acyclic). Both render
  one `DecafRenderer` with
  `globals` plus `isModalChild: true` and an `onListenEvent` callback routed to `handleEvent`;
  `tag` renders only with truthy `globals`. Neither source, `inlineContent` nor `children`
  renders the `loadingContainer` with `DecafSpinner`.
- **Inline content security channels**: `string` passes `sanitizeHtmlContent`;
  `HTMLElement` is rebuilt images-only through `extractRenderableImages` (`img`/`svg`/`canvas`
  become inert `<img>` nodes, other content is dropped with a dev warning); a `ReactNode`
  renders as a trusted React child.
- **Events**: field events (`focusEvent`, `blurEvent`, `inputEvent`, `changeEvent`,
  `clickEvent`, `codeChangeEvent`) are ignored by name; any other payload with truthy `data`
  confirms with that payload, otherwise the modal cancels.
- **Lifecycle**: `prepare` merges defaults, instance options and the argument, flags
  `isModalChild` in `globals` (and `globals.props`), adopts `globals.model` when unset and binds
  non-empty `handlers` through `uihandlers`. `present` blurs the active element through
  `removeFocusTrap`. `create` prepares, presents and registers one `popstate` cancel listener.
  `cancel`/`confirm` dismiss through the `IonModal` element; when the controlled modal refuses,
  the open state flips to false and the pending detail is emitted through `onWillDismiss`.
- **Accessibility**: the panel is a `role="dialog"` `aria-modal="true"` section labelled by
  `${uid}-title` when a title exists; the header actions carry translated labels; the title is
  sanitized translated HTML and follows language changes.

## Gotchas (do not regress)

- **`options` merge**: removing the `DefaultModalOptions` merge leaves `canDismiss` and
  `backdropDismiss` undefined and silently blocks dismissal.
- **`inlineContent` HTMLElement is images-only**: never attach the live element or its
  `outerHTML`; that re-enables event handlers.
- **Frozen inputs**: `prepare` must copy `options`/`globals`/`globals.props` instead of
  mutating them.
- **Modal teardown**: a presented `IonModal` can be re-attached by Ionic on a deferred frame
  after unmount; the unmount cleanup neutralizes the element and removes it again.
- **Confirm composition**: never render a nested `DecafModalConfirm` modal inside the modal
  tag path; the `isModalChild`/`onListenEvent` bridge renders only the confirm body so the
  opened dialog is not empty and the title is shown once.

## Testing

Spec: `tests/unit/components/modal.spec.tsx`. Run:

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/modal.spec.tsx
```

Story: `src/lib/components/modal/DecafModal.stories.tsx` (imports `modal.css`).

## Theme override (`theme` prop)

`theme` accepts a partial of `modalTheme`; `mergeTheme` merges it one level deep over the
default theme constant, so only the given slots change. Setting `theme` to `undefined`
restores the defaults.
