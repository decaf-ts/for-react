# Reference delta - R19 barcode

- Reference checkout: `../for-angular`, branch `DECAF-26_newForAngular`, HEAD
  `80bb2db404cd56d2f7347ad83dcd7ac2c470dfb9` (`80bb2db4 DECAF-26 fix(graph): address reviewer notes on port-field teardown
  and docs`), inspected 2026-12-30.
- The roadmap records `b618a724`; R15 pinned `ab55080e`. `git -C ../for-angular diff --stat b618a724..HEAD -- src/barcode/`
  and `git -C ../for-angular diff --stat ab55080e..HEAD -- src/barcode/` both printed no diff: the R19 reference paths
  are unchanged since the roadmap pin. No inventory entry changes for R19.
- The reference working tree is read-only for this run; the committed state at `80bb2db4` was inspected.
- R19 reference paths inspected at `80bb2db4`:
  - `src/barcode/public-api.ts` (exports `createBarcodeContainer`, `renderBarcodeSvg`, `validateBarcodeSvg`;
    `BarcodeTypes`, `DEFAULT_BARCODE_OPTIONS`; types `BarcodeRenderOptions`, `BarcodeType`; `DcfBarcodeComponent`;
    type `IBarcodeTheme`)
  - `src/barcode/README.md` (entry docs: async helpers, options tables, safe output, API, behaviour)
  - `src/barcode/barcode-renderer/{barcode-renderer.ts,constants.ts,interfaces.ts,types.ts,README.md,barcode-renderer.spec.ts}`
  - `src/barcode/components/barcode/{barcode.component.ts,barcode.component.html,barcode.component.scss,barcode.component.spec.ts,barcode.stories.ts,theme.ts,README.md}`
  - `src/lib/security-probes/barcode-payload.probe.spec.ts` (SAA-1630 probe, ported in for-react `tests/unit/barcode.spec.tsx`)
  - `workdocs/ai/project/instructions.md` Decisions row (2026-11-26): the generated barcode image always has a white
    background and at least one unit of padding on every side; consumer options cannot override it;
    `renderBarcodeSvg`, `createBarcodeContainer`, `formulaToPoints` and `applyFormula` are async because their libraries
    load lazily
  - `workdocs/ai/skills/decaf-angular-component/SKILL.md` secondary-entry and lazy-import rules (component layout
    `src/<entry>/components/<name>/`, `theme.ts`, README, story, `@Dynamic()`, `IDecafComponent`, lazy `await import()` of
    heavy vendors, reuse of library components)
