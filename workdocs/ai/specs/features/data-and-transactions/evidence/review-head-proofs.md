# Review head proofs - R04 data-and-transactions

Head under review: `616fa1c` on branch `DECAF-895_newForReact`; base `af9f512`. Every run executed from
`/home/demerson/development/pdm/decaf/decaf-ts/for-react`, one heavy command at a time, 2026-12-29.

## Gates

| Gate | Command | Result |
| --- | --- | --- |
| Lint | `npm run lint` | exit 0, no output |
| Type-check | `npx tsc --noEmit -p tsconfig.json` | exit 0, no output |
| All Jest tests | `npm run test:all` | exit 0, `Test Suites: 185 passed, 185 total`, `Tests: 2705 passed, 2705 total`, 55.341 s |
| Library build | `npm run build:prod` | exit 0 |
| Built-artifact gate | `npm run test:lib` | exit 0, `test:lib OK — 13 esm, 12 cjs and 50 declared targets verified` |
| Circular dependencies | `npm run test:circular` | exit 0, `no circular dependency was found in your project.` |
| Program gate | `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | exit 0, `ok: 34 rows, 357 for-angular sources, 25 contracts` |

## checks.md proof groups at head

| Run | Result |
| --- | --- |
| `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/data/providers.spec.ts` | PASS, 9/9 |
| `... tests/unit/engine/data/session-ram-adapter.spec.ts` | PASS, 7/7 |
| `... tests/unit/engine/data/faker-repository.spec.ts` | PASS, 3/3 |
| `... tests/unit/handlers/event-handler.spec.ts` | PASS, 5/5 |
| `... tests/unit/handlers/transaction-handler.spec.ts` | PASS, 27/27 |
| `... tests/unit/hooks/useRgxRepository.spec.tsx` | PASS, 16/16 |
| `... tests/unit/hooks/useRgxModel.spec.tsx` | PASS, 36/36 |
| `... tests/unit/hooks/useRgxList.spec.tsx` | PASS, 39/39 |
| `... tests/unit/engine/core/exports.spec.ts tests/unit/surface.spec.ts tests/unit/services.spec.ts` | PASS, 23/23 |
| `... tests/unit/engine.spec.ts tests/unit/validation.spec.ts tests/unit/rendering.spec.tsx tests/unit/visibility.spec.tsx tests/unit/form-validation-parity.spec.tsx tests/unit/components-behavior.spec.tsx tests/unit/crud-field-provider-sync.spec.tsx` | PASS, 66/66 |
| `... tests/unit/engine/core tests/unit/engine/contract` | PASS, 19 suites, 197 tests |

Proof-name join: all 161 `Proof:` lines in `checks.md` matched a passing test line at head.

## Repro probes (refusing findings)

```
NODE_ENV=test npx jest --watchman=false --runInBand --config jest.config.cjs \
  --testRegex 'evidence/.*spec\.tsx$' \
  workdocs/ai/specs/features/data-and-transactions/evidence/probe-model-initialize.spec.tsx \
  workdocs/ai/specs/features/data-and-transactions/evidence/probe-list-initialize.spec.tsx
```

Output at head:

- `MODEL_DATA_AFTER_INITIALIZE undefined` - `useRgxModel.initialize()` leaves the exposed `data` undefined
  (`probe-model-initialize.spec.tsx` FAILED, expected `[{ id: 3, name: "three" }]`).
- `REPO_DATA_AFTER_INITIALIZE [{"id":3,"name":"three"}]` - the same `initialize()` on `useRgxRepository`
  surfaces the loaded records (`probe-list-initialize.spec.tsx` first case PASSED).
- `LIST_DATA_AFTER_INITIALIZE []` - `useRgxList.initialize()` leaves the exposed `data` empty
  (`probe-list-initialize.spec.tsx` second case FAILED).

Totals: `Tests: 2 failed, 1 passed, 3 total`.

## Code index

Not used: `.codegraph/` and `graphify-out/` are absent in this checkout (same finding as the prompt's
`## Code map`); callers were traced by grep and the reference sources at for-angular `dade7939`.
