# Barcode

**Approved**: 2026-12-30 - user: "Owner prioritizes components and explicitly authorizes up to three independent component rows concurrently, without waiting for R15/R16 when no logical dependency exists. Plan R19 barcode in `workdocs/ai/specs/features/` per roadmap and project policy; R13-R15 work is uncommitted and other delegates work concurrently, so preserve all existing files and only write a dedicated R19 spec folder. Inspect code, reference, dependencies, define precise component-only file ownership and tests; flag genuine dependency blockers and technical decisions, no owner questions for routine matters. Do not implement, commit, push, install, create worktrees or delegate; never read secrets." (program-wide approval of remaining rows in POLICY.md, 2026-12-28)

Row R19 of [the program roadmap](../for-react-new-pattern-program/roadmap.md). Rules: [POLICY.md](../for-react-new-pattern-program/POLICY.md).
Checks: [checks.md](checks.md). Reference: for-angular `80bb2db4` (`DECAF-26_newForAngular`; `src/barcode/` is unchanged
from the roadmap pin `b618a724` - `evidence/reference-delta.md`).

## Problem

An application that imports `@decaf-ts/for-react/barcode` does not get the current for-angular barcode contract. The
entry still exports an older synchronous port: `renderBarcodeSvg` and `createBarcodeContainer` import `@bwip-js/browser`
statically and return values synchronously, so the roughly 1 MB encoder sits on the entry module graph and does not load
lazily; `Barcode` binds encoder output through `dangerouslySetInnerHTML` with no DOM-parsed root check, no empty state,
no translated error state, no theme, no folder README and no story; the renderer keeps every allowlist inline with
`Partial<BwippOptions>` untyped options and lets callers override the white background and remove the quiet-zone padding;
and the component is not registered under `ngx-decaf-barcode`. The four reference renderer modules
(`constants`, `interfaces`, `types`, `barcode-renderer`) and the component folder
(`src/barcode/components/barcode/`) do not exist, the entry still exports the old `Barcode`/`BarcodeComponent` names,
and `src/barcode/README.md` documents the old synchronous API. R13-R15 do not remove or change any barcode path, and the
shipped i18n catalogs already carry the barcode keys, so the row is blocked by nothing outside itself.

The people who pay are every consumer of the barcode entry, the scanners and printed labels that rely on a white
background and a quiet zone, the R16/R33 close-out that would otherwise carry an old-style entry, and the security
reviewers who lose the component-level validator gate once the HTML string sink is removed.

When this ships, an application gets the for-angular renderer contract - async validated helpers that load
`@bwip-js/browser` on first render, read-only allowlists and typed options, a white background and at least one unit of
padding forced on every side - and a themed, translated, accessible, registered `DecafBarcode` component
(`ngx-decaf-barcode`) that imports validated SVG as a DOM node, shows the shipped empty state and translated error alert,
and never uses an HTML string sink; the entry no longer exports the removed `Barcode`/`BarcodeComponent` aliases.

## Shape

This reuses the R07 `DecafEmptyState`, the R02 `useTranslate`/`useRgxBase`/media service, the R05 `mergeTheme` and
`expectThemeOverrideRendered`, the R01 `RgxRenderingEngine.registerComponent` registry and the shipped i18n catalogs; it
duplicates none of them. The rules that change an outcome (argument validation, option allowlists and numeric ranges,
white background and padding clamping, SVG allowlist parsing and fail-closed behaviour, component stale guards and DOM
root checks) run in the renderer module and the component effect, reachable by Jest without a browser through jsdom.

1. `DecafBarcode` (door 2) receives props and resolves `barcodeTheme` through `mergeTheme` (exists), the dark palette
   flag through `useRgxBase` (exists) and the translated strings through `useTranslate` (exists)
2. `renderBarcodeSvg` (door 1) in `barcode-renderer.ts` (door 1) validates text, `bcid` and options, clamps padding to
   at least 1 and forces `backgroundcolor: 'ffffff'`, then loads `@bwip-js/browser` (exists) with a dynamic `await import`
   and returns `validateBarcodeSvg` (door 1) output
3. the component effect gates the resolved markup through its own `validateBarcodeSvg` (door 1) call, parses it with
   `DOMParser` (exists) in `text/html`, requires exactly one SVG-namespace `<svg>` root, imports the node with
   `document.importNode` (exists), sets width/height from a positive `viewBox` and replaces the container children
   (door 2); any failure clears the container and renders the error state (door 2)
4. the render state renders the root `div` with the dark class and `data-uid`, the translated error `<p role="alert">` or
   `DecafEmptyState` (exists) with the translated `component.barcode.empty`, and the `role="img"` container with the
   translated label; the SVG node sits inside that container
5. `public-api.ts` (door 3) exports the runtime surface and types, and `registerBarcodeComponents` in
   `register-barcode.ts` (door 3) registers `ngx-decaf-barcode` through `RgxRenderingEngine.registerComponent` (exists)
   as a `display` component with no import side effect
6. `createBarcodeContainer` (door 1) validates `width`/`height` before encoding, builds a detached `div` with the
   validated dimensions and assigns the validated `renderBarcodeSvg` markup, returning `undefined` after logging an
   encoding or option failure
