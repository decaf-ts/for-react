# React engine core checks

Build: `npm run lint`; `npx tsc --noEmit -p tsconfig.json`; `npm run build:prod`; `npm run test:lib`
Run engine: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/core`
Run legacy: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine.spec.ts tests/unit/visibility.spec.tsx tests/unit/rendering.spec.tsx tests/unit/surface.spec.ts`
Run contract-ui-decorators: `NODE_ENV=test npx jest --watchman=false --verbose tests/unit/engine/contract/ui-decorators.spec.tsx`
Run contract-ui-decorators-fields: `NODE_ENV=test npx jest --watchman=false --verbose tests/unit/engine/contract/ui-decorators-fields.spec.tsx`
Run contract-ui-decorators-modes: `NODE_ENV=test npx jest --watchman=false --verbose tests/unit/engine/contract/ui-decorators-modes.spec.tsx`
Run contract-ui-decorators-child-instance: `NODE_ENV=test npx jest --watchman=false --verbose tests/unit/engine/contract/ui-decorators-child-instance.spec.tsx`
Run contract-engine-selection: `NODE_ENV=test npx jest --watchman=false --verbose tests/unit/engine/contract/engine-selection.spec.tsx`
Run contract-model-support: `NODE_ENV=test npx jest --watchman=false --verbose tests/unit/engine/contract/model-support.spec.tsx`
Run contract-operation-visibility: `NODE_ENV=test npx jest --watchman=false --verbose tests/unit/engine/contract/operation-visibility.spec.tsx`
Run contract-node-change-dispatch: `NODE_ENV=test npx jest --watchman=false --verbose tests/unit/engine/contract/node-change-dispatch.spec.tsx`
Run contract-base-directive-findelement: `NODE_ENV=test npx jest --watchman=false --verbose tests/unit/engine/contract/base-directive-findelement.spec.tsx`
Plan: `workdocs/ai/specs/features/react-engine-core/plan.md`

63 checks in 5 slices · 5 one-way doors · 0 open, of which 0 block

The specs of the `engine` run live in `tests/unit/engine/core/`. A `contract-*` proof reads the summary line of Jest, so a missing or
skipped case fails it; the Verifier compares each case with the for-angular file at `b618a724`. Two contract files leave a part to a
later row, as the plan says: `model-support` its route case (3 of 4 here) and `node-change-dispatch` the state of the form control.

## Checks

### S1 - the engine answers what a model is

**C1** - `toFieldDefinition` returns root, child, globals, visibility and list shapes as in for-angular: `ui-decorators.spec.tsx` has 20 cases, one for each ported case of the for-angular contract, and all pass (AC 1)
Proof: run contract-ui-decorators | Tests: 20 passed, 20 total

**C2** - Validators, field types, placement and `@uion*` become the same field props: `ui-decorators-fields.spec.tsx` has 10 cases, one for each ported case of the for-angular contract, and all pass (AC 1)
Proof: run contract-ui-decorators-fields | Tests: 10 passed, 10 total

**C3** - Stepped and table decorations produce the same props, and `@uiprop` with `@uielement` on one property is rejected: `ui-decorators-modes.spec.tsx` has 6 cases, one for each ported case of the for-angular contract, and all pass (AC 1)
Proof: run contract-ui-decorators-modes | Tests: 6 passed, 6 total

**C4** - Child instances and dotted `childOf` match, and a class with no ui decorator throws `No ui definitions set for model`: `ui-decorators-child-instance.spec.tsx` has 6 cases, one for each ported case of the for-angular contract, and all pass (AC 1)
Proof: run contract-ui-decorators-child-instance | Tests: 6 passed, 6 total

**C5** - Support, operation, item and component selection match for class, instance, registered name, unknown name and lazy loader: `engine-selection.spec.tsx` has 16 cases, one for each ported case of the for-angular contract, and all pass (AC 2-7)
Proof: run contract-engine-selection | Tests: 16 passed, 16 total

**C6** - Form and list decorations are independent, and a list-only model with a CRUD operation selects `ngx-decaf-crud-form`: `model-support.spec.tsx` has 3 cases, one for each ported case of the for-angular contract, and all pass (AC 2, 4, 7)
Proof: run contract-model-support | Tests: 3 passed, 3 total

