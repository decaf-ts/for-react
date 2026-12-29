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
