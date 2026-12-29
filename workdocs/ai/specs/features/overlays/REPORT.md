# REPORT - R09 overlays

**Base commit:** 3a55b83ef259ed70d3c3e86b8ae6a06933fd79ec

## Playbook

feature

## Throughput

- **Blocking first steps:** S1 must land first because the modal/offcanvas/toast components and the services import
  the new shared types, `ActionRoles` keys and defaults (door 1) and `modal.helpers`/`RgxToast`/`RgxSpinner` sit on
  the overlay host (door 8); S2's modal defines the component contract `DecafModalConfirm` reuses; S6 is the last
  commit and carries the W3 barrel/registration/surface edits on top of the branch tip.
- **Independent workstreams:** after S1, S2 (modal), S3 (confirm, after S2), S4 (offcanvas), S5 (toast) touch
  disjoint folders; the task page requires a single thread and no subagents, so the implementer runs the slices in
  order.
- **Shared mutable state:** `src/lib/shared/types.ts`, `src/lib/engine/constants.ts`, `src/lib/utils/constants.ts`,
  `src/lib/engine/RgxRenderingEngine.tsx`, `src/lib/components/index.ts`, `src/lib/components/register-defaults.ts`,
  `src/lib/utils/index.ts`, `tests/unit/surface.spec.ts`, `tests/unit/rendering.spec.tsx`,
  `tests/unit/components.spec.tsx`, `tests/unit/utils.spec.tsx`, `tests/unit/security-f2-html-sinks.spec.tsx`; one
  writer, S6 serialises the removals and caller migration.
- **Smallest safe decomposition:** one implementer, six slices matching `checks.md` (S1 shared vocabulary/host/services;
  S2 modal; S3 confirm; S4 offcanvas; S5 toast; S6 contract/parity/removals/engine/gates).

## Decision

Chosen lens: **P2 - at the boundary** for all three shape choices (`evidence/PROPOSALS.md`). The modal and offcanvas
resolve model/tag to one `RgxComponentRenderer` with an `onListenEvent` callback routed to `handleEvent`; the
imperative helpers, engine and `RgxSpinner`/`RgxToast` mount the real React components through a local
`overlay-host.ts` (`createRoot`/`flushSync`); `inlineContent` accepts `string | HTMLElement | ReactNode` with the
string sanitized, the element channel images-only through `extractRenderableImages` and `ReactNode` as the
developer-trusted channel, and the confirm code uses a native accessible input until R10. The change admitted more
than one valid shape, so the proposals were written and judged before the criteria were written.

- A-P2 (one `RgxComponentRenderer` hop plus `onListenEvent` bridge) won; A-P1 (`RgxModelRenderer` for model) lost:
  contradicts the roadmap note and splits the two content paths; A-P3 (extend `RgxComponentRenderer` with a sink) lost:
  edits a shared legacy component R13 deletes and crosses R12 ownership.
- B-P2 (local `overlay-host.ts`) won; B-P1 (hand-written DOM markup) lost: duplicates component markup and breaks
  `IDecafToast`/`IDecafSpinner` parity; B-P3 (engine `createHostComponent` API) lost: unapproved engine-core API outside
  the row.
- C-P2 (`ReactNode` trusted channel + native confirm-code input) won; C-P1 (string/HTMLElement only) lost: drops the
  for-angular developer-trusted case; C-P3 (branded `SafeHtml` + R10 input now) lost: pulls R10 ownership into the row.

DECISION FLAGGED FOR REVIEW: the modal/offcanvas content bridge passes `onListenEvent` through `globals` to the rendered
`RgxComponentRenderer` content vs reading a new engine event sink - `RgxComponentRenderer` has no event callback and R12
owns the new renderer; the callback keeps the for-angular routing testable until R13.

DECISION FLAGGED FOR REVIEW: `inlineContent: string | HTMLElement | ReactNode` with `ReactNode` as the
developer-trusted channel vs a branded `SafeHtml` type or string/HTMLElement only - React's native trusted content is a
ReactNode and `sanitizeHtmlContent` stays the only HTML path (POLICY S1); the for-angular `SafeHtml` case is covered by
a React child.

DECISION FLAGGED FOR REVIEW: the confirm-code field is a native `<input type="text">` styled with
`modalConfirmTheme.codeInput` vs waiting for R10's `DecafInput` - R10 owns form elements; the native input proves the
label, `aria-describedby`, `autocomplete`, `maxLength` and unlock contract now and is swappable in R10.

DECISION FLAGGED FOR REVIEW: `overlay-host.ts` mounts overlays with `react-dom/client` `createRoot` + `flushSync` vs an
engine `createHostComponent` API - for-react has no engine host API and the legacy presenters already used
`react-dom/client`; keeping the helper local avoids adding an engine-core API outside the row.

DECISION FLAGGED FOR REVIEW: `presentModal` returns `undefined` without `document` and `engine.getModal` rejects with an
`InternalError` on the server vs resolving an inert adapter - there is no DOM to mount the modal into; the error names
the missing DOM.

DECISION FLAGGED FOR REVIEW: the offcanvas projects `header`/`footer` as named ReactNode props and exposes
`DecafOffcanvasHandle { open, close, toggle }` through the React 19 ref prop vs Angular content queries and template
method calls - POLICY E11 maps projected regions to named ReactNode props and R06 set the ref-handle pattern.

