# R30 camera - integration lane evidence

Lane executed per the dispatched prompt in ai-memory page `prompts/for-react-r30-integration.md`
(page_id `01a2c7f9-d016-7413-abd9-2af23b019055`, `truncated: false`, `total_chars: 1188`): shared
integration on top of the component lane evidence (`R30-COMPONENTS.md`). No commit, push, install,
worktree, subagent or secrets.

Code index: not used - no `.codegraph/` and no `graphify-out/` index exists in this checkout; the
paths in the planner's `## Code map` were read directly.

## Files created / changed

- `package.json` - added only `exports["./camera"]` (dual ESM+CJS: `import.types`
  `./lib/types/camera/index.d.mts`, `import.default` `./lib/esm/camera/index.js`, `require.types`
  `./lib/types/camera/index.d.cts`, `require.default` `./lib/cjs/camera/index.cjs`, `default`
  `./lib/esm/camera/index.js`); no styles export, no dependency change; concurrent rows' lines kept.
- `src/tailwind.lib.css` - added `@source "./camera/**/*.{ts,tsx}";` and the camera marker comment
  (`dcf-camera`, `dcf-camera-frame`, `dcf-camera-preview`, `dcf-camera-status`, `dcf-camera-error`)
  beside the concurrent rows' source lines.
- `src/assets/core.css` - regenerated with `npm run build:lib-css` (and again by `build:prod`) after
  the merged Tailwind source; the camera utilities and marker are present and concurrent rows' output
  kept.
- `tests/integration/for-react-declaration-resolution.spec.ts` - added `lib/types/camera/index.d.mts`
  to `ENTRY_DECLARATIONS`, `import { DecafCamera } from "@decaf-ts/for-react/camera";` to
  `CORE_IMPORTS` and `DecafCamera` to `CORE_SYMBOLS`, and updated the module description; concurrent
  kanban/calendar entries preserved.
- `tests/integration/camera-packaging.spec.ts` - created with the six fixed tests (dual export,
  plain-node ESM/CJS ten runtime exports, no `@zxing`/`@angular` package loaded, CJS/ESM root
  isolation).
- `README.md` - added the `./camera` subpath bullet and a `### Camera` section (install
  requirements, no third-party camera/scanner dependency, dual ESM+CJS, explicit registration, styles
  import); concurrent README edits preserved.
- `workdocs/ai/specs/features/camera/REPORT.md` - appended the implementer completion section.
- `workdocs/ai/specs/features/camera/evidence/R30-INTEGRATION.md` - this evidence file.

## Proofs run

### Focused unit specs (camera + i18n guard)

Command:

```bash
NODE_ENV=test npx jest --watchman=false --runInBand \
  tests/unit/camera-helpers.spec.ts tests/unit/camera-theme-parity.spec.ts \
  tests/unit/components/camera.spec.tsx tests/unit/i18n/loader.spec.ts
```

```text
Test Suites: 4 passed, 4 total
Tests:       47 passed, 47 total
```

### Packaging and declaration guard

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand \
  tests/integration/camera-packaging.spec.ts \
  tests/integration/for-react-declaration-resolution.spec.ts
```

```text
PASS tests/integration/camera-packaging.spec.ts
  camera packaging
    ✓ declares ./camera as a dual ESM+CJS export
    built artifacts
      ✓ resolves ./camera through plain-node ESM and exposes the ten exports
      ✓ loads ./camera through plain-node CJS and exposes the ten exports
      ✓ loads no zxing or angular packages from the camera entry
      ✓ keeps the camera surface out of the CJS package root
      ✓ keeps the camera surface out of the ESM package root
PASS tests/integration/for-react-declaration-resolution.spec.ts
  for-react declaration resolution
    ✓ resolves every relative re-export in the emitted entry declarations
    ✓ emits no declaration specifier with the .js.d.(m|c)ts suffix
    ✓ typechecks package root and pre-existing subpaths for consumers with node16 resolution
    ✓ typechecks package root and pre-existing subpaths for consumers with bundler resolution
    ✓ typechecks the optional charts subpath for consumers with node16 resolution
    ✓ typechecks the optional charts subpath for consumers with bundler resolution
Test Suites: 2 passed, 2 total
Tests:       12 passed, 12 total
```

### POLICY S2 specs

```bash
NODE_ENV=test npx jest --watchman=false --runInBand \
  tests/unit/security-f2-html-sinks.spec.tsx tests/unit/security-f3-url-allowlist.spec.tsx \
  tests/unit/barcode-sink-gate.spec.tsx tests/integration/fa1-empty-state-xss.spec.tsx \
  tests/integration/fa2-svg-sanitizer.spec.tsx
