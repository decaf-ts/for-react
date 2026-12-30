# REPORT - R29 storyboard

**Base commit:** d42839210fd30e6b0f590e90489b445699e421cd

## Playbook

feature

## Decision

Chosen lens: **at the boundary (P2)** for all five shape forks (`evidence/PROPOSALS.md`).

- Fork A chose P2: rebuild `src/storyboard/` to the reference folder layout and naming: `DecafStoryboardTutorial`
  under `src/storyboard/components/storyboard-tutorial/`, `StoryboardTutorialService`, the framework-neutral modules
  (`storyboard-tutorial.{types,dom,completion,engine,focus,message,serialization,service}.ts`), `theme.ts`, component
  README and story, entry `register-storyboard.ts` with idempotent `registerStoryboardComponents()` for
  `ngx-decaf-storyboard-tutorial` as `display`, and a 59-runtime-name `public-api.ts`; old `StoryboardTutorial`,
  `StoryboardTutorialComponent`, `StoryboardTutorialStore`/factory/singleton names and files are deleted. P1 (keep
  old names/30-key surface) lost on AD-015/W6/E2 and the inventory target; P3 (shared tour framework under `src/lib`)
  lost on ownership and speculative reuse.
- Fork B chose P2: `theme.ts` keeps the 19 reference hook slots plus the 11 SCSS-only bubble/button/blur hook slots,
  preserving every reference hook class string verbatim and appending Tailwind utilities ported from
  `storyboard-tutorial.component.scss` (palette tokens, `dark:` over `dcf-palette-dark`, focus/forced-colors/
  reduced-motion); contexts carry optional `theme?: IStoryboardTutorialTheme` so strategies prefer the merged override;
  delete `src/storyboard/storyboard.css`, add `@source "./storyboard/**/*.{ts,tsx}";` to `src/tailwind.lib.css`,
  regenerate `src/assets/core.css`, remove `./storyboard/styles.css` and the `scripts/bundle-styles.mjs` storyboard
  block, and drop the CSS import from `demo/main.tsx` and READMEs. P1 (keep CSS/hook-only theme) lost on C2/C4; P3
  (per-entry Tailwind build) lost as new machinery for utilities the root `styles.css` already ships once sourced.
- Fork C chose P2: port the reference imperative strategies: `TutorialBlurExclusion` panel-based blur around targets
  + anchor + resolved step target with rAF-coalesced repaint/cleanup, `FadeFocusStrategy` using it,
  `HighlightFocusStrategy`, `SpotlightFocusStrategy` fixed layer/outline/badge/arrow/hint, `tutorialActionHint`,
  `BubbleMessageStrategy` dialog/focus trap/Escape/requireAction-disabled controls/11 labels,
  `GuideCalloutMessageStrategy` numbered action header; text-only rendering and merged theme classes. P1 (keep
  overlay backdrop-filter fade and old two strategies) lost on the reference blur/spotlight/callout/hint contract;
  P3 (generic overlay package under `src/lib`) lost on ownership.
- Fork D chose P2: `StoryboardTutorialService` wraps the reference engine (`currentScenario`, `requireAction` gating
  and action authorization), exposes snapshot subscription, singleton/factory/five hooks, `trigger()` validation/
  abort-replace/runningScenario and best-effort persistence; serialization validates shape/strategies/limits with
  `BadRequestError`; `DecafStoryboardTutorial` portals to `document.body` while running (SSR/StrictMode safe), uses
  safe DOM helpers, resolves labels/hints via `useTranslate` + catalog keys, follows language/dark mode, traps/restores
  focus, emits callbacks + `node.emit` reference output names and exposes `start/next/previous/abort/end/complete`
  through a React 19 ref handle. P1 (keep in-place host/store prop/no serialization) lost on C7/C8/C10-C18; P3
  (generic serialized-flow runtime) lost on ownership.
