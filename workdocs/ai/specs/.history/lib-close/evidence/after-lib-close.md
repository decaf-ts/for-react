# R16 lib-close - implementer evidence

- Base commit: `d42839210fd30e6b0f590e90489b445699e421cd` (working tree; no commit per the lane prompt)
- Code index: not used - no Graphify (`graphify-out/` absent) or CodeGraph (`.codegraph/` absent) index
- Fixed test counts: surface 11, lib-close 6, engine 6, registry 9, rendering 5, crud-contract 4,
  modal 27, offcanvas 37, pin-modal 7, exports 6, theme-contract 8, surfaces-contract 8, layout-contract 8
- S2 proof groups captured 2026-12-30 after the final code change; all exit 0
- Full gates: `npm run test:all` 355 suites / 3936 tests passed (135.054 s); `npm run build:prod` +
  `npm run test:lib` `test:lib OK — 16 esm, 15 cjs and 62 declared targets verified`; `npm run
  test:circular` `no circular dependency was found in your project.`; `check-program.mjs` `ok: 34
  rows, 357 for-angular sources, 25 contracts`; `npm run lint` exit 0; `npx tsc --noEmit -p
  tsconfig.json` exit 0; `npm run build:demo` `✓ built in 19.74s`; `npm run build-storybook`
  `Storybook build completed successfully`.

## Proof groups (verbatim excerpts)

Run surface
```
$ NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/surface.spec.ts
PASS tests/unit/surface.spec.ts
    ✓ exports the complete component surface (6 ms)
    ✓ removes the legacy engine directives RgxEventEmitter DynamicModule and legacy register from the root surface (1 ms)
    ✓ exports every component theme constant from the root surface (11 ms)
    ✓ exports engine, services, pipes, and utils (4 ms)
    ✓ exports the seven components and themes registers all seven tags and drops the legacy names (2 ms)
    ✓ removes the legacy list table filter searchbar pagination and list-item and migrates callers and guards (1 ms)
    ✓ does not export the removed Rgx icon and SVG directive
    ✓ exports the for-angular helper parity functions (1 ms)
    ✓ exposes the session ram adapter flavour (18 ms)
    ✓ returns no repository when the model is not registered
    ✓ resolves the window-backed adapter flavour (1 ms)
Test Suites: 1 passed, 1 total
Tests:       11 passed, 11 total
Snapshots:   0 total
Time:        0.833 s, estimated 1 s
Ran all test suites matching tests/unit/surface.spec.ts.
exit: 0  duration_ms: 1502
```

Run libclose
```
$ NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/lib-close.spec.ts
PASS tests/unit/lib-close.spec.ts
    ✓ removes the seven legacy directive classes RgxEventEmitter and DynamicModule from src/lib (265 ms)
    ✓ leaves only the R18 dashboard model-builder and structured-output legacy files under src/lib (2 ms)
    ✓ removes the legacy register API and migrates every caller in src, tests and demo (44 ms)
    ✓ registers the default components with the strict engine API kinds and idempotence (9 ms)
    ✓ updates workdocs/5-HowToUse.md to the final root usage registration and peer requirements (1 ms)
    ✓ updates the decaf-react-component skill to the final registration contract (1 ms)
Test Suites: 1 passed, 1 total
Tests:       6 passed, 6 total
Snapshots:   0 total
Time:        1.102 s
Ran all test suites matching tests/unit/lib-close.spec.ts.
exit: 0  duration_ms: 1471
```

Run engine
```
$ NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine.spec.ts
PASS tests/unit/engine.spec.ts
    ✓ registers and retrieves components by tag (1 ms)
    ✓ renders a field definition using the registry (11 ms)
    ✓ stores and parses control values (1 ms)
    ✓ supports nested child forms via childOf (1 ms)
    ✓ attaches validateFn when validation keys are present (1 ms)
    ✓ returns a validator that reports errors for required fields
Test Suites: 1 passed, 1 total
Tests:       6 passed, 6 total
Snapshots:   0 total
Time:        0.617 s, estimated 1 s
Ran all test suites matching tests/unit/engine.spec.ts.
exit: 0  duration_ms: 979
```

