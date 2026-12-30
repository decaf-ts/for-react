# Agent removal

**Approved**: 2026-12-30 - user: "Plan row R17 `agent-removal` following spec-lean format used by prior rows (`workdocs/ai/specs/features/agent-removal/`: REPORT.md, plan.md, checks.md, IMPLEMENTER-PROMPT.md, REVIEWER-PROMPT.md, evidence/)." (this message is my authorization; program-wide approval of remaining rows in POLICY.md, 2026-12-28)

Row R17 of [the program roadmap](../for-react-new-pattern-program/roadmap.md). Rules: [POLICY.md](../for-react-new-pattern-program/POLICY.md).
Checks: [checks.md](checks.md). Reference: for-angular `285fee53321e29ddbbb66ff312ebe9fd149a1342` (`DECAF-26_newForAngular`, read-only; no `src/agent` path exists at the reference - the entry left for-angular on 2026-12-26 in `5229227c`, "it belongs to the harness", inventory section 3.1; `evidence/reference-delta.md`).

## Problem

`@decaf-ts/for-react` still ships the `./agent` entry that for-angular removed and the owner retired in AD-011
("`src/agent` and its export are deleted; the code stays in git history at `9b91152`"). The tree carries 71
files under `src/agent` (47 component folders plus `components/index.ts`, services, models, react, i18n, utils,
`types.ts`, `public-api.ts`, `index.ts`, `agent.css` and `README.md`), the `./agent` and `./agent/styles.css`
exports in `package.json` (`package.json:157-167,180`), an agent block in `scripts/bundle-styles.mjs`
(`:174-178`), `demo/pages/AgentPage.tsx` with its `/agent` route, title, menu item, stylesheet import and
`.agent-demo` CSS rules (`demo/main.tsx:10`, `demo/App.tsx:32,55,103`, `demo/constants.ts:27`,
`demo/styles.css:1607-1674`), 30 integration test files (26 specs) under `tests/integration/agent`, two
Playwright specs (`tests/playwright/agent-demo.spec.ts`, `agent-a11y.spec.ts`), the agent README sections in
root `README.md` and the root workdocs sources, and four agent-only dependency declarations (`ai`,
`@ai-sdk/react`, `zustand` in `dependencies`; `zod` in `peerDependencies` and `devDependencies`, added with the
agent export in commit `cb499ace`).

The people who pay are every consumer reading the published export map and installing dependencies for an
entry that has no source, every row and reviewer that must keep the dead entry wired, and R33, which cannot
regenerate a clean-root README while the agent subpath and its links remain. When this ships, the package
declares no `/agent` subpath or stylesheet, no agent source, demo route, test suite, README section or
agent-only dependency remains, and a deterministic seven-test guard proves the absence and the preserved
terminal/i18n carriers.

## Shape

This reuses the existing package manifest, build script, demo entry and Jest gates; it adds no runtime module,
no dependency and no new subsystem. The rules that change an outcome (removed exports/dependencies, removed
build block, removed demo wiring, removed tests/docs and the preserved carriers) run in a deterministic Jest
spec `tests/unit/agent-removal.spec.ts` (door 7) that reads `package.json`, `scripts/bundle-styles.mjs`, the
demo files, the test tree and the docs, plus the existing scoped specs and row gates.

1. `src/agent/` (door 1) - delete all 71 files; package exports and dependency declarations in `package.json`
   lose `./agent`, `./agent/styles.css` and the agent-only deps with the offline `package-lock.json` refresh
   (door 5).
2. `scripts/bundle-styles.mjs` (door 2) - remove the agent `bundle(...)` block so `lib/agent/styles.css` is no
   longer emitted.
3. `demo/App.tsx` (door 3) - remove the AgentPage import, `/agent` title entry and route; remove the menu item
   in `demo/constants.ts`, the agent stylesheet import in `demo/main.tsx`, `demo/pages/AgentPage.tsx` and the
   `.agent-demo` CSS block in `demo/styles.css`.
4. `tests/` (door 4) - delete `tests/integration/agent/` and the two Playwright agent specs; migrate
   `tests/unit/utils/helpers.spec.ts`, `tests/unit/components/code-editor.spec.tsx` and
   `tests/unit/styling/styles-bundle.spec.ts`; the new `tests/unit/agent-removal.spec.ts` (door 7) proves the
   removal and the preserved carriers.
5. `README.md` (door 6) - remove the agent subpath bullet and the agent mentions in the root workdocs sources;
   full root README regeneration and stale boilerplate stay with R33.
6. out: the package and demo build without the entry, and `npm run test:lib`, `test:circular`,
   `check-program.mjs` and the Jest proofs pass.

