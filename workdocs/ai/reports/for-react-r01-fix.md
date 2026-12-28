# for-react R01 fix round

Branch `DECAF-895_newForReact`, base `93de955`. All 12 findings of
`workdocs/ai/reports/for-react-r01-review.md` fixed, including rejected decisions 5 and 7
of run 2.

## Findings

1. **[major] model request with `ComponentType` tag** - `src/lib/engine/RgxRenderingEngine.tsx`:
   the model branch of `renderRequest` now passes a non-string `resolvedTag` as
   `componentOverride` to `tree.build` (keeping `tagOverride`/`kindOverride`).
   Test: `tests/unit/engine/core/tree.spec.tsx` "renders a model request with a component-type tag"
   (asserts `root.componentType` and renders through `RgxNodeView`).
2. **`useRenderTree` sink mutation in render** - `src/lib/hooks/useRenderTree.ts`: removed the
   render-body assignment; a `useEffect` keyed on `[result.session, request.sink]` sets
   `session.sink = request.sink`, including `undefined`.
   Test: `tests/unit/engine/core/hooks.spec.tsx` "updates the session sink when the request changes or
   drops it".
3. **`session.nodes` before views mount** - `src/lib/engine/render-tree.ts`: `mount()` no longer
   adds `tracked` nodes to `attached`; it only marks mounted and runs render hooks over `tracked`.
   Views own attachment through `attach` in `RgxNodeView` (child effects run before the hook's
   mount effect, preserving AC 24 ordering).
   Test: `tests/unit/engine/core/tree.spec.tsx` "reports session nodes only while their views are
   mounted".
4. **SSR hidden attribute** - `src/lib/engine/RgxNodeView.tsx`: `hidden` is passed declaratively in
   the component props (`hidden: true` while hidden) so server markup carries the attribute; the
   client DOM effect was removed, keeping door 5 without a wrapper. Test fixtures map `hidden` to
   their root element (`tests/unit/engine/support/fixtures.tsx`,
   `tests/unit/engine/contract/node-change-dispatch.spec.tsx`, `CountingField` in
   `tests/unit/engine/core/dispatch.spec.tsx`). Door 5 wording updated in
   `workdocs/ai/specs/features/react-engine-core/plan.md` and `src/lib/engine/interfaces.ts`.
   Test: `tests/unit/engine/core/server.spec.tsx` "renders the hidden attribute of an included
   hidden field on the server" (also asserts the visible sibling has no `hidden`).
5. **React peer range** - `package.json`: `react` and `react-dom` peer ranges set to `^19.0.0`
   (no install).
   Test: `tests/unit/engine/core/exports.spec.ts` "requires React 19 as a peer".
6. **legacy `hiddenOn` leak** - `src/lib/engine/RgxRenderingEngine.tsx`: `renderFieldDefinition`
   deletes `HIDDEN_ON_KEY` from `propsFromDef` before spreading props into the component.
   Test: `tests/unit/engine/core/tree.spec.tsx` "does not leak the hiddenOn prop on the legacy render
   path".
7. **C26 children proof** - `tests/unit/engine/core/tree.spec.tsx`: the `includeHidden` on field case
   now gives the hidden field a child and asserts the child exists with
   `visibility.hidden === true` and `includeHidden === true`.
8. **C51 event and modelId proof** - `tests/unit/engine/core/dispatch.spec.tsx`: `ClickField`
   records the event passed to `node.handleClick`; the C51 test asserts `args[1]` is that event and
   adds a component-source case with `props.modelId: "row-7"` asserting `args[3] === "row-7"`.
9. **C53 tautological default assertion** - `tests/unit/engine/core/dispatch.spec.tsx`: `ClickField`
   now runs its default only when `node.handleClick` is absent or its returned promise rejects, so
   a rejecting callback that fell back to the default would fail `expect(defaultClicks).toBe(0)`.
10. **C19 component-type children proof** - `tests/unit/engine/core/tree.spec.tsx`: the component-type
    request now carries a child and asserts the child node, its name and its props in the tree.
11. **needless fixture `@uimodel`** - `tests/unit/engine/contract/operation-visibility.spec.tsx` and
    `tests/unit/engine/contract/base-directive-findelement.spec.tsx`: removed the extra
    `@uimodel(...)` lines and their unused imports; assertions unchanged.
12. **`handleClick` modelId fallback** - `src/lib/engine/render-tree.ts`: `invokeClick` now passes
    `props.modelId == null ? "" : String(props.modelId)`, removing the `session.model.id` fallback.
    Test: `tests/unit/engine/core/dispatch.spec.tsx` "passes an empty modelId when only the model
    instance has an id".

## Gates

```
$ npm run lint
> @decaf-ts/for-react@0.0.1 lint
> eslint .
LINT_EXIT=0

$ npx tsc --noEmit -p tsconfig.json
TSC_EXIT=0

$ npm run build:prod
INFO [2026-12-28T18:04:58.921Z] BuildScripts.buildTs - Building for-react 0.0.1 module (es2022) in prod mode...
INFO [2026-12-28T18:05:02.774Z] BuildScripts.buildTs - Building for-react 0.0.1 module (commonjs) in prod mode...
INFO [2026-12-28T18:05:06.004Z] BuildScripts.buildCjsFromEsm - Building for-react 0.0.1 module (commonjs) from ESM output in prod mode...
INFO [2026-12-28T18:05:06.890Z] BuildScripts.buildTypes - Building for-react 0.0.1 declaration files...
INFO [2026-12-28T18:05:10.054Z] BuildScripts.patchFiles - Patching @decaf-ts/for-react 0.0.1 module in lib...
INFO [2026-12-28T18:05:10.392Z] Command - Scripts built successfully.
[fix-declaration-specifiers] repaired 1254 specifier(s) across 442 of 636 declaration file(s); all relative specifiers resolve
[bundle-styles] wrote lib/styles.css from 9 stylesheets
...
[patch-barcode-exports] marked "./barcode" ESM-only (import condition only)
BUILD_EXIT=0

$ npm run test:all
Test Suites: 150 passed, 150 total
Tests:       2319 passed, 2319 total
Snapshots:   0 total
Time:        60.946 s
Ran all test suites matching /tests.
TESTALL_EXIT=0

$ npm run test:lib
PASS  esm and cjs subpath parity
test:lib OK — 13 esm, 12 cjs and 50 declared targets verified
TESTLIB_EXIT=0

$ npm run test:circular
• Circular Dependencies
  ✅ Congratulations, no circular dependency was found in your project.
CIRC_EXIT=0

$ node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs
ok: 34 rows, 357 for-angular sources, 25 contracts
PROGRAM_EXIT=0
```

Engine proof subset before the gates: `tests/unit/engine/core` + `tests/unit/engine/contract`
17 suites passed, 146 tests passed.

## Commits

- `076f807` `DECAF-895: fix(engine): address R01 review findings 1-6 and 12`
- `e2fdafa` `DECAF-895: test(engine): strengthen R01 review proofs and restore contract fixtures`
- `c51f0da` `DECAF-895: docs(specs): record the owner's blanket approval of the program plans`

The last commit adds the `## Approval` section to `POLICY.md` and the matching `Approval.` status
bullet to `roadmap.md`; `check-program.mjs` stays green.

STATUS: DONE
