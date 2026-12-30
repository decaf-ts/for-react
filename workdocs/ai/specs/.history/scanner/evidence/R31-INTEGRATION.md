# R31 scanner integration evidence (S3)

- Run: 2026-12-30, delegate `implementer`, working folder
  `/home/demerson/development/pdm/decaf/decaf-ts/for-react`.
- Scope: R31 S3 shared integration on top of the S1-S2 components recorded in
  `evidence/R31-COMPONENTS.md`: `package.json` `./scanner` dual export and optional zxing peers,
  `src/tailwind.lib.css` scanner source and marker comment, regenerated `src/assets/core.css`,
  declaration-resolution scanner target, `tests/integration/scanner-packaging.spec.ts`, root
  `README.md` scanner section, scanner README pending notes, `REPORT.md` completion.
- Base commit: `d42839210fd30e6b0f590e90489b445699e421cd` (`DECAF-895: docs(handoff): hand off the
  for-react rewrite before R13 run A`, branch `DECAF-895_newForReact`).
- No commit, push, install, worktree, subagent or secrets. Existing concurrent work was preserved:
  no edit to `src/terminal/**`, `src/gantt/**`, `src/camera/**`, `src/storyboard/**`, other rows'
  folders, `demo/**`, `scripts/**`, `package-lock.json`, `.storybook/main.ts`, other rows'
  `tests/integration` specs, or `workdocs/ai/specs/features/scanner/REPORT.md` planner sections.
  `src/lib/i18n/data/{en,pt}.json` already carried the `scanner` namespace from S1 and were not
  edited here.

## Created / changed files

Created:

- `tests/integration/scanner-packaging.spec.ts` (6 fixed tests mirroring `calendar-packaging.spec.ts`;
  the first test additionally proves the optional `@zxing/browser` `^0.1.5` and `@zxing/library`
  `^0.21.3` peer declarations with `peerDependenciesMeta` `optional: true`, no
  `./scanner/styles.css` export, and no `@zxing/ngx-scanner` in `dependencies`,
  `peerDependencies` or `devDependencies`).
- `workdocs/ai/specs/features/scanner/evidence/R31-INTEGRATION.md` (this file).

Changed:

- `package.json` - added `exports["./scanner"]` with the same dual ESM+CJS shape as `./camera`
  (`import.types` `./lib/types/scanner/index.d.mts`, `import.default` `./lib/esm/scanner/index.js`,
  `require.types` `./lib/types/scanner/index.d.cts`, `require.default` `./lib/cjs/scanner/index.cjs`,
  `default` `./lib/esm/scanner/index.js`; no styles export) and declared `@zxing/browser` `^0.1.5`
  and `@zxing/library` `^0.21.3` in `peerDependencies`, `peerDependenciesMeta` (`optional: true`)
  and `devDependencies` (same manifest pattern as the R32 terminal rows). Metadata only; nothing
  added to `node_modules`; `package-lock.json` untouched.
- `src/tailwind.lib.css` - added `@source "./scanner/**/*.{ts,tsx}";` and the
  `/*! @decaf-ts/for-react scanner marker classes ... */` legal comment after the terminal source
  (same pattern as the camera/kanban marker comments; makes the C4 `grep -q "dcf-scanner"
  src/assets/core.css` proof true because Tailwind preserves legal comments).
- `src/assets/core.css` - regenerated with `npm run build:lib-css` after the merged
  `src/tailwind.lib.css`; carries the scanner utilities and marker comment.
- `tests/integration/for-react-declaration-resolution.spec.ts` - added
  `lib/types/scanner/index.d.mts` to `ENTRY_DECLARATIONS`, the
  `import { DecafScanner } from "@decaf-ts/for-react/scanner";` consumer import and the
  `DecafScanner` symbol; preserved the existing kanban, calendar, camera, terminal and charts
  entries.
- `README.md` - added the `./scanner` subpath bullet and a `### Scanner` section after Camera
  (optional zxing peers, lazy adapter boundary, dual ESM+CJS, no styles export with the shared
  `styles.css`, explicit registration, catalog keys, fourteen runtime names, removed aliases).
