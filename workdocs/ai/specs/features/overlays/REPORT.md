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
