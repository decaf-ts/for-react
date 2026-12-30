# Planner trace - R29 storyboard

## Classification and route

- Route: **spec** (`plan.md` + `checks.md`). R29 is a roadmap feature row touching more than 10 files: the
  `src/storyboard/components/storyboard-tutorial/` folder (host component, theme, types, dom, completion, engine,
  focus, message, serialization, service, README, story), entry barrels and registration, ten unit/component specs,
  two updated probe specs, Playwright updates, caller edits and W3 shared files. No completed spec exists for R29; no
  data migration and no public-contract removal outside the row's own entry.
- Playbook: **feature** (changed/new behaviour built from a named data shape, proven on the real surface).
- Scope from the owner authorization: up to three concurrent component rows are authorized, but R29 contains one
  component (`DecafStoryboardTutorial`) and one service (`StoryboardTutorialService`), so it stays one component row;
  builders (R18) and graph (AD-010) are excluded; page features are deferred (R33 owns the demo rebuild; only W2
  import/name/CSS-import edits in the existing demo page are in scope). No implementation, commit, push, install,
  worktree, subagent or secret in this run; only `workdocs/ai/specs/features/storyboard/` was written.

## Dependency check (roadmap says R29 depends on R16)

- The roadmap lists R29 after R16 (`lib-close`). The owner authorizes component rows concurrently and R29 has no
  logical dependency on R16:
  - every composed library piece already exists on the branch: `useRgxBase`/`useTranslate` (R02),
    `mergeTheme`/`ThemeOverride`/`expectThemeOverrideRendered` (R05), `ReactEngineKeys.DARK_PALETTE_CLASS`,
    `IRgxNode.emit` and `RgxRenderingEngine.registerComponent` (R01), the React 19 component pattern (R06), and the
    `component.storyboard_tutorial.*` catalogs shipped from R02;
  - R29 owns only `src/storyboard/**`, its specs and its W2 caller lines; it touches no R16-owned file
    (`src/lib/**` barrels, `register-defaults.ts`, `public-apis.ts`, `surface.spec.ts`, `rendering.spec.tsx`, legacy
    `Rgx*Directive` classes, `DynamicModule`);
  - the existing `exports["./storyboard"]` dual ESM+CJS entry and `scripts/bundle-styles.mjs` block already exist.
- Flagged for review: plan/build R29 without waiting for R16 vs waiting for R16 - no logical dependency exists.

## Angular-exclusive library assessment

The reference storyboard imports: `@angular/common` (`CommonModule`), `@angular/core` (`Component`, `Injectable`,
`effect`, `inject`, `input`, `model`, `output`, `computed`, `signal`, `untracked`, `ElementRef`, `HostListener`,
`ChangeDetectionStrategy`, `ViewEncapsulation`, dependency injection), `@decaf-ts/db-decorators` (`BadRequestError`,
`InternalError`, `NotFoundError`), `@decaf-ts/for-angular` (`AngularEngineKeys`, `Dynamic`, `generateRandomValue`,
`NgxMediaService`, `NgxTranslateService`, `IDecafComponent`), `@decaf-ts/ui-decorators` (`UIFunctionLike`), plus
test/story tooling (`@angular/core/testing`, `@storybook/angular-vite`, `storybook/test`, `vitest`). No third-party
Angular-exclusive library (no `@angular/cdk`, no `@ionic/angular`, no `@ngx-translate/core` direct import, no vendor)
is used by the storyboard runtime.

| Reference dependency | Angular-exclusive? | for-react equivalent | Excluded? |
| --- | --- | --- | --- |
| `@angular/core`, `@angular/common` | yes - framework runtime | React 19 function components, hooks, `useId`, `useImperativeHandle`, `createPortal`, `useSyncExternalStore` (POLICY E4-E13/C9) | no |
| `@decaf-ts/for-angular` pieces (`NgxMediaService`, `NgxTranslateService`, `generateRandomValue`, `AngularEngineKeys`, `IDecafComponent`, `Dynamic`) | yes - Angular library | `useRgxBase`/`useTranslate` (R02), React `useId`, `ReactEngineKeys.DARK_PALETTE_CLASS` (R01), `mergeTheme`/`ThemeOverride` (R05), `RgxRenderingEngine.registerComponent` (R01) | no |
| `@decaf-ts/db-decorators` errors (`BadRequestError`, `InternalError`, `NotFoundError`) | no - framework-neutral package, already a for-react dependency | used unchanged | no |
| `@decaf-ts/ui-decorators` `UIFunctionLike` | no - framework-neutral types package | engine handler types; replaced by optional `node?: IRgxNode` + `node.emit` (E4/E8) | no |
| `@angular/core/testing`, `@storybook/angular-vite`, `storybook/test`, `vitest` | test/story-only tooling | Jest + RTL, `@storybook/react-vite` (R05), `storybook/test`; `vitest` reference only | no |
| Angular SCSS visual styling | framework-specific stylesheet | Tailwind utilities in `theme.ts` ported from the reference SCSS (POLICY C2/C4) | no |