```mermaid
flowchart TD
    A["`src/agent/` (door 1) deleted (71 files)"] -->|1| B["`package.json` exports and dependencies (door 1, door 5)"]
    B -->|2| L["`package-lock.json` offline refresh (door 5)"]
    A -->|3| C["`scripts/bundle-styles.mjs` agent block removed (door 2)"]
    D["`demo/App.tsx` + constants/main/styles + AgentPage deleted (door 3)"] -->|4| E["demo build"]
    F["`tests/integration/agent` and Playwright agent specs deleted (door 4)"] -->|5| G["migrated helpers/code-editor/styles-bundle specs (door 4)"]
    G -->|6| H["`tests/unit/agent-removal.spec.ts` (door 7)"]
    A -->|7| H
    B -->|8| H
    C -->|9| H
    D -->|10| H
    I["`README.md` and root workdocs agent sections removed (door 6)"] -->|11| H
    H -->|12| J["row gates and tests green (door 8)"]
```

**Changes underneath**

| Front | What changes |
| --- | --- |
| package surface | `package.json` removes the `./agent` export object (`:157-167`) and `./agent/styles.css` (`:180`); consumers importing `@decaf-ts/for-react/agent` lose the subpath (0.0.1, AD-011/W6, no compatibility alias). `package-lock.json` root package entries drop the four direct declarations after the offline refresh. |
| dependencies | `package.json` drops `@ai-sdk/react` `^4.0.181`, `ai` `^7.0.177` and `zustand` `^5.1.0` from `dependencies` and `zod` `^3.25.76 \|\| ^4.1.8` from `peerDependencies` plus `^4.6.7` from `devDependencies`; the lock keeps transitive `zod` under `@decaf-ts/as-zod` (dependency of `@decaf-ts/as-graph`). |
| build and styles | `scripts/bundle-styles.mjs:174-178` loses the agent bundle block; `tests/unit/styling/styles-bundle.spec.ts:24` drops `"agent"` from `ENTRIES`; `npm run build:prod` no longer emits `lib/agent/styles.css` or agent trees. |
| demo | `demo/pages/AgentPage.tsx` is deleted; `demo/App.tsx` loses `:32` import, `:55` title entry and `:103` route; `demo/constants.ts:27` loses the menu item; `demo/main.tsx:10` loses `../src/agent/agent.css`; `demo/styles.css:1607-1674` loses `.agent-demo*` rules; every other route, menu item, title and style stays. |
| tests | `tests/integration/agent/` (30 files, 26 specs) and `tests/playwright/agent-{demo,a11y}.spec.ts` are deleted; `tests/unit/utils/helpers.spec.ts` stops reading the agent window importer (15 tests); `tests/unit/components/code-editor.spec.tsx` drops the agent caller from its loop and renames its test to `updates the demo caller to DecafCodeEditor` (32 tests); `tests/unit/styling/styles-bundle.spec.ts` keeps 4 tests; new `tests/unit/agent-removal.spec.ts` has 7 fixed tests. |
| docs | `src/agent/README.md` leaves with the folder; root `README.md` loses the agent bullet (`:118-123`) and keeps the `agent.terminal.emulator.unavailable` line (`:680`); `workdocs/5-HowToUse.md` loses the agent bullet (`:110-115`), the `src/agent/README.md` reference (`:157`) and the agent FAQ entries (`:616,628-629`); `workdocs/1-Header.md:4`, `4-Description.md:9,11` and `6-Related.md:5` drop their agent mentions; full root README regeneration stays R33; `AGENTS.md` stays untouched (R00-owned) and is flagged stale. |
| preserved carriers | `src/lib/i18n/agent-translate-fallback.ts`, `src/lib/i18n/index.ts` and the `agent.*` catalog keys in `src/lib/i18n/data/{en,pt}.json` stay (E16; `/terminal` and `translate.spec.ts`/`terminal-entry.spec.tsx` use them). R16 lib-close, R18 builder files and `src/diagrams/**` stay. |

Data: none - removes source, demo wiring, tests and docs; no persisted record, storage key or model schema changes.

## Surface

None - no HTTP route, no CLI and no stored entity; the removed package subpath is specified in Landing and Criteria.

## Landing

