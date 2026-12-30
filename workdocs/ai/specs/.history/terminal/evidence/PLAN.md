# Planning notes - R32 terminal

## Classification

Spec route (feature playbook; more than ten non-test files, a new public entry surface and no upstream spec file for
the React port). R32 is a roadmap feature row: new `./terminal` entry with four components (approval, emulator,
question, surface), shared types, four themes, three emulator helpers, an adapter stylesheet, registration, packaging,
shared wiring and eight new spec files. It is not a bug fix, not a data migration and not a tiny-fix.

## Dependency determination (Angular-exclusive libraries)

No exclusion and no substitution for any of the four components.

The reference `src/terminal/` imports Angular framework modules (`@angular/core`, `@angular/common`),
`@ngx-translate/core`, the for-angular kit (`DcfButtonComponent`, `DcfIconComponent`, `DcfDropdownComponent`,
`DcfDropdownItemComponent`, `DcfInputFieldComponent`, `DcfPasswordFieldComponent`, `DcfCheckboxComponent`,
`DcfBadgeComponent`, `DcfEmptyStateComponent`, `AgentTranslateFallbackPipe`), for-angular helpers (`Dynamic`,
`NgxMediaService`, `mergeTheme`, `generateRandomValue`, `IDecafComponent`) and - only in the emulator - the
framework-neutral xterm.js packages `@xterm/xterm` (`^6.0.0`) and `@xterm/addon-fit` (`^0.11.0`) through lazy dynamic
imports with type-only static imports. No third-party terminal/approval/question/surface library is Angular-exclusive
without a framework-neutral core, and no terminal template uses an Ionic element (`ion-*` absent; POLICY I3 has no
terminal row, so no Ionic mapping applies; the React kit is composed as-is).

The React port uses the shipped React kit and helpers:

- `useRgxBase` (`src/lib/hooks/useRgxBase.ts:74`), `useTranslate` (`src/lib/services/RgxContext.tsx:161`),
  `mergeTheme` / `ThemeOverride` (`src/lib/utils/helpers.ts:1005`, `:35`),
  `ReactEngineKeys.DARK_PALETTE_CLASS` (`src/lib/engine/constants.ts:27`),
  `RgxRenderingEngine.registerComponent` (`src/lib/engine/RgxRenderingEngine.tsx:236`),
  `expectThemeOverrideRendered` (`src/lib/shared/theme-testing.ts:65`)
- `DecafButton` (`src/lib/components/button/DecafButton.tsx:156`), `DecafIcon` (`src/lib/components/icon/DecafIcon.tsx:95`),
  `DecafDropdown` (`src/lib/components/dropdown/DecafDropdown.tsx:183`), `DecafDropdownItem`
  (`src/lib/components/dropdown/item/DecafDropdownItem.tsx:65`), `DecafInputField`
  (`src/lib/components/form-elements/input-field/DecafInputField.tsx:112`), `DecafPasswordField`
  (`src/lib/components/form-elements/password-field/DecafPasswordField.tsx:98`), `DecafCheckbox`
  (`src/lib/components/form-elements/checkbox/DecafCheckbox.tsx:65`), `DecafBadge`
  (`src/lib/components/badge/DecafBadge.tsx:98`), `DecafEmptyState`
  (`src/lib/components/empty-state/DecafEmptyState.tsx:112`)
- React 19 function components (no `forwardRef`), sanitized `useId` uid fallback, `useImperativeHandle` through the
  React 19 `ref` prop for the emulator `write`/`reset` handle, `StrictMode` and server rendering without `window`
- the existing 36 `agent.terminal.*` catalog keys in `src/lib/i18n/data/{en,pt}.json` (deep-equal to for-angular
  `src/lib/i18n/data` at `f359ab49`; the reference `src/assets/i18n` copy is older and not used by for-react)

