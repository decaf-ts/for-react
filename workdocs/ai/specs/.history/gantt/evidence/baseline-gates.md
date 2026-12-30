# Baseline gates - R28 gantt

- Base commit: `d42839210fd30e6b0f590e90489b445699e421cd` (`DECAF-895: docs(handoff): hand off the for-react rewrite
  before R13 run A`, branch `DECAF-895_newForReact`).
- Working tree: holds the concurrent uncommitted R13-R15 work and other rows' in-progress entry/shared edits
  (466 changed/untracked entries at the snapshot) - preserved as-is, not committed and not altered by this planning
  run. `git status --short -- src/gantt tests/unit/gantt.spec.tsx tests/unit/gantt-ssr.spec.tsx
  tests/integration/gantt-demo.spec.tsx tests/integration/gantt-packaging.spec.ts tests/unit/components/gantt*
  demo/pages/GanttPage.tsx` shows no gantt-owned changes. The shared `package.json`, `scripts/bundle-styles.mjs` and
  `src/tailwind.lib.css` already carry other rows' modifications and must be preserved.
- Run from `/home/demerson/development/pdm/decaf/decaf-ts/for-react`, 2026-12-30. Code index: no Graphify index
  (`graphify-out/` absent) and no CodeGraph index (`.codegraph/` absent); mapping used the source tree and the
  for-angular reference checkout (`../for-angular`, read-only).
- Reference: for-angular `DECAF-26_newForAngular` HEAD `de3acd1fda8ddd8d310d4578fbb5ad29f69523df` (read-only), inspected
  2026-12-30. The roadmap pin is `b618a724`; `git diff --stat b618a724..HEAD -- src/gantt` shows only a 5-line
  waitFor fix in `gantt.component.spec.ts` (`evidence/reference-delta.md`).

| Gate | Command | Result |
| --- | --- | --- |
| Lint (scoped, R28 paths) | `npx eslint src/gantt tests/unit/gantt.spec.tsx tests/unit/gantt-ssr.spec.tsx tests/integration/gantt-demo.spec.tsx demo/pages/GanttPage.tsx` | exit 0, `ESLint: No issues found` |
| Scoped Jest (existing gantt specs) | `NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/gantt.spec.tsx tests/unit/gantt-ssr.spec.tsx tests/integration/gantt-demo.spec.tsx` | exit 0, `Test Suites: 6 passed, 6 total`, `Tests: 188 passed, 188 total`, 7.864 s |
| Program gate | `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | exit 0, `ok: 34 rows, 357 for-angular sources, 25 contracts` |
| Reference delta | `git -C ../for-angular diff --stat b618a724..HEAD -- src/gantt` | only `gantt.component.spec.ts` (`+5 -1`, waitFor offcanvas close transition timing); no reference behavior/path changed |

Full `npm run lint`, `npx tsc --noEmit -p tsconfig.json`, `npm run test:all`, `npm run build:prod && npm run test:lib`,
`npm run test:circular`, `npm run build-storybook` and `npm run build:demo` were not run by the planner: concurrent
delegates are writing the shared tree, the task explicitly forbids heavy global gates, and build commands write
generated output outside the allowed planning folder. The implementer runs every row gate after the concurrent work
settles.

Existing behaviour the row touches (all covered by the scoped Jest run, green):

- old component and entry: `src/gantt/components/gantt/Gantt.tsx` (`Gantt` forwarded component, aliases
  `GanttComponent`/`RgxGantt`, `GanttProps`, `GanttHandle` with `focusTask`/`getGantt`, static `dhtmlx-gantt` import,
  five scales, old English defaults, string `renderBar`, old detail panel), `gantt.types.ts` (types, `GANTT_LOCALES`,
  date/validation helpers, locale/custom locale, `GanttGridColumn`), `gantt-mapping.ts` (`GANTT_LINK_TYPES`,
  `buildGanttMapping`, `ganttLinkType`, `ganttScales`, five-scale mapping), `gantt.css` (339-line BEM sheet),
  `src/gantt/{index.ts,public-api.ts,README.md}`
- callers the row updates under W2: `demo/pages/GanttPage.tsx` (old `Gantt`, `GanttLocaleName`, string `renderBar`,
  old `gantt.css` import), `src/gantt/public-api.ts`, `src/gantt/index.ts`
- existing gantt specs the row rewrites/deletes: `tests/unit/gantt.spec.tsx` (75 old cases / parameter expansions,
  part of the 188 run), `tests/unit/gantt-ssr.spec.tsx` (2 cases), `tests/integration/gantt-demo.spec.tsx` (11 cases)
- reused library surface already in the working tree: `src/lib/hooks/useRgxBase.ts`, `useTranslate`/`useCurrentLang`
  in `src/lib/services/RgxContext.tsx`, `src/lib/utils/helpers.ts` (`mergeTheme`/`ThemeOverride`),
  `src/lib/engine/constants.ts` (`ReactEngineKeys.DARK_PALETTE_CLASS`, `ComponentEventNames`),
  `src/lib/engine/RgxRenderingEngine.tsx` (`getDecorators`, `registerComponent`), `src/lib/engine/RgxEventHandler.ts`,
  `src/lib/engine/form-controls.ts` (`RgxFormControl.setErrors`), `src/lib/components/renderer/DecafRenderer.tsx`,
  `src/lib/components/crud-form/DecafCrudForm.tsx`, `src/lib/components/offcanvas/DecafOffcanvas.tsx`,
  `src/lib/components/form-elements/date-picker/DecafDatePicker.tsx`,
  `src/lib/components/form-elements/input-field/DecafInputField.tsx`, `src/lib/components/button/DecafButton.tsx`,
  `src/lib/components/spinner/DecafSpinner.tsx`, `src/lib/components/empty-state/DecafEmptyState.tsx`
- shipped i18n keys already present in both catalogs: 53 `component.gantt.*` keys in `src/lib/i18n/data/en.json` and
  `pt.json` (verified counts 53/53; no catalog edit)
- shared files the row will touch only in its final commit: `src/tailwind.lib.css` (add one `@source` line),
  `src/assets/core.css` (regenerate last with `npm run build:lib-css`); `package.json`, `scripts/bundle-styles.mjs`
  and `tests/unit/styling/styles-bundle.spec.ts` stay unchanged for gantt (`./gantt/styles.css` and the vendor bundle
  remain).