| One-way door | Literal shape | Alternative rejected |
| --- | --- | --- |
| 1. Agent source and package exports removed | Delete the directory `src/agent/` with its 71 files: the 47 component files under `src/agent/components/<name>/<Name>.tsx`, `src/agent/components/index.ts`, `src/agent/i18n/agentTranslate.ts`, `src/agent/models/{AgentChatComposerModel,AgentChatMessageModel,index}.ts`, `src/agent/react/{AgentChatProvider.tsx,agentChatStore.ts,index.ts,useAgentChat.ts}`, `src/agent/services/{AgentChatFakeTransport,AgentChatLegacyChatTransportAdapter,agentEnvelopeChunks,agentEnvelopeFold,agentTranscriptMarkdown,GraphRunAgentChatTransport,index,InMemoryAgentChatHistorySource,InMemoryAgentKnowledgeBaseSource}.ts`, `src/agent/utils/agentMediaUrl.ts`, `src/agent/types.ts`, `src/agent/public-api.ts`, `src/agent/index.ts`, `src/agent/agent.css` and `src/agent/README.md`; in `package.json` remove the complete `"./agent": { ... }` object (`:157-167`) and the `"./agent/styles.css": "./lib/agent/styles.css"` line (`:180`), leaving every other export unchanged; add no alias and no re-export | Keep the entry, a deprecated alias or an empty folder: AD-011 states deletion, the reference removed the entry (`5229227c`), and W6 forbids compatibility aliases in 0.0.1 |
| 2. Bundle-styles agent block removed | Delete the `bundle(path.join(root, "src", "agent"), path.join(root, "lib", "agent", "styles.css"), "@decaf-ts/for-react/agent component styles")` call at `scripts/bundle-styles.mjs:174-178`; remove `"agent"` from `ENTRIES` at `tests/unit/styling/styles-bundle.spec.ts:24`; `bundle-styles.mjs` keeps the charts/math/terminal/gantt/diagrams/cron blocks and root style bundling; `npm run build:prod` emits no `lib/agent/styles.css` | Leave the block: `bundle()` exits 1 when `src/agent` is missing, and a dead stylesheet would still ship in the tarball |
| 3. Demo agent route, menu, page and CSS removed | Delete `demo/pages/AgentPage.tsx`; in `demo/App.tsx` remove `import { AgentPage } from "./pages/AgentPage";` (`:32`), `"/agent": "menu.agent",` (`:55`) and `<Route path="/agent" element={<AgentPage />} />` (`:103`); in `demo/constants.ts` remove `{ label: "menu.agent", icon: "ti-robot", url: "/agent" },` (`:27`); in `demo/main.tsx` remove `import "../src/agent/agent.css";` (`:10`); in `demo/styles.css` remove the `.agent-demo` selector block from `.agent-demo {` through the closing brace of its `@media (max-width: 1100px)` block (`:1607-1674`); keep every other demo route, menu item, title, stylesheet import and selector | Leave the route/menu/CSS to R33: R33's plan lists `demo/pages/AgentPage.tsx`, its route, menu item and CSS import as R17-owned and its AC1/AC9 require the route and `agent.css` import absent; dead `.agent-demo` rules belong to the removed page |
| 4. Agent tests deleted and remaining references migrated | Delete `tests/integration/agent/` (30 files: 26 `.spec.*`, `ai-sdk-mock.ts`, `pure-helpers.ts`, `test-utils.tsx`, `xyflow-mock.ts`), `tests/playwright/agent-demo.spec.ts` and `tests/playwright/agent-a11y.spec.ts`; in `tests/unit/utils/helpers.spec.ts` remove the `const agent = fs.readFileSync(path.join(root, "src/agent/react/useAgentChat.ts"), "utf8")` block and its two `expect(agent, ...)` assertions (`:241-248`), keeping 15 tests; in `tests/unit/components/code-editor.spec.tsx` remove `"src/agent/components/chat-artifact-editor/ChatArtifactEditor.tsx"` from the loop (`:980`) and rename the test at `:978` to `updates the demo caller to DecafCodeEditor`, keeping 32 tests; in `tests/unit/styling/styles-bundle.spec.ts` remove `"agent"` from `ENTRIES` (`:24`), keeping 4 tests; no other test keeps a `src/agent` reference | Leave the suites or assertions: they fail on missing files and would keep dead code as a test obligation; rewriting other components' specs is outside R17 |
| 5. Dependency re-check, manifest removal and offline lock refresh | Before each removal, grep `src demo .storybook tests scripts` for every import/require of `ai`, `@ai-sdk/react`, `zustand` and `zod` (excluding `node_modules`, `lib`, `dist`, `dist-demo`, `package-lock.json`), recording the command and output in `evidence/after-agent-removal.md`; remove `"@ai-sdk/react": "^4.0.181"`, `"ai": "^7.0.177"` and `"zustand": "^5.1.0"` from `dependencies`, and `"zod": "^3.25.76 \|\| ^4.1.8"` from `peerDependencies` and `"zod": "^4.6.7"` from `devDependencies` in `package.json`; refresh `package-lock.json` only with `npm install --package-lock-only --offline --ignore-scripts` (no network, no `node_modules` change); if the re-check finds a remaining use, keep that dependency and record a `DECISION FLAGGED FOR REVIEW` with the file and line | Leave the four declarations unused (calendar precedent) or hand-edit the lockfile: R17's roadmap row explicitly assigns the four agent-only dependencies to a re-check before removal, `cb499ace` added them with the agent export, and hand-editing locks violates AGENTS; `zod` stays in the lock transitively through `@decaf-ts/as-zod`, which is fine |
| 6. Agent README sections removed, full root README deferred to R33 | In root `README.md` remove the six-line `@decaf-ts/for-react/agent` subpath bullet (`:118-123`) and keep every other line, including `agent.terminal.emulator.unavailable` (`:680`); in `workdocs/5-HowToUse.md` remove the agent bullet (`:110-115`), change `:157` to name only `src/diagrams/README.md`, remove `agent` from the stylesheet FAQ list (`:616`) and the `/agent` optional-peer clause (`:628-629`); in `workdocs/1-Header.md:4` remove `and agent chat`; in `workdocs/4-Description.md:9,11` remove `agent` from both lists; in `workdocs/6-Related.md:5` remove the `and /agent` clause; do not run `npx markdown-include` or rewrite other README boilerplate; leave `AGENTS.md` unchanged and record its stale `agent` folder-table entry as flagged | Leave all docs to R33 (leaves a broken `./src/agent/README.md` link and contradicts R33's out-of-scope assignment of agent README sections to R17), regenerate the full `README.md` now (conflicts with R33 AC14 and uncommitted README edits), or edit `AGENTS.md` (R00-owned per R33 plan) |
| 7. Deterministic agent-removal guard | Create `tests/unit/agent-removal.spec.ts` with exactly 7 tests using Node `fs`/`path` and `JSON.parse` of `package.json`/`package-lock.json`: `removes every src/agent file and the agent demo page`, `removes the ./agent and ./agent/styles.css package exports`, `removes the bundle-styles agent block and styles-bundle entry`, `removes the agent demo route menu item stylesheet import and CSS`, `removes the agent test suites and migrates the remaining test references`, `removes the four agent-only dependencies after the zero-use re-check`, `removes agent README sections while preserving agent i18n terminal keys and other entries`; the scan excludes `tests/unit/agent-removal.spec.ts` itself where it names the removed paths | Rely on grep output in `REPORT.md` or a one-off shell check: no regression guard would keep the entry from returning; adding the guards to unrelated component specs spreads ownership |
| 8. Row gates and preservation | `npm run lint`, `npx tsc --noEmit -p tsconfig.json`, `npm run test:all`, `npm run build:prod && npm run test:lib`, `npm run test:circular`, `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` and `npm run build:demo` exit 0; `npx tsc --noEmit -p tsconfig.demo.json` shows only the three pre-existing base errors (`demo/pages/CronPage.tsx:83`, `demo/pages/ListModelPage.tsx:54`, `demo/pages/MathPage.tsx:83`) and none in the files this row edits; the five POLICY S2 specs and `tests/unit/i18n/translate.spec.ts` (6), `tests/unit/terminal-entry.spec.tsx` (8) stay green; `REPORT.md` records proof outputs, the dependency re-check outputs, the flagged decisions and `R16/R18 preserved` | Carrying a red gate, fixing the three R33 demo errors, or changing unrelated components/tests: base failures are owned by R33 and every row keeps the branch green |

## Criteria

### S1: Remove the agent entry and package/build surface (P2)

**Acceptance Criteria**

1. The directory `src/agent` SHALL NOT exist after the row, and its 71 files (the 47 `src/agent/components/<name>/<Name>.tsx` files, `src/agent/components/index.ts`, `src/agent/i18n/agentTranslate.ts`, the three `src/agent/models/*` files, the four `src/agent/react/*` files, the nine `src/agent/services/*` files, `src/agent/utils/agentMediaUrl.ts`, `src/agent/types.ts`, `src/agent/public-api.ts`, `src/agent/index.ts`, `src/agent/agent.css` and `src/agent/README.md`) SHALL be absent.
2. The `package.json` `exports` map SHALL NOT contain `"./agent"` or `"./agent/styles.css"` and SHALL keep the root `"."`, `"./charts"`, `"./terminal"`, `"./diagrams"`, `"./styles.css"`, `"./assets/*"` and every other current export unchanged.
3. `scripts/bundle-styles.mjs` SHALL contain no bundle call for `src/agent`, `lib/agent/styles.css` or `@decaf-ts/for-react/agent component styles`; the `ENTRIES` list in `tests/unit/styling/styles-bundle.spec.ts` SHALL NOT contain `"agent"`; WHEN `npm run build:prod` runs THEN `lib/agent/styles.css` SHALL NOT exist.
4. The demo SHALL NOT contain `demo/pages/AgentPage.tsx`; `demo/App.tsx` SHALL NOT import `AgentPage`, SHALL NOT map `"/agent"` in `titles` and SHALL NOT declare the `/agent` route; `demo/constants.ts` SHALL NOT contain the `{ label: "menu.agent", icon: "ti-robot", url: "/agent" }` entry; `demo/main.tsx` SHALL NOT import `../src/agent/agent.css`; `demo/styles.css` SHALL contain no `.agent-demo` selector; the other demo routes, menu items, titles and styles SHALL remain.

### S2: Delete agent tests and migrate remaining references (P2)

**Acceptance Criteria**

5. The test tree SHALL NOT contain `tests/integration/agent` (30 files: 26 spec files and 4 helpers), `tests/playwright/agent-demo.spec.ts` or `tests/playwright/agent-a11y.spec.ts`.
6. The spec `tests/unit/utils/helpers.spec.ts` SHALL keep its 15 tests and SHALL NOT read `src/agent/react/useAgentChat.ts`; `tests/unit/components/code-editor.spec.tsx` SHALL keep its 32 tests with the test name `updates the demo caller to DecafCodeEditor` and SHALL NOT reference `src/agent/components/chat-artifact-editor/ChatArtifactEditor.tsx`; `tests/unit/styling/styles-bundle.spec.ts` SHALL keep its 4 tests; no test file outside `tests/unit/agent-removal.spec.ts` SHALL reference `src/agent`.
7. `tests/unit/agent-removal.spec.ts` SHALL contain exactly the 7 tests `removes every src/agent file and the agent demo page`, `removes the ./agent and ./agent/styles.css package exports`, `removes the bundle-styles agent block and styles-bundle entry`, `removes the agent demo route menu item stylesheet import and CSS`, `removes the agent test suites and migrates the remaining test references`, `removes the four agent-only dependencies after the zero-use re-check` and `removes agent README sections while preserving agent i18n terminal keys and other entries`.

### S3: Remove the agent-only dependencies after a zero-use re-check (P2)

**Acceptance Criteria**

8. Before removing each dependency the implementer SHALL re-check every remaining import or require of `ai`, `@ai-sdk/react`, `zustand` and `zod` across `src`, `demo`, `.storybook`, `tests` and `scripts`; WHEN the re-check finds no remaining use THEN the dependency SHALL be removed; IF the re-check finds a remaining use THEN that dependency SHALL stay and `REPORT.md` SHALL record a `DECISION FLAGGED FOR REVIEW` with the file and line.
9. `package.json` SHALL NOT declare `@ai-sdk/react` `^4.0.181`, `ai` `^7.0.177` or `zustand` `^5.1.0` in `dependencies`, SHALL NOT declare `zod` in `peerDependencies` or `devDependencies`, and SHALL keep every other dependency, peer and devDependency; WHEN the removal lands THEN `package-lock.json` SHALL be refreshed only with `npm install --package-lock-only --offline --ignore-scripts`, its root package entry SHALL have no direct `ai`, `@ai-sdk/react`, `zustand` or `zod` declaration, and transitive `zod` entries required by `@decaf-ts/as-zod` (dependency of `@decaf-ts/as-graph`) MAY stay.

### S4: Remove agent README and docs sections (P2)

**Acceptance Criteria**

10. The root `README.md` SHALL NOT contain the `@decaf-ts/for-react/agent` subpath bullet or the text `./src/agent/README.md` and SHALL keep the `agent.terminal.emulator.unavailable` terminal text; the full root `README.md` regeneration and stale boilerplate cleanup SHALL remain R33 work.
11. The root workdocs sources SHALL NOT mention the removed agent entry: `workdocs/5-HowToUse.md` SHALL NOT contain `@decaf-ts/for-react/agent`, `./src/agent/README.md`, `agent` in the stylesheet subpath list or `/agent` in the optional peer FAQ; `workdocs/1-Header.md` SHALL NOT contain `agent chat`; `workdocs/4-Description.md` SHALL NOT list `agent` among the subpath exports or stylesheets; `workdocs/6-Related.md` SHALL NOT contain `/agent`; `AGENTS.md` SHALL remain unchanged and its stale `agent` folder-table entry SHALL be recorded as a flagged item in `REPORT.md`.
12. The root `README.md` SHALL keep the `agent.terminal.emulator.unavailable` line and every non-agent section unchanged by this row; `workdocs/5-HowToUse.md`, `workdocs/1-Header.md`, `workdocs/4-Description.md` and `workdocs/6-Related.md` SHALL keep all non-agent text unchanged.

### S5: Preserve terminal/i18n carriers and the rest of the program (P2)

**Acceptance Criteria**

13. The preserved carriers `src/lib/i18n/agent-translate-fallback.ts`, `src/lib/i18n/index.ts`, `src/lib/i18n/data/en.json` and `src/lib/i18n/data/pt.json` SHALL remain unchanged; `tests/unit/i18n/translate.spec.ts` (6 tests) and `tests/unit/terminal-entry.spec.tsx` (8 tests) SHALL stay green.
14. The R18 files (`src/lib/components/dashboard/**`, `src/lib/components/model-builder/**`, `src/lib/utils/structured-output.ts`), the R16 lib-close changes, `src/diagrams/**` and every other entry and export SHALL remain unchanged except the R17 shared-file edits; the five POLICY S2 specs SHALL stay green.

### S6: Row gates and report (P2)

**Acceptance Criteria**

15. `npm run lint`, `npx tsc --noEmit -p tsconfig.json`, `npm run test:all`, `npm run build:prod && npm run test:lib`, `npm run test:circular`, `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` and `npm run build:demo` SHALL exit 0; WHEN `npx tsc --noEmit -p tsconfig.demo.json` runs THEN its output SHALL contain only the three pre-existing base errors at `demo/pages/CronPage.tsx:83`, `demo/pages/ListModelPage.tsx:54` and `demo/pages/MathPage.tsx:83` and no error in the demo files this row edits.
16. The report `REPORT.md` SHALL record every proof output verbatim, the dependency re-check grep outputs, the flagged decisions, the documented symbols and `## Tokens`, and SHALL contain the text `R16/R18 preserved`.

## Files to change

### Delete

- `src/agent/` - all 71 files (47 component folders + `components/index.ts`, `services/**`, `models/**`, `react/**`, `i18n/agentTranslate.ts`, `utils/agentMediaUrl.ts`, `types.ts`, `public-api.ts`, `index.ts`, `agent.css`, `README.md`).
- `demo/pages/AgentPage.tsx`
- `tests/integration/agent/` - 30 files (26 specs + 4 helpers).
- `tests/playwright/agent-demo.spec.ts`
- `tests/playwright/agent-a11y.spec.ts`

### Modify

- `package.json` - remove `./agent` (`:157-167`), `./agent/styles.css` (`:180`), dependencies `@ai-sdk/react`/`ai`/`zustand` (`:372,387,390`), peerDependencies `zod` (`:303`), devDependencies `zod` (`:367`).
- `package-lock.json` - offline refresh only (`npm install --package-lock-only --offline --ignore-scripts`).
- `scripts/bundle-styles.mjs` - remove the agent bundle call (`:174-178`).
- `demo/App.tsx` - remove AgentPage import (`:32`), `/agent` title (`:55`) and route (`:103`).
- `demo/constants.ts` - remove the `menu.agent` item (`:27`).
- `demo/main.tsx` - remove `../src/agent/agent.css` import (`:10`).
- `demo/styles.css` - remove the `.agent-demo*` rules and media query (`:1607-1674`).
- `tests/unit/utils/helpers.spec.ts` - drop the agent file read and assertions (`:241-248`), keep 15 tests.
- `tests/unit/components/code-editor.spec.tsx` - drop the agent path (`:980`) and rename the test (`:978`), keep 32 tests.
- `tests/unit/styling/styles-bundle.spec.ts` - drop `"agent"` from `ENTRIES` (`:24`), keep 4 tests.
- `README.md` - remove the agent subpath bullet (`:118-123`); keep `:680` and the rest.
- `workdocs/5-HowToUse.md` - remove the agent bullet (`:110-115`), the agent README reference (`:157`), and the agent FAQ entries (`:616,628-629`).
- `workdocs/1-Header.md` - drop `and agent chat` (`:4`).
- `workdocs/4-Description.md` - drop `agent` from the subpath and stylesheet lists (`:9,11`).
- `workdocs/6-Related.md` - drop `and `/agent`` (`:5`).
- `workdocs/ai/specs/features/agent-removal/REPORT.md` - implementer completion report and tokens.
- `workdocs/ai/specs/features/agent-removal/evidence/after-agent-removal.md` - implementer proof and dependency re-check evidence.

### Create

- `tests/unit/agent-removal.spec.ts` - 7 fixed tests proving the removals, dependency re-check and preserved carriers.

### Verified unchanged

- `src/lib/i18n/agent-translate-fallback.ts`, `src/lib/i18n/index.ts`, `src/lib/i18n/data/en.json`, `src/lib/i18n/data/pt.json`.
- `AGENTS.md` (R00-owned; stale `agent` folder-table entry flagged), `src/diagrams/**`, `src/lib/components/dashboard/**`, `src/lib/components/model-builder/**`, `src/lib/utils/structured-output.ts`.
- `workdocs/ai/specs/features/for-react-new-pattern-program/**` (roadmap status untouched), `tests/unit/i18n/translate.spec.ts`, `tests/unit/terminal-entry.spec.tsx`, the five POLICY S2 specs.

## React-inapplicable

Cases of the for-angular reference that cannot apply to React, with the reason:

- `src/agent` has no for-angular source at reference `285fee53`: the `agent` entry left for-angular on
  2026-12-26 (`5229227c`, "it belongs to the harness") and the inventory (section 3.1) records all 48 listed
  agent components as removed under AD-001; there is no Angular template, directive, signal or DI construct to
  port or adapt in this row.
- The deleted `src/agent` files contain Angular-style `<Name>Component` aliases and old React/Angular-shaped
  constructs, but the whole folder is deleted with W6 (no compatibility alias); no React counterpart remains
  to keep the alias mapping.
- The remaining `translateFallback` helper in `src/lib/i18n/agent-translate-fallback.ts` is a plain React/TS
  helper used by `/terminal`, not an Angular pipe; its test and terminal catalog parity stay as the React
  contract (E16, E12).

## Out of scope

| Excluded | Why |
| --- | --- |
| R33 demo rebuild and release close (demo route table/shell/Tailwind, root README regeneration, full `workdocs/1-Header.md`/`4-Description.md`/`6-Related.md` rewrites beyond agent mentions, `tests/package/clean-consumer-builds.mjs`, program archive, roadmap status) | R33 owns them and depends on R17; R17 only removes agent sections and wiring |
| R18 builders (`src/lib/components/dashboard/**`, `src/lib/components/model-builder/**`, `src/lib/utils/structured-output.ts`, `src/builders/**`) | R18 owns them; the builder files stay in `src/lib` until R18 |
| R16 lib-close work (legacy engine deletion, `src/lib/engine/index.ts`, `ComponentRegistry.ts`, `register-defaults.ts`, `workdocs/5-HowToUse.md` R16 edits, `tests/unit/lib-close.spec.ts`) | Concurrent/previous row; preserve its uncommitted changes and edit only the R17 agent lines in shared files on top of the branch tip |
| `src/diagrams/**` | Out of the program (AD-010, W8); keep `./diagrams`, its stylesheet, README and `@decaf-ts/as-graph` optional peer |
| `src/lib/i18n/agent-translate-fallback.ts`, the `agent.*` catalog keys in `src/lib/i18n/data/{en,pt}.json`, and terminal `agent.terminal.*` keys | E16 copies catalogs whole; `/terminal` and `translate.spec.ts`/`terminal-entry.spec.tsx` consume `translateFallback` and `agent.terminal` keys |
| `AGENTS.md` folder table (lists `agent` as an entry) | R00 owns `AGENTS.md`; leave it untouched and record the stale row as flagged (R33 plan precedent) |
| Editing `roadmap.md`, `inventory.md`, `STATE.md`, `scopes.json` or archived specs | Planning/implementation writes only the task's files and its spec folder; roadmap status stays R33 |
| Dependency installs, network access, `npm install`/`npm ci`/`npm run do-install`, hand-editing `package-lock.json`, or adding dependencies | AGENTS forbids dependency changes by hand/install; only the offline `--package-lock-only --offline --ignore-scripts` refresh is allowed |
| Storybook/demo component rebuilds, Playwright browser runs for unrelated routes, or fixing the three pre-existing demo type errors | No screen or component is added; the base demo typecheck errors at `CronPage.tsx:83`, `ListModelPage.tsx:54` and `MathPage.tsx:83` belong to R33 |

## Assumptions

| Assumption | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Reference has no agent entry | Remove `src/agent` as a React-only cleanup; no for-angular port exists at `285fee53` | Inventory section 3.1 and commit `5229227c` record the entry left for-angular; AD-011 retires the export | y - inventory/reference |
| Four dependencies removable after re-check | Remove `ai`, `@ai-sdk/react`, `zustand` from `dependencies` and `zod` from `peerDependencies`/`devDependencies`; refresh `package-lock.json` offline only; keep any dep whose re-check finds a use and flag it | `cb499ace` added all four with the agent export; current imports are only under `src/agent`/`tests/integration/agent`; root has no direct `zod` import while transitive `zod` stays through `@decaf-ts/as-zod` | n - flagged for review |
| Root docs scope split with R33 | Edit `README.md` agent bullet and the agent mentions in `workdocs/1-Header.md`, `4-Description.md`, `5-HowToUse.md` and `6-Related.md`; defer full root README regeneration/boilerplate rewrite and other stale docs to R33 | Prompt asks for agent README section removal while deferring full root README to R33; R33's out-of-scope assigns agent README sections to R17; AGENTS says edit sources, not generated README | n - flagged for review |
| `AGENTS.md` left untouched | Keep line 11's `agent` entry and record the staleness as a flagged item in `REPORT.md` | R33 plan records R00 ownership of `AGENTS.md`; editing it would cross row ownership | n - flagged for review |
| Dead `.agent-demo` CSS removal | Delete the `.agent-demo` rules and their media query from `demo/styles.css` with the page | The selectors exist only for `AgentPage.tsx`, which R17 deletes; leaving dead CSS contradicts the agent removal | n - flagged for review |
| Existing spec rename | Rename the code-editor spec test to `updates the demo caller to DecafCodeEditor` when the agent path leaves the loop; keep the count at 32 | The claim shrinks to the remaining demo caller; the R21 proof name is historical and the new name matches the remaining claim | n - flagged for review |
| Preserved i18n carrier | Keep `src/lib/i18n/agent-translate-fallback.ts` and the `agent.*` catalog keys unchanged | E16 copies catalogs whole; `/terminal` and its specs consume `translateFallback`/`agent.terminal` keys | y - E16/tests |
| Test runner and no install | Jest + React Testing Library stay the runner; no new dependency and no install | AGENTS.md and POLICY W7; this row only deletes code, updates manifests offline and adds a Jest guard | y - AGENTS/POLICY |
| R16 concurrent state | Base measurement is taken on the shared uncommitted tree; R16 changes do not remove any symbol `src/agent` imports and R16 leaves `src/agent` to R17 | Agent imports only `DecafRenderer`, `getWindow`, `RgxTranslateService` and `safeHref` (none removed by R16); R16 plan excludes `src/agent` | y - evidence |

**Open questions:** none - every ambiguity is recorded above as a flagged decision or settled by POLICY/roadmap.

## Differences from the source

None - no binding visual source exists for this cleanup row, and for-angular has no `agent` entry at the
reference commit. The deliberate differences from for-angular are the approved AD-011 removal of the
for-react-only entry, the four dependency removals, and the React-only i18n `translateFallback` carrier kept
for `/terminal`.

## Sources

- [POLICY.md](../for-react-new-pattern-program/POLICY.md) - AD-001/AD-011 references, E16, S2, W2, W3, W5, W6, W7, W8 and row gates
- [roadmap.md](../for-react-new-pattern-program/roadmap.md) - row R17 (`agent-removal`), R16/R18/R33 boundaries
- [inventory.md](../for-react-new-pattern-program/inventory.md) - section 3.1 (48 listed agent components and 16 modules) and R17 tags
- [scopes.json](../for-react-new-pattern-program/scopes.json) - R17 target `src/agent/`; shared files W3
- [STATE.md](../STATE.md) - AD-011 (`src/agent` and its export deleted; history at `9b91152`), AD-001, AD-010, AD-014
- `../for-angular` at `285fee53321e29ddbbb66ff312ebe9fd149a1342` (read-only): no `src/agent`, only `src/lib/i18n/agent-translate-fallback.pipe.ts`
- `src/agent/**` (71 files), `package.json`, `package-lock.json`, `scripts/bundle-styles.mjs`, `demo/{App.tsx,constants.ts,main.tsx,styles.css,pages/AgentPage.tsx}`
- `tests/integration/agent/**` (30 files), `tests/playwright/agent-{demo,a11y}.spec.ts`, `tests/unit/{utils/helpers.spec.ts,components/code-editor.spec.tsx,styling/styles-bundle.spec.ts,i18n/translate.spec.ts,terminal-entry.spec.tsx}`
- `README.md`, `workdocs/{1-Header.md,4-Description.md,5-HowToUse.md,6-Related.md}`, `AGENTS.md`, `src/lib/i18n/{agent-translate-fallback.ts,index.ts,data/en.json,data/pt.json}`
- `workdocs/ai/specs/features/agent-removal/evidence/` - `baseline-gates.md`, `dependency-audit.md`, `reference-delta.md`, `PROPOSALS.md`, `PLAN.md`
- `/home/demerson/development/saaskit/utils/ai/skills/spec-lean/references/plan.md` and `checks.md` - spec schema

## Skills

Repository-local first, then the for-angular reference skills, then global skills:

- `workdocs/ai/skills/decaf-react-component/SKILL.md` - repository component/export/documentation pattern to verify the removal leaves no component wiring or README link behind.
- for-angular `decaf-code-smells` - dead-code and surface-smell checks for the cleanup.
- `spec-lean` - plan/checks/proof and slice discipline (`references/build.md` for the implementer, `references/verify.md` for the reviewer).
- `typescript` - package exports, manifest types and TypeScript/JSON edit discipline.
- `context7-mcp` - only when an npm manifest/lockfile detail is uncertain.
- `vitest` - reference only; Jest stays the runner.
- `code-reviewer` - reviewer's review method only; not used by the implementer.

## Complexity

- Score: 5
- Justification: deletes a public `./agent` subpath (71 source files and 47 component folders), its package exports, bundle-styles block, demo page/route/menu/CSS, 32 test files, agent docs sections and four dependency declarations with an offline lock refresh, then adds a deterministic seven-test guarantee and preserves terminal/i18n carriers; eight one-way doors and sixteen criteria, no data migration and no new code.

## Regression test

required: existing `tests/unit/utils/helpers.spec.ts`, `tests/unit/components/code-editor.spec.tsx`,
`tests/unit/styling/styles-bundle.spec.ts`, `tests/unit/i18n/translate.spec.ts`,
`tests/unit/terminal-entry.spec.tsx` and the five POLICY S2 specs guard the touched behaviour and preserved
carriers; the new `tests/unit/agent-removal.spec.ts` (7 tests) guards the removed files/exports/demo/tests/deps/docs
and the preserved i18n/terminal/R16/R18 states; `npm run test:all`, `npm run build:prod && npm run test:lib`,
`npm run test:circular` and `check-program.mjs` guard the full suite, emitted package surface, acyclicity and
program row inventory. `checks.md` C1-C11 name the added/changed checks and proofs.