**C7** - `modelNameOf` returns the same class name for a class, an instance and a string (door 1)
Proof: run engine | ✓ modelNameOf resolves a class, an instance and a string

**C8** - A model with `@uimodel` and `@uilistmodel` selects its `@uimodel` tag for `read`, and a model with neither selects `undefined` (AC 7)
Proof: run engine | ✓ selects the uimodel tag for read on a model with both decorations
Proof: run engine | ✓ selects nothing for a model with no decoration

**C9** - `LIST_CONTAINER_TAG` is `ngx-decaf-list` and `FORM_FALLBACK_TAG` is `ngx-decaf-crud-form` (AC 7)
Proof: run engine | ✓ keeps the for-angular container and fallback tags

### S2 - the registry refuses mistakes

**C10** - A different component under a used tag throws `InternalError` with `Component already registered under <tag>`, and `components(tag)` still returns the first one (AC 8)
Proof: run engine | ✓ rejects a second component for a tag and keeps the first

**C11** - The same component under the same tag neither throws nor adds an entry (AC 8)
Proof: run engine | ✓ accepts the same component twice

**C12** - `override: true` replaces the component of the tag (AC 8)
Proof: run engine | ✓ replaces a component with override

**C13** - `components("ngx-decaf-missing")` throws `InternalError` with `No Component registered under ngx-decaf-missing` (AC 9)
Proof: run engine | ✓ rejects an unknown tag

**C14** - `components()` returns every entry, and emptying the returned array changes no later result (door 4)
Proof: run engine | ✓ returns a snapshot of the registered components

**C15** - `kind` is `display` when omitted, and `field` reaches `node.kind` (door 4)
Proof: run engine | ✓ defaults kind to display and passes field to the node

**C16** - A second `registerDefaultComponents()` leaves the same tags and components and does not throw (AC 10)
Proof: run engine | ✓ registers the default components once

**C17** - `RgxComponentRegistry.register` still replaces silently, and `components(tag)` returns the replacement (Changes underneath)
Proof: run engine | ✓ keeps the legacy register behaviour on the same map

**C18** - An empty model, an empty component, an unregistered model name, a model with no resolvable component and an unregistered tag each throw `InternalError`, and no hook or sink runs (AC 11)
Proof: run engine | ✓ rejects a request that cannot be resolved

### S3 - the tree obeys the model

**C19** - A `component` source renders a tag or a component type with its props and children, and an explicit `tag` replaces the tag of a model (AC 6, door 2)
Proof: run engine | ✓ builds a tree from a component source
Proof: run engine | ✓ uses the explicit tag of the request

**C20** - A global `title` replaces the class prop `title` on the root, and a global `tag` does not change `node.tag` (AC 12)
Proof: run engine | ✓ lets globals override class props but not the tag

**C21** - A request handler replaces the `@uihandlers` entry of the same key, and the other decorated keys stay (AC 12)
Proof: run engine | ✓ merges request handlers over decorated handlers

**C22** - A child declared `read` under a `create` root stays `read`, and keeps its own model and handlers (AC 13)
Proof: run engine | ✓ keeps the operation, model and handlers a child declares

**C23** - A child without operation receives `create` from a `create` session (AC 13)
Proof: run engine | ✓ gives the session operation to a child without one

**C24** - A descendant receives `locale`, `colorScheme` and `context`, does not receive a global `title`, and keeps the `locale` it declares (AC 14)
Proof: run engine | ✓ copies only the context globals to descendants

**C25** - A node with `renderSatisfied: false`, and one with `visibility.hidden: true` without `includeHidden`, is absent together with its children (AC 15)
Proof: run engine | ✓ omits a denied node with its descendants
Proof: run engine | ✓ omits a hidden node with its descendants

**C26** - With `includeHidden: true` on the field, on an ancestor or in the globals, the hidden field and its children exist and are marked hidden (AC 16)
Proof: run engine | ✓ creates a hidden node when includeHidden is on the field
Proof: run engine | ✓ creates a hidden node when includeHidden is on an ancestor
Proof: run engine | ✓ creates a hidden node when includeHidden is in the globals