**Conclusion:** no required library lacks a framework-neutral core or a shipped for-react equivalent. **No component
is excluded and no vendor is added.** No dependency is added, upgraded or removed. The app page/demo
(`src/app/pages/storyboard`, `src/app/components/storyboard-demo`) is deferred as a page feature, not excluded for a
library reason.

## Trace: what exists today

See `evidence/reference-delta.md` "for-react current state". Short form: the entry has an old React port of
`StoryboardTutorial` (~419-line host, 2,805-line entry) plus `StoryboardTutorialStore` (~491-line store) and
`storyboard.{types,engine,completion,focus,message}.ts`, a 130-line `storyboard.css`, hardcoded English labels, unsafe
selector lookups, overlay-based fade blur, no `requireAction`, no `step.action`, no `theme.ts`/Tailwind utilities, no
serialization/validation/trigger, no spotlight/callout guides, no portal/focus-handle/node emit, an old 30-key surface
with `*Component` aliases, and 108 old unit/integration + 17 Playwright cases bound to the old names/classes.

## Data shape named first

- Scenario/step/state: `TutorialContext`, `TutorialStatus = 'idle' | 'running' | 'completed' | 'aborted'`,
  `TutorialPlacement = 'top' | 'bottom' | 'left' | 'right' | 'center'`,
  `StoryboardTutorialScenario<C> { id, name?, steps, context?, focus?, message?, completion?, labels?, persist?,
  onStart?, onEnd?, onAbort? }`, `StoryboardTutorialStep<C> { id, title?, content?, route?, whitelist?, target?,
  placement?, focus?, message?, labels?, action?, completion?, final?, data?, run? }`,
  `StoryboardTutorialState<C> { scenarioId, context, steps, cursor, completed, status }`,
  `StoryboardTutorialControls<C> { state, active, next(), previous(), goTo(id), complete(reason?),
  abort(), end() }`.
- Labels: `StoryboardTutorialLabels { previous, next, finish, abort, close, progress, hintClick, hintType, hintDrag,
  hintPress, hintPressKey }`; catalog prefix `component.storyboard_tutorial.*` (keys already shipped).
- Completion: `TutorialActionType = 'click' | 'drag' | 'input' | 'keys'`;
  `TutorialActionDetection { type, selector?, keys?, minLength?, threshold?, button? }`;
  `TutorialCompletionConfig { timeout?, minTime?, action?, requireAction? }`;
  `TutorialCompletionReason = 'timeout' | 'action' | 'close' | 'next' | 'external'`. Resolution precedence:
  `step.completion.action` > `step.action` > `scenario.completion.action`; step fields override scenario field by
  field; `completion: false` disables; `requireAction: true` without a resolved action throws `BadRequestError`.
- Serialized shape: `StoryboardTutorialSerializedScenario`, `StoryboardTutorialSerializedStep`, focus names
  `fade|highlight|spotlight`, message names `bubble|callout`; limits `MAX_TUTORIAL_SELECTOR_LENGTH = 256`,
  `MAX_TUTORIAL_WHITELIST_ENTRIES = 32`, `MAX_TUTORIAL_JSON_DEPTH = 32`, `MAX_TUTORIAL_JSON_NODES = 10_000`,
  `MAX_TUTORIAL_PAYLOAD_CHARS = 262_144`, `MAX_TUTORIAL_DURATION_MS = 2_147_483_647`,
  `MAX_TUTORIAL_MOUSE_BUTTON = 2`.
- DOM markers: `TUTORIAL_WHITELIST_ATTRIBUTE = 'data-dcf-tutorial-whitelisted'`,
  `TUTORIAL_BLUR_LAYER_ATTRIBUTE = 'data-dcf-tutorial-blur-layer'`,
  `TUTORIAL_BLUR_PANEL_ATTRIBUTE = 'data-dcf-tutorial-blur-panel'`,
  `TUTORIAL_STORAGE_KEY = 'dcf-storyboard-tutorial'`.