Run registry
```
$ NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/core/registry.spec.tsx
PASS tests/unit/engine/core/registry.spec.tsx
    ✓ rejects a second component for a tag and keeps the first (8 ms)
    ✓ accepts the same component twice (1 ms)
    ✓ replaces a component with override
    ✓ rejects an unknown tag (1 ms)
    ✓ returns a snapshot of the registered components
    ✓ defaults kind to display and passes field to the node (8 ms)
    ✓ registers the default components once (1 ms)
    ✓ removes the legacy silent register API
    ✓ rejects a request that cannot be resolved (3 ms)
Test Suites: 1 passed, 1 total
Tests:       9 passed, 9 total
Snapshots:   0 total
Time:        0.805 s, estimated 1 s
Ran all test suites matching tests/unit/engine/core/registry.spec.tsx.
exit: 0  duration_ms: 1158
```

Run rendering
```
$ NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/rendering.spec.tsx
PASS tests/unit/rendering.spec.tsx
    ✓ converts ui-decorators metadata into a field definition (14 ms)
    ✓ renders a model through the engine and the component registry (70 ms)
    ✓ renders a model instance through DecafRenderer (8 ms)
    ✓ registers every component selector exposed by for-angular (2 ms)
    ✓ keeps form state in the shared form service (1 ms)
Test Suites: 1 passed, 1 total
Tests:       5 passed, 5 total
Snapshots:   0 total
Time:        0.987 s, estimated 1 s
Ran all test suites matching tests/unit/rendering.spec.tsx.
exit: 0  duration_ms: 1362
```

Run crud
```
$ NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/crud-contract.spec.tsx
PASS tests/unit/components/crud-contract.spec.tsx
    ✓ exports the CRUD surface and registers the seven tags (19 ms)
    ✓ gives every CRUD component its folder README story and spec (3 ms)
    ✓ renders the components under StrictMode and on the server without window and never uses forwardRef (55 ms)
    ✓ keeps every CRUD theme module type only and matches the for-angular reference (115 ms)
Test Suites: 1 passed, 1 total
Tests:       4 passed, 4 total
Snapshots:   0 total
Time:        1.325 s
Ran all test suites matching tests/unit/components/crud-contract.spec.tsx.
exit: 0  duration_ms: 1724
```