7. out: `BarcodePage.tsx` (door 5) renders `DecafBarcode` with the migrated props, and `barcode-packaging.spec.ts`
   (door 5) proves the emitted `./barcode` bundle exposes the seven runtime exports while loading `@bwip-js/browser` only
   on the first `renderBarcodeSvg` call

```mermaid
flowchart TD
    A["DecafBarcode (door 2)"] --> B["useRgxBase + useTranslate + mergeTheme (exists)"]
    A --> C["barcode-renderer.ts: renderBarcodeSvg + validateBarcodeSvg + createBarcodeContainer (door 1)"]
    C --> D["@bwip-js/browser (exists, dynamic import)"]
    C --> E["DOMParser + document.importNode (exists)"]
    A --> F["DecafEmptyState (exists) + component.barcode i18n (exists)"]
    A --> G["public-api.ts + register-barcode.ts -> RgxRenderingEngine.registerComponent (door 3 / exists)"]
    H["BarcodePage.tsx (door 5)"] --> A
    I["barcode-packaging.spec.ts (door 5)"] --> C
```

**Changes underneath**

| Front | What changes |
| --- | --- |
| domain | "barcode" rendered SVG synchronously with an HTML string sink and free CSS overrides; now the reference asynchronous, lazy-loaded, white-background and quiet-zone-guaranteed helpers plus a DOM-importing `DecafBarcode`; the demo page, the specs and the entry README branch on the new names |
| engine | no engine module changes; `RgxRenderingEngine.registerComponent` and `RgxComponentRegistry` are reused to register `ngx-decaf-barcode` as `display` from the entry |
| hooks | `useRgxBase`, `useTranslate`, `mergeTheme` are reused unchanged; the component uses React effect/state/ref hooks for the async render pipeline |
| components | new `src/barcode/components/barcode/` folder (`DecafBarcode.tsx`, `theme.ts`, `README.md`, `DecafBarcode.stories.tsx`); old `Barcode.tsx`, `barcode-renderer.ts` and `components/index.ts` deleted |
| stored data | nothing persisted; no storage key, model or catalog changes; the shipped `component.barcode.*` keys are reused |
| readers | `src/barcode/public-api.ts`, `src/barcode/index.ts`, `src/barcode/README.md`, `demo/pages/BarcodePage.tsx`, the five existing barcode specs and the new `tests/unit/components/barcode.spec.tsx` and `tests/unit/barcode-theme-parity.spec.ts` read the new names; `package.json`, `scripts/patch-barcode-exports.mjs` and `scripts/test-lib.mjs` stay unchanged |

Data: none - the entry reads a payload and options from props/arguments and computes validated SVG markup in memory;
nothing is stored, migrated or backfilled.

```mermaid
stateDiagram-v2
    [*] --> Empty : value empty or whitespace
    Empty --> Loading : non-empty value, type or options change
    Loading --> Rendered : validated svg node replaces the container children
    Loading --> Error : renderer, validator or DOM root check fails
    Rendered --> Loading : value, type or options change
    Rendered --> Empty : value becomes empty
    Error --> Loading : value, type or options change
    Error --> Empty : value becomes empty
```

## Surface

None - no HTTP route. The exported TypeScript surface (helpers, constants, types, `DecafBarcode`, `IBarcodeTheme`,
`registerBarcodeComponents`) is in `Landing`.

## Landing

