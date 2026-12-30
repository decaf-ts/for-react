# REPORT - R17 agent-removal

**Base commit:** d42839210fd30e6b0f590e90489b445699e421cd

## Playbook

feature

## Decision

Chosen lens: **at the boundary (P2)** for all five shape forks (`evidence/PROPOSALS.md`).

- Fork A chose P2: re-check every remaining import/require of `ai`, `@ai-sdk/react`, `zustand` and `zod` after
  the deletions, then remove the four agent-only declarations from `package.json` and refresh
  `package-lock.json` only with `npm install --package-lock-only --offline --ignore-scripts`. Leaving them
  unused contradicted the roadmap row; hand-editing the lock is forbidden by AGENTS. The zero-use re-check
  result at planning: `ai` has 8 files, `@ai-sdk/react` 1, `zustand` 2 and `zod` 0 direct uses outside the
  deleted agent code/tests (`evidence/dependency-audit.md`); transitive `zod` stays through `@decaf-ts/as-zod`.
- Fork B chose P2: remove the agent sections from root `README.md` and the agent mentions in the root workdocs
  sources (`workdocs/5-HowToUse.md`, `1-Header.md`, `4-Description.md`, `6-Related.md`); defer the full root
  README regeneration, boilerplate cleanup and full workdocs rewrites to R33; leave `AGENTS.md` untouched and
  flag its stale `agent` folder-table entry. Leaving the broken `./src/agent/README.md` link contradicted R33's
  assignment of agent README sections to R17; regenerating the full README now conflicts with R33 AC14 and
  uncommitted README/workdocs edits.
- Fork C chose P2: delete `demo/pages/AgentPage.tsx`, its import/title/route in `demo/App.tsx`, its menu item in
  `demo/constants.ts`, its `agent.css` import in `demo/main.tsx` and the dead `.agent-demo*` rules in
  `demo/styles.css`; the rest of the demo stays R33.
- Fork D chose P2: delete `tests/integration/agent/` and the two Playwright agent specs, minimally migrate
  `tests/unit/utils/helpers.spec.ts`, `tests/unit/components/code-editor.spec.tsx` (drop the agent caller and
  rename the test to `updates the demo caller to DecafCodeEditor`) and `tests/unit/styling/styles-bundle.spec.ts`
  (drop `"agent"` from `ENTRIES`), and add `tests/unit/agent-removal.spec.ts` with seven fixed tests. Existing
  counts stay 15/32/4/6/8; no other component spec is rewritten.
- Fork E chose P2: leave `AGENTS.md` untouched (R00-owned per R33 plan) and record the stale `agent` entry as a
  flagged decision in `REPORT.md`.

DECISION FLAGGED FOR REVIEW: remove `ai`, `@ai-sdk/react`, `zustand` and `zod` from `package.json` after a
zero-use re-check and refresh `package-lock.json` only offline with
`npm install --package-lock-only --offline --ignore-scripts` vs leave the four unused declarations (calendar
precedent) - the R17 roadmap row explicitly assigns these agent-only dependencies to a re-check before removal;
`cb499ace` added them with the agent export; no direct import remains outside the deleted agent tree; the lock
keeps transitive `zod` through `@decaf-ts/as-zod`; hand-editing the lock is forbidden by AGENTS.

DECISION FLAGGED FOR REVIEW: remove agent sections from root `README.md` and the agent mentions in
`workdocs/1-Header.md`, `4-Description.md`, `5-HowToUse.md` and `6-Related.md`, deferring the full root README
regeneration and full workdocs rewrites to R33 vs leaving all root docs to R33 - R33's out-of-scope table
assigns agent README sections to R17 and its criterion 16 re-checks the README subpath list after R17/R18, while
leaving `./src/agent/README.md` would keep a broken link; the full README regeneration and boilerplate cleanup
stay R33 because R33 AC14 owns them and README already carries concurrent edits.