Run modal
```
$ NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/modal.spec.tsx tests/unit/components/offcanvas.spec.tsx tests/unit/components/pin-modal.spec.tsx
PASS tests/unit/components/modal.spec.tsx
    ✓ ships the ported modal stylesheet without a palette declaration (63 ms)
    ✓ declares the for-angular prop defaults (85 ms)
    ✓ renders one IonModal with the host classes variants and resolved options (66 ms)
    ✓ adds the dark palette class and forwards the ref to the IonModal element (74 ms)
    ✓ renders the centered panel dialog with the header title and floating variants (89 ms)
    ✓ translates the title and follows language changes (72 ms)
    ✓ sanitizes the translated title through the HTML sink (72 ms)
    ✓ renders the expand toggle and flips the expanded state and labels (77 ms)
    ✓ renders the close button and cancels the modal (71 ms)
    ✓ derives the icon color from the header background transparency and lightbox (85 ms)
    ✓ renders the panel body and loading spinner when no content source is set (77 ms)
    ✓ renders inline content before or after the main content and children after (94 ms)
    ✓ sanitizes a hostile string inlineContent (72 ms)
    ✓ rebuilds an HTMLElement inlineContent images-only skipping non-image content (88 ms)
    ✓ attaches HTMLElement images once per element and resets on swap (78 ms)
    ✓ renders a ReactNode inlineContent as a trusted child (70 ms)
    ✓ renders the model hop through DecafRenderer and prefers it over tag (72 ms)
    ✓ renders the tag hop only with globals and renders nothing for an unresolvable model (73 ms)
    ✓ ignores field events and confirms or cancels on child emissions (70 ms)
    ✓ routes submit outcomes with data to confirm and without data to cancel (69 ms)
    ✓ merges options three layers in prepare and binds handlers onto the model (69 ms)
    ✓ presents with removeFocusTrap and cancels on browser popstate once (75 ms)
    ✓ dismisses through IonModal with cancel and confirm roles and emits pending details (76 ms)
    ✓ emits the dismissal detail data or event on willDismiss (73 ms)
    ✓ accepts deep-frozen options and globals without mutation (66 ms)
    ✓ overrides every modal theme slot through the theme prop (125 ms)
    ✓ renders every modal theme slot from the constant (75 ms)
PASS tests/unit/components/pin-modal.spec.tsx
    ✓ registers the pin tag and presents ngx-decaf-pin with the modal pin classes and globals (204 ms)
    ✓ returns undefined without a document (201 ms)
    ✓ returns the presented adapter by default without awaiting dismissal (227 ms)
    ✓ resolves the confirmed code when awaitDismiss is true (202 ms)
    ✓ resolves undefined when awaitDismiss is true and the modal is cancelled (200 ms)
    ✓ confirms the modal with the code when codeCompleteEvent carries data (205 ms)
    ✓ ignores a data-less codeChangeEvent in the modal (204 ms)
PASS tests/unit/components/offcanvas.spec.tsx
    ✓ ships the ported offcanvas stylesheet without a host selector or palette (1 ms)
    ✓ has the documented defaults and renders an inert closed panel (5 ms)
    ✓ renders no Ionic elements and renders on the server without window (8 ms)
    ✓ keeps the panel in flow in push mode and renders no mask (16 ms)
    ✓ renders every theme slot for each side and open state (8 ms)
    ✓ paints the panel shadow only while open (4 ms)
    ✓ renders the mask and its states only with the overlay (3 ms)
    ✓ renders the title as translated text with the close action and empty message (4 ms)
    ✓ renders the title as text never as HTML (2 ms)
    ✓ renders the icon button and none close variants and override props (5 ms)
    ✓ hides the whole header when none is set with no title and no header prop (2 ms)
    ✓ renders content by children and by renderer model or tag (18 ms)
    ✓ opens closes and toggles through the handle and emits the lifecycle outputs in order (4 ms)
    ✓ locks page scroll while the overlay is open and restores it on close (4 ms)
    ✓ moves focus into the panel on open and restores it on close (5 ms)
    ✓ leaves focus outside when the user closed the panel from an outside control (4 ms)
    ✓ closes on Escape unless escClose is false and honours defaultPrevented (7 ms)
    ✓ wraps the overlay Tab focus from the last focusable element to the first and back (5 ms)
    ✓ keeps focus on the overlay panel when it has no focusable element (2 ms)
    ✓ pulls focus back into the overlay panel when focus lands outside (4 ms)
    ✓ does not contain focus without the overlay (3 ms)
    ✓ closes on an outside click but not on a drag or a lone pointerup (10 ms)
    ✓ does not close when the confirming click is default-prevented (4 ms)
    ✓ does not close on outside clicks when bgClose is false (4 ms)
    ✓ lets the clicked toggle control close the panel instead of being flipped back open (13 ms)
    ✓ never closes on an outside click in push mode but Escape still closes (5 ms)
    ✓ releases the document listeners and the scroll lock on destroy (2 ms)
    ✓ overrides every offcanvas theme slot through the theme prop (42 ms)
      ✓ never touches the popover layer by default and keeps the closed panel out of it (3 ms)
      ✓ escapes into the top layer while open when fullscreen is on (2 ms)
      ✓ applies the UA-neutralizing fullscreen root classes (2 ms)
      ✓ returns to the page only after the slide-out transition ends (3 ms)
      ✓ falls back to the hide timer when no transitionend fires (325 ms)
      ✓ re-shows after a close that is still sliding out (5 ms)
      ✓ toggles the top layer while the panel stays open (3 ms)
      ✓ has no effect in push mode the panel never leaves the flow (2 ms)
      ✓ cancels the deferred exit on destroy no stray hide lands later (407 ms)
Test Suites: 3 passed, 3 total
Tests:       71 passed, 71 total
Snapshots:   0 total
Time:        5.682 s, estimated 6 s
Ran all test suites matching tests/unit/components/modal.spec.tsx|tests/unit/components/offcanvas.spec.tsx|tests/unit/components/pin-modal.spec.tsx.
exit: 0  duration_ms: 6195
```

