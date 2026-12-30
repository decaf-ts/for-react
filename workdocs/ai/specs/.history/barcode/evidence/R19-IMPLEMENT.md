# R19 barcode implementation evidence

- Task source: ai-memory page `prompts/for-react-r19-implement.md`
  (`page_id: 01a2c623-7dff-7326-9a8f-225c65df8f42`, not truncated).
- Work folder: `/home/demerson/development/pdm/decaf/decaf-ts/for-react`, branch `DECAF-895_newForReact`.
- Reference: for-angular `80bb2db4` (`src/barcode/` unchanged from roadmap pin `b618a724`).
- Code index: not used - no `.codegraph/` or `graphify-out/` index exists in the work folder; followed
  the prompt `## Code map` paths.
- Token report: not available (harness exposes no input/output token report for this run).

## Underlying library assessment

`@bwip-js/browser` `^4.11.4` is a framework-neutral browser barcode encoder already declared as an
optional peer and already used by the previous for-react barcode entry. The reference renderer
(`barcode-renderer.ts`) has no Angular dependency; only the reference component is Angular-specific.
The port is therefore not excluded and runs with the same library and no substitution.

## Scope executed versus deferred

Allowed writes in the task prompt: `src/barcode/`, dedicated barcode tests and this evidence file.
Deferred to integration per the task prompt: shared package/config/demo files and shared
registration. No commits were made (task prompt says "Do not commit"); the IMPLEMENTER-PROMPT
one-commit-per-slice instruction was superseded by the task prompt.

Created / changed / deleted:

- Created `src/barcode/barcode-renderer/{constants.ts,types.ts,interfaces.ts,barcode-renderer.ts,README.md}`
  - reference shapes ported with `.js` relative specifiers; read-only `readOnlySet` Proxy,
    typed `BarcodeOverrides`, async `renderBarcodeSvg`/`createBarcodeContainer` with
    `await import('@bwip-js/browser')`, padding clamped with `Math.max(1, value)`,
    `backgroundcolor: 'ffffff'` forced last, `ValidationError` from `@decaf-ts/db-decorators`.
- Created `src/barcode/components/barcode/{DecafBarcode.tsx,theme.ts,README.md,DecafBarcode.stories.tsx}`
  - React 19 function component, stable sanitized `useId`, `useRgxBase`, `useTranslate`,
    `mergeTheme`, `DecafEmptyState`, async effect with stale flag, own `validateBarcodeSvg` gate,
    `DOMParser` `text/html`, single SVG-namespace root, `document.importNode`, `viewBox`
    width/height sizing, `replaceChildren`, translated `role="alert"` error with `onRenderError`
    and `node.emit("renderErrorEvent", message)`, no `dangerouslySetInnerHTML`/`innerHTML`.
  - stories: Default, Symbologies, LargePayload, InvalidPayload, Empty, DarkMode, ThemeOverride.
  - theme class strings match the for-angular reference byte for byte.
- Created `src/barcode/register-barcode.ts` - explicit idempotent `registerBarcodeComponents()`
  registering `ngx-decaf-barcode` -> `DecafBarcode` with kind `display`; never called on import.
- Updated `src/barcode/public-api.ts` - seven runtime exports (`BarcodeTypes`,
  `DEFAULT_BARCODE_OPTIONS`, `DecafBarcode`, `createBarcodeContainer`, `registerBarcodeComponents`,
  `renderBarcodeSvg`, `validateBarcodeSvg`) plus type exports `BarcodeRenderOptions`,
  `BarcodeType`, `DecafBarcodeProps`, `IBarcodeTheme`; no `Barcode`/`BarcodeComponent` alias.
- Updated `src/barcode/index.ts` - namespace JSDoc and re-export of `public-api.js` only.
- Updated `src/barcode/README.md`, created renderer and component READMEs (component README keeps
  the reference "Gotchas (do not regress)" section); entry README documents async helpers, lazy
  encoder load, white background and minimum padding, `DecafBarcode`, `ngx-decaf-barcode`,
  `registerBarcodeComponents` and the removed aliases.
- Deleted `src/barcode/components/Barcode.tsx`, `src/barcode/components/barcode-renderer.ts`,
  `src/barcode/components/index.ts`.
