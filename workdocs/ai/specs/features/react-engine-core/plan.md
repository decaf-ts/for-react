# React engine core

Row R01 of [the program roadmap](../for-react-new-pattern-program/roadmap.md). Rules: [POLICY.md](../for-react-new-pattern-program/POLICY.md).
Not approved yet: the `**Approved**:` line is written only with the owner's words, and `checks.md` comes after it.

## Problem

An application that renders a decorated model with for-react gets a different result from the same model in for-angular.
`@uihandlers`, `@uionrender` and `@uionclick` do nothing, because no code in for-react reads them. A model that has only
`@uilistmodel`, or only `@uimodel`, is not told apart, so every caller has to choose the component and the operation by hand. A
tag that nobody registered renders nothing and leaves one console warning. `RgxRenderingEngine.renderFieldDefinition` also
registers form controls and creates random ids while React renders, which React documents as impure: `StrictMode` calls render
functions twice in development.

The people who pay are the ones who write models: they learn the rules in for-angular and find that for-react does not follow
them. Every component row of the program needs these rules first. The evidence is the source: `RgxRenderingEngine.tsx`,
`ComponentRegistry.ts`, and the for-angular contract specs that have no equivalent in `tests/`.

When this ships, an application can ask the engine what a model supports and build its tree, and the tree obeys the for-angular
rules for selection, visibility, handlers and events. Existing screens keep working, because the old path stays until R13.

## Shape

This reuses `RenderingEngine.toFieldDefinition` of `@decaf-ts/ui-decorators`, the existing `RgxRenderingEngine` singleton and the
existing registry map. The rules that change an outcome run in `src/lib/engine` and `src/lib/shared`, plain TypeScript that Jest
reaches without a component; only the last step touches React.

1. `IRgxRenderRequest` (model, class, registered name or component) -> `RgxRenderingEngine` (exists) - `renderRequest` resolves the model and the operation
2. `RgxRenderingEngine` (exists) - reads support, tag and list item only through `decoration-readers` (door 1), then builds the definition with `toFieldDefinition`
3. `RenderTree` (door 2) - applies visibility, inherited globals and readonly, and creates one `RgxNode` (door 3) for each definition that stays
4. `RgxComponentRegistry` (exists) - gives each node its component and `kind`; a duplicate or unknown tag throws (door 4)
5. `callback-registry` (new) - turns the handler and event declarations of a node into callbacks
6. `useRenderTree` (new) - keeps the tree of a request and mounts the session in an effect; the session then runs the `render` hooks once
7. out: `RgxNodeView` (new) renders the component of a node with its props, its children and the `node` prop (door 5), and attaches the node to the session in an effect
8. `RgxNode` (door 3) - `emit` runs the callback of the node or passes the event to the session sink; `setInput` re-renders only that node

In for-angular a container component (layout, fieldset, wizard) creates its children later, from prepared definitions. Here the
children known from the model are nodes of the tree from the start, and a container that adds children while the screen is open
(a fieldset row, a wizard page) calls `renderNode` with the same session. Both follow the same rules.

```mermaid
flowchart TD
    A["IRgxRenderRequest (new)"] -->|1| B["RgxRenderingEngine (exists)"]
    B -->|2| C["decoration-readers (door 1)"]
    B -->|3| D["RenderTree (door 2)"]
    D -->|4| E["RgxComponentRegistry (exists)"]
    D -->|5| F["callback-registry (new)"]
    D -->|3| N["RgxNode (door 3)"]
    N -->|6| G["useRenderTree (new)"]
    G -->|7| H["RgxNodeView (new)"]
    H -->|8| N
```

**Changes underneath**

| Front | What changes |
| --- | --- |
| domain | "render" meant one pass that creates form state and elements. It now means: build a pure tree, then mount its session. `RgxModelRenderer`, `RgxComponentRenderer` and `RgxLayout` use the old pass until R13 |
| domain | new code registers through `registerComponent`, which refuses a second component for a tag. `RgxComponentRegistry.register` writes to the same map and keeps replacing silently until R16, because the charts, the cron entry and the demo call it today |
| stored data | nothing to migrate |
| readers | `RgxModelRenderer` (`render`), `RgxLayout` (`renderFieldDefinition`) and the demo screens built on them; criterion 30 covers them |

Data: none - the engine keeps its state in memory; no persisted entity is read or written.

```mermaid
stateDiagram-v2
    [*] --> Built : renderRequest
    Built --> Mounted : mount() in an effect
    Mounted --> Unmounted : cleanup of the effect
    Unmounted --> Mounted : StrictMode remount
    Built --> [*] : tree discarded, nothing to release
    Unmounted --> [*]
```

## Surface

None - no HTTP route. The exported TypeScript surface is in `Landing`.

