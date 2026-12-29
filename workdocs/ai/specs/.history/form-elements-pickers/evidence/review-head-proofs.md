# Review head proofs - R11 form-elements-pickers

Head under review: `5a3ffa8` (base `8caaf023a83814b52d7956e48b61443644bdc3e4`), branch `DECAF-895_newForReact`.
Every proof group of `checks.md` was rerun at the head, from `/home/demerson/development/pdm/decaf/decaf-ts/for-react`, one command at a time, on 2026-12-29.

## Run contract

`NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/form-elements-pickers-contract.spec.tsx`

```text
PASS tests/unit/components/form-elements-pickers-contract.spec.tsx
  ✓ gives every R11 component its folder README story and spec
  ✓ ships the ported stylesheets beside their components
  ✓ keeps every R11 theme module free of runtime imports
  ✓ renders every R11 component under StrictMode and on the server without window
  ✓ never uses forwardRef or dangerouslySetInnerHTML in an R11 component
  ✓ renders a deep-frozen props object without mutation
  ✓ forwards output events through onListenEvent with the output event name
  ✓ exports the R11 handler constants types and path helpers from the barrels
  ✓ uses only shipped catalog keys for visible strings
Test Suites: 1 passed, 1 total
Tests:       9 passed, 9 total
```

## Run parity

`NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/form-elements-pickers-theme-parity.spec.ts`

```text
PASS tests/unit/components/form-elements-pickers-theme-parity.spec.ts
Test Suites: 1 passed, 1 total
Tests:       2 passed, 2 total
```

## Run select / multiselect / multiinput / datepicker / timepicker / fileinput / folder / paths

```text
PASS tests/unit/components/select.spec.tsx        20 passed, 20 total
PASS tests/unit/components/multi-select.spec.tsx  11 passed, 11 total
PASS tests/unit/components/multi-input.spec.tsx   13 passed, 13 total
PASS tests/unit/components/date-picker.spec.tsx   11 passed, 11 total
PASS tests/unit/components/time-picker.spec.tsx    8 passed,  8 total
PASS tests/unit/components/file-input.spec.tsx    17 passed, 17 total
PASS tests/unit/components/folder-input.spec.tsx  22 passed, 22 total
PASS tests/unit/components/folder-paths.spec.ts    8 passed,  8 total
```

The test names printed by the verbose run match the `✓` names in `checks.md` C1-C47.

## Run guard

`NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/surface.spec.ts tests/unit/rendering.spec.tsx tests/unit/components/theme-contract.spec.tsx tests/unit/components/theme-parity.spec.ts tests/unit/components/form-elements-contract.spec.tsx tests/unit/components/form-elements-theme-parity.spec.ts tests/unit/engine/core/exports.spec.ts tests/unit/styling/styles-bundle.spec.ts`

```text
PASS tests/unit/styling/styles-bundle.spec.ts
PASS tests/unit/components/theme-contract.spec.tsx
PASS tests/unit/rendering.spec.tsx
  ✓ registers every component selector exposed by for-angular
PASS tests/unit/surface.spec.ts
  ✓ exports the complete component surface
PASS tests/unit/engine/core/exports.spec.ts
PASS tests/unit/components/form-elements-contract.spec.tsx
PASS tests/unit/components/form-elements-theme-parity.spec.ts
PASS tests/unit/components/theme-parity.spec.ts
Test Suites: 8 passed, 8 total
Tests:       46 passed, 46 total
```

## Run s2

`NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/security-f2-html-sinks.spec.tsx tests/unit/security-f3-url-allowlist.spec.tsx tests/unit/barcode-sink-gate.spec.tsx tests/integration/fa1-empty-state-xss.spec.tsx tests/integration/fa2-svg-sanitizer.spec.tsx`

```text
PASS tests/integration/fa1-empty-state-xss.spec.tsx
PASS tests/unit/security-f3-url-allowlist.spec.tsx
PASS tests/unit/security-f2-html-sinks.spec.tsx
PASS tests/unit/barcode-sink-gate.spec.tsx
PASS tests/integration/fa2-svg-sanitizer.spec.tsx
Test Suites: 5 passed, 5 total
Tests:       44 passed, 44 total
```

## Proof-claim cross-check notes

- Theme parity compares all 7 theme constants (deep-equal of the whole objects) plus `SELECT_SEARCH_THRESHOLD` and `FOLDER_INPUT_ICON_SIZE`; the reference modules are transpiled and evaluated with the shared disabled-class constants injected.
- `select.spec.tsx` covers the 8 combobox keyboard paths, the 3 `resolveSelectInterface` boundaries plus the direct Ionic `modal` binding with 11 options (all options rendered), and the 5 clear states; assertions read the class tokens from `selectTheme`.
- `folder-paths.spec.ts` covers the 3 path kinds; `file-input.spec.tsx` covers `base64` and `files`; `folder-input.spec.tsx` covers the tree states and the 7 keyboard paths plus the single validation `role="alert"` and handler error alert.
- Gap found (note, not refusing): the coverage table claims `date-picker modes (4)` proven by C30, but the spec exercises `mode="range"` and the default `single` only; `multiple` and `time` are not rendered. The contract SSR proof renders the folder input with the tree closed (the open tree panel is not in the SSR markup).
