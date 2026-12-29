# Shape proposals - R09 overlays

Three shape choices in this row admit more than one valid form: how the modal and offcanvas content reaches the
legacy renderer until R13, how the imperative helpers and services mount React overlays without an engine host API,
and how inline content plus the confirm-code field satisfy the security and form-element gaps. Three lenses are
written for each before judging any of them.

## A. Modal and offcanvas content rendering until R13

Today for-react has `RgxComponentRenderer` (`tag` + `globals`) and `RgxModelRenderer` (`model` through the legacy
engine) and `RgxRenderingEngine.resolveModelComponent`. For-angular renders modal/offcanvas content through its
`ngx-decaf-renderer` with `model`/`tag` and a `listenEvent` output. R12 creates `DecafRenderer`/`useRgxRenderable`;
the roadmap row says modal content renders through `RgxComponentRenderer` until R13.

### A-P1 - minimal and local: tag path through RgxComponentRenderer, model path through RgxModelRenderer

- **Where it changes:** `DecafModal`/`DecafOffcanvas` render `tag` with `RgxComponentRenderer` and `model` with the
  existing `RgxModelRenderer`.
- **Blast radius:** the two component folders and their specs; no engine change.
- **Pros:** reuses the exact legacy component for each content kind; model content works today through the legacy
  engine.
- **Cons:** contradicts the roadmap note that modal content renders through `RgxComponentRenderer`; `RgxModelRenderer`
  renders through `RgxRenderingEngine.render` and wraps in a `div`, giving the two paths different wiring and no single
  place to attach the `onListenEvent` bridge.
- **Risk:** medium review refusal against the roadmap row and two content paths to verify.

### A-P2 - at the boundary: both paths resolve a tag and render through RgxComponentRenderer with an onListenEvent bridge

- **Where it changes:** the modal/offcanvas body resolves the model tag through
  `RgxRenderingEngine.resolveModelComponent(model)` (and uses `tag` directly otherwise), renders one
  `RgxComponentRenderer` with `globals` plus `isModalChild: true` and an `onListenEvent` callback routed to
  `handleEvent`; no content source renders the loading container.
- **Blast radius:** the two component folders, their helpers and specs; `RgxComponentRenderer` unchanged.
- **Pros:** matches the roadmap note one for one (one renderer, one event bridge), keeps model/tag precedence and
  loading rules identical to for-angular, and the adapter is replaced in one place when R12/R13 lands.
- **Cons:** resolves the model tag via the engine static rather than rendering through the engine's legacy `render`;
  the `onListenEvent` callback is a React-specific bridge until `DecafRenderer` exists.
- **Risk:** low; `resolveModelComponent` is a pure reader and the bridge is proven by event-routing specs.

### A-P3 - structural: add a `DecafRenderer`-shaped event sink to `RgxComponentRenderer` now

- **Where it changes:** `src/lib/components/component-renderer/RgxComponentRenderer.tsx` gains an `onEvent`/sink prop
  and model resolution, shared by modal, offcanvas and later rows.
- **Blast radius:** the shared component renderer used by legacy paths and specs; R01/R12 ownership boundary.
- **Pros:** one shared content bridge for every consumer.
- **Cons:** edits a shared legacy component that R13 deletes, crosses into R12's renderer work early and risks
  changing legacy callers outside the row.
- **Risk:** medium scope creep and cross-row ownership friction.

### Judgement

**Chosen: A-P2.** The modal and offcanvas resolve model/tag to one `RgxComponentRenderer` with the `onListenEvent`
bridge, matching the roadmap note and for-angular precedence. A-P1 loses because it contradicts the roadmap row and
splits the two content kinds; A-P3 enlarges a shared component R13 will delete and crosses R12 ownership.

## B. Imperative overlay mounting for the helpers, engine and services

for-react has no engine `createHostComponent`/`destroyHostComponent`; the legacy `presentRgxModal` and
`RgxSpinner`/`RgxToast` write DOM markup by hand. The new components are React trees (`DecafModal`, `DecafLoading`,
`DecafToast`) that must be presented imperatively (`engine.getModal`, `presentModal*`, `getRgxToast`,
`getRgxSpinner`).

### B-P1 - minimal and local: keep hand-written DOM mounting in each service

- **Where it changes:** `RgxSpinner`, `RgxToast` and the modal helper keep creating elements and writing markup with
  `document.createElement`/`innerHTML`.
- **Blast radius:** the three util/helper files only.
- **Pros:** no React root management; smallest code change per file.
- **Cons:** duplicates the component theme markup, breaks `IDecafToast`/`IDecafSpinner` parity (they must mount
  `DecafToast`/`DecafLoading`), loses accessibility and theme override behaviour, and the modal helper duplicates the
  legacy portal the row deletes.
- **Risk:** high; would fail the component-parity criteria and re-create legacy code.

### B-P2 - at the boundary: local `overlay-host.ts` mounting React trees with `createRoot`/`flushSync`