**C27** - The outer element of an included hidden field has the `hidden` attribute, and the outer element of its visible sibling does not (AC 16)
Proof: run engine | ✓ puts the hidden attribute on an included hidden field

**C28** - `create`, `read`, `update` and `delete` show, hide and lock the same fields, and `@hideOn(CREATE)` gives readonly text on `update`: `operation-visibility.spec.tsx` has 6 cases, one for each ported case of the for-angular contract, and all pass (AC 17, 18)
Proof: run contract-operation-visibility | Tests: 6 passed, 6 total

**C29** - A field with `@hideOn(CREATE)` and `readonly: false` in its `@uielement` is editable and keeps its declared type on `update` (AC 18)
Proof: run engine | ✓ keeps a field editable when it declares readonly false

**C30** - Two `renderRequest` calls with one request give the same node ids in the same order (AC 19)
Proof: run engine | ✓ gives the same node ids for the same request

**C31** - After two `renderRequest` calls no handler, event factory, hook or sink has run, the registry is the same, and `session.nodes` has 0 nodes until the view mounts (AC 19)
Proof: run engine | ✓ builds a tree without side effects

**C32** - A node made by `renderNode` inherits operation and context globals, is readonly in `read`, and is `undefined` when it is hidden without `includeHidden` (AC 20)
Proof: run engine | ✓ applies the tree rules to a node added later

**C33** - `findComponent` finds an added row while its view is mounted and returns `undefined` after it is removed (AC 20)
Proof: run engine | ✓ tracks an added node only while it is mounted

**C34** - An array `@uichild` with one model gives the child the same array as `props._data` and the `toItemDefinition` mapper, and the source model still holds its array (AC 21)
Proof: run engine | ✓ passes an array child as data with its mapper

**C35** - An empty array `@uichild` gives `_data` with that array and no `mapper` key (AC 21)
Proof: run engine | ✓ passes an empty array child without a mapper

### S4 - handlers and events run

**C36** - A handler class runs its member named like the key, or `handle` without one, and `this` is the node in both (AC 22)
Proof: run engine | ✓ runs the member of a handler class named like the key
Proof: run engine | ✓ falls back to handle in a handler class

**C37** - An event factory that returns a class, one that returns a promise of a class, and an inline function each end in one call with the hook arguments (AC 23)
Proof: run engine | ✓ resolves an event factory that returns a class
Proof: run engine | ✓ resolves an event factory that returns a promise of a class
Proof: run engine | ✓ calls an inline event function with the hook arguments

**C38** - Under `StrictMode` a `render` hook runs 1 time as `(node, name, value)`, and the handler hook runs before the event hook (AC 24)
Proof: run engine | ✓ runs each render hook once under StrictMode, handlers first

**C39** - A node added after the mount runs its own `render` hook 1 time, and the hooks of the other nodes do not run again (AC 24)
Proof: run engine | ✓ runs the render hook of a node added after the mount

**C40** - `findComponent("b")` inside the `render` hook of `a` returns the node `b` (AC 24)
Proof: run engine | ✓ finds a sibling from a render hook

**C41** - The `render` hook of an included hidden field runs 0 times, and the root hook runs 0 times for a child without handlers (AC 24)
Proof: run engine | ✓ skips the render hook of an included hidden field
Proof: run engine | ✓ does not run the root hook for a child

**C42** - A declared change callback hides and shows both siblings, an undeclared change reaches the sink, and `submitEvent` never reaches a node callback: `node-change-dispatch.spec.tsx` has 4 cases, one for each ported case of the for-angular contract, and all pass (AC 25, 26, 27)
Proof: run contract-node-change-dispatch | Tests: 4 passed, 4 total

**C43** - A `focusEvent` on a node that declares only `ChangeEvent` goes to the sink, and `changeEvent` on the same node does not (AC 25)
Proof: run engine | ✓ accepts the ChangeEvent key only for changeEvent

**C44** - The sink receives `{ component, name, event }`, where `component` is the tag of the node, `name` the output and `event` the same object that was emitted (AC 26)
Proof: run engine | ✓ sends an undeclared output to the sink with its source

