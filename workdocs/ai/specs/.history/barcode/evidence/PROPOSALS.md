# Shape proposals - R19 barcode

Three lenses for each shape fork, written before judging. Lens P1 = minimal and local (smallest change at the point of
the symptom); P2 = at the boundary (where the data or the call enters the system); P3 = structural (what removes the
whole class of failure).

## Fork A - renderer module shape and encoder loading

- **P1 (minimal and local):** keep the single `src/barcode/components/barcode-renderer.ts` with the synchronous
  `renderBarcodeSvg`/`createBarcodeContainer` and the static `@bwip-js/browser` import; add white-background and padding
  clamping in place. Blast radius: one file plus the component. Pros: smallest diff, existing tests mostly unchanged.
  Cons: keeps the vendor statically imported on the entry module graph, contradicts the reference API and the for-angular
  owner decision (2026-11-26: async helpers with lazy library load; white background and minimum padding), and leaves
  the reference renderer folder split (`constants`/`interfaces`/`types`) unbuilt.
- **P2 (chosen, at the boundary):** port the reference renderer folder
  `src/barcode/barcode-renderer/{constants.ts,types.ts,interfaces.ts,barcode-renderer.ts,README.md}`: read-only allowlist
  sets built with the reference `readOnlySet` Proxy, typed `BarcodeOverrides` derived from the sets and enum maps,
  `ValidationError` from `@decaf-ts/db-decorators`, white background forced last and every padding option raised to at
  least 1, async `renderBarcodeSvg` and `createBarcodeContainer` that dynamically import `@bwip-js/browser` on first
  render and validate the encoder output through `validateBarcodeSvg`; delete the old file. The encoder is loaded at the
  boundary between the renderer and the external package, so the root entry and even the `/barcode` import stay free of
  the ~1 MB encoder. Blast radius: the renderer folder, the component and the barcode specs. Pros: matches the reference
  contract and its lazy-loading rule; one validated output boundary; typed options. Cons: async API change inside the
  entry (no consumer outside the demo, tests and the entry README).
- **P3 (structural):** a generic lazy-SVG-renderer abstraction (load/validate/parse cache shared with charts or other
  SVG-producing entries) plus the barcode adapter. Blast radius: new shared module under `src/lib` or a sibling entry,
  outside R19 ownership (`scopes.json`), with one consumer. Cons: speculative abstraction with no second consumer now,
  licensing/security rule stays barcode-specific, and it crosses entry ownership.

## Fork B - how the component gets validated markup into the DOM

- **P1 (minimal and local):** keep the current React sink: `useMemo` over `renderBarcodeSvg` + `validateBarcodeSvg`, bind
  the string with `dangerouslySetInnerHTML`, add empty/error theme slots, a story and a README around it. Pros: smallest
  component diff; the SAA-1915 sink gate keeps its exact shape. Cons: keeps an HTML string sink the reference explicitly
  removes ("The component contains no HTML string binding, sanitizer bypass, or trusted HTML wrapper"), does not parse
  the browser DOM or require a single root node, and loses the reference viewBox sizing and the stale-result guard.
