# Renderer checks

Build: `npm run lint`; `npx tsc --noEmit -p tsconfig.json`; `npm run build:prod`; `npm run test:lib`
Run hook: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/hooks/useRgxRenderable.spec.tsx`
Run renderer: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/renderer.spec.tsx`
Run contract: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/renderer-contract.spec.tsx`
Run render-hook: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/contract/render-hook.spec.tsx`
Run update-read: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/contract/renderer-update-read.spec.tsx`
Run guard: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/surface.spec.ts tests/unit/rendering.spec.tsx tests/unit/engine/core/exports.spec.ts tests/unit/engine/core tests/unit/engine/contract tests/unit/hooks/useRgxModel.spec.tsx tests/unit/hooks/useRgxRepository.spec.tsx tests/unit/components/theme-contract.spec.tsx tests/unit/components/theme-parity.spec.ts`
Run s2: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/security-f2-html-sinks.spec.tsx tests/unit/security-f3-url-allowlist.spec.tsx tests/unit/barcode-sink-gate.spec.tsx tests/integration/fa1-empty-state-xss.spec.tsx tests/integration/fa2-svg-sanitizer.spec.tsx`
Run circular: `npm run test:circular`
Run program: `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`
Run lib: `npm run test:lib`
Run full: `npm run test:all`
Plan: `workdocs/ai/specs/features/renderer/plan.md`

33 checks in 6 slices · 2 one-way doors · 0 open, of which 0 block

The new specs live at `tests/unit/hooks/useRgxRenderable.spec.tsx`, `tests/unit/components/renderer.spec.tsx`,
`tests/unit/components/renderer-contract.spec.tsx`, `tests/unit/engine/contract/render-hook.spec.tsx`,
`tests/unit/engine/contract/renderer-update-read.spec.tsx` and `tests/unit/engine/support/renderer-fixtures.tsx`;
`tests/unit/surface.spec.ts` and `tests/unit/rendering.spec.tsx` are updated in place. Test names in the proofs below
are the names the specs must use; the implementer keeps them as written. Test counts: hook 12 cases, renderer 14 cases,
contract 5 cases, render-hook 12 cases, update-read 1 case.

## Checks

### S1 - hook API, sources and selection

**C1** - The hook module exports `useRgxRenderable`, `IRgxRenderableOptions` and `IRgxRenderable` with the host, session, root, renderModel and `IRgxModel` fields (AC 1)
Proof: run contract | ✓ exports DecafRenderer useRgxRenderable and rendererTheme and registers ngx-decaf-renderer
Proof: run hook | ✓ returns an undefined root when no source is supplied

**C2** - A lone `tag` selects a component source with the merged context props and the `children` definitions (AC 2)
Proof: run hook | ✓ selects a lone tag as a component source with context props and children

**C3** - A model source resolves the operation through `RgxRenderingEngine.resolveOperation`: form-only defaults to `create`, list-only keeps `undefined`, explicit wins (AC 3)
Proof: run hook | ✓ resolves the operation for model and component sources and defaults form only models to create

**C4** - Model and tag selection follows the four dual-source cases and the explicit operation beats `globals.operation` (AC 4)
Proof: run hook | ✓ selects the model source applies the explicit tag override and merges context precedence
Proof: run renderer | ✓ renders a dual component and model source through the component on empty operation
Proof: run renderer | ✓ uses an explicit tag with a model operation while retaining model context
Proof: run renderer | ✓ selects the model branch when the dual-source operation travels only in globals
Proof: run renderer | ✓ selects the component branch when dual-source globals carry no operation
Proof: run renderer | ✓ lets the explicit operation beat a different globals operation

**C5** - Context precedence is globals siblings, wrapped props/item, item key, then props; props win over globals and class props (AC 5)
Proof: run hook | ✓ selects the model source applies the explicit tag override and merges context precedence
Proof: run renderer | ✓ delivers props to a lone model root and props beat globals on the same key

**C6** - A model source passes the model as the root `model` prop unless the caller supplies it; a component source keeps the caller `model` prop (AC 6)
Proof: run renderer | ✓ injects the session model into the model-source target component
Proof: run renderer | ✓ keeps caller-supplied model props on direct sources even for components declaring a model prop

**C7** - A definition skips selection/loading: a parent session uses `renderNode` without ownership or sink, and no session uses an owned component-source request (AC 7)
Proof: run hook | ✓ shares a parent session for a definition source and destroys only the owned session
Proof: run hook | ✓ renders a definition without a session as an owned component source request

**C8** - No model, tag or definition yields an undefined root and renders no element (AC 8)
Proof: run hook | ✓ returns an undefined root when no source is supplied
Proof: run renderer | ✓ renders nothing when no model tag definition or content is supplied

### S2 - record refresh and errors

**C9** - READ/UPDATE/DELETE with a non-blank modelId loads once per refresh key, waits for the load and renders the loaded record (AC 9)
Proof: run hook | ✓ loads the record once for read update and delete keyed by model name operation and id

**C10** - Props/globals changes keep the loaded record without a new read; a new modelName, operation or modelId reloads (AC 10)
Proof: run hook | ✓ keeps the loaded record across props changes and reloads on a new refresh key
Proof: run render-hook | ✓ uses a swapped input instance when its refresh key is unchanged
Proof: run render-hook | ✓ keeps the loaded record visible when props change after READ

**C11** - A missing record or blank id sets `errors.not_found`, renders the original model and drops the stale record (AC 11)
Proof: run hook | ✓ surfaces errors.not_found and renders the original model when the read fails
Proof: run render-hook | ✓ clears stale data when a READ id is missing

**C12** - CREATE, a non-CRUD operation or a blank id does not load; CREATE renders a swapped model instance (AC 12)
Proof: run hook | ✓ does not load for create and renders a swapped model instance

**C13** - `refreshing` is true while a load is pending and false after it resolves or fails (AC 13)
Proof: run hook | ✓ exposes refreshing while the load is pending and clears it after

### S3 - events, host node and session ownership

**C14** - The session sink normalizes the payload and routes declared handlers, submit outputs and unmatched events to handlers, the transaction pipeline and `onListen` once (AC 14)
Proof: run hook | ✓ routes declared handlers submit outputs and unmatched events to onListen
Proof: run renderer | ✓ bubbles a nested output once and preserves the payload event name

**C15** - Request `handlers` merge over decorated `@uihandlers`, with request keys winning by key (AC 15)
Proof: run guard | ✓ merges request handlers over decorated handlers

**C16** - The owned session is destroyed on unmount or request change, and under StrictMode it stays alive with one render hook per node (AC 16)
Proof: run renderer | ✓ re-renders when operation props globals and tag change and destroys the prior session
Proof: run guard | ✓ keeps the session alive after a StrictMode remount
Proof: run contract | ✓ renders under StrictMode and on the server without window and never uses forwardRef

**C17** - A definition sharing a parent session attaches only while mounted, never destroys the parent and never overwrites its sink (AC 17)
Proof: run hook | ✓ shares a parent session for a definition source and destroys only the owned session

**C18** - A successful submit writes the persisted primary key to the hook `modelId` and the host node snapshot (AC 18)
Proof: run update-read | ✓ loads once and skips the UPDATE existence read when submit has that record loaded

### S4 - DecafRenderer component, projection, registration and stories

**C19** - The renderer folder ships DecafRenderer, theme, README and story; the component is a function with no forwardRef and the theme is type-only and parity-matched to for-angular (AC 19)
Proof: run contract | ✓ gives the renderer its folder README story and spec
Proof: run contract | ✓ keeps the theme module type only and matches the for-angular reference

**C20** - The host element carries id uid and the resolved theme base plus className through mergeTheme, and no root renders nothing (AC 20)
Proof: run renderer | ✓ overrides every theme slot through the theme prop and applies className uid and base
Proof: run renderer | ✓ renders nothing when no model tag definition or content is supplied

**C21** - `content` is projected inside the rendered component after its node children (AC 21)
Proof: run renderer | ✓ renders a direct component source and projects content inside the rendered component

**C22** - A grandchild event reaches `onListen` once with its payload name, component and data, and no event after unmount (AC 22)
Proof: run renderer | ✓ bubbles a nested output once and preserves the payload event name

**C23** - Operation, props, globals and tag changes re-render one root and destroy the prior session (AC 23)
Proof: run renderer | ✓ re-renders when operation props globals and tag change and destroys the prior session

**C24** - Registration and barrels expose DecafRenderer, rendererTheme, IRendererTheme and useRgxRenderable, tag `ngx-decaf-renderer` is registered, and the surface/rendering specs list them (AC 24)
Proof: run contract | ✓ exports DecafRenderer useRgxRenderable and rendererTheme and registers ngx-decaf-renderer
Proof: run guard | ✓ exports the complete component surface
Proof: run guard | ✓ registers every component selector exposed by for-angular

**C25** - Stories cover the ten named stories, README documents the renderer, Storybook builds and the story visual check is recorded (AC 25, AC 33)
Proof: run contract | ✓ gives the renderer its folder README story and spec
Proof: `npm run build-storybook`

**C26** - The renderer renders under StrictMode and on the server without `window` with no hydration mismatch and no forwardRef (AC 26)
Proof: run contract | ✓ renders under StrictMode and on the server without window and never uses forwardRef

### S5 - the two for-angular contracts closed with fixtures

**C27** - `render-hook.spec.tsx` ports all 12 for-angular cases with fixture components and all pass (AC 27)
Proof: run render-hook | Tests: 12 passed, 12 total

**C28** - `renderer-update-read.spec.tsx` ports the case with the fixture form: read 2 (renderer load plus core `Repository.updatePrefix` validation read), update 1 and modelId set; a handler existence read would make read 3 (AC 28)
Proof: run update-read | Tests: 1 passed, 1 total

**C29** - The fixture module registers the seven fixture tags and overrides no production selector (AC 29)
Proof: run contract | ✓ registers fixture tags without overriding production selectors

### S6 - existing guards, regression and row gates

**C30** - The existing engine core, 11 contract files, model/repository hooks and surface/rendering/theme guards pass with unchanged assertions (AC 30, regression)
Proof: run guard | ✓ exports the engine core from the package root
Proof: run guard | ✓ exports the complete component surface
Proof: run guard | ✓ registers every component selector exposed by for-angular
Proof: run guard | ✓ gives every primitive its folder README story spec and theme module
Proof: run guard | ✓ matches every component theme constant to the for-angular reference
Proof: run guard | ✓ selects the uimodel tag for read on a model with both decorations
Proof: run guard | ✓ READ exposes the built record
Proof: run guard | ✓ keeps the session alive after a StrictMode remount

**C31** - The five POLICY S2 specs stay green (AC 31, regression)
Proof: run s2 | Test Suites: 5 passed, 5 total

**C32** - The row gates exit 0 and the five new specs pass (AC 32)
Proof: run full | Tests: passed,
Proof: run circular | no circular dependency was found
Proof: run program | ok: 34 rows
Proof: run lib | test:lib OK
Proof: `npm run build-storybook`

**C33** - The story visual check runs in light and dark at 375 px and 1280 px and is recorded in REPORT.md (AC 33)
Proof: run contract | ✓ gives the renderer its folder README story and spec
Proof: `npm run build-storybook`

## Coverage

| Set (size) | Member -> proof | Unproven |
| --- | --- | --- |
| doors (2) | useRgxRenderable C1 · DecafRenderer projection and registration C19 | - |
| source kinds (3) | model C3 · tag C2 · definition C7 | - |
| dual-source selection cases (4) | lone tag C2 · model and tag no operation C4 · model and tag with operation C4 · globals operation C4 | - |
| context precedence keys (4) | globals siblings C5 · wrapped props/item C5 · item key C5 · props C5 | - |
| refresh transitions (4) | load per key C9 · keep same key C10 · reload new key C10 · create no load C12 | - |
| for-angular contracts closed (2) | render-hook C27 · renderer-update-read C28 | - |
| fixture tags (7) | ngx-decaf-fixture-plain C29 · ngx-decaf-fixture-read C29 · ngx-decaf-fixture-node C29 · ngx-decaf-fixture-leaf C29 · ngx-decaf-fixture-form C29 · ngx-decaf-fixture-field C29 · ngx-decaf-spec-item C29 | - |
| session states (3) | owned destroyed C16 · shared parent kept C17 · StrictMode alive C16 | - |
| existing guards (9) | engine core C30 · 11 existing contracts C30 · useRgxModel C30 · useRgxRepository C30 · surface C30 · rendering C30 · engine exports C30 · theme-contract C30 · theme-parity C30 | - |
| POLICY S2 specs (5) | security-f2-html-sinks C31 · security-f3-url-allowlist C31 · barcode-sink-gate C31 · fa1-empty-state-xss C31 · fa2-svg-sanitizer C31 | - |
| row gates (7) | lint C32 · tsc C32 · test:all C32 · build and test:lib C32 · circular C32 · check-program C32 · storybook C25 | - |
| new specs (5) | useRgxRenderable C1 · renderer C20 · renderer-contract C19 · render-hook C27 · renderer-update-read C28 | - |

## Swept

- validation: C11, C13
- failure modes: C11, C7
- idempotency: C9, C10, C16
- authorization: n/a - the renderer exposes no privilege or access check; route guards arrive with R15
- concurrency: C10, C16, C17
- data lifecycle: C10, C11, C18
- dependency failure: C11, C26
- state transitions: C13, C16, C17
- observability: n/a - no new logging requirement; R01 engine logs hook and callback failures

## Handoff

- **Settled mid-build:** none; the build has not started
- **Before the build:** baseline gates green at `4d823cebedc6d2e678403775993a0521cfd7c6ea` (`evidence/baseline-gates.md`); reference delta empty for the R12 paths (`evidence/reference-delta.md`); shape proposals written and judged (`evidence/PROPOSALS.md`, `REPORT.md` `## Decision`)
- **Dispatched:** none
- **Boundary:** none closed yet
- **Abandoned:** none
- **Walked:** none yet
