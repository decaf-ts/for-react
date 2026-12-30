# REPORT - R28 gantt

**Base commit:** d42839210fd30e6b0f590e90489b445699e421cd

## Playbook

feature

## Decision

Chosen lens: **P2 at the boundary** for all six shape forks (`evidence/PROPOSALS.md`).

- Fork A chose P2: keep the existing POLICY P2 mapping `dhtmlx-gantt` for `@worktile/gantt`, load it lazily in a
  browser effect, and port the complete reference contract onto the existing adapter: 35-slot theme/types/helpers/
  locale, dhtmlx mapping with groups/hour/dependencies, reference shell/states/canvas/detail markup, portal-rendered
  ReactNode `renderBar`, palette-only vendor CSS and the React task detail model/handler. P1 (patch the old static
  wrapper) lost because the reference contract requires rewriting most of the file and leaves old aliases/types/CSS;
  P3 (new shared engine or new vendor) lost on ownership, YAGNI and forbidden substitution. **Dependency
  determination:** `@worktile/gantt` is Angular-exclusive with no framework-neutral core. POLICY P2 already maps
  `dhtmlx-gantt` for it, and that dependency is already installed and used by `src/gantt`; the plan proposes no new
  substitution and excludes no component/capability. No `@worktile/gantt` or `date-fns` import enters `src/gantt`;
  optional `date-fns`/`@date-fns/tz` peers stay declared and unused.
- Fork B chose P2: `DecafGantt` in `src/gantt/components/gantt/` with the reference props/defaults/unions,
  controlled props, E8 callbacks + model-write callbacks + `node`, render props `renderBar`/`renderTaskDetail`/
  `renderEmpty`, React 19 `ref` handle, type-only `theme.ts` with the 35 reference slots byte-equal, mergeTheme,
  `useId` fallback, reference root/toolbar/states/canvas/detail/help/live markup composing library controls, 29 story
  names and READMEs; old `Gantt.tsx`, `gantt.types.ts`, `gantt.css` and aliases removed. P1 (in-place/rebuilt aliases)
  lost AD-015/C1/C2/C6/C9/W6; P3 (generic hook layer) lost on speculative abstraction.
- Fork C chose P2: controlled `items`/`selectedId`/`viewType`/`locale`/`refreshing`; selection/scale clicks report
  `onSelectedIdChange`/`onViewTypeChange` plus `node.emit` and never self-mutate; one validation path for
  `applyDateChange`/`setProgress`, keyboard, drag and detail with exact reference reason order and no item mutation;
  eight event callbacks + original `node.emit` names; reference keyboard/shortcuts/announcements/focus/locale/i18n/
  dark/group/autoHeight/today/bar contracts. P1 (uncontrolled old behavior) lost required behavior; P3 (dual
  uncontrolled state machine) contradicts E4/E7 and the controlled contract.
- Fork D chose P2: port `GanttTaskDetailModel`/`GanttTaskDetailHandler` as a React decorated model with
  `@uimodel("ngx-decaf-crud-form")`, `@uielement` date/input fields, `@uion`/`@uihandlers`,
  `RgxRenderingEngine.getDecorators`, `DecafRenderer`/`DecafCrudForm`, `RgxEventHandler` and
  `RgxFormControl.setErrors`; one model/host per edited task, translated prefill, milestone `end` drop, same
  validation/commit path, field error-slot rejection, READ after read-only/disabled, projected detail after built-in
  fields; ReactNode `renderBar` via portal with no HTML string sink. P1 (prop-only old detail/string bars) lost
  inventory and reference detail/security contracts; P3 (shared task-edit engine in `src/lib`) lost on ownership.
- Fork E chose P2: `public-api.ts` exports exactly fourteen runtime names (component, registration, theme, two
  constants, nine helpers) plus reference types and props/handle types; `register-gantt.ts` exports idempotent
  `registerGanttComponents()` registering `ngx-decaf-gantt` as `display`; `index.ts` stays a side-effect-free barrel;
  old aliases/constants/leaked mapping exports/files removed. P1 (keep aliases/leaked exports or edit
  `register-defaults.ts`) lost W6/E2/E3/W3; P3 (shared registration convention) lost on ownership/scope.