- **P2 (chosen, at the boundary):** rewrite `DecafBarcode` as the reference component adapted to React: an effect (on
  `value`/`type`/`options`) clears the container and error, calls `renderBarcodeSvg(value, { bcid: type, options })`,
  gates the resolved markup through `validateBarcodeSvg` (the explicit component-level validator gate the for-react
  SAA-1915 AC#2 spec proves), parses the validated markup with `DOMParser` in `text/html`, requires exactly one
  SVG-namespace `<svg>` root, imports the node with `document.importNode(root, true)`, sets width/height from a positive
  `viewBox`, and replaces the container children with `replaceChildren`; a stale flag drops superseded or unmounted
  results; failures clear the container, show the translated `role="alert"` error and call `onRenderError` plus
  `node.emit("renderErrorEvent", message)`. No `dangerouslySetInnerHTML` and no `innerHTML` in the component. Empty and
  whitespace values render `DecafEmptyState` with the translated `component.barcode.empty`. Blast radius: the new
  component folder and its specs. Pros: reference behaviour, no HTML string sink, keeps the SAA-1915 gate meaningful
  after the sink disappears; the DOM boundary is the single place markup enters the page. Cons: async effect (tests use
  `waitFor`) and two validation passes on the same markup (cheap, bounded by the 4096-character payload limit).
- **P3 (structural):** a shared `useValidatedSvg` hook (or a generic validated-DOM-import helper in `src/lib/hooks`)
  used by `DecafBarcode` and future SVG components, with the component reduced to markup. Blast radius: a new shared
  hook module outside `src/barcode/` (not owned by R19), one consumer. Cons: shared-layer change a component row cannot
  own, speculative reuse, and it hides the reference component shape the spec compares against.

## Fork C - entry props, outputs and registration adaptation

- **P1 (minimal and local):** keep the existing `Barcode` name and sync prop names (`text`, `bcid`, `options`, ...) and
  leave the alias `BarcodeComponent`, with no registration. Pros: no caller break. Cons: violates AD-015 (`DecafBarcode`),
  W6 (no alias for a renamed component), C6 (reference prop names/defaults/unions) and the for-angular `@Dynamic()` tag
  registration; leaves the demo/tests on a for-react-only API.
- **P2 (chosen, at the boundary):** `DecafBarcode` with the reference input names and defaults (`value` `''`, `type`
  `BarcodeTypes.datamatrix`, `options`, `label` `''`, `className` `''`, `uid` stable `useId` default instead of random per
  C9, `locale`, `refreshing` `false`, `enableDarkMode` `true`) plus the for-react common props (`theme`, `node`) and the
  E8 output mapping (`renderErrorEvent` -> `onRenderError` callback + `node.emit("renderErrorEvent", message)`); no
  `Barcode`/`BarcodeComponent` alias (W6); explicit `registerBarcodeComponents()` in `src/barcode/register-barcode.ts`
  using `RgxRenderingEngine.registerComponent("ngx-decaf-barcode", DecafBarcode, { kind: "display" })` (E2/E3 - no import
  side effect); `public-api.ts` exports the reference helpers/constants/types plus `DecafBarcode`,
  `DecafBarcodeProps`, `IBarcodeTheme`, `registerBarcodeComponents`. The demo call-site keeps its props semantics with a
  minimal import/call migration. Blast radius: the entry surface, the component props, the demo call-site and the specs.
  Pros: matches AD-015, C6, E2, E8, W6 and the reference behaviour; the component registers only where the entry is
  imported. Cons: the old `Barcode` export disappears (no external consumer exists in the workspace).
- **P3 (structural):** a generic entry-component registration convention shared by every secondary entry (a common
  `register<Entry>Components` helper in `src/lib/shared`), or a global component catalog loaded per entry. Blast
  radius: `src/lib/shared` and every entry, outside R19 ownership and R16 scope; one consumer now. Cons: a program-wide
  convention change that belongs to R16/follow-up rows, unnecessary for one component.

## Judgement

Chosen lens: **P2 (at the boundary)** for all three forks.

DECISION FLAGGED FOR REVIEW: R19 planned and built in parallel with R16 (roadmap lists R19 depends on R16) vs waiting
for R16 - no logical dependency exists on the R19 paths (all composed library pieces, catalogs, export map and optional
peer are already shipped before R16); the owner explicitly authorizes waiting-free parallel component rows.

DECISION FLAGGED FOR REVIEW: `DecafBarcode` calls `validateBarcodeSvg` on the encoder output itself before parsing
(reference relies on `renderBarcodeSvg`'s own validation) vs the reference single gate - keeps the for-react SAA-1915 AC#2
`barcode-sink-gate` spec (POLICY S2) meaningful after the `dangerouslySetInnerHTML` sink is removed and adds defense in
depth; valid markup is unchanged by the idempotent validator.

DECISION FLAGGED FOR REVIEW: async `renderBarcodeSvg`/`createBarcodeContainer` with a lazy dynamic `@bwip-js/browser`
import, plus forced white background and minimum padding 1 (reference, for-angular owner decision 2026-11-26) vs the
current synchronous static import and free background/padding overrides - the reference is the program's source of
behaviour (POLICY "Sources of truth"), heavy vendors load lazily (POLICY P2), and no external consumer uses the old API.

DECISION FLAGGED FOR REVIEW: `DecafBarcode` replaces `Barcode`/`BarcodeComponent` with no alias, React props follow E8
(`onRenderError` + `node.emit("renderErrorEvent")`, `node` handle instead of Angular `handlers`/`events` model signals),
`uid` defaults from `useId` (C9), and registration is an explicit `registerBarcodeComponents()` export (E2) instead of
the Angular `@Dynamic()` side effect - AD-015, W6, C9 and E2/E3.

DECISION FLAGGED FOR REVIEW: `demo/pages/BarcodePage.tsx` receives a minimal import/call migration to `DecafBarcode`
(R33 owns the demo rebuild) vs leaving the demo and its integration spec on the removed symbol - W2 requires updating
callers when a symbol is renamed or removed and the branch stays green at every commit (W5).