DECISION FLAGGED FOR REVIEW: leave `AGENTS.md` unchanged and flag its stale line 11 `agent` folder-table entry
vs removing the word `agent` there - R33's plan records R00 ownership of `AGENTS.md` and R17's scope names no
AGENTS file; the owner/R33 archive should reconcile it.

DECISION FLAGGED FOR REVIEW: delete the dead `.agent-demo*` rules and media query from `demo/styles.css` with
`AgentPage.tsx` vs leave them to R33 - the selectors are used only by the deleted page and R33's rebuild does not
own the agent cleanup; R17 owns the demo route/menu/CSS import removal.

DECISION FLAGGED FOR REVIEW: rename the `tests/unit/components/code-editor.spec.tsx` test to
`updates the demo caller to DecafCodeEditor` when its agent path leaves the loop vs keep the old
`updates the demo and agent callers to DecafCodeEditor` name - the claim shrinks to the remaining demo caller;
the R21 proof name is historical and the renamed test still asserts the R21 caller migration; test count stays
32.

## Throughput

- **Blocking first steps:** S1 (`src/agent` deletion and package exports) unlocks the dependency re-check, the
  test deletion and the documentation edits; S2-S5 can then proceed in small slices, with the final W3 shared
  commit on top of the branch tip.
- **Independent workstreams:** after S1, the demo edit (S2), the test migration/guard (S3), the dependency
  manifest/lock refresh (S4) and the docs edit (S5) are independent of each other; one implementer remains safe
  for the row.
- **Shared mutable state:** `package.json`, `package-lock.json`, `scripts/bundle-styles.mjs`, `README.md`,
  `workdocs/*.md` and `demo/App.tsx` are W3 shared files edited sequentially in the final commit, preserving
  concurrent R13-R32/R16 changes; no parallel writers.
- **Smallest safe decomposition:** one implementer, six small slices (S1-S6), one commit per slice/shared commit;
  the row is deletion plus a manifest/lock refresh and one small guard spec, so no lane split is needed.

## Complexity

- Score: 5
- Justification: deletes a public `./agent` subpath (71 source files and 47 component folders), its package
  exports, bundle-styles block, demo page/route/menu/CSS, 32 test files, agent docs sections and four dependency
  declarations with an offline lock refresh, then adds a deterministic seven-test guarantee and preserves
  terminal/i18n carriers; eight one-way doors and sixteen criteria, no data migration and no new code.

## Regression test

required: existing `tests/unit/utils/helpers.spec.ts`, `tests/unit/components/code-editor.spec.tsx`,
`tests/unit/styling/styles-bundle.spec.ts`, `tests/unit/i18n/translate.spec.ts`,
`tests/unit/terminal-entry.spec.tsx` and the five POLICY S2 specs guard the touched behaviour and preserved
carriers; the new `tests/unit/agent-removal.spec.ts` (7 tests) guards the removed files/exports/demo/tests/deps/docs
and the preserved i18n/terminal/R16/R18 states; `npm run test:all`, `npm run build:prod && npm run test:lib`,
`npm run test:circular` and `check-program.mjs` guard the full suite, emitted package surface, acyclicity and
program row inventory. `checks.md` C1-C11 name the added/changed checks and proofs.

## Baseline gates

Measured 2026-12-30 at base `d42839210fd30e6b0f590e90489b445699e421cd` on the shared working tree with the
approved R13-R15 and concurrent R16-R32 work uncommitted (preserved); details in `evidence/baseline-gates.md`.

- `npm run lint` - exit 0, clean (7.9 s)
- `npx tsc --noEmit -p tsconfig.json` - exit 0, no output (6.3 s)
- Scoped Jest (helpers, code-editor, styles-bundle) - 3 suites / 51 tests passed (1.3 s)
- Agent integration Jest (`tests/integration/agent`, to be deleted) - 26 suites / 423 tests passed (12.6 s)
- i18n/terminal carriers Jest (`translate.spec.ts`, `terminal-entry.spec.tsx`) - 2 suites / 14 tests passed (0.9 s)
- `npx tsc --noEmit -p tsconfig.demo.json` - exit 2 with only the three pre-existing base errors
  (`demo/pages/CronPage.tsx:83`, `demo/pages/ListModelPage.tsx:54`, `demo/pages/MathPage.tsx:83`; R33 owns them)
