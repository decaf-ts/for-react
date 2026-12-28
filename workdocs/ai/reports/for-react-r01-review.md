# for-react R01 review (independent verifier)

Branch `DECAF-895_newForReact`, HEAD `93de955`, diff range `0af7726..HEAD`.
Spec: `workdocs/ai/specs/features/react-engine-core/{plan,checks}.md`. Reference: `../for-angular` at `b618a724`.

## Proofs run

| Run | Result |
| --- | --- |
| `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/core tests/unit/engine/contract` | 17 suites passed, 139 tests passed, 0 failed |
| legacy specs (`engine.spec.ts`, `visibility.spec.tsx`, `rendering.spec.tsx`, `surface.spec.ts`) | 4 suites passed, 33 tests passed |
| `git diff --exit-code 9b91152 -- tests/unit/engine.spec.ts tests/unit/visibility.spec.tsx tests/unit/rendering.spec.tsx tests/unit/surface.spec.ts` | exit 0 |

Ported contracts (`ui-decorators`, `ui-decorators-fields`, `ui-decorators-modes`, `ui-decorators-child-instance`, `engine-selection`, `model-support`) are faithful copies of the for-angular files (engine swap and the excluded route case only). `node-change-dispatch` and `base-directive-findelement` match except for fixture changes noted in finding 11.

## Findings

1. **[major] A model request with a `ComponentType` explicit tag never receives its component.**
   `src/lib/engine/RgxRenderingEngine.tsx:510-518` (`renderRequest` model branch) passes `tagOverride`/`kindOverride` to `RenderTree.build` but never `componentOverride`; `resolveEntry` (`RgxRenderingEngine.tsx:607-626`) turns a non-string tag into `displayName ?? name ?? "component"`. Door 2 declares `tag?: string | ComponentType`.
   Failing scenario: `renderRequest({ id: "x", source: { kind: "model", model: new M() }, tag: MyComponent })` where `MyComponent` is not already registered under some tag -> `node.componentType` stays `undefined`, `RgxNodeView.tsx:35-40` looks up `MyComponent.name` in the registry and throws `No Component registered under MyComponent`. No check covers this request shape.
   Fix: when `resolvedTag`/`request.tag` is a non-string, pass it as `componentOverride` to `tree.build` (keep `tagOverride`/`kindOverride`), or return the component from `resolveEntry`; add a proof for a `ComponentType` tag on a model request.

2. **[minor] `useRenderTree` mutates the session sink during render and never clears it.**
   `src/lib/hooks/useRenderTree.ts:75-78` writes `session.sink = request.sink` in the render body only when `request.sink !== undefined`, and `requestsEqual` (`useRenderTree.ts:33-57`) does not compare `sink`.
   Failing scenario: parent rerenders with equal model/operation/handlers/globals but `sink` omitted -> the previous sink stays attached and keeps receiving events; an abandoned concurrent render can redirect events of the still-mounted tree to the discarded request's sink.
   Fix: keep the sink out of the render body: compare `sink` identity in `requestsEqual` or set `session.sink = request.sink` (including `undefined`) in a `useEffect` keyed on `request.sink`.

3. **[minor] `session.nodes` and `findComponent` report tree nodes before their views mount.**
   `src/lib/engine/render-tree.ts:152-156` (`mount()`) adds every `tracked` node to `attached` before any `RgxNodeView` effect runs. Door 2 says `session.nodes` holds attached nodes only; AC 19 says it stays empty until `RgxNodeView` mounts; AC 20 says a node belongs to `session.nodes` only while its view is mounted.
   Failing scenario: a host calling `useRenderTree` without rendering `RgxNodeView` (or a component that renders only some children) still sees every node in `session.nodes` and `findComponent(...)` after mount, and dropped views never leave the set.
   Fix: let the views' `attach` effects own `attached` (child effects run before the hook's mount effect, so AC 24 ordering holds) and have `mount()` only run hooks over `tracked`; or keep two sets (tracked session nodes vs view-attached nodes).

4. **[minor] SSR markup of an `includeHidden` hidden field omits the `hidden` attribute.**
   `src/lib/engine/RgxNodeView.tsx:28-33` sets/removes the `hidden` attribute only in a client effect.
   Failing scenario: `renderToString` of a tree with `visibility.hidden: true` and `includeHidden: true` returns markup without `hidden`; until hydration the field is visible, and with JS disabled it stays visible. C57/C58 do not exercise an included hidden field.
   Fix: render the attribute declaratively (e.g. pass `hidden: true` in the props the component maps to its root, agreeing with door 5) or state the SSR limitation in the plan and cover it in a server test.

