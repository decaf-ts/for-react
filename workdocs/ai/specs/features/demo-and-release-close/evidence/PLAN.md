# Planning report - R33 demo-and-release-close

- **Route:** spec route (`workdocs/ai/specs/features/demo-and-release-close/plan.md`, `checks.md`); row R33 in the
  program roadmap with POLICY rule W1 (one row, one spec) and the task prompt's spec-lean deliverables. The row rewrites
  the demo on the new shell and routes, fixes the demo Tailwind build and copy, updates the root docs, adds the
  packed-tarball clean-consumer check and archives the finished program specs; it is a feature/release-close row, not a
  small fix.
- **Playbook:** feature.
- **Outcome of own steps:** read the prompt page (`prompts/for-react-r33-plan.md`, page `01a2c867-f81a-7307-bd06-fdf05775dfc8`),
  the program rules (`POLICY.md`, `roadmap.md`, `check-program.mjs`, `scopes.json`, `inventory.md`, `STATE.md`), the
  current `demo/**`, `.storybook/**`, `vite.config.ts`, `package.json`, root `README.md` and `workdocs/**`, the R15 shell
  and route engine (`src/lib/engine/routes.ts`, `DecafShell.tsx`, `RgxMenuService.ts`, `RgxContext.tsx`,
  `shared/ionic.ts`), the R13-R32 implemented rows and the for-angular reference `285fee53` (`src/app/AppRoutes.ts`,
  `app.component.ts`, `app.component.html`, `app.config.ts`, `tests/package/clean-consumer-builds.cjs`). Baseline gates
  measured on the dirty base working tree (`evidence/baseline-gates.md`): lint exit 0, library tsc exit 0, demo tsc exit 2
  (three call-site errors, flagged), program gate exit 0, scoped demo specs 6 suites / 37 tests passed, `build:demo`
  exit 0 with missing compiled CSS markers (`--dcf-control-height`, `.rounded-lg`, `.dcf-cron`). Reference delta
  `b618a724..285fee53` on the R33 paths recorded (`evidence/reference-delta.md`). Five shape forks written with three
  lenses before judging (`evidence/PROPOSALS.md`), P2 for all five; flagged decisions recorded in `REPORT.md`
  (`RouteSync` demo-level route snapshot sync, red demo typecheck fixed in-row, R00/R01 roadmap reconciliation,
  `workdocs/5-HowToUse.md` left to R16, R17 dependency for the agent-free surface). Both validators exit 0:
  `validate_plan.py` 0 errors 0 warnings; `validate_checks.py` 0 errors, 3 lone-command warnings (C8, C25, C26).
- **Code index:** no Graphify (`graphify-out/` absent) or CodeGraph (`.codegraph/` absent) index in this checkout; both
  prompts carry `First query: no index - use the paths below.` with the planner's code map (`file:line` symbols and
  callers).
- **File count:** 47 paths in the task's working list (15 demo files including 3 new and 4 deleted, `vite.config.ts`,
  2 i18n catalogs, 3 workdocs sources + generated `README.md`, `roadmap.md`, R33 `REPORT.md` + 2 evidence files, 17
  archived spec folders moved to `.history/`, 4 new test/package files). `lib-close` is included among the archived
  folders and an R17 folder present at run time is archived by the same AC23 rule.
- **Score:** 7.
- **Tokens:** planner not available.