- Fork E chose P2: write the fixed specs in `checks.md` (dom 3, completion 33, engine 35, serialization 15, focus 28,
  message 11, service 25, tutorial 58, contract 9, parity 1, isolation 6, packaging 4), delete the old
  component/store specs, keep the 17 Playwright cases green, ship the 20 named stories, update READMEs and apply only
  minimal W2 name/import edits in `demo/pages/StoryboardPage.tsx` and `demo/main.tsx`. P1 (old specs, no W2) lost on
  W2/W5 and fixed proof names; P3 (rebuild demo page now) lost on R33 ownership.

Angular-exclusive library assessment: the reference storyboard imports only Angular framework pieces
(`@angular/core`, `@angular/common`), `@decaf-ts/db-decorators` errors, `@decaf-ts/for-angular` helpers
(`NgxMediaService`, `NgxTranslateService`, `generateRandomValue`, `AngularEngineKeys`, `IDecafComponent`, `Dynamic`),
the framework-neutral `@decaf-ts/ui-decorators` type, and test/story tooling (`@angular/core/testing`,
`@storybook/angular-vite`, `storybook/test`, `vitest`). No third-party Angular-exclusive library exists in the
storyboard runtime (no CDK, Ionic or vendor). Every dependency maps to React 19 or a shipped for-react equivalent
(`useRgxBase`/`useTranslate`, `useId`, `useImperativeHandle`, `createPortal`, `useSyncExternalStore`,
`mergeTheme`/`ThemeOverride`, `ReactEngineKeys`, `RgxRenderingEngine.registerComponent`, `IRgxNode.emit`, Jest/RTL,
`@storybook/react-vite`); the reference SCSS maps to Tailwind utilities in `theme.ts`. **No component is excluded and
no vendor is added.** (`evidence/PLAN.md`)

DECISION FLAGGED FOR REVIEW: R29 planned/built without waiting for R16 vs waiting for R16 - R29 has no logical
dependency on R16: it owns only `src/storyboard/**` and its specs/W2 lines, touches no R16-owned shared file, and every
reused hook/helper/registry is already shipped on the branch (`evidence/PLAN.md`).

DECISION FLAGGED FOR REVIEW: no component exclusion - every reference dependency has a framework-neutral or shipped
for-react equivalent (no Angular-exclusive library without a core exists in storyboard) vs excluding a component or
substituting a vendor - the assessment above covers every import; app page/demo features are deferred by the owner,
not excluded for a library reason.

DECISION FLAGGED FOR REVIEW: `theme.ts` preserves every reference hook class string verbatim and extends each slot
with Tailwind utilities ported from the reference SCSS (plus 11 SCSS-only hook slots) rather than copying a hook-only
byte-equal theme - C4 requires Tailwind utilities and deletion of `storyboard.css`, while the reference styles live in
SCSS; the hook class contract stays stable and the parity spec checks it slot by slot.

DECISION FLAGGED FOR REVIEW: focus/message contexts gain optional `theme?: IStoryboardTutorialTheme` and strategies
prefer `context.theme` slots over imported theme constants vs strategies using constants only - C2/C11 require the
component's `mergeTheme` override to reach every theme slot; the optional field is additive to the reference contract.

DECISION FLAGGED FOR REVIEW: rename `StoryboardTutorialStore` to `StoryboardTutorialService` (with
`storyboardTutorialService`/`createStoryboardTutorialService`/hooks and an optional `service` host prop; remove old
`StoryboardTutorial`/`StoryboardTutorialComponent`/store names and `instanceId`/`store` props) vs keeping old
names/aliases - AD-015/W6, the inventory target class `StoryboardTutorialService` and POLICY E2/E3 require the new
component name, explicit registration and no aliases; the module singleton + hooks avoid editing shared
`RgxServicesProvider`.

DECISION FLAGGED FOR REVIEW: host portals to `document.body` while running and restores its placement on stop/destroy,
and exposes `start/next/previous/abort/end/complete` through React 19 `ref` + `useImperativeHandle` (no `forwardRef`)
vs keeping the in-place host and no imperative handle - the reference README viewport contract and C9/component skill
require the portal behavior and imperative API without `forwardRef`.