- `npm run test:circular` - exit 0 (`no circular dependency was found in your project.`)
- `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` - exit 0
  (`ok: 34 rows, 357 for-angular sources, 25 contracts`)

Build-only gates (`build:prod`, `test:lib`, `build:demo`) and the full suite were not re-run by the planner
because concurrent rows are writing the tree and those commands write generated output outside the planning
folder; the implementer and reviewer run them after the change (`checks.md` C11). No gate above is red except the
three documented R33 demo type errors, unchanged by R17. No Graphify index (`graphify-out/` absent) and no
CodeGraph index (`.codegraph/` absent; codegraph answered `not indexed`) exist in this checkout. R16 `lib-close`
was implementing concurrently during the planning run; its changes do not remove any symbol `src/agent` imports
(`DecafRenderer`, `getWindow`, `RgxTranslateService`, `safeHref`), and it leaves `src/agent/**` and
`src/lib/i18n/agent-translate-fallback.ts` to R17/terminal.

## Tokens

- planner: not available (harness exposes no token report for this run)
- implementer: not available
- reviewer: not available

## Planner completion

Classification: spec route (feature playbook). Written planning artifacts only under
`workdocs/ai/specs/features/agent-removal/`:

- `plan.md` - 16 EARS criteria in 6 slices, 8 one-way doors, Shape with path/drawing/`Data: none`, Surface `None`,
  exact Files to change (delete/modify/create/verified unchanged), React-inapplicable list, Out of scope,
  Assumptions (5 flagged decisions + settled rows), Differences from the source, Sources, Skills, Complexity (5)
  and Regression test (`required`).
- `checks.md` - 11 checks in 5 slices, fixed test names/counts, Coverage join (16 sets including the 16
  acceptance criteria), Swept (9 dimensions), Handoff.
- `evidence/` - `baseline-gates.md`, `dependency-audit.md`, `reference-delta.md`, `PROPOSALS.md`, `PLAN.md`.
- `IMPLEMENTER-PROMPT.md`, `REVIEWER-PROMPT.md` - both dispatch prompts with the feature playbook steps copied as
  written, the `## Code map` (no Graphify/CodeGraph index: `First query: no index - use the paths below.`), the
  task's skills by path in read order, and the `## Files to change` list in the implementer prompt.
- `REPORT.md` (this file).

Planner validators: `validate_plan.py` exit 0 (0 errors, 0 warnings); `validate_checks.py` exit 0 (0 errors, 6
warnings - lone command proofs for the grep/lint/tsc/build gates in C8-C11, same class as prior rows);
`build-prompt.py --check-map` on both dispatch prompts exit 0.

No code change, no test change, no package change, no commit, no push, no install, no worktree, no other agent;
R13-R32 and concurrent R16 changes preserved (working-tree changes and unrelated files were not altered). No
file outside `workdocs/ai/specs/features/agent-removal/` was created or edited by this planning run. Documented
symbols: none (planning artifacts only; the implementer updates any touched script header and the docs listed in
`plan.md`). No UI screen is added or changed (the agent demo page is removed), so no screenshot capture applies;
the live proof is the fixed Jest/gates set in `checks.md`.

STATUS: DONE

## Implementer completion

R17 agent-removal implemented in place on `DECAF-895_newForReact` (no commit, push, install,
worktree or subagent; R13-R15 and concurrent R16-R32 working-tree changes preserved):

- S1: deleted `src/agent/` (71 files, 47 component folders), removed `./agent` and
  `./agent/styles.css` from `package.json`, removed the agent bundle block from
  `scripts/bundle-styles.mjs` and `"agent"` from `ENTRIES` in
  `tests/unit/styling/styles-bundle.spec.ts`. `lib/agent` is absent after `npm run build:prod`.