- Fork F chose P2: delete old BEM `gantt.css`; add palette-only `src/gantt/gantt.vendor.css` for dhtmlx internal
  selectors; keep `./gantt/styles.css` export and bundle block; add Tailwind `@source "./gantt/**/*.{ts,tsx}"` and
  regenerate `src/assets/core.css` in the final shared commit; migrate `demo/pages/GanttPage.tsx` imports/props;
  rewrite/add nine fixed specs (119 tests) and delete old `tests/unit/gantt.spec.tsx`; leave package/dependency
  declarations untouched. P1 (keep old CSS/no Tailwind source/no new specs) lost C4/C1/guards; P3 (new CSS pipeline)
  lost on ownership and scope.

DECISION FLAGGED FOR REVIEW: `@worktile/gantt` is Angular-exclusive with no framework-neutral core, while the task
wording says to exclude affected capabilities without proposing substitutions, and POLICY P2 already maps
`dhtmlx-gantt` for it - this plan uses the existing policy mapping, excludes no component/capability, adopts no new
vendor and documents the assessment.

DECISION FLAGGED FOR REVIEW: groups, hour scale, today marker/now line, bar duration tags and built-in detail are
implemented on the existing dhtmlx adapter (synthetic group rows, custom scale/CSS/DOM decoration and React detail
model) rather than excluded - the reference contract is portable and current jsdom specs already drive the real dhtmlx
renderer; P2 also requires the heavy vendor to load lazily.

DECISION FLAGGED FOR REVIEW: `items`, `selectedId`, `viewType`, `locale` and `refreshing` are controlled React props;
selection/scale clicks emit `onSelectedIdChange`/`onViewTypeChange` plus `node.emit("selectedIdChange"|"viewTypeChange")`
and never self-mutate; `items`, `locale`, `refreshing` remain host-owned - Angular `model()` self-writes do not exist in
React props (E4/E7/C9); the host must apply selection/viewType callbacks for the visual state to change.

DECISION FLAGGED FOR REVIEW: `GanttTaskDetailModel`/`GanttTaskDetailHandler` are ported with React engine decorators,
`DecafRenderer`/`DecafCrudForm`, `RgxEventHandler` and `RgxFormControl.setErrors` instead of Angular `AbstractControl`
validators/`NgxEventHandler` - the React engine already materializes `@uimodel`/`@uielement`/`@uion`/`@uihandlers`, and
`RgxFormControl` carries the same errors/dirty/touched surface; reference detail behaviors are preserved 1:1.

DECISION FLAGGED FOR REVIEW: `renderBar` returns `React.ReactNode` rendered through a React portal into the vendor bar
host; `renderTaskDetail`/`renderEmpty` render inline; no raw HTML string sink - inventory maps the directives to render
props, C9/S1/S2 forbid HTML sinks and the old string-returning `renderBar` cannot hold the ReactNode contract.

DECISION FLAGGED FOR REVIEW: old BEM `src/gantt/components/gantt/gantt.css` is deleted and replaced by palette-only
`src/gantt/gantt.vendor.css` for dhtmlx internal selectors (the React equivalent of the reference component SCSS);
`./gantt/styles.css` export and the gantt bundle block stay because consumers need vendor-internal CSS, while shell
and theme slots use Tailwind and the final shared commit adds the `@source` line and regenerates `src/assets/core.css`.

DECISION FLAGGED FOR REVIEW: the reference has two story files (24 + 5 stories); for-react folds all 29 story names into
the single `DecafGantt.stories.tsx` required by C1/AD-008.

DECISION FLAGGED FOR REVIEW: the reference locale adapter uses `date-fns` for Portuguese and vendor locale tables; the
React adapter uses bundled dhtmlx locale keys plus a local Portuguese table without importing date-fns. Optional
`date-fns`/`@date-fns/tz` peer declarations stay in `package.json`/`package-lock.json` untouched (no dependency change
or install allowed).

DECISION FLAGGED FOR REVIEW: `demo/pages/GanttPage.tsx` receives only the minimal W2 import/symbol/prop/locale/CSS
migration (`DecafGantt`, new callbacks, locale strings, `gantt.vendor.css` + dhtmlx vendor CSS); page controls/task data
stay as they are and no page features are added - R33 owns the demo rebuild.