```

```text
Test Suites: 5 passed, 5 total
Tests:       45 passed, 45 total
```

### Gates

- `npm run lint` - **exit 1**, four errors solely in concurrent R32 `src/terminal/**`
  (`DecafTerminalApproval.tsx:97`, `DecafTerminalEmulator.tsx:165`, `DecafTerminalQuestion.tsx:90`,
  `DecafTerminalSurface.tsx:102` - `'refreshing' is assigned a value but never used`). No camera,
  integration spec, catalog or guard file is reported.
- `npx eslint src/camera tests/unit/camera-helpers.spec.ts tests/unit/camera-theme-parity.spec.ts
  tests/unit/components/camera.spec.tsx tests/integration/camera-packaging.spec.ts
  tests/integration/for-react-declaration-resolution.spec.ts` - exit 0, no output.
- `npx tsc --noEmit -p tsconfig.json` - exit 0 at the final head (the baseline R28 gantt errors
  landed concurrently during the run).
- `npm run build:prod` - exit 0; `[build-lib-css] wrote src/assets/core.css ...`; 14 esm targets
  built.
- `npm run test:lib` - exit 0: `test:lib OK — 14 esm, 13 cjs and 54 declared targets verified`
  (`PASS ./camera esm import`, `PASS ./camera cjs require`, `PASS esm and cjs subpath parity`).
- `npm run test:circular` - exit 0, `no circular dependency was found in your project.`
- `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` - exit 0,
  `ok: 34 rows, 357 for-angular sources, 25 contracts`.
- `NODE_ENV=test npm run test:all` - exit 0: `Test Suites: 352 passed, 352 total`,
  `Tests: 3911 passed, 3911 total`.
- `npm run build-storybook` - **exit 1** solely on concurrent R32 terminal code:
  `[vite]: Rollup failed to resolve import "@xterm/xterm" from
  "./src/terminal/components/terminal-emulator/terminal-xterm-loader.ts"` (`@xterm/xterm` is not
  installed). Not fixed (terminal is outside this lane). An isolated camera-only Storybook build
  (temporary `--config-dir` / output folder inside the checkout, removed after the check, no
  committed screenshots) exited 0 and served the visual check below.

### Static proofs

```text
grep -q '"./camera"' package.json -> yes
! grep -q '"./camera/styles.css"' package.json -> yes
grep -q 'source "./camera' src/tailwind.lib.css -> yes
grep -q "dcf-camera" src/assets/core.css -> yes (1)
grep -q "DecafCamera" tests/integration/for-react-declaration-resolution.spec.ts -> yes
! test -e demo/pages/CameraPage.tsx -> yes
! grep -q "^import " src/camera/components/camera/theme.ts -> yes
! find src/camera -name '*.css' -> empty
! grep -rnE "@zxing|@angular|@ionic/angular" src/camera -> empty
```

## Visual check (Storybook visual check)

Full `npm run build-storybook` failed on concurrent R32 terminal (`@xterm/xterm` unresolved, above).
The camera stories were built and inspected in isolation (camera-only story glob, same preview
config, temporary folders removed; captures stayed in the git-ignored `.playwright-mcp/` and the
four local PNGs were deleted after inspection - no screenshots committed):

- `entries-camera--default` (`colorScheme: light`, 375x800 and 1280x800) and
  `entries-camera--dark-mode` (`colorScheme: dark`, 1280x800): headless Chromium refused the camera,
  so the component rendered the `role="alert"` error state with the translated message
  `Camera access was refused. Allow the camera in the browser settings and try again.` - red text
  legible on light and on the dark `bg-gray-950` panel, wrapping without clipping at 375 px.
- `entries-camera--manual-start` (`autostart: false`, light 375x800 and dark 1280x800): the 4:3
  embedded frame rendered rounded (light `bg-gray-50` / border, dark `bg-gray-800` / border) with the
  `max-w-md` width cap and the Start / Capture / Switch camera / Stop controls below, no overflow at
  either width.
- The real `getUserMedia` stream (`starting`/`ready`, capture) cannot run in this headless browser;
  those transitions and capture are covered by `tests/unit/components/camera.spec.tsx`.

## Deviations / flagged items

- DECISION FLAGGED FOR REVIEW: added the camera marker comment line
  `/*! @decaf-ts/for-react camera marker classes ...: dcf-camera, ... */` to `src/tailwind.lib.css`
  beside `@source "./camera/**/*.{ts,tsx}";` vs only the `@source` line - Tailwind emits utilities
  but no unknown `dcf-*` class name, and checks C4/C17 prove `grep -q "dcf-camera"
  src/assets/core.css`; the comment follows the existing scrum/storyboard/kanban marker convention.
- DECISION FLAGGED FOR REVIEW: added a `./camera` subpath bullet and `### Camera` section to the root
  `README.md` vs leaving the root README untouched - the prompt asks for the root camera section
  "if applicable"; the subpath list and sibling sections document every published subpath.
- DECISION FLAGGED FOR REVIEW: full `npm run lint` remains exit 1 on four in-flight R32
  `src/terminal/**` unused-`refreshing` errors and full `npm run build-storybook` remains exit 1 on
  the missing `@xterm/xterm` import; not fixed (outside R30; prompt directs reporting them). Scoped
  eslint on every R30 path is exit 0.
- Visual check ran on an isolated camera-only Storybook build because the full build is blocked by
  concurrent terminal code; the temporary config/output folders were removed after the check.
- Shared-file edits remain uncommitted in the working tree (the prompt forbids commits); concurrent
  lanes edited `package.json`, `src/tailwind.lib.css`, `src/assets/core.css`,
  `tests/integration/for-react-declaration-resolution.spec.ts` and `README.md` during the run - their
  lines were preserved and `src/assets/core.css` was last regenerated after all merged `@source`
  lines.

## Concurrent work preserved

- Concurrent work preserved: `src/scanner/**`, `src/terminal/**`, `src/gantt/**`, `src/storyboard/**`
  and every other row's folder were untouched. Only the camera lines in `package.json`,
  `src/tailwind.lib.css`, `src/assets/core.css`, `tests/integration/for-react-declaration-resolution.spec.ts`
  and `README.md` were edited, plus the new `tests/integration/camera-packaging.spec.ts`. No commit,
  stage, revert, amend, reset or stash was made.

## Documented symbols

- `tests/integration/camera-packaging.spec.ts`: module JSDoc for the camera packaging regression.
- No source symbol doc changed in this lane; the camera entry symbols documented by the component
  lane remain as recorded in `R30-COMPONENTS.md`.

## Tokens

- implementer: not available (harness exposes no token report for this run)

STATUS: DONE
