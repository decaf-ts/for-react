# Review - R04 data-and-transactions

**Verdict:** CHANGES REQUESTED

- Branch: `DECAF-895_newForReact`, reviewed in place.
- Base: `af9f512` (`af9f5125c2a59b34b9785ae1feea6fe60eb90cee`). Head: `616fa1c`.
- Reviewed the whole diff `af9f512..616fa1c`, the untracked state (`git status --porcelain`: only the
  pre-existing report, sessions folder and archived forms prompts) and the spec folder files.
- Code index: not used - `.codegraph/` and `graphify-out/` are absent; callers traced through the prompt's
  Code map, grep and the for-angular reference at `dade7939`.

## Refusing findings

### F1 (Major) - `initialize()` on `useRgxModel` and `useRgxList` never reaches the `data` they expose

- `src/lib/hooks/useRgxModel.ts:108,292-294` returns its own `data` state (`dataState`), while `initialize`
  comes from the composed `useRgxRepository` (`useRgxModel.ts:94,292` spread). The repository hook's
  `initialize()` writes the repository hook's state (`useRgxRepository.ts:529-552`), which the model hook
  never surfaces.
- `src/lib/hooks/useRgxList.ts:1032-1034` exposes `data` from its own list state, while `initialize` is
  inherited from the composed repository hook (`useRgxList.ts:175,1025`). The reference
  `DcfListDirective.initialize` (`list.directive.ts`, cast through `DcfRepositoryDirective.initialize`)
  writes `_data` and then calls the list's own `refresh()`, so the rendered `items` follow.
- A user hits this by mounting the model or list hook with `modelName`, `filter` and `modelId` and calling
  the inherited `initialize()`, the reference initialisation path for READ/UPDATE/DELETE pages: the
  record loads into the composed repository hook and the hook's own `data` stays `undefined` (model) or
  `[]` (list); the list's `items` never refresh either.

Proof run at head (`workdocs/ai/specs/features/data-and-transactions/evidence/review-head-proofs.md`):

```
NODE_ENV=test npx jest --watchman=false --runInBand --config jest.config.cjs \
  --testRegex 'evidence/.*spec\.tsx$' \
  workdocs/ai/specs/features/data-and-transactions/evidence/probe-model-initialize.spec.tsx \
  workdocs/ai/specs/features/data-and-transactions/evidence/probe-list-initialize.spec.tsx
```

Printed:

```
MODEL_DATA_AFTER_INITIALIZE undefined
REPO_DATA_AFTER_INITIALIZE [{"id":3,"name":"three"}]
LIST_DATA_AFTER_INITIALIZE []
Tests: 2 failed, 1 passed, 3 total
```

Required: `[{ id: 3, name: "three" }]` on both hooks (AC 31 loads the record for the repository hook; the
model hook at AC 33-37 and the list hook at AC 43-48 extend `IRgxRepository` and must surface the state
the inherited `initialize()` writes, as the for-angular references do).

## Notes (not refusing)

- N1 - Proof strength, C46 (`checks.md:260-262`): "parses a raw term into an or-chain condition across pk
  and indexes" uses `ListHookFixtureModel`, which declares no `@index`, and asserts only
  `condition instanceof Condition`; the or-chain over indexes is never exercised. The structured test
  asserts only that the serialized condition contains `"42"` and `"item"` (`useRgxList.spec.tsx:658-683`).
- N2 - Proof strength, C45 (`checks.md:256-258`): the second proof line repeats the C39 test "starts with
  default list state" and does not exercise `getMoreData`; ceiling page math is proven by C43/C44 tests,
  not by a C45 proof.
- N3 - `useRgxRepository.query` stores `queryResult` in a ref without a re-render
  (`useRgxRepository.ts:444`), so `result.current.queryResult` only changes on the next render. The
  reference `_query` is an input signal also not written by `query`; parity is acceptable, the field is
  stale between renders.
- N4 - `useRgxRepository.buildCondition` picks the attribute from `opts.filterBy || state.pk` before
  `ensureRepository()` fills `pk` (`useRgxRepository.ts:305-308`); only observable if called before the
  mount effect resolves the repository.
- N5 - `useRgxModel` does not expose an `activeOperation` setter (reference has a protected signal); the
  door 5 shape only names the member.
- N6 - Sensitive-data scan of the diff, `REPORT.md`, `evidence/`, `checks.md`, `plan.md` and the probes:
  no credential, token, key, connection string, infrastructure detail, PII or client data found.

## Verdict on flagged decisions

Planner (REPORT.md `## Decision`):

1. `ctx.instance` is the plain `IRgxNode` handle, services injected through
   `IRgxTransactionHandlerOptions`: **holds** - POLICY E14 and AD-004 require the node handle; the
   pipeline, `setInput`/`emit` and injected router/translate/toast match the reference semantics
   (C14-C24 green).