## Landing

| One-way door | Literal shape | Alternative rejected |
| --- | --- | --- |
| 1. Decoration readers and engine statics | `RgxRenderingEngine.modelSupport(model): { form: boolean; list: boolean } \| undefined`, `.resolveOperation(model, operation?)`, `.getDecoratedOperation(model)`, `.modelNameOf(model)`, `.toItemDefinition(model): { tag, mapper } \| undefined`, `.resolveModelComponent(model, { explicitTag?, operation? })`, `.LIST_CONTAINER_TAG = 'ngx-decaf-list'`, `.FORM_FALLBACK_TAG = 'ngx-decaf-crud-form'`; the readers behind them live in `src/lib/engine/decoration-readers.ts` | Hooks that read `Metadata` inside each component: the decision would be repeated, which for-angular already had to undo |
| 2. Request, tree and session | `interface IRgxRenderRequest { id: string; source: { kind: 'model'; model: Model \| Constructor<Model> \| string } \| { kind: 'component'; component: string \| ComponentType; props?: KeyValue; children?: ReactFieldDefinition[] }; operation?: string; tag?: string \| ComponentType; handlers?: Record<string, HandlerLike>; globals?: KeyValue; sink?: (event: IRgxNodeEvent) => void }`; `renderRequest(request): { session: IRgxRenderSession; root?: IRgxNode }`; `renderNode(definition: ReactFieldDefinition, ctx: { session: IRgxRenderSession; parent?: IRgxNode }): IRgxNode \| undefined`; `session.mount(): () => void`, `session.attach(node): () => void`, `session.destroyed: boolean`, `session.nodes: readonly IRgxNode[]` (attached nodes only) | Return React elements directly from the engine: selection, visibility and handlers could only be tested by rendering, and side effects would stay in render |
| 3. Node handle | `interface IRgxNode<P = KeyValue> { id: string; tag: string; name?: string; kind: 'field' \| 'display'; session: IRgxRenderSession; children: readonly IRgxNode[]; props: Readonly<P>; events: CallbackRegistry; handlers: CallbackRegistry; element: Element \| null; ref(el: Element \| null): void; setInput(key: string, value: unknown): void; subscribe(listener: () => void): () => void; getSnapshot(): Readonly<P>; emit(output: string, event?: unknown): void; expose(api: Record<string, (...args: never[]) => unknown>): () => void; api: Readonly<Record<string, (...args: never[]) => unknown>>; handleClick?(event: unknown): Promise<unknown>; findElement(target: string \| IRgxNode): Element \| undefined; findComponent(name: string): IRgxNode \| undefined }` | An object with callable signals (`node.value()`, `node.value.set(x)`): it copies the for-angular syntax but needs a proxy per prop and still does not make a handler portable, because handlers import framework types (Q1) |
| 4. Registry | `RgxRenderingEngine.registerComponent(tag: string, component: ComponentType, options?: { kind?: 'field' \| 'display'; override?: boolean }): void` (default `kind: 'display'`), `RgxRenderingEngine.components(): IRgxComponentEntry[]`, `.components(tag): IRgxComponentEntry`. Tags stay `ngx-decaf-*` | Registration as a side effect of the import: the bundler may drop it, and importing one component would register it in every application |
| 5. What a component receives | `interface IRgxNodeProps { node?: IRgxNode; children?: ReactNode }` merged with the component's own props; the root DOM element takes `ref={node?.ref}` | A wrapper element per node, like the Angular host: it breaks grid and flex children and adds DOM that no style expects |

- Nothing else in this change is hard to reverse

## Criteria

Test components are small fixtures inside the specs, as in for-angular. "Contract <name>" is the for-angular file
`src/lib/engine/contract/<name>-contract.spec.ts`; its cases are ported to `tests/unit/engine/contract/<name>.spec.tsx`.

### S1: the engine answers what a model is (P1)

A caller knows the component, the operation and the list item of a model without reading decorators.

**Acceptance Criteria**

1. The engine SHALL return from `toFieldDefinition` the shape that contracts `ui-decorators`, `ui-decorators-fields`, `ui-decorators-modes` and `ui-decorators-child-instance` describe
   - a class with `@uilayout` over `@uimodel` → `tag` and `props` of the one applied last; a class with no ui decorator → throws `No ui definitions set for model`
2. WHEN `modelSupport` receives a class, an instance or a registered name THEN the engine SHALL return `{ form, list }`, where `form` is the presence of `@uimodel` and `list` the presence of `@uilistmodel`
   - an undecorated model → `{ form: false, list: false }`
3. IF the name is not registered or the value is a lazy loader THEN `modelSupport` SHALL return `undefined`
4. WHEN `resolveOperation` receives no operation THEN the engine SHALL return `create` for a model with `@uimodel` and no `@uilistmodel`, and `undefined` for every other model
   - an explicit operation → returned as it is
