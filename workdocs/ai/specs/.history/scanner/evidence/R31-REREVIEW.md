# R31 scanner re-review evidence

- Run: 2026-12-30, delegate `reviewer`, working folder
  `/home/demerson/development/pdm/decaf/decaf-ts/for-react`.
- Base: `d42839210fd30e6b0f590e90489b445699e421cd` plus the working tree (R31 delivery, the R31 fix and
  concurrent R16/R17/R33 edits).
- Re-reviews `evidence/R31-FIX.md` against `evidence/R31-REVIEW.md` (CHANGES REQUESTED; spec folder
  archived at `workdocs/ai/specs/.history/scanner`).
- No source edit, commit, push, install, worktree, subagent or secrets. Only this evidence file written.
- Code index: not used - no `.codegraph/` and no `graphify-out/` in this checkout.
- Sensitive data scan: no credentials, tokens, keys, connection strings, PII or client data in the
  `package.json` diff, the scanner folder, the fix evidence or this file.

## Verdict

**APPROVED**

## Verification of the R31 fix

### 1. Manifest: forbidden zxing devDependencies removed

Probe at the head:

```text
$ node -e 'const p=require("./package.json"); console.log(JSON.stringify({dev_browser:p.devDependencies["@zxing/browser"]??null,dev_library:p.devDependencies["@zxing/library"]??null,peer_browser:p.peerDependencies["@zxing/browser"]??null,peer_library:p.peerDependencies["@zxing/library"]??null,opt_browser:p.peerDependenciesMeta["@zxing/browser"]??null,opt_library:p.peerDependenciesMeta["@zxing/library"]??null,dev_xterm:p.devDependencies["@xterm/xterm"]??null,peer_xterm:p.peerDependencies["@xterm/xterm"]??null,exports_scanner:p.exports["./scanner"]??null,deps_zxing:Object.keys(p.dependencies||{}).filter(k=>k.includes("zxing"))}))'
{"dev_browser":null,"dev_library":null,"peer_browser":"^0.1.5","peer_library":"^0.21.3","opt_browser":{"optional":true},"opt_library":{"optional":true},"dev_xterm":"^6.0.0","peer_xterm":"^6.0.0","exports_scanner":{"import":{"types":"./lib/types/scanner/index.d.mts","default":"./lib/esm/scanner/index.js"},"require":{"types":"./lib/types/scanner/index.d.cts","default":"./lib/cjs/scanner/index.cjs"},"default":"./lib/esm/scanner/index.js"},"deps_zxing":[]}
```

- `@zxing/browser` / `@zxing/library` are absent from `devDependencies` and `dependencies`; the
  `peerDependencies` (`^0.1.5` / `^0.21.3`) and `peerDependenciesMeta` (`optional: true`) declarations
  remain; `./scanner` stays a dual ESM+CJS export with `import.types`/`import.default`/`require.types`/
  `require.default`/`default`; `@xterm/*` entries are intact (`^6.0.0` peer and dev).
- The original R31-REVIEW proof printed `{"dev_browser":"^0.1.5","dev_library":"^0.21.3"}`; the probe
  above now prints `null` for both.

### 2. Lockfile still lacks `@zxing`

```text
$ grep -c '@zxing' package-lock.json
0
$ test -d node_modules/@zxing && echo present || echo absent
absent
$ git diff package-lock.json | grep -ic zxing
0
$ stat -c '%y %n' package-lock.json
2026-12-30 12:07:45 -0300 package-lock.json
```

- The lockfile has no zxing entry and none was added or removed. Its working-tree diff predates the
  fix (mtime 12:07, before R31-FIX at 18:56) and concerns CodeMirror/codemirror moves from concurrent
  work, not the scanner. Owner dependency debt confirmed unchanged: no install performed, offline
  refresh remains ENOTCACHED, no hand-edit made.

### 3. Scanner specs unchanged and passing; no criterion weakened

- Specs untouched since the original review (mtimes before R31-REVIEW at 15:40; R31-FIX at 18:56):
  `tests/unit/scanner-helpers.spec.ts` 13:56, `tests/unit/components/scanner.spec.tsx` 14:21,
  `tests/unit/scanner-theme-parity.spec.ts` 13:56, `tests/integration/scanner-packaging.spec.ts`
  14:47. `plan.md` (13:38) and `checks.md` (13:37) unchanged as well.
