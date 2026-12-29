# REPORT - R04 data-and-transactions

**Base commit:** af9f5125c2a59b34b9785ae1feea6fe60eb90cee

## Playbook

feature

## Throughput

- **Blocking first steps:** slice S1 (provider/adapter registry, helpers, decorators, `SessionRamAdapter`,
  `DecafFakerRepository`) lands first because `RgxEventHandler` reads the adapter registry, `getModelAndRepository`
  and `parsePkValue` are consumed by the handler and the hooks, and the hooks resolve repositories through them.
  S2 (handlers) follows; then S3 `useRgxRepository`, S4 `useRgxModel` and S5 `useRgxList` compose it in order.
- **Independent workstreams:** the S1 files, the handlers and the three hooks touch mostly disjoint files, but the
  task page requires a single thread and no subagents, so the implementer runs the slices in order.
- **Shared mutable state:** `src/lib/engine/types.ts`, `src/lib/engine/constants.ts`, the barrels
  (`src/lib/engine/index.ts`, `src/lib/hooks/index.ts`, `src/lib/public-apis.ts`), `tests/unit/engine/core/exports.spec.ts`,
  `tests/unit/surface.spec.ts` and `tests/unit/services.spec.ts` are shared by several slices and are edited in
  the last slice (S6) on top of the branch tip (W3); no concurrent writer.
- **Smallest safe decomposition:** one implementer, six slices matching `checks.md` (S1 providers and adapters,
  S2 handler pair, S3 repository hook, S4 model hook, S5 list hook, S6 removals, exports, compatibility and
  gates); each slice has its own spec files and commits.

## Decision

Chosen lens: **P2 - at the boundary** (`evidence/PROPOSALS.md`). P1 (Angular-shaped controllers with a synthetic
host object) loses because `ctx.instance` would not be the node handle (POLICY E14, AD-004) and it re-implements
signals and services inside each hook. P3 (store-driven data engine with action bus and middleware) loses because
no consumer needs its cache or middleware and it adds a pattern outside E7/E9/E13/E14. The change admits more
than one valid shape, so the proposals were written before judging.

DECISION FLAGGED FOR REVIEW: `IDcfTransactionContext.instance` is the plain `IRgxNode` handle with
`props`/`setInput`/`emit` as the host state channel and router/translate/toast services injected through
`IRgxTransactionHandlerOptions` vs a dedicated Angular-like host interface (`pk()`, `modelId.set`,
`location.back()`) — POLICY E14 makes `ctx.instance` the node and AD-004 gives handlers the plain node handle;
the node keeps state updates and modal-child output testable without Angular or React.

DECISION FLAGGED FOR REVIEW: when `useRgxModel` receives no `node` option it builds a detached node handle
through the engine's `RgxRenderNode` with a local `RgxRenderSession`, and its `emit("listenEvent", payload)`
reaches `onListen` vs requiring a node for the hook — hooks are usable in unit tests and outside a render tree
without changing the reference context contract; components always pass their real node.

DECISION FLAGGED FOR REVIEW: hook option keys keep the reference input names while result members map the
reference signals (`data` for `_data`, `queryResult` for `_query`, `setModel` for the model signal setter) vs
keeping `_data`/`_query` and per-member signal objects — `query` is already the reference method name, so the
cached query array needs a non-colliding name; R02/R03 established plain `IRgx*Options`/`IRgx*` option-and-result
interfaces.

DECISION FLAGGED FOR REVIEW: `injectService` and `injectRepository` stay plain functions in
`engine/decorators.ts` (the reference property-initializer form) while components read services through the R02
`useRgxServices` context and repositories through the new hooks vs adding dedicated React injection hooks — React
has no Angular DI tree and decaf's `Injectables` registry resolves synchronously without React state.

DECISION FLAGGED FOR REVIEW: modal-child outcomes and non-submit events emit through
`node.emit("listenEvent", payload)` with the `onListen` callback, refresh emits `refreshEvent` + `onRefresh` and
clicks emit `clickEvent` + `onClick` vs reusing `submitEvent` or an Angular-shaped `listenEvent` EventEmitter —
POLICY E8 maps outputs to callback props plus `node.emit(name, payload)`.

