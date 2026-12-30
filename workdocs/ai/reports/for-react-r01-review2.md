# for-react R01 review 2 (independent verification of the fix commits)

Branch `DECAF-895_newForReact`, commits under review `076f807` and `e2fdafa` (parent `93de955`).
Baseline report: `workdocs/ai/reports/for-react-r01-review.md` (12 findings).
Implementer account: `workdocs/ai/reports/for-react-r01-fix.md`.
Proofs run at HEAD `462883b` (the two fix commits plus docs-only commits after them).

## Verdict

APPROVED — all 12 findings are fixed in the two commits, every cited proof exists and passes at HEAD, and no regression was found in the engine suite, type-check, lint or legacy visibility spec.

## Findings

| # | Original finding | Status | Proof run at HEAD |
| --- | --- | --- | --- |
| 1 | Model request with `ComponentType` tag never receives its component | fixed — `renderRequest` model branch now passes `componentOverride` when `resolvedTag` is not a string (`src/lib/engine/RgxRenderingEngine.tsx:514-519`) | `tree.spec.tsx` "renders a model request with a component-type tag" passed; diff inspected |
| 2 | `useRenderTree` mutates sink during render and never clears it | fixed — render-body write removed; `useEffect` keyed on `[result.session, request.sink]` sets sink including `undefined` (`src/lib/hooks/useRenderTree.ts:75-78`) | `hooks.spec.tsx` "updates the session sink when the request changes or drops it" passed |
| 3 | `session.nodes` / `findComponent` include nodes before their views mount | fixed — `mount()` no longer adds `tracked` to `attached`; `RgxNodeView` attaches through `session.attach` in its effect (`src/lib/engine/render-tree.ts:151-161`, `src/lib/engine/RgxNodeView.tsx:25-27`) | `tree.spec.tsx` "reports session nodes only while their views are mounted" passed |
| 4 | SSR markup of an included hidden field omits `hidden` | fixed — `hidden` passed declaratively in component props; client DOM effect removed; door 5 and `IRgxNodeProps` docs updated (`src/lib/engine/RgxNodeView.tsx:36-41`, `src/lib/engine/interfaces.ts:458-461`, `plan.md:89`) | `server.spec.tsx` "renders the hidden attribute of an included hidden field on the server" passed; fixtures updated to map `hidden` |
| 5 | React 18 allowed by peer range while element wiring needs 19 | fixed — peer ranges set to `^19.0.0` (`package.json:248-250`; installed React 19.2.0) | `exports.spec.ts` "requires React 19 as a peer" passed |
| 6 | Legacy render path leaks `hiddenOn` prop | fixed — `delete propsFromDef[RgxRenderingEngine.HIDDEN_ON_KEY]` in shared `renderFieldDefinition` (`src/lib/engine/RgxRenderingEngine.tsx:754`) | `tree.spec.tsx` "does not leak the hiddenOn prop on the legacy render path" passed |
| 7 | C26 test does not assert children of the hidden node | fixed — hidden field now has a child asserted with `visibility.hidden === true` and `includeHidden === true` (`tests/unit/engine/core/tree.spec.tsx:494-518`) | `tree.spec.tsx` "creates a hidden node when includeHidden is on the field" passed |
| 8 | C51 test does not assert `event` or a non-empty `modelId` | fixed — `args[1]` asserted against the recorded click event; component-source case with `props.modelId: "row-7"` added (`tests/unit/engine/core/dispatch.spec.tsx:765-804`) | `dispatch.spec.tsx` "calls the click callback with the node and the model" passed |
| 9 | C53 "default click does not run" cannot fail | fixed — fixture now attempts its default when `handleClick` returns a rejected promise (`tests/unit/engine/core/dispatch.spec.tsx:62-77`) | `dispatch.spec.tsx` "logs a failing click callback without the default" passed; see new finding 3 (info) on the residual reachability |
| 10 | C19 test does not prove component-type children | fixed — component-type request now carries a child and asserts name and props (`tests/unit/engine/core/tree.spec.tsx:293-308`) | `tree.spec.tsx` "builds a tree from a component source" passed |
| 11 | Ported contract fixtures carry a needless `@uimodel` | fixed — extra `@uimodel` and unused imports removed in both fixture files; assertions unchanged | `contract/operation-visibility.spec.tsx` and `contract/base-directive-findelement.spec.tsx` suites passed |
| 12 | `handleClick` `modelId` fallback diverges from for-angular | fixed — `props["modelId"] == null ? "" : String(props["modelId"])` (`src/lib/engine/render-tree.ts:462-464`) | `dispatch.spec.tsx` "passes an empty modelId when only the model instance has an id" passed |

