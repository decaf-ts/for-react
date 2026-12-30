# Barcode checks

Build: `npm run lint`; `npx tsc --noEmit -p tsconfig.json`
Run renderer: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/barcode-renderer.spec.ts`
Run component: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/barcode.spec.tsx`
Run probe: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/barcode.spec.tsx`
Run sink: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/barcode-sink-gate.spec.tsx`
Run parity: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/barcode-theme-parity.spec.ts`
Run demo: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/integration/barcode-demo.spec.tsx`
Run packaging: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/integration/barcode-packaging.spec.ts`
Run s2: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/security-f2-html-sinks.spec.tsx tests/unit/security-f3-url-allowlist.spec.tsx tests/unit/barcode-sink-gate.spec.tsx tests/integration/fa1-empty-state-xss.spec.tsx tests/integration/fa2-svg-sanitizer.spec.tsx`
Run full: `npm run test:all`
Run circular: `npm run test:circular`
Run program: `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`
Run lib: `npm run test:lib`
Run storybook: `npm run build-storybook`
Run demo-build: `npm run build:demo`
Plan: `workdocs/ai/specs/features/barcode/plan.md`

17 checks in 3 slices · 5 one-way doors · 0 open, of which 0 block

Test names in the proofs below are the names the specs must use; the implementer keeps them as written. Test counts:
renderer 20, component 16, probe 10, sink 3, parity 1, demo 6, packaging 5.

## Checks

### S1 - renderer helpers

**C1** - The renderer folder ships constants types interfaces helpers and README with read-only allowlists and typed options (AC 1)
Proof: run renderer | ✓ ships the constants types interfaces and helper modules with the reference defaults
Proof: run renderer | ✓ exports only the documented names
Proof: run renderer | ✓ keeps the SVG allowlists read-only

**C2** - renderBarcodeSvg validates arguments and options before loading the encoder and resolves validated markup (AC 2, AC 3)
Proof: run renderer | ✓ rejects invalid arguments and options before importing the encoder
Proof: run renderer | ✓ rejects out-of-range scale options and payloads over 4096 characters
Proof: run renderer | ✓ rejects dangerous option values and never leaks a malicious option marker
Proof: run renderer | ✓ rejects unsupported symbologies prototype keys and non-string text and defaults to datamatrix
Proof: run renderer | ✓ accepts a 4096 character payload and rejects 4097 and coercing numeric scale bounds
Proof: run renderer | ✓ rejects a wrong-case symbology

**C3** - renderBarcodeSvg forces a white background and at least one unit of padding per side for every symbology (AC 4)
Proof: run renderer | ✓ renders valid overrides for every symbology and keeps a white background and non-zero quiet zone

**C4** - validateBarcodeSvg parses with DOMParser enforces the allowlists and fails closed without DOMParser (AC 5)
Proof: run renderer | ✓ rejects parser-differential PoCs and accepts a minimal safe svg through the parsed DOM oracle
Proof: run renderer | ✓ rejects comments processing instructions CDATA text non-SVG namespaces wrong xmlns and multiple roots
Proof: run renderer | ✓ rejects disallowed markup shapes and attributes
Proof: run renderer | ✓ fails closed when DOMParser is unavailable

**C5** - Payload option and parser-differential fuzzing stays safe in output and in the container (AC 7)
Proof: run renderer | ✓ never emits unsafe markup for malicious payloads and valid gs1 output
Proof: run renderer | ✓ renders or rejects parser-differential payloads and options with only safe parsed DOM output
Proof: run renderer | ✓ returns a validated svg container validates all symbologies and never exposes PoCs

**C6** - createBarcodeContainer validates dimensions before encoding logs failures and returns validated markup (AC 6)
Proof: run renderer | ✓ returns undefined and logs when options are rejected or encoding fails
Proof: run renderer | ✓ throws ValidationError for invalid width and height before encoding
Proof: run renderer | ✓ accepts the five digit dimension edge and rejects out of pattern values before encoding

### S2 - DecafBarcode component

**C7** - The component folder ships the component theme README stories and reference theme parity (AC 8)
Proof: run component | ✓ ships its folder theme parity stories and documentation and overrides every slot
Proof: run parity | ✓ matches barcodeTheme to the for-angular reference

**C8** - DecafBarcode accepts the reference props merges the theme override never uses forwardRef and renders under StrictMode and SSR (AC 9)
Proof: run component | ✓ accepts the common props and drives value type and options from props
Proof: run component | ✓ renders under StrictMode and on the server without window and never uses forwardRef