**xterm.js boundary.** `@xterm/xterm` and `@xterm/addon-fit` are framework-neutral optional peer packages in for-angular
(`package.json:142-143,227-230,362-363`); for-react declares neither in `package.json`/`package-lock.json` and has neither
in `node_modules`. Excluding the emulator is not warranted by the task's Angular-exclusive clause, and a substitute
renderer would violate the reference contract and POLICY P2/P3. The plan keeps the emulator in scope and resolves the
missing install without a dependency install in the row:

- `package.json` gains both packages under `peerDependencies` (`^6.0.0`, `^0.11.0`), `peerDependenciesMeta` (`optional:
  true`) and `devDependencies`; `package-lock.json` is refreshed offline without installing (`npm install
  --package-lock-only --offline --ignore-scripts`, matching the code-editor precedent)
- `src/terminal/xterm.d.ts` declares the minimal build-time module shape (`Terminal`, `ITheme`, `IDisposable`,
  `FitAddon`) used by the emulator and its helpers; it is not an implementation substitute and not re-exported
- `src/terminal/components/terminal-emulator/terminal-xterm-loader.ts` owns the only two literal dynamic imports; the
  build externalizes peer dependencies, the specs replace the loader with `tests/unit/terminal/xterm.stub.ts`, and
  `.storybook/main.ts` marks both packages external for `build-storybook` so the story renders the translated unavailable
  status without them
- the owner installs the peers (e.g. `npm run do-install`) when live xterm rendering is wanted; the emulator README
  documents the install and the unavailable fallback

Policy mappings that exist/applicable: POLICY P1-P3 (entry imports via relative paths only where the build requires,
optional vendor belongs to its entry and is an optional peer), E2/E3 (explicit idempotent registration), E4/E8
(callback + node events), E11/E12 (no projected Angular templates/pipes), C1-C12 (component folder/theme/props/
accessibility/styling/SSR rules). Builders (`src/builders`, R18), the graph editor (`src/diagrams`, AD-010/R17) and page
features (R15/R33) are excluded from scope.

## Ownership and parallel execution

R32 target ownership (`scopes.json`): `src/terminal/`. Files with a single writer in this row:

- `src/terminal/{index.ts,public-api.ts,register-terminal.ts,types.ts,README.md,terminal.css,xterm.d.ts}`
- `src/terminal/components/terminal-approval/{DecafTerminalApproval.tsx,theme.ts,README.md,DecafTerminalApproval.stories.tsx}`
- `src/terminal/components/terminal-question/{DecafTerminalQuestion.tsx,theme.ts,README.md,DecafTerminalQuestion.stories.tsx}`
- `src/terminal/components/terminal-surface/{DecafTerminalSurface.tsx,theme.ts,README.md,DecafTerminalSurface.stories.tsx}`
- `src/terminal/components/terminal-emulator/{DecafTerminalEmulator.tsx,theme.ts,README.md,DecafTerminalEmulator.stories.tsx,terminal-cursor.ts,terminal-ime.ts,terminal-theme.ts,terminal-xterm-loader.ts}`
- new specs: `tests/unit/terminal-entry.spec.tsx`, `tests/unit/terminal-theme-parity.spec.ts`,
  `tests/unit/terminal-emulator-helpers.spec.ts`, `tests/unit/components/terminal-approval.spec.tsx`,
  `tests/unit/components/terminal-question.spec.tsx`, `tests/unit/components/terminal-surface.spec.tsx`,
  `tests/unit/components/terminal-emulator.spec.tsx`, `tests/unit/terminal/xterm.stub.ts`,
  `tests/integration/terminal-packaging.spec.ts`
- no demo file: R33 owns the demo rebuild and the task defers page features; there is no existing terminal caller

Shared mutable state, edited only in the final shared commit of the row on top of the branch tip, preserving concurrent
rows' lines (W2/W3):

- `package.json` (add only `exports["./terminal"]`, `exports["./terminal/styles.css"]`, optional xterm peers +
  `peerDependenciesMeta` + devDependencies; no dependency upgrade/removal)