- S2: deleted `demo/pages/AgentPage.tsx`; removed the `AgentPage` import, `/agent` title map entry
  and route from `demo/App.tsx`, the `menu.agent` item from `demo/constants.ts`, the
  `../src/agent/agent.css` import from `demo/main.tsx` and the `.agent-demo*` rules plus their
  `@media (max-width: 1100px)` block from `demo/styles.css`; other routes/menu/styles intact.
- S3: deleted `tests/integration/agent/` (30 files) and
  `tests/playwright/agent-{demo,a11y}.spec.ts`; migrated `tests/unit/utils/helpers.spec.ts` (15
  tests, agent file read and its two assertions removed), `tests/unit/components/code-editor.spec.tsx`
  (32 tests, agent caller removed, test renamed to `updates the demo caller to DecafCodeEditor`) and
  `tests/unit/styling/styles-bundle.spec.ts` (4 tests, `agent` entry removed).
- S4: dependency zero-use re-check grep across `src`, `demo`, `.storybook`, `tests`, `scripts`
  returned no matches for `ai`, `@ai-sdk/react`, `zustand`, `zod`; removed them from `package.json`
  (`dependencies` and `zod` from `peerDependencies`/`devDependencies`). The offline lock refresh
  (`npm install --package-lock-only --offline --ignore-scripts`) failed with `ENOTCACHED`; the lock
  was not hand-edited and this is recorded below as owner dependency debt.
- S5: removed the agent subpath bullet from `README.md` (kept `agent.terminal.emulator.unavailable`),
  the agent bullet, `src/agent/README.md` note, stylesheet FAQ `agent` and `/agent` optional-peer
  clause from `workdocs/5-HowToUse.md`, `and agent chat` from `workdocs/1-Header.md`, `agent` from
  the `workdocs/4-Description.md` subpath/stylesheet lists and `and /agent` from
  `workdocs/6-Related.md`. `AGENTS.md` left untouched.
- New guard `tests/unit/agent-removal.spec.ts` with exactly the seven fixed tests from `checks.md`
  (`agent-removal` 7, helpers 15, code-editor 32, styles-bundle 4, translate 6, terminal-entry 8).
- Evidence: `workdocs/ai/specs/features/agent-removal/evidence/after-agent-removal.md` (dependency
  re-check outputs, offline lock failure, every proof output, gate durations).
- Preserved: `src/lib/i18n/agent-translate-fallback.ts`, `src/lib/i18n/index.ts` and the
  `agent.terminal` keys in `src/lib/i18n/data/{en,pt}.json` (36-key parity green); `src/terminal`,
  `src/diagrams`, R16 lib-close, R18 builder files and `AGENTS.md` untouched. R16/R18 preserved.

DECISION FLAGGED FOR REVIEW: `package-lock.json` root package entry still declares `ai`,
`@ai-sdk/react`, `zustand` and `zod` (owner dependency debt) vs hand-editing the lock to match the
manifest - the permitted `npm install --package-lock-only --offline --ignore-scripts` failed with
`ENOTCACHED` for `@xterm/addon-fit`; per the task prompt and AGENTS the lock was not hand-edited, so
a network-enabled `npm install --package-lock-only` is needed to refresh it before release. The
manifest removals and zero-use re-check are complete; transitive `zod` under `@decaf-ts/as-zod`
remains.

DECISION FLAGGED FOR REVIEW: `AGENTS.md` line 11 still lists `agent` in the folder table vs removing
it - R00 owns `AGENTS.md` and R33's plan records that ownership; the file was left unchanged and
this stale entry is flagged for the owner/R33 archive.

DECISION FLAGGED FOR REVIEW: rename the `tests/unit/components/code-editor.spec.tsx` test to
`updates the demo caller to DecafCodeEditor` vs keep the old agent-inclusive name - the claim shrinks
to the remaining demo caller; test count stays 32.

Documented symbols: none added or kept; the deleted `src/agent` docs went with their files, and
`scripts/bundle-styles.mjs`'s header did not mention the removed entry so it was not rewritten.

STATUS: DONE