**C9** - The component renders the root empty state role img label and dark palette class (AC 10)
Proof: run component | ✓ renders the empty state for empty or whitespace-only values
Proof: run component | ✓ exposes all theme slots merges className and sets a stable data-uid
Proof: run component | ✓ renders the translated label and aria-label on the role img container
Proof: run component | ✓ toggles the dark palette class through the media service and ignores it when disabled

**C10** - The component effect renders validated SVG through DOM parsing importNode sizing and replaceChildren with a stale guard (AC 11)
Proof: run component | ✓ renders one validated svg for every supported symbology
Proof: run component | ✓ re-renders and replaces the previous svg when value type or options change
Proof: run component | ✓ drops the result of superseded inputs
Proof: run component | ✓ renders no scripts foreign objects event attributes or scheme links

**C11** - The component fails closed through the validator gate renders the translated alert emits once and writes no HTML string sink (AC 12)
Proof: run component | ✓ fails closed and emits on a payload over 4096 characters
Proof: run component | ✓ fails closed for an invalid symbology and invalid option value
Proof: run component | ✓ recovers from an error when the inputs become valid
Proof: run sink | ✓ rejects hostile encoder output with an onload handler or inline script before it reaches the DOM
Proof: run sink | ✓ runs validateBarcodeSvg on encoder output and writes no HTML string sink
Proof: run sink | ✓ binds the exact validated markup as an imported svg node when the encoder output passes the gate

**C12** - registerBarcodeComponents registers ngx-decaf-barcode as display idempotently without an import side effect (AC 13)
Proof: run component | ✓ does not register ngx-decaf-barcode on import and registers it idempotently on request
Proof: run probe | ✓ does not export the removed Barcode aliases

**C13** - The SAA-1630 probe keeps the payload-to-output chain cases against the async renderer and DecafBarcode (AC 14, AC 15)
Proof: run probe | ✓ renders validated SVG through the DecafBarcode host
Proof: run probe | ✓ qr payload containing an img-onerror vector yields no img handler markup
Proof: run probe | ✓ datamatrix payload with angle-bracket script markup is encoded never emitted as markup
Proof: run probe | ✓ alttext option cannot smuggle markup into the rendered svg
Proof: run probe | ✓ hostile payload still yields a validated svg-only container
Proof: run probe | ✓ outerHTML round-trip serializes without injecting attacker markup
Proof: run probe | ✓ gates the component on validation so malicious output is never bound
Proof: run probe | ✓ produces only allowlisted elements and attributes in the rendered svg
Proof: run probe | ✓ keeps renderBarcodeSvg output equivalent to the rendered markup
Proof: run probe | ✓ does not export the removed Barcode aliases

### S3 - integration, packaging and row gates

**C14** - The entry exports exactly the seven runtime names and the documented types and removes the old files and aliases (AC 16)
Proof: run renderer | ✓ exports only the documented names
Proof: run packaging | ✓ resolves ./barcode to the ESM bundle and exposes exactly the seven public exports
Proof: run probe | ✓ does not export the removed Barcode aliases

**C15** - The demo page is migrated to DecafBarcode and the six demo scenarios close against it (AC 17, AC 18)
Proof: run demo | ✓ renders the default DataMatrix payload as validated SVG
Proof: run demo | ✓ re-renders the SVG when the payload changes
Proof: run demo | ✓ re-renders the SVG when the symbology changes
Proof: run demo | ✓ shows the empty state for an empty payload
Proof: run demo | ✓ shows the error state when the payload cannot be encoded
Proof: run demo | ✓ reflects the requested scale and restores the defaults on reset
Proof: `grep -q "DecafBarcode" demo/pages/BarcodePage.tsx`
Proof: `! grep -q "renderBarcodeSvg" demo/pages/BarcodePage.tsx`

**C16** - The packaging spec proves the ESM-only export root isolation the seven exports and lazy encoder loading (AC 19)
Proof: run packaging | ✓ declares ./barcode as an ESM-only import condition
Proof: run packaging | ✓ does not evaluate @bwip-js/browser from the CJS package root
Proof: run packaging | ✓ does not evaluate @bwip-js/browser from the ESM package root
Proof: run packaging | ✓ resolves ./barcode to the ESM bundle and exposes exactly the seven public exports
Proof: run packaging | ✓ loads @bwip-js/browser lazily on the first renderBarcodeSvg call only