Run exports
```
$ NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/core/exports.spec.ts
PASS tests/unit/engine/core/exports.spec.ts
    ✓ exports the engine core from the package root (445 ms)
    ✓ exports the form store hooks and theme from the package root (1 ms)
    ✓ removes the repository directive, Dynamic and the axios adapter from the package root
    ✓ keeps the ModelBuilder and AttributeBuilder re-exports on the package root
    ✓ exports the data and transaction hooks and handlers from the package root (1 ms)
    ✓ requires React 19 as a peer
Test Suites: 1 passed, 1 total
Tests:       6 passed, 6 total
Snapshots:   0 total
Time:        0.947 s, estimated 1 s
Ran all test suites matching tests/unit/engine/core/exports.spec.ts.
exit: 0  duration_ms: 1343
```

Run theme
```
$ NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/theme-contract.spec.tsx tests/unit/components/surfaces-contract.spec.tsx tests/unit/components/layout-contract.spec.tsx
PASS tests/unit/components/theme-contract.spec.tsx
    ✓ exports the shared component unions from src/lib/shared/types.ts (2 ms)
    ✓ renames RgxIcon to DecafIcon and removes its legacy CSS sheet (1 ms)
    ✓ removes RgxSvgDirective and exports useRgxSvg (342 ms)
    ✓ gives every primitive its folder README story spec and theme module (4 ms)
    ✓ keeps every theme module free of runtime imports (1 ms)
    ✓ renders every primitive under StrictMode and on the server without window (31 ms)
    ✓ never uses forwardRef in a component source
    ✓ ships the decaf-react-component repository skill (1 ms)
PASS tests/unit/components/layout-contract.spec.tsx
    ✓ gives every R08 component its pattern files and non-empty spec (8 ms)
    ✓ keeps every R08 theme module free of runtime imports (1 ms)
    ✓ renders every R08 component under StrictMode and on the server without window (13 ms)
    ✓ never uses forwardRef in a R08 component source
    ✓ exports the R08 shared type vocabulary from src/lib/shared/types.ts
    ✓ removes the legacy RgxLayout RgxTooltip and layout stylesheet
    ✓ registers the five R08 engine tags and leaves the four components unregistered (1 ms)
    ✓ exports the R08 components hooks helpers and access rules from the package root (1 ms)
PASS tests/unit/components/surfaces-contract.spec.tsx
    ✓ gives every R07 component its pattern files and non-empty spec (5 ms)
    ✓ keeps every R07 theme module free of runtime imports
    ✓ renders every R07 component under StrictMode and on the server without window (23 ms)
    ✓ never uses forwardRef in a R07 component source
    ✓ exports the R07 shared type vocabulary from src/lib/shared/types.ts
    ✓ copies the six fixed grid images into src/assets/images/grid-image (1 ms)
    ✓ removes the legacy RgxCard RgxContainer and RgxEmptyState files
    ✓ registers the eight R07 engine tags and leaves the image components unregistered
Test Suites: 3 passed, 3 total
Tests:       24 passed, 24 total
Snapshots:   0 total
Time:        1.407 s
Ran all test suites matching tests/unit/components/theme-contract.spec.tsx|tests/unit/components/surfaces-contract.spec.tsx|tests/unit/components/layout-contract.spec.tsx.
exit: 0  duration_ms: 1895
```