- Rewrote `tests/unit/barcode-renderer.spec.ts` (20 fixed name tests, async).
- Created `tests/unit/components/barcode.spec.tsx` (16 fixed name tests).
- Rewrote `tests/unit/barcode.spec.tsx` (SAA-1630 probe, 10 fixed name tests, async DecafBarcode).
- Rewrote `tests/unit/barcode-sink-gate.spec.tsx` (SAA-1915 AC#2, 3 fixed name tests, mocks
  `renderBarcodeSvg` to resolve hostile/clean markup, proves the component gate, zero `innerHTML`
  writes and imported SVG node binding).
- Created `tests/unit/barcode-theme-parity.spec.ts` (1 fixed name test against for-angular theme).
- Updated `tests/integration/barcode-packaging.spec.ts` to the five fixed name tests (new seven
  exports and lazy `@bwip-js/browser` resolution only on the first `renderBarcodeSvg` call).
- Untouched: `demo/pages/BarcodePage.tsx`, `tests/integration/barcode-demo.spec.tsx`, all shared
  W3 files, `src/lib/**`, R13-R15 working-tree changes, other delegates' files.

DECISION FLAGGED FOR REVIEW: task prompt "Do not commit ... defer shared
package/config/demo files and registration to integration" vs IMPLEMENTER-PROMPT's commit per slice,
demo page migration and full row gates - followed the task prompt: no commits, no shared builds, no
demo edits; shared registration (`register-defaults.ts`), demo page integration and the packaging
build were left for integration. `register-barcode.ts` sits under `src/barcode/` because door 3
requires the entry to export `registerBarcodeComponents`.

DECISION FLAGGED FOR REVIEW: `BARCODE_NUMERIC_RANGES` entry count - the plan text says 18 entries,
the for-angular `80bb2db4` source has 19 (`scale`, `scaleX`, `scaleY`, `height`, `width`,
`textsize`, `addontextsize`, `padding`, `paddingwidth`, `paddingheight`, `paddingtop`, `paddingleft`,
`paddingright`, `paddingbottom`, `borderwidth`, `borderleft`, `borderright`, `bordertop`,
`borderbottom`). Followed the source binding (19) and asserted 19 in the spec.

## Proofs

### Focused barcode unit suites and POLICY S2 sibling specs

Command:

```sh
NODE_ENV=test npx jest --watchman=false --verbose --runInBand \
  tests/unit/barcode-renderer.spec.ts tests/unit/components/barcode.spec.tsx \
  tests/unit/barcode.spec.tsx tests/unit/barcode-sink-gate.spec.tsx \
  tests/unit/barcode-theme-parity.spec.ts \
  tests/unit/security-f2-html-sinks.spec.tsx tests/unit/security-f3-url-allowlist.spec.tsx \
  tests/integration/fa1-empty-state-xss.spec.tsx tests/integration/fa2-svg-sanitizer.spec.tsx
```

Result (tail, verbatim):

