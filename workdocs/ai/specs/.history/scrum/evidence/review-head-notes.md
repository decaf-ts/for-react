# R27 review - head evidence notes

**Reviewed head:** `d42839210fd30e6b0f590e90489b445699e421cd` (HEAD == base; R27 and the
concurrent rows are uncommitted in the working tree).
**Work folder:** `/home/demerson/development/pdm/decaf/decaf-ts/for-react`.

## Commands run at the head (2026-12-30)

| Proof / gate | Command | Result | Time |
| --- | --- | --- | --- |
| type-check | `npx tsc --noEmit -p tsconfig.json` | exit 0, no errors | 6.3 s |
| scoped ESLint (scrum files) | `npx eslint src/scrum ... demo/main.tsx` | `ESLint: No issues found`, exit 0 | 1.0 s |
| full lint | `npm run lint` | exit 1, **external**: 4 unused `refreshing` errors in `src/terminal/components/terminal-*/DecafTerminal*.tsx` (concurrent terminal row) | 8.3 s |
| selector spec | `NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/components/sprint-selector.spec.tsx` | 18 passed / 18 | 0.8 s |
| sprint-board spec | `... tests/unit/components/scrum-sprint-board.spec.tsx` | 14 passed / 14 | 1.1 s |
| backlog spec | `... tests/unit/components/scrum-backlog.spec.tsx` | 25 passed / 25 | 1.2 s |
| contract spec | `... tests/unit/components/scrum-contract.spec.tsx` | 6 passed / 6 | 0.9 s |
| parity spec | `... tests/unit/components/scrum-theme-parity.spec.ts` | 1 passed / 1 | 0.6 s |
| utils spec | `... tests/unit/scrum-utils.spec.ts` | 6 passed / 6 | 0.7 s |
| build:prod | `npm run build:prod` | exit 0 | 24.9 s |
| test:lib | `npm run test:lib` | `test:lib OK — 14 esm, 13 cjs and 54 declared targets verified`, exit 0 | 1.4 s |
| isolation + packaging | `NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/scrum-subpath-isolation.spec.ts tests/integration/scrum-packaging.spec.ts` | 10 passed / 10 (isolation 6, packaging 4) | 2.8 s |
| circular | `npm run test:circular` | no circular dependency found, exit 0 | 1.2 s |
| program gate | `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | `ok: 34 rows, 357 for-angular sources, 25 contracts`, exit 0 | <1 s |
| full suite | `npm run test:all` | 352 suites / 3911 tests passed, exit 0 (counts grew vs REPORT 326/3622 due to concurrent rows) | 127.6 s |
| storybook | `npm run build-storybook` | exit 1, **external**: Rollup cannot resolve `@xterm/xterm` from `src/terminal/components/terminal-emulator/terminal-xterm-loader.ts` (concurrent terminal row) | 10.0 s |
| demo build | `npm run build:demo` | exit 0 (concurrent storyboard export issue now fixed) | 19.0 s |
| Playwright scrum | `npx playwright test --config=./playwright.config.ts tests/playwright/scrum-board.spec.ts tests/playwright/scrum-a11y.spec.ts` | 19 passed (14 board + 5 a11y) | 8.3 s |

## Live scenario verified through the Playwright run

- `/scrum` renders the sprint selector `DecafSelect` combobox (`role="combobox"`) with
  real English catalog copy (`Select a sprint`, `Sprint 1`), translated empty/loading
  states and clear-button path.
- Backlog renders the four unscheduled tasks in one backlog column (`[data-column-id="backlog"]`,
  title `Backlog`), with per-card `[data-scrum-backlog-task-id]` and assignment combobox;
  assignment moves the task to the chosen sprint and updates counts.
- Sprint board renders sprint-scoped kanban columns with the wrapper root
  `[data-sprint-id="sprint-1"]`; switching sprint swaps the board; clearing the selector
  removes the board (`scrum-no-sprint`).
- Assignment click/pointer does not select, grab, or move the card; read-only, loading,
  error and empty states pass; keyboard move/reorder and aria live regions pass.
- Dark-mode and 375 px layout were not re-verified in this run because the Storybook build
  is externally blocked by the concurrent terminal row; the theme parity spec, dark-class
  unit specs and the implementer's earlier Storybook check cover them in the record.

## Landing doors / surfaces

- Door 1: the three `theme.ts` files are byte-equal to `../for-angular` `ea1b604e`
  (`diff -u` returned empty for all three); `src/scrum/scrum.css` deleted; `@source
  "./scrum/**/*.{ts,tsx}"` present in `src/tailwind.lib.css`; regenerated
  `src/assets/core.css` carries `dcf-scrum-backlog`/`dcf-scrum-sprint-board`/
  `dcf-sprint-selector`; `./scrum/styles.css` absent from `package.json`; scrum block
  absent from `scripts/bundle-styles.mjs`.
- Door 2: `src/scrum/{types,constants,helpers,interfaces,register-scrum,public-api,index}.ts`
  present; nine runtime exports verified by contract, isolation and packaging specs;
  idempotent registration and no import side effect proven by the contract spec.
- Doors 3-5: implemented as specified; `assignment_name`, `role="status"`, ids, event
  stamping and rejection ladder verified by the specs above.
- Door 6: `demo/pages/ScrumPage.tsx` only changes imports/names/`readonly`; `demo/main.tsx`
  drops `scrum.css`; READMEs updated; no `@decaf-ts/for-react/scrum/styles.css` reference.
- Angular-exclusive assessment: confirmed no component excluded and no vendor added;
  `@dnd-kit/core@6.3.1` and `@dnd-kit/sortable@10.0.0` remain regular dependencies and only
  the entry loads them (isolation spec proves the root does not).
- Security: no HTML string sink in `src/scrum`; `new Function` only in the theme-parity
  test loader; task-title markup stays literal (backlog spec passes).
- R26/R13-R15/R19-R21 preservation: `git diff d428392 -- src/kanban src/lib tests/...kanban* demo/pages/KanbanPage.tsx`
  contains no added scrum reference; no file outside `IMPLEMENTER-PROMPT.md` `## Files to
  change` was edited by R27 (only the flagged dead storyboard import removal in `demo/main.tsx`).