5. WHEN `toItemDefinition` receives a list model THEN the engine SHALL return the `@uilistmodel` tag and the `@uilistprop` mapper, and a change to the returned object SHALL NOT alter the next result
   - no declared item tag → `ngx-decaf-list-item` with an empty mapper
6. WHEN `resolveModelComponent` receives an explicit tag THEN the engine SHALL return that tag
7. WHEN there is no explicit tag THEN `resolveModelComponent` SHALL return the `@uimodel` tag for a CRUD operation, `ngx-decaf-list` for a list model without operation, and `ngx-decaf-crud-form` for a list-only model with a CRUD operation
   - a model with both decorations and `read` → the `@uimodel` tag; a model with neither → `undefined`

### S2: the registry refuses mistakes (P1)

**Acceptance Criteria**

8. IF a different component is registered under a tag in use without `override: true` THEN `registerComponent` SHALL throw `InternalError` `Component already registered under <tag>` and keep the first component
   - the same component under the same tag → no change and no error
9. IF `components(tag)` receives an unknown tag THEN the engine SHALL throw `InternalError` `No Component registered under <tag>`
10. WHEN `registerDefaultComponents()` runs twice THEN the second call SHALL change nothing and SHALL NOT throw
11. IF a request has an empty source, or no component can be resolved for it, THEN `renderRequest` SHALL throw `InternalError` and leave no mounted session

### S3: the tree obeys the model (P1)

**Acceptance Criteria**

12. WHEN a request carries `globals`, `handlers` and a model THEN the root props SHALL contain the class props overridden by the globals, and `handlers` with the request winning by key over `@uihandlers`
13. WHEN a child declares its own `operation`, `model` or `handlers` THEN its node SHALL keep them, and a missing `operation` SHALL come from the session
    - child declared `read` under a `create` root → `read`; child without operation → `create`
14. The tree SHALL copy the globals `locale`, `colorScheme` and `context`, and no other global, into the props of descendants, and a value the child declares SHALL win
15. IF a definition has `renderSatisfied: false`, or `props.visibility.hidden: true` without `includeHidden: true`, THEN the tree SHALL NOT create its node or any descendant
16. WHERE `includeHidden` is `true` the tree SHALL create a hidden field and its descendants, each marked hidden, and `RgxNodeView` SHALL put the `hidden` attribute on the outer element of that field
    - `includeHidden: true` on the field, on an ancestor, or in the request globals → created and hidden; on none → not created
17. WHILE the operation is `read` or `delete` every field node SHALL have `readonly: true`
18. WHILE the operation is `update` a field declared `@hideOn(OperationKeys.CREATE)` SHALL be a readonly node of type `text`, unless its `@uielement` declares `readonly: false`
19. WHEN `renderRequest` runs twice with the same request THEN both trees SHALL have the same node ids in the same order, `session.nodes` SHALL be empty until `RgxNodeView` mounts, and no handler, event, subscription or registry SHALL change because of the calls
20. WHEN a mounted container calls `renderNode` with its session and its own node as parent THEN the new node SHALL follow criteria 13 to 18, and SHALL be in `session.nodes` only WHILE its view is mounted
    - row added, then removed → `findComponent` finds it, then returns `undefined`
21. WHEN a `@uichild` property holds an array THEN the tree SHALL build the child from the linked model class, and its node SHALL receive the same array as `props._data` and, when an entry is a model, the `mapper` of `toItemDefinition` for it
    - the source model → its array is unchanged after `renderRequest`; an empty array → `_data` is that array and no `mapper` is set

### S4: handlers and events run (P1)

**Acceptance Criteria**

22. WHEN a handler is a class THEN the engine SHALL call its member named like the key, or `handle` when there is no such member, bound to the node
23. WHEN an event factory returns a class, or a promise of one, THEN the engine SHALL call the member named like the event; for any other result it SHALL call the original function
24. WHEN a session mounts THEN the `render` hook of each node that declares one SHALL run once as `(node, name, value)`, handlers before events and after every node of the same commit is attached, including under `StrictMode`
    - a node added after the mount → its own hook runs once; a hook that calls `findComponent('b')` for a sibling → finds it
    - `includeHidden` field with a `render` hook → not called; a child without handlers → the root hook is not called for it
25. WHEN a node emits an output that its own events or handlers declare THEN the engine SHALL call that callback as `(node, event, name)` and SHALL NOT pass the event to the sink
    - `changeEvent` also accepts the key `ChangeEvent`; no other output does
