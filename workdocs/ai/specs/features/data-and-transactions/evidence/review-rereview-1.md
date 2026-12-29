# Re-review 1 - R04 data-and-transactions

**Verdict:** APPROVED

- Incremental range: `433cd84..92c8231` (fix commit `01d3893`, report commit `92c8231`) on
  `DECAF-895_newForReact`.
- Code index: not used - `.codegraph/` and `graphify-out/` are absent; callers traced through the
  prompt's Code map and grep.
- Files in range: `src/lib/hooks/useRgxModel.ts`, `src/lib/hooks/useRgxList.ts`,
  `tests/unit/hooks/useRgxModel.spec.tsx`, `tests/unit/hooks/useRgxList.spec.tsx`,
  `workdocs/ai/specs/features/data-and-transactions/REPORT.md`.

## F1 (resolved)

F1 was: `initialize()` on `useRgxModel` and `useRgxList` never reached the `data` they expose.

Fix: both hooks now own `initialize` and mirror the reference `DcfRepositoryDirective.initialize`
(`useRgxModel.ts:233-255`, `useRgxList.ts:709-736`): blank `modelId` sets `data` to `[]`, otherwise
`filter.eq(value)` is queried and the records are written into the hook's own exposed state; the model
hook then calls its own `refresh()` (the model `load`, as `DcfModelDirective` inherits) and the list hook
calls its own `refresh()` so `items` follow. Both are returned on the hook object (`useRgxModel.ts:328`,
`useRgxList.ts:1096`).

Proof at head `92c8231`:

```
NODE_ENV=test npx jest --watchman=false --runInBand --config jest.config.cjs \
  --testRegex 'evidence/.*spec\.tsx$' \
  workdocs/ai/specs/features/data-and-transactions/evidence/probe-model-initialize.spec.tsx \
  workdocs/ai/specs/features/data-and-transactions/evidence/probe-list-initialize.spec.tsx
```

Printed:

```
MODEL_DATA_AFTER_INITIALIZE [{"id":3,"name":"three"}]
REPO_DATA_AFTER_INITIALIZE [{"id":3,"name":"three"}]
LIST_DATA_AFTER_INITIALIZE [{"id":3,"name":"three"}]
PASS probe-model-initialize.spec.tsx
PASS probe-list-initialize.spec.tsx
Tests: 3 passed, 3 total
```

The same probes failed at `616fa1c` (`MODEL_DATA_AFTER_INITIALIZE undefined`,
`LIST_DATA_AFTER_INITIALIZE []`), so the regression tests fail before the fix and pass after.

## New tests and gates at head `92c8231`

- `tests/unit/hooks/useRgxModel.spec.tsx` + `useRgxList.spec.tsx` + `useRgxRepository.spec.tsx`:
  PASS, 93/93, including the new `initialize loads filtered data into the exposed data` (model) and
  `initialize loads filtered data into the exposed data and refreshes items` (list).
- `npm run lint` -> exit 0.
- `npx tsc --noEmit -p tsconfig.json` -> exit 0.
- `npm run test:all` -> exit 0, `Test Suites: 185 passed, 185 total`, `Tests: 2707 passed, 2707 total`,
  52.861 s (two new tests over the 2705 of the first round).

## Notes (not refusing)

- N1 - `useRgxList.initialize` restores the query results onto `state.data` after its `refresh()`
  (`useRgxList.ts:732-735`); the reference list refresh clears `_data` on the unfiltered path. The
  difference only keeps the filtered records readable on `data`; `items` follow the reference fetch. No
  defect; an owner preference if strict parity on `data` after a list initialize is wanted.
- N2 - Sensitive-data scan of the incremental diff and the fix report: clean.

## Tokens

reviewer: not available

APPROVED