## Complexity

- Score: 9
- Justification: 54 checks in 6 slices and 6 one-way doors across the adapter/provider registry, the
  `RgxEventHandler`/`RgxTransactionHandler` pipeline with its context types, three composed hooks ported from three
  reference directives (repository, model, list), the session RAM adapter and faker rewrites, three removals and
  shared barrels/specs, with broad regression risk.

## Regression test

required: the updated `tests/unit/surface.spec.ts` and `tests/unit/services.spec.ts` and the unchanged
compatibility specs (`tests/unit/engine.spec.ts`, `tests/unit/validation.spec.ts`,
`tests/unit/rendering.spec.tsx`, `tests/unit/visibility.spec.tsx`,
`tests/unit/form-validation-parity.spec.tsx`, `tests/unit/components-behavior.spec.tsx`,
`tests/unit/crud-field-provider-sync.spec.tsx`) plus the R01 engine core and contract specs guard the existing
provider exports, legacy `RgxComponentDirective` repository resolution, engine tree/handler behaviour and form
wiring this row extends; check C53 keeps them green, and the new specs in S1-S5 guard the new and changed
contracts.

## Baseline gates

Recorded in `evidence/baseline-gates.md` at base commit `af9f512`: `npm run lint` exit 0, `npx tsc --noEmit -p
tsconfig.json` exit 0, `npm run test:all` exit 0 (177 suites, 2569 tests, 58.416 s), `npm run build:prod` exit 0,
`npm run test:lib` exit 0 (`test:lib OK — 13 esm, 12 cjs and 50 declared targets verified`), `npm run test:circular`
exit 0, `check-program.mjs` exit 0 (`ok: 34 rows, 357 for-angular sources, 25 contracts`). No gate was red before
the change.

## Tokens

planner: not available
implementer: not available

## Implementation report (S1 to S3)

**Scope delivered:** slices S1, S2 and S3 only; S4 to S6 remain for a later run.

**Code index:** no index - use the paths below. No Graphify index (`graphify-out/` absent) and no CodeGraph
index (`.codegraph/` absent) exist in this checkout.

### What was built

- **S1 - adapter registry, repository resolution and faker data (`8ed2981`):**
  - `src/lib/engine/providers.tsx`: module registry for adapter, flavour and transaction handler;
    `provideDecafDbAdapter` records the instance/flavour in the registry and window key and reuses
    `Adapter.current` on `/already registered/`; `getDbAdapter`, `getDbAdapterFlavour`;
    `RgxDbAdapterProvider` (`adapter`/`flavour` props, publishes on mount and clears on unmount);
    `useDbAdapterFlavour`; `provideDecafModelTransactionHandler`/`getTransactionHandlerClass`.
  - `src/lib/engine/helpers.ts`: `IRepositoryModelProps` (adds `modelName`, typed repository),
    `RepositoryAware`, `parsePkValue`, `getModelAndRepository` (model lookup, `injectRepository` via
    flavour, `Model.pk`, `Metadata.type` with `Model.pkProps` fallback, target key fill).
  - `src/lib/engine/decorators.ts`: `injectService` (model service / service / alias, nullish guard),
    `injectRepository`, `isModelLoader`; `Dynamic` removed.
  - `src/lib/engine/types.ts`: generic `DecafRepositoryAdapter` and `DecafRepository<M>`, `ModelLoader`.
  - `src/lib/engine/constants.ts`: `ErrorCodesTranslationKeys` (16 HTTP codes).
  - `src/lib/engine/SessionRamAdapter.ts`: reference contract with `for-react` default key, `session-ram`
    audit actor, `static storage` override, timestamp stamping, numeric sequence sync across reloads and
    corrupt/missing snapshot tolerance.
  - `src/lib/utils/DecafFakerRepository.ts`: static metadata-driven `generateData(model, limit, operation)`.
  - `src/lib/handlers/` sources were added in this commit because `providers.tsx` types
    `provideDecafModelTransactionHandler` against `RgxTransactionHandler` (see flagged decisions).
  - Specs: `tests/unit/engine/data/providers.spec.ts`, `session-ram-adapter.spec.ts`,
    `faker-repository.spec.ts`; `tests/unit/services.spec.ts` SessionRamAdapter block updated to the
    typed-context contract.