- `src/scanner/README.md` and `src/scanner/components/scanner/README.md` - replaced the stale
  "pending integration" notes with the shipped manifest/Tailwind/declaration-guard facts.
- `workdocs/ai/specs/features/scanner/REPORT.md` - appended the implementation completion section
  under the untouched planner sections; the `## Tokens` lines were kept as written.

## Decisions flagged for review

- **DECISION FLAGGED FOR REVIEW: `@zxing/browser` and `@zxing/library` are declared in
  `devDependencies` in addition to `peerDependencies`/`peerDependenciesMeta`** - the task page
  explicitly asked for "optional peer/dev declarations ... same pattern as R32 terminal", while
  `plan.md` door 5 says "no `dependencies`/devDependency". Followed the task page and the R32
  terminal manifest pattern (`@xterm/*` in `peerDependencies`, `peerDependenciesMeta` and
  `devDependencies`); no install and no lockfile change.
- **DECISION FLAGGED FOR REVIEW: added a scanner marker legal comment to `src/tailwind.lib.css` in
  addition to the `@source` line** - the task page names only the `@source` line, but `checks.md`
  C4 requires `grep -q "dcf-scanner" src/assets/core.css`; Tailwind emits only utility classes from
  the source scan and preserves `/*! ... */` comments, which is how the existing camera/kanban
  marker proofs pass. The comment mirrors the existing marker lines.
- **DECISION FLAGGED FOR REVIEW: edited `src/scanner/README.md` and
  `src/scanner/components/scanner/README.md`** - outside the task page's short list but R31-owned
  files carrying now-false "pending integration" statements; updated only those notes.

## Proofs (run sequentially)

### `npm run lint`

```text
> @decaf-ts/for-react@0.0.1 lint
> eslint .

```

Exit 0 (no output).

### `npx tsc --noEmit -p tsconfig.json`

Exit 0 (no output). The planner's baseline R28 gantt errors are no longer present; no R31 path is
implicated.

### Scanner + guards specs

```text
Test Suites: 8 passed, 8 total
Tests:       75 passed, 75 total
Snapshots:   0 total
Time:        9.536 s
```

Suites: `tests/unit/scanner-helpers.spec.ts` (6), `tests/unit/scanner-theme-parity.spec.ts` (2),
`tests/unit/components/scanner.spec.tsx` (31), `tests/integration/scanner-packaging.spec.ts` (6),
`tests/integration/for-react-declaration-resolution.spec.ts` (6),
`tests/unit/i18n/loader.spec.ts` (18), `tests/unit/styling/tailwind-foundation.spec.ts` (5),
`tests/unit/styling/styles-bundle.spec.ts` (4).

### `npm run build:prod && npm run test:lib`

```text
[fix-declaration-specifiers] repaired 2844 specifier(s) across 928 of 1312 declaration file(s); all relative specifiers resolve
[copy-json-assets] copied 2 json file(s) to lib/cjs
[build-lib-css] wrote src/assets/core.css and src/assets/theme/overrides/ionic.css
[bundle-styles] wrote lib/styles.css from 2 compiled stylesheets and 27 component stylesheets
[bundle-styles] wrote lib/terminal/styles.css from 1 stylesheets
[patch-barcode-exports] marked "./barcode" ESM-only (import condition only)
```

Exit 0. `test:lib` tail:

```text
PASS  ./scanner esm import
PASS  ./scanner cjs require
PASS  esm and cjs subpath parity

test:lib OK — 16 esm, 15 cjs and 62 declared targets verified
```

### Packaging + declaration-resolution specs (after the fresh build)

