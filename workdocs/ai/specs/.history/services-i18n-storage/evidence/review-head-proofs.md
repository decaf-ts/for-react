# Review-head proofs - R02 services-i18n-storage

Head under review: `b826f1d` on branch `DECAF-895_newForReact` (plus the reviewer's docs-only
commit `a4b6237`, comments/JSDoc placement only). Base: `462883b67c50b17051768767444ce8b165f1d84a`.
All commands run from `/home/demerson/development/pdm/decaf/decaf-ts/for-react`, one heavy command
at a time, 2026-12-29.

## Spec proof groups (`checks.md` lines)

| Group | Command | Result |
| --- | --- | --- |
| catalog | `cmp src/lib/i18n/data/en.json ../for-angular/src/lib/i18n/data/en.json && cmp src/lib/i18n/data/pt.json ../for-angular/src/lib/i18n/data/pt.json && echo "catalogs match"` | `catalogs match`; 3085 lines each |
| storage | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/storage` | `Test Suites: 3 passed, 3 total` / `Tests: 29 passed, 29 total` (C1-C25) |
| media | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/services/media.spec.ts` | `Test Suites: 1 passed, 1 total` / `Tests: 27 passed, 27 total` (C26-C50) |
| menu+router | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/services/menu.spec.ts tests/unit/services/router.spec.ts` | `Test Suites: 2 passed, 2 total` / `Tests: 32 passed, 32 total` (C51-C66; 20 menu + 12 router) |
| i18n | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/i18n` | `Test Suites: 3 passed, 3 total` / `Tests: 25 passed, 25 total` (C67-C88, C91) |
| pipes+helpers | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/pipes tests/unit/utils/helpers.spec.ts` | `Test Suites: 5 passed, 5 total` / `Tests: 23 passed, 23 total` (C89, C90, C92-C109) |
| hooks+context+exports | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/hooks tests/unit/services/context.spec.tsx tests/unit/services/exports.spec.ts` | `Test Suites: 4 passed, 4 total` / `Tests: 6 passed, 6 total` (C110, C111-C114, C117) |
| legacy | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/services.spec.ts tests/unit/utils.spec.tsx tests/unit/components-behavior.spec.tsx tests/unit/surface.spec.ts` | `Test Suites: 4 passed, 4 total` / `Tests: 73 passed, 73 total` (C116) |
| security | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/security-f2-html-sinks.spec.tsx tests/unit/security-f3-url-allowlist.spec.tsx tests/unit/barcode-sink-gate.spec.tsx tests/integration/fa1-empty-state-xss.spec.tsx tests/integration/fa2-svg-sanitizer.spec.tsx` | `Test Suites: 5 passed, 5 total` / `Tests: 41 passed, 41 total` (C115); `git diff --name-only <base>..HEAD -- <five specs>` printed nothing (byte for byte) |

## Gates

| Gate | Command | Result |
| --- | --- | --- |
| Lint | `npm run lint` | exit 0, `eslint .` clean |
| Type-check | `npx tsc --noEmit -p tsconfig.json` | exit 0, no output |
| Circular | `npm run test:circular` | exit 0, `no circular dependency was found in your project.` |
| Program | `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | exit 0, `ok: 34 rows, 357 for-angular sources, 25 contracts` |
| Build + artifact | `npm run build:prod` then `npm run test:lib` | build exit 0 (`[copy-json-assets] copied 2 json file(s) to lib/cjs`); `test:lib OK — 13 esm, 12 cjs and 50 declared targets verified` |
| Full suite | `npm run test:all` | exit 0, `Test Suites: 168 passed, 168 total` / `Tests: 2459 passed, 2459 total`, `Time: 53.131 s` |

## Code-reviewer scripts (supporting evidence)

Run from `/home/demerson/development/saaskit/utils/ai/skills/code-reviewer`, range `462883b..b826f1d`:

- `pr_analyzer.py`: 65 files, +14401/-1263, complexity `Critical` (10), 11 commits; 2 critical
  (`sql_concatenation` in `src/lib/i18n/data/en.json`, `hardcoded_secrets` in
  `tests/unit/storage/storage.spec.ts` with count 6), 2 high (`csharp_blocking_async`),
  4 medium.
- `code_quality_checker.py src/lib`: 91 files, average score 93.6, grade `A`.
- `review_report_generator.py`: headline `BLOCK`, score 20/100 driven by the two critical
  heuristic hits. Both verified false positives:
  - `hardcoded_secrets` lines are test fixture passphrases in `tests/unit/storage/storage.spec.ts:168,222,250,336,355,401` (`"test-secret"`, `"different-secret"`, `"ignored"`, `"ionic-secret"`), not credentials.
  - `src/lib/i18n/data/en.json` is a byte-identical copy of the for-angular `dade7939`
    translation catalog (`cmp` above) and has no SQL; `grep -nEi "(select .* from|insert into|delete from|update .* set|drop table|union select)"` returned nothing.
  - `csharp_blocking_async` is a C#/ASP.NET heuristic on TypeScript promise APIs; the `!` and
    `console.log` hits are `this.idbFactory!` in the key provider and the build script log.

## Sensitive data

`git diff <base>..HEAD` and the flow folder (`plan.md`, `checks.md`, `REPORT.md`, `evidence/`,
prompts) scanned for credentials, tokens, connection strings, IPs and private keys: only
translation-catalog strings (`password`, `token`, `apiKey` labels) and the test fixture
passphrases above. `workdocs/ai/project/secret-allowlist.md` does not exist. No credential
present.
