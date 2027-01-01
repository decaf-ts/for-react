# Review: React skills of for-react

Reviewer: clean-context reviewer (ai-memory `prompts/fr-react-skills-review-s1.md`).
Date: 2026-12-31. Branch: `DECAF-895_newForReact`.
Inputs: `workdocs/ai/specs/react-skills/REPORT.md`, the uncommitted `workdocs/ai/skills/decaf-react*`
set and `skills/decaf-react-ui/`, compared against `../for-angular/workdocs/ai/skills/decaf-angular*`,
`../for-angular/workdocs/ai/skills/decaf-code-smells` and `../for-angular/skills/decaf-angular-ui`,
and against the for-react checkout (state includes commit `9ac109f` and concurrent demo/ascii edits
landed while this review ran).

## Method

- Extracted every backticked path from all React skill files (1,190 tokens): resolved against the
  repo, the skill folder and `<lib-repo>`; 45 "misses" triaged (relative links, consumer `src/...`
  placeholders, documented `gap`s).
- Extracted every backticked symbol (1,177 tokens) and `*.spec.ts(x)` filename; checked against
  `src/`, `demo/`, `tests/`, `package.json`, and `skills/decaf-react-ui/api.json` (106 entries: every
  `file` exists, every `tag` appears in `src/`).