- **S2 - event handler base and transaction pipeline (`722b01d`):**
  - `src/lib/handlers/RgxEventHandler.ts` (extends `DecafEventHandler`, adapter from registry, scoped
    logging hooks, `from` returns `this`) and `RgxTransactionHandler.ts` (full reference pipeline over
    `IRgxNode`: `process`, `getTransactionContext`, `getWrapperRepository`, `read`, `finish`,
    `transactionBegin`/`End`, `buildTransactionModel`, `runTransaction`, CRUD helpers; injectable
    router/translate/toast). `helpers.ts` pkProps fallback and `update` missing-read upsert catch were
    refined in this commit.
  - Specs: `tests/unit/handlers/event-handler.spec.ts` and `transaction-handler.spec.ts`.
- **S3 - repository hook (`7953588`):**
  - `src/lib/hooks/useRgxRepository.ts`: repository hook with option defaults, lazy/identity-aware
    repository resolution, cached paginator by `limit:sortDirection`, filtered query page, condition
    builder, error-tolerant query, reads/deletes, idempotent repository observer with 100 ms debounce and
    unmount teardown, `initialize`/`refresh`.
  - Spec: `tests/unit/hooks/useRgxRepository.spec.tsx`.

**Data shape:** no persisted entity schema changed. `SessionRamAdapter` keeps the JSON snapshot
`Record<table, [id, record][]>` under `dbName` (default `for-react`). Hooks keep plain React state/refs.

**Files changed (S1 to S3):**

- `src/lib/engine/providers.tsx` (changed)
- `src/lib/engine/helpers.ts` (changed)
- `src/lib/engine/decorators.ts` (changed)
- `src/lib/engine/types.ts` (changed)
- `src/lib/engine/constants.ts` (changed)
- `src/lib/engine/SessionRamAdapter.ts` (changed)
- `src/lib/engine/RgxRepositoryDirective.ts` (changed: type casts after `DecafRepository` became generic)
- `src/lib/utils/DecafFakerRepository.ts` (changed)
- `src/lib/handlers/types.ts` (new)
- `src/lib/handlers/RgxEventHandler.ts` (new)
- `src/lib/handlers/RgxTransactionHandler.ts` (new)
- `src/lib/handlers/index.ts` (new)
- `src/lib/hooks/useRgxRepository.ts` (new)
- `tests/unit/engine/data/providers.spec.ts` (new)
- `tests/unit/engine/data/session-ram-adapter.spec.ts` (new)
- `tests/unit/engine/data/faker-repository.spec.ts` (new)
- `tests/unit/handlers/event-handler.spec.ts` (new)
- `tests/unit/handlers/transaction-handler.spec.ts` (new)
- `tests/unit/hooks/useRgxRepository.spec.tsx` (new)
- `tests/unit/services.spec.ts` (changed: SessionRamAdapter block)
- `workdocs/ai/specs/features/data-and-transactions/REPORT.md` (this report)

### Proofs run (S1 to S3 checks C1 to C31)

- `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/data/providers.spec.ts`
  -> PASS, 9 passed / 9 total (C1-C6 proof names present verbatim).
- `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/data/session-ram-adapter.spec.ts`
  -> PASS, 7 passed / 7 total (C9-C10).
- `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/data/faker-repository.spec.ts`
  -> PASS, 3 passed / 3 total (C7-C8).
- `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/handlers/event-handler.spec.ts`
  -> PASS, 5 passed / 5 total (C11-C13).
- `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/handlers/transaction-handler.spec.ts`
  -> PASS, 27 passed / 27 total (C11, C14-C24; the C20/C24 shared proof name is one test).
- `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/hooks/useRgxRepository.spec.tsx`
  -> PASS, 16 passed / 16 total (C25-C31).
- Affected gates: `npx tsc --noEmit -p tsconfig.json` exit 0; `npm run lint` exit 0.
- Affected legacy checks: `tests/unit/services.spec.ts` PASS (18 passed), `tests/unit/surface.spec.ts` PASS
  (9 passed), `tests/unit/engine/core` and `tests/unit/engine/contract` PASS (19 suites, 194 tests).

