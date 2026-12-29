# Planning report - R12 renderer

- **Route:** spec route (`workdocs/ai/specs/features/renderer/plan.md`, `checks.md`); row R12 in the program roadmap,
  with the program rule W1 (one row, one spec) and the task prompt's spec-lean deliverables. The new hook, component,
  fixture contract ports and additive `RgxNodeView` change are a feature with new public behaviour and contract
  closure, not a small fix.
- **Playbook:** feature.
- **Outcome of own steps:** mapped the for-angular renderer and renderable directive at `14b1b470`
  (`renderer.component.ts`, template, theme, README, stories, component spec, testing fixtures,
  `renderable-component.directive.ts`, `renderer-update-read-contract.spec.ts` with 1 case, `render-hook-contract.spec.ts`
  with 12 cases) and the for-react current state (no `src/lib/components/renderer/`, no `useRgxRenderable`; R01 engine
  core `renderRequest`/`renderNode`/`useRenderTree`/`RgxNodeView`; R04 `useRgxModel`/`RgxTransactionHandler`; R06
  component pattern; legacy `RgxModelRenderer`/`RgxComponentRenderer` stay until R13). Reference delta
  `b618a724..14b1b470` over the R12 paths is empty (`evidence/reference-delta.md`) and the inventory snapshot note was
  updated to `14b1b470`. Baseline gates all green at base `4d823ce` (`evidence/baseline-gates.md`): lint, tsc, scoped
  Jest 23 suites / 262 tests, `test:all` 267 suites / 3580 tests, `build:prod` + `test:lib`, circular, check-program.
  Three shape forks written with three lenses before judging (`evidence/PROPOSALS.md`), P2 for all three; flagged
  decisions recorded in `REPORT.md` (`content` projection prop, `onListen` callback name, host `<div>` wrapper,
  fixture tags, definition-without-session mapping). Spec correction after the implementer's BLOCKED report (head
  `c178624`): `renderer-update-read` expects `repository.read` 2 times total (renderer load plus core
  `Repository.updatePrefix` validation read, `applyUpdateValidation: true`; handler adds no read -> 3 if it did), matching
  for-angular; the earlier premise that core `Repository.update` performs no read was false and is corrected in
  `plan.md`, `checks.md` and `REPORT.md` `## Decision`. Both validators exit 0: `validate_plan.py` 0 errors 0 warnings;
  `validate_checks.py` 0 errors, 3 lone-command warnings on `build-storybook`.
- **Code index:** no Graphify (`graphify-out/` absent) or CodeGraph (`.codegraph/` absent) index in this checkout;
  both prompts carry `First query: no index - use the paths below.` with the planner's code map (`file:line` symbols,
  callers and patterns).
- **File count:** 19 files in `IMPLEMENTER-PROMPT.md` `## Files to change` (10 source/barrel/generated:
  `useRgxRenderable.ts`, renderer folder's four files, `RgxNodeView.tsx`, components/hooks barrels, register-defaults,
  `src/assets/core.css`; 8 new/updated specs and the fixture module; the deliverable `REPORT.md`; the plan, checks,
  evidence and prompt files live outside the task count).
- **Score:** 7.
- **Tokens:** planner not available.