**C45** - `setInput("visibility", { hidden: true })` on `b` hides `b`, `{ hidden: false }` shows it, and the render count of its sibling does not change (AC 27)
Proof: run engine | ✓ re-renders only the node whose input changes

**C46** - `getSnapshot()` returns the same object until `setInput` changes a value, and then each subscriber is notified 1 time (door 3)
Proof: run engine | ✓ keeps a stable snapshot until an input changes

**C47** - A leaf finds its own element and the element of a sibling by name: `base-directive-findelement.spec.tsx` has 1 cases, one for each ported case of the for-angular contract, and all pass (AC 24, door 3)
Proof: run contract-base-directive-findelement | Tests: 1 passed, 1 total

**C48** - `node.element` is the root DOM element while the component is mounted, with no wrapper element added, and `null` after it unmounts (door 5)
Proof: run engine | ✓ exposes the root element without a wrapper

**C49** - An `emit` after the unmount, and a factory promise that settles after it, call no callback and no sink (AC 28)
Proof: run engine | ✓ drops an event emitted after the unmount
Proof: run engine | ✓ drops an async callback that settles after the unmount

**C50** - A `render` hook that throws and a change callback that rejects are each logged 1 time, and the fields stay in the document (AC 28)
Proof: run engine | ✓ logs a failing hook and keeps the tree
Proof: run engine | ✓ logs a failing callback and keeps the tree

**C51** - `handleClick` calls the `@uionclick` callback bound to the node as `(node, event, name, modelId, model)`, with `""` when there is no model id (AC 29)
Proof: run engine | ✓ calls the click callback with the node and the model

**C52** - Without `@uionclick`, `handleClick` is `undefined` and a click runs the default of the component (AC 29)
Proof: run engine | ✓ leaves the default click when no callback is declared

**C53** - A click callback that rejects is logged 1 time, and the default click of the component does not run (AC 29)
Proof: run engine | ✓ logs a failing click callback without the default

**C54** - Two trees of one model on the same page keep separate nodes: an event of the first reaches only the sink of the first, and unmounting the first leaves the second working (AC 19, 26)
Proof: run engine | ✓ isolates two trees of the same model

### S5 - React applications keep working

**C55** - The four existing engine specs pass (AC 30)
Proof: run legacy | PASS tests/unit/engine.spec.ts
Proof: run legacy | PASS tests/unit/visibility.spec.tsx
Proof: run legacy | PASS tests/unit/rendering.spec.tsx
Proof: run legacy | PASS tests/unit/surface.spec.ts

**C56** - The four existing engine specs are byte for byte the ones of `9b91152` (AC 30)
Proof: `git diff --exit-code 9b91152 -- tests/unit/engine.spec.ts tests/unit/visibility.spec.tsx tests/unit/rendering.spec.tsx tests/unit/surface.spec.ts`

**C57** - In a Node environment where `window` and `document` are undefined, `renderToString` returns the labels of the visible fields (AC 31)
Proof: run engine | ✓ renders a tree on the server without window

**C58** - Hydrating that markup reports 0 recoverable errors and 0 console errors (AC 31)
Proof: run engine | ✓ hydrates the server markup without a mismatch

**C59** - A change of model, operation, tag, handlers or globals gives a new session, and the previous one has `destroyed: true` (AC 32)
Proof: run engine | ✓ builds a new tree when the model changes
Proof: run engine | ✓ builds a new tree when the operation changes
Proof: run engine | ✓ builds a new tree when the tag changes
Proof: run engine | ✓ builds a new tree when the handlers change
Proof: run engine | ✓ builds a new tree when the globals change

**C60** - A parent render with new `handlers` and `globals` objects of equal content keeps the same session and runs no hook again (AC 32)
Proof: run engine | ✓ keeps the session when the request is equal

**C61** - After the extra cleanup and setup of `StrictMode` the session has `destroyed: false` and a change event still reaches its callback (AC 24, door 2)
Proof: run engine | ✓ keeps the session alive after a StrictMode remount

**C62** - `findComponent(name).api.focus` is the function given to `expose` while the component is mounted, and `undefined` after it unmounts (AC 33)
Proof: run engine | ✓ exposes component methods until the unmount