```text
PASS tests/unit/barcode-renderer.spec.ts
  barcode-renderer
    ✓ ships the constants types interfaces and helper modules with the reference defaults
    ✓ exports only the documented names
    ✓ keeps the SVG allowlists read-only
    ✓ rejects invalid arguments and options before importing the encoder
    ✓ rejects out-of-range scale options and payloads over 4096 characters
    ✓ rejects dangerous option values and never leaks a malicious option marker
    ✓ rejects unsupported symbologies prototype keys and non-string text and defaults to datamatrix
    ✓ accepts a 4096 character payload and rejects 4097 and coercing numeric scale bounds
    ✓ rejects a wrong-case symbology
    ✓ renders valid overrides for every symbology and keeps a white background and non-zero quiet zone
    ✓ rejects parser-differential PoCs and accepts a minimal safe svg through the parsed DOM oracle
    ✓ rejects comments processing instructions CDATA text non-SVG namespaces wrong xmlns and multiple roots
    ✓ rejects disallowed markup shapes and attributes
    ✓ fails closed when DOMParser is unavailable
    ✓ never emits unsafe markup for malicious payloads and valid gs1 output
    ✓ renders or rejects parser-differential payloads and options with only safe parsed DOM output
    ✓ returns a validated svg container validates all symbologies and never exposes PoCs
    ✓ returns undefined and logs when options are rejected or encoding fails
    ✓ throws ValidationError for invalid width and height before encoding
    ✓ accepts the five digit dimension edge and rejects out of pattern values before encoding
PASS tests/unit/components/barcode.spec.tsx
  DecafBarcode
    ✓ ships its folder theme parity stories and documentation and overrides every slot
    ✓ accepts the common props and drives value type and options from props
    ✓ renders under StrictMode and on the server without window and never uses forwardRef
    ✓ renders the empty state for empty or whitespace-only values
    ✓ exposes all theme slots merges className and sets a stable data-uid
    ✓ renders the translated label and aria-label on the role img container
    ✓ toggles the dark palette class through the media service and ignores it when disabled
    ✓ renders one validated svg for every supported symbology
    ✓ re-renders and replaces the previous svg when value type or options change
    ✓ drops the result of superseded inputs
    ✓ renders no scripts foreign objects event attributes or scheme links
    ✓ fails closed and emits on a payload over 4096 characters
    ✓ fails closed for an invalid symbology and invalid option value
    ✓ recovers from an error when the inputs become valid
    ✓ does not register ngx-decaf-barcode on import and registers it idempotently on request
    ✓ documents the entry renderer and component contracts in the READMEs
PASS tests/unit/barcode.spec.tsx
  [SAA-1630] barcode user payload -> validated SVG chain
    ✓ renders validated SVG through the DecafBarcode host
    ✓ qr payload containing an img-onerror vector yields no img handler markup
    ✓ datamatrix payload with angle-bracket script markup is encoded never emitted as markup
    ✓ alttext option cannot smuggle markup into the rendered svg
    ✓ hostile payload still yields a validated svg-only container
    ✓ outerHTML round-trip serializes without injecting attacker markup
    ✓ gates the component on validation so malicious output is never bound
    ✓ produces only allowlisted elements and attributes in the rendered svg
    ✓ keeps renderBarcodeSvg output equivalent to the rendered markup
    ✓ does not export the removed Barcode aliases
PASS tests/unit/barcode-sink-gate.spec.tsx
  [SAA-1915 AC #2] Barcode independent sink gate
    ✓ rejects hostile encoder output with an onload handler before it reaches the DOM
    ✓ rejects hostile encoder output with an inline script before it reaches the DOM
    ✓ runs validateBarcodeSvg on encoder output and writes no HTML string sink
    ✓ binds the exact validated markup as an imported svg node when the encoder output passes the gate
PASS tests/unit/barcode-theme-parity.spec.ts
  R19 barcode theme parity with for-angular
    ✓ matches barcodeTheme to the for-angular reference
PASS tests/unit/security-f2-html-sinks.spec.tsx
PASS tests/unit/security-f3-url-allowlist.spec.tsx
PASS tests/integration/fa1-empty-state-xss.spec.tsx
PASS tests/integration/fa2-svg-sanitizer.spec.tsx

Test Suites: 9 passed, 9 total
Tests:       92 passed, 92 total
Snapshots:   0 total
Time:        2.878 s, estimated 4 s
```

### Packaging spec (non-built proof only)

Command:

```sh
NODE_ENV=test npx jest --watchman=false --verbose --runInBand \
  tests/integration/barcode-packaging.spec.ts -t "declares"
```

Result (tail, verbatim):

```text
PASS tests/integration/barcode-packaging.spec.ts
  barcode packaging
    ✓ declares ./barcode as an ESM-only import condition (2 ms)
    built artifacts
      ○ skipped does not evaluate @bwip-js/browser from the CJS package root
      ○ skipped does not evaluate @bwip-js/browser from the ESM package root
      ○ skipped resolves ./barcode to the ESM bundle and exposes exactly the seven public exports
      ○ skipped loads @bwip-js/browser lazily on the first renderBarcodeSvg call only

Test Suites: 1 passed, 1 total
Tests:       4 skipped, 1 passed, 5 total
```

The four built-artifact proofs require `npm run build:prod` and are deferred to integration (shared
build forbidden in this run). The current `lib/` predates this change.

### Lint (scoped)

Command:

```sh
npx eslint src/barcode tests/unit/barcode-renderer.spec.ts tests/unit/components/barcode.spec.tsx \
  tests/unit/barcode.spec.tsx tests/unit/barcode-sink-gate.spec.tsx tests/unit/barcode-theme-parity.spec.ts \
  tests/integration/barcode-packaging.spec.ts
```

Result: exit 0 (`ESLint_EXIT:0`). Full `npm run lint` is a shared gate; deferred to integration.

### Type-check

Command: `npx tsc --noEmit -p tsconfig.json`

Result (verbatim output, exit 2):

```text
src/agent/components/chat-artifact-editor/ChatArtifactEditor.tsx(10,10): error TS2305: Module '"../../../code-editor/public-api.js"' has no exported member 'CodeEditor'.
src/agent/components/chat-artifact-editor/ChatArtifactEditor.tsx(121,26): error TS7006: Parameter 'value' implicitly has an 'any' type.
```