**C17** - The READMEs document the new contracts every row gate exits 0 the POLICY S2 specs stay green and the visual check is recorded (AC 20, AC 21)
Proof: run component | ✓ documents the entry renderer and component contracts in the READMEs
Proof: run s2 | Test Suites: 5 passed, 5 total
Proof: run circular | no circular dependency was found
Proof: run program | ok: 34 rows
Proof: run lib | test:lib OK
Proof: run full | Tests:
Proof: run storybook | Storybook build completed successfully
Proof: run demo-build | built in
Proof: `npm run lint`
Proof: `npx tsc --noEmit -p tsconfig.json`
Proof: `npm run build:prod && npm run test:lib`
Proof: `grep -q "Storybook visual check" workdocs/ai/specs/features/barcode/REPORT.md`
Proof: `grep -q "R13-R15 preserved" workdocs/ai/specs/features/barcode/REPORT.md`

## Coverage

| Set (size) | Member -> proof | Unproven |
| --- | --- | --- |
| one-way doors (5) | renderer C1 · component C7 · entry surface C14 · validation boundary C4 · caller migration C15 | - |
| component (1) | DecafBarcode C7 | - |
| supported symbologies (3) | gs1datamatrix C10 · datamatrix C10 · qrcode C10 | - |
| SVG elements (5) | 5 table-driven in C4 | - |
| SVG attributes (16) | 16 table-driven in C4 | - |
| option categories (6) | numeric C2 · boolean C2 · colour C2 · font C2 · enum C2 · text C2 | - |
| numeric ranges (4) | scale 0.01-100 C2 · width height 1-10000 C2 · padding border 0-1000 C2 · default -10000-10000 C2 | - |
| component props (12) | theme C8 · value C8 · type C8 · options C8 · label C9 · className C9 · uid C9 · locale C8 · refreshing C8 · enableDarkMode C9 · node C11 · onRenderError C11 | - |
| component stories (7) | Default C7 · Symbologies C7 · LargePayload C7 · InvalidPayload C7 · Empty C7 · DarkMode C7 · ThemeOverride C7 | - |
| component states (4) | empty C9 · loading C10 · rendered C10 · error C11 | - |
| theme slots (4) | root C9 · container C9 · empty C9 · error C11 | - |
| public runtime exports (7) | DecafBarcode C14 · BarcodeTypes C14 · DEFAULT_BARCODE_OPTIONS C14 · createBarcodeContainer C14 · registerBarcodeComponents C14 · renderBarcodeSvg C14 · validateBarcodeSvg C14 | - |
| POLICY S2 specs (5) | security-f2-html-sinks C17 · security-f3-url-allowlist C17 · barcode-sink-gate C17 · fa1-empty-state-xss C17 · fa2-svg-sanitizer C17 | - |
| row gates (9) | lint C17 · tsc C17 · test:all C17 · build:prod C17 · test:lib C17 · circular C17 · check-program C17 · storybook C17 · build:demo C17 | - |
| acceptance criteria (21) | AC1 C1 · AC2 C2 · AC3 C2 · AC4 C3 · AC5 C4 · AC6 C6 · AC7 C5 · AC8 C7 · AC9 C8 · AC10 C9 · AC11 C10 · AC12 C11 · AC13 C12 · AC14 C13 · AC15 C13 · AC16 C14 · AC17 C15 · AC18 C15 · AC19 C16 · AC20 C17 · AC21 C17 | - |

## Swept

- validation: C1, C2, C3, C4, C5, C6
- failure modes: C6, C11
- idempotency: C10, C12
- authorization: n/a - no access policy; the entry renders caller-supplied props and declares no authorization rules
- concurrency: C10
- data lifecycle: n/a - nothing is persisted or migrated; the validated SVG is derived in memory from props
- dependency failure: C2, C11
- state transitions: C9, C10, C11
- observability: C6, C11 - the container logs encoding failures and the component emits the render error message

## Handoff

- **Settled mid-build:** none; the build has not started
- **Before the build:** baseline gates green at `d42839210fd30e6b0f590e90489b445699e421cd` with the R13-R15 working tree preserved (`evidence/baseline-gates.md`); reference delta recorded (`evidence/reference-delta.md`); shape proposals written and judged (`evidence/PROPOSALS.md`, `REPORT.md` `## Decision`)
- **Dispatched:** none
- **Boundary:** none closed yet
- **Abandoned:** none
- **Walked:** none yet