Run s2
```
$ NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/security-f2-html-sinks.spec.tsx tests/unit/security-f3-url-allowlist.spec.tsx tests/unit/barcode-sink-gate.spec.tsx tests/integration/fa1-empty-state-xss.spec.tsx tests/integration/fa2-svg-sanitizer.spec.tsx
PASS tests/integration/fa1-empty-state-xss.spec.tsx
    ✓ DecafList renders the search value in the empty-state subtitle as inert text (64 ms)
    ✓ DecafTable renders the search value in the empty-state subtitle as inert text (16 ms)
    ✓ DecafEmptyState escapes the search value before the subtitle interpolation (5 ms)
    ✓ DecafEmptyState keeps attribute breakout payload inert (3 ms)
    ✓ DecafEmptyState keeps svg onload payload inert (2 ms)
    ✓ DecafEmptyState keeps script tag payload inert (2 ms)
    ✓ DecafEmptyState keeps svg use data url payload inert (3 ms)
PASS tests/unit/security-f2-html-sinks.spec.tsx
    ✓ sanitizes a hostile DecafCardDescription content item while preserving benign markup (7 ms)
    ✓ sanitizes string inlineContent inside the open modal (16 ms)
    ✓ sanitizes a hostile DecafEmptyState subtitle while preserving benign markup (4 ms)
    ✓ sanitizes the SMIL set payload from DecafCardDescription content (2 ms)
    ✓ strips every SMIL animation element from DecafEmptyState subtitle (3 ms)
    ✓ sanitizes the legacy animateColor payload from DecafCardDescription content (1 ms)
PASS tests/unit/security-f3-url-allowlist.spec.tsx
    ✓ allows safe DecafEmptyState buttonLink targets and blocks dangerous ones (49 ms)
    ✓ binds allowed DecafCard href and image sources and drops unsafe ones (11 ms)
    ✓ binds allowed DecafImage sources and omits unsafe ones (4 ms)
    ✓ binds the allowed href https://example.test/next unchanged
    ✓ binds the allowed href /relative-path unchanged
    ✓ binds the allowed href docs/page unchanged (1 ms)
    ✓ does not bind a dangerous href for javascript:alert(document.domain) (1 ms)
    ✓ does not bind a dangerous href for vbscript:alert(document.domain)
    ✓ does not bind a dangerous href for data:text/html,<script>alert(document.domain)</script> (1 ms)
    ✓ binds the allowed href https://example.test/next unchanged (1 ms)
    ✓ binds the allowed href /relative-path unchanged (1 ms)
    ✓ binds the allowed href docs/page unchanged
    ✓ does not bind a dangerous href for javascript:alert(document.domain) (1 ms)
    ✓ does not bind a dangerous href for vbscript:alert(document.domain)
    ✓ does not bind a dangerous href for data:text/html,<script>alert(document.domain)</script>
    ✓ binds the allowed image sources unchanged (1 ms)
    ✓ falls back to the built-in asset for an unsafe source javascript:alert(document.domain) (1 ms)
    ✓ falls back to the built-in asset for an unsafe source vbscript:alert(document.domain) (1 ms)
    ✓ falls back to the built-in asset for an unsafe source data:text/html,<script>alert(document.domain)</script> (1 ms)
PASS tests/unit/barcode-sink-gate.spec.tsx
    ✓ rejects hostile encoder output with an onload handler before it reaches the DOM (11 ms)
    ✓ rejects hostile encoder output with an inline script before it reaches the DOM (5 ms)
    ✓ runs validateBarcodeSvg on encoder output and writes no HTML string sink (4 ms)
    ✓ binds the exact validated markup as an imported svg node when the encoder output passes the gate (5 ms)
PASS tests/integration/fa2-svg-sanitizer.spec.tsx
    ✓ loadSvg rejects same-origin SVG with script element (4 ms)
    ✓ loadSvg rejects same-origin SVG with root onload handler (1 ms)
    ✓ loadSvg rejects same-origin SVG with foreignObject html breakout (2 ms)
    ✓ loadSvg rejects same-origin SVG with javascript xlink:href (8 ms)
    ✓ loadSvg rejects same-origin SVG with data: use href (2 ms)
    ✓ loadSvg rejects same-origin SVG with animation vector (1 ms)
    ✓ loadSvg does not execute a hostile cross-origin SVG (2 ms)
    ✓ loadSvg still injects a benign same-origin SVG (2 ms)
    ✓ useRgxSvg applies the same rejection through loadSvg (5 ms)
Test Suites: 5 passed, 5 total
Tests:       45 passed, 45 total
Snapshots:   0 total
Time:        1.438 s
Ran all test suites matching tests/unit/security-f2-html-sinks.spec.tsx|tests/unit/security-f3-url-allowlist.spec.tsx|tests/unit/barcode-sink-gate.spec.tsx|tests/integration/fa1-empty-state-xss.spec.tsx|tests/integration/fa2-svg-sanitizer.spec.tsx.
exit: 0  duration_ms: 1855
```