- Theme slots: 19 reference hook slots plus 11 SCSS-only hook slots (listed in plan door 1); each slot keeps the
  reference hook class string and adds Tailwind utilities; `TUTORIAL_ACTIVE_CLASS` and strategy class aliases are
  re-exported from `theme.ts`.
- Service: `StoryboardTutorialService` wraps `StoryboardTutorialEngine`, projects `{ state, status }` snapshots for
  `useSyncExternalStore`, persists `{ scenarioId, context, cursor, completed }` under `TUTORIAL_STORAGE_KEY`
  best-effort, exposes `runningScenario`, and `trigger(serialized, { context?, persist? })` validates/deserializes,
  aborts/replaces an active run and leaves an active run untouched on invalid payloads.

## Ownership

R29 owns `src/storyboard/**`, its specs and the W2 caller lines; it owns no shared file outside the final commit.
Exact per-slice file ownership is in `plan.md` "## Ownership". Boundary summary:

| Area | R29 owns | R29 never edits |
| --- | --- | --- |
| Entry | `src/storyboard/**` | `src/lib/**`, other `src/<entry>/**`, `src/diagrams/**` |
| Specs | `tests/unit/storyboard-*`, `tests/unit/components/storyboard-*`, `tests/integration/storyboard-packaging.spec.ts`, `tests/playwright/storyboard-*` | `tests/unit/surface.spec.ts`, `tests/unit/rendering.spec.tsx`, `tests/unit/styling/styles-bundle.spec.ts` |
| W2 callers | imports/names in `demo/pages/StoryboardPage.tsx`, CSS import line in `demo/main.tsx` | demo layout/page rewrite (R33) |
| W3 shared (final commit) | `src/tailwind.lib.css`, `src/assets/core.css`, `package.json` (remove styles export only), `scripts/bundle-styles.mjs` (remove storyboard block), `README.md` storyboard section | dependency fields, i18n catalogs, `register-defaults.ts`, program roadmap/inventory/scopes |

## Slices

- **S1 - entry shape, theme, DOM, completion, engine, surface and registration (C1-C10, C24):**
  `storyboard-tutorial.types.ts`, `theme.ts`, `storyboard-tutorial.dom.ts`, `storyboard-tutorial.completion.ts`,
  `storyboard-tutorial.engine.ts`, `register-storyboard.ts`, `public-api.ts`, `index.ts`; specs
  `storyboard-dom`, `storyboard-completion`, `storyboard-engine`, contract/pattern and theme-parity; deletes old
  files at the end of the slice.
- **S2 - serialization, service, focus and message strategies (C11-C14):**
  `storyboard-tutorial.serialization.ts`, `storyboard-tutorial.service.ts`, `storyboard-tutorial.focus.ts`,
  `storyboard-tutorial.message.ts`; specs `storyboard-serialization`, `storyboard-service`, `storyboard-focus`,
  `storyboard-message`.
- **S3 - host component, stories, README and component spec (C15-C19):**
  `DecafStoryboardTutorial.tsx`, `DecafStoryboardTutorial.stories.tsx`, component `README.md`, entry `README.md`,
  `tests/unit/components/storyboard-tutorial.spec.tsx`, registration/story assertions in the contract spec.
- **S4 - callers, replacement specs, shared files and row gates (C20-C23):** W2 demo edits, updated
  subpath-isolation/packaging/Playwright specs, deletion of `storyboard-component`/`storyboard-store` specs, final
  shared commit, every row gate and the Storybook visual-check record.

## Fixed test names and counts

The exact names and counts are fixed in `checks.md`:
dom 3, completion 33, engine 35, serialization 15, focus 28, message 11, service 25, tutorial 58, contract 9,
theme parity 1, subpath isolation 6, packaging 4, Playwright 17 (a11y 3, blocking 2, completion 4, labels-i18n 3,
placement 1, tour 4). The old `tests/unit/storyboard-component.spec.tsx` (30) and `storyboard-store.spec.tsx` (20) are
deleted; the old `storyboard-completion.spec.ts` (23), `storyboard-engine.spec.ts` (29), `storyboard-subpath-isolation`
(6) and `storyboard-packaging` (6) are rewritten to the new counts.
