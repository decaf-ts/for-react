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
