# for-react R01 run 1 — R00, install, baseline, S1 and S2

Branch: `DECAF-895_newForReact`. Work folder: `for-react`.

## Commits

| Commit | Summary |
| --- | --- |
| `a985cd3` | `DECAF-895: docs(r00): add repository guidance` — R00 `AGENTS.md` |
| `ca713b8` | `DECAF-895: feat(engine): add model selection statics and decoration readers` — S1 |
| `c9beddd` | `DECAF-895: feat(engine): enforce component registry and request validation` — S2 and the `checks.md` Handoff boundary |

## Install

`npm run do-install` — succeeded (501 packages added, 929 removed, 263 changed, 946 audited).
`package-lock.json` did not change (working tree clean after install).

## Baseline (before any code change)

| Gate | Result |
| --- | --- |
| `npm run lint` | exit 0 |
| `npx tsc --noEmit -p tsconfig.json` | exit 0 |
| `npm run test:all` | exit 0 — 125 passed suites, 8 skipped, 133 total; 2069 passed tests, 94 skipped, 2163 total; 0 failed |
| `npm run build:prod` | exit 0 |
| `npm run test:lib` | exit 0 — 13 esm, 12 cjs, 50 declared targets verified |
| `npm run test:circular` | exit 0 — no circular dependency |
| `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | exit 0 — 34 rows, 357 for-angular sources, 25 contracts |

No pre-existing failure to record.

## Checks proved

S1: C1, C2, C3, C4, C5, C6, C7, C8, C9.
S2: C10, C11, C12, C13, C14, C15, C16, C17, C18.

| Check | Proof run | Result |
| --- | --- | --- |
| C1 | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/contract/ui-decorators.spec.tsx` | Tests: 20 passed, 20 total |
| C2 | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/contract/ui-decorators-fields.spec.tsx` | Tests: 10 passed, 10 total |
| C3 | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/contract/ui-decorators-modes.spec.tsx` | Tests: 6 passed, 6 total |
| C4 | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/contract/ui-decorators-child-instance.spec.tsx` | Tests: 6 passed, 6 total |
| C5 | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/contract/engine-selection.spec.tsx` | Tests: 16 passed, 16 total |
| C6 | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/contract/model-support.spec.tsx` | Tests: 3 passed, 3 total (route case excluded as the spec says: R15) |
| C7 | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/core` | `✓ modelNameOf resolves a class, an instance and a string` |
| C8 | same run | `✓ selects the uimodel tag for read on a model with both decorations`, `✓ selects nothing for a model with no decoration` |
| C9 | same run | `✓ keeps the for-angular container and fallback tags` |
| C10 | same run | `✓ rejects a second component for a tag and keeps the first` |
| C11 | same run | `✓ accepts the same component twice` |
| C12 | same run | `✓ replaces a component with override` |
| C13 | same run | `✓ rejects an unknown tag` |
| C14 | same run | `✓ returns a snapshot of the registered components` |
| C15 | same run | `✓ defaults kind to display and passes field to the node` |
| C16 | same run | `✓ registers the default components once` |
| C17 | same run | `✓ keeps the legacy register behaviour on the same map` |
| C18 | same run | `✓ rejects a request that cannot be resolved` |

`tests/unit/engine/core` run: 2 suites passed, 13 tests passed, 0 failed.

## Post-change gates

| Command | Result |
| --- | --- |
| `npm run lint` | exit 0 |
| `npx tsc --noEmit -p tsconfig.json` | exit 0 |
| `npm run test:circular` | exit 0 — no circular dependency |
| `check-program.mjs` | exit 0 — 34 rows, 357 for-angular sources, 25 contracts |
| `npm run test:all` | exit 0 — 141 passed suites, 2247 passed tests, 0 failed (after `build:prod`, the 8 suites skipped in the baseline ran) |
| `npm run build:prod` | exit 0 |
| `npm run test:lib` | exit 0 — 13 esm, 12 cjs, 50 declared targets verified |
| legacy engine run (`tests/unit/engine.spec.ts`, `visibility.spec.tsx`, `rendering.spec.tsx`, `surface.spec.ts`) | 4 suites passed, 33 tests passed |

## Decisions

DECISION FLAGGED FOR REVIEW: `RgxRenderingEngine` now extends `RenderingEngine<FieldProperties, React.ReactNode>` instead of `<React.ReactNode, React.ReactNode>`, so `toFieldDefinition`/`getDecorators` type the resolved definition like for-angular while `render` still returns `React.ReactNode`.
DECISION FLAGGED FOR REVIEW: added `HIDDEN_ON_KEY`, `getDecorators`, `definitionModel` and the `@hideOn` stamping in `toFieldDefinition` (copied from for-angular) because C1's contract shape asserts `props.hiddenOn`; these symbols were not listed in the Landing table.
DECISION FLAGGED FOR REVIEW: S2 needs `renderRequest` and a node handle for C15 (`node.kind`) and C18 (refusal). Only the minimal session/node fields are implemented now (`id`, `tag`, `name`, `kind`, `session`, `children`, `props`); the rest of door 3 and the tree/session rules (S3-S4) are not implemented.
DECISION FLAGGED FOR REVIEW: legacy `RgxComponentRegistry.register` keeps silently replacing and preserves the existing entry's `kind` when the tag is already registered; `registerComponent` defaults `kind` to `display` on every strict registration.
DECISION FLAGGED FOR REVIEW: R00 `AGENTS.md` content is written from the roadmap row ("folders, commands, gates, commit format, pointer to POLICY.md and the for-angular skills") rather than copied from a reference file.

STATUS: DONE