### Flagged decisions

- DECISION FLAGGED FOR REVIEW: the `src/lib/handlers/` sources (`types.ts`, `RgxEventHandler.ts`,
  `RgxTransactionHandler.ts`, `index.ts`) are committed in S1 while their specs are committed in S2 vs
  keeping S1 free of handler code — `providers.tsx` types `provideDecafModelTransactionHandler<T extends
  RgxTransactionHandler<Model>>` per door 1, so S1 would not compile/typecheck without the class; the slice
  boundary was kept in the commits by shipping the handler sources with the registry and their specs with
  S2.
- DECISION FLAGGED FOR REVIEW: `tests/unit/services.spec.ts`'s `SessionRamAdapter` block was updated in S1
  vs waiting for S6 — the legacy string-table path is replaced by door 2 in S1, and the branch must stay
  green at every commit; S6 still owns the `RgxRepositoryDirective` block and final surface/services update.
- DECISION FLAGGED FOR REVIEW: `SessionRamAdapter` registers the `session-ram` actor for `updatedBy` on both
  `onCreate` and `onUpdate` (priority 100) vs reference `onUpdate` only — with the installed core,
  RamAdapter's `onCreateUpdate` handler wrote the configured user on creation and C10 requires
  `session-ram` for both audit fields.
- DECISION FLAGGED FOR REVIEW: `getModelAndRepository` keeps a `Model.pkProps` fallback for `pkType` after
  `Metadata.type` (as in the reference helper) vs only `Metadata.type` + `"string"` — the wrapper
  `@uichild` read check (C19) mocks `Metadata.type` to `undefined` and still expects `Number`.
- DECISION FLAGGED FOR REVIEW: `RgxTransactionHandler` exposes injected services as `router`,
  `translations` and `toast` (not `translateService`) — `DecafEventHandler` already declares
  `translateService` with a different type, so the public field was renamed to keep the reference
  injection semantics without a type clash.
- DECISION FLAGGED FOR REVIEW: `RgxTransactionHandler.update` catches a failing `repository.read` and treats
  the record as missing (create) vs letting the read rejection bubble — AC22 requires upsert behaviour for
  an absent primary key, and core `Repository.read` rejects with NotFoundError.
- DECISION FLAGGED FOR REVIEW: `useRgxRepository` treats `options.model` as the initial model and resolves
  identity changes through `setModel(model)` (no render effect on the option reference) vs re-running
  resolution on every render when the option is an inline instance — inline instances are new objects each
  render and caused a resolve/render loop; components pass a stable model or call `setModel`.
- DECISION FLAGGED FOR REVIEW: `useRgxRepository.delete` maps array entries that are models through the
  model's pk and keeps primitive keys as-is vs mapping every entry through `item[pk]` — AC29 covers arrays
  of models or keys, and indexing a primitive produced `undefined` and dropped the keys.

## Implementation report (S4 to S6)

**Scope delivered:** slices S4 (`useRgxModel`), S5 (`useRgxList`) and S6 (removals, exports,
compatibility and full gates).

**Code index:** no index -> CodeGraph and Graphify absent in this checkout (`.codegraph/` and
`graphify-out/` missing); located symbols through the prompt's Code map, grep and the for-angular
reference sources at `dade7939`.

### What was built

- **S4 - model hook (`79d18ba`):**
  - `src/lib/hooks/useRgxModel.ts`: composes `useRgxRepository`; owns `errorMessage`,
    `activeOperation`, `currentOperation` (`operation || activeOperation`), `refreshing`,
    `notification`, `transactionHandler` (option instance, else provider class instantiated once
    per hook with the node host, else `RgxTransactionHandler`), `load`, `refresh(uid)`,
    `handleRead`, `handleEvent` (custom handler bound to `instance || node`, `SubmitEvent` to
    `submit(event, repository, true)`, other events through `node.emit("listenEvent", event)`) and
    `submit` (builds `IDcfTransactionContext` and delegates to the handler pipeline). A detached
    `RgxRenderNode`/`RgxRenderSession` host is built lazily when no `node` option exists and its
    `listenEvent` output reaches `onListen`.
  - Spec: `tests/unit/hooks/useRgxModel.spec.tsx` (C32-C37).