DECISION FLAGGED FOR REVIEW: the final shared commit edits `src/tailwind.lib.css` (adds the gantt `@source`) and
regenerates `src/assets/core.css` from the merged file on top of the branch tip, preserving concurrent rows' lines;
`package.json`, `scripts/bundle-styles.mjs` and `tests/unit/styling/styles-bundle.spec.ts` stay unchanged for gantt;
`inventory.md` stays unedited (its lines align with this plan; old CSS/aliases note recorded here).

## Throughput

- **Blocking first steps:** S1 (`theme.ts` merge, `gantt.utils.ts`, `gantt-mapping.ts` rewrite, `gantt-locale.ts`,
  task detail model/handler, deletions, utils/mapping/locale/detail/parity specs) lands first because the component,
  stories, specs and packaging import the helpers/types/theme. S2 (`DecafGantt.tsx`, READMEs, 29 stories,
  registration/public-api, component/SSR specs) consumes S1. S3 (demo page migration, vendor CSS, Tailwind source + core
  CSS, packaging/demo specs, docs, gates, visual check) closes the row and edits the shared Tailwind/core lines last.
- **Independent workstreams:** within one implementer the slices are serial (one component and one shared theme/helper
  surface). The pure helpers/mapping/locale/detail surface could be prepared in parallel once names are fixed, but the
  task keeps a single thread. Externally R28 is valid in parallel with other component rows (kanban/scrum, in-progress
  R19-R27) and uncommitted R13-R15 work because it owns only `src/gantt/**`, its specs and the `GanttPage` W2 lines,
  imports shipped library pieces and never edits `src/lib/**`; the shared Tailwind/core lines are the only serialization
  points.
- **Shared mutable state:** W3/W2 files edited once in the final commit on the branch tip, preserving concurrent
  lines: `src/tailwind.lib.css` and `src/assets/core.css` (regenerated last); no package/bundle/dependency edit.
- **Smallest safe decomposition:** one implementer, three slices matching `checks.md` (S1 pure/detail modules, S2
  component/entry, S3 callers/styles/specs/gates), one commit per slice, fixed test names and counts (utils 12, mapping
  12, locale 3, detail 9, component 66, ssr 2, parity 1, packaging 6, demo 8 = 119).

## Complexity

- Score: 8
- Justification: one large React component rewritten to the for-angular contract (reference shell/markup, 35 theme
  slots, six scales, groups, autoHeight, today markers, eight event callbacks + two model-write callbacks + node emit,
  date/progress validation ladders, keyboard/a11y/live announcements, ReactNode portal bars, built-in offcanvas detail
  with decorated model/handler), a pure helper module, dhtmlx mapping rewrite with groups/cycles/timeline, locale
  adapter, palette-only vendor CSS adapter for dhtmlx internals, entry surface with old component/types/CSS/aliases and
  leaked internals removed, explicit registration, 29 stories, two READMEs, demo caller migration, Tailwind source/core
  CSS shared lines, nine rewritten/new specs (119 tests) and packaging/guards; no new dependency, no data migration and
  no `src/lib/**` file touched.

## Regression test

required: the fixed specs `tests/unit/gantt-utils.spec.ts` (12 cases), `tests/unit/gantt-mapping.spec.ts` (12),
`tests/unit/gantt-locale.spec.ts` (3), `tests/unit/gantt-task-detail.spec.ts` (9),
`tests/unit/components/gantt.spec.tsx` (66), `tests/unit/components/gantt-theme-parity.spec.ts` (1),
`tests/unit/gantt-ssr.spec.tsx` (2), `tests/integration/gantt-packaging.spec.ts` (6) and
`tests/integration/gantt-demo.spec.tsx` (8) guard the helper/validation surface, mapping/groups/dependencies, locale
resolution/pt table, detail model/handler routing/rejections, component props/markup/theme/keyboard/events/date-progress
validation/detail/accessibility/registration, theme parity, SSR vendor isolation, fourteen-name dual-format packaging
surface and demo migration; the guard specs (`surface`, `rendering`, `theme-contract`, `theme-parity`, `styles-bundle`,
`for-react-declaration-resolution`), the five POLICY S2 specs and the row gates/browser checks stay green. `checks.md`
C1-C19 carry the proofs.

## Baseline gates