- Declared tests: helpers 6, component 31, parity 2, packaging 6 (45 total).

```text
$ NODE_ENV=test npx jest --watchman=false --verbose tests/unit/scanner-helpers.spec.ts tests/unit/components/scanner.spec.tsx tests/unit/scanner-theme-parity.spec.ts tests/integration/scanner-packaging.spec.ts
Test Suites: 4 passed, 4 total
Tests:       45 passed, 45 total
```

- `scanner-packaging.spec.ts` still asserts the optional zxing peers, the dual `./scanner` export and
  the absence of `@zxing/ngx-scanner` in dependencies, peerDependencies and devDependencies; the two
  removed `devDependencies` entries were never asserted by any spec, so no criterion was weakened by
  the fix.
- Known `console.warn` from `mountModal` fake-timer configuration still appears in the component spec
  and does not fail it (pre-existing test hygiene note, unchanged).

### 4. Tree changed since the original review; scanner entry intact, no regression

- Scanner folder still archived at `workdocs/ai/specs/.history/scanner`; `src/scanner` intact:
  `index.ts`, `public-api.ts`, `register-scanner.ts`, `scanner.helpers.ts`, `zxing-engine.ts`,
  `README.md`, `components/scanner/{DecafScanner.tsx,DecafScanner.stories.tsx,theme.ts,README.md}`.
- Static proofs rerun at the head:

```text
theme-imports: 0                    (no `import ` line in theme.ts)
tailwind-source: 1                  (@source "./scanner/**/*.{ts,tsx}";)
core-css: 1                         (dcf-scanner present in src/assets/core.css)
no-css: 0                           (no .css under src/scanner)
only-zxing-engine: src/scanner/zxing-engine.ts
no-angular-in-src: 0                (no @zxing/ngx-scanner|@angular|@ionic/angular)
demo-page: absent                   (demo/pages/ScannerPage.tsx absent)
```

- Built scanner probe still reports the fourteen exports in both formats and the peer-absent covered
  error state from the built ESM adapter:

```text
$ node --input-type=module -e '... import("./lib/esm/scanner/zxing-engine.js").startScannerEngine(...) ...'
[["error","ERR_MODULE_NOT_FOUND"]]
```

- Fix impact surface: `package.json` only (two `devDependencies` lines removed); no scanner source,
  spec, lockfile, script or demo file touched by the fix. No regression attributable to it; full suite
  and built-artifact gates pass.

## Gates run sequentially at the head

```text
npm run lint                         -> exit 0 (no output)
npx tsc --noEmit -p tsconfig.json    -> exit 0 (TypeScript: No errors found)
scanner specs (4 suites)             -> Test Suites: 4 passed, 4 total; Tests: 45 passed, 45 total
npm run test:all                     -> Test Suites: 332 passed, 332 total; Tests: 3531 passed, 3531 total
npm run build:prod                   -> exit 0 (scripts built; fix-declaration-specifiers repaired 2608
                                        specifiers; copy-json-assets copied 2 json files; styles bundled;
                                        patch-barcode-exports marked ./barcode ESM-only)
npm run test:lib                     -> exit 0; test:lib OK - 15 esm, 14 cjs and 58 declared targets
                                        verified; ./scanner esm import and ./scanner cjs require PASS
npm run test:circular                -> exit 0; no circular dependency was found
lint and tsc after build:prod        -> exit 0 each (package.json rewrite by patch-barcode-exports safe)
```

- Concurrent R33 review (separate session in the same working folder) ran repeated `npm run build:prod`
  loops during the first build attempts: two early `build:prod` runs failed at
  `copy-json-assets`/`buildCjsFromEsm` with `ENOENT ... lib/esm` and one `test:lib` run failed with
  missing `lib/*` artifacts while the other build removed `lib/`. After the concurrent loop finished,
  the same `build:prod` and `test:lib` commands were rerun and passed (outputs above). All of those
  failures are external concurrency artifacts, not a regression of this fix.
- The full-suite count (332 suites / 3531 tests) differs from the original R31-REVIEW (354 suites /
  3928 tests) because concurrent R16/R17/R33 work changed the tree (for example the removed agent
  entry); the scanner suite count stays exactly 45.

## Token report

not available (this harness exposes no token counters for this run).

STATUS: DONE