| One-way door | Literal shape | Alternative rejected |
| --- | --- | --- |
| 1. Renderer folder, constants and async helpers | `src/barcode/barcode-renderer/{constants.ts,types.ts,interfaces.ts,barcode-renderer.ts,README.md}`: `constants.ts` exports `BarcodeTypes` (`gs1datamatrix`, `datamatrix`, `qrcode`), `DEFAULT_BARCODE_OPTIONS` (`text: ''`, `includeBarcodeText: true`, `scale: 4`, `textxalign: 'center'`, `textyalign: 'center'`, `backgroundcolor: 'ffffff'`, `paddingwidth: 4`, `paddingheight: 4`), `MIN_BARCODE_PADDING = 1`, `BARCODE_PADDING_OPTIONS`, read-only sets (`readOnlySet` Proxy: `add`/`delete`/`clear` throw `TypeError`, `forEach` passes the read-only collection) `ALLOWED_BARCODE_SVG_ELEMENTS` (5: `svg`, `defs`, `clippath`, `rect`, `path`), `ALLOWED_BARCODE_SVG_ATTRIBUTES` (16: `viewbox`, `xmlns`, `width`, `height`, `fill`, `d`, `fill-rule`, `stroke`, `stroke-width`, `stroke-linecap`, `stroke-linejoin`, `transform`, `clip-path`, `clip-rule`, `id`, `opacity`), `NUMERIC_BARCODE_OPTIONS` (34 keys), `BOOLEAN_BARCODE_OPTIONS` (11), `COLOR_BARCODE_OPTIONS` (4), `ENUM_BARCODE_OPTIONS` (`textxalign` 6 values, `textyalign` 3, `rotate` 4), `FONT_BARCODE_OPTIONS` (2), `TEXT_BARCODE_OPTIONS` (`alttext`), `BARCODE_SVG_ROOT_PATTERN`, `SVG_NAMESPACE`, `BARCODE_SCHEME_URI_PATTERN`, `BARCODE_NUMBER_PATTERN`, `BARCODE_COLOR_PATTERN`, `BARCODE_FONT_PATTERN`, `BARCODE_TEXT_PATTERN`, `MAX_BARCODE_TEXT_LENGTH = 4096`, `DEFAULT_BARCODE_NUMERIC_RANGE = [-10000, 10000]`, `BARCODE_NUMERIC_RANGES` (18 entries: `scale`/`scaleX`/`scaleY` `[0.01, 100]`; `height`/`width` `[1, 10000]`; `textsize`, `addontextsize`, `padding`, `paddingwidth`, `paddingheight`, `paddingtop`, `paddingleft`, `paddingright`, `paddingbottom`, `borderwidth`, `borderleft`, `borderright`, `bordertop`, `borderbottom` `[0, 1000]`), `BARCODE_DIMENSION_PATTERN = /^\d{1,5}(px)?$/`; `types.ts` exports `BarcodeType = keyof typeof BarcodeTypes`; `interfaces.ts` exports `BarcodeOverrides` typed from the sets/enum maps and `BarcodeRenderOptions { bcid?: BarcodeType; options?: BarcodeOverrides }`; `barcode-renderer.ts` exports `validateBarcodeSvg(svg): string`, `async renderBarcodeSvg(text, options?): Promise<string>` and `async createBarcodeContainer(text, options?): Promise<HTMLElement \| undefined>` with `await import('@bwip-js/browser')` only inside `renderBarcodeSvg`, padding raised with `Math.max(1, value)`, `backgroundcolor: DEFAULT_BARCODE_OPTIONS.backgroundcolor` last, `console.error('Invalid barcode data supplied:', error)` and `undefined` on encoding/option failure in the container, and width/height validated before encoding | Keeping the current one-file synchronous renderer with `Partial<BwippOptions>` and free background/padding overrides, or a generic lazy-SVG abstraction outside the entry: the reference is the program's behaviour source and the for-angular 2026-11-26 decision makes the helpers async with white background and quiet zone; a shared hook has one consumer and crosses entry ownership (`evidence/PROPOSALS.md`, Fork A) |
| 2. Component folder, theme, props and DOM pipeline | `src/barcode/components/barcode/{DecafBarcode.tsx,theme.ts,README.md,DecafBarcode.stories.tsx}`: tag `ngx-decaf-barcode`; `theme.ts` exports `IBarcodeTheme` (`root`, `container`, `empty`, `error`) and `barcodeTheme = { root: 'dcf-barcode block w-full', container: 'flex w-full justify-center overflow-auto', empty: 'w-full', error: 'text-sm font-semibold text-error-600 dark:text-error-500' } as const satisfies IBarcodeTheme` with no runtime imports; stories Default, Symbologies, LargePayload, InvalidPayload, Empty, DarkMode, ThemeOverride; `DecafBarcodeProps`: `theme?: ThemeOverride<IBarcodeTheme>`, `value?: string` (`''`), `type?: BarcodeType` (`BarcodeTypes.datamatrix`), `options?: BarcodeRenderOptions['options']`, `label?: string` (`''`), `className?: string` (`''`), `uid?: string` (default stable `useId` value, never `Math.random`), `locale?: string`, `refreshing?: boolean` (`false`), `enableDarkMode?: boolean` (`true`), `node?: IRgxNode`, `onRenderError?: (message: string) => void`; function component with no `forwardRef`, `StrictMode` and server safe; render: root `div` with `barcodeTheme.root` + `className` + `dcf-palette-dark` while dark and `enableDarkMode !== false` + `data-uid`; error `<p role="alert">` translated `component.barcode.error` + `theme.error`; empty `DecafEmptyState` with `theme.empty`, translated `component.barcode.empty`, `translatable={false}`, `showIcon={false}`; container `div` hidden while error or empty, `role="img"`, `aria-label` translated `label \|\| 'component.barcode.label'`, `theme.container`; effect: clear container and error, empty value returns, `renderBarcodeSvg(value, { bcid: type, options })` (untrimmed value) -> `validateBarcodeSvg(markup)` -> `DOMParser` `text/html` -> exactly one SVG-namespace `<svg>` body child -> `document.importNode(root, true)` -> `width`/`height` from a positive `viewBox` -> `replaceChildren(svg)`; stale flag on cleanup; catch clears container, sets error message, calls `onRenderError?.(message)` and `node?.emit('renderErrorEvent', message)`; no `dangerouslySetInnerHTML` and no `innerHTML`; old `Barcode.tsx`, `components/index.ts` deleted; no `Barcode`/`BarcodeComponent` alias | Keeping `dangerouslySetInnerHTML` or adding a shared `useValidatedSvg` hook: the reference component forbids the HTML string sink and parses/imports the validated DOM node; the for-react SAA-1915 gate is kept by the explicit `validateBarcodeSvg` call; a shared hook has one consumer and crosses `scopes.json` (Fork B); keeping the old prop names or alias violates AD-015, C6 and W6 (Fork C) |
| 3. Entry surface and explicit registration | `src/barcode/public-api.ts` runtime exports exactly seven names: `BarcodeTypes`, `DEFAULT_BARCODE_OPTIONS`, `DecafBarcode`, `createBarcodeContainer`, `registerBarcodeComponents`, `renderBarcodeSvg`, `validateBarcodeSvg`, plus types `BarcodeRenderOptions`, `BarcodeType`, `DecafBarcodeProps`, `IBarcodeTheme`; `src/barcode/register-barcode.ts` exports `registerBarcodeComponents(): void` calling `RgxRenderingEngine.registerComponent('ngx-decaf-barcode', DecafBarcode, { kind: 'display' })` (idempotent for the same component), never called as an import side effect; `src/barcode/index.ts` keeps the namespace JSDoc and re-exports `public-api.ts`; `package.json` `exports["./barcode"]` stays the ESM-only `import` condition patched by `scripts/patch-barcode-exports.mjs` | Exporting the old `Barcode`/`BarcodeComponent` names, auto-registering at import (the old charts pattern) or adding the tag to `src/lib/components/register-defaults.ts`: W6 forbids aliases, E2 forbids import side effects and gives each entry its own register function, and `register-defaults.ts` is a W3 shared file outside R19 ownership |
| 4. Validation and DOM sink boundary | Component: `validateBarcodeSvg(markup)` before parsing; `DOMParser` `text/html`; single SVG-namespace `<svg>` root; `document.importNode` + `replaceChildren`; no HTML string sink; fail closed when `DOMParser` or validation fails -> translated error alert, no SVG. Renderer: read-only allowlists; 4096-character payload cap; option key/type/range validation before the encoder; scheme-URI rejection; non-element node rejection; `DOMParser`-less failure throws `ValidationError`; `createBarcodeContainer` validates `width`/`height` (`^\d{1,5}(px)?$`) before creating the element and only assigns `renderBarcodeSvg` output to `innerHTML` | Trusting encoder output without the component gate or binding with `dangerouslySetInnerHTML`: the reference README forbids the HTML string sink, POLICY S1/S2 keep sanitizer/URL safety, and the SAA-1915 AC#2 `barcode-sink-gate` spec must stay green |
| 5. Caller migration, specs and READMEs | `demo/pages/BarcodePage.tsx` imports `DecafBarcode`, `BarcodeTypes`, `type BarcodeType` from `../../src/barcode`, drops its synchronous `renderBarcodeSvg` `useMemo`, renders `<DecafBarcode value={payload.trim()} type={symbology} options={{ scale }} className="barcode-page__canvas" label={translate("barcode.preview_aria")} />`, keeps the payload/symbology/scale/reset controls and the `barcode-chars` count; `tests/unit/{barcode-renderer.spec.ts,barcode.spec.tsx,barcode-sink-gate.spec.tsx,barcode-theme-parity.spec.ts}` and `tests/unit/components/barcode.spec.tsx` port the reference renderer and component cases and keep the SAA-1630/SAA-1915 probes; `tests/integration/barcode-demo.spec.tsx` and `tests/integration/barcode-packaging.spec.ts` follow the migrated API; `src/barcode/README.md`, `src/barcode/barcode-renderer/README.md` and `src/barcode/components/barcode/README.md` document the new API, props, security contracts and gotchas | Leaving the demo and specs on the removed symbol or rewriting the demo layout: W2 requires the import/call update when a renamed symbol is removed and W5 keeps the branch green at every commit; the demo rebuild is R33's row |

