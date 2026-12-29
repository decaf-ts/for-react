# Overlays

**Approved**: 2026-12-29 - user: "Pronto, segue sem narrar. Só me diz X% de 100% feito, previsão, N horas. Commit puxa cada entrega." (team mode: plan review waived; verification is the team reviewer's)
**Break the plan:** round 1 - critical: 0 - the break pass found no critical gap; it added the `onListenEvent` content bridge, the confirm-code native input stopgap, the `presentModal` adapter on the server, the toast inline context and the engine lazy import to the criteria and doors.

Row R09 of [the program roadmap](../for-react-new-pattern-program/roadmap.md). Rules: [POLICY.md](../for-react-new-pattern-program/POLICY.md).
Checks: [checks.md](checks.md). Reference: for-angular `dade7939` (`DECAF-26_newForAngular`; moved from `b618a724`;
the R09 reference paths are unchanged between the two commits - `evidence/reference-delta.md`).

## Problem

An application that uses `@decaf-ts/for-react` has no overlay components that follow the current for-angular
contract: there is no `DecafModal`, `DecafModalConfirm`, `DecafOffcanvas` or `DecafToast`, no `modal.helpers`
presentation helpers, and no component-backed spinner or toast services. The legacy `RgxModal`
(`src/lib/components/modal/RgxModal.tsx`) is a plain `div` portal with no `theme.ts`, README, story, component spec
or `ngx-decaf-*`-pattern contract, no Ionic `ion-modal` (AD-014), no header expand/lightbox/inline-content variants
and no `prepare`/`create` lifecycle; the legacy `utils/RgxSpinner.ts` appends a `div` to `document.body` instead of
rendering the existing `DecafLoading`, and `utils/RgxToast.ts` builds ad-hoc toast markup instead of using a
`DecafToast` component. The engine's `getModal` returns `presentModalBridge`
(`src/lib/engine/RgxRenderingEngine.tsx:57`) built on the legacy modal; the shared type module lacks `ToastPosition`,
`ToastOptions` and `ActionRole`, `ActionRoles` lacks `close` and the CRUD role keys, and the constants module lacks
`DefaultModalOptions`, `DEFAULT_SPINNER_OPTIONS` and `DEFAULT_TOAST_OPTIONS`. `src/lib/components` has no offcanvas
or toast folder.

The people who pay are application authors and the later component rows R10, R11, R13, R14 and R15: R11 opens the
pin modal, select options and date pickers in modals and uses `RgxSpinner`/`RgxToast` feedback; R13 renders CRUD
forms and confirms destructive actions through `DecafModalConfirm`; R14 uses `DecafOffcanvas` for row detail and
`RgxToast` for feedback; R15 wires shell menus over the offcanvas and modal layers. The evidence is the for-angular
sources at `dade7939` (`src/lib/components/{modal,offcanvas,toast}/`, `src/lib/utils/{NgxSpinner,NgxToast}.ts`,
`src/lib/engine/NgxRenderingEngine.ts:417-480`, `src/lib/shared/{types,constants}.interfaces.ts` fragments), the
legacy for-react files above and their callers (`src/lib/components/index.ts`, `register-defaults.ts`,
`utils/index.ts`, `handlers/RgxTransactionHandler.ts`, `tests/unit/{surface,components,utils,security-f2-html-sinks}`).

When this ships, an application renders the four overlay components with the for-angular input names, byte-identical
theme class maps, `theme` overrides, translated titles and messages, IonModal-based modal lifecycle and
`RgxComponentRenderer` content until R13, keyboard/focus/outside-click contracts for the offcanvas and toast, the
component-backed `RgxSpinner`/`RgxToast` services and the engine `getModal`/`getToast`/`getSpinner`; the legacy
`RgxModal` markup and `presentModalBridge` leave with their callers migrated; and the ported overlay stylesheets
ship in `lib/styles.css`.

## Must never

| Must never | Mechanism | Criterion |
| --- | --- | --- |
| An inline-content, title or message string reaches the DOM unsanitized | `sanitizeHtmlContent` before every `dangerouslySetInnerHTML`; HTMLElement content rebuilt images-only through `extractRenderableImages` | 14, 21, 62 |
| A server render reads `window` or `document` | effects, guarded reads and document listeners only in effects/handlers; `renderToStaticMarkup` check without `window` | 10, 27, 51, 53 |
| A removed legacy modal stays exported or aliased | `RgxModal.tsx` deletion, barrel and registration updates, negative exports, no alias (W6) | 54, 55, 57 |
| The engine statically imports a component module or keeps `presentModalBridge` | lazy import of the modal helper inside `getModal`; no modal-folder import in `RgxRenderingEngine.tsx`; `test:circular` green | 56, 57 |
| An overlay mutates its caller props or a frozen object | pure derivations; deep-frozen props spec case where supplied | 17, 22 |

## External behavior

The modal and modal confirm render through `@ionic/react` `IonModal` (Ionic 9.1.2 installed, AD-014, I3); the
offcanvas uses the native Popover API (`showPopover`/`hidePopover`) guarded by feature detection; the toast uses
`requestAnimationFrame`, `setTimeout` and CSS transitions; the toast and loading overlays mount into a host `div`
through `react-dom/client` `createRoot`. None of the components calls a third-party service.

States: the modal is closed (IonModal not open) or open (panel mounted inside `ion-modal`); the confirm modal is
plain or alert, optionally gated by a typed confirmation code; the offcanvas is closed (`inert`, `aria-hidden`) or
open, in `slide`/`push`/`none` mode, with or without the overlay mask, and optionally lifted into the top layer
(`fullscreen`); the toast is not rendered, presenting (animated 200 ms enter), visible with a countdown or
indefinite, or hiding (animated 250 ms exit); the spinner overlay is absent or visible through `DecafLoading`.

## Shape

This reuses the R06/R07/R08 component pattern and helpers (`mergeTheme`/`ThemeOverride`,
`expectThemeOverrideRendered`), `useRgxBase`/`useTranslate`, `sanitizeHtmlContent`, `generateRandomValue`,
`removeFocusTrap`, `getLogger`, `DecafButton`, `DecafIcon`, `DecafSpinner`, `DecafLoading`, `RgxComponentRenderer`,
`RgxRenderingEngine.resolveModelComponent` and the `@decaf-ts/ui-decorators` `IDecafModal`/`IDecafToast`/
`IDecafSpinner` contracts; it duplicates none of them. The rules that change an outcome (inline-content image
extraction, option merging, role resolution, button color/fill resolution, event routing, toast lifecycle, spinner
progress, offcanvas class lists and overlay host mounting) run in plain functions or effects reachable by Jest
without a browser; every class map lives in a type-only theme module.

1. a consumer, story or engine node renders one of the four R09 components or calls `getRgxSpinner`/`getRgxToast`
   with props, `theme` and `children`; each component reads `mergeTheme` (exists) for its resolved theme and
   `useTranslate` (exists) for visible strings, and `RgxSpinner`/`RgxToast` mount `DecafLoading`/`DecafToast`
   through the overlay host (door 8)
2. `DecafModal` (door 3) renders one `IonModal` from `@ionic/react` (exists, 9.1.2) with the resolved option props,
   the Flowbite panel built from `modalTheme` (door 3) and `DecafButton`/`DecafIcon` (exists)
3. `DecafModal` resolves its body through the content sources (door 5): string/HTMLElement/React `inlineContent`
   through the security channels (door 4), or `tag`/`model` through `RgxComponentRenderer` (exists) with an
   `onListenEvent` callback that routes into `handleEvent`; no source renders the loading container with
   `DecafSpinner` (exists)
4. `DecafModal` cancel/confirm and `onWillDismiss` write `isOpen` and the dismissal detail; the imperative
   `presentModal`/`presentModalConfirm`/`presentModalAlert` helpers (door 8) mount it in an overlay host (door 8) and
   return the `IDecafModal` adapter the engine `getModal` (exists) returns
5. `DecafModalConfirm` (door 6) renders `DecafModal` with the merged `modalTheme` + `modalConfirmTheme`, resolves the
   translated confirmation message, the icon badge and the confirm-code gate, and confirms or cancels through the
   modal lifecycle; `presentModalConfirm`/`presentModalAlert` (door 8) open it with the confirm/alert classes
6. `DecafOffcanvas` (door 7) renders its own root, mask, panel, header, body and footer from `offcanvasTheme`, its
   `model`/`tag` through `RgxComponentRenderer` (exists) and its document listeners, focus containment, scroll lock,
   outside-click and Popover API top layer in effects (exists)
7. `DecafToast` (door 3) renders its container, surface, icon badge, content, buttons and close control from
   `toastTheme` and drives `present`/`dismiss`/`onWillDismiss`/`onDidDismiss` through its `isOpen` state machine and
   ref handle; `RgxToast` (door 8) mounts it through the overlay host (door 8) and `RgxSpinner` (door 8) mounts
   `DecafLoading` through the same host
8. `RgxRenderingEngine.getToast`/`getSpinner` (exists) delegate to the `RgxToast`/`RgxSpinner` singletons and
   `getModal` (exists) lazily loads `presentModal` (door 8); `presentModalBridge` is deleted (door 8); the ported
   `modal.css`, `offcanvas.css` and `toast.css` (door 2) are imported by their stories and bundled by
   `scripts/bundle-styles.mjs` (exists); `registerDefaultComponents` (exists) registers the four tags and the barrels
   (exists) export the new surface; legacy `RgxModal.tsx` leaves with its callers moved (door 2)

```mermaid
flowchart TD
    A["consumer, story or engine node"] -->|1| B["DecafModal, DecafModalConfirm, DecafOffcanvas, DecafToast (door 3, door 6, door 7)"]
    B -->|1| C["mergeTheme, useTranslate, useRgxBase (exists)"]
    B -->|2| D["IonModal from @ionic/react (exists)"]
    B -->|2| E["modalTheme, modalConfirmTheme, offcanvasTheme, toastTheme (door 3, door 6, door 7)"]
    M["DecafModal (door 3)"] -->|3| N["RgxComponentRenderer and RgxRenderingEngine.resolveModelComponent (exists)"]
    M -->|3| O["extractRenderableImages and sanitizeHtmlContent (exists, door 4)"]
    M -->|3| P["DecafSpinner, DecafButton, DecafIcon (exists)"]
    Q["presentModal, presentModalConfirm, presentModalAlert, presentModalBridge removal (door 8)"] -->|4| M
    Q -->|4| H["overlay-host.ts (door 8)"]
    R["DecafModalConfirm (door 6)"] -->|5| M
    S["DecafOffcanvas (door 7)"] -->|6| N
    T["DecafToast (door 3)"] -->|7| U["toast lifecycle and handle"]
    V["RgxToast and RgxSpinner (door 8)"] -->|7| H
    V -->|7| W["DecafToast (door 3) and DecafLoading (exists)"]
    X["RgxRenderingEngine.getModal, getToast, getSpinner (exists)"] -->|8| Q
    X -->|8| V
    Y["modal.css, offcanvas.css, toast.css (door 2)"] -->|8| Z["scripts/bundle-styles.mjs (exists)"]
    AA["legacy RgxModal.tsx (door 2)"] -->|8| AB["barrels, register-defaults, surface, rendering, components, security-f2, utils specs (exists)"]
```

**Changes underneath**

| Front | What changes |
| --- | --- |
| domain | `RgxModal` meant the legacy portal `div` with `RgxModalConfirm`, `presentRgxModal` and `PresentedModal`; `DecafModal`, `DecafModalConfirm`, `DecafOffcanvas` and `DecafToast` now mean the for-angular `ngx-decaf-*` components; `RgxSpinner` and `RgxToast` keep their util names but become `IDecafSpinner`/`IDecafToast` facades over `DecafLoading`/`DecafToast`; `RgxRenderingEngine.getModal` returns a presented `IDecafModal` adapter from `presentModal`, no bridge |
| shared types | `src/lib/shared/types.ts` gains `ToastPosition`, `ToastOptions` and `ActionRole` and re-exports the ui-decorators overlay types (door 1); `src/lib/engine/constants.ts` `ActionRoles` gains `close` and the CRUD role keys; `src/lib/utils/constants.ts` gains `DefaultModalOptions`, `DEFAULT_SPINNER_OPTIONS`, `DEFAULT_TOAST_OPTIONS` (door 1) |
| stored data | nothing to migrate - no persisted schema, storage key or repository record changes; the ported stylesheets are static CSS and the overlay host is an in-memory `div` |
| readers | `src/lib/components/index.ts`, `src/lib/components/register-defaults.ts`, `src/lib/utils/index.ts`, `src/lib/engine/RgxRenderingEngine.tsx`, `src/lib/handlers/RgxTransactionHandler.ts`, `tests/unit/surface.spec.ts`, `tests/unit/rendering.spec.tsx`, `tests/unit/components.spec.tsx`, `tests/unit/security-f2-html-sinks.spec.tsx`, `tests/unit/utils.spec.tsx` read the removed or added symbols |
| shared code | `src/lib/components/modal/RgxModal.tsx` removed (types `RgxModalProps`, `RgxModalConfirmProps`, `RgxModalDismissDetail`, `PresentedModal` and helpers `presentRgxModal`, `presentModalConfirm`, `presentModalAlert` re-exported from it); callers (`grep -rn "RgxModal\|presentRgxModal\|PresentedModal\|RgxModalProps\|RgxModalConfirm" src tests demo`): `src/lib/components/index.ts:43`, `src/lib/components/register-defaults.ts:29,80-81`, `src/lib/engine/RgxRenderingEngine.tsx:51-102,689-693`, `src/lib/components/modal/RgxModal.tsx`, `tests/unit/surface.spec.ts:56-57`, `tests/unit/components.spec.tsx:11,149-151`, `tests/unit/security-f2-html-sinks.spec.tsx:16,74` - each updated in criteria 54 and 55; `presentModalConfirm`/`presentModalAlert` move to `modal.helpers.ts` with the same names |

Data: none - the components render props, CSS is static and no stored entity, schema or browser key is written
except the transient offcanvas body scroll-lock restored on close.

## Surface

None - the components, hooks, helpers and services are package exports; their prop and module contracts are the
`Landing` doors and the `Criteria` sections.

## Landing

| One-way door | Literal shape | Alternative rejected |
| --- | --- | --- |
| 1. Shared vocabulary, roles and defaults | `src/lib/shared/types.ts` adds `export type ToastPosition = "top" \| "bottom" \| "middle"`, `export type ToastOptions = Partial<{ message: string; header: string; color: ToastColor; duration: number; position: ToastPosition; animated: boolean; className: string; cssClass: string \| string[]; buttons: IToastButton[]; icon: string; layout: ToastLayout; translucent: boolean }>`, `export type ActionRole = (typeof ActionRoles)[keyof typeof ActionRoles]` (importing `ActionRoles` from `../engine/constants.js`) and `export type { DecafSpinnerOptions, DecafToastOptions, DecafToastRole, IDecafToast, IDecafSpinner } from "@decaf-ts/ui-decorators"`; `src/lib/engine/constants.ts` `ActionRoles` becomes `{ cancel: "cancel", confirm: "confirm", submit: "submit", clear: "clear", close: "close", back: "back", [OperationKeys.CREATE]: OperationKeys.CREATE, [OperationKeys.READ]: OperationKeys.READ, [OperationKeys.UPDATE]: OperationKeys.UPDATE, [OperationKeys.DELETE]: OperationKeys.DELETE } as const`; `src/lib/utils/constants.ts` adds `DefaultModalOptions = { component: "", showBackdrop: true, backdropDismiss: false, animated: true, canDismiss: true, showBackdropTapClose: true, focusTrap: true }`, `DEFAULT_SPINNER_OPTIONS: DecafSpinnerOptions = { cssClass: "decaf-loading", duration: undefined, message: "Loading...", spinner: "crescent", backdropDismiss: false, showBackdrop: true, animated: true }` and `DEFAULT_TOAST_OPTIONS: Partial<DecafToastOptions> = { duration: 3000, position: "top", animated: true }`; `src/lib/public-apis.ts` keeps re-exporting the shared types, engine constants and utils modules | Declaring the overlay unions or defaults inside the component folders or utils (for-angular shares them from `shared/types` and `shared/constants`, R10/R11/R14/R15 import `ToastOptions`/`ActionRole` and the singleton defaults from those modules) or keeping the legacy `RgxToastOptions`/`RgxSpinnerOptions` shapes (C6 requires the for-angular input names and defaults, and the `IDecafToast`/`IDecafSpinner` interfaces demand the ui-decorators field names) |
| 2. Component and util folders, stylesheets, registration and legacy removal | `src/lib/components/modal/` holds `DecafModal.tsx`, `DecafModalConfirm.tsx`, `modal.helpers.ts`, `theme.ts`, `modal.css`, `README.md`, `DecafModal.stories.tsx`, `DecafModalConfirm.stories.tsx`; `src/lib/components/offcanvas/` holds `DecafOffcanvas.tsx`, `theme.ts`, `offcanvas.css`, `README.md`, `DecafOffcanvas.stories.tsx`; `src/lib/components/toast/` holds `DecafToast.tsx`, `theme.ts`, `toast.css`, `README.md`, `DecafToast.stories.tsx`; `src/lib/utils/` holds `overlay-host.ts`, rewritten `RgxSpinner.ts` and `RgxToast.ts`; `src/lib/components/modal/RgxModal.tsx` is deleted with no alias (W6); `RgxModal`, `RgxModalConfirm`, `presentRgxModal`, `PresentedModal`, `RgxModalProps`, `RgxModalConfirmProps`, `RgxModalDismissDetail` are no longer exported; `modal.helpers.ts` exports `presentModal`, `presentModalConfirm`, `presentModalAlert`; `registerDefaultComponents` registers `ngx-decaf-modal` (`DecafModal`), `ngx-decaf-modal-confirm` (`DecafModalConfirm`), `ngx-decaf-offcanvas` (`DecafOffcanvas`) and `ngx-decaf-toast` (`DecafToast`) and nothing else; `src/lib/components/index.ts` exports the modal, offcanvas and toast modules; `src/lib/utils/index.ts` exports `overlay-host` (internal helper, not re-exported by the root if it stays unexported - export through utils index is allowed), `RgxSpinner` and `RgxToast`; specs live at `tests/unit/components/{modal,modal-confirm,modal-helpers,offcanvas,toast,overlays-contract}.spec.tsx`, `tests/unit/components/overlays-theme-parity.spec.ts`, `tests/unit/utils/{overlay-host,overlay-spinner,overlay-toast}.spec.tsx` and `tests/unit/engine/overlay-engine.spec.tsx`; `theme.ts` modules export `I<Name>Theme`/`<name>Theme` with only `import type`; every component is a function component (no `forwardRef`), keeps the for-angular inputs/defaults/unions with `theme?: ThemeOverride<T>`, `className`, `locale`, `uid` and the React 19 `ref` prop, and maps outputs to `on` callbacks (`willDismissEvent` -> `onWillDismiss`, `willPresentEvent` -> `onWillPresent`, `presentEvent` -> `onPresent`, `didDismissEvent` -> `onDidDismiss`, `willOpenEvent` -> `onWillOpen`, `openEvent` -> `onOpen`, `willCloseEvent` -> `onWillClose`, `closeEvent` -> `onClose`, `isOpen` model -> `isOpen` + `onIsOpenChange`) | Keeping the legacy `RgxModal` portal `div` and DOM-append spinner/toast (fails AD-014, C1-C12 and the `IDecafToast`/`IDecafSpinner` contracts), or naming the components `Rgx*` (AD-015: `Decaf<Name>`), or putting the overlay CSS in global `src/assets/core.css` (component-owned CSS is the R07/R08 pattern and `scripts/bundle-styles.mjs` walks `src/lib/**/*.css`) |
| 3. Modal, offcanvas and toast component contracts | `DecafModal` props: `theme`, `isOpen=false`, `tag`, `options`, `globals`, `inlineContent`, `inlineContentPosition="bottom"`, `fullscreen=false`, `expandable=false`, `lightBox=false`, `headerTransparent=false`, `headerBackground="transparent"`, `showHeader=true`, `showCloseButton=true`, `borders=true`, `model`, `title=""`, `translatable=true`, `name="ModalComponent"`, `className=""`, `enableDarkMode=true`, `locale`, `uid`, `children`, `node`, `ref`, `onWillDismiss`, `onDidDismiss`, `onIsOpenChange`; renders `IonModal` from `@ionic/react` with `theme.ts` slots `host`, `center`, `panel`, `panelHeader`, `panelTitle`, `panelActions`, `panelBody`, `expandButton`, `closeButton`, `body`, `loadingContainer`, `content` copied byte for byte from for-angular `modal/theme.ts`; `DecafModalConfirm` adds `data`, `role`, `message`, `alert=false`, `showCancelButton=true`, `showConfirmButton=true`, `buttonColor`, `icon`, `requireConfirmCode=false` and merges `modalConfirmTheme` (`body`, `iconBadge`, `iconBadgeColor`, `titleContainer`, `title`, `content`, `confirmCodeContainer`, `codeInput`, `message`, `buttonsGrid`) over `modalTheme`; `DecafOffcanvas` props `isOpen=false`, `side="right"`, `mode="slide"`, `overlay=false`, `width="290px"`, `escClose=true`, `bgClose=true`, `closeButton="icon"`, `closeButtonProps={}`, `fullscreen=false`, `tag`, `model`, `globals`, `title=""`, `translatable=true`, `name="OffcanvasComponent"`, `className`, `locale`, `uid`, `children`, `header`, `footer`, `ref`, `onWillOpen`, `onOpen`, `onWillClose`, `onClose`, `onIsOpenChange` and `offcanvasTheme` (21 slots/types `OffcanvasSide`, `OffcanvasMode`, `OffcanvasState`, `OffcanvasCloseVariant`, `IOffcanvasCloseButtonProps`, `IOffcanvasCloseSettings`, `IOffcanvasTheme`); `DecafToast` props `theme`, `baseClassName=""`, `borders=false`, `className=""`, `animated=true`, `buttons`, `color`, `duration=2000`, `header`, `icon`, `isOpen=false`, `keyboardClose=false`, `layout="baseline"`, `message`, `position="bottom"`, `translucent=false`, `enableDarkMode=true`, `locale`, `uid`, `children`, `ref` (`DecafToastHandle { present, dismiss, onWillDismiss, onDidDismiss }`), `onWillPresent`, `onPresent`, `onWillDismiss`, `onDidDismiss`, `onIsOpenChange` and `toastTheme` (`base`, `border`, `content`, `icon`, `close`); `DecafOffcanvas` exposes `DecafOffcanvasHandle { open, close, toggle }` through the ref prop; no component uses `forwardRef`; `modal.css`/`offcanvas.css`/`toast.css` port the live rules of the for-angular component SCSS adapted to React (no `:host`, no `:root` palette, literal values) and are imported by the stories | Porting the Angular class/input shapes with `forwardRef` (breaks C9/E7), or rendering Ionic `ion-menu` for the offcanvas (I3 lists no Ionic for offcanvas; for-angular uses no Ionic), or adding the Ionic `IonToast` for `DecafToast` (for-angular toast is a plain standalone Flowbite div, I3 lists no Ionic for toast), or keeping the legacy `RgxModal` prop subset (`confirmText`/`cancelText`/`onConfirm`) (not in for-angular) |
| 4. Inline content security channels | `DecafModal.inlineContent` type `string \| HTMLElement \| ReactNode`; string resolves through `sanitizeHtmlContent` before `dangerouslySetInnerHTML`; `HTMLElement` resolves through an exported pure `extractRenderableImages(element: HTMLElement): HTMLImageElement[]` (an `img`/`svg`/`canvas` element directly or such nodes inside a wrapper: `img` copies `src`/`alt` by property, `svg` serializes to `data:image/svg+xml;base64,<utf8 base64>`, `canvas` calls `toDataURL("image/png")`, positive numeric `width`/`height` copied, only those attributes carried, non-image content dropped with a dev-mode warning through `getLogger`, a throwing node skipped, idempotent per element instance and reset when the element changes); `ReactNode` renders as a React child and is the developer-trusted channel replacing Angular `SafeHtml` | Keeping the legacy string-only or raw-`outerHTML` HTMLElement attach (XSS: handlers and non-image nodes survive) or adding a branded `SafeHtml` type (React's native trusted channel is a ReactNode; the legacy `sanitizeHtmlContent` sink stays the only HTML path - POLICY S1) |
| 5. Modal content renderer hops and event routing | `DecafModal` body: `model` set wins over `tag` and renders `<RgxComponentRenderer tag={RgxRenderingEngine.resolveModelComponent(model)} globals={{...globals, isModalChild: true, onListenEvent: handleEvent}}/>`; else `tag` set with `globals` truthy renders `<RgxComponentRenderer tag={tag} globals={{...globals, isModalChild: true, onListenEvent: handleEvent}}/>`; neither renders the `loadingContainer` with `<DecafSpinner name="crescent" color="primary"/>`; an unresolvable model tag renders nothing; `handleEvent(event)` ignores payload names `focusEvent`, `blurEvent`, `inputEvent`, `changeEvent`, `clickEvent`, `codeChangeEvent`, confirms with the payload when it carries truthy `data`, cancels otherwise; `cancel()`/`confirm(event)` dismiss through `IonModal` with roles `cancel`/`confirm` (confirm data `event?.data`), and when the controlled IonModal refuses dismissal they set `isOpen` false and emit the pending detail through `onWillDismiss`; `onWillDismiss` resets `isOpen` to false and emits `{ data }` when the detail carries data else the detail, falling back to the pending detail | Rendering the model path through `RgxModelRenderer` (the roadmap row says modal content renders through `RgxComponentRenderer` until R13) or reading a new engine event sink (R12 owns the renderer; the `onListenEvent` callback bridges the gap until `RgxComponentRenderer` is replaced) or importing `RgxComponentRenderer` only for tag and ignoring model (breaks the for-angular model hop) |
| 6. Confirm modal contract | `DecafModalConfirm` resolves `resolvedRole = role` when it is a member of `CrudOperationRoles` else `OperationKeys.DELETE`; when `message` is absent it resolves the translated `${locale}.confirm.operations.${resolvedRole}.message` with params `{ "0": data?.uid, "1": data?.item, "2": data?.pk }`; title and message bind through `useTranslate` when `translatable` (default `true`) and pass through `sanitizeHtmlContent`; badge color is `buttonColor ?? (alert ? "primary" : "danger")` looked up in `iconBadgeColor` with fallback `default`; badge icon is `icon ?? (alert ? "ti-alert-square-rounded" : resolvedRole === "delete" ? "ti-trash" : "ti-info-circle")` rendered by `DecafIcon size={22}` inside an `aria-hidden` badge; `alert` renders the `dcf-modal-alert` body, the `titleContainer` title and one OK button (`buttonColor ?? "primary"`, label `${locale}.confirm.buttons.ok`, action `handleAction("cancel")`); plain mode renders cancel (`fill="clear" color="default"`, `${locale}.confirm.buttons.cancel`) and confirm (`color={buttonColor ?? "danger"}`, `${locale}.confirm.buttons.confirm`, `disabled={!allowSubmit}`, `aria-describedby` to the code message id only while `requireConfirmCode`); `requireConfirmCode` generates a 6-character lowercase `confirmCode` through `generateRandomValue(6)`, starts `allowSubmit=false` (true when not required), renders the translated `component.modal.confirm.code.message` with `{ "0": confirmCode }` in id `${uid}-confirm-code-message` and a native `<input type="text">` with `aria-describedby` that id, `aria-label`/`label` `component.modal.confirm.code.label` translated, `autoComplete="one-time-code"`, `maxLength` the code length and the `codeInput` class, enabling submit only while the typed value equals the code; `handleAction("confirm")` calls `confirm({ name: "ModalConfirmComponent", data: { role, data } })` and `handleAction("cancel")` calls `cancel()` | Waiting for R10's `DecafInput` to build the confirm-code field (blocks the row; the native input carries the translated label, `aria-describedby` and the theme `codeInput` classes until R10 can swap it) or skipping the typed-code gate (for-angular C20 requires it) or using translated HTML through raw `dangerouslySetInnerHTML` without `sanitizeHtmlContent` (POLICY S1) |
| 7. Offcanvas contract | `DecafOffcanvas` renders no `ion-*` elements: root `div` with `rootClasses` = `offcanvasTheme.root` + (`rootPosition[side]` for `slide`/`none` or `rootPush[side]` for `push`) + (`rootFullscreen[side]` when `fullscreen && mode !== "push"`) + (`rootState[open|closed]` outside `push`) + `className` trimmed and inline `width` `flowWidth` (`isOpen ? panelWidth : "0px"` in `push`, null otherwise); mask only when `overlay && mode !== "push"` with `maskClasses`; panel `aside` with `panelClasses` = `panel` + `panelPosition[side]` + (`push ? panelPush : panelTransform[side][open]`) + (`push ? "" : panelState[open]`), `role="dialog"`, `aria-modal="true"` only with the mask, `aria-labelledby` `${uid}-title` when title else `aria-label` translated `component.offcanvas.label`, `tabIndex=-1`, `inert` and `aria-hidden="true"` while closed and absent while open, inline `width` `width || "290px"`; header renders when `title` or a close control (`closeButton !== "none"`) or projected header exists and carries `hidden` otherwise; title is a translated `h2` text (never HTML) id `${uid}-title`; close control variants `icon` (`fill="clear" color="dark" size="small" icon="ti-x" ariaLabel="component.offcanvas.close"` translated, no text), `button` (text `component.offcanvas.close` translated, no icon) and `none`, with `closeButtonProps` overriding variant defaults key by key; body renders `children`, then the renderer content (`model` wins over `tag`, both through `RgxComponentRenderer` with the resolved model tag and `globals`), then the translated `component.offcanvas.empty` paragraph only when no model, tag or projected body exists; footer renders only when `footer` content exists; `open()`/`close()`/`toggle()` write `isOpen` and the state effect emits `onWillOpen`/`onOpen` on open (capturing focus, locking `body.style.overflow` while the mask is active, moving focus in a microtask to the first `[autofocus]`, else first focusable, else the panel) and `onWillClose`/`onClose` on close after the first observed state (restoring the lock byte for byte, restoring focus only when it is still in the panel, on the panel or nowhere); the document `keydown`/`pointerdown`/`click`/`focusin` listeners attach after mount and detach on unmount; Escape closes unless `escClose=false` or `defaultPrevented`; Tab wraps and focusin pulls back only while the mask is active; outside close arms on `pointerdown` outside the panel while open with `bgClose` outside `push` and closes on the bubble `click` on the same target unless `defaultPrevented`, never on a drag or lone pointerup and never in `push`; `fullscreen` in `slide`/`none` shows the root with `popover="manual"` + `showPopover()` (attribute removed when `showPopover` throws or the API is absent) and defers `hidePopover()` + attribute removal until a `transform` `transitionend` or a 320 ms fallback, cancelling a pending exit on re-show or destroy, ignored in `push` and never on a closed panel | Using Ionic `ion-menu` (I3 lists no Ionic for offcanvas and for-angular uses none: the component animates its own subtree), or writing the fullscreen escape into `body`/`html` (the Popover API top layer keeps CSS custom property inheritance and needs no DOM move), or omitting the focus containment/scroll lock (for-angular C-spec accessibility cases) |
| 8. Imperative overlay host, services and engine | `src/lib/utils/overlay-host.ts` exports `mountOverlay(element: React.ReactElement): { host: HTMLElement; unmount: () => void } | undefined` using `createRoot` from `react-dom/client` and `flushSync` (returns `undefined` without `document`, appends a `div` to `document.body`, unmounts the root and removes the host exactly once); `presentModal(props, options?)` (and `presentModalConfirm`/`presentModalAlert` building on it) mounts `DecafModal` in the overlay host, defaults `globals.operation` to `OperationKeys.CREATE` when absent, presents it, and returns an `IDecafModal` adapter exposing every `IDecafModal` member (`isOpen`, `title`, `tag`, `options`, `globals`, `inlineContent`, `inlineContentPosition`, `fullscreen`, `expandable`, `borders`, `lightBox`, `headerTransparent`, `headerBackground`, `showHeader`, `showCloseButton`, `expanded`, `iconColor`, `modal`, `prepare`, `present`, `create`, `cancel`, `confirm`, `handleEvent`, `handleWillDismiss`, `handleExpandToggle`, `willDismissEvent: { emit }`), unmounting the host after dismissal; `RgxSpinner` implements `IDecafSpinner` over `DecafLoading` and `RgxToast` implements `IDecafToast` over `DecafToast`, both mounting through `overlay-host.ts`, destroying the host 50 ms after `didDismiss`, `RgxToast.create` forwarding only the enumerated option keys (`message`, `header`, `color`, `duration`, `position`, `animated`, `className`, `buttons`, `icon`, `layout`, `translucent`) with `cssClass` mapped to `className`, `RgxSpinner.show` forwarding the enumerated loading keys (`overlayIndex`, `id`, `spinner`, `spinnerColor`, `message`, `className`, `showBackdrop`, `backdropDismiss`, `duration`, `translucent`, `animated`, `keyboardClose`, `htmlAttributes`) with `cssClass` mapped to `className`; `getRgxSpinner`/`getRgxToast` keep the first-call-options singleton; `RgxRenderingEngine.getToast`/`getSpinner` return the singletons, `getModal` lazily imports `modal.helpers.js` and returns the presented adapter, and `presentModalBridge` plus the static modal import are deleted; `RgxTransactionHandler` keeps `getRgxToast()` for `success`/`error` | Keeping the legacy `document.createElement` spinner/toast markup (duplicates `DecafLoading`/`DecafToast` styling and breaks `IDecafToast`/`IDecafSpinner` parity) or adding a `createHostComponent` API to the engine (engine core outside the row's ownership; the host helper is local to `src/lib/utils`), or statically importing `modal.helpers` in the engine (risks an engine → modal → engine cycle; for-angular avoids the same back-import) |

- Nothing else in this change is hard to reverse (the components, helpers, stylesheets and specs are plain source;
  theme constants are data; the CSS is static; the host helper creates an in-memory `div`).

## Criteria

### S1: shared vocabulary, overlay host and spinner/toast services (P1)

The shared types and constants exist, the overlay host mounts React trees into the document, and the spinner and
toast services are component-backed `IDecafSpinner`/`IDecafToast` facades.

**Acceptance Criteria**

1. The `src/lib/shared/types.ts` module SHALL export `ToastPosition`, `ToastOptions` and `ActionRole` and re-export
   `DecafSpinnerOptions`, `DecafToastOptions`, `DecafToastRole`, `IDecafToast` and `IDecafSpinner` from
   `@decaf-ts/ui-decorators` (door 1); `src/lib/engine/constants.ts` `ActionRoles` SHALL include `close` plus the
   `create`, `read`, `update`, `delete` operation keys; `src/lib/utils/constants.ts` SHALL export
   `DefaultModalOptions`, `DEFAULT_SPINNER_OPTIONS` and `DEFAULT_TOAST_OPTIONS` with the for-angular values; and
   `src/lib/public-apis.ts` SHALL keep re-exporting the shared types, engine constants and utils modules.
2. `src/lib/utils/overlay-host.ts` SHALL export `mountOverlay(element)` returning `undefined` without `document`,
   otherwise `{ host, unmount }` where `host` is a `div` appended to `document.body`, the element renders synchronously
   through `createRoot` and `flushSync`, and `unmount` unmounts the root and removes the host exactly once.
3. `src/lib/utils/RgxSpinner.ts` `RgxSpinner` SHALL implement `IDecafSpinner`: its constructor SHALL merge
   `DEFAULT_SPINNER_OPTIONS` under the given options; `isVisible()` SHALL report whether an overlay is tracked;
   `show(message?, options?)` SHALL accept the options-object overload, trim blank messages, serialize concurrent
   shows through an in-flight promise so later overlapping calls apply only their message, update the existing
   `DecafLoading` message without mounting a second overlay, mount `DecafLoading` through `mountOverlay` with the
   enumerated loading props (and `cssClass` mapped to `className`), present it, log failures through `getLogger`, and
   destroy the host 50 ms after `didDismiss`; `getRgxSpinner(options?)` SHALL return the singleton created on first
   call, ignoring later options.
4. `RgxSpinner` `update(message?, isProgressUpdate=false)` SHALL call `show(message, { duration: 5000 })` when no
   overlay is tracked; a non-progress update SHALL set the tracked message; a numeric update SHALL never regress
   (a value at or below the current progress becomes current + 10) and SHALL cap at 99 rendering
   `${message} (${pct}%)` or `Progress (${pct}%)`; a `true` update SHALL render `${trackedMessage} (${visibleMessage}%)`
   when a tracked message exists, else `Progress (${visibleMessage}%)`, or `trackedMessage || "Progress"` when the
   message is blank; `remove()` SHALL clear the overlay and progress and await the overlay dismissal; `getOptions()`
   SHALL merge defaults with the overrides and normalize a blank message to `undefined`; `getMessage()` SHALL return
   the tracked message.
5. `src/lib/utils/RgxToast.ts` `RgxToast` SHALL implement `IDecafToast`: its constructor SHALL merge
   `DEFAULT_TOAST_OPTIONS` under the given options; `error(message)` SHALL present with color `danger` and await the
   dismissal role, `warn(message)` SHALL present with `warning` and await the role, `success(message)` SHALL present
   with `success` and resolve on presentation, and `inform(message, options?)` SHALL present with `color: "dark"` and
   the per-call options merged over the toast defaults; `getRgxToast(options?)` SHALL return the singleton created on
   first call.
6. `RgxToast.show` SHALL serialize concurrent requests and dismiss the current toast before presenting its
   replacement; `RgxToast.create(options)` SHALL merge `DEFAULT_TOAST_OPTIONS`, map `cssClass` to `className`, forward
   only the enumerated keys (`message`, `header`, `color`, `duration`, `position`, `animated`, `className`, `buttons`,
   `icon`, `layout`, `translucent`), mount `DecafToast` through `mountOverlay`, present it, track it as current,
   destroy the host 50 ms after `didDismiss` and return the toast handle; the dismissal-awaiting helpers SHALL await
   `onDidDismiss`, clear the current reference and return its role.
7. The `spinner and toast` block of `tests/unit/utils.spec.tsx` SHALL assert the component-backed behaviour: the
   spinner mounts a `DecafLoading` overlay (`.dcf-loading`), updates it and removes it, and the toast renders a
   `role="status"` `DecafToast` surface and resolves its role on dismissal.

### S2: `DecafModal` over `IonModal` (P1)

The modal exists on Ionic `IonModal` with the for-angular theme, header/action/body variants, inline-content security
channels, renderer hops, event routing, lifecycle and the imperative `IDecafModal` adapter.

**Acceptance Criteria**

8. `src/lib/components/modal/` SHALL contain `DecafModal.tsx`, `DecafModalConfirm.tsx`, `modal.helpers.ts`,
   `theme.ts` (exporting `IModalTheme`, `modalTheme`, `IModalConfirmTheme`, `modalConfirmTheme` and
   `ModalOverlayElement` copied from for-angular `modal/theme.ts` byte for byte), `modal.css`, `README.md`,
   `DecafModal.stories.tsx` and `DecafModalConfirm.stories.tsx`; the specs SHALL live at
   `tests/unit/components/{modal,modal-confirm,modal-helpers}.spec.tsx`; `theme.ts` SHALL contain only `import type`
   imports.
9. `DecafModal` SHALL accept `theme`, `isOpen=false`, `tag`, `options`, `globals`, `inlineContent`,
   `inlineContentPosition="bottom"`, `fullscreen=false`, `expandable=false`, `lightBox=false`,
   `headerTransparent=false`, `headerBackground="transparent"`, `showHeader=true`, `showCloseButton=true`,
   `borders=true`, `model`, `title=""`, `translatable=true`, `name="ModalComponent"`, `className=""`,
   `enableDarkMode=true`, `locale`, `uid`, `children`, `ref`, `onWillDismiss`, `onDidDismiss` and `onIsOpenChange`.
10. `DecafModal` SHALL render one `IonModal` from `@ionic/react` carrying `id={uid}`, the class list
    `modalTheme.host` + `className` + `dcf-modal-fullscreen` when `fullscreen`, `dcf-modal-no-borders` when
    `!borders`, `dcf-fullscreen-expanded` when expanded, `dcf-modal-lightbox` when `lightBox`, `dcf-modal-expand` when
    `expandable`, `dcf-modal-no-header` when `!showHeader`, `dcf-modal-header-transparent` when `headerTransparent`,
    `dcf-modal-no-title` when `title` is empty, and `dcf-palette-dark` when the active scheme is dark and
    `enableDarkMode` is true; it SHALL forward `isOpen`, `backdropDismiss`, `showBackdrop`, `animated` and `canDismiss`
    from `DefaultModalOptions` merged under `options`, wire `onWillDismiss`/`onDidDismiss`, attach the `ref` to the
    Ionic element, and render on the server without `window`.
11. `DecafModal` SHALL render the panel tree: the `center` wrapper; a `section[role="dialog"][aria-modal="true"]`
    with `aria-labelledby={`${uid}-title`}` only when `title` is non-empty, `modalTheme.panel`, and
    `dcf-modal-panel-transparent` plus `border-0! overflow-visible!` when `lightBox` or `headerTransparent`; when
    `showHeader` is true the `panelHeader` row with `dcf-modal-header-borderless` when `title` is empty, `!borders`,
    `headerTransparent` or `lightBox`, `dcf-modal-header-solid` when `lightBox`, the floating header classes
    `absolute -top-[21px] left-0 right-[-15px] z-10 flex justify-between border-0! bg-transparent! p-0!` when
    `lightBox` or `headerTransparent`, the inline background `var(--ion-color-${headerBackground})` only in lightbox
    mode and transparent otherwise; when `title` is non-empty an `h3` id `${uid}-title` with `panelTitle`, the
    floating title classes `rounded-lg bg-gray-200 px-3 py-1.5 text-gray-900! dark:bg-gray-800 dark:text-white!` when
    `lightBox` or `headerTransparent`, and the title resolved through `useTranslate` when `translatable` (default
    true), sanitized through `sanitizeHtmlContent` and following language changes.
12. The modal header SHALL render the expand toggle when `expandable && !fullscreen` as a `DecafButton`
    (`type="button" fill="clear" size="small"`, class `modalTheme.expandButton`, `aria-label` translated from
    `${locale}.buttons.collapse` when expanded or `${locale}.buttons.expand` otherwise) holding a `DecafIcon`
    (`ti-maximize-off` when expanded else `ti-maximize`, aria-hidden, color `iconColor`) whose click toggles the
    expanded state; and the close control when `showCloseButton` as a `DecafButton` (`type="button" fill="clear"
    color="dark" size="small"`, class `modalTheme.closeButton` plus
    `bg-gray-200! dark:bg-gray-700! dark:text-gray-100! h-(--dcf-control-height)! w-(--dcf-control-height)! p-0!
    rounded-lg! shadow-theme-xs!` when `lightBox` or `headerTransparent`) holding a `DecafIcon` `ti-x` and a
    translated `${locale}.buttons.close` `aria-label`, whose click cancels; `iconColor` SHALL be `light` when
    `headerBackground` is one of `primary`, `secondary`, `tertiary`, `danger`, `medium`, `dark` or when
    `headerTransparent` or `lightBox`, else `dark`.
13. `DecafModal` SHALL render `panelBody` with `p-0!` when `lightBox` or (`headerTransparent && !title`), `pt-10!`
    when `headerTransparent` with a title, else its theme class; the `body` section (`modalTheme.body`,
    `dcf-has-title` when `title` is non-empty, `dcf-modal-body-center` when `lightBox`); when no `tag`, `model`,
    `inlineContent` or `children` source is present the `loadingContainer` holding
    `<DecafSpinner name="crescent" color="primary"/>`; `inlineContent` in a `div` with `modalTheme.content` and
    `id="dcf-modal-content"`, rendered before the main content when `inlineContentPosition="top"` and after it when
    `"bottom"`; and `children` after the renderer content when present.
14. `DecafModal` SHALL treat `inlineContent` as `string | HTMLElement | ReactNode`: a string SHALL pass through
    `sanitizeHtmlContent` before binding and never place an `onerror`/`script` payload in the DOM; an `HTMLElement`
    SHALL pass through the exported pure `extractRenderableImages(element)` which rebuilds `img`/`svg`/`canvas`
    nodes as inert `<img>` (copying only `src`, `alt`, positive `width`/`height`, SVG encoded as
    `data:image/svg+xml;base64,` and canvas as PNG) and drops non-image content with a dev-mode warning, attaching
    once per element instance, resetting on element swap, and attaching nothing when no image is renderable; a
    `ReactNode` SHALL render as a React child.
15. When `DecafModal` resolves its body content THEN `model` set SHALL render exactly one `RgxComponentRenderer`
    for the tag returned by `RgxRenderingEngine.resolveModelComponent(model)` with the `globals` plus
    `isModalChild: true` and an `onListenEvent` callback, else `tag` set with truthy `globals` SHALL render exactly
    one `RgxComponentRenderer` with `tag` and `globals` plus `isModalChild: true` and `onListenEvent`; when both
    `model` and `tag` are set only the model renderer SHALL render; an unresolvable model SHALL render nothing and
    the loading container SHALL be absent whenever a content source is set.
16. WHEN a child emission arrives through the modal's `onListenEvent` callback or `handleEvent(event)` THEN the modal SHALL ignore a payload whose name is `focusEvent`, `blurEvent`, `inputEvent`, `changeEvent`, `clickEvent` or
    `codeChangeEvent` even when it carries `data`; any other payload carrying truthy `data` SHALL confirm the modal
    with that payload; any other payload without data SHALL cancel the modal.
17. `DecafModal` `prepare(options?)` SHALL merge `DefaultModalOptions` under the instance `options` under the
    argument, set `globals.isModalChild` true (and merge `isModalChild: true` into `globals.props` when present),
    adopt `globals.model` when no `model` is set, and bind non-empty `handlers` (a function becoming `{ confirm }`)
    onto the model constructor through `uihandlers`; `present()` SHALL call `removeFocusTrap()` and open the modal
    (`isOpen` true through `onIsOpenChange`); `create(props?)` SHALL run `prepare` then `present` and register one
    browser `popstate` cancel listener per instance; `cancel()` and `confirm(event?)` SHALL dismiss through the
    `IonModal` with roles `cancel` and `confirm` (confirm data `event?.data`), and when `IonModal` refuses the
    controlled dismissal they SHALL set `isOpen` false and emit the pending detail through `onWillDismiss`;
    `onWillDismiss` SHALL reset `isOpen` to false and emit the detail `data` when present else the event; a deep-frozen
    `options`/`globals` input SHALL pass through unmutated.
18. `modal.helpers.ts` `presentModal(props, options?)` SHALL render `DecafModal` through `mountOverlay` (defaulting
    `globals.operation` to `OperationKeys.CREATE` when absent), present it, and return an `IDecafModal` adapter
    exposing every `IDecafModal` member (`isOpen`, `title`, `tag`, `options`, `globals`, `inlineContent`,
    `inlineContentPosition`, `fullscreen`, `expandable`, `borders`, `lightBox`, `headerTransparent`,
    `headerBackground`, `showHeader`, `showCloseButton`, `expanded`, `iconColor`, `modal`, `prepare`, `present`,
    `create`, `cancel`, `confirm`, `handleEvent`, `handleWillDismiss`, `handleExpandToggle` and
    `willDismissEvent.emit`) that unmounts the host once dismissed; without `document` it SHALL return `undefined`
    without throwing.
19. The modal spec SHALL walk every `modalTheme` slot through the DOM reading the classes from the constant and
    SHALL prove the `theme` override reaches every slot through `expectThemeOverrideRendered`.

### S3: `DecafModalConfirm` (P1)

The confirm/alert dialog exists over `DecafModal` with the for-angular message, badge, code gate and button
contracts, and its helpers open it with the confirm/alert classes.

**Acceptance Criteria**

20. `DecafModalConfirm` SHALL accept `theme`, all `DecafModal` props, `data`, `role`, `message`, `alert=false`,
    `showCancelButton=true`, `showConfirmButton=true`, `buttonColor`, `icon` and `requireConfirmCode=false`; it
    SHALL render `DecafModal` with `mergeTheme` of `{ ...modalTheme, ...modalConfirmTheme }` under the `theme`
    override, merge nested maps one level, and restore the defaults when `theme` is undefined.
21. `DecafModalConfirm` SHALL resolve `resolvedRole` as `role` when it is a member of `CrudOperationRoles` else
    `OperationKeys.DELETE`; WHEN `message` is absent THEN it SHALL resolve the translated
    `${locale}.confirm.operations.${resolvedRole}.message` with `{ "0": data?.uid, "1": data?.item, "2": data?.pk }`;
    a caller `message` SHALL render as given; title and message SHALL resolve through `useTranslate` when
    `translatable` (default `true`), pass through `sanitizeHtmlContent` before binding, and follow language changes.
22. `DecafModalConfirm` SHALL resolve the badge color as `buttonColor ?? (alert ? "primary" : "danger")` and its
    classes from `iconBadgeColor` with the `default` fallback, render the `aria-hidden` badge with `DecafIcon`
    `size={22}` and icon `icon ?? (alert ? "ti-alert-square-rounded" : resolvedRole === "delete" ? "ti-trash" :
    "ti-info-circle")`; when `alert` is true the body SHALL carry `dcf-modal-alert`, render the `titleContainer` with
    the title heading only when the title is non-empty; when `alert` is false it SHALL render the plain title
    heading; the message SHALL sit inside the `content` wrapper; a deep-frozen props object SHALL pass unmutated.
23. WHEN `requireConfirmCode` is true THEN `DecafModalConfirm` SHALL generate a 6-character lowercase confirmation
    code through `generateRandomValue(6)` and start locked (`allowSubmit` false; true when not required), render the
    translated `component.modal.confirm.code.message` with `{ "0": confirmCode }` in an element with id
    `${uid}-confirm-code-message`, and render a native `input[type="text"]` carrying `aria-describedby` that id,
    `aria-label` `component.modal.confirm.code.label` translated, `autocomplete="one-time-code"`, `maxLength` equal
    to the code length and the `codeInput` class; typing a value equal to the code SHALL unlock submission and any
    other value SHALL lock it; the confirm button SHALL carry `aria-describedby` to the message id only while
    `requireConfirmCode`.
24. `DecafModalConfirm` SHALL render the action grid: when `alert` is true one OK button with color
    `buttonColor ?? "primary"` and label `${locale}.confirm.buttons.ok` performing `handleAction("cancel")`; when
    `alert` is false a cancel button (`fill="clear" color="default"`, label `${locale}.confirm.buttons.cancel`)
    performing `handleAction("cancel")` and a confirm button (color `buttonColor ?? "danger"`, label
    `${locale}.confirm.buttons.confirm`, disabled while `!allowSubmit`) performing `handleAction("confirm")`;
    `showCancelButton=false` and `showConfirmButton=false` SHALL hide their buttons; `handleAction("confirm")` SHALL
    call `confirm({ name: "ModalConfirmComponent", data: { role, data } })` and `handleAction("cancel")` SHALL call
    `cancel()`.
25. `presentModalConfirm(props, role="confirm")` SHALL open `DecafModal` with `tag="ngx-decaf-modal-confirm"`,
    `headerTransparent: true`, `className` `` `dcf-modal-confirm dcf-${role}` `` and `globals` `{ role, ...props,
    alert: false }`, and `presentModalAlert(props, role="close")` SHALL open it with `className`
    `` `dcf-modal-confirm dcf-modal-alert dcf-${role}` ``, `showCloseButton: true` and `globals` `{ role, ...props,
    alert: true }`; both SHALL return the presented `IDecafModal` adapter.
26. The modal-confirm spec SHALL walk every `modalConfirmTheme` slot (including every `iconBadgeColor` entry, the
    plain and alert layouts, the code gate and the buttons grid) and SHALL prove the `theme` override through
    `expectThemeOverrideRendered`.

### S4: `DecafOffcanvas` (P1)

The offcanvas panel exists with its modes, mask, slots, renderer content, lifecycle, focus/Escape/outside rules,
scroll lock and Popover API fullscreen layer.

**Acceptance Criteria**

27. `src/lib/components/offcanvas/` SHALL contain `DecafOffcanvas.tsx`, `theme.ts` (exporting `OffcanvasSide`,
    `OffcanvasMode`, `OffcanvasState`, `OffcanvasCloseVariant`, `IOffcanvasCloseButtonProps`,
    `IOffcanvasCloseSettings`, `IOffcanvasTheme` and `offcanvasTheme` copied byte for byte from for-angular
    `offcanvas/theme.ts`), `offcanvas.css` (`.dcf-offcanvas-panel { max-width: 100vw; }`, no `:host`, no `:root`
    palette), `README.md` and `DecafOffcanvas.stories.tsx`; the spec SHALL live at
    `tests/unit/components/offcanvas.spec.tsx`; `theme.ts` SHALL contain only `import type` imports; the story SHALL
    import `offcanvas.css`.
28. `DecafOffcanvas` SHALL accept `theme`, `isOpen=false`, `side="right"`, `mode="slide"`, `overlay=false`,
    `width="290px"`, `escClose=true`, `bgClose=true`, `closeButton="icon"`, `closeButtonProps={}`,
    `fullscreen=false`, `tag`, `model`, `globals`, `title=""`, `translatable=true`, `name="OffcanvasComponent"`,
    `className=""`, `enableDarkMode=true`, `locale`, `uid`, `children`, `header`, `footer`, `ref` and
    `onWillOpen`, `onOpen`, `onWillClose`, `onClose`, `onIsOpenChange`; the `ref` SHALL expose
    `DecafOffcanvasHandle { open, close, toggle }`; it SHALL render no `ion-*` elements, and its panel width SHALL
    be `width || "290px"` with the root inline width `isOpen ? panelWidth : "0px"` only in `push` mode and no inline
    width otherwise.
29. `DecafOffcanvas` root, mask and panel SHALL compose the theme classes: root `offcanvasTheme.root` +
    (`rootPush[side]` in `push`, else `rootPosition[side]`) + `rootFullscreen[side]` when `fullscreen && mode !==
    "push"` + `rootState[open|closed]` outside `push` + `className`, trimmed; mask only when
    `overlay && mode !== "push"` with `maskClasses` and `aria-hidden="true"`; panel `aside` with `panelClasses` =
    `panel` + `panelPosition[side]` + (`push ? panelPush : panelTransform[side][open]`) +
    (`push ? "" : panelState[open]`), `role="dialog"`, `aria-modal="true"` only with the mask, `aria-labelledby`
    `${uid}-title` when a title exists else `aria-label` translated `component.offcanvas.label`, `tabIndex={-1}`,
    and `inert` plus `aria-hidden="true"` while closed (both absent while open); the panel shadow SHALL be
    `shadow-xl` while open and `shadow-none` while closed, and absent in `push` mode.
30. The offcanvas header SHALL render when a title, a close control (`closeButton !== "none"`) or the `header` prop
    exists and carry `hidden` otherwise; the title SHALL be a translated `h2` rendered as text (never HTML) with id
    `${uid}-title` following language changes; the `header` prop SHALL render inside the header; the close control
    SHALL follow the variant: `icon` renders `DecafButton` (`type="button" fill="clear" color="dark" size="small"`,
    class `offcanvasTheme.closeButton`, translated `component.offcanvas.close` `aria-label`, `DecafIcon` `ti-x`
    aria-hidden, no text), `button` renders the translated `component.offcanvas.close` text with no icon, and `none`
    renders no control; `closeButtonProps` SHALL override the variant defaults key by key (`color`, `fill`, `size`,
    `icon`, `text`, `ariaLabel`, `className`); clicking the control SHALL close the panel.
31. The offcanvas body SHALL render `children`, then the renderer content (`model` wins over `tag`; the model tag
    resolves through `RgxRenderingEngine.resolveModelComponent(model)`; both render `<RgxComponentRenderer>` with the
    resolved tag and `globals`), then the translated `component.offcanvas.empty` paragraph only when no `model`, `tag`
    or projected body content exists; the footer container SHALL carry `hidden` unless the `footer` prop has content
    and the `footer` prop SHALL render inside it; `offcanvas.css`'s panel rule SHALL be present in the built
    `lib/styles.css`.
32. Opening or closing the offcanvas SHALL follow the transition contract: `isOpen` true runs `onWillOpen`, captures
    the previously focused element, locks `document.body.style.overflow` to `hidden` while the mask is active,
    schedules the focus move in a microtask (first `[autofocus]`, else first focusable descendant, else the panel),
    calls `onIsOpenChange(true)` and `onOpen`, and enters the fullscreen top layer; `isOpen` false after the first
    observed state runs `onWillClose`, releases the scroll lock to its previous byte-for-byte value, restores focus
    to the captured element only when focus is still in the panel, on the panel or nowhere, calls `onIsOpenChange(false)`
    and `onClose`, and leaves the top layer; the first mounted state (`false`) SHALL emit nothing; `open()`,
    `close()` and `toggle()` SHALL write `isOpen`.
33. While the panel is open SHALL the document `keydown` listener close it on Escape when `escClose` is true and the
    event is not `defaultPrevented` (calling `preventDefault`), leave it open when an inner control already prevented
    Escape or `escClose` is false; and, while the mask is active, Tab SHALL wrap from the last focusable to the first
    and from the first (or the panel) backward to the last and keep focus on a focusable-less panel; a `focusin`
    outside the panel while the mask is active SHALL pull focus back to the panel; without the mask the panel SHALL
    not contain Tab or focus; all document listeners SHALL detach on unmount.
34. The outside-close sequence SHALL arm only on a document `pointerdown` outside the panel while open with `bgClose`
    and outside `push` mode, and close only on the bubble `click` on the same target when the event is not
    `defaultPrevented`; a drag (press and release on different targets), a lone `pointerup`, a `defaultPrevented`
    click, `bgClose=false` and every outside click in `push` mode SHALL not close it; a toggle control with its own
    click handler SHALL close once and never be flipped back open; when the user closed from an outside control the
    focus restore SHALL leave focus where the user put it.
35. The scroll lock SHALL save `document.body.style.overflow`, set it to `hidden`, restore the exact previous value on
    close, release it on unmount, and never write `document.body` in `push` mode or without the mask; unmount SHALL
    remove the document listeners and the lock.
36. When `fullscreen` is true in `slide` or `none` mode and the panel is open THEN the root SHALL receive
    `popover="manual"` and call `showPopover()` (the attribute removed again when `showPopover` throws or the API is
    absent), and closing SHALL defer `hidePopover()` and attribute removal until a `transform` `transitionend` or a
    320 ms fallback; re-showing a closing panel SHALL cancel the pending hide; toggling `fullscreen` while open SHALL
    enter or leave the layer immediately; `push` mode and a closed panel SHALL never enter the layer; unmount SHALL
    cancel a pending hide; Escape SHALL still close a top-layer panel.
37. The offcanvas spec SHALL walk every `offcanvasTheme` slot (including every side and state entry of
    `rootPosition`, `rootPush`, `rootFullscreen`, `rootState`, `maskState`, `panelState`, `panelPosition` and
    `panelTransform`) through the DOM reading the classes from the constant, and SHALL prove the `theme` override
    through `expectThemeOverrideRendered`.

### S5: `DecafToast` (P1)

The toast component exists with its theme, surface/content/icon/buttons/close layouts, enter/exit lifecycle,
auto-dismiss, imperative handle and lazy rendered state.

**Acceptance Criteria**

38. `src/lib/components/toast/` SHALL contain `DecafToast.tsx`, `theme.ts` (exporting `IToastTheme` and `toastTheme`
    copied from for-angular `toast/theme.ts` byte for byte), `toast.css`, `README.md` and `DecafToast.stories.tsx`;
    the spec SHALL live at `tests/unit/components/toast.spec.tsx`; `theme.ts` SHALL contain only `import type`
    imports; `toast.css` SHALL port the live rules of for-angular `toast.component.scss` (no `:host` selectors, the
    fixed `.dcf-toast-container` at `z-index: 50000`, the inline `.dcf-toast-inline` context, the transform/opacity
    transitions, `layout-stacked`/`layout-baseline`, `translucent`, `no-anim`, `toast-visible`, `toast-hiding` and
    `.toast-message`) with literal values and no `:root` palette; the story SHALL import `toast.css`.
39. `DecafToast` SHALL accept `theme`, `baseClassName=""`, `borders=false`, `className=""`, `animated=true`,
    `buttons`, `color`, `duration=2000`, `header`, `icon`, `isOpen=false`, `keyboardClose=false`,
    `layout="baseline"`, `message`, `position="bottom"`, `translucent=false`, `enableDarkMode=true`, `locale`, `uid`,
    `children`, `ref` (`DecafToastHandle { present, dismiss, onWillDismiss, onDidDismiss }`), `onWillPresent`,
    `onPresent`, `onWillDismiss`, `onDidDismiss` and `onIsOpenChange`; it SHALL render nothing while not rendered and
    otherwise a `div.dcf-toast-container` carrying `position-top`, `position-bottom` or `position-middle`.
40. The toast surface SHALL carry the class list `` `${baseClassName || toastTheme.base} ${border} ${className}` ``
    trimmed, where `border` is `toastTheme.border.neutral` when `borders` is false and
    `toastTheme.border[color ?? "default"] ?? toastTheme.border.default` when true, plus `toast-visible` while the
    enter animation is active, `toast-hiding` while hiding, `no-anim` when `animated` is false, `translucent` when
    true, `layout-stacked` or `layout-baseline`, and `relative` when stacked; it SHALL carry `role="status"` and
    `aria-live="polite"`.
41. The toast content SHALL render the icon badge when `icon` or a contextual color (`success`, `danger`,
    `warning`, `primary`, `info`, `secondary`, `tertiary`) is set, with `aria-hidden="true"`, the class
    `toastTheme.icon[color ?? "default"] ?? toastTheme.icon.default` and `mb-2` in stacked layout, holding
    `<DecafIcon name={iconName} size={20}/>` where `iconName` is the caller `icon` or `check`/`x`/`alert-triangle`
    for `success`/`danger`/`warning` and `info-circle` otherwise; the content container SHALL carry
    `toastTheme.content.divider` when baseline with an icon, `plain` when baseline without an icon, and `stacked` in
    stacked layout; the `header` and `message` `div`s SHALL render when set (`.toast-header`/`.toast-message`);
    `children` SHALL render inside the content container; the close control SHALL render when no end buttons exist
    as a `DecafButton` (`fill="clear" size="small" color="medium"`, class `toastTheme.close[layout]`) holding a
    translated `component.toast.close` `sr-only` label and `<DecafIcon name="x" size={24}/>`, and its click SHALL
    dismiss with role `cancel`.
42. Toast buttons SHALL normalize a string entry to `{ text }` and partition by `side === "start"` (start group,
    `mb-2` in stacked layout) versus the rest (end group, `ms-auto` in baseline layout and `mt-3` in stacked layout);
    each button SHALL render a `DecafButton` with `size="small"`, `fill` `btn.fill ?? "clear"`, color
    `btn.color ?? (btn.role === "cancel" ? "medium" : toastColorInPalette ?? "primary")` where the toast color
    participates when it is one of `primary`, `secondary`, `tertiary`, `success`, `warning`, `danger`, `light`,
    `medium`, `dark`, the class from `btn.className ?? btn.htmlAttributes.class` (arrays joined by space), a
    `<DecafIcon size={16}/>` when `btn.icon` is set and the button text; clicking SHALL await `btn.handler` when
    present, skip dismissal when it returns exactly `false`, and otherwise dismiss with `btn.role ?? "cancel"`.
43. Toast presentation SHALL follow the lifecycle: `present()` ignores calls while presented or transitioning,
    clears the duration timer, calls `onWillPresent`, renders the toast, with `animated` true waits two animation
    frames before starting the enter animation and then 200 ms (with `animated` false activating the animation
    immediately), marks the toast presented, sets `isOpen` true (`onIsOpenChange(true)`), calls `onPresent`, and
    for a positive `duration` starts a timer that dismisses with role `timeout` after `duration` ms (zero keeps it
    open); `dismiss(data?, role?)` SHALL return `false` while not rendered or while dismissing, clear the timer,
    build `{ data, role }`, call `onWillDismiss` and resolve `onWillDismiss()`, with `animated` true set the hiding
    state for 250 ms, then clear the rendered/hiding/presented/dismissing/transitioning state, set `isOpen` false
    (`onIsOpenChange(false)`), call `onDidDismiss` and resolve `onDidDismiss()`, reset the dismissal promises and
    return `true`.
44. `onWillDismiss()` and `onDidDismiss()` SHALL resolve with the dismissal detail at the start and end of the
    dismissal and SHALL replay the last detail after dismissal completes; the `isOpen` prop SHALL present when true
    and dismiss when false while guarding concurrent transitions; the `ref` handle SHALL expose `present`,
    `dismiss`, `onWillDismiss` and `onDidDismiss` with the same behaviour.
45. The toast spec SHALL prove the theme contract (base and `baseClassName`, divider/plain/stacked content,
    icon badge per color with default fallback for unset and unknown colors, neutral and colored borders, close
    classes per layout), the lifecycle and promise replay, duration auto-dismiss, buttons (handler, `false`
    suppression, start/end partition, string shorthand), StrictMode and server rendering without `window`, and the
    `theme` override through `expectThemeOverrideRendered` for every `toastTheme` slot including nested maps.

### S6: contract/parity, legacy removal, engine wiring and gates (P1)

The overlay family contract and theme parity are proven, the legacy modal and bridge are gone with callers
migrated, the engine delegates to the new services, and every gate is green.

**Acceptance Criteria**

46. A contract spec at `tests/unit/components/overlays-contract.spec.tsx` SHALL prove for the four R09 components:
    the component, `theme.ts`, README, story and spec files exist and are non-empty; every R09 `theme.ts` imports
    only types; every component renders under `StrictMode` and with `renderToStaticMarkup` without `window`; no
    component source calls `forwardRef`; `ToastPosition`, `ToastOptions`, `ActionRole`, `DefaultModalOptions`,
    `DEFAULT_SPINNER_OPTIONS` and `DEFAULT_TOAST_OPTIONS` are exported and re-exported by the root; the legacy
    `src/lib/components/modal/RgxModal.tsx` is absent; the removed names (`RgxModal`, `RgxModalConfirm`,
    `presentRgxModal`, `PresentedModal`) are not exported; `registerDefaultComponents` maps `ngx-decaf-modal`,
    `ngx-decaf-modal-confirm`, `ngx-decaf-offcanvas` and `ngx-decaf-toast` to `DecafModal`, `DecafModalConfirm`,
    `DecafOffcanvas` and `DecafToast`; and the modal, offcanvas, toast module and helper surfaces are exported from
    the root.
47. A theme parity spec at `tests/unit/components/overlays-theme-parity.spec.ts` SHALL prove every R09 theme
    constant deep-equals its for-angular entry at `../for-angular` `dade7939`: `modalTheme`, `modalConfirmTheme`,
    `offcanvasTheme` and `toastTheme`.
48. `src/lib/components/modal/RgxModal.tsx` SHALL be absent; `src/lib/components/register-defaults.ts` SHALL
    register the four R09 tags replacing `RgxModal`/`RgxModalConfirm`; `src/lib/components/index.ts` SHALL export
    `modal/DecafModal.js`, `modal/DecafModalConfirm.js`, `modal/modal.helpers.js`, `offcanvas/DecafOffcanvas.js`,
    `toast/DecafToast.js`; `src/lib/utils/index.ts` SHALL export `overlay-host.js`, `RgxSpinner.js` and
    `RgxToast.js`; `tests/unit/surface.spec.ts` SHALL list `DecafModal`, `DecafModalConfirm`, `DecafOffcanvas`,
    `DecafToast`, `presentModal`, `presentModalConfirm`, `presentModalAlert`, `RgxSpinner`, `RgxToast`,
    `getRgxSpinner`, `getRgxToast` and neither removed name; `tests/unit/rendering.spec.tsx` SHALL list the four R09
    tags; `tests/unit/components.spec.tsx` SHALL render `DecafModal` in place of `RgxModal`;
    `tests/unit/security-f2-html-sinks.spec.tsx` SHALL render `DecafModal` and prove the string `inlineContent`
    stays sanitized; `tests/unit/utils.spec.tsx` SHALL use the rewritten services; and no stale import of
    `RgxModal`, `presentRgxModal`, `PresentedModal` or `RgxModalProps` SHALL remain in `src`, `tests` or `demo`.
49. `src/lib/engine/RgxRenderingEngine.tsx` SHALL NOT declare `presentModalBridge` and SHALL NOT statically import
    the modal folder; `getToast(options)` SHALL return the `getRgxToast(options)` singleton contract exposing
    `options`, `error`, `warn`, `success`, `inform`, `show` and `create`; `getSpinner(options)` SHALL return the
    `getRgxSpinner(options)` singleton contract exposing `isVisible`, `show`, `update`, `remove`, `getOptions` and
    `getMessage`; `getModal(component)` SHALL lazily import `modal.helpers.js`, default `globals.operation` to
    `OperationKeys.CREATE` when absent, and return the presented `IDecafModal` adapter; `getModal` on a server
    without `document` SHALL reject with an `InternalError` naming the missing DOM; `RgxTransactionHandler` SHALL
    keep using `getRgxToast()` for `success`/`error`; and `tests/unit/engine/overlay-engine.spec.tsx` SHALL prove
    the three methods, the lazy import, the operation default and the removal of the bridge.
50. The spec suite SHALL keep the five POLICY S2 security specs green: `security-f2-html-sinks`,
    `security-f3-url-allowlist`, `barcode-sink-gate`, `fa1-empty-state-xss` and `fa2-svg-sanitizer`.
51. The toast and spinner services SHALL stay SSR-safe (`mountOverlay` returns `undefined` without `document`,
    `RgxToast.show`/`RgxSpinner.show` resolve without throwing on the server) and SHALL unmount their hosts after
    `didDismiss` so repeated calls do not leak host elements.
52. The overlay component specs SHALL prove the for-angular cases adapted to React: modal `prepare` merge and
    handler binding, controlled `cancel`/`confirm` with pending detail, `popstate` cancel, expandable toggling,
    lightbox/transparent header classes, renderer hops by model/tag/both/neither, submit outcomes through
    `onListenEvent`, inline security channels; confirm message resolution by role, alert/plain layouts, code gate and
    button colors/visibility; offcanvas defaults, theme slots per side and state, open/close/toggle outputs, Escape
    (including `defaultPrevented`), outside click/drag/`bgClose`/`push`, scroll lock, focus move/restore/containment,
    fullscreen top layer and close-button API; toast lifecycle, buttons, auto-dismiss and theme contracts.
53. The gates SHALL exit 0: `npm run lint`, `npx tsc --noEmit -p tsconfig.json`, `npm run test:all`,
    `npm run build:prod && npm run test:lib`, `npm run test:circular`,
    `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` and
    `npm run build-storybook`; the built `lib/styles.css` SHALL contain the ported overlay rules
    (`dcf-modal-component`, `dcf-offcanvas-panel`, `dcf-toast-container`); and the stories SHALL be opened in light
    and dark at phone and desktop widths with the check recorded in `REPORT.md` (screenshots not committed, POLICY
    gates).

## Out of scope

| Excluded | Why |
| --- | --- |
| `getNgxSelectOptionsModal` and the pin modal presentation helper | Depend on `RgxList` (R14) and the pin form element (R11); R09 ships `presentModal`, `presentModalConfirm`, `presentModalAlert` and the engine `getModal` only |
| Replacing `RgxComponentRenderer` inside the modal/offcanvas with `DecafRenderer` | R12 owns the new renderer; the roadmap row says modal content renders through `RgxComponentRenderer` until R13 |
| Wiring modal child events into the R01 render tree / a new engine event sink | R12/R13 own the new renderer; the `onListenEvent` callback bridges the content until then |
| A `DecafInput` for the confirm code field | R10 owns the form elements; the native input carries label, `aria-describedby` and theme classes until R10 |
| Porting the Angular `getNgxModalCrudComponent` / `getNgxInlineModal` helpers | Depend on R12/R13 CRUD form and the new renderer; R10-R13 replace the legacy CRUD path |
| `src/diagrams/**` | Out of the program (AD-010, W8) |
| Rewriting `RxIn`/`RxOut` of the demo shell or building a shell page | R33 owns the demo and R15 the shell |

## Assumptions

| Assumption | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Modal content event bridge | `DecafModal` and `DecafOffcanvas` pass an `onListenEvent` callback through `globals` to the rendered `RgxComponentRenderer` content, and expose `handleEvent` | The for-angular renderer emits `listenEvent`; `RgxComponentRenderer` has no event callback and R12 owns the new renderer; the callback keeps the for-angular routing testable until R13 | y |
| Inline trusted content channel | `inlineContent: string \| HTMLElement \| ReactNode` with `ReactNode` as the developer-trusted channel replacing Angular `SafeHtml` | React's native trusted content is a ReactNode; no branded `SafeHtml` type exists in the React kit | y |
| Confirm-code input | Native `<input type="text">` styled with `modalConfirmTheme.codeInput` until R10's `DecafInput` exists | R10 owns form elements; the native input proves the label, `aria-describedby`, `autocomplete`, `maxLength` and unlock contract | y |
| Modal confirm helper on the server | `presentModal` returns `undefined` without `document`; `engine.getModal` rejects with `InternalError` | No DOM to mount into; the methods cannot produce a live modal on the server | y |
| Overlay host behavior | `overlay-host.ts` uses `createRoot` + `flushSync` and appends a `div` to `document.body`, unmounting and removing it once | for-react has no engine `createHostComponent`; the legacy presenters used `react-dom/client`; keeping the helper local avoids an engine-core API outside the row | y |
| Offcanvas `header`/`footer` props | Named ReactNode props `header` and `footer` replace the Angular `[offcanvasHeader]`/`[offcanvasFooter]` slots | POLICY E11 maps projected regions to one named ReactNode prop per region | y |
| Offcanvas React handle | `DecafOffcanvasHandle { open, close, toggle }` through the React 19 `ref` prop | React has no template method call on a component instance; R06 (`DecafLoadingHandle`) set the classic ref-handle pattern | y |
| Toast React handle | `DecafToastHandle { present, dismiss, onWillDismiss, onDidDismiss }` through the React 19 `ref` prop | Same as the loading overlay; `RgxToast.create` returns the handle | y |
| `RgxSpinner`/`RgxToast` naming | Keep the `Rgx`-prefixed util names and file paths; drop the legacy `getNgxSpinner` alias | AD-005 keeps `Rgx` for utils and services; `scopes.json` targets `src/lib/utils/RgxSpinner.ts` and `RgxToast.ts` | y |
| Modal `children` | Optional React `children` render after the renderer content; the loading container is shown only when no `tag`, `model`, `inlineContent` or `children` exists | React components accept children; the for-angular template has no content projection, so the default stays inert | y |
| `presentModal` naming | Helpers named `presentModal`, `presentModalConfirm`, `presentModalAlert` replacing legacy `presentRgxModal` with no alias | W6 forbids aliases for removed components; the names mirror for-angular `presentModalConfirm`/`presentModalAlert` | y |
| Storybook visual check | Stories open in light and dark at 375 px and 1280 px; the check is recorded in `REPORT.md` without committed screenshots | POLICY gates say screenshots are not committed; AD-008 requires one story per component | y |

**Open questions:** none - all decisions are covered by the owner decisions in `workdocs/ai/specs/STATE.md`,
the POLICY rules and the assumptions above.

## Answers

- Owner's approval of the row (team mode, plan review waived): "Pronto, segue sem narrar. Só me diz X% de 100%
  feito, previsão, N horas. Commit puxa cada entrega." - the Approved line; the Assumptions rows and criteria
  below carry the defaults under the team-mode waiver.

## Differences from the source

None - the product matches the reference contracts; the React-specific adaptations (components instead of Angular
directives, React 19 `ref` handles, the `overlay-host` mounting, the `onListenEvent` bridge, the native confirm-code
input, `useId`-free uid defaults, `ReactNode` trusted content and the ported plain-CSS overlays) come from POLICY
C2/C6/C9, Landing doors 2-8 and the React platform and are recorded in `Landing` and `Assumptions`.

## Sources

- [POLICY.md](../for-react-new-pattern-program/POLICY.md) - E4, E7, E8, E11, C1-C12, I3, I6, S1, S2, W2, W3, W5, W6, W7, gates
- [STATE.md](../../STATE.md) - AD-005, AD-008, AD-014, AD-015 and the owner approval of remaining rows
- [roadmap.md](../for-react-new-pattern-program/roadmap.md) - row R09 deliverables and removals
- [inventory.md](../for-react-new-pattern-program/inventory.md) - R09 rows and the `dade7939` snapshot note
- for-angular `dade7939`: `src/lib/components/modal/{modal.component.ts,modal.component.html,modal.component.scss,modal.component.spec.ts,modal-confirm.component.ts,modal-confirm.component.html,modal-confirm.component.spec.ts,modal-helpers.spec.ts,modal.stories.ts,theme.ts,README.md,testing/*}`, `src/lib/components/offcanvas/{offcanvas.component.ts,offcanvas.component.html,offcanvas.component.scss,offcanvas.component.spec.ts,offcanvas.stories.ts,theme.ts,README.md}`, `src/lib/components/toast/{toast.component.ts,toast.component.html,toast.component.scss,toast.component.spec.ts,toast.stories.ts,theme.ts,README.md}`, `src/lib/utils/{NgxSpinner,NgxToast}.ts`, `src/lib/utils/{NgxSpinner,NgxToast}.spec.ts`, `src/lib/engine/NgxRenderingEngine.ts:417-480`, `src/lib/engine/NgxRenderingEngine.spec.ts:1302-1400`, `src/lib/shared/{types,constants,interfaces}.ts`, `src/lib/directives/base/base.directive.ts`, `src/lib/directives/parent-component/parent-component.directive.ts`, `src/lib/i18n/data/en.json`
- `workdocs/ai/specs/.history/layout-and-positioning/` - R08 plan, checks, REPORT, evidence and prompt style
- `workdocs/ai/specs/.history/surfaces/` - R07 plan, checks and REPORT style
- `/home/demerson/development/pdm/decaf/decaf-ts/for-angular/workdocs/ai/project/instructions.md` - component, styling and testing rules
- for-angular skills: `decaf-angular-component`, `decaf-angular-styling`, `decaf-angular-testing`, `decaf-angular-storybook`, `decaf-code-smells`
- `/home/demerson/development/saaskit/utils/ai/skills/spec-lean/references/plan.md` and `checks.md` - spec schema

## Skills

Repository-local skill first: `workdocs/ai/skills/decaf-react-component/SKILL.md` (R06 pattern: folder layout,
type-only `theme.ts` contract, props/output mapping, composition, accessibility, i18n, security, registration, README,
story and spec rules). Every skill that suits the row, collected from the global catalog and the for-angular reference
skills:

- `decaf-react-component` - the React component pattern every R09 component obeys (repository-local).
- `spec-lean` - plan, checks, proofs and the slice discipline of this row.
- `typescript` - typed props and unions, `import type`, barrels and the shared type module.
- `context7-mcp` - current React 19 refs/events, Ionic React `IonModal` props/events, Popover API `showPopover` semantics and `react-dom/client` `createRoot`/`flushSync` facts before writing them.
- for-angular `decaf-angular-component` - component folder layout, `theme.ts` contract, README and naming rules (reference; Angular syntax does not apply).
- for-angular `decaf-angular-styling` - token family, dark variant on `dcf-palette-dark`, control-size tokens and no hard-coded values (reference).
- for-angular `decaf-angular-testing` - spec coverage against the reference cases, theme-slot DOM assertions, adapted from Vitest to Jest.
- for-angular `decaf-angular-storybook` - story coverage rule and canonical story set, adapted to React CSF3.
- for-angular `decaf-code-smells` - smells to keep out of the new component and service code.
- `frontend-design` - craft and self-critique pass; the analog and the kit win over aesthetics.
- `accessibility-audit` - WCAG 2.2 AA names, roles, keyboard paths, focus, scroll lock and contrast for the four components.
- `security-check` - inline content sanitization, HTMLElement images-only channel and the ported stylesheets (POLICY S1).
- `playwright-cli`, `playwright-tests` - the Storybook visual check and e2e reference for the UI row.
- `vitest` - reference only; Jest stays the runner.
- `code-reviewer` - the reviewer's review method; not used by the implementer.

## Complexity

- Score: 8
- Justification: four React components (modal, modal confirm, offcanvas, toast), the imperative modal helpers and
  `IDecafModal` adapter, two services rewritten over existing components with a new overlay host, one legacy modal
  deletion with caller migration, shared-type and constant additions, three ported stylesheets, the engine bridge
  removal, 8 one-way doors, 53 checks and 47 changed files; wide UI/accessibility/DOM/Ionic surface with
  cross-row caller updates, but no data migration or engine rewrite.

## Regression test

required: the existing `tests/unit/surface.spec.ts`, `tests/unit/rendering.spec.tsx`,
`tests/unit/components.spec.tsx`, `tests/unit/utils.spec.tsx`, `tests/unit/security-f2-html-sinks.spec.tsx`,
`tests/unit/components/theme-contract.spec.tsx`, `tests/unit/engine/core/exports.spec.ts` and
`tests/unit/styling/styles-bundle.spec.ts` guard the root surface, the registered tags, the engine materialization
path, the styles bundle walker, the existing HTML sinks and the R06/R07 component pattern this row changes; the
POLICY S2 specs (`security-f2-html-sinks`, `security-f3-url-allowlist`, `barcode-sink-gate`, `fa1-empty-state-xss`,
`fa2-svg-sanitizer`) guard the sanitizer and URL sinks the modal touches; the new
`tests/unit/components/{modal,modal-confirm,modal-helpers,offcanvas,toast}.spec.tsx`,
`tests/unit/utils/overlay-{spinner,toast}.spec.tsx`, `tests/unit/engine/overlay-engine.spec.tsx`,
`overlays-contract.spec.tsx` and `overlays-theme-parity.spec.ts` guard the four component contracts, the helpers,
the services, the engine delegation, the removals, the registry split and the theme parity with for-angular;
`npm run build:prod && npm run test:lib` and `npm run build-storybook` guard the emitted package surface, the
bundled stylesheet and the stories.