Measured 2026-12-30 at base `d42839210fd30e6b0f590e90489b445699e421cd` with the concurrent working-tree changes
preserved; details in `evidence/baseline-gates.md`.

- Scoped ESLint (`src/gantt`, `tests/unit/gantt.spec.tsx`, `tests/unit/gantt-ssr.spec.tsx`,
  `tests/integration/gantt-demo.spec.tsx`, `demo/pages/GanttPage.tsx`) - exit 0, `ESLint: No issues found`
- Scoped Jest (existing gantt unit/SSR/demo specs) - exit 0, `Test Suites: 6 passed, 6 total`,
  `Tests: 188 passed, 188 total` (7.864 s)
- Program gate `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` - exit 0
  (`ok: 34 rows, 357 for-angular sources, 25 contracts`)
- Reference delta - for-angular `de3acd1f` (read-only), only `gantt.component.spec.ts` waitFor change from pin
  `b618a724`; no reference behavior/path changes
- Full `npm run lint`, `npx tsc --noEmit -p tsconfig.json`, `npm run test:all`,
  `npm run build:prod && npm run test:lib`, `npm run test:circular`, `npm run build-storybook` and
  `npm run build:demo` were not run by the planner (concurrent delegates on the shared tree; task forbids heavy global
  gates and build commands write generated output outside the planning folder) - the implementer runs every row gate.

## Live scenario

Pass predicate: on the migrated demo page (or the Gantt stories), `<DecafGantt>` renders the `.dcf-gantt` region with
the translated accessible label and help description, a toolbar with six scale buttons (`day week month quarter year
hour`, `aria-pressed`, roving tab index) and a disabled/enabled Edit button, loading/error/retry/empty states, a canvas
with side rows (color dot, title, locale range, progress), group rows when `config.group` declares ids (caret, title,
count, ungrouped fallback) and a bar per mapped task (focusable button with accessible label/pressed/disabled/shortcuts,
duration tag `2 d · 55%` or hour precision, milestone diamond/date); clicking a scale emits `onViewTypeChange` and
`node.emit("viewTypeChange")` without mutating the prop; selecting a bar (Enter/Space/click) emits `onTaskSelected` and
`onSelectedIdChange`; E/double click/Edit/`requestTaskEdit` emits edit-requested and opens the non-modal offcanvas with
translated start/end/progress fields (single date for milestone), immediate commits/rejections through the same
callbacks/outputs, rejection text in the field error slot, Escape/close focus return and close on task removal; Alt+Arrow
and Alt+Shift+Arrow move/resize, `[`/`]` step progress, drag ends emit reason `drag`, readonly/disabled/non-editable/
milestone/invalid-date/unchanged/dependency/unknown rejections emit no accepted event; bar duration/today/now markers,
autoHeight, locale/app-language/pt, dark palette class, all 35 theme slots, WCAG 2.2 AA names/roles/focus/live
announcements and palette-only vendor CSS are rendered; SSR emits the placeholder without loading dhtmlx. On the spec
route this is covered by `checks.md` C1-C19 and the Storybook visual check recorded by the implementer.

## Tokens

- planner: not available (harness exposes no token report for this run)
- implementer: not available (harness exposes no token report for this run)
- reviewer: not available

## Planner completion

Classification: spec route (feature playbook). Written planning artifacts only under
`workdocs/ai/specs/features/gantt/`:

- `plan.md` - 16 EARS criteria in 3 slices, 6 one-way doors, Shape with path/drawing/`Data: none`/chart, Surface
  `None`, Assumptions (flagged decisions + confirmed points), Differences from the source, Sources, Skills, Complexity
  (8) and Regression test (`required`). `validate_plan.py`: exit 0 (0 errors, 0 warnings).
- `checks.md` - 19 checks in 3 slices, fixed test names/counts (utils 12, mapping 12, locale 3, detail 9, component 66,
  ssr 2, parity 1, packaging 6, demo 8 = 119), Coverage join (14 sets including 35 theme slots, 50 props/callbacks,
  rejection reasons, 29 stories, 14 runtime exports, 26 types, removed symbols/files), Swept (9 dimensions), Handoff.
  `validate_checks.py`: exit 0 (0 errors, 23 warnings - lone command/grep proofs and build-only gate selectors, same
  class as prior rows).