- Nothing else in this change is hard to reverse

## Criteria

### S1: Renderer helpers (P1)

The renderer folder ships the reference constants, types, options and async validated helpers.

**Acceptance Criteria**

1. The `src/barcode/barcode-renderer/` folder SHALL contain `constants.ts`, `types.ts`, `interfaces.ts`, `barcode-renderer.ts` and `README.md`; `constants.ts` SHALL export `BarcodeTypes` (`gs1datamatrix`, `datamatrix`, `qrcode`), `DEFAULT_BARCODE_OPTIONS` (`text: ''`, `includeBarcodeText: true`, `scale: 4`, `textxalign: 'center'`, `textyalign: 'center'`, `backgroundcolor: 'ffffff'`, `paddingwidth: 4`, `paddingheight: 4`), `MIN_BARCODE_PADDING = 1`, `BARCODE_PADDING_OPTIONS`, the read-only element (5), attribute (16) and option allowlists (numeric 34, boolean 11, colour 4, font 2, text 1, enum 3), the patterns and numeric ranges; every allowlist SHALL reject `add`, `delete`, `clear` and mutation through a `forEach` callback with a `TypeError`; `types.ts` SHALL export `BarcodeType = keyof typeof BarcodeTypes`; `interfaces.ts` SHALL export `BarcodeRenderOptions` with `bcid?: BarcodeType` and typed `options?: BarcodeOverrides` derived from the allowlist sets and enum maps.
2. The `renderBarcodeSvg(text, options?)` helper SHALL be asynchronous, SHALL default `bcid` to `datamatrix`, SHALL load the encoder with `await import('@bwip-js/browser')` only when called, and SHALL resolve to trimmed SVG markup validated by `validateBarcodeSvg`.
3. IF `text` is not a string, exceeds 4096 characters, `bcid` is not an own key of `BarcodeTypes` (including `toString`, `constructor`, `__proto__` and wrong-case names), an option key is not allowlisted, an option value has the wrong type, or a numeric option falls outside its inclusive range THEN `renderBarcodeSvg` SHALL reject with `ValidationError` before the encoder is called; decimal numeric strings SHALL coerce to numbers, and `undefined` option values SHALL be skipped.
4. WHEN options include padding overrides below 1 or a `backgroundcolor` override THEN `renderBarcodeSvg` SHALL pass `backgroundcolor: 'ffffff'` and every padding option at least 1 to the encoder; the rendered SVG SHALL carry a `rect` with `fill="#ffffff"` and path coordinates within `[1, max(width, height) - 1]` for every supported symbology.
5. The `validateBarcodeSvg(svg)` helper SHALL trim the markup, parse it with `new DOMParser().parseFromString(markup, 'text/html')`, require exactly one body element that is an SVG-namespace `<svg>`, enforce the element and attribute allowlists, require `xmlns` to equal `http://www.w3.org/2000/svg`, reject namespaced, `on*`, `style`, `href`, `xlink:href` and `data-*` attributes, scheme URIs (`javascript:`, `vbscript:`, `data:`), non-whitespace text nodes, comments, CDATA sections, processing instructions and doctype nodes, and return the trimmed markup unchanged; IF `DOMParser` is unavailable THEN it SHALL throw `ValidationError`.
6. WHEN `createBarcodeContainer(text, options?)` is called THEN it SHALL resolve to a detached `div` whose `style` is `width: <width>; height: <height>;` (defaults `280px`) and whose `innerHTML` is `renderBarcodeSvg` output; IF `width` or `height` does not match `/^\d{1,5}(px)?$/` THEN it SHALL reject with `ValidationError` before the encoder is called; IF encoding or option validation fails THEN it SHALL log `console.error('Invalid barcode data supplied:', error)` and resolve to `undefined`.
7. The rewritten `tests/unit/barcode-renderer.spec.ts` SHALL port the reference `barcode-renderer.spec.ts` cases: public surface, read-only allowlists, payload and option fuzzing, parser-differential PoCs and fuzzing (SAA-1490, SAA-1501), bounded options and payload length (F-3), argument validation, valid overrides, white background and quiet zone, boundary examples, `DOMParser` fail-closed, unsafe constructs and `createBarcodeContainer`.

