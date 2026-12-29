# Renderer

**Approved**: 2026-12-29 - user: "Pronto, segue sem narrar. Só me diz X% de 100% feito, previsão, N horas. Commit puxa cada entrega." (team mode: plan review waived; verification is the team reviewer's)

Row R12 of [the program roadmap](../for-react-new-pattern-program/roadmap.md). Rules: [POLICY.md](../for-react-new-pattern-program/POLICY.md).
Checks: [checks.md](checks.md). Reference: for-angular `14b1b470` (`DECAF-26_newForAngular`; moved from `b618a724`;
the R12 reference paths are unchanged between the two commits - `evidence/reference-delta.md`).

## Problem

An application that uses `@decaf-ts/for-react` has no unified renderer: `src/lib/components/renderer/` does not exist and
`src/lib/hooks/useRgxRenderable.ts` does not exist. The tree holds only the legacy `RgxModelRenderer` and
`RgxComponentRenderer`, which render through the old engine path, cannot load a record by `modelId`, install no session
event sink and expose no `onListen` output. The two for-angular contract files `renderer-update-read` and `render-hook`
have no for-react counterpart. A consumer that renders a decorated model must pick the tag, operation and load path by
hand, and a nested container that wants to add a definition through its parent session has no renderer to call.

The people who pay are application authors and the rows that follow: R13 (CRUD field/form, section, fieldset, wizard,
file upload) and R15 (page, shell, routes) need a renderer that accepts model, tag and definition sources, refreshes the
record for READ/UPDATE/DELETE, owns a render session, and routes bubbled events to the model transaction pipeline and
the `listenEvent` output. The evidence is the absent folder and hook, the two for-angular contract files at `14b1b470`,
and the R01 engine core (`renderRequest`, `renderNode`, `useRenderTree`, `RgxNodeView`) that has no public renderer yet.

When this ships, an application renders a decorated model, a direct tag or a prepared definition through
`DecafRenderer` (`ngx-decaf-renderer`) or the headless `useRgxRenderable` hook, gets the loaded record for
READ/UPDATE/DELETE, shares a parent session for nested definitions, routes events to handlers, the transaction pipeline
and `onListen`, and the `renderer-update-read` and `render-hook` contract files are closed with fixture components.

## Shape

This reuses the R01 engine core (`RgxRenderingEngine.renderRequest`/`renderNode`, `RenderTree`, `RgxRenderSession`,
`useRenderTree`, `RgxNodeView`), the R04 `useRgxModel` hook and `RgxTransactionHandler` pipeline, the R06 component
pattern (`theme.ts`, README, story, spec, `mergeTheme`, `expectThemeOverrideRendered`) and the existing hooks barrel. The
rules that change an outcome - selection precedence, context merge, operation resolution, refresh key and cache, sink
normalization and session ownership - run in plain TypeScript and React hooks under `src/lib/hooks/` and
`src/lib/components/renderer/`, which Jest reaches without a browser; only the last hop renders through `RgxNodeView`.

1. renderer inputs (`model`, `modelName`, `tag`, `definition`, `children`, `operation`, `modelId`, `handlers`, `props`,
   `globals`, `parentForm`, `session`, `notification`, `transactionHandler`, `isModalChild`, `onListen`, `theme`,
   `className`, `locale`, `uid`, `content`) -> `useRgxRenderable` (door 1) - owns the host node, resolves context and
   operation, selects the source and decides which render path runs
2. `useRgxRenderable` (door 1) -> `useRgxModel` (exists) - owns repository, record loading, event routing and the
   transaction context with the host node as `instance`
3. `useRgxRenderable` (door 1) -> `RgxRenderingEngine` (exists) - `renderRequest` resolves the model source, explicit tag
   and component source and builds the pure tree; `renderNode` adds a definition node to a supplied parent session
4. `useRgxRenderable` (door 1) -> `useRenderTree` (exists) - owns and mounts the root session; a sink normalizes every
   bubbled output and routes it through `useRgxModel.handleEvent` to handlers, submit and `onListen`
5. `DecafRenderer` (door 2) -> `RgxNodeView` (exists, door 2) - renders the root node, projects `content` inside the
   rendered component and wraps the tree with the host element carrying `uid`, theme `base` and `className`
6. `DecafRenderer` and `useRgxRenderable` (door 2) -> `registerDefaultComponents`, `src/lib/components/index.ts`,
   `src/lib/hooks/index.ts`, `src/lib/public-apis.ts` (exists) - register `ngx-decaf-renderer` and export the component,
   hook and theme

```mermaid
flowchart TD
    A["renderer inputs (new)"] -->|1| B["useRgxRenderable (door 1)"]
    B -->|2| C["useRgxModel (exists)"]
    B -->|3| D["RgxRenderingEngine (exists)"]
    B -->|4| E["useRenderTree (exists)"]
    B -->|5| F["DecafRenderer (door 2)"]
    F -->|5| G["RgxNodeView (exists, door 2)"]
    F -->|6| H["registerDefaultComponents and barrels (exists)"]
    C -->|4| I["RgxTransactionHandler (exists)"]
```

**Changes underneath**

| Front | What changes |
| --- | --- |
| domain | "renderer" meant the legacy `RgxModelRenderer`/`RgxComponentRenderer` pair with no load-by-id refresh and no session sink; it now means `DecafRenderer`/`useRgxRenderable` owning source selection, record refresh, session ownership and event routing. The old pair stays until R13 rewrites the CRUD form and the modal/offcanvas callers |
| shared | `src/lib/engine/RgxNodeView.tsx` passes the optional `children` from `IRgxNodeProps` into the rendered component after its node children, so `DecafRenderer` can project `content` inside the rendered component; callers that pass no `children` render as before |
| stored data | nothing to migrate - the renderer keeps session/tree state in memory and reads records through the existing repository |
| readers | `src/lib/components/index.ts`, `src/lib/hooks/index.ts`, `src/lib/components/register-defaults.ts`, `tests/unit/surface.spec.ts`, `tests/unit/rendering.spec.tsx` read the new names and tag; the existing engine core/contract/hook specs stay green |

Data: none - the renderer reads records through the existing repository into memory; no persisted entity, schema,
storage key or repository record is changed.

```mermaid
stateDiagram-v2
    [*] --> Selecting : inputs supplied
    Selecting --> Loading : model source, READ/UPDATE/DELETE with modelId
    Selecting --> Building : component source, CREATE or definition
    Loading --> Building : load resolves (record or undefined)
    Building --> Mounted : useRenderTree + RgxNodeView attach
    Mounted --> Destroyed : unmount or request change
    Mounted --> Loading : refresh key changes
    Destroyed --> [*]
```

## Surface

None - no HTTP route. The exported TypeScript surface is in `Landing`.

## Landing

| One-way door | Literal shape | Alternative rejected |
| --- | --- | --- |
| 1. `useRgxRenderable` hook contract | `src/lib/hooks/useRgxRenderable.ts` exports `IRgxRenderableOptions extends IRgxModelOptions<Model>` (adds `tag?: string \| ComponentType`, `definition?: ReactFieldDefinition`, `children?: ReactFieldDefinition[]`, `props?: KeyValue`, `globals?: Record<string, unknown>`, `parentForm?: RgxFormParent \| RgxFormControl`, `session?: IRgxRenderSession`, `isModalChild?: boolean`, `id?: string`), `IRgxRenderable extends IRgxModel<Model>` (adds `host: IRgxNode`, `session?: IRgxRenderSession`, `root?: IRgxNode`, `renderModel?: Model`) and `useRgxRenderable(options?: IRgxRenderableOptions): IRgxRenderable`. Source selection: `useComponentSource = !model \|\| (!!tag && !requestedOperation)`, where `requestedOperation = operation \|\| undefined \?\? globals.operation`; a component source is `{ kind: "component", component: tag, props: context, children }`; a model source is `{ kind: "model", model: renderModel }` with `tag` as explicit override and `operation = RgxRenderingEngine.resolveOperation(model, requestedOperation)` for the model branch. Context: `{ ...globalSiblings, ...(wrappedProps \|\| itemValue \|\| {}), ...(itemValue ? { item: itemValue } : {}), ...(props ?? {}) }` where `globals` is split into `item`, `props` and siblings. Refresh: `shouldRefresh = !useComponentSource && !!model && [read, update, delete].includes(operation) && !!modelId`, `refreshKey = JSON.stringify([modelName, operation, String(modelId ?? "")])`; one `load(modelId)` per key through `useRgxModel.load`, the tree builds after the load resolves with `renderModel = loaded record` when the key matches and the original model otherwise; props/globals changes keep the cache for the same key. Definition: with `session` call `engine.renderNode(definition, { session: parent, parent? })` and take no ownership or sink; without `session` build an owned component-source request from `{ tag: definition.tag, props: definition.props, children: definition.children }`. Sink normalization: `{ component: event.component, isModalChild: session.globals?.isModalChild ?? isModalChild, ...payload, name: carriesEventName ? payload.name : event.name }` for object payloads, `carriesEventName = typeof payload.name === "string" && ["component","role","handler","handlers"].some(k => payload[k] !== undefined)`; the hook owns a stable host `RgxRenderNode`/session for `useRgxModel` so `submit`/`finish` writes `modelId` on `host`, and `host.emit("listenEvent", event)` reaches `onListen` | Put selection/refresh/session logic in `DecafRenderer` only (A-P1): no headless contract for R13/R15 and duplicates the directive replacement; or move renderer inputs/loading into `RgxRenderingEngine` (A-P3): engine core is pure and R01-owned |
| 2. `DecafRenderer` component, projection and registration | `src/lib/components/renderer/{DecafRenderer.tsx,theme.ts,README.md,DecafRenderer.stories.tsx}` plus `tests/unit/components/{renderer.spec.tsx,renderer-contract.spec.tsx}`; `DecafRendererProps` keeps the for-angular input names (`model`, `modelName`, `tag`, `definition`, `children: ReactFieldDefinition[]`, `operation`, `modelId`, `handlers`, `props`, `globals`, `parentForm`, `session`, `notification`, `transactionHandler`, `isModalChild`, `theme`, `className`, `locale`, `uid`) plus `content?: ReactNode` (one named ReactNode prop for the projected region, E11) and `onListen?: (event: unknown) => void` (E8: `on` + `listen` without `Event`); the function component takes no `forwardRef`; it renders a host `<div id={uid} className={\`${resolvedTheme.base} ${className}\`.trim()}>` around `<RgxNodeView node={root}>{content}</RgxNodeView>` and nothing when the hook has no `root`; `theme.ts` exports `IRendererTheme { readonly base: string }` and `rendererTheme = { base: "" } as const satisfies IRendererTheme` with only `import type`; `RgxNodeView` renders optional `children` from `IRgxNodeProps` inside the resolved component after node children; `registerDefaultComponents` registers `ngx-decaf-renderer` to `DecafRenderer`; barrels export `DecafRenderer`, `rendererTheme`, `IRendererTheme` and `useRgxRenderable`; stories cover Default, Component type source, Projected content, Model source CREATE/READ/UPDATE/DELETE, Explicit tag override, Event bubbling and Dark mode | Render `content` beside the tree outside the rendered component (B-P1): the for-angular projection case cannot pass and nested definition `session` sharing is lost; clone or wrap the resolved component to inject content (B-P3): new engine API and wrapper for one slot; or rename the structural `children` input to free React `children` (breaks C6 for-angular input name) |

- Nothing else in this change is hard to reverse (the hook, component, fixture tests and additive `RgxNodeView`
  prop are plain source and tests; theme constants are data).

## Criteria

Test components are small fixtures in `tests/unit/engine/support/renderer-fixtures.tsx`, as in for-angular and R01-R11.
"Contract <name>" is the for-angular file `src/lib/engine/contract/<name>-contract.spec.ts`; its cases are ported to
`tests/unit/engine/contract/<name>.spec.tsx`. Test names in `checks.md` are the names the specs must use.

### S1: hook API, sources and selection (P1)

The hook accepts the renderer inputs, selects the source and builds the props the engine expects.

**Acceptance Criteria**

1. The `src/lib/hooks/useRgxRenderable.ts` module SHALL export `useRgxRenderable`, `IRgxRenderableOptions` and
   `IRgxRenderable` with the door 1 shapes, and `IRgxRenderable` SHALL expose `host`, `session`, `root`, `renderModel`
   plus every `IRgxModel` field (`errorMessage`, `modelId`, `repository`, `refreshing`, `load`, `refresh`,
   `handleEvent`, `submit`).
2. WHEN a lone `tag` is supplied THEN the hook SHALL select a component source with that tag, the merged context as
   props and the `children` prop as its child definitions, so `root.tag` is that tag and `root.children` follows
   `children`.
3. WHEN a `model` source is selected THEN the hook SHALL resolve the operation through
   `RgxRenderingEngine.resolveOperation(model, requestedOperation)`: no operation and a form-only model resolves to
   `create`; no operation and a list model keeps `undefined`; an explicit operation is returned unchanged.
4. WHEN `model` and `tag` are both supplied THEN the hook SHALL select the component source when no operation is
   present (explicit `operation` or `globals.operation`), the model source with `tag` as the explicit component override
   when an operation is present, and the explicit `operation` SHALL win over `globals.operation`.
5. WHEN the context is built THEN `props` SHALL win over `globals.item`, the wrapped `globals.props`/`globals.item` and
   sibling globals in that order, and the root node props SHALL follow class props < globals < props.
6. WHEN a model source is rendered THEN the root node `model` prop SHALL equal the rendered model instance unless the
   caller supplied `model` in `props` or `globals`; WHEN a component source is rendered THEN a caller `model` prop
   SHALL stay unchanged.
7. WHEN `definition` is supplied THEN the hook SHALL skip selection and loading: with a parent `session` it SHALL build
   the node through `RgxRenderingEngine.renderNode(definition, { session: parent, parent? })`, create no session and
   overwrite no sink; without `session` it SHALL build an owned request from `{ tag: definition.tag, props:
   definition.props, children: definition.children }`.
8. WHEN neither `model`, `tag` nor `definition` is supplied THEN the hook SHALL return `root` undefined and
   `DecafRenderer` SHALL render no element.

### S2: record refresh and errors (P1)

A model source loads its record once per refresh key, renders the loaded record and reports a missing record.

**Acceptance Criteria**

9. WHEN the selected model source has operation `read`, `update` or `delete` and a non-blank `modelId` THEN the hook SHALL call `load(modelId)` once per refresh key `JSON.stringify([modelName, operation, String(modelId)])`, SHALL return `root` undefined until that load resolves, and SHALL build the tree with the loaded record as `renderModel`.
10. WHEN `props` or `globals` change while the refresh key is unchanged THEN the hook SHALL keep the loaded record and
    SHALL NOT call `load` or `repository.read` again; WHEN `modelName`, `operation` or `modelId` change THEN the hook
    SHALL call `load` once for the new key.
11. WHEN the load returns no record or the id is blank THEN the hook SHALL set `errorMessage` to `errors.not_found`,
    SHALL render the original model and SHALL NOT render a previously loaded record.
12. WHEN the operation is `create`, a non-CRUD operation or `modelId` is blank THEN the hook SHALL not call `load`;
    CREATE SHALL render the supplied model instance, and swapping to a new instance SHALL render the new instance.
13. WHILE a load is pending the hook SHALL expose `refreshing: true`, and after the load resolves or fails it SHALL
    expose `refreshing: false`.

### S3: events, host node and session ownership (P1)

Events reach handlers, submit and `onListen`; the root owns its session and a nested definition shares its parent's.

**Acceptance Criteria**

14. WHEN a node emits to the session sink THEN the hook SHALL normalize the event to
    `{ component: event.component, isModalChild: session.globals?.isModalChild ?? isModalChild, ...payload, name:
    carriesEventName ? payload.name : event.name }` for object payloads, where `carriesEventName` is true only when
    `payload.name` is a string and the payload carries one of `component`, `role`, `handler` or `handlers`; a declared
    or custom handler SHALL run through `useRgxModel.handleEvent`, `SubmitEvent` SHALL run the transaction pipeline, and
    an unmatched event SHALL reach `onListen` once.
15. WHEN the request carries `handlers` THEN the request handler SHALL win per key over the model's `@uihandlers` and
    the other decorated handler keys SHALL stay.
16. WHEN a root renderer unmounts or its request inputs change THEN its owned session SHALL be destroyed once
    (`destroyed: true`) and the previous root SHALL unmount; under `StrictMode` the session SHALL stay alive
    (`destroyed: false`) and each `render` hook SHALL run once.
17. WHEN a definition renderer shares a parent `session` THEN its node SHALL attach to the parent session only while
    its view is mounted, and unmounting it SHALL leave the parent session with `destroyed: false` and the parent sink
    unchanged.
18. WHEN a submit succeeds THEN the hook `modelId` SHALL equal the persisted primary key and the host node props SHALL
    carry that id.

### S4: `DecafRenderer` component, projection, registration and stories (P1)

The component folder follows the R06 pattern, renders the hook root and projects content inside the rendered component.

**Acceptance Criteria**

19. The `src/lib/components/renderer/` folder SHALL contain `DecafRenderer.tsx`, `theme.ts`, `README.md` and
    `DecafRenderer.stories.tsx`; `DecafRenderer` SHALL be a function component with no `forwardRef`, and `theme.ts` SHALL
    have only `import type` lines, export `IRendererTheme { readonly base: string }` and `rendererTheme = { base: "" }`,
    deep-equal to the for-angular `theme.ts` at `14b1b470`.
20. WHEN `DecafRenderer` renders a root THEN it SHALL render a host element with `id={uid}` and
    `className={\`${resolvedTheme.base} ${className}\`.trim()}`, merge `theme` one level over `rendererTheme` through
    `mergeTheme` and render nothing when the hook has no `root`.
21. WHEN `DecafRenderer` receives `content` THEN the rendered component SHALL contain that content inside itself after
    its node children; a leaf fixture SHALL contain both its title and the projected content node.
22. WHEN a grandchild emits `itemClick` with payload `{ name: "item-click", data: { uid: "u1" }, component: "RendererSpecItemComponent" }` THEN `onListen` SHALL receive exactly one event with those `name`, `component` and `data` fields, and an event emitted after unmount SHALL reach no `onListen`.
23. WHEN `operation`, `props` or `globals` change after mount THEN `DecafRenderer` SHALL render the new tree, destroy
    the prior session and leave exactly one rendered root; changing `tag` SHALL render the new tag.
24. WHEN `registerDefaultComponents` runs THEN it SHALL register `ngx-decaf-renderer` to `DecafRenderer`;
    `src/lib/components/index.ts` SHALL export `DecafRenderer`, `rendererTheme` and `IRendererTheme`; `src/lib/hooks/index.ts`
    SHALL export `useRgxRenderable`; `tests/unit/surface.spec.ts` SHALL list `DecafRenderer`, `useRgxRenderable` and
    `rendererTheme`; and `tests/unit/rendering.spec.tsx` SHALL list `ngx-decaf-renderer`.
25. WHEN the renderer stories are built THEN `DecafRenderer.stories.tsx` SHALL contain stories Default, Component type
    source, Projected content, Model source, Model source READ, Model source UPDATE, Model source DELETE, Explicit tag
    override, Event bubbling and Dark mode; `README.md` SHALL document inputs, sources, refresh, session ownership,
    projection, event bubbling and theme; `npm run build-storybook` SHALL exit 0 and the visual check in light and dark
    at 375 px and 1280 px SHALL be recorded in `REPORT.md` with no committed screenshots (POLICY gates).
26. WHEN `DecafRenderer` renders under `StrictMode` and on the server without `window` THEN it SHALL render the
    component markup with no `window` read and no hydration mismatch on the client.

### S5: the two for-angular contracts closed with fixtures (P1)

Both contract files are ported against fixture components and pass all their cases.

**Acceptance Criteria**

27. WHEN `tests/unit/engine/contract/render-hook.spec.tsx` runs THEN it SHALL contain the 12 for-angular cases with
    fixture components - root `@uihandlers({ render })`, `handle` fallback, lazy and async `@uionrender`, child handler
    vs sibling, CREATE instance and registered name, READ, UPDATE, swapped CREATE instance, loaded record kept after
    props change, and missing READ id clears stale data with `errors.not_found` - and all 12 SHALL pass.
28. WHEN `tests/unit/engine/contract/renderer-update-read.spec.tsx` runs THEN the renderer SHALL load the record once, the fixture form SHALL submit an UPDATE through `node.emit("SubmitEvent", ...)`, the repository SHALL receive 1 `update` call with `repository.read` called 2 times total (the renderer load plus the core `Repository.updatePrefix` validation read, `applyUpdateValidation: true` by default; a handler existence read would raise the count to 3), and the hook `modelId` SHALL become the persisted id.
29. The fixture module `tests/unit/engine/support/renderer-fixtures.tsx` SHALL register fixture tags
    `ngx-decaf-fixture-plain`, `ngx-decaf-fixture-read`, `ngx-decaf-fixture-node`, `ngx-decaf-fixture-leaf`,
    `ngx-decaf-fixture-form`, `ngx-decaf-fixture-field` and `ngx-decaf-spec-item` and SHALL NOT override a production
    selector (`ngx-decaf-crud-form`, `ngx-decaf-crud-field`, `ngx-decaf-renderer`).

### S6: existing guards, regression and row gates (P1)

The updated guards and every row gate stay green.

**Acceptance Criteria**

30. WHEN the existing guard specs run THEN `tests/unit/engine/core/**`, `tests/unit/engine/contract/**` (the 11 existing files), `tests/unit/hooks/useRgxModel.spec.tsx`, `tests/unit/hooks/useRgxRepository.spec.tsx`, `tests/unit/rendering.spec.tsx`, `tests/unit/surface.spec.ts` and `tests/unit/engine/core/exports.spec.ts` SHALL pass, and the 11 existing contract files SHALL keep their assertions unchanged.
31. WHEN the five POLICY S2 specs run THEN `security-f2-html-sinks`, `security-f3-url-allowlist`, `barcode-sink-gate`, `fa1-empty-state-xss` and `fa2-svg-sanitizer` SHALL pass.
32. WHEN the row gates run THEN `npm run lint`, `npx tsc --noEmit -p tsconfig.json`, `npm run test:all`, `npm run build:prod && npm run test:lib`, `npm run test:circular`, `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` and `npm run build-storybook` SHALL each exit 0, and the new `tests/unit/components/renderer.spec.tsx`, `tests/unit/components/renderer-contract.spec.tsx`, `tests/unit/hooks/useRgxRenderable.spec.tsx`, `tests/unit/engine/contract/render-hook.spec.tsx` and `tests/unit/engine/contract/renderer-update-read.spec.tsx` SHALL pass.
33. WHEN the Storybook visual check runs THEN the renderer stories SHALL be opened in light and dark at 375 px and
    1280 px, the dark screenshot SHALL carry the `dcf-palette-dark` palette, and the result SHALL be recorded in
    `REPORT.md`.

## Out of scope

| Excluded | Why |
| --- | --- |
| Replacing `RgxComponentRenderer` and `RgxModelRenderer` in the modal, offcanvas, CRUD, dashboard, charts and demo callers | R13 owns the CRUD rewrite and removes the legacy renderer path; R12 adds the new renderer and leaves the old pair working |
| `DecafCrudForm`, `DecafCrudField`, section, fieldset, wizard, add properties, file upload | R13 owns the CRUD components; contracts are proven with fixture components |
| Removing `RgxRenderableComponentDirective`, the other legacy `Rgx*Directive` classes or `RgxFormService` | R13/R16 own the legacy removal |
| The CRUD form/field production selectors `ngx-decaf-crud-form` and `ngx-decaf-crud-field` changing owner | R13 rewrites those components; R12 fixtures use fixture tags and never override production selectors |
| Routes, pages, shell, guards or Ionic shell behaviour | R15 owns routes/page/shell; the renderer adds no Ionic element (POLICY I3 lists none for R12) |
| `src/diagrams/**` | Out of the program (AD-010, W8) |

## Assumptions

| Assumption | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Contract fixtures | Fixture components registered under their own fixture tags, shared in `tests/unit/engine/support/renderer-fixtures.tsx`; the fixture form submits through `node.emit("SubmitEvent", ...)` | The production CRUD components are R13-owned and currently legacy; the prompt says proven with fixture components; fixture tags avoid overriding production selectors | y |
| `renderer-update-read` read count | Repository.read is called 2 times total (the renderer load plus the core `Repository.updatePrefix` validation read), and repository.update is called 1 time; the transaction handler adds no existence read (which would make it 3) | `Repository.update` is wrapped with `updatePrefix` and `applyUpdateValidation` defaults to `true` in `@decaf-ts/core`, so it reads the old model (`Repository.updatePrefix` line 442); `RgxTransactionHandler.update` skips its own read because `ctx.current` carries the loaded record; the for-angular contract expects the same 2 for the same wrapper read (evidence/reference-delta.md) | y |
| Projection prop | `content?: ReactNode` on `DecafRenderer`, with `RgxNodeView` forwarding optional `children` inside the rendered component after node children | `children` is the for-angular structural definitions input and must keep its name (C6); E11 asks for one named ReactNode prop per projected region; the fixture leaf proves real projection inside the component | y |
| Output callback name | `onListen?: (event: unknown) => void` per POLICY E8 (`listenEvent` -> `on` + name without `Event`) | The renderer's for-angular output is `listenEvent`; `onListenEvent` remains the R09 modal-child bridge prop inside component fields, not the renderer output | y |
| Renderer host element | One host `<div>` carrying `id={uid}` and theme `base` + `className` around `RgxNodeView`, reflecting the Angular host element `<ngx-decaf-renderer>`; no wrapper per rendered node | R01 door 5 forbids a wrapper per node; the renderer itself is a host in for-angular and `expectThemeOverrideRendered` needs the theme `base` leaf in the DOM; default `base` is empty | y |
| Error surface | `useRgxRenderable` returns `errorMessage` (`errors.not_found`); `DecafRenderer` renders no error block of its own | for-angular renderer exposes `errorMessage` on the directive and its template has no error markup; the contract's missing-id case reads `errorMessage` from the hook host | y |
| Standard test runner | Jest stays the runner; for-angular Vitest cases are converted to `it` blocks with the same names and semantics | 267 Jest spec files and the existing CI use Jest; R01-R11 converted contract files the same way | y |
| Storybook visual verification | The renderer stories open in light and dark at 375 px and 1280 px; the check is recorded in `REPORT.md` without committed screenshots | POLICY gates say screenshots are not committed; AD-008 requires stories per component | y |
| Reference commit | Reference for this row is `14b1b470`; the R12 reference path delta from `b618a724` and `720db8f6` is empty | The branch is moving; the planner compared the R12 paths and updated `inventory.md` (`evidence/reference-delta.md`) | y |

**Open questions:** none - all decisions are covered by the owner decisions in `workdocs/ai/specs/STATE.md`, the POLICY
rules and the assumptions above.

## Differences from the source

- `renderer-update-read` matches for-angular exactly: `repository.read` is called 2 times total (the initial renderer load
  plus the core `Repository.updatePrefix` validation read; `applyUpdateValidation` defaults to `true` in `@decaf-ts/core`,
  and `Repository.update` is wrapped with `updatePrefix`). `RgxTransactionHandler.update` skips its own existence read
  because `ctx.current` carries the loaded record; if it added one the count would be 3. `repository.update` is called
  once. The corrected decision replaces the earlier planner premise that core `Repository.update` performs no read.
- `DecafRenderer` exposes `content?: ReactNode` for the projected region because `children` keeps the for-angular
  `RenderDefinition[]` input name (E11); `RgxNodeView` forwards that content inside the rendered component.
- `DecafRenderer` exposes `onListen` (E8 output mapping) and `useRgxRenderable` returns `errorMessage`/state instead of
  Angular signals; the renderer host element is a React `<div>` carrying `uid`, theme `base` and `className`.
- The contract specs use neutral fixture components and fixture tags instead of the production CRUD form/field until
  R13 (prompt: proven with fixture components).

## Sources

- [POLICY.md](../for-react-new-pattern-program/POLICY.md) - E1-E14, C1-C12, S1, S2, W2-W8, gates of every row
- [STATE.md](../../STATE.md) - AD-004, AD-005, AD-008, AD-009, AD-015 and the owner approval of remaining rows
- [roadmap.md](../for-react-new-pattern-program/roadmap.md) - row R12 (`renderer`) deliverables, removals and contracts
- [inventory.md](../for-react-new-pattern-program/inventory.md) - R12 rows (`DcfRendererComponent`, `DcfRenderableComponentDirective`) and the reference snapshot note updated to `14b1b470`
- for-angular `14b1b470`: `src/lib/components/renderer/` (component, template, spec, stories, theme, README, testing fixtures), `src/lib/directives/renderable-component/renderable-component.directive.ts` and spec, `src/lib/engine/contract/renderer-update-read-contract.spec.ts`, `src/lib/engine/contract/render-hook-contract.spec.ts`, `src/lib/directives/model/model.directive.ts`, `src/lib/directives/repository/repository.directive.ts`, `src/lib/directives/base/base.directive.ts`, `src/lib/engine/NgxRenderingEngine.ts`, `src/lib/handlers/NgxTransactionHandler.ts`
- `workdocs/ai/specs/features/react-engine-core/` - R01 engine core plan, checks, `RgxRenderingEngine`, `RenderTree`, `RgxNodeView`, `useRenderTree`
- `workdocs/ai/specs/.history/data-and-transactions/` - R04 `useRgxModel`, `RgxTransactionHandler` and hook specs
- `workdocs/ai/specs/.history/form-elements-pickers/` and `form-elements-text/` - spec, prompt, evidence and report style
- `workdocs/ai/skills/decaf-react-component/SKILL.md` - the repository component pattern
- `workdocs/ai/specs/features/renderer/evidence/` - `PLAN.md`, `PROPOSALS.md`, `baseline-gates.md`, `reference-delta.md`
- `/home/demerson/development/saaskit/utils/ai/skills/spec-lean/references/plan.md` and `checks.md` - spec schema

## Skills

Repository-local first: `workdocs/ai/skills/decaf-react-component/SKILL.md` (R06 folder layout, type-only `theme.ts`,
props/output mapping, accessibility, i18n, registration, README, story and spec rules). Every skill that suits the row,
collected from the global catalog and the for-angular reference skills:

- `decaf-react-component` - the React component pattern for `DecafRenderer` (folder, theme, README, story, spec).
- `spec-lean` - plan, checks, proofs and the slice discipline of this row.
- `typescript` - typed hook options/results, node handle, props interfaces, type-only theme module and barrels.
- `context7-mcp` - current React 19 `useSyncExternalStore`, refs, StrictMode/SSR and Testing Library facts before writing them.
- for-angular `decaf-angular-renderer` - engine contract, renderer component and renderable directive shape (reference; Angular syntax does not apply).
- for-angular `decaf-angular-component` - component folder layout, `theme.ts` contract, README and naming rules (reference).
- for-angular `decaf-angular-styling` - tokens, dark variant and no hard-coded values (reference; renderer theme has only the empty `base`).
- for-angular `decaf-angular-testing` - spec coverage against the reference cases (adapted to Jest/RTL).
- for-angular `decaf-angular-storybook` - story coverage rule and canonical story set (adapted to React CSF3).
- for-angular `decaf-code-smells` - smells to keep out of the new hook and component.
- `frontend-design` - craft and critique pass; the analog and the kit win over aesthetics.
- `accessibility-audit` - WCAG 2.2 AA checks for the renderer's rendered content and stories (no visual control of its own).
- `security-check` - HTML/URL sink review; the renderer adds no sink and keeps S1/S2 intact.
- `playwright-cli` and `playwright-tests` - the Storybook visual check.
- `vitest` - reference only; Jest stays the runner.
- `code-reviewer` - the reviewer's review method; not used by the implementer.

## Complexity

- Score: 7
- Justification: one React renderer component with theme, README, stories and component/contract specs, the
  `useRgxRenderable` hook (source selection, context, operation, record refresh, host node, sink routing and session
  ownership), two ported for-angular contract files with fixture components, an additive optional `children` pass-through
  in `RgxNodeView`, and the registration/barrel/surface updates; 2 one-way doors, 33 criteria and 19 changed files
  (18 source/spec plus the deliverable `REPORT.md`); behaviour-heavy engine integration with no data migration or new
  dependency.

## Regression test

required: the existing `tests/unit/engine/core/**`, the 11 existing `tests/unit/engine/contract/**` files,
`tests/unit/hooks/useRgxModel.spec.tsx`, `tests/unit/hooks/useRgxRepository.spec.tsx`, `tests/unit/surface.spec.ts`,
`tests/unit/rendering.spec.tsx`, `tests/unit/engine/core/exports.spec.ts`, `tests/unit/components/theme-contract.spec.tsx`
and `tests/unit/components/theme-parity.spec.ts` guard the engine core, the ported contracts, the hooks the renderer
composes and the component pattern this row extends; the POLICY S2 specs guard the sanitizer and URL sinks; the new
`tests/unit/hooks/useRgxRenderable.spec.tsx`, `tests/unit/components/renderer.spec.tsx`,
`tests/unit/components/renderer-contract.spec.tsx`, `tests/unit/engine/contract/render-hook.spec.tsx` and
`tests/unit/engine/contract/renderer-update-read.spec.tsx` guard the new hook, component, fixture contracts, session
ownership and registration; `npm run build:prod && npm run test:lib` and `npm run build-storybook` guard the emitted
package surface and the stories. `checks.md` C24-C26 are the added checks whose proofs are those existing guard specs.