- **S5 - list hook (`3dbcd65`):**
  - `src/lib/hooks/useRgxList.ts`: composes `useRgxRepository`; derives item metadata through
    `RgxRenderingEngine.toItemDefinition`, owns paged/infinite state, `getFromModel` /
    `getFromRequest`, `parseResult`, `mapResults` (object/function mappers and awaited
    `valueParserFn` with raw-value fallback and one warning per failure), `getMoreData`,
    `parseConditions` (pk-or-index chain and structured filters with number/date coercion),
    observation routing (`handleObserveEvent` / own observer registration and 100 ms debounce),
    create/update/delete reactions, search/filter/clear/paginate, 100 ms debounced clicks,
    refresh events (suppressed for modal children), item tracking and search display; live
    `source` subscription with unmount unsubscribe and state reset.
  - Spec: `tests/unit/hooks/useRgxList.spec.tsx` (C38-C50).
- **S6 - removals, exports, compatibility and gates (`3c681b0`):**
  - Deleted `src/lib/engine/RgxRepositoryDirective.ts` and `src/lib/engine/overrides.ts`
    (`DecafAxiosHttpAdapter`); `Dynamic` was already gone from `engine/decorators.ts` in S1.
  - `src/lib/hooks/index.ts` exports the three hooks; `src/lib/engine/index.ts` drops the two
    removed barrels; `src/lib/public-apis.ts` exports `handlers/index.js`.
  - `tests/unit/engine/core/exports.spec.ts` updated with C51/C52; `tests/unit/surface.spec.ts`
    and `tests/unit/services.spec.ts` updated for the removed symbols; `ModelBuilder` and
    `AttributeBuilder` stay exported from the model-builder barrel.

**Data shape:** no persisted entity schema changed; hooks keep React refs/state and read-only
getters for list state.

**Files changed (S4 to S6):**

- `src/lib/hooks/useRgxModel.ts` (new)
- `src/lib/hooks/useRgxList.ts` (new)
- `src/lib/hooks/index.ts` (changed)
- `src/lib/engine/index.ts` (changed)
- `src/lib/engine/RgxRepositoryDirective.ts` (deleted)
- `src/lib/engine/overrides.ts` (deleted)
- `src/lib/public-apis.ts` (changed)
- `tests/unit/hooks/useRgxModel.spec.tsx` (new)
- `tests/unit/hooks/useRgxList.spec.tsx` (new)
- `tests/unit/engine/core/exports.spec.ts` (changed)
- `tests/unit/surface.spec.ts` (changed)
- `tests/unit/services.spec.ts` (changed)
- `workdocs/ai/specs/features/data-and-transactions/REPORT.md` (this report)

### Proofs run (final head, all C1 to C54)

- `NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/engine/data/providers.spec.ts`
  -> PASS, 9 passed / 9 total (C1-C6).
- `... tests/unit/engine/data/session-ram-adapter.spec.ts` -> PASS, 7 passed / 7 total (C9-C10).
- `... tests/unit/engine/data/faker-repository.spec.ts` -> PASS, 3 passed / 3 total (C7-C8).
- `... tests/unit/handlers/event-handler.spec.ts` -> PASS, 5 passed / 5 total (C11-C13).
- `... tests/unit/handlers/transaction-handler.spec.ts` -> PASS, 27 passed / 27 total (C11, C14-C24).
- `... tests/unit/hooks/useRgxRepository.spec.tsx` -> PASS, 16 passed / 16 total (C25-C31).
- `... tests/unit/hooks/useRgxModel.spec.tsx` -> PASS, 36 passed / 36 total (C32-C37).
- `... tests/unit/hooks/useRgxList.spec.tsx` -> PASS, 39 passed / 39 total (C38-C50).
- `... tests/unit/engine/core/exports.spec.ts tests/unit/surface.spec.ts tests/unit/services.spec.ts`
  -> PASS, 23 passed / 23 total (C51-C53).
- `... tests/unit/engine.spec.ts tests/unit/validation.spec.ts tests/unit/rendering.spec.tsx
  tests/unit/visibility.spec.tsx tests/unit/form-validation-parity.spec.tsx
  tests/unit/components-behavior.spec.tsx tests/unit/crud-field-provider-sync.spec.tsx`
  -> PASS, 66 passed / 66 total (C53).