- Checked every `path:line` reference is in range and the file exists.
- Cross-checked JSX props in every reference code block against `api.json` (only `onListen`, which
  exists on both `DecafRenderer` and `DecafPage` but is not in `api.json`'s props list, was flagged).
- Ran the three skill-token contract specs: `route-access-doc.spec.tsx`,
  `theme-contract.spec.tsx`, `lib-close.spec.ts` → 16/16 pass.
- Ran `node skills/decaf-react-ui/scripts/check.mjs --coverage` (105 components covered) and
  `... check.mjs skills/decaf-react-ui/blocks` (clean).
- Read every React `SKILL.md` against the matching Angular skill and checked each dropped rule;
  spot-read the reference files and verified every file/API claim they cite.

## Verified correct (not re-listed below)

- Every cited screenshot-free example file, spec, component, hook, service, README, decorator,
  route API (`toReactRoutes`, `renderReactRoutes`, `RgxRouteGuardBoundary`, guard wrapper
  `toGuardFn`), provider (`provideDecafDbAdapter`, `provideDecafModelTransactionHandler`,
  `provideDecafDynamicComponents`, `provideDecafDarkMode`, `provideI18nLoader`), toast/spinner
  methods, default tag table (72: 16 `field` + 56 `display`, exact set) and secondary entry tags
  exist and match the source.
- `npm` script definitions quoted in the skills (`lint`, `typecheck`, `test:all`, `coverage`,
  `build:prod`, `test:lib`, `test:circular`, `docs`, `check:theme-stack`, `check:theme-drift`,
  `build:lib-css`, `build:theme-stack`, `sync:theme-stack`, `storybook`, `build-storybook`) match
  `package.json`.
- `api.json` is generated from source; all 106 entries' files exist and all tags are in `src/`;
  the 7 blocks pass the strict checker; `guidelines.md` claims checked (`DecafSafeHtml`,
  `--dcf-spacement-*` values, `DecafButton` aria props, `DecafSection framed`, tooltip options) are
  real.
- Dark-mode/media-service claims in `theming.md` and `decaf-react-styling` (`STORAGE_THEME_KEY`,
  `setColorScheme`/`toggleDarkMode`, `getSnapshot`, `DecafThemeToggleButton` fixed `color="dark"`,
  inset tokens) match the source.
- Angular rules carried over faithfully in `decaf-react-route-access`, `decaf-react-providers`,
  `decaf-react-overrides`, `decaf-react-styling`, `decaf-react-storybook`, `decaf-react-testing`,
  `decaf-react-pages`, `decaf-react-renderer`, `decaf-react-code-smells` (S1–S5 mapped, S6–S14
  added), except the drops listed under Findings.

## Findings

### F1 — BLOCKING: stale references to the removed `src/lib/engine/uidecorators/` layer (concurrent change `9ac109f`)

The concurrent delegate deleted `src/lib/engine/uidecorators/*` and moved the README to
`src/lib/guards/README.md`; the decorators and readers are re-exported from `@decaf-ts/ui-decorators`
via `src/lib/engine/index.ts`; `UiGuardFunction` / `UiGuardClass` now live in
`src/lib/guards/RgxGuard.ts`; `GuardOutcome` is `boolean | Promise<boolean> | string`; the
`route-access-doc.spec.tsx` now reads `src/lib/guards/README.md`. The skills still cite the deleted
paths:

- `workdocs/ai/skills/decaf-react/SKILL.md:129` — `src/lib/engine/uidecorators/README.md`
- `workdocs/ai/skills/decaf-react/references/app-component-template.md:256` — same
- `workdocs/ai/skills/decaf-react/references/library-gaps.md:30` — same, and "records the absence of
  a `decaf-react-route-access` skill" is no longer what the spec does when the skill exists
- `workdocs/ai/skills/decaf-react-overrides/SKILL.md:73` — "re-exported by
  `src/lib/engine/uidecorators`"
- `workdocs/ai/skills/decaf-react-pages/SKILL.md:44, :145, :152` — README path and
  `decorators.ts`
- `workdocs/ai/skills/decaf-react-pages/references/page-types.md:89` — README path
- `workdocs/ai/skills/decaf-react-renderer/references/decorators-engine-contract.md:5` — README path
- `workdocs/ai/skills/decaf-react-renderer/references/model-decorators.md:6, :13` — README path and
  `decorators.ts`
- `workdocs/ai/skills/decaf-react-route-access/SKILL.md:11, :33, :91, :94, :143` — README,
  `interfaces.ts` (types are now in `src/lib/guards/RgxGuard.ts`), `decorators.ts`, `readers.ts`
- `workdocs/ai/skills/decaf-react-route-access/references/examples.md:5` — README path

Evidence: `git show --stat 9ac109f`; `ls src/lib/engine/uidecorators` → absent; `ls src/lib/guards`
→ `index.ts README.md RgxGuard.ts`; `src/lib/engine/index.ts:53-54` re-exports from
`@decaf-ts/ui-decorators`; `tests/unit/engine/contract/route-access-doc.spec.tsx` reads
`src/lib/guards/README.md`. Note `decaf-react-route-access/SKILL.md:26` already states the new
`GuardOutcome` shape, so the file was half-updated.

### F2 — BLOCKING: the entry-point skill and its references still claim the sibling skills do not exist

Seven sibling skills were created by this same task, yet the first skill an agent loads says they are
gaps:

- `workdocs/ai/skills/decaf-react/SKILL.md:127-135` — rows 127–133 say "**gap** — no React skill
  exists" for `decaf-react-pages`, `-renderer`, `-route-access`, `-providers`, `-overrides`,
  `-styling`, `-testing`; row 135 names `decaf-code-smells` (Angular name) instead of
  `decaf-react-code-smells`. The Angular entry skill (`decaf-angular/SKILL.md:114-125`) maps each
  sibling to "Apply / Ignore"; the React entry must do the same now that the skills exist.
- `workdocs/ai/skills/decaf-react/references/library-gaps.md:29-30` — "No React sibling skills …",
  "`workdocs/ai/skills/` has only `decaf-react-component`".
- `workdocs/ai/skills/decaf-react/references/theming.md:3` — "There is no React styling skill in
  this repository (`decaf-react-styling` is a **gap**)".
- `workdocs/ai/skills/decaf-react/references/components.md:19` ("There is no React 'override doc'
  skill (`gap`)") and `:147` ("the Angular overrides skill does not exist for React").
- `workdocs/ai/skills/decaf-react-renderer/SKILL.md:180` — "There is no local `decaf-react-pages`
  skill yet — `gap`".
- `workdocs/ai/skills/decaf-react-route-access/SKILL.md:15-16` — "There is no React counterpart of
  `decaf-angular-pages` — `gap`" (should point to `decaf-react-pages`).
- `workdocs/ai/skills/decaf-react-component/SKILL.md:382-383` — "No `skills/decaf-react-ui` generator
  … component guides are the per-component `README.md` files", while `decaf-react/SKILL.md:126` and
  `AGENTS.md` already describe the generator and the 93 guides (only the npm-script gap is true).

An agent following the mandated entry skill would refuse to load the sibling skills this task
produced.

### F3 — BLOCKING: `diagrams` is claimed to export `register<Entry>Components()`; it does not

- `workdocs/ai/skills/decaf-react-component/SKILL.md:270-289` — "The entries are: … `diagrams` …"
  plus "Every entry exports `register<Entry>Components()`, which calls
  `RgxRenderingEngine.registerComponent(...)`"; the "Current functions" list has no
  `registerDiagramsComponents`.
- `workdocs/ai/skills/decaf-react/references/components.md:51` — lists `diagrams` under "registered
  with `register<Entry>Components()`".

Evidence: `src/diagrams/` has no `register-diagrams.ts`; no `registerComponent` / `ngx-decaf-graph`
in `src/diagrams/**` (non-spec); `src/diagrams/README.md` documents direct imports of `GraphRenderer`.
Either state that `diagrams` is import-only (no engine registration) or correct the list.

### F4 — Demoted: factual errors in small claims

- `workdocs/ai/skills/decaf-react/references/library-gaps.md:31` — "`blocks/` and `evals/` are
  empty": both exist (`skills/decaf-react-ui/blocks/` has 7 block folders, `evals/prompts.json`).
- `workdocs/ai/skills/decaf-react/references/theming.md:125` — `--dcf-menu-muted` is not declared
  anywhere (`grep` over `src/` returns nothing); the menu tokens a consumer may set are
  background/text/hover/active (as `decaf-react-styling/SKILL.md:34-37` correctly states).
- `skills/decaf-react-ui/guidelines.md:20` — `demo/public/i18n/en.json` does not exist; the catalogs
  are at `public/i18n/en.json` + `pt.json` (as `bootstrap.md:198` and `decaf-react-pages/SKILL.md:131`
  say).
- `workdocs/ai/skills/decaf-react-testing/SKILL.md:42` — lists `tests/unit/theme` as a test folder;
  it does not exist (theme-parity specs live under `tests/unit/components/*-theme-parity.spec.ts*`
  and `tests/unit/*-theme-parity.spec.ts*`).

### F5 — Demoted: rules present in the Angular component skill, missing or incomplete in React

- **Add/remove focus row** (`decaf-angular-component/SKILL.md:149`): "After adding a row, focus its
  first control; after removing one, focus the next row's equivalent action, else the previous,
  else the add button … Announce the change through a polite live region." The React accessibility
  contract table (`decaf-react-component/SKILL.md:182-196`) has no counterpart; only
  `decaf-react-testing/SKILL.md:131` mentions "focus target after add/remove" for repeated-row
  specs. Restore the rule (it is framework-independent).
- **Shared-union widening** (`decaf-angular-component/SKILL.md:123`): "Propose widening the shared
  union before adding a missing state; update every map keyed on that union instead of creating a
  local mirror." React only says "reuse shared unions … never redeclared".
- **Field clear button strip** (`decaf-angular-component/SKILL.md:124`): React
  (`decaf-react-component/SKILL.md:244-246`) keeps `disableClear` priority and "START of the
  control" but drops the full-height strip + 1px divider + reserved `pl` details; the React theme
  implements the strip (`src/lib/components/form-elements/input-field/theme.ts:22` "full-height
  strip at the start of the control"), so the detail is still true and should be kept.

### F6 — Concurrent delegate changes not reflected yet (state them, do not silently drop)

- **New `ascii` entries** (untracked `src/ascii/`, `src/ascii-core/`, `src/ascii-kit/`,
  `src/ascii/register-ascii.ts`, `demo/pages/AsciiPage.tsx`, `tests/unit/components/ascii.spec.tsx`,
  `package.json` exports `./ascii`, `./ascii-core`, `./ascii-kit`). The entry lists and register
  function lists in `decaf-react-component/SKILL.md:270-289`, `decaf-react-pages/SKILL.md:128`,
  `decaf-react-providers/SKILL.md:75`, `decaf-react/references/components.md:51, :126-130` and
  `decaf-react/references/bootstrap.md:152-158` predate them; `registerAsciiComponents` is missing.
  Update once the ascii work lands, or note it in the skill set.
- **Math route is now a model route**: `demo/AppRoutes.ts:144` uses
  `model: () => import("./models/MathPageModel")`, `demo/pages/MathPage.tsx` is deleted,
  `demo/models/MathPageModel.ts` and `demo/handlers/MathHandler.ts` are new.
  `decaf-react-pages/references/route-views-and-handlers.md:53` ("all demo pages are component
  routes today") is now false; no other skill cites `MathPage`.
- **`demo/main.tsx`** now calls `registerMathComponents()` between `registerDefaultComponents()`
  and `provideDecafDarkMode()`, so `decaf-react/references/bootstrap.md:58-124` ("The exact order
  from `demo/main.tsx`") is off by one line; harmless but the text claims exactness.
- `README.md`, `workdocs/5-HowToUse.md`, `demo/theme-stack/*.css` and `src/assets/core.css` were
  also modified concurrently; no skill quotes their content.

## Out of scope (not findings)

- `src/lib/engine/uidecorators/README.md → src/lib/guards/README.md` text itself, `AGENTS.md`,
  `.gitignore`, the missing `*-ui-skill` npm scripts and the concurrent ascii/math implementation
  are owned by the other delegates.
- `api.json` not listing callback props such as `onListen`: the generated schema lists `props`
  only; both `DecafRenderer` and `DecafPage` declare `onListen` in source, so the skills are right.

## Verdict

F1 and F2 make the skill set internally contradictory and point agents at paths that no longer
exist; F3 states a non-existent registration function as a universal rule. All are mechanical edits
inside `workdocs/ai/skills/decaf-react*` and `skills/decaf-react-ui/guidelines.md`.

CHANGES REQUESTED

## Round 2

Re-review after REPORT.md RUN2. Scope: verify each Round 1 finding against the current tree
(including commits `06449d3` ascii, `14a24bc` math, `81340fd` kanban/scrum stories).

- **F1 — fixed.** No `engine/uidecorators` citation remains (only the spec filename
  `uidecorators-package-adoption-contract`). Spot-checked rewrites: `decaf-react-route-access/SKILL.md`
  (`src/lib/guards/README.md`, `@decaf-ts/ui-decorators` re-exported by `src/lib/engine/index.ts`,
  `UiGuardFunction`/`UiGuardClass` in `src/lib/guards/RgxGuard.ts`, `decaf-react-pages` skill
  pointer), `decaf-react-overrides/SKILL.md:73`, `decaf-react-pages/SKILL.md:44,145,152`,
  `app-component-template.md:256`, `model-decorators.md:6,13`. All match the source.
- **F2 — fixed.** `decaf-react/SKILL.md:121-136` now carries the Apply/Ignore sibling table for all
  twelve skills; `decaf-react-code-smells` named correctly; only `decaf-react-consumer-migration`
  stays a gap. Broad grep for "no React skill / sibling skills do not exist / no React counterpart
  of decaf-angular-pages / no React styling skill / override doc" returns no hits;
  `library-gaps.md`, `theming.md`, `components.md`, renderer, route-access and the component gap
  bullet all updated. `decaf-react-renderer/SKILL.md:180` and `decaf-react-route-access:15-16`
  point to `decaf-react-pages`; `decaf-react-component` gap bullet now says generator/checker
  exist, npm scripts are the gap.
- **F3 — fixed.** `decaf-react-component/SKILL.md:275-295` and `components.md:52` document
  `diagrams` as import-only (`GraphRenderer`, `GraphWorkflowDocumentStore`, no
  `registerDiagramsComponents`, no engine tag) and the universal registration rule names the
  import-only exceptions (`diagrams`, `ascii-core`, `ascii-kit`) — verified against `src/diagrams`
  and `src/ascii-core/index.ts` / `src/ascii-kit/index.ts` (no `registerComponent`).
- **F4 — fixed.** `library-gaps.md:30-31`: sibling-skills row removed, `blocks/` (7) and
  `evals/prompts.json` stated correctly. `--dcf-menu-muted` removed from `theming.md:123-125`.
  `guidelines.md:20` now `public/i18n/en.json`. `decaf-react-testing/SKILL.md:42-43` now points at
  `tests/unit/components/*-theme-parity.spec.ts*` and `tests/unit/*-theme-parity.spec.ts*`
  (both globs resolve in the tree).
- **F5 — fixed.** `decaf-react-component/SKILL.md` has the Add/remove focus row (line 193, with the
  polite live region), the shared-union widening rule (line 109) and the field clear-button strip
  details (line 248: full-height strip, 1px divider, conditional `pl`) — consistent with
  `src/lib/components/form-elements/input-field/theme.ts:22`.
- **F6 — fixed and verified against the concurrent commits.** `ascii`, `ascii-core`, `ascii-kit`
  listed in `decaf-react-component/SKILL.md:275-295`, `decaf-react-pages/SKILL.md:128`,
  `decaf-react-providers/SKILL.md:75`, `components.md:127`, `bootstrap.md:157`, with
  `registerAsciiComponents` (`ngx-decaf-ascii`, `ngx-decaf-ascii-banner` — matches
  `src/ascii/register-ascii.ts`); `bootstrap.md:58-90` mirrors the current `demo/main.tsx` order
  including `registerMathComponents()`; `route-views-and-handlers.md:53-57` notes the math model
  route (matches `demo/AppRoutes.ts:144`, `demo/models/MathPageModel.ts`,
  `demo/handlers/MathHandler.ts`).

Regression checks re-run this round:
- `node skills/decaf-react-ui/scripts/check.mjs --coverage` → 105 components covered;
  `check.mjs skills/decaf-react-ui` and `.../blocks` → clean.
- Jest `route-access-doc.spec.tsx`, `theme-contract.spec.tsx`, `lib-close.spec.ts`,
  `docs-consistency.spec.ts` → 4 suites, 24 tests PASS.
- Backticked-path scan over all React skill files: only known-benign entries remain (consumer
  `src/...` placeholders, `../for-angular` paths, documented gaps, `scripts/guides.json` relative
  to the skill dir).

No new defects found. The three blocking findings and the demoted findings are resolved.

APPROVED