- `evidence/baseline-gates.md`, `evidence/reference-delta.md`, `evidence/PLAN.md`, `evidence/PROPOSALS.md`.
- `IMPLEMENTER-PROMPT.md` and `REVIEWER-PROMPT.md` - feature playbook steps, slice boundaries, fixed counts, file
  ownership and Code map (`First query: no index - use the paths below.`).
- Dependency determination: `@worktile/gantt` is Angular-exclusive without a framework-neutral core; POLICY P2 already
  maps `dhtmlx-gantt` for it and the dependency is already installed/used by the existing entry, so no component or
  capability is excluded and no new substitution is proposed; optional `date-fns`/`@date-fns/tz` peers stay untouched.
  Flagged for review.
- Parallel execution, controlled model props, React detail model/handler adaptation, portal renderBar, palette-only
  `gantt.vendor.css`, 29-story fold, demo migration and shared Tailwind/core commit are flagged for review; concurrent
  working-tree files were preserved, no code change, no commit, no push, no dependency install, no worktree, no
  subagent and no shared edit; only this spec folder was created.
- Reference: for-angular `de3acd1fda8ddd8d310d4578fbb5ad29f69523df`; `src/gantt/` differs from the roadmap pin `b618a724`
  only by the spec waitFor fix (`evidence/reference-delta.md`); `inventory.md` not edited (its lines align, old CSS/
  alias notes recorded here).
- Baseline: scoped lint, scoped Jest (6 suites / 188 tests) and program gate green; heavy global gates not run per task
  (flagged; implementer runs every row gate). Documented symbols: none (planning artifacts only; the implementer will
  document the helpers, types, theme, component, props, handle, detail model/handler and registration).

STATUS: DONE

## Implementer report (R28 integration lane)

Finished the S3 shared integration on top of `evidence/R28-COMPONENTS.md`; no commit, push, install, worktree,
subagent or secrets. Full proof log: `evidence/R28-INTEGRATION.md`.

### What was changed and why

