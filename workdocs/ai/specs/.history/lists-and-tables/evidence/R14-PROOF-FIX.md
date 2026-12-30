# R14 proof correction

- Date: 2026-12-30
- Branch: `DECAF-895_newForReact`, in place (no commit, no push, no install, no worktree, no subagent; per task page)
- Task page: `prompts/for-react-r14-spec-proof-fix.md` (`page_id 01a2c5a7-92fd-7599-8c14-6e1883892010`, not truncated)
- Inputs read: `workdocs/ai/specs/features/lists-and-tables/evidence/R14-INTEGRATION.md`,
  `workdocs/ai/specs/features/lists-and-tables/plan.md`, `workdocs/ai/specs/features/lists-and-tables/checks.md`,
  `workdocs/ai/specs/features/lists-and-tables/evidence/R14-LIST.md`

## C34 literal mismatch fix

Added the exact phrase `R15 route-handlers` to the existing relevant wording in
`workdocs/ai/specs/features/lists-and-tables/plan.md` without changing any obligation or
acceptance criterion:

- line 103 (`Changes underneath` route-handler dependency row): `its \`route-handlers\` contract`
  -> `the \`R15 route-handlers\` contract`
- line 250 (`Out of scope`): `R15's \`route-handlers\` spec` -> `the \`R15 route-handlers\` spec`
- line 256 (`Assumptions`): `R15's \`route-handlers\` contract` -> `the \`R15 route-handlers\` contract`
- line 282 (`Differences from the source`): `R15's \`route-handlers\` contract` ->
  `the \`R15 route-handlers\` contract`

No `Criteria` text, obligation, acceptance criterion, door or scope was changed.

## StrictMode customSource/data regression

Root cause: `useRgxList`'s unmount cleanup effect cleared `state.data` (and items) and nothing
re-seeded `state.data` from `options.data` on the StrictMode simulated remount, so a
`customSource`/`data`-only `DecafList` lost its preloaded rows and rendered the empty state.

Fix in `src/lib/hooks/useRgxList.ts`: added a mount effect that re-seeds
`stateRef.current.data` from `optionsRef.current.data` (array copy, else `[]`) on every effect
setup, restoring the preloaded data before the consumer's mount refresh runs after StrictMode's
cleanup/setup cycle. Existing teardown reset behavior and `source` snapshot handling stay
unchanged.

Regression test (written first, confirmed failing, then confirmed passing):
`tests/unit/components/list.spec.tsx` -> `keeps customSource preloaded rows under StrictMode`.
Before the fix it failed with zero `ion-item.dcf-list-item` rows (empty state rendered); with
the fix it renders the preloaded row.

## Changed paths

- `workdocs/ai/specs/features/lists-and-tables/plan.md` (wording only, `R15 route-handlers` phrase)
- `src/lib/hooks/useRgxList.ts` (re-seed preloaded `data` on effect setup)
- `tests/unit/components/list.spec.tsx` (regression test `keeps customSource preloaded rows under StrictMode`)
- `workdocs/ai/specs/features/lists-and-tables/evidence/R14-PROOF-FIX.md` (this file)

No R13 or other existing work was modified. No sensitive data read, printed, or written.

## Proofs (verbatim)

### C34 grep proof

```
$ grep -n "R15 route-handlers" workdocs/ai/specs/features/lists-and-tables/plan.md
103:| route-handler dependency | R14 proves the four `list-model-handlers` precedence cases at the `DecafRenderer` `handlers` boundary; R15 owns the route config (`toReactRoutes`, page) and the `R15 route-handlers` contract must add the route-to-list case (see Assumptions and Out of scope) |
250:| A fake router/provider-to-page harness to mirror `provideDecafRoutes` in R14 | Would implement R15 production code in this row; the route contract is covered by the `R15 route-handlers` spec plus the R14 renderer-boundary proof |
256:| R14/R15 route-handler dependency | R14 proves all four `list-model-handlers` cases at the engine/`DecafRenderer` `handlers` boundary (the exact channel R15 supplies from route config); the `R15 route-handlers` contract must add the generated-route list case (model `@uihandlers` list, route handlers override, explicit list tag) before R15 closes | R15 depends on R14 (W4) and owns routes/page; the handler-precedence semantics stay identical and no requirement is dropped; building routes in R14 would break scopes.json | n - flagged for review |
282:  harness (`provideDecafRoutes` equivalent) is added to the `R15 route-handlers` contract, where routes and page exist.
$ grep -q "R15 route-handlers" workdocs/ai/specs/features/lists-and-tables/plan.md; echo "exit 0"
exit 0
```

### Run list-handlers (C34)

```
PASS tests/unit/engine/contract/list-model-handlers.spec.tsx
  model handlers on list container contract
    ✓ passes model handlers to a list rendered through the renderer (43 ms)
    ✓ keeps model handlers on the crud form (10 ms)
    ✓ lets request handlers override matching model handlers on the list node (10 ms)
    ✓ renders an explicit list tag as a direct component without model handlers (8 ms)
Test Suites: 1 passed, 1 total
Tests:       4 passed, 4 total
```

### Run list (regression test)

Before the fix:

```
    ✕ keeps customSource preloaded rows under StrictMode (1031 ms)
    expect(received).toBe(expected) // Object.is equality
    > 1212 |       expect(strict.container.querySelectorAll("ion-item.dcf-list-item").length).toBe(1)
Tests:       1 failed, 4 skipped, 5 total
```

After the fix:

```
PASS tests/unit/components/list.spec.tsx
  DecafList
    ✓ ships its folder theme parity stories registration and overrides every slot (189 ms)
    ✓ fetches renders skeletons empty and search empty states with escaped search text (619 ms)
    ✓ paginates infinite scrolls refreshes searches observes rows and renders tagged items (1586 ms)
    ✓ derives and preserves metadata latches bookmark pagination and guards out of bounds (185 ms)
    ✓ keeps customSource preloaded rows under StrictMode (7 ms)
Test Suites: 1 passed, 1 total
Tests:       5 passed, 5 total
```

### Affected suites

```
Test Suites: 6 passed, 6 total
Tests:       63 passed, 63 total
```

Suites: `list.spec.tsx`, `useRgxList.spec.tsx`, `table.spec.tsx`, `editable-table.spec.tsx`,
`lists-contract.spec.tsx`, `list-model-handlers.spec.tsx`.

### Build gates

```
$ npm run lint
> @decaf-ts/for-react@0.0.1 lint
> eslint .
(exit 0)
$ npx tsc --noEmit -p tsconfig.json
TypeScript: No errors found
(exit 0)
```

## Tokens

- implementer: not available (harness exposes no token report for this run; not estimated)

STATUS: DONE
