# for-react R01 run 2 — S3, S4 and S5

Branch: `DECAF-895_newForReact`. Work folder: `for-react`.

## Commits

| Commit | Summary |
| --- | --- |
| `1019b29` | `DECAF-895: feat(engine): build render trees obeying model rules` — S3 tree, session, node handle, `RgxNodeView`, `useRenderTree`, callback registry and C19-C35 + contract `operation-visibility` |
| `f35fba9` | `DECAF-895: feat(engine): dispatch node handlers, events and hooks` — S4 proofs C36-C54 and contracts `node-change-dispatch`, `base-directive-findelement` |
| `93de955` | `DECAF-895: feat(engine): prove React hooks, SSR and package exports` — S5 proofs C57-C63, C19 component-type source coverage, lint cleanup |

The reports folder (`workdocs/ai/reports/`) is untracked in this checkout (`git ls-files workdocs/ai/reports` is empty), so both run reports stay uncommitted, as the prompt's conditional asks.

## Checks proved

S3: C19, C20, C21, C22, C23, C24, C25, C26, C27, C28, C29, C30, C31, C32, C33, C34, C35.
S4: C36, C37, C38, C39, C40, C41, C42, C43, C44, C45, C46, C47, C48, C49, C50, C51, C52, C53, C54.
S5: C55, C56, C57, C58, C59, C60, C61, C62, C63.

| Check | Proof run | Result |
| --- | --- | --- |
| C19-C27, C29-C35 | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/core` | `tests/unit/engine/core/tree.spec.tsx` 20 passed |
| C28 | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/contract/operation-visibility.spec.tsx` | Tests: 6 passed, 6 total |
| C36-C41, C43-C46, C48-C54 | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/core` | `tests/unit/engine/core/dispatch.spec.tsx` 23 passed |
| C42 | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/contract/node-change-dispatch.spec.tsx` | Tests: 4 passed, 4 total |
| C47 | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/contract/base-directive-findelement.spec.tsx` | Tests: 1 passed, 1 total |
| C55 | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine.spec.ts tests/unit/visibility.spec.tsx tests/unit/rendering.spec.tsx tests/unit/surface.spec.ts` | 4 suites passed, 33 tests passed |
| C56 | `git diff --exit-code 9b91152 -- tests/unit/engine.spec.ts tests/unit/visibility.spec.tsx tests/unit/rendering.spec.tsx tests/unit/surface.spec.ts` | exit 0 |
| C57 | `tests/unit/engine/core/server.spec.tsx` (node environment) | `✓ renders a tree on the server without window` |
| C58 | `tests/unit/engine/core/hydration.spec.tsx` | `✓ hydrates the server markup without a mismatch` |
| C59-C62 | `tests/unit/engine/core/hooks.spec.tsx` | 8 passed |
| C63 | `tests/unit/engine/core/exports.spec.ts` | `✓ exports the engine core from the package root` |

Engine core run (`tests/unit/engine/core`, 8 suites): 67 passed, 67 total; all 67 `Proof: run engine | ✓ ...` lines of `checks.md` are present.
Contracts still green: `ui-decorators` 20, `ui-decorators-fields` 10, `ui-decorators-modes` 6, `ui-decorators-child-instance` 6, `engine-selection` 16, `model-support` 3, `operation-visibility` 6, `node-change-dispatch` 4, `base-directive-findelement` 1.

## Gates (post-change)

| Command | Result |
| --- | --- |
| `npm run lint` | exit 0 |
| `npx tsc --noEmit -p tsconfig.json` | exit 0 |
| `npm run build:prod` | exit 0 |
| `npm run test:all` | exit 0 — 150 passed suites, 2312 passed tests, 0 failed |
| `npm run test:lib` | exit 0 — 13 esm, 12 cjs, 50 declared targets verified |
| `npm run test:circular` | exit 0 — no circular dependency |
| `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | exit 0 — 34 rows, 357 for-angular sources, 25 contracts |

## Decisions flagged for review

DECISION FLAGGED FOR REVIEW: `renderRequest` passes only gate context (`operation`, `namespace`, `namespaces`, `evaluateFlag`) to `toFieldDefinition`; request globals are merged onto the root props and only `locale`, `colorScheme` and `context` are copied into descendants by the tree builder where the child did not declare them. Passing all globals into `toFieldDefinition` made ui-decorators leak `title` and overwrite declared child context values (AC 14).

DECISION FLAGGED FOR REVIEW: `renderRequest` calls `toFieldDefinition(..., false)`, so trees carry no random `rendererId`; node ids are deterministic (`request.id` plus property-path segments, suffixed on collision) to satisfy AC 19.

DECISION FLAGGED FOR REVIEW: `CallbackRegistry` is a lazy class (`keys`, `has`, `get`, `resolve`) rather than a plain record; declarations stay untouched while the tree is built and each key resolves once on first use (handler class instantiated, event factory invoked). Raw `handlers`/`events` remain on the node snapshot like for-angular inputs, while components read `node.handlers`/`node.events`.

DECISION FLAGGED FOR REVIEW: `RgxNodeView` applies the `hidden` attribute imperatively in an effect on `node.element` instead of rendering it in JSX; this keeps server markup free of DOM reads and proves C58 without a hydration mismatch, and the fixture root receives `ref={node.ref}` per door 5.

DECISION FLAGGED FOR REVIEW: the `@uionclick` `modelId` argument comes from `props.modelId`, falling back to `session.model.id`, then `""`; the render request has no `modelId` field in R01.

DECISION FLAGGED FOR REVIEW: `RgxNodeView`/`useRenderTree` and the full node runtime (including emit, hooks, click and expose) landed in the S3 commit because the S3 tree/session tests mount views; S4 and S5 commits add their contract specs, proofs and cleanups. The three-slice commit order is preserved.

DECISION FLAGGED FOR REVIEW: the ported `operation-visibility` and `base-directive-findelement` contracts decorate their fixtures with `@uimodel` beside `@uilayout` because the React R01 selection rules read `@uimodel` for model sources; the six/one cases and their assertions are unchanged.

DECISION FLAGGED FOR REVIEW: StrictMode cleanup sets `session.destroyed = true` and clears attached nodes; a following `mount()` revives the same session (`destroyed = false`, re-attaches tree nodes) without rerunning render hooks, which keeps C49 and C61 both true.

STATUS: DONE