Scope check: `076f807` touches only the engine files, `package.json`, fixtures/tests, `interfaces.ts` docs and `plan.md` door 5 (all tied to findings 1-6, 12). `e2fdafa` touches only the four test files tied to findings 7-11. No unrelated file changed.

## New findings

1. **low** — `src/lib/engine/render-tree.ts:5-6`, `:73`, `:126`: stale JSDoc after finding 3. The module summary ("Mounting a session attaches its nodes"), the `RgxRenderSession` class summary ("Mounting attaches the tree nodes") and `track` ("so mount attaches it") still describe the old `mount()` behaviour; only `mount()`'s own doc was updated.
   Reproduce: `grep -n "attach" src/lib/engine/render-tree.ts` (lines 5-6, 73, 126) against `RgxRenderSession.mount` at `:146-157`.
   Recommendation: reword those three comments to state that views attach through `attach` and `mount()` runs render hooks over tracked nodes. Not edited here because the review task limits writes to this report.

2. **low** — `tests/unit/engine/core/hooks.spec.tsx:277`: `expect(host.latest().session).toBe(host.latest().session)` compares the session to itself, so it can never fail. It was meant to prove the session survives a sink-only rerender (the in-place sink update depends on that).
   Reproduce: `NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/engine/core/hooks.spec.tsx -t "updates the session sink"` — passes regardless of whether a new session was built.
   Recommendation: capture `const first = host.latest().session` before the rerender and assert `expect(host.latest().session).toBe(first)` after it.

3. **info** — `tests/unit/engine/core/dispatch.spec.tsx:73-76` with `src/lib/engine/render-tree.ts:474-486`: the fixture's rejection branch (`defaultClicks += 1`) is unreachable with the current engine, because `invokeClick` catches the rejection and resolves `undefined`; `node.handleClick` never returns a rejected promise. The C53 assertion now fails only if the engine starts propagating rejections, not if it silently fell back to a default.
   Reproduce: `NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/engine/core/dispatch.spec.tsx -t "logs a failing click callback without the default"` plus reading `invokeClick` at `render-tree.ts:463-490`.
   Recommendation: keep the test as the error-propagation guard; if a stronger proof is wanted, assert that the returned `handleClick` promise resolves to `undefined` while the error is logged.

4. **info** — `tests/unit/engine/core/exports.spec.ts:21-24` mirrors the literal peer-range strings from `package.json`. It guards the declared contract and is acceptable, but it will fail on any legitimate range wording change (for example `>=19 <20`); consider using `semver` if the repo already depends on it, or leave as a drift guard.

Sensitive data: the diffs of `076f807` and `e2fdafa` contain no credential, token, key, connection string, infrastructure detail or PII.

Note: the working tree at review time has a pre-existing deleted handoff file (`workdocs/ai/artifacts/HANDOFF-28-12-2026-01-continue-the-for-react-rewrite.md`) and untracked `workdocs/ai/artifacts/.history/`; neither belongs to the two fix commits and neither was touched.

## Proofs run

| Command | Result |
| --- | --- |
| `git show 076f807` and `git show e2fdafa` (full diff read) | 14 files + 4 files, all hunks inspected |
| `NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/engine` | 18 suites passed, 153 tests passed, 0 failed |
| `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/core/tree.spec.tsx tests/unit/engine/core/hooks.spec.tsx tests/unit/engine/core/server.spec.tsx tests/unit/engine/core/dispatch.spec.tsx tests/unit/engine/core/exports.spec.ts tests/unit/engine/contract` | 14 suites passed, 132 tests passed |
| `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/core/dispatch.spec.tsx` | 1 suite passed, 24 tests passed (click/modelId/default cases listed) |
| `NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/visibility.spec.tsx` | 1 suite passed, 13 tests passed (legacy hidden path unchanged) |
| `npx tsc --noEmit -p tsconfig.json` | exit 0 |
| `npm run lint` | exit 0 |
| `python pr_analyzer.py . --base 93de955 --head e2fdafa --json` | complexity score 4 (Moderate), 0 risks in any severity, 16 files |
| `python code_quality_checker.py src/lib/engine --json` | 27 files, average score 95.4, grade A (heuristic only) |
| `python review_report_generator.py . --pr-analysis ... --quality-analysis ...` | score 100/100, verdict APPROVE (supporting evidence) |

## Tokens

not available