### S2: `DecafBarcode` component (P1)

The component folder ships the reference theme, props, DOM pipeline, states, stories and registration.

**Acceptance Criteria**

8. The `src/barcode/components/barcode/` folder SHALL contain `DecafBarcode.tsx`, `theme.ts`, `README.md` and `DecafBarcode.stories.tsx`; `theme.ts` SHALL export `IBarcodeTheme` (`root`, `container`, `empty`, `error`) and `barcodeTheme` as `as const satisfies IBarcodeTheme` with the reference class strings (`root: 'dcf-barcode block w-full'`, `container: 'flex w-full justify-center overflow-auto'`, `empty: 'w-full'`, `error: 'text-sm font-semibold text-error-600 dark:text-error-500'`) and no runtime import; the stories SHALL export Default, Symbologies, LargePayload, InvalidPayload, Empty, DarkMode and ThemeOverride.
9. The `DecafBarcode` component SHALL be a function component accepting `theme`, `value` (default `''`), `type` (default `BarcodeTypes.datamatrix`), `options`, `label` (default `''`), `className` (default `''`), `uid` (default stable `useId` value), `locale`, `refreshing` (default `false`), `enableDarkMode` (default `true`), `node` and `onRenderError`, SHALL merge its `theme` override through `mergeTheme`, SHALL use no `forwardRef`, and SHALL render under `StrictMode` and on the server without `window` or `document`.
10. WHEN `DecafBarcode` renders THEN the root SHALL be a `<div>` with `barcodeTheme.root`, `className`, `data-uid` and `dcf-palette-dark` while dark and `enableDarkMode` is not false; WHILE `value` is empty or whitespace the component SHALL render `DecafEmptyState` with the translated `component.barcode.empty`, `translatable={false}`, `showIcon={false}` and the `empty` slot and keep the container hidden; otherwise the container SHALL be visible with `role="img"`, the translated `label || 'component.barcode.label'` and the `container` slot.
11. WHEN `value`, `type` or `options` change for a non-empty value THEN `DecafBarcode` SHALL clear the container and error, call `renderBarcodeSvg(value, { bcid: type, options })` with the untrimmed value, gate the result through `validateBarcodeSvg`, parse it with `DOMParser` in `text/html`, require exactly one SVG-namespace `<svg>` body child, import the node with `document.importNode(root, true)`, set `width`/`height` from a positive `viewBox`, and replace the container children; a completion from superseded inputs or after unmount SHALL be dropped.
12. IF `renderBarcodeSvg`, `validateBarcodeSvg` or the DOM root check fails or `DOMParser` is missing THEN `DecafBarcode` SHALL clear the container, render `<p role="alert">` with the translated `component.barcode.error` and the `error` slot, call `onRenderError(message)` once and `node.emit('renderErrorEvent', message)` once; the component SHALL NOT use `dangerouslySetInnerHTML` or assign `innerHTML`; a later valid input SHALL clear the error and render the SVG.
13. WHEN `registerBarcodeComponents()` is called THEN `RgxRenderingEngine.components('ngx-decaf-barcode')` SHALL resolve to `DecafBarcode` with kind `display`, repeated calls SHALL be no-ops, and importing the entry SHALL NOT register the tag as a side effect.
14. The new `tests/unit/components/barcode.spec.tsx` SHALL cover the reference `barcode.component.spec.ts` cases adapted to React and Jest (symbology rendering, replacement on input change, empty state, over-4096 fail closed and emit, invalid symbology and option, recovery, no scripts/foreign objects/handlers/scheme links, stale drop, theme slots and className, common props, props-as-models, dark palette class) plus folder, theme, stories, registration, override, `StrictMode`, server rendering, no `forwardRef` and type-only theme module cases.
15. The `tests/unit/barcode.spec.tsx` SAA-1630 probe, `tests/unit/barcode-sink-gate.spec.tsx` SAA-1915 AC#2 gate and `tests/unit/barcode-theme-parity.spec.ts` SHALL keep their guarantees against `DecafBarcode` and the async renderer: the component gate SHALL call `validateBarcodeSvg` on mocked encoder output, write no HTML string sink, bind a passing markup as an imported SVG node and reject hostile output; `barcodeTheme` SHALL deep-equal for-angular `80bb2db4` `src/barcode/components/barcode/theme.ts`.

