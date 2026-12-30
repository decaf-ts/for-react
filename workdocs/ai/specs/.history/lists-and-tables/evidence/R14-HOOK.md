# R14 hook option (`transformResults`) evidence

## Scope

Door 10 in `plan.md`: additive `transformResults` option on `IRgxListOptions<M>` in
`src/lib/hooks/useRgxList.ts`. `parseResult`, `handleCreate` and `handleUpdate` route results
through the option when set and through the existing `mapResults` otherwise. `mapResults` itself
is unchanged and the absent-option path preserves the current behavior for every existing caller.

## Files changed

- `src/lib/hooks/useRgxList.ts` - `transformResults` option and JSDoc, shared `resolveResults`
  helper (JSDoc added), routed through `parseResult`, `handleCreate` and `handleUpdate`.
- `tests/unit/hooks/useRgxList.spec.tsx` - two new cases: `parseResult` routing (including the
  empty-result guard and the absent-option fallback) and fetched/created/updated rows through
  `transformResults` without calling `mapResults`.

Not touched: barrels, registration, `REPORT.md`, other components/tests.

## Behavior notes

- `parseResult([])` still returns `[]` without invoking `transformResults`, matching today's
  empty-result guard.
- `handleCreate` and `handleUpdate` prepend/patch the transform output, so table rows keep their
  `{ _data, "<index>": { prop, value, index }, uid }` shape across observation events.

## Proofs

Run: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/hooks/useRgxList.spec.tsx`

```
PASS tests/unit/hooks/useRgxList.spec.tsx
  useRgxList
    ...
    ✓ routes parseResult through transformResults and keeps the empty and default paths (1 ms)
    ✓ uses transformResults for fetched rows, created rows and updated rows (1 ms)

Test Suites: 1 passed, 1 total
Tests:       42 passed, 42 total
Snapshots:   0 total
```

Run: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/core/exports.spec.ts`

```
PASS tests/unit/engine/core/exports.spec.ts
  engine core exports
    ✓ exports the engine core from the package root (1105 ms)
    ✓ exports the form store hooks and theme from the package root (1 ms)
    ✓ removes the repository directive, Dynamic and the axios adapter from the package root
    ✓ keeps the ModelBuilder and AttributeBuilder re-exports on the package root
    ✓ exports the data and transaction hooks and handlers from the package root
    ✓ requires React 19 as a peer (1 ms)

Test Suites: 1 passed, 1 total
Tests:       6 passed, 6 total
Snapshots:   0 total
```

Run: `npx tsc --noEmit -p tsconfig.json` -> exit 0, no output.

Run: `npx eslint src/lib/hooks/useRgxList.ts tests/unit/hooks/useRgxList.spec.tsx` ->

```
ESLint: No issues found
```

## Tokens

- implementer: not available