DECISION FLAGGED FOR REVIEW: `RgxSpinner`/`RgxToast` keep the `Rgx`-prefixed util names and file paths (dropping the
legacy `getNgxSpinner` alias) vs renaming to `Ngx*` - AD-005 keeps `Rgx` for utils and services and `scopes.json`
targets `src/lib/utils/RgxSpinner.ts` and `src/lib/utils/RgxToast.ts`.

## Complexity

- Score: 8
- Justification: four React components (modal, modal confirm, offcanvas, toast), the imperative modal helpers and
  `IDecafModal` adapter, two services rewritten over existing components with a new overlay host, one legacy modal
  deletion with caller migration, shared-type and constant additions, three ported stylesheets, the engine bridge
  removal, 8 one-way doors, 53 checks and 47 changed files; wide UI/accessibility/DOM/Ionic surface with cross-row
  caller updates, but no data migration or engine rewrite.

## Regression test

required: the existing `tests/unit/surface.spec.ts`, `tests/unit/rendering.spec.tsx`,
`tests/unit/components.spec.tsx`, `tests/unit/utils.spec.tsx`, `tests/unit/security-f2-html-sinks.spec.tsx`,
`tests/unit/components/theme-contract.spec.tsx`, `tests/unit/engine/core/exports.spec.ts` and
`tests/unit/styling/styles-bundle.spec.ts` guard the root surface, the registered tags, the engine materialization
path, the styles bundle walker, the existing HTML sinks and the R06/R07 component pattern this row changes; the
POLICY S2 specs (`security-f2-html-sinks`, `security-f3-url-allowlist`, `barcode-sink-gate`, `fa1-empty-state-xss`,
`fa2-svg-sanitizer`) guard the sanitizer and URL sinks the modal touches; the new
`tests/unit/components/{modal,modal-confirm,modal-helpers,offcanvas,toast}.spec.tsx`,
`tests/unit/utils/overlay-{host,spinner,toast}.spec.tsx`, `tests/unit/engine/overlay-engine.spec.tsx`,
`overlays-contract.spec.tsx` and `overlays-theme-parity.spec.ts` guard the four component contracts, the helpers,
the services, the engine delegation, the removals, the registry split and the theme parity with for-angular;
`npm run build:prod && npm run test:lib` and `npm run build-storybook` guard the emitted package surface, the
bundled stylesheet and the stories.

## Baseline gates

Recorded in `evidence/baseline-gates.md` at base commit `3a55b83ef259ed70d3c3e86b8ae6a06933fd79ec`: `npm run lint`
exit 0, `npx tsc --noEmit -p tsconfig.json` exit 0, `npm run test:all` exit 0 (234 suites, 3189 tests, 65.152 s),
`npm run build:prod` exit 0, `npm run test:lib` exit 0 (`test:lib OK — 13 esm, 12 cjs and 50 declared targets
verified`, build + gate 19.888 s), `npm run test:circular` exit 0, `check-program.mjs` exit 0 (`ok: 34 rows, 357
for-angular sources, 25 contracts`). No gate was red before the change. No Graphify (`graphify-out/` absent) and no
CodeGraph (`.codegraph/` absent) index exists in this checkout.

## Tokens

planner: not available
implementer: not available (this harness exposes no token counters)
reviewer: not available (this harness exposes no token counters)

## Implementer report (S1-S3)

**Code index:** not used: no Graphify index (`graphify-out/` absent) and no CodeGraph index (`.codegraph/` absent); the prompt's Code map paths and the for-angular reference at `dade7939` were opened directly.

### What was built

