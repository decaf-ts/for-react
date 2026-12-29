# Fix proposals - R04 data-and-transactions

Three lenses, written before choosing one. No code here.

## P1 - minimal and local

- **Where it changes:** keep an Angular-shaped controller object per reference class (`RepositoryController`,
  `ModelController`, `ListController`) mirrored into the existing `RgxRepositoryDirective` name, and make the three
  hooks thin wrappers (`useRef(new Controller())`, `useState` tick to re-render). The transaction handler keeps a
  synthetic host object with Angular-like methods (`pk()`, `pkType.set`, `modelId.set`, `location.back()`,
  `translateService.translate`, `listenEvent.emit`) implemented by an in-hook adapter; `ctx.instance` is that host
  object instead of the node handle.
- **Blast radius:** smallest per file; `engine/providers.tsx`, `engine/helpers.ts`, `engine/decorators.ts`,
  `engine/SessionRamAdapter.ts`, `utils/DecafFakerRepository.ts`, new `handlers/` and `hooks/` files.
- **Pros:** fewest lines; the reference handler runs almost verbatim through the synthetic host.
- **Cons:** `ctx.instance` is not the node handle, contradicting POLICY E14 and AD-004; the Angular-like host
  re-implements signals (`.set`, `.setInput`), navigation, translation and toast inside a per-hook object; every
  later row (R12-R15) then consumes a controller shape the program explicitly replaces (E9); state changes
  survive React only through a re-render tick, not snapshot subscriptions.
- **Risk:** medium-high drift and a second pass over the handler and hooks in R12-R15.

## P2 - at the boundary

- **Where it changes:** three boundaries the roadmap and POLICY already name:
  - `engine/providers.tsx` + `engine/helpers.ts` + `engine/decorators.ts` are the adapter/provider boundary: one
    module registry (instance + flavour + window fallback), `getDbAdapter`/`getDbAdapterFlavour`,
    `provideDecafModelTransactionHandler`/`getTransactionHandlerClass`, `getModelAndRepository`/`parsePkValue` and
    the reference plain `injectService`/`injectRepository`/`isModelLoader`; `SessionRamAdapter` and
    `DecafFakerRepository` port their reference contracts.
  - `src/lib/handlers/` is the transaction boundary: `RgxEventHandler` extends `DecafEventHandler` and reads the
    adapter from the registry; `RgxTransactionHandler` keeps the reference pipeline (before/persist/after,
    wrapper resolution, error mapping, translation, toast, modal-child outcome) with `IDcfTransactionContext`
    whose `instance` is the plain `IRgxNode` handle (E14/AD-004). State writes go through
    `ctx.instance.setInput`, modal outcomes through `ctx.instance.emit("listenEvent", outcome)`, and the router,
    translate and toast services arrive as constructor options defaulting to the R02/R09 singletons.
  - `src/lib/hooks/useRgxRepository.ts`, `useRgxModel.ts` and `useRgxList.ts` are the directive boundary (E9):
    React hooks with option objects, plain state fields on the result, callback props + `node.emit` for outputs
    (E8), `RgxRenderingEngine.toItemDefinition` for list metadata and 100 ms debounce timers for observation
    refresh and item clicks.
- **Blast radius:** the R04 target files, `engine/types.ts` and `engine/interfaces.ts` (type additions), the
  barrels, three new hook files, new handler and data specs, and the updated `surface.spec.ts` /
  `services.spec.ts`.
- **Pros:** the hooks and handler match the reference contracts case by case, testable in Jest (handlers and
  adapters in plain TS, hooks with Testing Library and a node handle), and R12/R13/R14 consume them directly.
- **Cons:** touches R01-owned type files and the two shared specs; more lines than P1.
- **Risk:** low; the boundaries are the ones the roadmap and POLICY name.

## P3 - structural

- **Where it changes:** a store-driven data engine (`src/lib/engine/data/**`) with a session-owned normalized
  entity cache, action bus and middleware chain, where repository/model/list hooks are selectors over one store
  and the transaction pipeline is a pure function over that store; providers become React store providers;
  adapters publish events into the store.
- **Blast radius:** a new abstraction layer used by every later row.
- **Pros:** one cache and one event stream for all repository components; the list, model and renderer components
  could share invalidation.
- **Cons:** no consumer needs normalized caching or middleware; it introduces a pattern outside E7/E9/E13/E14
  that R12-R15 would have to learn; duplicates what the decaf repository and observer already own.
- **Risk:** medium; over-engineering and a second data layer beside the decaf repository.

## Rubric

Right boundary, blast radius, testability, smallest diff. P2 wins: the providers, handlers and hooks sit at the
boundaries the roadmap and POLICY already name, the transaction pipeline keeps the reference behaviour with the
node handle as `ctx.instance` (E14/AD-004) and injectable services (E13), and every rule is testable in Jest. P1
loses because its synthetic Angular host breaks E14/AD-004 and re-invents signals; P3 loses because no consumer
exists for its cache and middleware.
