# Reviewer proof re-runs at HEAD

Head under review: `6216546291df67582096aac909c43d9b0f90ec53` (`80dcbe7..6216546`), branch
`DECAF-895_newForReact`. Every `Run ...` command of `checks.md` was executed at this head from
`/home/demerson/development/pdm/decaf/decaf-ts/for-react`, one at a time.

| Group | Command | Exit | Result |
| --- | --- | --- | --- |
| contract | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/form-elements-contract.spec.tsx` | 0 | 1 suite, 13 tests passed |
| parity | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/form-elements-theme-parity.spec.ts` | 0 | 1 suite, 2 tests passed |
| label | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/label.spec.tsx` | 0 | 1 suite, 7 tests passed |
| error | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/field-error.spec.tsx` | 0 | 1 suite, 5 tests passed |
| input | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/input-field.spec.tsx` | 0 | 1 suite, 12 tests passed |
| password | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/password-field.spec.tsx` | 0 | 1 suite, 9 tests passed |
| textarea | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/text-area.spec.tsx` | 0 | 1 suite, 8 tests passed |
| range | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/range.spec.tsx` | 0 | 1 suite, 11 tests passed |
| pin | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/pin.spec.tsx` | 0 | 1 suite, 19 tests passed |
| pinmodal | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/pin-modal.spec.tsx` | 0 | 1 suite, 7 tests passed |
| checkbox | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/checkbox.spec.tsx` | 0 | 1 suite, 15 tests passed |
| radio | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/radio.spec.tsx` | 0 | 1 suite, 13 tests passed |
| surface | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/surface.spec.ts tests/unit/rendering.spec.tsx tests/unit/components/theme-contract.spec.tsx tests/unit/components/theme-parity.spec.ts tests/unit/engine/core/exports.spec.ts tests/unit/styling/styles-bundle.spec.ts` | 0 | 6 suites, 31 tests passed |
| s2 | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/security-f2-html-sinks.spec.tsx tests/unit/security-f3-url-allowlist.spec.tsx tests/unit/barcode-sink-gate.spec.tsx tests/integration/fa1-empty-state-xss.spec.tsx tests/integration/fa2-svg-sanitizer.spec.tsx` | 0 | 5 suites, 44 tests passed |
| circular | `npm run test:circular` | 0 | no circular dependency was found |
| program | `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | 0 | `ok: 34 rows, 357 for-angular sources, 25 contracts` |
| full | `npm run test:all` | 0 | 257 suites, 3455 tests passed (78.891 s) |
| lib | `npm run build:prod && npm run test:lib` | 0 | `test:lib OK — 13 esm, 12 cjs and 50 declared targets verified` |

Tail lines printed by the proof runs:

```
### Run contract
PASS tests/unit/components/form-elements-contract.spec.tsx
Test Suites: 1 passed, 1 total
Tests:       13 passed, 13 total
### Run parity
PASS tests/unit/components/form-elements-theme-parity.spec.ts
Test Suites: 1 passed, 1 total
Tests:       2 passed, 2 total
### Run label
PASS tests/unit/components/label.spec.tsx
Test Suites: 1 passed, 1 total
Tests:       7 passed, 7 total
### Run error
PASS tests/unit/components/field-error.spec.tsx
Test Suites: 1 passed, 1 total
Tests:       5 passed, 5 total
### Run input
PASS tests/unit/components/input-field.spec.tsx
Test Suites: 1 passed, 1 total
Tests:       12 passed, 12 total
### Run password
PASS tests/unit/components/password-field.spec.tsx
Test Suites: 1 passed, 1 total
Tests:       9 passed, 9 total
### Run textarea
PASS tests/unit/components/text-area.spec.tsx
Test Suites: 1 passed, 1 total
Tests:       8 passed, 8 total
### Run range
PASS tests/unit/components/range.spec.tsx
Test Suites: 1 passed, 1 total
Tests:       11 passed, 11 total
### Run pin
PASS tests/unit/components/pin.spec.tsx
Test Suites: 1 passed, 1 total
Tests:       19 passed, 19 total
### Run pinmodal
PASS tests/unit/components/pin-modal.spec.tsx
Test Suites: 1 passed, 1 total
Tests:       7 passed, 7 total
### Run checkbox
PASS tests/unit/components/checkbox.spec.tsx
Test Suites: 1 passed, 1 total
Tests:       15 passed, 15 total
### Run radio
PASS tests/unit/components/radio.spec.tsx
Test Suites: 1 passed, 1 total
Tests:       13 passed, 13 total
### Run surface
PASS tests/unit/engine/core/exports.spec.ts
PASS tests/unit/components/theme-parity.spec.ts
Test Suites: 6 passed, 6 total
Tests:       31 passed, 31 total
### Run s2
PASS tests/unit/barcode-sink-gate.spec.tsx
PASS tests/integration/fa2-svg-sanitizer.spec.tsx
Test Suites: 5 passed, 5 total
Tests:       44 passed, 44 total
```