```text
PASS tests/integration/scanner-packaging.spec.ts
  scanner packaging
    ✓ declares ./scanner as a dual ESM+CJS export with optional zxing peers (2 ms)
    built artifacts
      ✓ resolves ./scanner through plain-node ESM and exposes the fourteen exports (276 ms)
      ✓ loads ./scanner through plain-node CJS and exposes the fourteen exports (237 ms)
      ✓ loads no ngx-scanner or angular packages from the scanner entry (517 ms)
      ✓ keeps the scanner surface out of the CJS package root (318 ms)
      ✓ keeps the scanner surface out of the ESM package root (388 ms)

PASS tests/integration/for-react-declaration-resolution.spec.ts
  for-react declaration resolution
    ✓ resolves every relative re-export in the emitted entry declarations (1 ms)
    ✓ emits no declaration specifier with the .js.d.(m|c)ts suffix (20 ms)
    ✓ typechecks package root and pre-existing subpaths for consumers with node16 resolution (582 ms)
    ✓ typechecks package root and pre-existing subpaths for consumers with bundler resolution (580 ms)
    ✓ typechecks the optional charts subpath for consumers with node16 resolution (441 ms)
    ✓ typechecks the optional charts subpath for consumers with bundler resolution (444 ms)

Test Suites: 2 passed, 2 total
Tests:       12 passed, 12 total
```

### `npm run test:all`

```text
Test Suites: 354 passed, 354 total
Tests:       3923 passed, 3923 total
Snapshots:   0 total
Time:        140.878 s
```

Exit 0 (includes the five POLICY S2 specs and the fixed test-name/count specs).

### `npm run test:circular`

```text
• Circular Dependencies
  ✅ Congratulations, no circular dependency was found in your project.
```

Exit 0.

### `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`

```text
ok: 34 rows, 357 for-angular sources, 25 contracts
```

Exit 0.

### `npm run build-storybook`

```text
◇  Output directory:
│  /home/demerson/development/pdm/decaf/decaf-ts/for-react/storybook-static
│
└  Storybook build completed successfully
```

Exit 0.

### `npm run build:demo`

```text
✓ built in 18.79s
```

Exit 0.

### Static and fixed-count proofs

```text
C4a-ok   grep -q 'source "./scanner' src/tailwind.lib.css
C4b-ok   grep -q "dcf-scanner" src/assets/core.css
C4c-ok   ! find src/scanner -name '*.css' | grep -q .
C8-ok    test "$(grep -rl '@zxing' src/scanner --include='*.ts' --include='*.tsx' | sort)" = "src/scanner/zxing-engine.ts"
C16-ok   ! grep -rnE "@zxing/ngx-scanner|@angular|@ionic/angular" src/scanner
demo-ok  ! test -e demo/pages/ScannerPage.tsx
counts   helpers 6, component 31, parity 2, packaging 6
```

## Storybook visual check

Served the built `storybook-static` on `http://127.0.0.1:6081` and opened the scanner stories in
the Playwright browser at 1280x900 and 375x900:

- `entries-scanner--default` (light) at 1280 and 375: toolbar (`Switch camera`, torch, `Enter
  code`), preview frame with the crop mask, and the translated error modal (`The scanner cannot
  read codes`, `Close`, `Try again`) render; the modal is triggered because the optional `@zxing`
  peers are not installed in this checkout, which is the documented covered error state.
- `entries-scanner--dark-mode` (dark palette) at 1280 and 375: the toolbar/preview/root use the
  dark palette rendering and the modal header uses the dark theme classes; the Ionic modal sheet
  below the dialog body keeps its default white background in dark mode (Ionic modal sheet surface,
  not a theme slot in R31; recorded as an observation for the owner).
- At 375 px the Ionic modal covers the viewport as the small-width sheet; buttons remain visible
  and named.
- Screenshots were kept only in `.playwright-mcp/` for inspection and deleted afterwards; none was
  committed, and no secrets or PII were captured.

## Concurrent work preserved

No concurrent row's files were edited: `src/terminal/**`, `src/gantt/**`, `src/camera/**`,
`src/storyboard/**`, other row folders, `demo/**`, `scripts/**`, `package-lock.json`,
`.storybook/main.ts`, other rows' `tests/integration` specs and the planner sections of
`workdocs/ai/specs/features/scanner/REPORT.md` are unchanged; `package.json`,
`src/tailwind.lib.css`, `src/assets/core.css`, `tests/integration/for-react-declaration-resolution.spec.ts`
and `README.md` keep their concurrent row lines and only add scanner lines.

## Token report

not available (harness exposes no token accounting to this delegate).

## Completion

STATUS: DONE