- **Where it changes:** `src/lib/utils/overlay-host.ts` exports `mountOverlay(element)` appending a host `div` and
  rendering through `react-dom/client` `createRoot`; `presentModal`/`presentModalConfirm`/`presentModalAlert`,
  `RgxToast` and `RgxSpinner` render `DecafModal`/`DecafToast`/`DecafLoading` through it and unmount 50 ms after
  dismissal; the engine lazily imports `presentModal` and returns the adapter, delegates `getToast`/`getSpinner` to
  the singleton facades.
- **Blast radius:** `src/lib/utils/{overlay-host,RgxSpinner,RgxToast}.ts`, `modal.helpers.ts`, the three components
  and the engine methods; the host helper is new and internal.
- **Pros:** every overlay renders the real component (theme, i18n, accessibility), the helper is one place to guard
  SSR and clean up hosts, and no engine-core API is added.
- **Cons:** `createRoot` + `flushSync` is an imperative React boundary; tests must await the flush; the adapter
  object must expose the `IDecafModal` surface.
- **Risk:** low; jsdom tests cover mount/unmount, SSR and host cleanup.

### B-P3 - structural: add `createHostComponent`/`destroyHostComponent` to the engine core

- **Where it changes:** `RgxRenderingEngine` (and possibly `render-tree`) gains host component creation/destruction
  APIs mirroring for-angular's engine; overlay helpers and services use them.
- **Blast radius:** engine core (R01 ownership, W3 shared), its specs and the forest of legacy callers; new public
  engine API.
- **Pros:** closest parity with for-angular's engine surface; reusable by R12/R13.
- **Cons:** a new engine API outside the row's ownership with no approved contract; risks circular imports between
  engine and component folders; larger blast radius than the row needs.
- **Risk:** medium-high ownership conflict and API churn.

### Judgement

**Chosen: B-P2.** The local overlay host keeps every overlay on the real React components and confines the DOM
mounting to one guarded helper, with the engine only delegating and lazily importing. B-P1 loses because it breaks
component parity and keeps legacy markup; B-P3 adds an unapproved engine API outside the row.

## C. Inline content trusted channel and the confirm-code input

For-angular's modal has three inline-content channels (sanitized string, images-only `HTMLElement`, developer-trusted
`SafeHtml`) and its confirm dialog uses `ngx-decaf-input` for the typed confirmation code. React has no `SafeHtml`, and
for-react has no input field yet (R10 owns form elements).

### C-P1 - minimal and local: string and HTMLElement channels only; native input for the code

- **Where it changes:** `DecafModal.inlineContent` accepts `string | HTMLElement` (string sanitized, HTMLElement
  images-only), no developer-trusted channel; `DecafModalConfirm` renders a native `<input type="text">` styled with
  `modalConfirmTheme.codeInput` for the code gate.
- **Blast radius:** the modal folder and specs.
- **Pros:** smallest surface; every inline channel is sanitized or inert by construction; no dependency on R10.
- **Cons:** drops the for-angular `SafeHtml` case (C11 coverage gap); React consumers with trusted JSX have no channel,
  and `children`/model/tag cover only some uses.
- **Risk:** low security, medium parity gap.

### C-P2 - at the boundary: add `ReactNode` as the trusted channel; native input until R10

- **Where it changes:** `DecafModal.inlineContent: string | HTMLElement | ReactNode`; string passes
  `sanitizeHtmlContent`, `HTMLElement` passes the exported pure `extractRenderableImages`, `ReactNode` renders as a
  React child (the React-native trusted channel replacing `SafeHtml`); `DecafModalConfirm` renders a native
  `<input type="text">` with translated label, `aria-describedby`, `autocomplete="one-time-code"`, `maxLength` and
  `codeInput` classes until R10 can swap `DecafInput`.
- **Blast radius:** the modal folder and its specs; no catalog change (keys exist from R02).
- **Pros:** every for-angular channel maps to a React-native equivalent, the sanitizer stays the only HTML path, and
  the code gate is fully testable now.
- **Cons:** `ReactNode` is a broader trusted channel than `SafeHtml` (any React element, not raw HTML) and should be
  documented as developer-trusted; the native input is replaced by R10 later.
- **Risk:** low; the security specs prove the string and element channels.

### C-P3 - structural: add a branded `SafeHtml` type and a shared input field now

- **Where it changes:** `shared/types.ts` gains a `SafeHtml` branded string and `src/lib/components/form-elements/`
  (R10 ownership) gains an input component used by the confirm dialog.
- **Blast radius:** shared types and an R10-owned folder; new public API and extra component before its row.
- **Pros:** closest to for-angular's `SafeHtml` naming and avoids the later native-input swap.
- **Cons:** pulls R10 work into R09, crosses scopes/ownership and adds a branded type React does not need.
- **Risk:** medium scope creep.

### Judgement

**Chosen: C-P2.** `ReactNode` is the React-native trusted channel and the native confirm-code input carries the
full accessibility contract until R10. C-P1 loses because it drops the developer-trusted case; C-P3 pulls R10
ownership into this row for no security gain.
