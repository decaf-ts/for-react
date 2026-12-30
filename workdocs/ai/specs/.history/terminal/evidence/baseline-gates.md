# Baseline gates - R32 terminal

- Base commit: `d42839210fd30e6b0f590e90489b445699e421cd` (`DECAF-895: docs(handoff): hand off the for-react rewrite
  before R13 run A`, branch `DECAF-895_newForReact`).
- Working tree: 555 changed/untracked entries - the uncommitted R13 `crud`, R14 `lists-and-tables` and R15
  `routes-page-shell` work plus concurrent component rows - preserved as-is, not committed and not altered by this
  planning run. Terminal paths are absent/clean: `git status --short -- src/terminal
  workdocs/ai/specs/features/terminal tests/unit/terminal* tests/unit/components/terminal* tests/integration/terminal*`
  showed only this planning folder after it was created (the terminal target paths did not exist at base). The shared
  files this row will touch are already modified by concurrent rows and must be preserved: `package.json`,
  `package-lock.json`, `scripts/bundle-styles.mjs`, `src/tailwind.lib.css`, `src/assets/core.css`,
  `tests/unit/styling/styles-bundle.spec.ts`, `tests/integration/for-react-declaration-resolution.spec.ts` (all `M` in
  `git status`); `.storybook/main.ts` is clean.
- Run from `/home/demerson/development/pdm/decaf/decaf-ts/for-react`, 2026-12-30. Per the task instruction ("do not run
  heavy global gates") the planner ran only scoped/light gates while concurrent delegates write the shared tree; the
  implementer runs every row gate.
- Code index: no Graphify index (`graphify-out/` absent) and no CodeGraph index (`.codegraph/` absent) in this checkout;
  mapping used the source tree and the for-angular reference checkout (which has its own `graphify-out/`, read-only and
  not used as a for-react index).
- Reference: for-angular `DECAF-26_newForAngular` `f359ab49` (read-only; `src/terminal/types.ts`, entry exports and the
  `agent.terminal.*` catalog keys are byte-equal through `f359ab49`; question/approval theme files moved from roadmap pin
  `b618a724` in `dc4f7661` and `38f2762e` - `evidence/reference-delta.md`).

| Gate | Command | Result |
| --- | --- | --- |
| Program gate | `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | exit 0, `ok: 34 rows, 357 for-angular sources, 25 contracts` |
| Circular dependencies | `npm run test:circular` | exit 0, `no circular dependency was found in your project.` |
| Scoped lint (affected existing area) | `npx eslint src/lib/i18n tests/unit/i18n` | exit 0, `ESLint: No issues found` |
| Scoped Jest (affected existing area) | `NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/i18n` | exit 0, `Test Suites: 3 passed, 3 total`, `Tests: 25 passed, 25 total` |

Full `npm run lint`, `npx tsc --noEmit -p tsconfig.json`, `npm run test:all`, `npm run build:prod && npm run test:lib`,
`npm run build-storybook` and `npm run build:demo` were not run by the planner: the task forbids heavy global gates while
other agents work uncommitted on the shared tree, and those commands write generated output outside the planning folder.
The implementer runs every row gate (`plan.md` AC21, `checks.md` C21).

No existing terminal behavior exists at the base commit (no `src/terminal/`, no `./terminal` export, no terminal specs).
Existing behavior the row touches and that was included in the scoped baseline runs:

- `src/lib/i18n/data/en.json` and `src/lib/i18n/data/pt.json` - both already contain 36 `agent.terminal.*` keys equal to
  for-angular `src/lib/i18n/data` at `f359ab49`; `tests/unit/i18n/loader.spec.ts` and provider/translate specs are green
  (25 cases)
- `tests/integration/for-react-declaration-resolution.spec.ts` - shared declaration guard, currently covers root,
  `./kanban` and `./calendar`; to gain terminal in the final shared commit
- `package.json` exports (dual-format template `./calendar` at line 80; currently no `./terminal` or
  `./terminal/styles.css`), peer/dev dependency sets (currently no `@xterm/*` entries)
- `src/tailwind.lib.css` (currently `@source` lines for lib, calendar, kanban, scrum, code-editor, storyboard),
  `src/assets/core.css` (generated; already modified by concurrent rows)
- `scripts/bundle-styles.mjs` (currently bundles gantt, diagrams, cron, charts, agent, math) and
  `tests/unit/styling/styles-bundle.spec.ts` (`ENTRIES` list includes gantt, diagrams, cron, kanban, scrum, storyboard,
  charts, agent, math)
- `.storybook/main.ts` (React/Vite config; no vendor externalization yet)
- reused library surface: `src/lib/hooks/useRgxBase.ts:74`, `src/lib/services/RgxContext.tsx:161`,
  `src/lib/utils/helpers.ts:1005` (`mergeTheme`), `:35` (`ThemeOverride`), `src/lib/engine/constants.ts:27`
  (`DARK_PALETTE_CLASS`), `src/lib/engine/RgxRenderingEngine.tsx:236` (`registerComponent`),
  `src/lib/shared/theme-testing.ts:65` (`expectThemeOverrideRendered`), `src/lib/components/button/DecafButton.tsx:156`,
  `src/lib/components/icon/DecafIcon.tsx:95`, `src/lib/components/dropdown/DecafDropdown.tsx:183`,
  `src/lib/components/dropdown/item/DecafDropdownItem.tsx:65`,
  `src/lib/components/form-elements/input-field/DecafInputField.tsx:112`,
  `src/lib/components/form-elements/password-field/DecafPasswordField.tsx:98`,
  `src/lib/components/form-elements/checkbox/DecafCheckbox.tsx:65`, `src/lib/components/badge/DecafBadge.tsx:98`,
  `src/lib/components/empty-state/DecafEmptyState.tsx:112`
- reference optional peers: for-angular `package.json` lines 142-143 (`@xterm/xterm` `^6.0.0`, `@xterm/addon-fit`
  `^0.11.0`), 227-230 (optional meta), 362-363 (devDependencies); for-react has none of these entries.