5. **[minor] React 18 is allowed by the peer range but the new element wiring requires React 19.**
   `src/lib/engine/RgxNodeView.tsx:42` passes `ref: node.ref` inside the props spread; `package.json:248` declares `"react": ">=18.0.0"`. The plan notes `ref` is a normal prop only in React 19.
   Failing scenario: a React 18 consumer -> `props.ref` is undefined on function components, `node.element` stays `null`, so the `hidden` attribute and `findElement` silently fail and React warns.
   Fix: bump the peer range to `^19` (document the break) or attach the element through a mechanism that works on React 18.

6. **[minor] Legacy public render path now leaks the internal `hiddenOn` prop.**
   `src/lib/engine/RgxRenderingEngine.tsx:354-383` stamps `hiddenOn` on child `props` for every `toFieldDefinition` call, and the legacy `renderFieldDefinition` (`RgxRenderingEngine.tsx:731-751`) spreads `def.props` into component props without stripping it (only the new `render-tree.ts:597` deletes it).
   Failing scenario: an existing screen rendered via `render(model)`/`renderFieldDefinition` passes a new `hiddenOn` prop to every component for properties with `@hideOn(CREATE)`; a component forwarding unknown props to DOM gets a React unknown-prop warning or an attribute leak.
   Fix: delete `propsFromDef[HIDDEN_ON_KEY]` in `renderFieldDefinition` (or have the stamping only serve the new tree path and keep the legacy output identical to before).

7. **[minor] C26 test does not assert what the check claims for children.**
   `tests/unit/engine/core/tree.spec.tsx:386-457`: the check says the hidden field "and its children exist and are marked hidden", but none of the three cases creates a child under the hidden node nor asserts `includeHidden` on the created node.
   Failing scenario: a regression that omits descendants of an included hidden node, or fails to propagate `includeHidden`/hidden marking to them, keeps C26 green.
   Fix: give the hidden field a child in one case and assert the child exists with `props.visibility.hidden === true` and `props.includeHidden === true`.

8. **[minor] C51 test does not assert the `event` argument or a non-empty `modelId`.**
   `tests/unit/engine/core/dispatch.spec.tsx:749-770` asserts `args[0]`, `args[2]`, `args[3]` (`""`) and `args[4]`, never `args[1]`; the claim fixes `(node, event, name, modelId, model)`.
   Failing scenario: an engine passing `undefined` as `event` or a wrong `modelId` for a model that has one keeps C51 green.
   Fix: assert `args[1]` is the click event passed to `handleClick` and add a case with `props.modelId` set.

9. **[minor] C53 "default click does not run" cannot fail.**
   `tests/unit/engine/core/dispatch.spec.tsx:55-71` (`ClickField`) increments `defaultClicks` only in the `else` branch where `node.handleClick` is undefined, and `dispatch.spec.tsx:787-800` runs the rejecting-callback case where `handleClick` is defined. `expect(defaultClicks).toBe(0)` is therefore tautological.
   Failing scenario: an engine that, after a rejected click callback, falls back to the default click would still pass C53.
   Fix: make the fixture attempt its default after calling `node.handleClick` (or model the default as a fallback the engine could trigger) so the assertion can fail.

10. **[minor] C19 test does not prove the component-type children case.**
    `tests/unit/engine/core/tree.spec.tsx:231-258`: the check claims a component source renders a tag or component type "with its props and children"; the `LayoutFixture` component-type request has no children and nothing is rendered to the DOM.
    Failing scenario: a regression dropping children of a component-type source keeps C19 green.
    Fix: add a child to the component-type request and assert it in the tree, or render the component-type tree through `RgxNodeView`.

11. **[minor] Ported contract fixtures were changed needlessly by an extra `@uimodel`.**
    `tests/unit/engine/contract/operation-visibility.spec.tsx:61` and `tests/unit/engine/contract/base-directive-findelement.spec.tsx:39` add `@uimodel("ngx-decaf-layout", {})` above `@uilayout("ngx-decaf-layout", true, 1)`. `@uilayout` already calls `uimodel(tag, config)` internally (`@decaf-ts/ui-decorators` `model/decorators.cjs`), so `UIMODEL` metadata exists without it; applied last, `@uimodel(..., {})` replaces the layout `props` (flexMode/cols/rows/breakpoint) with `{}`, diverging from the for-angular fixtures.
    Failing scenario: the fixtures no longer match the reference contracts, and the test model loses its layout props; a React-19-only regression hidden behind the replace would not be caught.
    Fix: remove those two `@uimodel(...)` lines (assertions stay unchanged; selection still resolves through `@uilayout`).

