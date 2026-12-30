# R31 scanner review evidence

- Run: 2026-12-30, delegate `reviewer`, working folder
  `/home/demerson/development/pdm/decaf/decaf-ts/for-react`.
- Base commit reviewed: `d42839210fd30e6b0f590e90489b445699e421cd` plus the uncommitted R31 working-tree delivery.
- Scope: `src/scanner/**`, the four scanner specs plus the test double, and the shared integration edits
  (`package.json`, `src/tailwind.lib.css`, `src/assets/core.css`, `src/lib/i18n/data/{en,pt}.json`,
  `tests/integration/for-react-declaration-resolution.spec.ts`, `tests/integration/scanner-packaging.spec.ts`,
  root `README.md`, and the scanner spec folder).
- No commit, push, install, worktree, subagent or secrets. No source code edited; two small README doc
  corrections made (flagged below).
- Code index: not used - no `.codegraph/` and no `graphify-out/` in this checkout.
- Sensitive data scan: no credentials, tokens, keys, connection strings, PII or client data found in the
  scanner source, specs, shared edits or this spec folder.

## Verdict

**CHANGES REQUESTED**

## Findings (refusing)

### Major (refusing) - manifest adds forbidden zxing devDependencies

- `package.json` declares `@zxing/browser` `^0.1.5` and `@zxing/library` `^0.21.3` in
  `devDependencies` in addition to `peerDependencies`/`peerDependenciesMeta`.
- Contract violated: `plan.md` door 5 (`no dependencies/devDependencies`), AC 17 (`with no
  @zxing/ngx-scanner, no dependencies/devDependency entry and no lockfile edit`), the implementer
  prompt (`never add a dependencies or devDependency entry. Only the two optional zxing peer declarations
  in door 5 are added to package.json`), and the task page ("optional peers metadata only, NOT installed").
- Proof at head:

```text
$ node -e 'const p=require("./package.json"); console.log(JSON.stringify({dev_browser:p.devDependencies["@zxing/browser"]??null,dev_library:p.devDependencies["@zxing/library"]??null}))'
{"dev_browser":"^0.1.5","dev_library":"^0.21.3"}
```

- Required: `peerDependencies` + `peerDependenciesMeta` optional only; the two `devDependencies` entries
  must be removed. The implementer flagged this deviation, but it still contradicts the approved plan and
  the task page, so it refuses under the spec route.

## Notes (non-refusing)

- **Lockfile refresh still missing (owner dependency debt):** `grep -n '@zxing' package-lock.json` prints
  nothing and `test -d node_modules/@zxing` is absent. No install or lockfile edit was performed and none
  is requested from the reviewer; record for the owner's dependency refresh. `@zxing/browser` `0.1.5`
  numeric enum codes (`qr_code` 11, `data_matrix` 5, `code_128` 4, `code_39` 2, `ean_13` 7, `ean_8` 6,
  `upc_a` 14, `upc_e` 15) and `DecodeHintType.POSSIBLE_FORMATS = 2` were verified against
  `../for-angular/node_modules/@zxing/library`.
- **checks.md fixed-name count mismatch:** `checks.md` claims 31 fixed component tests but lists 30
  unique component proof names; the spec has 31 tests because it adds
  `showCropMask draws a decorative overlay over the preview; decoding still reads the whole frame`.
  Count matches (31); the extra test is coherent and passes. Planner/checks wording issue, not a
  delivery defect.
- **Test warning:** `tests/unit/components/scanner.spec.tsx` logs a `console.warn` from `mountModal`
  (`waitFor` under fake-timer configuration) while still passing. Test hygiene only.
- **Torch toggle restarts the engine:** `DecafScanner` has `torch` in the engine effect dependency list,
  so toggling the torch stops and restarts the stream with the new `torch` option instead of calling the
  adapter's `switchTorch` control. AC 11 passes and the component spec asserts this behavior; noted as
  a design observation, not a failing criterion.

## Documentation fixes (flagged, not committed per task page)

- `DOC FIXED: README.md:392` - removed the duplicated/incorrect "type-only twenty-slot scannerTheme"
  wording; the scanner paragraph now lists the five constants/arrays once and describes `scannerTheme`
  as the twenty-slot theme map.
- `DOC FIXED: src/scanner/README.md:103` - corrected the gotcha contradicting the earlier install
  contract: `@zxing/browser` and `@zxing/library` must be installed "before live camera decoding" (not
  "before importing ./scanner"); the entry remains loadable without them.

## Checks verified at the head

Static proofs:

```text
theme-imports: 0                    (no `import ` line in theme.ts)
tailwind-source: OK                 (@source "./scanner/**/*.{ts,tsx}";)
core-css: OK                        (dcf-scanner present in src/assets/core.css)
no-css: OK                          (no .css under src/scanner)
only-zxing-engine: OK               (only src/scanner/zxing-engine.ts names @zxing in .ts/.tsx)
no-angular-in-src: OK               (no @zxing/ngx-scanner|@angular|@ionic/angular)
no-demo-page: OK                    (demo/pages/ScannerPage.tsx absent)
report-visual: OK                   (REPORT.md records Storybook visual check)
report-concurrent: OK               (REPORT.md records concurrent work preserved)
catalog parity: en=true, pt=true    (scanner namespace equals for-angular 74f36f56 en/pt)
```

Peer-absent covered error state from the built ESM adapter:

```text
$ node --input-type=module -e '... import("./lib/esm/scanner/zxing-engine.js").startScannerEngine(...) ...'
[["error","ERR_MODULE_NOT_FOUND"]]
```

Gates rerun sequentially (all exit 0 after `build:prod`):

```text
npm run lint                         -> exit 0 (no output)
npx tsc --noEmit -p tsconfig.json    -> exit 0 (no output)
scanner specs (4 suites)             -> Test Suites: 4 passed, 4 total; Tests: 45 passed, 45 total
  helpers 6, component 31, parity 2, packaging 6, all fixed names present
guards (2 suites)                    -> Test Suites: 2 passed, 2 total; Tests: 21 passed, 21 total
POLICY S2 specs (5 suites)           -> Test Suites: 5 passed, 5 total; Tests: 45 passed, 45 total
npm run test:all                     -> Test Suites: 354 passed, 354 total; Tests: 3928 passed, 3928 total
npm run build:prod                   -> exit 0
npm run test:lib                     -> test:lib OK - 16 esm, 15 cjs and 62 declared targets verified
npm run test:circular                -> no circular dependency was found
check-program.mjs                    -> ok: 34 rows, 357 for-angular sources, 25 contracts
npm run build-storybook              -> Storybook build completed successfully
npm run build:demo                   -> built in 19.53s
component spec after doc fixes      -> Test Suites: 1 passed; Tests: 31 passed, 31 total
npm run lint after doc fixes         -> exit 0
```

Note on first scanner-spec run before the rebuild: `tests/integration/scanner-packaging.spec.ts`
failed its CJS probes with `Cannot find module './data/en.json'` because `lib/` was stale; after
`npm run build:prod && npm run test:lib` the same packaging spec passed all 6 tests. External
stale-build artifact, not an R31 defect.

## Token report

not available (this harness exposes no token counters for this run).

STATUS: DONE