- **S1 (commit `1723055`)** - shared vocabulary, overlay host and spinner/toast services:
  - `src/lib/shared/types.ts`: added `ToastPosition`, `ToastOptions`, `ActionRole` and re-exported
    `DecafSpinnerOptions`, `DecafToastOptions`, `DecafToastRole`, `IDecafToast`, `IDecafSpinner`.
  - `src/lib/engine/constants.ts`: `ActionRoles` gained `close` and the CRUD operation keys.
  - `src/lib/utils/constants.ts`: added `DefaultModalOptions`, `DEFAULT_SPINNER_OPTIONS`,
    `DEFAULT_TOAST_OPTIONS`.
  - `src/lib/utils/overlay-host.ts`: `mountOverlay` with `createRoot` + `flushSync`, idempotent
    `unmount`, `undefined` without a document.
  - `src/lib/utils/RgxSpinner.ts`: `IDecafSpinner` facade over `DecafLoading` through the overlay
    host (serialized shows, option forwarding, progress rules, 50 ms post-`didDismiss` cleanup,
    SSR-safe).
  - `src/lib/utils/RgxToast.ts`: `IDecafToast` facade over `DecafToast` through the overlay host
    (serialized show/error/warn, replacement dismissal, option forwarding, cleanup, SSR-safe).
  - `src/lib/components/toast/{DecafToast.tsx,theme.ts,toast.css}`: ported from for-angular
    (needed at S1 because `RgxToast` mounts it; S5's README/story/spec remain).
  - Specs: `tests/unit/utils/overlay-{host,spinner,toast}.spec.tsx`,
    `tests/unit/components/overlays-contract.spec.tsx` (C1), updated `tests/unit/utils.spec.tsx`.
- **S2 (commit `590f8b5`)** - `DecafModal`:
  - `src/lib/components/modal/{theme.ts,DecafModal.tsx,modal.css,README.md,DecafModal.stories.tsx}`.
  - `theme.ts` copied byte for byte from for-angular `modal/theme.ts`; `modal.css` ports the live
    shell/hook rules of `modal.component.scss` (no legacy commented block, no palette).
  - `DecafModal` renders one `IonModal` with host classes/options/ref, the panel/header/actions/
    body tree, sanitized translated title, inline string/HTMLElement images-only/ReactNode
    channels, model/tag renderer hops with `onListenEvent`, event routing, lifecycle methods and
    the imperative controller; host unmount neutralizes Ionic's deferred re-attach.
  - Spec: `tests/unit/components/modal.spec.tsx`; contract/parity entries for the modal.
- **S3 (commit `d6e2b74`)** - `DecafModalConfirm` and helpers:
  - `src/lib/components/modal/{DecafModalConfirm.tsx,modal.helpers.ts,DecafModalConfirm.stories.tsx}`.
  - Confirmation role/message resolution, sanitized title/message, badge color/icon, plain and
    alert layouts, typed confirmation code gate with native accessible input, buttons/actions;
    `presentModal`, `presentModalConfirm`, `presentModalAlert` returning the `IDecafModal` adapter
    through `mountOverlay`.
  - Specs: `tests/unit/components/{modal-confirm,modal-helpers}.spec.tsx`; contract entries for
    `DecafModalConfirm`.
- **Doc follow-up (commit `07added`)** - `ActionRoles` JSDoc updated for the new members.

### Proofs ran (verbatim results)

Scoped S1-S3 specs (`overlay-host`, `overlay-spinner`, `overlay-toast`, `overlays-contract`,
`overlays-theme-parity`, `modal`, `modal-confirm`, `modal-helpers`, `utils.spec`):

```
Test Suites: 9 passed, 9 total
Tests:       97 passed, 97 total
Snapshots:   0 total
Time:        6.481 s, estimated 7 s
```

Checks C1-C25 proofs all pass in that run with the exact test names from `checks.md`; the
affected legacy/consumer subset (`surface`, `rendering`, `components`, `theme-contract`,
`engine/core/exports`, `styles-bundle`, `security-f2-html-sinks`):

```
Test Suites: 7 passed, 7 total
Tests:       51 passed, 51 total
Snapshots:   0 total
Time:        2.542 s
```

Full suite at head (shared vocabulary/services changed):

```
Test Suites: 242 passed, 242 total
Tests:       3271 passed, 3271 total
Snapshots:   0 total
Time:        81.919 s
```

- `npm run lint`: exit 0 (no output).
- `npx tsc --noEmit -p tsconfig.json`: exit 0 (no output).
- `npm run test:circular`: `✅ Congratulations, no circular dependency was found in your project.`

### Deviations, difficulties and flagged decisions

- **DECISION FLAGGED FOR REVIEW:** `DecafToast.tsx`, `toast/theme.ts` and `toast/toast.css` were
  created in S1 ahead of S5, because the S1 `RgxToast` service required by criteria 5-6 mounts
  `DecafToast`; S5 still owns the toast README/story/spec and any remaining parity polish. — the
  alternative was to stub or defer `RgxToast`, which would leave the S1 commit red (C5-C7).
- **DECISION FLAGGED FOR REVIEW:** `DecafModal` and `DecafModalConfirm` accept an additional
  `handleRef?: React.Ref<DecafModalHandle>` prop exposing the imperative controller
  (`prepare`, `present`, `create`, `cancel`, `confirm`, `handleEvent`, `handleWillDismiss`,
  `handleExpandToggle`, `emitWillDismiss`, `getSnapshot`) while the documented `ref` prop stays
  forwarded to the rendered `ion-modal` element. — the alternative was a single `ref` handle,
  which conflicts with criterion 10/C9 ("forwards the ref to the IonModal element").
- **DECISION FLAGGED FOR REVIEW:** `overlays-contract.spec.tsx` and
  `overlays-theme-parity.spec.ts` were created in S1/S2 with the S1-S3 surface only (modal,
  modal-confirm, `toastTheme`); S4-S6 must extend the component lists, parity (offcanvas),
  legacy removal/registration tags and engine specs. This proves C1/C8/C46/C47 at the slice
  boundary without listing files that do not exist yet.
- **Test environment adaptation:** `overlay-host.spec.tsx` and `overlays-contract.spec.tsx` run
  under `@jest-environment node` with a JSDOM instance installed for the mounting/StrictMode
  cases, because jsdom installs `document`/`window` as non-configurable globals; the server-path
  assertions in the spinner/toast/helper specs mock `mountOverlay` to `undefined` (the same guard
  path covered directly by C2).
- **Ionic deferred re-attach:** in jsdom (and mirroring for-angular BUG-24-11-2026-01) Ionic
  React can re-attach a removed `ion-modal` on a deferred frame after unmount. `DecafModal`'s
  unmount effect flips `isOpen`, neutralizes `present`, and removes the element on a microtask,
  at 50 ms and at 150 ms; the specs wait one frame/60 ms in `afterEach`.
- **Confirm theme collision:** rendering `DecafModalConfirm` as `DecafModal` with the merged
  `{...modalTheme, ...modalConfirmTheme}` theme (criterion 20) makes the inner modal's `body`
  slot share the confirm `body` class; the confirm body element is the one carrying
  `dcf-modal-alert` in alert mode.
- **Not run in this slice:** `npm run build:prod && npm run test:lib`, `build-storybook`,
  `check-program.mjs` and the Storybook visual check belong to S6 (this run stops at S3); the
  `core.css` refresh (if any) is also pending S6.

### Frontend report

**Reference Map** (files opened this run; `file:line`):

- Target/analog: `../for-angular/src/lib/components/modal/modal.component.ts:73,537,582,605,630,480`,
  `../for-angular/src/lib/components/modal/modal.component.html:1`,
  `../for-angular/src/lib/components/modal/modal.component.scss:12`,
  `../for-angular/src/lib/components/modal/modal-confirm.component.ts:221,258,292,318`,
  `../for-angular/src/lib/components/modal/modal-confirm.component.html:1`,
  `../for-angular/src/lib/components/modal/theme.ts:104,129`,
  `../for-angular/src/lib/components/toast/toast.component.ts:350,400`,
  `../for-angular/src/lib/components/toast/toast.component.html:1`,
  `../for-angular/src/lib/components/toast/toast.component.scss:1`, `../for-angular/src/lib/components/toast/theme.ts:55`,
  `../for-angular/src/lib/utils/NgxSpinner.ts:40,92,164`,
  `../for-angular/src/lib/utils/NgxToast.ts:35,149`.
- Kit primitives composed: `src/lib/components/loading/DecafLoading.tsx:39,53,159`,
  `src/lib/components/spinner/DecafSpinner.tsx:32,55`,
  `src/lib/components/button/DecafButton.tsx:1`, `src/lib/components/button/theme.ts:112`,
  `src/lib/components/icon/DecafIcon.tsx:1`,
  `src/lib/components/component-renderer/RgxComponentRenderer.tsx:29`,
  `src/lib/engine/RgxRenderingEngine.tsx:57,274,653,672,689`.
- Shared helpers/styles/tokens: `src/lib/shared/types.ts:1`, `src/lib/shared/theme-testing.ts:65`,
  `src/lib/services/RgxContext.tsx:161`, `src/lib/services/RgxTranslateService.ts:13,173`,
  `src/lib/hooks/useRgxBase.ts:74`, `src/lib/pipes/safe-html.tsx:37,284`,
  `src/lib/utils/helpers.ts:35,311,548,1005`, `src/lib/utils/constants.ts:14`,
  `src/lib/engine/constants.ts:26,155`, `src/lib/for-react-common.ts:67`,
  `src/lib/i18n/data/en.json:1015`.
- Rules/skills applied: repository `AGENTS.md`; `decaf-react-component` skill; `spec-lean`
  plan/checks/slice discipline; `theme-testing`/`expectThemeOverrideRendered`; repository
  conventions (no `forwardRef`, type-only `theme.ts`, `dcf-palette-dark`, `ngx-decaf-*` tags).

**Deviations from the analog and why:** React `IonModal` from `@ionic/react` replaces
`@ionic/angular`'s `IonModal`/`modalController`; `ReactNode` replaces `SafeHtml` as the trusted
inline channel (POLICY S1); the confirm code uses a native accessible `<input type="text">`
until R10; imperative lifecycle is exposed through `handleRef` with `ref` kept on the Ionic
element; `DecafModal` renders `DecafModalConfirm`'s body as modal children; Ionic's deferred
post-unmount re-attach is neutralized and delayed-removal guarded.

**Quality checklist:**

- Decoration: **verified** (no decorative eyebrow, gradients or invented chrome; all classes come
  from `modalTheme`/`modalConfirmTheme`/`toastTheme` copied from for-angular).
- States and feedback: **verified** (closed/open modal, loading spinner, inline string/element/
  ReactNode, confirm plain/alert/code gate/buttons, toast closed/presented/visible via specs);
  visual states: **not checked**.
- Accessibility: **verified** by specs for `role="dialog"`/`aria-modal`/`aria-labelledby`,
  translated `aria-label`s on close/expand, `aria-hidden` badges/icons, code input
  `aria-label`/`aria-describedby`/`autocomplete`/`maxLength`, `role="status"`/`aria-live` on
  toast, and `DecafLoading` dialog/status semantics; **not checked**: browser keyboard walk,
  focus-visible appearance and contrast measurements.
- Visual verification: **not visually verified** — S6 owns the Storybook run; stories exist at
  `src/lib/components/modal/DecafModal.stories.tsx` and
  `src/lib/components/modal/DecafModalConfirm.stories.tsx` (import `modal.css`). Owner must check
  `Overlays/Modal` and `Overlays/ModalConfirm` in light/dark at 375 px and 1280 px (plus
  `offcanvas`/`toast` once S4/S5 add their stories). New components have no BEFORE screenshot;
  no screenshots are committed (POLICY gates).
- Tokens: `implementer: not available (this harness exposes no token counters)`.

**Documented symbols** (JSDoc/TSDoc added or updated): `ToastPosition`, `ToastOptions`,
`ActionRole` (`src/lib/shared/types.ts`); `ActionRoles`, `DefaultModalOptions`,
`DEFAULT_SPINNER_OPTIONS`, `DEFAULT_TOAST_OPTIONS`; `OverlayHost`, `mountOverlay`;
`RgxSpinner`, `getRgxSpinner`; `RgxToastInstance`, `RgxToast`, `getRgxToast`;
`DecafToastHandle`, `DecafToastProps`, `DecafToast`; `IModalEventDetail`,
`DecafModalSnapshot`, `DecafModalHandle`, `DecafModalProps`, `DecafModalElement`,
`extractRenderableImages`, `DecafModal`; `DecafModalConfirmProps`, `DecafModalConfirm`;
`presentModal`, `presentModalConfirm`, `presentModalAlert` (`modal.helpers.ts`).


## Implementer report (S4-S6)

**Code index:** not used: no Graphify index (`graphify-out/` absent) and no CodeGraph index (`.codegraph/` absent); the prompt's Code map paths and the for-angular reference at `dade7939` were opened directly.

### What was built

- **S4 (commit `8f63c5a`)** - `DecafOffcanvas`:
  - `src/lib/components/offcanvas/{theme.ts,DecafOffcanvas.tsx,offcanvas.css,README.md,DecafOffcanvas.stories.tsx}`;
    `theme.ts` copied byte for byte from for-angular `offcanvas/theme.ts`, `offcanvas.css` ports the
    `.dcf-offcanvas-panel { max-width: 100vw; }` rule.
  - `DecafOffcanvas` ports the root/mask/panel class composition, header/title/slots/close variants
    and override props, body/children/renderer content/empty message, footer slot, lifecycle
    callbacks (`onWillOpen`/`onOpen`/`onWillClose`/`onClose`/`onIsOpenChange`), `DecafOffcanvasHandle`
    through the React 19 `ref`, focus capture/restore/containment, Escape/outside-click rules,
    exact body scroll lock and the Popover API fullscreen top layer with the deferred exit and
    320 ms fallback. No Ionic elements are rendered.
  - Spec: `tests/unit/components/offcanvas.spec.tsx`; parity extended with `offcanvasTheme`.
- **S5 (commit `c3fba90`)** - `DecafToast` docs/story/spec:
  - `src/lib/components/toast/{README.md,DecafToast.stories.tsx}` and
    `tests/unit/components/toast.spec.tsx`; `DecafToast.tsx`, `theme.ts` and `toast.css` were
    already delivered in S1/S5 scope and needed no further wiring.
- **S6 (commit `51d1766`)** - contract, parity, removals, engine and gates:
  - deleted `src/lib/components/modal/RgxModal.tsx`; exported `DecafModal`, `DecafModalConfirm`,
    `modal.helpers`, `DecafOffcanvas`, `DecafToast` from `src/lib/components/index.ts`; registered
    the four `ngx-decaf-*` tags to the Decaf components in `register-defaults.ts`; exported
    `overlay-host` from `src/lib/utils/index.ts`.
  - `src/lib/engine/RgxRenderingEngine.tsx`: removed `presentModalBridge` and the static modal
    imports; `getToast`/`getSpinner` now return the `getRgxToast`/`getRgxSpinner` singletons
    directly (exposing `inform` and the full contract); `getModal` rejects with an `InternalError`
    without `document`, defaults `globals.operation` to `OperationKeys.CREATE` and lazily imports
    `modal.helpers.js`.
  - `src/lib/engine/model-resolution.ts` (new): pure `resolveModelComponent`/`modelSupportOf`
    helper shared by the engine and the overlay components (see flagged decision below).
  - specs: extended `overlays-contract.spec.tsx` (four components, four themes, legacy removal,
    tags, root exports), `surface.spec.ts`, `rendering.spec.tsx`, `components.spec.tsx`,
    `security-f2-html-sinks.spec.tsx`; added `tests/unit/engine/overlay-engine.spec.tsx`;
    updated modal/offcanvas resolver spies; `.storybook/preview.ts` seeds the i18n catalogs;
    `src/assets/core.css` refreshed by `npm run build:prod`.

### Proofs ran (verbatim results)

Scoped checks.md commands:

```
=== host ===
PASS tests/unit/utils/overlay-host.spec.tsx
Test Suites: 1 passed, 1 total
Tests:       2 passed, 2 total
Snapshots:   0 total
Time:        0.534 s, estimated 1 s
exit: 0
=== spinner ===
PASS tests/unit/utils/overlay-spinner.spec.tsx
Test Suites: 1 passed, 1 total
Tests:       14 passed, 14 total
Snapshots:   0 total
Time:        0.775 s, estimated 1 s
exit: 0
=== toast-util ===
PASS tests/unit/utils/overlay-toast.spec.tsx
Test Suites: 1 passed, 1 total
Tests:       13 passed, 13 total
Snapshots:   0 total
Time:        0.727 s, estimated 1 s
exit: 0
=== modal ===
PASS tests/unit/components/modal.spec.tsx
Test Suites: 1 passed, 1 total
Tests:       27 passed, 27 total
Snapshots:   0 total
Time:        2.681 s, estimated 3 s
exit: 0
=== confirm ===
PASS tests/unit/components/modal-confirm.spec.tsx
Test Suites: 1 passed, 1 total
Tests:       14 passed, 14 total
Snapshots:   0 total
Time:        1.844 s, estimated 2 s
exit: 0
=== helpers ===
PASS tests/unit/components/modal-helpers.spec.tsx
Test Suites: 1 passed, 1 total
Tests:       5 passed, 5 total
Snapshots:   0 total
Time:        1.75 s, estimated 2 s
exit: 0
=== offcanvas ===
PASS tests/unit/components/offcanvas.spec.tsx
Test Suites: 1 passed, 1 total
Tests:       37 passed, 37 total
Snapshots:   0 total
Time:        1.462 s, estimated 2 s
exit: 0
=== toast ===
PASS tests/unit/components/toast.spec.tsx
Test Suites: 1 passed, 1 total
Tests:       18 passed, 18 total
Snapshots:   0 total
Time:        0.871 s, estimated 1 s
exit: 0
=== contract ===
PASS tests/unit/components/overlays-contract.spec.tsx
Test Suites: 1 passed, 1 total
Tests:       9 passed, 9 total
Snapshots:   0 total
Time:        0.896 s, estimated 1 s
exit: 0
=== parity ===
PASS tests/unit/components/overlays-theme-parity.spec.ts
Test Suites: 1 passed, 1 total
Tests:       1 passed, 1 total
Snapshots:   0 total
Time:        0.583 s, estimated 1 s
exit: 0
=== engine ===
PASS tests/unit/engine/overlay-engine.spec.tsx
Test Suites: 1 passed, 1 total
Tests:       5 passed, 5 total
Snapshots:   0 total
Time:        1.852 s, estimated 2 s
exit: 0
=== legacy ===
PASS tests/unit/utils.spec.tsx
PASS tests/unit/security-f2-html-sinks.spec.tsx
PASS tests/unit/engine/core/exports.spec.ts
PASS tests/unit/surface.spec.ts
Test Suites: 8 passed, 8 total
Tests:       66 passed, 66 total
Snapshots:   0 total
Time:        2.724 s, estimated 3 s
exit: 0
=== s2 ===
PASS tests/unit/security-f2-html-sinks.spec.tsx
PASS tests/unit/security-f3-url-allowlist.spec.tsx
PASS tests/integration/fa2-svg-sanitizer.spec.tsx
PASS tests/unit/barcode-sink-gate.spec.tsx
Test Suites: 5 passed, 5 total
Tests:       44 passed, 44 total
Snapshots:   0 total
Time:        1.404 s
exit: 0
```

Gates at the final head:

```
npm run lint: exit 0 (no output)
npx tsc --noEmit -p tsconfig.json: TypeScript: No errors found, exit 0
npm run test:all:
Test Suites: 245 passed, 245 total
Tests:       3334 passed, 3334 total
Snapshots:   0 total
Time:        87.356 s
(Ran all test suites matching /tests. real 1m28.120s)
npm run build:prod && npm run test:lib:
test:lib OK — 13 esm, 12 cjs and 50 declared targets verified
(real 0m21.731s, exit 0)
npm run test:circular:
✅ Congratulations, no circular dependency was found in your project.
(exit 0)
node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs:
ok: 34 rows, 357 for-angular sources, 25 contracts
(exit 0)
npm run build-storybook:
Storybook build completed successfully
(real 0m10.470s, exit 0)
npm run build:demo:
✓ built in 22.79s (real 0m23.476s, exit 0)
lib/styles.css: 13 occurrences of dcf-modal-component / dcf-offcanvas-panel / dcf-toast-container
```

### Deviations, difficulties and flagged decisions

- **DECISION FLAGGED FOR REVIEW:** extracted `src/lib/engine/model-resolution.ts` (new file,
  outside `## Files to change`) and switched `DecafModal`/`DecafOffcanvas` to call its
  `resolveModelComponent`; `RgxRenderingEngine.resolveModelComponent` delegates to the same
  function. Reason: `dpdm` detected the cycle `RgxRenderingEngine -> modal.helpers -> DecafModal
  -> RgxRenderingEngine` (the dynamic import of `modal.helpers` still counts as an edge), so
  keeping the lazy import required by criterion 49 and `test:circular` green meant breaking the
  component -> engine import. Alternative: keep the component import of the engine and drop the
  lazy helper import (violates criterion 49) or duplicate resolution logic. The public engine
  method and its behaviour are unchanged; modal/offcanvas specs spy on the shared resolver.
- **DECISION FLAGGED FOR REVIEW:** `src/assets/core.css` was refreshed by `npm run build:prod`
  (generated file, R07/R08 precedent); committed in S6.
- **DECISION FLAGGED FOR REVIEW:** `.storybook/preview.ts` now seeds `I18nLoader.cache` with the
  bundled `en`/`pt` catalogs. The Storybook visual check showed `DecafModalConfirm` (and the
  offcanvas empty message) rendering raw translation keys; the preview had never loaded the
  catalogs. Alternative: leave the keys in the stories. The change affects only Storybook and
  makes the stories match the runtime app.
- **Offcanvas story focus:** React's `autoFocus` prop does not emit a DOM `autofocus` attribute,
  so the story's panel focus lands on the first focusable control (the close button) rather than
  the story's search input; the component honours the documented `[autofocus]` attribute (proven
  in `offcanvas.spec.tsx`). No behaviour change.