### S3: Integration, packaging and row gates (P1)

The entry surface, the demo call-site, the packaging contract, the READMEs and every row gate close the row.

**Acceptance Criteria**

16. The `src/barcode/public-api.ts` module SHALL export runtime names `BarcodeTypes`, `DEFAULT_BARCODE_OPTIONS`, `DecafBarcode`, `createBarcodeContainer`, `registerBarcodeComponents`, `renderBarcodeSvg` and `validateBarcodeSvg` (exactly seven) plus types `BarcodeRenderOptions`, `BarcodeType`, `DecafBarcodeProps` and `IBarcodeTheme`; `src/barcode/index.ts` SHALL re-export `public-api.ts` with no registration side effect; `src/barcode/components/Barcode.tsx`, `src/barcode/components/barcode-renderer.ts` and `src/barcode/components/index.ts` SHALL be deleted with no `Barcode` or `BarcodeComponent` alias exported.
17. The `demo/pages/BarcodePage.tsx` page SHALL import `DecafBarcode`, `BarcodeTypes` and `type BarcodeType` from `../../src/barcode`, SHALL render `<DecafBarcode value={payload.trim()} type={symbology} options={{ scale }} className="barcode-page__canvas" label={translate("barcode.preview_aria")} />`, SHALL keep its payload, symbology, scale and reset controls and the `barcode-chars` count, and SHALL NOT call `renderBarcodeSvg` directly.
18. The `tests/integration/barcode-demo.spec.tsx` spec SHALL close its six demo scenarios against the migrated page with async waits: default DataMatrix SVG, re-render on payload change, re-render on symbology change, empty state for an empty payload, error alert for an invalid GS1 payload, and scale plus reset.
19. The `tests/integration/barcode-packaging.spec.ts` spec SHALL assert that `./barcode` stays the ESM-only import condition, the CJS and ESM package roots never evaluate `@bwip-js/browser`, importing `./barcode` resolves to `lib/esm/barcode/index.js` and exposes exactly the seven runtime exports, and `@bwip-js/browser` is resolved only on the first `renderBarcodeSvg` call.
20. The `src/barcode/README.md`, `src/barcode/barcode-renderer/README.md` and `src/barcode/components/barcode/README.md` files SHALL document the new API (async helpers, lazy encoder load, white background and minimum padding, `DecafBarcode` props, `ngx-decaf-barcode`, `registerBarcodeComponents`, security contracts, no removed aliases) and the component README SHALL keep the reference "Gotchas (do not regress)" section.
21. WHEN the row is delivered THEN `npm run lint`, `npx tsc --noEmit -p tsconfig.json`, `npm run test:all`, `npm run build:prod && npm run test:lib`, `npm run test:circular`, `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`, `npm run build-storybook` and `npm run build:demo` SHALL each exit 0, the five POLICY S2 specs SHALL stay green, the Storybook visual check of the barcode stories in light and dark at 375 px and 1280 px SHALL be recorded in `REPORT.md` with no committed screenshots, and the R13-R15 working-tree changes SHALL be preserved.

## Out of scope

| Excluded | Why |
| --- | --- |
| Rebuilding the demo layout, routes or pages | R33 owns the demo rebuild; R19 only migrates the `BarcodePage` import/call to the renamed symbol (W2) |
| Removing legacy `Rgx*Directive` classes, `DynamicModule`, the static form registry or final `src/lib` barrels and `registerDefaultComponents` | R16 (`lib-close`) owns them; R19 touches no `src/lib` file |
| Adding the `ngx-decaf-barcode` tag to `src/lib/components/register-defaults.ts`, `tests/unit/surface.spec.ts` or `tests/unit/rendering.spec.tsx` | Those are W3 shared files and `src/lib` is the main entry; the barcode entry exports its own `registerBarcodeComponents()` (E2) |
| New barcode symbologies, GS1 application-identifier or check-digit validation, or a new encoder vendor | The reference keeps `BarcodeTypes` to three symbologies and leaves business validation to the host; `@bwip-js/browser` `^4.11.4` is already the optional peer |
| CSS file or Storybook theme toolbar changes for barcode | The reference SCSS is only `:host { display: block; }`, covered by the root `block w-full` utilities; R05 owns Storybook setup |
| Editing `workdocs/ai/specs/features/for-react-new-pattern-program/inventory.md` | The task allows only this row's spec folder; no for-angular source changed on the R19 paths (`evidence/reference-delta.md`) |
| Editing `package.json`, `package-lock.json`, `scripts/patch-barcode-exports.mjs`, `scripts/test-lib.mjs` or the i18n catalogs | The export map, ESM-only patch, optional peer and `component.barcode.*` keys already exist; dependency changes are forbidden |

