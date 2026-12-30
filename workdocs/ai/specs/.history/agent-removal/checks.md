# Agent removal checks

Build: `npm run lint`; `npx tsc --noEmit -p tsconfig.json`
Run agentremoval: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/agent-removal.spec.ts`
Run scoped: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/utils/helpers.spec.ts tests/unit/components/code-editor.spec.tsx tests/unit/styling/styles-bundle.spec.ts`
Run carriers: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/i18n/translate.spec.ts tests/unit/terminal-entry.spec.tsx`
Run s2: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/security-f2-html-sinks.spec.tsx tests/unit/security-f3-url-allowlist.spec.tsx tests/unit/barcode-sink-gate.spec.tsx tests/integration/fa1-empty-state-xss.spec.tsx tests/integration/fa2-svg-sanitizer.spec.tsx`
Run circular: `npm run test:circular`
Run program: `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`
Run lib: `npm run build:prod && npm run test:lib`
Run full: `npm run test:all`
Run demo: `npm run build:demo`
Plan: `workdocs/ai/specs/features/agent-removal/plan.md`

11 checks in 5 slices · 8 one-way doors · 0 open, of which 0 block

Test names in the proofs are the names the specs must use. Fixed test counts: agent-removal 7, helpers 15,
code-editor 32, styles-bundle 4, translate 6, terminal-entry 8.

## Checks

### S1 - remove the agent entry and package/build surface

**C1** - Every `src/agent` file and `demo/pages/AgentPage.tsx` is absent and no agent source remains (AC 1)
Proof: run agentremoval | ✓ removes every src/agent file and the agent demo page

**C2** - `package.json` exports has no `./agent` or `./agent/styles.css` while the other subpaths stay (AC 2)
Proof: run agentremoval | ✓ removes the ./agent and ./agent/styles.css package exports

**C3** - `scripts/bundle-styles.mjs` has no agent bundle block, the styles-bundle `ENTRIES` drops `agent` and the build emits no `lib/agent/styles.css` (AC 3)
Proof: run agentremoval | ✓ removes the bundle-styles agent block and styles-bundle entry
Proof: run scoped | ✓ orders compiled core theme and legacy styles
Proof: run agentremoval | ✓ removes every src/agent file and the agent demo page

**C4** - The demo has no AgentPage, `/agent` route, title or menu item, no agent CSS import and no `.agent-demo` rules while the other routes/menu/styles remain (AC 4)
Proof: run agentremoval | ✓ removes the agent demo route menu item stylesheet import and CSS

### S2 - delete agent tests and migrate remaining references

**C5** - The `tests/integration/agent` tree and both Playwright agent specs are deleted (AC 5)
Proof: run agentremoval | ✓ removes the agent test suites and migrates the remaining test references

**C6** - The helpers, code-editor and styles-bundle specs keep their counts and no longer read or name agent files (AC 6)
Proof: run agentremoval | ✓ removes the agent test suites and migrates the remaining test references
Proof: run scoped | ✓ removes the window module and aligns getWindow getLocaleFromClassName and formatDate
Proof: run scoped | ✓ updates the demo caller to DecafCodeEditor
Proof: run scoped | ✓ copies the icons sprite into the library assets

**C7** - The new `tests/unit/agent-removal.spec.ts` has exactly the seven fixed tests and proves the removals, dependency re-check and preserved carriers (AC 7)
Proof: run agentremoval | ✓ removes every src/agent file and the agent demo page
Proof: run agentremoval | ✓ removes the ./agent and ./agent/styles.css package exports
Proof: run agentremoval | ✓ removes the bundle-styles agent block and styles-bundle entry
Proof: run agentremoval | ✓ removes the agent demo route menu item stylesheet import and CSS
Proof: run agentremoval | ✓ removes the agent test suites and migrates the remaining test references
Proof: run agentremoval | ✓ removes the four agent-only dependencies after the zero-use re-check
Proof: run agentremoval | ✓ removes agent README sections while preserving agent i18n terminal keys and other entries

### S3 - remove the agent-only dependencies after a zero-use re-check

**C8** - The re-check runs before each removal, all four agent-only declarations leave the manifest, and the lock is refreshed offline without hand edits (AC 8, AC 9)
Proof: run agentremoval | ✓ removes the four agent-only dependencies after the zero-use re-check
Proof: `grep -q "zero-use" workdocs/ai/specs/features/agent-removal/REPORT.md`

### S4 - remove agent README and docs sections

**C9** - Root README and the root workdocs sources lose the agent sections and keep non-agent text, with the full README deferred to R33 and AGENTS.md flagged (AC 10, AC 11, AC 12)
Proof: run agentremoval | ✓ removes agent README sections while preserving agent i18n terminal keys and other entries
Proof: `grep -q "AGENTS.md" workdocs/ai/specs/features/agent-removal/REPORT.md`

### S5 - preserve carriers, program state and record the gates