- **S4/S6 file overlap:** the `DecafOffcanvas` import swap to `model-resolution` landed in S6
  because the cycle was only caught by the S6 circular gate; S4's commit precedes the swap.
- **Not run:** none; every row gate and proof passed at the final head.

### Frontend report (S4-S6)

**Reference Map** (files opened this run; `file:line`):

- Target/analog: `../for-angular/src/lib/components/offcanvas/offcanvas.component.ts:83,399,432,507,572,718`,
  `../for-angular/src/lib/components/offcanvas/offcanvas.component.html:1`,
  `../for-angular/src/lib/components/offcanvas/offcanvas.component.scss:8`,
  `../for-angular/src/lib/components/offcanvas/theme.ts:149,180`,
  `../for-angular/src/lib/components/offcanvas/README.md:1`,
  `../for-angular/src/lib/components/offcanvas/offcanvas.stories.ts:22`,
  `../for-angular/src/lib/components/offcanvas/offcanvas.component.spec.ts:121`,
  `../for-angular/src/lib/components/toast/toast.component.ts:65,350,400,467`,
  `../for-angular/src/lib/components/toast/toast.component.html:1`,
  `../for-angular/src/lib/components/toast/toast.component.scss:1`,
  `../for-angular/src/lib/components/toast/theme.ts:38,55`,
  `../for-angular/src/lib/components/toast/README.md:1`,
  `../for-angular/src/lib/components/toast/toast.stories.ts:21`,
  `../for-angular/src/lib/components/toast/toast.component.spec.ts:12`,
  `../for-angular/src/lib/utils/NgxToast.ts:35`, `../for-angular/src/lib/utils/NgxSpinner.ts:40`,
  `../for-angular/src/lib/engine/NgxRenderingEngine.ts:417,427,469`.
