# R31 scanner review-fix evidence

- Run: 2026-12-30, delegate `implementer`, working folder
  `/home/demerson/development/pdm/decaf/decaf-ts/for-react`.
- Base: `d42839210fd30e6b0f590e90489b445699e421cd` plus the working tree (R31 delivery and
  concurrent R16/R17/R33 edits).
- Addresses `workdocs/ai/specs/.history/scanner/evidence/R31-REVIEW.md` (CHANGES REQUESTED).
- Scope: `package.json` (two `devDependencies` lines), this evidence file. No commit, push,
  install, worktree, subagent or secrets. Concurrent work preserved: no scanner, R32 terminal,
  demo, script or spec edits from this fix.
- Code index: not used - no `.codegraph/` and no `graphify-out/` in this checkout.
- Sensitive data scan: no credentials, tokens, keys, connection strings, PII or client data found
  in the change or this file.

## Changes

- `package.json`: removed only `@zxing/browser` and `@zxing/library` from `devDependencies`.
  `peerDependencies` (`^0.1.5` / `^0.21.3`), `peerDependenciesMeta` (`optional: true`) and the
  `@xterm/*` peer/dev entries are unchanged.
- No spec update needed: `tests/integration/scanner-packaging.spec.ts` asserts the optional zxing
  peers and the absence of `@zxing/ngx-scanner` in dependencies/peer/dev; no spec asserts the two
  zxing `devDependencies` entries or package-lock zxing/xterm content. All scanner specs pass as
  is.
- Scanner entry verified intact (`src/scanner/{index.ts,public-api.ts,register-scanner.ts,scanner.helpers.ts,zxing-engine.ts,README.md,components/}`), 14 runtime exports, dual ESM+CJS packaging probes pass.
- Lockfile: `grep -n '@zxing' package-lock.json` prints nothing; no lockfile change was made by
  this fix. Owner dependency debt confirmed unchanged (no install; OFFLINE refresh known
  ENOTCACHED). The existing parallel `package-lock.json` working-tree diff predates this fix and
  was not touched.

## Proofs

Manifest probe before fix (from working tree):

```text
$ node -e 'const p=require("./package.json"); console.log(JSON.stringify({dev_browser:p.devDependencies["@zxing/browser"]??null,dev_library:p.devDependencies["@zxing/library"]??null}))'
{"dev_browser":"^0.1.5","dev_library":"^0.21.3"}
```

Manifest probe after fix:

```text
$ node -e 'const p=require("./package.json"); console.log(JSON.stringify({dev_browser:p.devDependencies["@zxing/browser"]??null,dev_library:p.devDependencies["@zxing/library"]??null,peer_browser:p.peerDependencies["@zxing/browser"],peer_library:p.peerDependencies["@zxing/library"],opt_browser:p.peerDependenciesMeta["@zxing/browser"],opt_library:p.peerDependenciesMeta["@zxing/library"],dev_xterm:p.devDependencies["@xterm/xterm"],peer_xterm:p.peerDependencies["@xterm/xterm"]}))'
{"dev_browser":null,"dev_library":null,"peer_browser":"^0.1.5","peer_library":"^0.21.3","opt_browser":{"optional":true},"opt_library":{"optional":true},"dev_xterm":"^6.0.0","peer_xterm":"^6.0.0"}
```

Lockfile check:

```text
$ grep -n '@zxing' package-lock.json | head
(empty)
```

Gates (sequential):

```text
$ npm run lint
> @decaf-ts/for-react@0.0.1 lint
> eslint .
exit 0

$ npx tsc --noEmit -p tsconfig.json
TypeScript: No errors found
exit 0

$ NODE_ENV=test npx jest --watchman=false --verbose tests/unit/scanner-helpers.spec.ts tests/unit/components/scanner.spec.tsx tests/unit/scanner-theme-parity.spec.ts tests/integration/scanner-packaging.spec.ts
Test Suites: 4 passed, 4 total
Tests:       45 passed, 45 total
(helpers 6, component 31, parity 2, packaging 6; all fixed names present)

$ rtk proxy npm run test:all
Test Suites: 332 passed, 332 total
Tests:       3531 passed, 3531 total

$ rtk proxy npm run build:prod
[build-lib-css] wrote src/assets/core.css and src/assets/theme/overrides/ionic.css
[bundle-styles] wrote lib/styles.css ...
[patch-barcode-exports] marked "./barcode" ESM-only (import condition only)
exit 0

$ rtk proxy npm run test:lib
PASS  ./scanner esm import
PASS  ./scanner cjs require
...
test:lib OK — 15 esm, 14 cjs and 58 declared targets verified
exit 0
```

- Note: the pre-existing `console.warn` from `mountModal` in `tests/unit/components/scanner.spec.tsx`
  (fake-timer configuration warning) still appears and does not fail the suite; test hygiene only,
  unchanged by this fix.

## Token report

not available (this harness exposes no token counters for this run).

STATUS: DONE