- Reference shapes observed (all lines are the committed `80bb2db4` files):
  - `constants.ts`: `BarcodeTypes = { gs1datamatrix, datamatrix, qrcode } as const`; `DEFAULT_BARCODE_OPTIONS = { text: '',
    includeBarcodeText: true, scale: 4, textxalign: 'center', textyalign: 'center', backgroundcolor: 'ffffff',
    paddingwidth: 4, paddingheight: 4 } as const`; `MIN_BARCODE_PADDING = 1`; `readOnlySet` Proxy that throws `TypeError`
    on `add`/`delete`/`clear` and passes the read-only collection to `forEach`; `BARCODE_PADDING_OPTIONS` (7 keys);
    `ALLOWED_BARCODE_SVG_ELEMENTS` (5: `svg`, `defs`, `clippath`, `rect`, `path`); `ALLOWED_BARCODE_SVG_ATTRIBUTES` (16:
    `viewbox`, `xmlns`, `width`, `height`, `fill`, `d`, `fill-rule`, `stroke`, `stroke-width`, `stroke-linecap`,
    `stroke-linejoin`, `transform`, `clip-path`, `clip-rule`, `id`, `opacity`); `BARCODE_SVG_ROOT_PATTERN`,
    `SVG_NAMESPACE`, `BARCODE_SCHEME_URI_PATTERN`; `NUMERIC_BARCODE_OPTIONS` (34 keys), `BOOLEAN_BARCODE_OPTIONS` (11),
    `COLOR_BARCODE_OPTIONS` (4), `ENUM_BARCODE_OPTIONS` (`textxalign`, `textyalign`, `rotate`), `FONT_BARCODE_OPTIONS` (2),
    `TEXT_BARCODE_OPTIONS` (`alttext`), `BARCODE_NUMBER_PATTERN`, `BARCODE_COLOR_PATTERN`, `BARCODE_FONT_PATTERN`,
    `BARCODE_TEXT_PATTERN`, `MAX_BARCODE_TEXT_LENGTH = 4096`, `DEFAULT_BARCODE_NUMERIC_RANGE = [-10000, 10000]`,
    `BARCODE_NUMERIC_RANGES` (18 entries), `BARCODE_DIMENSION_PATTERN = /^\d{1,5}(px)?$/`
  - `types.ts`: `BarcodeType = keyof typeof BarcodeTypes`.
  - `interfaces.ts`: `BarcodeOverrides` derived from the allowlist sets and enum option maps (`number | string` for
    numeric keys, `boolean` for boolean keys, `string` for colour/font/text keys, enum literal unions for enum keys) and
    `BarcodeRenderOptions { bcid?: BarcodeType; options?: BarcodeOverrides }`.
  - `barcode-renderer.ts`: `validateBarcodeSvg(svg)` (trim, root regex, fail closed without `DOMParser`, parse
    `text/html`, exactly one SVG-namespace `<svg>` body element, element/attribute allowlists, `xmlns` must be the SVG
    namespace, reject namespaced/`on*`/`style`/`href`/`xlink:href`/`data-*`, scheme URI regex, reject non-whitespace text,
    comments, CDATA, processing instructions, doctype; returns trimmed markup); `validateBarcodeOption` /
    `validateBarcodeOptions` (per-option type/ranges, unknown key rejection, `undefined` skipped, numeric strings
    coerced); `renderBarcodeSvg(text, options?)` async: argument validation (`typeof text === 'string'`, length <= 4096,
    `bcid` own key of `BarcodeTypes`), validates overrides, raises each `BARCODE_PADDING_OPTIONS` numeric value to
    `Math.max(1, value)`, builds encoder options with `backgroundcolor: DEFAULT_BARCODE_OPTIONS.backgroundcolor` last,
    `const { default: BwipJs } = await import('@bwip-js/browser')`, returns
    `validateBarcodeSvg(BwipJs.toSVG(encoderOptions))`; `validateBarcodeDimension`; `createBarcodeContainer(text, options?)`
    async: defaults `width = '280px'`, `height = '280px'`, validates both before creating the div, sets
    `style="width: <w>; height: <h>;"`, assigns `container.innerHTML = await renderBarcodeSvg(...)`, catches errors,
    logs `console.error('Invalid barcode data supplied:', error)` and returns `undefined`.
  - `components/barcode/barcode.component.ts`: selector `ngx-decaf-barcode`, `@Dynamic()`, inputs/models `value` (`''`),
    `type` (`BarcodeTypes.datamatrix`), `options`, `label` (`''`), `className` (`''`), `uid`
    (`dcf-barcode-${generateRandomValue()}`), `locale` (`''`), `refreshing` (`false`), `enableDarkMode` (`true`), output
    `renderErrorEvent: string`, engine registries `handlers`/`events`; an effect loads `renderBarcodeSvg(value, { bcid:
    type, options })`, drops stale results, requires `DOMParser`, parses in `text/html`, requires one SVG-namespace
    `<svg>` root, imports it with `document.importNode(root, true)`, sets `width`/`height` from a positive `viewBox`,
    `replaceChildren(svg)`; on any error clears the container, stores the error message, emits `renderErrorEvent`; clears
    before each update; follows the media service dark palette class on the host.
  - `barcode.component.html`: root `div` with `elementClass()` and `data-uid`; error `<p role="alert">` with translated
    `component.barcode.error` and `theme.error`; empty branch `ngx-decaf-empty-state` with `theme.empty`,
    `title="component.barcode.empty" | translate`, `translatable=false`, `showIcon=false`; container div with
    `theme.container`, `hidden` while error or empty, `role="img"`, `aria-label="(label || component.barcode.label) |
    translate"`.
  - `theme.ts`: `IBarcodeTheme` (`root`, `container`, `empty`, `error`); `barcodeTheme = { root: 'dcf-barcode block w-full',
    container: 'flex w-full justify-center overflow-auto', empty: 'w-full',
    error: 'text-sm font-semibold text-error-600 dark:text-error-500' } as const satisfies IBarcodeTheme`.
  - `barcode.component.scss`: only `:host { display: block; }` (no CSS file needed in for-react; root carries `block w-full`).
  - `barcode.component.spec.ts`: 12 cases (every symbology renders one svg; re-render replaces svg on value/type/options;
    empty/whitespace empty state; >4096 fail closed and emit; invalid symbology and option; recovery; no scripts/foreign
    objects/event attrs/scheme links; stale drop; theme slots and className; IDecafComponent members; writable model
    signals and handler registries; dark palette class through media service).
  - `barcode.stories.ts`: Default, Symbologies, LargePayload, InvalidPayload, Empty, DarkMode.
  - `barcode-renderer.spec.ts`: public surface, read-only allowlists, payload fuzzing (SAA-1459/1490), parser-differential
    PoCs and fuzzing (SAA-1501), bounded options/payload (F-3), option fuzzing, argument validation, valid overrides,
    white background and non-zero quiet zone per symbology, boundary examples (4096/4097, wrong-case bcid, numeric scale
    coercion), `DOMParser` fail-closed, unsafe constructs, `validateBarcodeSvg` rejection list, `createBarcodeContainer`
    (validated innerHTML, GS1, all symbologies, PoC rejection, options rejection, invalid width/height, dimension edges,
    encoding failure logging).
- For-react current state (base `d428392`): sync static-import renderer in
  `src/barcode/components/barcode-renderer.ts` (all constants inline, `Partial<BwippOptions>` options, no white-background
  enforcement, no minimum padding), sync-allowed background override, `src/barcode/components/Barcode.tsx` with
  `dangerouslySetInnerHTML`, `BarcodeComponent` alias, no theme/README/story/folder layout, no registration, plus its
  specs/README at the entry root. R19 rewrites these to the reference contract; the old files leave.