- Kit primitives composed: `src/lib/components/button/DecafButton.tsx:156`,
  `src/lib/components/button/theme.ts:30,113,142`, `src/lib/components/icon/DecafIcon.tsx:95`,
  `src/lib/components/loading/DecafLoading.tsx:39,53,159`,
  `src/lib/components/spinner/DecafSpinner.tsx:32,55`,
  `src/lib/components/toast/DecafToast.tsx:45,75,265`,
  `src/lib/components/component-renderer/RgxComponentRenderer.tsx:29`,
  `src/lib/utils/overlay-host.ts:38`, `src/lib/utils/helpers.ts:311,548,1005`,
  `src/lib/shared/theme-testing.ts:65`, `src/lib/services/RgxContext.tsx:161`,
  `src/lib/hooks/useRgxBase.ts:74`, `src/lib/engine/constants.ts:26`.
- Component pattern: `src/lib/components/modal/DecafModal.tsx:292,711,833`,
  `src/lib/components/modal/DecafModalConfirm.tsx:75,116`, `src/lib/components/modal/README.md:1`,
  `src/lib/components/modal/modal.css:1`, `src/lib/components/offcanvas/theme.ts:180`,
  `src/lib/components/offcanvas/offcanvas.css:8`, `src/lib/components/toast/toast.css:6`,
  `src/lib/components/offcanvas/DecafOffcanvas.tsx:1`, `src/lib/components/toast/DecafToast.tsx:265`.