**C63** - The package root exports `RgxRenderingEngine`, `RgxNodeView` and `useRenderTree` (doors 2 and 5)
Proof: run engine | ✓ exports the engine core from the package root

## Coverage

| Set (size) | Member -> proof | Unproven |
| --- | --- | --- |
| for-angular contracts closed by R01 (9) | `ui-decorators` C1 · `ui-decorators-fields` C2 · `ui-decorators-modes` C3 · `ui-decorators-child-instance` C4 · `engine-selection` C5 · `model-support` C6 · `operation-visibility` C28 · `node-change-dispatch` C42 · `base-directive-findelement` C47 | - |
| door 1, engine statics (8) | `modelSupport` C5 · `resolveOperation` C5 · `getDecoratedOperation` C5 · `modelNameOf` C7 · `toItemDefinition` C5 · `resolveModelComponent` C5 · `LIST_CONTAINER_TAG` C9 · `FORM_FALLBACK_TAG` C9 | - |
| door 2, request fields (7) | `id` C30 · `source` C19 · `operation` C23 · `tag` C19 · `handlers` C21 · `globals` C20 · `sink` C44 | - |
| door 2, tree and session (6) | `renderRequest` C31 · `renderNode` C32 · `mount` C61 · `attach` C33 · `destroyed` C59 · `nodes` C31 | - |
| door 3, node handle (20) | `id` C30 · `tag` C20 · `name` C38 · `kind` C15 · `session` C47 · `children` C25 · `props` C23 · `events` C37 · `handlers` C36 · `element` C48 · `ref` C48 · `setInput` C45 · `subscribe` C46 · `getSnapshot` C46 · `emit` C44 · `expose` C62 · `api` C62 · `handleClick` C51 · `findElement` C47 · `findComponent` C40 | - |
| door 4, registration (4) | `kind` C15 · `override` C12 · `components()` C14 · `components(tag)` C13 | - |
| door 5, component props (3) | `node` C51 · `children` C19 · `ref on the root element` C48 | - |
| CRUD operations, AC 17 and 18 (4) | `create` C28 · `read` C28 · `update` C28 · `delete` C28 | - |
| origins of includeHidden, AC 16 (3) | `field` C26 · `ancestor` C26 · `globals` C26 | - |
| context globals, AC 14 (3) | `locale` C24 · `colorScheme` C24 · `context` C24 | - |
| requests refused, AC 11 (5) | `empty model` C18 · `empty component` C18 · `unregistered model name` C18 · `no component resolved` C18 · `unregistered tag` C18 | - |
| results of an event factory, AC 23 (3) | `class` C37 · `promise of a class` C37 · `any other result` C37 | - |
| request changes, AC 32 (5) | `model` C59 · `operation` C59 · `tag` C59 · `handlers` C59 · `globals` C59 | - |
| session states (3) | `built` C31 · `mounted` C61 · `unmounted` C49 | - |
| existing engine specs, AC 30 (4) | `engine.spec.ts` C55 · `visibility.spec.tsx` C55 · `rendering.spec.tsx` C55 · `surface.spec.ts` C55 | - |

## Swept

- validation: C18, C10, C13
- failure modes: C50, C53
- idempotency: C16, C11, C30, C38
- authorization: n/a - the engine shows what the model declares and guards nothing; access rules arrive with the routes in R15
- concurrency: C54, C49
- data lifecycle: C34, C33, C62
- dependency failure: n/a - this row calls no service, network or storage
- state transitions: C61, C59, C49
- observability: C50, C53

## Handoff

- **Settled mid-build:** none; the build has not started
- **Before the build:** R00 (`AGENTS.md`) is still pending and comes first. Then `npm run do-install`, the gates of POLICY.md, and `validate_checks.py --execute`, which was not run here: the local `node_modules` has no `ts-jest` and no `vite`, so neither the `Build:` line nor any `Run` line could be tried. The proof lines follow the Jest verbose format and are confirmed on the first run
- **Derived here:** `component` in the sink event is the tag of the node (C44). for-angular sends the class name; a React function name changes when the bundle is minified
- **Dispatched:** none
- **Boundary:** S1 (C1-C9) closed at ca713b8; S2 (C10-C18) closed at this commit
- **Abandoned:** none
