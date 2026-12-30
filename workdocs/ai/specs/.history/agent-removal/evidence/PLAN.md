# Planning notes - R17 agent-removal

- Classification: spec route (feature playbook), row R17 of the for-react new-pattern program; planning artifacts
  under `workdocs/ai/specs/features/agent-removal/` only.
- Scope: delete `src/agent` (71 files, 47 component folders), remove `./agent` and `./agent/styles.css` exports,
  remove the `bundle-styles.mjs` agent block and styles-bundle entry, remove AgentPage/route/title/menu/CSS
  import/`.agent-demo` CSS, delete agent integration/Playwright tests, migrate three referencing specs, add a
  seven-test deterministic guard, remove four agent-only dependency declarations after a zero-use re-check with
  offline lock refresh, remove agent README sections in root README/workdocs while deferring full root README to
  R33, preserve terminal/i18n/R16/R18/diagrams, and keep the row gates green.
- Code map: no Graphify/CodeGraph index; sources opened include `package.json`, `package-lock.json`,
  `scripts/bundle-styles.mjs`, `demo/{App.tsx,constants.ts,main.tsx,styles.css,pages/AgentPage.tsx}`,
  `src/agent/**`, `tests/integration/agent/**`, `tests/unit/{utils/helpers.spec.ts,components/code-editor.spec.tsx,styling/styles-bundle.spec.ts,i18n/translate.spec.ts,terminal-entry.spec.tsx}`,
  `tests/playwright/agent-*.spec.ts`, `README.md`, `workdocs/{1-Header,4-Description,5-HowToUse,6-Related}.md`,
  `AGENTS.md`, `src/lib/i18n/*`, and the program policy/roadmap/scopes/inventory.
- Reference: for-angular has no agent entry at `285fee53`; no reference path changes.
- Constraints applied: no source/test/doc edits by the planning run; no commit, push, install, worktree,
  subagent or secrets; R16 concurrent changes preserved; roadmap status untouched.
- Baseline evidence: `evidence/baseline-gates.md`; dependency audit: `evidence/dependency-audit.md`;
  reference delta: `evidence/reference-delta.md`; proposals: `evidence/PROPOSALS.md`.