## Row gates (verbatim)

### lint
```
$ npm run lint

> @decaf-ts/for-react@0.0.1 lint
> eslint .

exit: 0  duration_ms: 9002
```

### tsc
```
$ npx tsc --noEmit -p tsconfig.json
exit: 0  duration_ms: 6705
```

### circular
```
$ npm run test:circular

> @decaf-ts/for-react@0.0.1 test:circular
> dpdm -T --no-warning --no-tree --exit-code circular:1 ./src/index.ts

- Start analyzing dependencies...
[32m✔[39m [251/251] Analyze done!
• Circular Dependencies
  ✅ Congratulations, no circular dependency was found in your project.

exit: 0  duration_ms: 1336
```

### program
```
$ node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs
ok: 34 rows, 357 for-angular sources, 25 contracts
exit: 0  duration_ms: 743
```

### lib
```
$ npm run test:lib

> @decaf-ts/for-react@0.0.1 test:lib
> node scripts/test-lib.mjs

PASS  . esm artifact
PASS  . cjs artifact
PASS  . import-types artifact
PASS  . require-types artifact
PASS  ./code-editor esm artifact
PASS  ./code-editor cjs artifact
PASS  ./code-editor import-types artifact
PASS  ./code-editor require-types artifact
PASS  ./gantt esm artifact
PASS  ./gantt cjs artifact
PASS  ./gantt import-types artifact
PASS  ./gantt require-types artifact
PASS  ./diagrams esm artifact
PASS  ./diagrams cjs artifact
PASS  ./diagrams import-types artifact
PASS  ./diagrams require-types artifact
PASS  ./barcode esm artifact
PASS  ./barcode import-types artifact
PASS  ./math esm artifact
PASS  ./math cjs artifact
PASS  ./math import-types artifact
PASS  ./math require-types artifact
PASS  ./cron esm artifact
PASS  ./cron cjs artifact
PASS  ./cron import-types artifact
PASS  ./cron require-types artifact
PASS  ./calendar esm artifact
PASS  ./calendar cjs artifact
PASS  ./calendar import-types artifact
PASS  ./calendar require-types artifact
PASS  ./camera esm artifact
PASS  ./camera cjs artifact
PASS  ./camera import-types artifact
PASS  ./camera require-types artifact
PASS  ./scanner esm artifact
PASS  ./scanner cjs artifact
PASS  ./scanner import-types artifact
PASS  ./scanner require-types artifact
PASS  ./kanban esm artifact
PASS  ./kanban cjs artifact
PASS  ./kanban import-types artifact
PASS  ./kanban require-types artifact
PASS  ./scrum esm artifact
PASS  ./scrum cjs artifact
PASS  ./scrum import-types artifact
PASS  ./scrum require-types artifact
PASS  ./storyboard esm artifact
PASS  ./storyboard cjs artifact
PASS  ./storyboard import-types artifact
PASS  ./storyboard require-types artifact
PASS  ./charts esm artifact
PASS  ./charts cjs artifact
PASS  ./charts import-types artifact
PASS  ./charts require-types artifact
PASS  ./agent esm artifact
PASS  ./agent cjs artifact
PASS  ./agent import-types artifact
PASS  ./agent require-types artifact
PASS  ./terminal esm artifact
PASS  ./terminal cjs artifact
PASS  ./terminal import-types artifact
PASS  ./terminal require-types artifact
PASS  . esm import
PASS  ./code-editor esm import
PASS  ./gantt esm import
PASS  ./diagrams esm import
PASS  ./barcode esm import
PASS  ./math esm import
PASS  ./cron esm import
PASS  ./calendar esm import
PASS  ./camera esm import
PASS  ./scanner esm import
PASS  ./kanban esm import
PASS  ./scrum esm import
PASS  ./storyboard esm import
PASS  ./charts esm import
PASS  ./agent esm import
PASS  ./terminal esm import
PASS  . cjs require
PASS  ./code-editor cjs require
PASS  ./gantt cjs require
PASS  ./diagrams cjs require
PASS  ./math cjs require
PASS  ./cron cjs require
PASS  ./calendar cjs require
PASS  ./camera cjs require
PASS  ./scanner cjs require
PASS  ./kanban cjs require
PASS  ./scrum cjs require
PASS  ./storyboard cjs require
PASS  ./charts cjs require
PASS  ./agent cjs require
PASS  ./terminal cjs require
PASS  root esm baseline surface
PASS  root esm ModelBuilder runtime
PASS  root cjs baseline surface
PASS  root cjs ModelBuilder runtime
PASS  root styles.css carries compiled theme
PASS  assets/icons-sprites.svg emitted
PASS  esm and cjs subpath parity

test:lib OK — 16 esm, 15 cjs and 62 declared targets verified
exit: 0  duration_ms: 1338
```