- `src/tailwind.lib.css` - added `@source "./gantt/**/*.{ts,tsx}";` beside the concurrent sources; `src/assets/core.css`
  regenerated with `npm run build:lib-css` from the merged file (concurrent rows' utilities preserved).
- `demo/pages/GanttPage.tsx` - migrated imports/CSS to `dhtmlx-gantt/codebase/dhtmlxgantt.css` +
  `../../src/gantt/gantt.vendor.css`, component `DecafGantt`, locale values `en`/`de`/`ja`/`ru`/`zh`/`zh-Hant`,
  `onSelectedIdChange`, ReactNode `renderBar` and the existing callbacks; controls/task data kept (minimal W2).
- `tests/integration/gantt-demo.spec.tsx` - rewritten to the eight fixed C18 tests over the real dhtmlx renderer.
- `tests/integration/gantt-packaging.spec.ts` - new six-test built-artifact spec (dual ESM+CJS export, fourteen runtime
  exports in ESM/CJS, no dhtmlx/Angular vendor/date-fns load, root CJS/ESM isolation).
- `src/gantt/components/gantt/DecafGantt.tsx` - the selection effect calls `syncBarHosts()` before `decorateBars()`:
  a controlled `selectedId` update made dhtmlx replace the selected bar host without `data-gantt-task-id`, breaking
  the next keyboard action; now the host is re-registered before decoration.
- `src/gantt/components/gantt/gantt-task-detail.model.ts` - class decorators moved after `export` for the Storybook
  react-docgen Babel parser (TS/esbuild emit identical decorators).
- `src/gantt/gantt.vendor.css` - row/odd and `.gantt_container` backgrounds follow `--gantt-color-background`; at
  `max-width: 640px` the grid layout cell/resizer are hidden and the timeline cell spans 100%. Palette variables only.
- `.storybook/preview.ts` - imports the dhtmlx and gantt vendor stylesheets so gantt stories render with the
  consumer-required CSS (flagged; the C9 grep forbids the dhtmlx import under `src/gantt`).
- `package.json` (`./gantt`, `./gantt/styles.css`), `scripts/bundle-styles.mjs` (gantt bundle block) and
  `tests/unit/styling/styles-bundle.spec.ts` (`"gantt"`) were verified already correct and left untouched; the root
  `README.md` gantt section already matches the new entry and root docs belong to R33.

Documented symbols: no public symbol doc comments changed in this lane; component/theme/helper/model/registration
docs remain as recorded in `evidence/R28-COMPONENTS.md`.

### Gate results (final head)

- `npm run lint` - **exit 1, external**: 14 `no-unused-vars` errors in untracked concurrent files
  `src/terminal/components/terminal-{approval,emulator,question,surface}/Decaf*.tsx` and
  `tests/unit/components/scanner.spec.tsx`; scoped R28 lint exits 0.
- `npx tsc --noEmit -p tsconfig.json` - exit 0.
- `npm run test:all` - **exit 134, external at final head**: in-flight R31 `tests/unit/components/scanner.spec.tsx`
  fails 3 cases and in-flight R32 `src/terminal/components/terminal-question/DecafTerminalQuestion.tsx` loops with
  `Maximum update depth exceeded` until the Jest heap runs out. Earlier in this run, before those untracked R31/R32
  files appeared, `npm run test:all` was green: `Test Suites: 7 skipped, 336 passed, 336 of 343 total` /
  `Tests: 91 skipped, 3717 passed, 3808 total`. Reported, not fixed, per the R28 prompt.
- `npm run build:prod && npm run test:lib` - exit 0; `test:lib OK — 13 esm, 12 cjs and 50 declared targets verified`.
- `npm run test:circular` - exit 0, no circular dependency found.
- `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` - exit 0, `ok: 34 rows, 357
  for-angular sources, 25 contracts`.
- `npm run build-storybook` - exit 0, `Storybook build completed successfully`.
- `npm run build:demo` - exit 0, `✓ built in 18.80s`.
- `run guards` - `Test Suites: 6 passed, 6 total` / `Tests: 33 passed, 33 total`; `run s2` -
  `Test Suites: 5 passed, 5 total` / `Tests: 45 passed, 45 total`.
- Row specs (utils 12, mapping 12, locale 3, detail 9, component 66, parity 1, ssr 2, packaging 6, demo 8) -
  `Test Suites: 9 passed, 9 total` / `Tests: 119 passed, 119 total`.

### Storybook visual check

Opened `entries-gantt--default`, `entries-gantt--grouped-rows` and `entries-gantt--dark-mode` at 1280 px and 375 px in
light and dark Storybook `colorScheme` globals (12 temporary captures in `/tmp`, not committed; 0 console/page errors;
`bodyScrollWidth == viewportWidth`). First pass exposed missing vendor CSS in Storybook (fixed with the preview imports)
and white rows/container in dark mode plus a squeezed 375 px timeline (fixed in `gantt.vendor.css`); final pass renders
correct light/dark surfaces, readable dark rows, hidden side table and full-width timeline cell at 375 px, with
compressed week-scale tick captions due to the vendor's fixed chart width. No screenshots are committed.

### Concurrent work preserved

R13-R15 preserved; R19-R27 preserved; R31 scanner and R32 terminal files left untouched and reported as external gate
failures above.

### Flagged decisions

- DECISION FLAGGED FOR REVIEW: edited `.storybook/preview.ts` (outside Files to change) to import the dhtmlx and
  gantt vendor CSS, so the gantt stories render styled and the visual check is meaningful; alternative was a
  story-level dhtmlx import, forbidden by C9's `^import .*dhtmlx-gantt` grep under `src/gantt`.
- DECISION FLAGGED FOR REVIEW: added `syncBarHosts()` in the `DecafGantt` selection effect to keep controlled
  selection working in the demo flow; alternative was weakening the demo test.
- DECISION FLAGGED FOR REVIEW: decorators after `export` in `gantt-task-detail.model.ts` for react-docgen; same
  emitted decorators in TypeScript.
- DECISION FLAGGED FOR REVIEW: palette-variable row/container backgrounds and 640 px layout-cell rules in
  `gantt.vendor.css` found by the visual check; alternative was recording the visual defects.
- DECISION FLAGGED FOR REVIEW: C18 locale test checks localized side-grid range labels and vendor calendar labels
  (column headers are catalog-driven); alternative was adding page-level header translations.
- DECISION FLAGGED FOR REVIEW: root `README.md` left untouched (already accurate; R33 owns root docs).

STATUS: DONE