- Rules/skills applied: repository `AGENTS.md`, `decaf-react-component` skill, `spec-lean`
  slice discipline; `I18nLoader` catalogs `src/lib/i18n/data/en.json:994,1452` and
  `src/lib/i18n/data/pt.json:994,1452`; Storybook `.storybook/main.ts:11`, `.storybook/preview.ts:10`.

**Deviations from the analog and why:** offcanvas `header`/`footer` projection slots are named
ReactNode props; `DecafOffcanvasHandle` is exposed through the React 19 `ref` prop; the fullscreen
top layer uses the native Popover API with a dynamic feature check and a 320 ms hide fallback;
model resolution goes through the shared pure helper to avoid an engine/modal cycle; toast
README/story/spec follow the React CSF3 meta pattern and import `toast.css`; Storybook preview
loads the bundled i18n catalogs so translated confirm/offcanvas text renders.

**Quality checklist:**

- Decoration: **verified** (no gradient wash, eyebrow, dot meta or invented chrome; every class
  comes from the byte-identical theme constants; offcanvas and toast match the for-angular
  visual contract in light/dark screenshots).
- States and feedback: **verified** (offcanvas closed/inert, open, push, overlay mask,
  fullscreen top layer, close variants; toast closed/presented/enter/exit/duration/buttons;
  confirm plain/alert/code gate; modal open/close; all checked in specs and Storybook).