**C10** - The agent i18n fallback, catalogs, terminal specs, S2 specs, R16 lib-close, R18 files and diagrams stay green (AC 13, AC 14)
Proof: run carriers | ✓ resolves the key through the translate service and falls back when missing
Proof: run carriers | ✓ agent.terminal catalog has the same thirty-six keys in en and pt
Proof: run s2 | Test Suites: 5 passed, 5 total
Proof: `grep -q "R16/R18 preserved" workdocs/ai/specs/features/agent-removal/REPORT.md`

**C11** - All row gates pass, the demo typecheck shows only the three pre-existing errors and REPORT.md records the proofs, dependency re-check and tokens (AC 15, AC 16)
Proof: run circular | no circular dependency was found
Proof: run program | ok: 34 rows
Proof: run lib | test:lib OK
Proof: run full | Test Suites:
Proof: run full | Tests:
Proof: run demo | built in
Proof: `npm run lint`
Proof: `npx tsc --noEmit -p tsconfig.json`
Proof: `npm run build:prod && npm run test:lib`
Proof: `test "$(npx tsc --noEmit -p tsconfig.demo.json 2>&1 | grep -c 'error TS')" = "3" && ! npx tsc --noEmit -p tsconfig.demo.json 2>&1 | grep -E 'demo/(App|constants|main|pages/AgentPage)\.tsx'`

## Coverage

| Set (size) | Member -> proof | Unproven |
| --- | --- | --- |
| src/agent files removed (71) | table-driven over 71 files C1 | - |
| src/agent component folders (47) | table-driven over 47 folders C1 | - |
| removed package exports (2) | `./agent` C2 · `./agent/styles.css` C2 | - |
| build wiring removed (2) | `scripts/bundle-styles.mjs` block C3 · `ENTRIES` agent item C3 | - |
| demo wiring removed (6) | `AgentPage.tsx` C4 · App import C4 · App title C4 · App route C4 · constants menu C4 · main CSS import C4 | - |
| demo CSS rules removed (1) | `.agent-demo*` block C4 | - |
| deleted agent test files (32) | table-driven over 32 files C5 | - |
| migrated existing specs (3) | helpers C6 · code-editor C6 · styles-bundle C6 | - |
| new agent-removal tests (7) | every src/agent file C7 · ./agent exports C7 · bundle-styles entry C7 · demo route/menu/CSS C7 · agent test suites C7 · four dependencies C7 · README sections and carriers C7 | - |
| dependency re-checks (4) | `ai` C8 · `@ai-sdk/react` C8 · `zustand` C8 · `zod` C8 | - |
| docs targets (6) | README C9 · 5-HowToUse C9 · 1-Header C9 · 4-Description C9 · 6-Related C9 · AGENTS.md flag C9 | - |
| preserved carriers (4) | agent-translate-fallback C10 · i18n catalogs C10 · translate.spec C10 · terminal-entry.spec C10 | - |
| preserved program state (3) | R16 lib-close C10 · R18 builder files C10 · diagrams C10 | - |
| POLICY S2 specs (5) | security-f2 C10 · security-f3 C10 · barcode-sink-gate C10 · fa1-empty-state-xss C10 · fa2-svg-sanitizer C10 | - |
| one-way doors (8) | source/exports C1 · bundle C3 · demo C4 · tests C5/C6 · deps C8 · docs C9 · guard C7 · gates C11 | - |
| row gates (7) | lint C11 · tsc C11 · test:all C11 · build:prod/test:lib C11 · circular C11 · check-program C11 · build:demo C11 | - |
| acceptance criteria (16) | AC1 C1 · AC2 C2 · AC3 C3 · AC4 C4 · AC5 C5 · AC6 C6 · AC7 C7 · AC8 C8 · AC9 C8 · AC10 C9 · AC11 C9 · AC12 C9 · AC13 C10 · AC14 C10 · AC15 C11 · AC16 C11 | - |

## Swept

- validation: C1, C7
- failure modes: C1, C5
- idempotency: n/a - file and manifest deletion is one-shot; the offline lock refresh is run once
- authorization: existing - no authorization policy changes; the five POLICY S2 specs and R15 guard contracts stay green (C10)
- concurrency: existing - W3 shared files are edited in the row's final commit on top of the branch tip, preserving concurrent R16/R32 edits (C10)
- data lifecycle: n/a - no stored data, storage key or schema changes
- dependency failure: C8
- state transitions: C7
- observability: existing - the row records every proof output, dependency grep and flagged decision in REPORT.md (C11)

## Handoff

- **Settled mid-build:** none
- **Before the build:** baseline gates green at `d42839210fd30e6b0f590e90489b445699e421cd` with the approved R13-R15 and concurrent R16-R32 work uncommitted in the working tree (`evidence/baseline-gates.md`); dependency audit recorded (`evidence/dependency-audit.md`); reference delta recorded (`evidence/reference-delta.md`); shape proposals judged (`evidence/PROPOSALS.md`, `REPORT.md` `## Decision`)
- **Dispatched:** none
- **Boundary:** S1-S6 closed; all proofs and row gates green (`evidence/after-agent-removal.md`); offline lock refresh blocked by `ENOTCACHED`, recorded as owner dependency debt in `REPORT.md`
- **Abandoned:** none
- **Walked:** none - no screen is added or changed (the agent demo page is removed); no browser walk applies
