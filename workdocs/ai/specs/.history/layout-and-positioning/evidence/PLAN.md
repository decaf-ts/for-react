# Planning report - R08 layout-and-positioning

- **Route:** spec route (`workdocs/ai/specs/features/layout-and-positioning/plan.md`, `checks.md`).
- **Playbook:** feature.
- **Outcome of own steps:** mapped the for-angular layout-and-positioning reference at `dade7939` (layout with
  grid/flex/col and `layout.helpers.ts`, dropdown and its item, tab, the grid/overlay-panel/tooltip/visible-when
  directives with their configs and helpers, the five utility SCSS sheets, `shared/types.ts` `TooltipColor` and
  `LayoutGridGap`, `ITooltipConfig`, the base/parent directives and the table tooltip caller) and the for-react
  current state (legacy `RgxLayout`/`RgxTooltip` and `layout.component.css`, their callers in `RgxTable`/`demo/main.tsx`/
  barrels/specs, the R01 render tree and legacy `renderFieldDefinition` paths, the missing utility stylesheets and
  old `ITooltipConfig`); reference delta `b618a724..dade7939` over the R08 paths is empty
  (`evidence/reference-delta.md`) and the inventory snapshot is already at `dade7939`; baseline gates all green at
  base `5ef2f10` (`evidence/baseline-gates.md`); three shape choices written with three lenses before judging
  (`evidence/PROPOSALS.md`), decision P2 for all three; both validators exit 0 (`validate_plan.py` 0 errors,
  EARS warnings only; `validate_checks.py` 0 errors, lone-command warnings on `tsc` and `build-storybook`).
- **File count:** 78 files (see `IMPLEMENTER-PROMPT.md` `## Files to change`: 2 shared/engine files, 4 layout
  component folders with 4 components + 4 themes + 5 CSS sheets + 4 READMEs + 4 stories, 2 directive helper modules
  and 2 hooks, 2 dropdown folders with 2 components + 2 themes + 2 READMEs + 2 stories, 1 tab folder, 2
  tooltip/visible-when folders with 2 components + 2 configs + 1 CSS sheet + 2 READMEs + 2 stories, 3 legacy
  deletions, 6 caller/barrel/registration files, 14 new specs and 3 updated specs, the deliverable `REPORT.md`; the
  spec, evidence and prompt files live outside the task count).
- **Score:** 8.
- **Tokens:** planner not available.