DECISION FLAGGED FOR REVIEW: keep the existing React `clearPersisted()` behavior that always removes the
`TUTORIAL_STORAGE_KEY` even when `persist:false`, instead of the Angular `writeSnapshot(null)` short-circuit - this
is an existing documented improvement that prevents stale context leakage and does not change the persisted shape.

DECISION FLAGGED FOR REVIEW: W2 minimal edits to R33-owned `demo/pages/StoryboardPage.tsx` and the `storyboard.css`
import line in `demo/main.tsx` vs leaving them on removed names - W2 requires updating callers of removed symbols and
W5 keeps the branch green; the full demo page rebuild stays with R33.

## Throughput

- **Blocking first steps:** S1 fixes the data/theme/DOM/completion/engine contract first because S2 (service,
  serialization, strategies) and S3 (host, stories, README) import those types, theme slots and helpers.
- **Independent workstreams:** R29 is one component row (one component `DecafStoryboardTutorial`, one service
  `StoryboardTutorialService`), so the up-to-three concurrent component-row budget is not split into extra rows. After
  S1, S2 and S3 have disjoint file ownership and can run concurrently against the frozen S1 contract; S4 integrates
  callers, shared files, specs and gates.
- **Shared mutable state:** W3 shared files (`src/tailwind.lib.css`, `src/assets/core.css`, `package.json`,
  `scripts/bundle-styles.mjs`, `README.md`) and the W2 demo lines are edited only in the final commit of the row on
  top of the branch tip; `src/lib/**`, other entries (`src/kanban/**`, `src/scrum/**`, ...), `src/diagrams/**`,
  `register-defaults.ts`, `surface.spec.ts` and i18n catalogs are never touched; unrelated concurrent work is
  preserved.
- **Smallest safe decomposition:** S1 foundation (C1-C10, C24), S2 runtime/strategies (C11-C14), S3 host/stories/docs
  (C15-C19), S4 callers/specs/shared/gates (C20-C23); fixed test names and counts in `checks.md` (dom 3, completion
  33, engine 35, serialization 15, focus 28, message 11, service 25, tutorial 58, contract 9, parity 1, isolation 6,
  packaging 4, Playwright 17).

## Baseline gates

Not measured in this planning run: the isolated worktree has no `node_modules/` and no program `workdocs/ai/` tree,
and the task forbids heavy global gates and writes outside `workdocs/ai/specs/features/storyboard/`. Details in
`evidence/baseline-gates.md`:

- Base target `d42839210fd30e6b0f590e90489b445699e421cd` (`DECAF-895_newForReact`); isolated worktree HEAD
  `9b911528051f4644d990412477e1e4bbd4e92296`.
- Static test inventory of the old storyboard area: unit `storyboard-completion` 23, `storyboard-component` 30,
  `storyboard-engine` 29, `storyboard-store` 20, `storyboard-subpath-isolation` 6; integration
  `storyboard-packaging` 6; Playwright 17 (a11y 3, blocking 2, completion 4, labels-i18n 3, placement 1, tour 4).
- No Graphify/CodeGraph index (`.codegraph/` and `graphify-out/` absent); mapping used direct source inspection and
  the read-only for-angular reference checkout at `f76b53cf8df84b4fab73deafa1a051dd01be450e`.
- The implementer records the real shared-tree baseline and runs every row gate (`plan.md` AC23, `checks.md` C23),
  including the Storybook visual check, after the row lands.

## Complexity

- Score: 8
- Justification: one large React host plus a new runtime service/hooks and a reference-sized framework-neutral engine,
  completion resolver, safe DOM helpers, panel-based blur exclusion, spotlight/highlight/fade focus strategies,
  bubble/callout message strategies, JSON serialization/validation with seven limits and runtime `trigger()`; a
  Tailwind `theme.ts` replacing a 130-line stylesheet with export/bundle/README/demo updates; portal/focus-trap/
  focus-restore/imperative-ref/node-emit/i18n-hint/dark-mode host semantics; 59-name public surface replacing a
  30-name aliased surface; about 220 fixed unit/component proofs plus 17 Playwright cases replacing the old suites; no
  data migration and no dependency change.