Both errors are in `src/agent` (concurrent delegate's files, outside the R19 allowed write paths);
no `src/barcode` file produced a TypeScript error. A filtered `tsconfig.jest.json` check shows only
`demo/pages/BarcodePage.tsx` importing the removed `Barcode` (integration-deferred demo migration),
the existing `@storybook/*` module resolution gap of the Jest tsconfig for stories, and the
pre-existing `for-angular` theme-parity import pattern (same as `tests/unit/components/theme-parity.spec.ts`).

### Excluded from this run (deferred to integration)

- `tests/integration/barcode-demo.spec.tsx` (C15): `demo/pages/BarcodePage.tsx` migration is
  deferred by the task prompt; the page and its spec still reference the removed `Barcode` symbol.
  Integration must migrate the page to `<DecafBarcode value={payload.trim()} type={symbology}
  options={{ scale }} className="barcode-page__canvas" label={translate("barcode.preview_aria")} />`
  and adapt the six demo tests to async waits.
- `npm run build:prod && npm run test:lib`, `npm run build-storybook`, `npm run build:demo` (shared
  builds, forbidden in this run).
- Storybook visual check (light/dark at 375 px and 1280 px) and the `REPORT.md` markers "Storybook
  visual check" / "R13-R15 preserved": `REPORT.md` is outside the allowed write paths; integration
  owns the visual check and those report lines.
- `npm run test:all`, `npm run test:circular`, `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`
  (whole-branch gates; focused tests only in this run).
- R13-R15 working-tree changes were not touched (preserved).

## Documented symbols (common rule 1)

JSDoc added or kept current in the changed code (English, repository style):

- `src/barcode/barcode-renderer/constants.ts`: `BarcodeTypes`, `DEFAULT_BARCODE_OPTIONS`,
  `MIN_BARCODE_PADDING`, `BARCODE_PADDING_OPTIONS`, `ALLOWED_BARCODE_SVG_ELEMENTS`,
  `ALLOWED_BARCODE_SVG_ATTRIBUTES`, `BARCODE_SVG_ROOT_PATTERN`, `SVG_NAMESPACE`,
  `BARCODE_SCHEME_URI_PATTERN`, `NUMERIC_BARCODE_OPTIONS`, `BOOLEAN_BARCODE_OPTIONS`,
  `COLOR_BARCODE_OPTIONS`, `ENUM_BARCODE_OPTIONS`, `FONT_BARCODE_OPTIONS`, `TEXT_BARCODE_OPTIONS`,
  `BARCODE_NUMBER_PATTERN`, `BARCODE_COLOR_PATTERN`, `BARCODE_FONT_PATTERN`,
  `BARCODE_TEXT_PATTERN`, `MAX_BARCODE_TEXT_LENGTH`, `DEFAULT_BARCODE_NUMERIC_RANGE`,
  `BARCODE_NUMERIC_RANGES`, `BARCODE_DIMENSION_PATTERN`.
- `src/barcode/barcode-renderer/types.ts`: `BarcodeType`.
- `src/barcode/barcode-renderer/interfaces.ts`: `BarcodeOverrides` (internal), `BarcodeRenderOptions`.
- `src/barcode/barcode-renderer/barcode-renderer.ts`: `validateBarcodeSvg`, `validateBarcodeOption`
  (internal), `validateBarcodeOptions` (internal), `renderBarcodeSvg`, `validateBarcodeDimension`
  (internal), `createBarcodeContainer`; module and example JSDoc updated from Angular
  `[innerHTML]`/`DomSanitizer` wording to the for-react DOM-node/validated-sink contract.
- `src/barcode/components/barcode/theme.ts`: `IBarcodeTheme`, `barcodeTheme`.
- `src/barcode/components/barcode/DecafBarcode.tsx`: `DecafBarcodeProps`, `DecafBarcode`.
- `src/barcode/register-barcode.ts`: `registerBarcodeComponents`.
- `src/barcode/public-api.ts`, `src/barcode/index.ts`: module and namespace JSDoc updated to the
  async helpers, lazy encoder load, `DecafBarcode` and explicit registration.
- `src/barcode/components/barcode/DecafBarcode.stories.tsx`: stories `Default`, `Symbologies`,
  `LargePayload`, `InvalidPayload`, `Empty`, `DarkMode`, `ThemeOverride`.
- READMEs: `src/barcode/README.md`, `src/barcode/barcode-renderer/README.md`,
  `src/barcode/components/barcode/README.md`.

STATUS: DONE