- Accessibility: **verified** by specs and browser walk: dialog role/aria-modal/aria-labelledby,
  translated labels, inert/aria-hidden closed panel, focus move/restore/containment, Tab wrap,
  Escape/defaultPrevented, outside-click rules, toast `role="status"`/`aria-live`, code input
  label/description; **not checked**: measured contrast ratios and visible focus screenshots on
  every control.
- Visual verification (Storybook, `delegate verifies`, `npm run build-storybook` then served
  `storybook-static`):
  - BEFORE: none - new components (the legacy modal had no Storybook story).
  - AFTER screenshots (light and dark, 1280 px and 375 px) in
    `workdocs/ai/specs/features/overlays/evidence/` (untracked; POLICY says screenshots are not
    committed):
    `after-overlays-modal-{light,dark}-{1280,375}.png`,
    `after-overlays-modal-confirm-{light,dark}-{1280,375}.png`,
    `after-overlays-offcanvas-{light,dark}-{1280,375}.png`,
    `after-overlays-toast-{light,dark}-{1280,375}.png`;
    plus variant captures `after-overlays-modal-confirm-alert-light-1280.png`,
    `after-overlays-modal-confirm-code-light-1280.png`,
    `after-overlays-offcanvas-{fullscreen,push,overlay,button-close,left-side}-light-1280.png`,
    `after-overlays-offcanvas-fullscreen-dark-1280.png`,
    `after-overlays-toast-{all-colors,stacked,buttons,position-top}-light-1280.png`.
  - Checked: modal opens on IonModal and the close button dismisses it; confirm renders its
    message/badge/Confirm+Cancel buttons and the alert OK button; the confirm code gate locks
    Confirm until the six-character code is typed (verified unlocked with the code); the
    offcanvas renders each side/mode/mask/close variant, the fullscreen story shows the panel in
    the top layer, Escape closes it and focus returns to the opener button; the toast renders
    positions/layouts/colors/buttons, Undo dismisses it, AutoDismiss disappears after 3 s, and
    the dark screenshots are dark (verified). Storybook preview now renders translated labels.