- `... tests/unit/engine/core tests/unit/engine/contract` -> PASS, 19 suites, 197 tests (C53).
- Gates (C54): `npm run lint` exit 0; `npx tsc --noEmit -p tsconfig.json` exit 0;
  `npm run build:prod` exit 0; `npm run test:lib` exit 0
  (`test:lib OK — 13 esm, 12 cjs and 50 declared targets verified`); `npm run test:circular`
  exit 0 (`no circular dependency was found in your project`); `node
  workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` exit 0
  (`ok: 34 rows, 357 for-angular sources, 25 contracts`); `npm run test:all` exit 0
  (185 suites, 2705 tests, 62.538 s).

### Flagged decisions

- DECISION FLAGGED FOR REVIEW: `IRgxList` exposes three additive members needed by the checks —
  `item: KeyValue`, `refreshing: boolean` and computed getters for the mutable list state — vs the
  door 6 literal interface listing without `item`/`refreshing` — C38/C40/C42/C45/C50 assert item
  metadata, refreshing toggling and state resets that the door shape did not name; the extra
  members are additive and mirror the reference directive fields.
- DECISION FLAGGED FOR REVIEW: `useRgxList` registers its own repository observer (directly on the
  resolved repository) and routes observer payloads to its overridden `handleObserveEvent` vs
  reusing `useRgxRepository.observe()` — the composed repository hook keeps its own observer
  bound to its internal API, so observation events would not reach the list overrides; the list
  observer keeps the reference routing (CREATE/DELETE immediate, other actions debounced 100 ms)
  and detaches/unsubscribes on unmount.
- DECISION FLAGGED FOR REVIEW: `useRgxList.getFromModel` calls `page` through the returned hook
  object (`apiRef.current.page`) vs the internal repository hook — keeps the inherited method
  replaceable for callers/tests and matches the reference directive's `this.page` call.
- DECISION FLAGGED FOR REVIEW: `useRgxModel` keeps loaded `data` and `model` in its own React
  state and only delegates repository resolution to `useRgxRepository` vs mutating the composed
  hook's private state — the repository hook surface (door 4) has no data setter, and the
  reference model directive owns `_data` directly; submit context uses the model hook's current
  data.

## Fix round 1 (F1)

**Commit:** `01d3893` - fix(hooks): surface initialized data from the model and list hooks

- `useRgxModel.initialize`: runs the filter query against the resolved repository (same blank-id and
  `filter.eq(value)` rules as `useRgxRepository.initialize`) and writes the results into the hook's
  exposed `data`, then refreshes through the hook's own `refresh`.
- `useRgxList.initialize`: runs the same filter query, writes the results into the exposed `data`,
  calls the list's own `refresh()` so `items` follow, and keeps the query results on `data`.
- Specs: `initialize loads filtered data into the exposed data` (model-hook) and
  `initialize loads filtered data into the exposed data and refreshes items` (list-hook), both red
  before the fix and green after.

Proofs at fix head:
- probes `probe-model-initialize.spec.tsx` and `probe-list-initialize.spec.tsx` -> PASS, 3 tests;
  printed `MODEL_DATA_AFTER_INITIALIZE [{"id":3,"name":"three"}]`,
  `REPO_DATA_AFTER_INITIALIZE [{"id":3,"name":"three"}]`,
  `LIST_DATA_AFTER_INITIALIZE [{"id":3,"name":"three"}]`.
- `npm run lint` exit 0; `npx tsc --noEmit -p tsconfig.json` exit 0.
- `tests/unit/hooks/useRgxModel.spec.tsx` and `tests/unit/hooks/useRgxList.spec.tsx` PASS (77 tests);
  `tests/unit/hooks/useRgxRepository.spec.tsx` PASS (16 tests).
- `tests/unit/engine/core tests/unit/engine/contract` PASS (19 suites, 197 tests).
- legacy specs (`engine`, `validation`, `rendering`, `visibility`, `form-validation-parity`,
  `components-behavior`, `crud-field-provider-sync`) PASS (7 suites, 66 tests).