## Full gates (verbatim tails)

```
$ npm run test:all
Test Suites: 355 passed, 355 total
Tests:       3936 passed, 3936 total
Snapshots:   0 total
Time:        135.054 s
Ran all test suites matching /tests.
```

```
$ npm run build:prod
[fix-declaration-specifiers] repaired 2842 specifier(s) across 914 of 1294 declaration file(s); all relative specifiers resolve
[copy-json-assets] copied 2 json file(s) to lib/cjs
[build-lib-css] wrote src/assets/core.css and src/assets/theme/overrides/ionic.css
[bundle-styles] wrote lib/styles.css from 2 compiled stylesheets and 27 component stylesheets
[patch-barcode-exports] marked "./barcode" ESM-only (import condition only)
```

```
$ npm run build:demo
✓ built in 19.74s
```

```
$ npm run build-storybook
│  Vite ✓ built in 16.88s
└  Storybook build completed successfully
```

## Fixed test counts

| Spec | Fixed | Observed |
| --- | ---: | ---: |
| tests/unit/surface.spec.ts | 11 | 11 passed |
| tests/unit/lib-close.spec.ts | 6 | 6 passed |
| tests/unit/engine.spec.ts | 6 | 6 passed |
| tests/unit/engine/core/registry.spec.tsx | 9 | 9 passed |
| tests/unit/rendering.spec.tsx | 5 | 5 passed |
| tests/unit/components/crud-contract.spec.tsx | 4 | 4 passed |
| tests/unit/components/modal.spec.tsx | 27 | 27 passed |
| tests/unit/components/offcanvas.spec.tsx | 37 | 37 passed |
| tests/unit/components/pin-modal.spec.tsx | 7 | 7 passed |
| tests/unit/engine/core/exports.spec.ts | 6 | 6 passed |
| tests/unit/components/theme-contract.spec.tsx | 8 | 8 passed |
| tests/unit/components/surfaces-contract.spec.tsx | 8 | 8 passed |
| tests/unit/components/layout-contract.spec.tsx | 8 | 8 passed |

STATUS: DONE