2. Detached `RgxRenderNode`/`RgxRenderSession` host when `useRgxModel` gets no `node`: **holds** - plan
   Assumptions record it; `emit("listenEvent")` reaches `onListen` (C37 green).
3. Option keys keep reference input names, result members remap (`data`, `queryResult`, `setModel`):
   **holds** - door 4/5/6 shapes and R02/R03 convention; `query` collision is real.
4. `injectService`/`injectRepository` stay plain functions in `engine/decorators.ts`: **holds** -
   reference resolves decaf's synchronous registry; plan Assumptions record it.
5. `listenEvent`/`refreshEvent`/`clickEvent` + `onListen`/`onRefresh`/`onClick`: **holds** - POLICY E8.

Implementer S1-S3:

6. Handler sources committed in S1, their specs in S2: **holds** - `providers.tsx` types
   `provideDecafModelTransactionHandler` against `RgxTransactionHandler`; branch green at every commit.
7. `services.spec.ts` `SessionRamAdapter` block updated in S1: **holds** - the legacy string path leaves
   in S1 (W5/W6), the branch must stay green.
8. `SessionRamAdapter` registers the `session-ram` actor for `updatedBy` on `onCreate` as well as
   `onUpdate`: **holds** - plan AC 10 requires `session-ram` for both sequence audit fields, which the
   configured user would otherwise win on creation. Diverges from the reference (onUpdate only) on a
   value the plan fixes.
9. `getModelAndRepository` keeps the `Model.pkProps` fallback after `Metadata.type`: **holds** - the
   reference helper carries the same fallback and C19 relies on it when `design:type` is absent.
10. `RgxTransactionHandler` names the translate service `translations`: **holds** - `DecafEventHandler`
    already declares `translateService` with another type; the injection semantics are unchanged.
11. `update` catches a failing `repository.read` and treats the record as missing (create): **holds**
    against AC 22's upsert wording; note the catch covers every read error, not only not-found, so a
    transient read failure turns an update into a create. Narrow it while fixing F1 if cheap.
12. `useRgxRepository` treats `options.model` as the initial model and resolves identity changes through
    `setModel`: **holds** for this row (AC 26's proof uses `setModel`); note a component that swaps the
    `model` option between renders without calling `setModel` keeps the first repository context. R12/R13
    consumers must call `setModel`. Owner may decide otherwise.
13. `useRgxRepository.delete` maps model entries through `pk` and keeps primitive keys: **holds** - AC 29
    requires arrays of models or keys; the reference's indexing of a primitive drops it.

Implementer S4-S6:

14. `IRgxList` adds `item`, `refreshing` and computed getters: **holds** - additive, required by AC 38,
    40, 42, 45 and 50.
15. `useRgxList` registers its own repository observer: **holds** - the composed hook's observer routes
    to the repository hook's own `handleObserveEvent`, so the list overrides would not receive events;
    one observer per list hook, detached on unmount (C47/C48 green).
16. `useRgxList.getFromModel` calls `page` through the returned hook object: **holds** - mirrors the
    reference `this.page` and keeps the method replaceable.
17. `useRgxModel` keeps loaded `data` and `model` in its own state and only delegates repository
    resolution: **needs a change** - this is the root cause of F1 for both `useRgxModel` and `useRgxList`;
    the hook's own state must either sync from the composed repository hook or own the `initialize`
    behaviour (list: also the `refresh()` call the reference makes).

## DOC FIXED

- DOC FIXED: `workdocs/ai/specs/features/data-and-transactions/checks.md:347` - `## Handoff`
  "Settled mid-build" line updated from "the build has not started" to the completed build at `616fa1c`.

## Commands run (all from the repository root, 2026-12-29)

- `git status --porcelain`, `git log --oneline af9f512..HEAD`, `git diff --stat af9f512..HEAD`
- `npm run lint` -> exit 0
- `npx tsc --noEmit -p tsconfig.json` -> exit 0
- The 11 `Run ...` proof groups of `checks.md` -> all PASS, counts in `review-head-proofs.md`
- `npm run test:circular` -> exit 0
- `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` -> exit 0
- `npm run build:prod` -> exit 0
- `npm run test:lib` -> exit 0 (`test:lib OK — 13 esm, 12 cjs and 50 declared targets verified`)
- `npm run test:all` -> exit 0 (185 suites, 2705 tests, 55.341 s)
- The two probe specs above -> 2 failed, 1 passed (F1)
- Proof-name join of all 161 `Proof:` lines in `checks.md` against the run output -> 0 missing

## Tokens

reviewer: not available