26. WHEN a node emits an output nobody declares, or `submitEvent`, THEN the session sink SHALL receive `{ component, name, event }`
    - `submitEvent` with a `submitEvent` handler on the node → the sink still receives it, and the node callback is not called
27. WHEN a handler calls `node.findComponent('b')?.setInput('visibility', { hidden: true })` THEN node `b` SHALL be hidden, `{ hidden: false }` SHALL show it again, and its siblings SHALL NOT render again
28. IF an event or an async result arrives after the session was unmounted THEN the engine SHALL drop it; IF a hook or callback throws THEN the engine SHALL log the error and the tree SHALL stay rendered
29. WHERE a property declares `@uionclick` the node SHALL have `handleClick`, and WHEN the component calls it THEN the engine SHALL call the callback bound to the node as `(node, event, name, modelId, model)`, with `''` when there is no model id
    - no `@uionclick` → `handleClick` is `undefined` and the component runs its default click; a callback that rejects → the error is logged and the default does not run

### S5: React applications keep working (P1)

**Acceptance Criteria**

30. The specs `tests/unit/engine.spec.ts`, `tests/unit/visibility.spec.tsx`, `tests/unit/rendering.spec.tsx` and `tests/unit/surface.spec.ts` SHALL pass with no change to their assertions
31. WHEN `RgxNodeView` renders on the server with `renderToString` THEN it SHALL return the markup of the tree without reading `window` or `document`, and hydration SHALL report no mismatch
32. WHEN the model, operation, tag, handlers or globals of the request change THEN `useRenderTree` SHALL build a new tree and unmount the previous session; WHEN the parent renders again with equal values THEN it SHALL keep the same session
33. WHEN a component calls `node.expose({ focus })` in an effect THEN `node.findComponent(name)?.api.focus` SHALL be that function until the component unmounts

## Out of scope

| Excluded | Why |
| --- | --- |
| Form state, validation, and the rule that `read` and `delete` have no form | R03; `renderRequest` leaves the place for the store in the session |
| Loading a record, submit and transactions | R04 and R12 |
| `RgxRenderer` as a public component | R12 |
| Removing `renderFieldDefinition` and its callers | R13, when the CRUD components move |
| Route decorators, and the route case of contract `model-support` | R15 |
| Enabling and disabling the sibling's form control in contract `node-change-dispatch` | R03, with the form store |
| Default `render`-hook cases that load a record (contract `render-hook`) | R12 closes that file; this row proves the hook itself |
| `checks.md` for this row | spec-lean writes it after the owner approves this plan |

## Assumptions

| Assumption | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Test runner | Jest stays; for-angular Vitest cases are converted | 133 spec files, the coverage config and the CI workflow already use it | n |
| Location of specs | `tests/unit/engine/**` | Jest collects only `tests/`, and `src` is what the build compiles | n |
| Legacy readonly rule of criterion 18 (AD-024 of for-angular) | follow for-angular | for-angular is the reference (AD-002), although it differs from ui-decorators on purpose | n |
| Branch and commit prefix | `DECAF-895_newForReact`, `DECAF-895: ...` | the for-react history uses DECAF-895, and the sibling branches are named `<ticket>_newForAngular` | n |
| Same component registered twice | allowed, although for-angular throws | hot reload and a second call of `registerDefaultComponents` would break otherwise | n |
| Precondition | `npm run do-install` and the gates of POLICY.md run before the first change | the local `node_modules` is older than `package.json`, so no baseline exists | n |

**Open questions:**

- Q1 (`blocks`): node handle or signal-like object for handlers? Recommendation: node handle, door 3.
- Q2 (`blocks`): `Rgx` prefix without aliases, and tags kept as `ngx-decaf-*`? Recommendation: yes to both, door 4.

## Skills

- Implementer and reviewer: `spec-lean`, `typescript`, `context7-mcp` (React facts), for-angular `decaf-angular-renderer` (engine
  contract) and `decaf-angular-testing` (what a contract spec covers). Reviewer also: `code-reviewer`.
- No skill covers React or Jest; `vitest` has React testing references that apply to Testing Library.

## Sources

- for-angular `b618a724`: `src/lib/engine/NgxRenderingEngine.ts`, `src/lib/engine/uidecorators/{DecafComponent,readers}.ts`, `src/lib/shared/helpers.ts`, `src/lib/engine/contract/*.spec.ts` - defines the behaviour (AD-002)
- `/home/demerson/development/pdm/decaf/decaf-ts/for-angular/workdocs/ai/analisys/for-react-port-analysis.md` - earlier analysis; written before the November port, so its list of components is out of date
- React documentation, read through Context7 on 2026-12-28: `useSyncExternalStore` needs a cached immutable snapshot; `StrictMode` renders twice and repeats each effect setup and cleanup in development; `ref` is a normal prop in React 19
