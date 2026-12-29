# Data and transactions checks

Build: `npm run lint`; `npx tsc --noEmit -p tsconfig.json`; `npm run build:prod`; `npm run test:lib`
Run providers: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/data/providers.spec.ts`
Run session-ram: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/data/session-ram-adapter.spec.ts`
Run faker: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/data/faker-repository.spec.ts`
Run event-handler: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/handlers/event-handler.spec.ts`
Run transaction-handler: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/handlers/transaction-handler.spec.ts`
Run repository-hook: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/hooks/useRgxRepository.spec.tsx`
Run model-hook: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/hooks/useRgxModel.spec.tsx`
Run list-hook: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/hooks/useRgxList.spec.tsx`
Run exports: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/core/exports.spec.ts`
Run surface: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/surface.spec.ts`
Run services: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/services.spec.ts`
Run legacy: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine.spec.ts tests/unit/validation.spec.ts tests/unit/rendering.spec.tsx tests/unit/visibility.spec.tsx tests/unit/form-validation-parity.spec.tsx tests/unit/components-behavior.spec.tsx tests/unit/crud-field-provider-sync.spec.tsx`
Run engine-core: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/core tests/unit/engine/contract`
Run circular: `npm run test:circular`
Run program: `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`
Run full: `npm run test:all`
Plan: `workdocs/ai/specs/features/data-and-transactions/plan.md`

54 checks in 6 slices · 6 one-way doors · 0 open, of which 0 block

The specs live at `tests/unit/engine/data/providers.spec.ts`, `tests/unit/engine/data/session-ram-adapter.spec.ts`,
`tests/unit/engine/data/faker-repository.spec.ts`, `tests/unit/handlers/event-handler.spec.ts`,
`tests/unit/handlers/transaction-handler.spec.ts`, `tests/unit/hooks/useRgxRepository.spec.tsx`,
`tests/unit/hooks/useRgxModel.spec.tsx` and `tests/unit/hooks/useRgxList.spec.tsx`, plus the updated
`tests/unit/engine/core/exports.spec.ts`, `tests/unit/surface.spec.ts` and `tests/unit/services.spec.ts`. Test names in
the proofs below are the names the specs use; the implementer keeps them as written.

## Checks

### S1 - adapter registry, repository resolution and faker data

**C1** - `provideDecafDbAdapter` registers the adapter instance and flavour, returns the instance and reuses `Adapter.current` on a duplicate registration (AC 1, AC 2)
Proof: run providers | ✓ registers the adapter and flavour and reuses the current adapter on duplicate registration

**C2** - `RgxDbAdapterProvider`, `useDbAdapterFlavour` and `getDbAdapterFlavour` expose the registered adapter and context flavour, falling back to the window key when nothing is registered (AC 3)
Proof: run providers | ✓ publishes the provider adapter and flavour to the registry and hook
Proof: run providers | ✓ falls back to the window flavour when no adapter is registered

**C3** - `provideDecafModelTransactionHandler` registers and clears the application handler class read by `getTransactionHandlerClass` (AC 4)
Proof: run providers | ✓ registers and clears the application transaction handler class

**C4** - `getModelAndRepository` resolves repository, model instance, model name, pk and pkType, fills the supplied target keys and returns `undefined` for an unregistered model (AC 5)
Proof: run providers | ✓ resolves the model repository metadata and fills the target
Proof: run providers | ✓ returns undefined for an unregistered model

**C5** - `parsePkValue` coerces number and bigint type names with `Number` and keeps other values (AC 6)
Proof: run providers | ✓ coerces numeric and bigint primary keys to numbers

**C6** - `injectService`, `injectRepository` and `isModelLoader` resolve model services, services and aliases, reject nullish keys and detect loaders (AC 7)
Proof: run providers | ✓ resolves model services services and aliases through injectService
Proof: run providers | ✓ resolves repositories rejects nullish keys and detects model loaders

**C7** - `DecafFakerRepository.generateData` builds model instances with uuid or sequential pks and type-aware and name-heuristic values (AC 8)
Proof: run faker | ✓ generates registered model records with type-aware values

**C8** - Faker generated properties follow `@generated` metadata and operation handlers and an unregistered model throws `InternalError` (AC 8)
Proof: run faker | ✓ fills generated properties and respects operation handlers
Proof: run faker | ✓ throws for an unregistered model

**C9** - `SessionRamAdapter` hydrates, writes through on create/update/delete, honours `static storage` with `localStorage` fallback, and treats missing or corrupt snapshots as empty storage (AC 9)
Proof: run session-ram | ✓ hydrates RAM storage from its localStorage snapshot on first access
Proof: run session-ram | ✓ writes a full snapshot after a successful mutation
Proof: run session-ram | ✓ reads and writes the store assigned to SessionRamAdapter.storage, and falls back to localStorage
Proof: run session-ram | ✓ hydrates a missing snapshot as empty RAM storage
Proof: run session-ram | ✓ hydrates a corrupt snapshot as empty storage

**C10** - `SessionRamAdapter` defaults the storage key to `for-react`, uses the `session-ram` audit actor, stamps `createdAt`/`updatedAt` and syncs numeric sequences across reloads (AC 10)
Proof: run session-ram | ✓ stamps createdAt and updatedAt and uses the session-ram audit actor
Proof: run session-ram | ✓ syncs generated numeric pks after explicit creates and storage reload

### S2 - event handler base and transaction pipeline

**C11** - The handlers module exports the handler classes and context types and the constants module exports `ErrorCodesTranslationKeys` for every HTTP code (AC 11)
Proof: run event-handler | ✓ exports the handler types and error code translation keys
Proof: run transaction-handler | ✓ maps every HTTP error code to its translation key

**C12** - `RgxEventHandler` extends `DecafEventHandler`, reads the registered adapter typed as `A` and throws the clear `InternalError` when none is registered (AC 12)
Proof: run event-handler | ✓ extends DecafEventHandler and holds typed adapter and event payloads
Proof: run event-handler | ✓ reads the registered adapter and throws a clear error when none was provided

**C13** - `RgxEventHandler.handle` logs through the scoped logger, every lifecycle method resolves `undefined` and `from` returns the same instance (AC 13)
Proof: run event-handler | ✓ logs custom events in handle and resolves the lifecycle hooks
Proof: run event-handler | ✓ returns the current fluent instance on from

**C14** - `RgxTransactionHandler.process` persists CREATE, UPDATE and DELETE and returns `{ success: true, aborted: false, model }` (AC 14)
Proof: run transaction-handler | ✓ persists create, update and delete and returns success outcomes

**C15** - Event handlers override same-named context hooks while other context hooks still run (AC 15)
Proof: run transaction-handler | ✓ lets event handlers override context hook keys while retaining other context hooks

**C16** - Before hooks receive the built payload, repository and model id bound to the node, transform or veto on `false`, and abort with a logged error on throw (AC 16)
Proof: run transaction-handler | ✓ runs the handler-owned before hook, supports model transforms, and logs and vetoes hook errors

**C17** - `buildTransactionModel` builds create, update, delete and array payloads, writes the node `modelId` once and fills relation-like pk fields (AC 17)
Proof: run transaction-handler | ✓ builds create, update, delete and array transaction models from captured state
Proof: run transaction-handler | ✓ fills relation-like keys from the captured model identifier

**C18** - After hooks replace the persisted result, and a `false` after hook keeps the persisted result successful (AC 18)
Proof: run transaction-handler | ✓ runs after hooks as handler-owned transformations
Proof: run transaction-handler | ✓ an afterCreate hook returning false still reports the persisted create as successful

**C19** - `read` reads direct records and wrapper children through the reflected type or `@uichild`, applies READ hooks, restores the direct pk and returns `undefined` on missing or failed reads (AC 19)
Proof: run transaction-handler | ✓ reads direct records, returns undefined for missing records, and applies READ hooks
Proof: run transaction-handler | ✓ restores only the direct read pk when it is initially empty
Proof: run transaction-handler | ✓ returns undefined when a direct repository read fails
Proof: run transaction-handler | ✓ reads wrapper children through the @uichild fallback when design:type is missing

**C20** - `getTransactionContext` prefers a supplied repository override, then the first wrapper property payload, and throws without a repository (AC 20)
Proof: run transaction-handler | ✓ uses a supplied repository override before the context repository
Proof: run transaction-handler | ✓ throws when no repository resolves for the model

**C21** - `finish` maps aborted, success and error outcomes, sets node `modelId`, redirects only when requested and not a modal child, translates operations, maps error codes, calls toast only when notifications are enabled and emits one modal-child outcome through `listenEvent` (AC 21)
Proof: run transaction-handler | ✓ maps known and unknown error codes and keeps un-coded error messages
Proof: run transaction-handler | ✓ updates modelId, redirects only when requested and not for modal children
Proof: run transaction-handler | ✓ shows success and error feedback only when notifications are enabled
Proof: run transaction-handler | ✓ returns an aborted outcome when a before hook vetoes and does not redirect
Proof: run transaction-handler | ✓ emits one successful modal-child outcome with the persisted record without re-entering its own handler
Proof: run transaction-handler | ✓ emits one modal cancel outcome with undefined data when a before hook vetoes

**C22** - `create`, `update` and `delete` persist single and array payloads, and `update` creates when the record is missing and updates when present (AC 22)
Proof: run transaction-handler | ✓ creates updates and deletes with single and array payloads
Proof: run transaction-handler | ✓ updates create a missing record and update an existing one

**C23** - Subclass contexts and finish outcomes are awaited, no-repository submits return the failure outcome, and the router, translate and toast services are injected (AC 23)
Proof: run transaction-handler | ✓ returns a custom finish outcome supplied by a transaction-handler subclass
Proof: run transaction-handler | ✓ awaits an asynchronous custom context repository and payload from a transaction-handler subclass
Proof: run transaction-handler | ✓ returns the existing failure outcome when no repository resolves
Proof: run transaction-handler | ✓ injects the router translate and toast services into the handler

**C24** - A repository override wins over the context repository and a custom submit handler runs bound to the node handle as its third argument (AC 24)
Proof: run transaction-handler | ✓ uses a supplied repository override before the context repository
Proof: run transaction-handler | ✓ lets a submit handler own persistence with the node handle as this and argument three

### S3 - repository hook

**C25** - `useRgxRepository` exports the hook, options and result with the door 4 members and defaults (AC 25)
Proof: run repository-hook | ✓ applies the repository option defaults

**C26** - The hook resolves the repository context and metadata from a model or name, keeps an explicit repository, and resolves a new repository when the model identity changes (AC 26)
Proof: run repository-hook | ✓ resolves the repository context and model metadata from the model
Proof: run repository-hook | ✓ keeps the explicitly assigned repository context untouched
Proof: run repository-hook | ✓ does not overwrite an explicit context when a model is set afterwards
Proof: run repository-hook | ✓ resolves a new repository when the model identity changes

**C27** - `page` returns normalized totals and bookmarks, reuses the paginator per limit/sort key, rebuilds it on a key change and reads filtered pages through the query API (AC 27)
Proof: run repository-hook | ✓ returns the requested page with normalized pagination markers
Proof: run repository-hook | ✓ reuses the paginator across pages so cursors keep their position
Proof: run repository-hook | ✓ rebuilds the paginator when limit or sort direction changes
Proof: run repository-hook | ✓ reads a filtered page through the query API without touching the cached paginator

**C28** - `buildCondition` uses the filter option or attribute, coerces numeric model ids and yields `dif(null)` without a repository or id (AC 28)
Proof: run repository-hook | ✓ builds conditions from filter filterBy pk and numeric model ids

**C29** - `read`, `delete`, `query`, `paginate` and `parsePkValue` follow the repository contract, `query` returns `[]` on failure and `paginate` uses the ordered paginator chain (AC 29)
Proof: run repository-hook | ✓ reads deletes and queries with error-tolerant fallbacks
Proof: run repository-hook | ✓ paginates with the ordered paginator chain
Proof: run repository-hook | ✓ coerces numeric and bigint primary key values

**C30** - `observe` registers one observer only after a repository exists, routes CREATE/DELETE immediately, debounces other actions by 100 ms and detaches on unmount (AC 30)
Proof: run repository-hook | ✓ starts observation after a repository exists and debounces non-create events
Proof: run repository-hook | ✓ registers its observer once and detaches it on unmount

**C31** - `initialize` queries with the filter or sets `data` to `[]` for a blank model id, and `refresh` sets the built model, the data and starts observation (AC 31)
Proof: run repository-hook | ✓ initializes from the filter and refreshes with a built model

### S4 - model hook

**C32** - `useRgxModel` exports the hook, options and result with the door 5 members and defaults, and `currentOperation` is `operation || activeOperation` (AC 32)
Proof: run model-hook | ✓ applies the model option defaults and resolves the current operation

**C33** - `load` returns a new instance for CREATE, resolves READ/UPDATE/DELETE records through the handler, reports `errors.not_found` for blank ids or missing records, clears stale data on failed reads and toggles `refreshing` (AC 33)
Proof: run model-hook | ✓ READ exposes the built record
Proof: run model-hook | ✓ READ falls back to the loaded record when the after-read hook returns false
Proof: run model-hook | ✓ READ returns undefined when the repository read rejects
Proof: run model-hook | ✓ UPDATE exposes the built record
Proof: run model-hook | ✓ DELETE exposes the built record
Proof: run model-hook | ✓ unresolvable modelId surfaces not-found without throwing
Proof: run model-hook | ✓ CREATE exposes a new empty instance
Proof: run model-hook | ✓ CREATE calls repository.create and returns success
Proof: run model-hook | ✓ UPDATE preserves nested readonly fields without a merge step
Proof: run model-hook | ✓ DELETE calls repository.delete and returns success
Proof: run model-hook | ✓ repository throw is caught and returned as a failed result

**C34** - `refresh` loads and sets the model, `handleRead` delegates to the transaction handler, and wrapper reads resolve the child repository (AC 34)
Proof: run model-hook | ✓ refresh loads the record and sets the model
Proof: run model-hook | ✓ delegates record reads to the configured transaction handler
Proof: run model-hook | ✓ afterRead transforms the exposed record
Proof: run model-hook | ✓ READ resolves the child record through its own repository
Proof: run model-hook | ✓ READ resolves the wrapper child from @uichild when reflected property type is missing

**C35** - `handleEvent` binds a handler with role to `instance || node`, routes `SubmitEvent` to `submit(event, repository, true)` and emits other events through `listenEvent` (AC 35)
Proof: run model-hook | ✓ binds a handler to the node handle when no instance is supplied
Proof: run model-hook | ✓ binds a handler and its component argument to the supplied instance
Proof: run model-hook | ✓ ignores the supplied instance for an unhandled non-submit event
Proof: run model-hook | ✓ persists a submit through the component when an instance is supplied
Proof: run model-hook | ✓ waits for a handler promise and propagates its resolved value

**C36** - `submit` selects the option instance, then the provider class instantiated per hook with the node host, then `RgxTransactionHandler`, builds the context fields and runs the pipeline hooks and error outcomes (AC 36)
Proof: run model-hook | ✓ a beforeCreate hook aborting the operation returns aborted without persisting
Proof: run model-hook | ✓ afterCreate transforms the persisted result before it is returned
Proof: run model-hook | ✓ an afterCreate hook returning false still reports the persisted create as successful
Proof: run model-hook | ✓ afterUpdate transforms the persisted result before it is returned
Proof: run model-hook | ✓ afterDelete fires after a successful delete
Proof: run model-hook | ✓ a mapped repository error code translates to its mapped key
Proof: run model-hook | ✓ an unmapped repository error code falls back to errors.generic
Proof: run model-hook | ✓ a repository error without a code surfaces its own message
Proof: run model-hook | ✓ submit routes a wrapper-model event through the child repository
Proof: run model-hook | ✓ uses a plain RgxTransactionHandler when no provider or input exists
Proof: run model-hook | ✓ instantiates the provided handler with the node as host and runs it on submit
Proof: run model-hook | ✓ lets the transactionHandler input override the application provider
Proof: run model-hook | ✓ constructs a distinct provided handler for each hook instance

**C37** - Without a `node` option the hook uses a detached node handle whose `emit("listenEvent", payload)` reaches `onListen` (AC 37)
Proof: run model-hook | ✓ uses a detached node handle when no node option is supplied

### S5 - list hook

**C38** - `useRgxList` exports the hook, options and result with the door 6 members and defaults (AC 38)
Proof: run list-hook | ✓ applies the list option defaults

**C39** - The hook starts with the default list state (AC 39)
Proof: run list-hook | ✓ starts with default list state

**C40** - List item metadata is derived from decorations, explicit mapper and item win, unregistered models are ignored and `effectiveOperations` narrows to READ without form support (AC 40)
Proof: run list-hook | ✓ derives list item metadata from decorations
Proof: run list-hook | ✓ keeps explicit mapper and item authoritative
Proof: run list-hook | ✓ ignores unregistered models without throwing
Proof: run list-hook | ✓ narrows effective operations for models without form support

**C41** - Result mapping applies object and function mappers and decoration value parsers, adds `pk`, `model` and `isModalChild`, falls back to raw values on parser failure and warns once (AC 41)
Proof: run list-hook | ✓ awaits a value parser with the hook property raw value and record
Proof: run list-hook | ✓ falls back to raw parser values and warns once for throws and rejections
Proof: run list-hook | ✓ keeps raw decoration-only records and the existing explicit mapper shape
Proof: run list-hook | ✓ prefers explicit parser over engine-derived parser for the same slot
Proof: run list-hook | ✓ runs each parser once per record and slot without rerunning on re-render
Proof: run list-hook | ✓ parses decoration-only rows on the first refresh fetch

**C42** - `refresh(force)` toggles `refreshing`, fetches, starts observation, emits the refresh event, advances the infinite cursor and resets `refreshing` (AC 42)
Proof: run list-hook | ✓ refresh toggles refreshing emits the refresh event and advances the infinite cursor

**C43** - `getFromModel` routes searches through `page(condition, sortBy)`, unfiltered reads through `page(currentPage)`, appends in INFINITE mode and sets `loadMoreData` false for partial or short filtered pages (AC 43)
Proof: run list-hook | ✓ fetches the first repository page and computes pagination
Proof: run list-hook | ✓ accumulates pages in INFINITE mode and stops at the last one
Proof: run list-hook | ✓ keeps INFINITE loading enabled while a filtered search still has pages left

**C44** - `getFromRequest` paginates, searches and filters preloaded data, tolerates type and case differences, slices search results to the page window and computes page windows without overlap (AC 44)
Proof: run list-hook | ✓ paginates and searches preloaded data without a repository
Proof: run list-hook | ✓ narrows preloaded rows through a structured filter query
Proof: run list-hook | ✓ matches structured filters on preloaded rows tolerating type and case differences
Proof: run list-hook | ✓ slices preloaded search results to the current page window
Proof: run list-hook | ✓ pages preloaded data by limit in INFINITE mode without overlapping windows

**C45** - `getMoreData` computes ceiling page counts, latches bookmark pagination and follows the live bookmark (AC 45)
Proof: run list-hook | ✓ latches bookmark pagination and follows the live cursor afterwards
Proof: run list-hook | ✓ starts with default list state

**C46** - `parseConditions` builds the pk-or-index chain for plain terms and maps structured filter conditions with numeric and date coercion (AC 46)
Proof: run list-hook | ✓ parses a raw term into an or-chain condition across pk and indexes
Proof: run list-hook | ✓ parses structured filter conditions with value coercion

**C47** - Observation events prepend creates, patch updates in place, remove deletes, reset search on an emptied list and route observer payloads from the post-fetch observer (AC 47)
Proof: run list-hook | ✓ prepends created records to the rendered items
Proof: run list-hook | ✓ patches updated records in place
Proof: run list-hook | ✓ removes deleted records and resets the search when the list empties
Proof: run list-hook | ✓ routes repository observation events to the in-memory handlers
Proof: run list-hook | ✓ registers its observer after the first fetch and routes observer payloads

**C48** - A live `source` wins over preloaded data and the repository, refreshes rendered rows and unsubscribes on unmount, and unmount resets the list state (AC 48)
Proof: run list-hook | ✓ uses the live source over custom data, refreshes rendered rows, and unsubscribes on unmount
Proof: run list-hook | ✓ resets list state on destruction

**C49** - Search, filter, clear and paginate follow the page-restore rules and delegate to `handleSearch` (AC 49)
Proof: run list-hook | ✓ filters through structured filter queries and restores the page on clear
Proof: run list-hook | ✓ loads the requested page through handlePaginate
Proof: run list-hook | ✓ routes handleFilter and clearSearch through handleSearch

**C50** - Clicks debounce by 100 ms, refresh events carry the items and skip modal children, item tracking uses uid or pk and structured search values render for display (AC 50)
Proof: run list-hook | ✓ emits debounced item clicks
Proof: run list-hook | ✓ emits refresh events with the rendered items
Proof: run list-hook | ✓ suppresses refresh events for modal children
Proof: run list-hook | ✓ tracks items by uid or primary key
Proof: run list-hook | ✓ renders structured search values for display

### S6 - removals, exports, compatibility and gates

**C51** - `RgxRepositoryDirective`, `Dynamic` and `DecafAxiosHttpAdapter` are removed while `ModelBuilder` and `AttributeBuilder` stay exported (AC 51)
Proof: run exports | ✓ removes the repository directive, Dynamic and the axios adapter from the package root
Proof: run exports | ✓ keeps the ModelBuilder and AttributeBuilder re-exports on the package root

**C52** - The package root exports the data hooks, handlers, helpers and providers of this row (AC 52)
Proof: run exports | ✓ exports the data and transaction hooks and handlers from the package root

**C53** - The updated surface and services specs and the unchanged compatibility, engine core and contract specs pass (AC 53)
Proof: run surface | PASS tests/unit/surface.spec.ts
Proof: run services | PASS tests/unit/services.spec.ts
Proof: run legacy | PASS tests/unit/engine.spec.ts
Proof: run legacy | PASS tests/unit/validation.spec.ts
Proof: run legacy | PASS tests/unit/rendering.spec.tsx
Proof: run legacy | PASS tests/unit/visibility.spec.tsx
Proof: run legacy | PASS tests/unit/form-validation-parity.spec.tsx
Proof: run legacy | PASS tests/unit/components-behavior.spec.tsx
Proof: run legacy | PASS tests/unit/crud-field-provider-sync.spec.tsx
Proof: run engine-core | PASS tests/unit/engine/core/exports.spec.ts
Proof: run engine-core | PASS tests/unit/engine/contract/node-change-dispatch.spec.tsx

**C54** - The gates lint, tsc, test:all, build:prod with test:lib, test:circular and check-program exit 0 (AC 54)
Proof: run circular | no circular dependency was found in your project
Proof: run program | ok: 34 rows, 357 for-angular sources, 25 contracts
Proof: run full | Tests: passed,

## Coverage

| Set (size) | Member -> proof | Unproven |
| --- | --- | --- |
| door 1, provider and helper exports (12) | `provideDecafDbAdapter` C1 · `getDbAdapter` C2 · `getDbAdapterFlavour` C2 · `RgxDbAdapterProvider` C2 · `useDbAdapterFlavour` C2 · `provideDecafModelTransactionHandler` C3 · `getTransactionHandlerClass` C3 · `getModelAndRepository` C4 · `parsePkValue` C5 · `injectService` C6 · `injectRepository` C6 · `isModelLoader` C6 | - |
| door 1, provider behaviours (6) | duplicate reuse C1 · context publish C2 · window fallback C2 · target fill C4 · unregistered undefined C4 · numeric/bigint coercion C5 | - |
| door 1, decorator injection (3) | model service C6 · service and alias C6 · repository and nullish guard C6 | - |
| door 2, SessionRamAdapter contract (8) | hydrate C9 · write-through create/update/delete C9 · storage override and fallback C9 · missing snapshot C9 · corrupt snapshot C9 · default key and audit actor C10 · timestamps C10 · sequence sync C10 | - |
| door 3, handler exports and context types (10) | `RgxEventHandler` C12 · `RgxTransactionHandler` C11 · `IRgxTransactionHandlerOptions` C11 · `IDcfTransactionContext` C11 · `IDcfResolvedTransactionContext` C11 · `IDcfTransactionFinishContext` C11 · `IDcfResolvedWrapperRepository` C11 · `IModelComponentSubmitEvent` C11 · `CrudEvent` C11 · `TransactionResponse` C11 | - |
| door 3, transaction pipeline steps (18) | `process` C14 · `getTransactionContext` C20 · `getWrapperRepository` C19 · `read` C19 · `finish` C21 · `transactionBegin` C16 · `transactionEnd` C18 · `buildTransactionModel` C17 · `runTransaction` C14 · `beforeCreate` C16 · `beforeUpdate` C16 · `afterCreate` C18 · `afterUpdate` C18 · `create` C22 · `update` C22 · `delete` C22 · `ErrorCodesTranslationKeys` C11 · service injection C23 | - |
| door 3, outcomes and node communication (8) | aborted C21 · success C14 · error code mapping C21 · un-coded message C21 · modelId update C21 · redirect C21 · toast notification C21 · `listenEvent` emission C11 | - |
| door 4, `useRgxRepository` options (18) | `node` C37 · `model` C26 · `modelName` C26 · `modelId` C28 · `repository` C26 · `filter` C28 · `filterBy` C28 · `start` C25 · `limit` C27 · `sortDirection` C27 · `sortBy` C27 · `indexes` C30 · `operations` C25 · `data` C31 · `onRefresh` C50 · `onClick` C50 · `onListen` C37 · `handlers` C36 | - |
| door 4, `useRgxRepository` result (19) | `repository` C26 · `model` C31 · `data` C31 · `queryResult` C29 · `modelId` C28 · `pk` C26 · `pkType` C26 · `indexes` C26 · `setModel` C26 · `initialize` C31 · `refresh` C31 · `observe` C30 · `buildCondition` C28 · `read` C29 · `delete` C29 · `query` C29 · `paginate` C29 · `page` C27 · `parsePkValue` C29 | - |
| door 5, `useRgxModel` members (15) | `operation` C32 · `transactionHandler` C36 · `errorMessage` C33 · `activeOperation` C32 · `currentOperation` C32 · `refreshing` C33 · `load` C33 · `refresh` C34 · `handleRead` C34 · `handleEvent` C35 · `submit` C36 · detached node C37 · handler precedence C36 · distinct handler instances C36 · context fields C36 | - |
| door 6, `useRgxList` members (24) | `item` C40 · `type` C43 · `loadMoreData` C45 · `customSource` C44 · `source` C48 · `data` C44 · `mapper` C41 · `items` C39 · `pages` C39 · `currentPage` C39 · `lastPage` C49 · `searching` C39 · `bookMarkPagination` C45 · `nextBookmark` C45 · `hasSearch` C39 · `effectiveOperations` C40 · `effectiveMapper` C40 · `parseConditions` C46 · `handleSearch` C49 · `handlePaginate` C49 · `handleClick` C50 · `refreshEventEmit` C50 · `trackItemFn` C50 · `parseSearchValue` C50 | - |
| removals and root exports (13) | `RgxRepositoryDirective` removed C51 · `Dynamic` removed C51 · `DecafAxiosHttpAdapter` removed C51 · `ModelBuilder` and `AttributeBuilder` kept C51 · `useRgxRepository` C52 · `useRgxModel` C52 · `useRgxList` C52 · `RgxEventHandler` C52 · `RgxTransactionHandler` C52 · `getDbAdapter` C52 · `provideDecafModelTransactionHandler` C52 · `injectService` and `injectRepository` C52 · `parsePkValue` C52 | - |
| compatibility specs (9) | surface C53 · services C53 · engine C53 · validation C53 · rendering C53 · visibility C53 · form-validation-parity C53 · components-behavior C53 · crud-field-provider-sync C53 | - |
| gates (7) | lint C54 · tsc C54 · test:all C54 · build:prod C54 · test:lib C54 · test:circular C54 · check-program C54 | - |

## Swept

- validation: C4, C28, C44, C46
- failure modes: C12, C16, C19, C23, C29, C41
- idempotency: C30, C50
- authorization: n/a - no route, role or access policy is added; route access arrives in R15
- concurrency: C30, C50
- data lifecycle: C9, C10, C47, C48
- dependency failure: C12, C29, C41
- state transitions: C21, C49
- observability: C13, C16, C21, C41

## Handoff

- **Settled mid-build:** none; the build completed at `616fa1c` (S1 to S6)
- **Dispatched:** none
- **Boundary:** none closed yet
- **Abandoned:** none