## Assumptions

| Assumption | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| R16 dependency | Plan and build R19 without waiting for R16 | The R19 paths depend only on shipped R01/R02/R05/R07 pieces, catalogs, export map and optional peer; the owner authorizes waiting-free parallel component rows when no logical dependency exists `evidence/PLAN.md` | n - flagged for review |
| Encoder loading and helper API | Async `renderBarcodeSvg`/`createBarcodeContainer` with a lazy dynamic `@bwip-js/browser` import, white background and minimum padding 1 | Reference is the behaviour source; for-angular owner decision 2026-11-26; POLICY P2 loads heavy vendors lazily; no external consumer uses the old API | n - flagged for review |
| Component validator gate | `DecafBarcode` calls `validateBarcodeSvg(markup)` itself before DOM parsing, in addition to `renderBarcodeSvg`'s internal validation | Keeps the for-react SAA-1915 AC#2 `barcode-sink-gate` spec (POLICY S2) meaningful after the `dangerouslySetInnerHTML` sink is removed; defense in depth with the idempotent validator | n - flagged for review |
| Component name, alias and prop mapping | `DecafBarcode` only (no `Barcode`/`BarcodeComponent`), reference prop names/defaults, E8 output `onRenderError` plus `node.emit('renderErrorEvent')`, `node` handle instead of Angular `handlers`/`events` model signals, `uid` from `useId` | AD-015, W6, C6, C9, E2, E4, E8 | y - AD-015/W6/E2/E8 |
| Registration | Explicit `registerBarcodeComponents()` export calling `RgxRenderingEngine.registerComponent('ngx-decaf-barcode', DecafBarcode, { kind: 'display' })`, no import side effect | POLICY E2/E3; each entry exports its own register function; `register-defaults.ts` is a W3 shared file | y - POLICY E2/E3 |
| Entry imports of the primary library | Relative `../../lib/...` imports for `DecafEmptyState`, `useRgxBase`, `useTranslate`, `mergeTheme`, `ReactEngineKeys` and `RgxRenderingEngine` | The for-react build has no `@decaf-ts/for-react` self-alias; existing entries import `../lib/...` (POLICY P1 allows relative where today's build requires it) | y - POLICY P1/existing entries |
| Demo call-site | Minimal import/call migration of `demo/pages/BarcodePage.tsx` to `DecafBarcode` and async rendering | W2 updates callers of a removed/renamed symbol; W5 keeps the branch green; R33 owns the demo rebuild | n - flagged for review |
| Theme parity and i18n | `barcodeTheme` copied byte for byte from for-angular `80bb2db4`; shipped `component.barcode.*` keys reused with no catalog edit | C2/C7; R02 copied the catalogs whole and both locales already carry the three keys | y - POLICY C2/C7/R02 |
| Spec locations and runner | `tests/unit/components/barcode.spec.tsx`, `tests/unit/barcode-theme-parity.spec.ts`, rewritten `tests/unit/barcode-{renderer.spec.ts,spec.tsx,sink-gate.spec.tsx}` and adapted integration specs; Jest plus React Testing Library, `vitest` reference only | POLICY C1 (specs live under `tests/`), AGENTS.md runner, existing barcode spec paths kept for the probes | y - POLICY C1/AGENTS.md |
| Inventory file | `inventory.md` stays unedited by R19 | Task allows only this row's spec folder; the reference delta changes no inventory entry (`evidence/reference-delta.md`) | n - flagged for review |

**Open questions:** none - every point is covered by the owner decisions in `workdocs/ai/specs/STATE.md`, the POLICY rules, the task authorization and the assumptions above.

## Differences from the source

- `DecafBarcode` replaces `DcfBarcodeComponent` per AD-015; `value`, `type` and `options` are controlled React props
  instead of writable Angular signals (the reference component never rewrites them), `renderErrorEvent` becomes the
  `onRenderError` callback plus `node.emit('renderErrorEvent', message)` per E8, and the Angular `handlers`/`events`
  registries become the `node` handle per E4.
- `uid` defaults to a stable `useId` value instead of `dcf-barcode-${generateRandomValue()}` because POLICY C9 forbids
  `Math.random` during render.
- The component calls `validateBarcodeSvg` on the encoder output before DOM parsing (the reference relies on
  `renderBarcodeSvg`'s validation) to keep the for-react SAA-1915 AC#2 gate and POLICY S2 `barcode-sink-gate` spec after
  the `dangerouslySetInnerHTML` sink is removed.
- Registration is the explicit `registerBarcodeComponents()` export (E2) instead of the Angular `@Dynamic()` import side
  effect; the entry is imported only where barcode is used.
- The reference folder ships a `barcode.component.scss` with only `:host { display: block; }`; for-react has no CSS file
  and keeps the root `block w-full` classes in `theme.ts` (C4).
- `DecafBarcode.stories.tsx` adds a ThemeOverride story to the six reference stories to follow the repository component
  pattern (AD-008, `decaf-react-component`).
- Entry production imports use relative `../../lib/...` paths because the for-react build has no package self-alias
  (existing entries use `../lib/...`).

## Sources

- [POLICY.md](../for-react-new-pattern-program/POLICY.md) - E1-E16, C1-C12, S1-S2, P1-P3, W1-W8, gates of every row
- [STATE.md](../../STATE.md) - AD-004, AD-008, AD-009, AD-015 and the owner approval of remaining rows
- [roadmap.md](../for-react-new-pattern-program/roadmap.md) - row R19 (`barcode`) deliverables, `src/barcode/` ownership and the R16 entry
- [scopes.json](../for-react-new-pattern-program/scopes.json) - R19 target `src/barcode/` and reference `src/barcode/`
- for-angular `80bb2db4` (read-only): `src/barcode/**`, `src/lib/security-probes/barcode-payload.probe.spec.ts`,
  `workdocs/ai/project/instructions.md` barcode decision (2026-11-26), `workdocs/ai/skills/decaf-angular-component/SKILL.md`
  secondary-entry and lazy-import rules
- `workdocs/ai/specs/features/barcode/evidence/` - `baseline-gates.md`, `reference-delta.md`, `PLAN.md`, `PROPOSALS.md`
- `workdocs/ai/skills/decaf-react-component/SKILL.md` - the repository component pattern
- `/home/demerson/development/saaskit/utils/ai/skills/spec-lean/references/plan.md` and `checks.md` - spec schema

## Skills

Repository-local first: `workdocs/ai/skills/decaf-react-component/SKILL.md` (folder layout, type-only `theme.ts`,
props/output mapping, accessibility, i18n, registration, README, story and spec rules). Every skill that suits the row,
collected from the global catalog and the for-angular reference skills:

- `decaf-react-component` - the React component pattern for `DecafBarcode`, its folder, theme, README, story and spec.
- `spec-lean` - plan, checks, proofs and the slice discipline of this row.
- `typescript` - typed `BarcodeOverrides`, options interfaces, props, reader proxies and the async helper signatures.
- `context7-mcp` - current React 19 (`useId`, effects, `StrictMode`, SSR), `DOMParser`/`importNode` and
  `@bwip-js/browser` 4.11 facts before writing them.
- for-angular `decaf-angular-component` - secondary entry layout, `theme.ts`, README, story and lazy third-party loading
  rules (reference; Angular syntax does not apply).
- for-angular `decaf-angular-styling` - tokens, dark variant and no hard-coded values (reference).
- for-angular `decaf-angular-testing` - spec coverage against the reference cases (adapted to Jest/RTL).
- for-angular `decaf-angular-storybook` - story coverage rule and canonical story set (adapted to React CSF3).
- for-angular `decaf-code-smells` - smells to keep out of the component and renderer.
- for-angular `decaf-angular-renderer` - engine registration/handler contract for the `node` handle and emitted output
  (reference).
- `security-check` - HTML/SVG/URL sink review of the validated SVG pipeline, DOM import and container path (POLICY S1/S2).
- `frontend-design` - craft and critique pass; the analog and the kit win over aesthetics.
- `accessibility-audit` - WCAG 2.2 AA checks for the `role="img"` label, `role="alert"` error and empty state.
- `playwright-cli` and `playwright-tests` - the Storybook visual check.
- `vitest` - reference only; Jest stays the runner.
- `code-reviewer` - the reviewer's review method; not used by the implementer.

## Complexity

- Score: 6
- Justification: one React component (`DecafBarcode`) with theme, README, story and spec; the barcode renderer rewritten
  into the four reference modules with async lazy encoder loading, enforced white background and quiet zone, read-only
  allowlists and typed options; the entry surface, explicit registration and removal of the old component/renderer/alias
  with the demo call-site migration; five unit spec files (two new) and two integration specs adapted, including the
  SAA-1630 and SAA-1915 security gates and the packaging lazy-load probe; no dependency, data migration or W3 shared-file
  change.

## Regression test

required: the existing `tests/unit/barcode-renderer.spec.ts`, `tests/unit/barcode.spec.tsx`,
`tests/unit/barcode-sink-gate.spec.tsx`, `tests/integration/barcode-demo.spec.tsx` and
`tests/integration/barcode-packaging.spec.ts` guard the renderer validation/security/output contract, the SAA-1630
payload chain, the SAA-1915 component gate, the demo integration and the ESM-only lazy packaging contract; the new
`tests/unit/components/barcode.spec.tsx` and `tests/unit/barcode-theme-parity.spec.ts` guard the component contract,
folder/theme/stories/registration and the reference theme parity; the five POLICY S2 specs (`security-f2-html-sinks`,
`security-f3-url-allowlist`, `barcode-sink-gate`, `fa1-empty-state-xss`, `fa2-svg-sanitizer`) guard the sanitizer and
URL sinks; `npm run build:prod && npm run test:lib`, `npm run build-storybook` and `npm run build:demo` guard the emitted
package surface, the stories and the migrated demo. `checks.md` C17 is the added check whose proofs include those guard
specs and gates.
