# Shape proposals - R17 agent-removal

Three lenses written before judging; chosen shape is P2 on every fork (`REPORT.md` `## Decision`).

## Fork A - dependency declarations (ai, @ai-sdk/react, zustand, zod)

- **P1 - leave unused declarations (calendar precedent).** No lock refresh, but the roadmap row explicitly says
  the four dependencies are `used only there` and `the row re-checks each before removing it`; leaving them
  contradicts the row and keeps the package advertising the retired runtime.
- **P2 - zero-use re-check then remove manifest entries + offline lock refresh.** Run the grep across
  `src/demo/.storybook/tests/scripts`, remove empty-result deps from `package.json`, refresh the lock with
  `npm install --package-lock-only --offline --ignore-scripts` (no network/node_modules change). Satisfies the
  row, keeps transitive `zod` through `@decaf-ts/as-zod`, and flags any remaining use instead of removing it.
- **P3 - hand-edit `package-lock.json`.** Forbidden by AGENTS and fragile; rejected.
- **Judgment: P2.**

## Fork B - root docs scope (README + workdocs vs R33)

- **P1 - leave all root docs to R33.** Smallest R17 edit, but R33's out-of-scope table assigns `agent` README
  sections to R17 and `README.md` would keep a bullet linking the deleted `src/agent/README.md`; R33 criterion 16
  re-checks the subpath list after R17/R18.
- **P2 - remove agent sections only.** Edit `README.md` agent bullet and the agent mentions in
  `workdocs/1-Header.md`, `4-Description.md`, `5-HowToUse.md`, `6-Related.md`; defer full README regeneration,
  boilerplate cleanup and full workdocs rewrites to R33; leave `AGENTS.md` (R00-owned) and flag its stale row.
- **P3 - run `npx markdown-include` and rewrite root README now.** Conflicts with R33 AC14 and the uncommitted
  README/workdocs changes from other rows; rejected.
- **Judgment: P2.**

## Fork C - demo cleanup (AgentPage, route, menu, CSS import, dead `.agent-demo` rules)

- **P1 - remove only roadmap-named lines, keep `.agent-demo` CSS for R33.** Leaves dead CSS and a stale page
  stylesheet; R33 does a full rebuild (AC11 drops only old shell selectors, not `.agent-demo`), so the rules
  would survive indefinitely.
- **P2 - remove the page, route, title, menu item, CSS import and the `.agent-demo` block/media query.** All
  selectors belong only to `AgentPage.tsx` (grep); other demo routes/menu/styles stay.
- **P3 - rebuild the demo shell/routes with Tailwind now.** R33 owns the rebuild; rejected.
- **Judgment: P2.**

## Fork D - tests (agent suites, three referencing specs, new guard)

- **P1 - delete agent suites only.** Leaves `helpers.spec.ts` reading a missing file, `code-editor.spec.tsx`
  naming a missing caller and `styles-bundle.spec.ts` keeping an entry whose block left the script; tests fail.
- **P2 - delete agent suites, minimally migrate the three specs, add `tests/unit/agent-removal.spec.ts` with 7
  fixed tests.** Keeps existing counts 15/32/4 (code-editor test renamed to the remaining claim), drops only the
  deleted-path assertions, and leaves a deterministic guard for files/exports/demo/deps/docs/preserved carriers.
- **P3 - rewrite other component specs or add removal assertions in each component spec.** Scope creep and
  spreads ownership; rejected.
- **Judgment: P2.**

## Fork E - stale AGENTS.md folder table

- **P1 - edit `AGENTS.md` line 11 to drop `agent`.** One-line doc fix, but R33 plan records R00 ownership of
  `AGENTS.md` and R17 scopes no AGENTS file; rejected.
- **P2 - leave `AGENTS.md` untouched, record a `DECISION FLAGGED FOR REVIEW` in `REPORT.md`.** Preserves R00
  ownership and surfaces the staleness for the owner/R33 archive.
- **P3 - ignore the staleness.** Misses the removed entry in repo guidance; rejected.
- **Judgment: P2.**