## Regression test

required: the existing `tests/unit/storyboard-subpath-isolation.spec.ts`, `tests/integration/storyboard-packaging.spec.ts`
and Playwright `tests/playwright/storyboard-*.spec.ts` (17 cases) guard the `./storyboard` package surface, subpath
isolation, persistence/blocking/completion/labels/placement/tour consumer screens; the new/rewritten
`tests/unit/storyboard-{dom,completion,engine,focus,message,serialization}.spec.ts`,
`tests/unit/storyboard-service.spec.tsx`, `tests/unit/components/storyboard-{tutorial,contract}.spec.tsx` and
`storyboard-theme-parity.spec.ts` guard the engine/completion/requireAction behavior, serialization limits, service
trigger/persistence/hooks, blur exclusion/spotlight/callout strategies, host portal/focus/i18n/dark/node/theme
contract, registration and entry surface; `npm run build:prod && npm run test:lib` and `npm run build-storybook` guard
the emitted package surface and the 20 stories. `checks.md` C21 is the added check whose proofs include those guard
specs and gates.

## Storyboard visual check

Recorded by the S4 integration lane (`evidence/R29-INTEGRATION.md`). The built Storybook
(`npm run build-storybook`) was served statically and the `AutoStart` story plus the
`colorScheme:dark` global were checked at 1280x900 and 375x812:

- Light (1280 px and 375 px): host portal expands to the viewport, overlay dims the page,
  the bubble sits below the `#story-target` anchor with readable title/content/progress,
  the primary `Finish` control renders with the primary palette and `Skip` stays muted.
- Dark (1280 px and 375 px, `dcf-palette-dark`): the bubble and controls switch to the
  dark surface/text palette; contrast and layout hold at both widths.
- The visual pass caught two Tailwind utility collisions that unit tests do not see: the
  `active` slot needed `block!` to beat the root `hidden` utility, and the
  `bubblePrimary`/`bubbleClose` overrides needed important utilities to beat
  `bg-transparent`/`border-gray-300`/`px-*` from the base `bubbleButton` slot. Fixed in
  `theme.ts`; no screenshots are committed.

## Fix lane (R29-REVIEW follow-up)

Addressed `evidence/R29-REVIEW.md` (CHANGES REQUESTED); full evidence in `evidence/R29-FIX.md`.

- Major: `bubbleProgress` contrast fixed in `src/storyboard/components/storyboard-tutorial/theme.ts`
  (`text-xs text-gray-600 dark:text-gray-400` avoids the 4.47:1 `opacity-60` failure; 7.56:1 light / 6.99:1 dark) and
  mirrored in `demo/styles.css` (`color: var(--app-muted)`, 6.26:1 light / 7.79:1 dark).
- Note: `checks.md` C24 dependency proof now targets Angular-only/prohibited vendor packages (excludes the pre-existing
  allowed `@ionic/react`); AC24 criterion in `plan.md` unchanged.
- Playwright storyboard suites now runnable and green: 17 passed (a11y 3, blocking 2, completion 4, labels-i18n 3,
  placement 1, tour 4), axe `unexpected=0` in idle/running/completed states.
- Gates at fix head: lint 0, tsc 0, storyboard unit 228 passed (12 suites), `test:all` rerun 354 suites / 3929 tests
  passed (first run hit transient stale concurrent `lib/` artifacts), `build:prod` 0, `test:lib` OK, `build-storybook` 0,
  `build:demo` 0.

## Tokens

- planner: not available
- implementer (R29 components): not available
- implementer (R29 integration): not available
- implementer (R29 fix): not available

STATUS: DONE
