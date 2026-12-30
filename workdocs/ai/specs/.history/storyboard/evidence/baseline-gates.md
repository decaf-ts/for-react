# Baseline gates - R29 storyboard

- Planning target: `DECAF-895_newForReact` branch base commit
  `d42839210fd30e6b0f590e90489b445699e421cd` (shared checkout). This planning run executed in the isolated worktree
  `/home/demerson/development/pdm/decaf/decaf-ts/for-react/.claude/worktrees/agent-ab951fa8a634f1726` whose git HEAD is
  `9b911528051f4644d990412477e1e4bbd4e92296`; the worktree has no `node_modules/` and no program `workdocs/ai/` tree,
  so no test, lint, type-check or build command could run here. The task forbids heavy global gates and any write
  outside the planning folder; only files under `workdocs/ai/specs/features/storyboard/` were written.
- Code index: no Graphify index (`graphify-out/` absent) and no CodeGraph index (`.codegraph/` absent). Mapping used
  direct source inspection of the worktree sources and the read-only for-angular reference checkout.
- Reference: for-angular `DECAF-26_newForAngular` HEAD `f76b53cf8df84b4fab73deafa1a051dd01be450e` (read-only);
  roadmap pin `b618a724`; git diff from this isolated worktree could not be run (`evidence/reference-delta.md`).

| Gate | Command | Result |
| --- | --- | --- |
| Build/type-check | `npm run lint`; `npx tsc --noEmit -p tsconfig.json` | not run - no `node_modules/` in this isolated worktree; implementer runs after the row lands |
| Storyboard unit/integration | `npm run test:all` / scoped Jest | not run - no `node_modules/` in this isolated worktree; static counts only: old `storyboard-completion` 23, `storyboard-component` 30, `storyboard-engine` 29, `storyboard-store` 20, `storyboard-subpath-isolation` 6, `storyboard-packaging` 6 (existing specs under `tests/`) |
| Playwright | `tests/playwright/storyboard-*.spec.ts` | not run - no `node_modules/`/browser server here; static counts: a11y 3, blocking 2, completion 4, labels-i18n 3, placement 1, tour 4 (17) |
| Library gates | `npm run build:prod && npm run test:lib`; `npm run test:circular` | not run - heavy/build writes generated output outside the planning folder; forbidden by task |
| Program gate | `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | not run - the program script lives in the shared checkout's untracked `workdocs/ai/` tree and uses git outside this worktree; no program file was edited |
| Storybook | `npm run build-storybook` | not run - no `node_modules/` in this isolated worktree |

Baseline interpretation for R29:

- The row targets the current shared branch state where `src/storyboard/` is still the old 30-key port
  (`StoryboardTutorial`, `StoryboardTutorialStore`, `storyboard.css`) and the composed R01/R02/R05/R06/R12 pieces
  (`useRgxBase`, `useTranslate`, `mergeTheme`, `ThemeOverride`, `expectThemeOverrideRendered`,
  `ReactEngineKeys.DARK_PALETTE_CLASS`, `IRgxNode.emit`, `RgxRenderingEngine.registerComponent`) already exist in the
  library. No storyboard gate is expected to be red for an R29 reason at the implementation start; the implementer
  records the real baseline in the shared checkout before changing code.
- Existing behavior the row replaces (source inspection): `src/storyboard/StoryboardTutorial.tsx` (old host with
  `StoryboardTutorialComponent` alias, no portal/theme/node/ref handle), `src/storyboard/storyboard.store.ts` (old
  store with 391-line class, persistence), `storyboard.{types,engine,completion,focus,message}.ts`, `storyboard.css`
  (130 lines), `src/storyboard/README.md` (old names/styles import), old public surface in `public-api.ts` (30
  runtime exports asserted by `tests/unit/storyboard-subpath-isolation.spec.ts` and
  `tests/integration/storyboard-packaging.spec.ts`), `demo/pages/StoryboardPage.tsx` and `demo/main.tsx` callers.
- The old `tests/unit/storyboard-{component,store}.spec.tsx` are deleted/replaced by
  `tests/unit/components/storyboard-tutorial.spec.tsx` and `tests/unit/storyboard-service.spec.tsx`; the old
  completion/engine/subpath/packaging specs are rewritten to the fixed counts in `checks.md`.
- The implementer runs every row gate (`plan.md` AC23, `checks.md` C23) and records the Storybook visual check in
  `REPORT.md`; the planner could not measure them in this isolated worktree.