- `package-lock.json` (offline lock-only refresh for the xterm peer/dev entries; no install)
- `src/tailwind.lib.css` (add `@source "./terminal/**/*.{ts,tsx}";` beside the concurrent `./calendar`, `./kanban`,
  `./scrum`, `./code-editor`, `./storyboard` lines)
- `src/assets/core.css` (regenerated last with `npm run build:lib-css` from the merged `tailwind.lib.css`)
- `scripts/bundle-styles.mjs` (add the terminal adapter stylesheet bundle block beside gantt/diagrams/cron/charts/agent/math)
- `tests/unit/styling/styles-bundle.spec.ts` (add `"terminal"` to `ENTRIES`)
- `tests/integration/for-react-declaration-resolution.spec.ts` (add terminal declaration/import/symbol beside concurrent
  entries)
- `.storybook/main.ts` (add xterm peers to the build rollup externals so `build-storybook` stays green without the
  optional peers)

Valid parallel execution: R32 has no logical dependency on R16 (roadmap dependency) or on the other component rows: it
touches only `src/terminal/**`, its new specs and clean shared lines, consumes shipped R01/R02/R05-R11 pieces, and never
edits `src/lib/**`, barrels, `register-defaults.ts`, catalogs, `demo/**` or `src/diagrams/**`. The shared files above are
the only serialization points: one writer per file, final shared commit after concurrent W3 writers land, and
`src/assets/core.css` regenerated last. Within the row the slices are serial for one implementer; the four component
folders are disjoint and could be split across concurrent component rows later (surface depends on approval/question
types and components only at the end; emulator is independent except the shared entry/packaging slice). No dependency
install, no worktree and no subagent is used by the planner.

## Baseline

See `baseline-gates.md`. At base `d42839210fd30e6b0f590e90489b445699e421cd` with 555 changed/untracked working-tree entries
(R13-R15 plus concurrent component rows), the terminal paths and new terminal specs are absent/clean; the shared files
this row will touch are already modified by other rows and must be preserved. Scoped lint (`src/lib/i18n`,
`tests/unit/i18n`), i18n Jest (25 tests), circular and program gates are green. Heavy global gates (`tsc`, full lint,
`test:all`, `build:prod && test:lib`, `build-storybook`, `build:demo`) were not run by the planner per the task
instruction while concurrent delegates write the shared tree; the implementer runs every row gate.

## Slices and fixed tests

- S1: shared `types.ts`, four theme modules/constants, catalog verification, `tests/unit/terminal-theme-parity.spec.ts`
  (5 tests) and the type/theme parts of `tests/unit/terminal-entry.spec.tsx` (8 tests total).
- S2: approval and question component folders (component, theme, README, stories), their specs
  (`terminal-approval.spec.tsx` 14 tests, `terminal-question.spec.tsx` 15 tests) and their node/event mappings.
- S3: surface component folder and spec (`terminal-surface.spec.tsx` 12 tests), emulator component folder (component,
  theme, README, stories, three helpers, lazy loader), `terminal-emulator.spec.tsx` (15 tests),
  `terminal-emulator-helpers.spec.ts` (4 tests) and `src/terminal/terminal.css`.
- S4: entry surface (`public-api.ts`, `index.ts`, `register-terminal.ts`, entry README, `xterm.d.ts`), packaging spec
  (`terminal-packaging.spec.ts` 6 tests), shared manifest/Tailwind/bundle-styles/declaration-guard/Storybook lines,
  regenerated core CSS, every row gate and the Storybook visual check (all shared edits in the final commit, preserving
  concurrent rows' lines).

Fixed counts: entry 8, parity 5, approval 14, question 15, surface 12, emulator 15, helpers 4, packaging 6 (79 tests).

## Proposals

See `PROPOSALS.md` for the six design forks and their three-lens proposals; the chosen shapes and flagged decisions are
in `REPORT.md` `## Decision`.