12. **[minor] `handleClick` `modelId` fallback diverges from for-angular.**
    `src/lib/engine/render-tree.ts:463-469` falls back to `session.model.id` before `""`; for-angular (`NgxRenderingEngine.ts:1604`) passes `String(inputs['modelId'] ?? '')` only.
    Failing scenario: a model instance with an `id` property -> React passes its value where the reference passes `""`; a model whose primary key is not named `id` silently passes `""` anyway.
    Fix: use `props.modelId == null ? "" : String(props.modelId)`; introduce an explicit `modelId` request field in the row that owns it (R03/R12).

## Decisions flagged for review

### `workdocs/ai/reports/for-react-r01-run1.md`

| # | Decision | Judgement |
| --- | --- | --- |
| 1 | `RgxRenderingEngine` extends `RenderingEngine<FieldProperties, React.ReactNode>` | **Accept.** Matches for-angular's typing; `render` still returns `React.ReactNode`; legacy specs pass. |
| 2 | Added `HIDDEN_ON_KEY`, `getDecorators`, `definitionModel` and `@hideOn` stamping | **Accept.** Needed for C1's contract shape and the AD-024 legacy rule parity with for-angular; caveat in finding 6 (strip it from the legacy render path). |
| 3 | S2 minimal `renderRequest` and node handle | **Accept.** Completed by S3-S5; the final surface matches door 2/3. |
| 4 | Legacy `register` replaces silently and keeps the existing `kind`; `registerComponent` defaults `kind` to `display` | **Accept.** Matches the plan ("`register` writes to the same map and keeps replacing silently until R16") and C15/C17. |
| 5 | R00 `AGENTS.md` written from the roadmap row | **Accept.** No reference file exists; content matches the repository layout and gates. |

### `workdocs/ai/reports/for-react-r01-run2.md`

| # | Decision | Judgement |
| --- | --- | --- |
| 1 | Only gate context passed to `toFieldDefinition`; globals merged on root; only `locale`/`colorScheme`/`context` copied to descendants | **Accept.** Implemented by AC 14; for-angular leaks all globals through `toFieldDefinition`, which the plan explicitly tightens. |
| 2 | `toFieldDefinition(..., false)` and deterministic node ids | **Accept.** Required by AC 19; ids are stable and collision-suffixed. |
| 3 | Lazy `CallbackRegistry` | **Accept.** Keeps tree building free of handler/event side effects (C31) and matches for-angular resolution semantics (`resolveHandler`/`resolveEvent`). |
| 4 | Imperative `hidden` attribute in a `RgxNodeView` effect | **Accept**, with finding 4 for the SSR markup gap; door 5 forbids a wrapper element, so the effect is the constrained alternative. |
| 5 | `@uionclick` `modelId` from `props.modelId`, falling back to `session.model.id`, then `""` | **Reject.** The `session.model.id` fallback is not in for-angular (`NgxRenderingEngine.ts:1604`) and assumes the pk is named `id`; use `props.modelId ?? ""` (finding 12). |
| 6 | Node runtime landed in the S3 commit | **Accept.** S3 tree/session tests mount views, so the runtime is required there; slice order is preserved. |
| 7 | `@uimodel` added to `operation-visibility` and `base-directive-findelement` fixtures | **Reject.** The stated reason is wrong: `@uilayout` internally calls `uimodel(tag, config)`, so the metadata is already present; the extra decorator applied last erases the layout props (finding 11). |
| 8 | StrictMode cleanup destroys the session and a following `mount()` revives it without rerunning hooks | **Accept.** Matches the plan's state diagram (`Unmounted --> Mounted : StrictMode remount`) and keeps C49 and C61 true; `hookRan` prevents double hooks. |

## Summary

One major finding (model request with a `ComponentType` tag cannot render), eleven minor findings (two real runtime/staleness defects in `useRenderTree` and `renderNode`/session attachment, SSR hidden attribute, React 18 peer mismatch, legacy `hiddenOn` leak, weak tests C19/C26/C51/C53, fixture deviation, `modelId` divergence), and two rejected flagged decisions (#5 and #7 of run 2). Legacy specs pass unchanged and the contract ports are faithful.

VERDICT: CHANGES REQUESTED

STATUS: DONE