- Kit findings worth a ticket: none.

**Documented symbols** (JSDoc/TSDoc added or updated in S4-S6): `OffcanvasSide`, `OffcanvasMode`,
`OffcanvasState`, `OffcanvasCloseVariant`, `IOffcanvasCloseButtonProps`,
`IOffcanvasCloseSettings`, `IOffcanvasTheme`, `offcanvasTheme` (`offcanvas/theme.ts`);
`DecafOffcanvasHandle`, `DecafOffcanvasProps`, `DecafOffcanvas` (`offcanvas/DecafOffcanvas.tsx`);
`LIST_CONTAINER_TAG`, `FORM_FALLBACK_TAG`, `modelSupportOf`, `resolveModelComponent`
(`engine/model-resolution.ts`); `RgxRenderingEngine.getToast`, `RgxRenderingEngine.getSpinner`,
`RgxRenderingEngine.getModal` (`engine/RgxRenderingEngine.tsx`). S5 documented the existing
`DecafToastHandle`, `DecafToastProps`, `DecafToast` in `toast/README.md`; no `DecafToast` source
changes were needed.

## Fix round 1 report (R09)

**Fix commit:** `4af9bf2` - `DECAF-895: fix(modal): render confirm body in helper modals and show title once`

### Findings addressed

- **F1 (Blocker) - helper confirm/alert opened an empty modal:** `DecafModalConfirm` now detects
  the modal-child bridge (`isModalChild` + `onListenEvent` supplied by `DecafModal`'s
  `RgxComponentRenderer` `globals`) and, in that mode, renders only the confirm body; its
  confirm/cancel actions route through `onListenEvent` to the outer modal's `handleEvent`
  instead of mounting a nested `DecafModal`. Standalone `<DecafModalConfirm isOpen ...>` still
  renders its own `DecafModal`, now with the header title left empty (`title=""`) while the
  confirm body keeps the translated `h2` title, so the title renders once (was twice:
  header `h3` + body `h2`). `modal.helpers.ts` registers `ngx-decaf-modal-confirm` to
  `DecafModalConfirm` when the host has not called `registerDefaultComponents` yet, so
  `presentModalConfirm`, `presentModalAlert` and `engine.getModal({ tag:
  "ngx-decaf-modal-confirm" })` render the body without a host registration precondition.
  README updated with the confirm composition contract and gotcha.
- **F1b (Major) - helper proofs passed with an empty modal:** `modal-helpers.spec.tsx` C24 tests
  now wait for and assert the rendered confirm body inside the opened outer modal: body text
  (title + message), `.dcf-icon-badge`, buttons count/shape, alert body marker, single title,
  and that the confirm button routes through the bridge to the outer `IonModal.dismiss` with
  `{ role: "confirm", data }` and role `"confirm"`. `modal-confirm.spec.tsx` now also asserts
  the standalone title renders once and no header `h3` exists.

### Reviewer probe rerun (equivalent, temporary spec deleted after the run)

```
PROBE_COMPARE {"inlineBody":"<div class=\"dcf-modal-content\" id=\"dcf-modal-content\"><p>hello probe</p></div>","confirmBody":"<div class=\"dcf-modal-confirm-body relative flex flex-col p-6\"><div class=\"dcf-icon-badge mb-3 inline-flex h-10 w-10 items-center justify-center rounded-full te","confirmBodyEmpty":false}
PROBE_ALERT {"alertBodyEmpty":false,"hasBadge":true}
```

### Gates ran at fix commit

- `npm run lint`: exit 0.
- `npx tsc --noEmit -p tsconfig.json`: exit 0.
- Affected specs (`modal`, `modal-confirm`, `modal-helpers`, `overlays-contract`,
  `overlays-theme-parity`, `engine/overlay-engine`, and the legacy subset `surface`,
  `rendering`, `components`, `utils`, `security-f2-html-sinks`, `theme-contract`,
  `engine/core/exports`, `styles-bundle`):

```
Test Suites: 14 passed, 14 total
Tests:       127 passed, 127 total
Snapshots:   0 total
Time:        9.332 s, estimated 11 s
```

- `npm run test:circular`: `✅ Congratulations, no circular dependency was found in your project.`

**Tokens:** implementer: not available (this harness exposes no token counters).
