# Planning report - R06 primitives

- **Route:** spec route (`workdocs/ai/specs/features/primitives/plan.md`, `checks.md`).
- **Playbook:** feature.
- **Outcome of own steps:** mapped the for-angular primitives reference at `dade7939` (nine component folders, the
  SVG directive, `shared/types.ts`, `theme-contract.spec.ts`, the FA-2 probe) and the for-react current state (no
  `theme.ts`, only the legacy `RgxIcon`/`RgxSvgDirective`/`RgxSpinner` surfaces, no `tests/unit/components/`, no
  `workdocs/ai/skills/`, React peers `^19.0.0`); reference delta `b618a724..dade7939` over the R06 paths is empty
  (`evidence/reference-delta.md`) and the inventory snapshot is already at `dade7939`; baseline gates all green at base
  `d6053a3` (`evidence/baseline-gates.md`); two shape choices written with three lenses before judging
  (`evidence/PROPOSALS.md`), decision P2 for both; both validators exit 0 (`validate_plan.py` 0 errors, 27 EARS
  warnings on "The/X SHALL" phrasing; `validate_checks.py` 0 errors, 1 lone-command warning on `npm run
  build-storybook`).
- **File count:** 70 files (see `IMPLEMENTER-PROMPT.md` `## Files to change`: 1 shared types module, 1 hook, 1
  directive deletion, 9 component folders with 4 pattern files each (36), 1 legacy icon deletion and 1 legacy CSS
  deletion, 4 caller/barrel/registration files, 1 skill, 1 deliverable report, 2 contract/parity specs, 9 component
  specs, 1 hook spec and 6 updated legacy/security specs; the spec, evidence and prompt files live outside the task
  count).
- **Score:** 7.
- **Tokens:** planner not available.
