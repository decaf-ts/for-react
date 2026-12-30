# Review head run - R17 agent-removal

Independent reviewer rerun at the head under review: working tree on branch `DECAF-895_newForReact`,
base/HEAD `d42839210fd30e6b0f590e90489b445699e421cd` (the row is uncommitted; `git diff d428392..HEAD`
is empty). Date: 2026-12-30. Run from `/home/demerson/development/pdm/decaf/decaf-ts/for-react`.
No commit, push, install, worktree or subagent was run. No code was edited.

Code index: not used - no `.codegraph/` and no `graphify-out/` directory exists in this checkout
(the planner recorded the same; `codegraph_explore` is unavailable for this project).

## Run agentremoval

`NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/agent-removal.spec.ts` - exit 0

```
PASS tests/unit/agent-removal.spec.ts
  agent removal guard
    ✓ removes every src/agent file and the agent demo page (59 ms)
    ✓ removes the ./agent and ./agent/styles.css package exports (1 ms)
    ✓ removes the bundle-styles agent block and styles-bundle entry (1 ms)
    ✓ removes the agent demo route menu item stylesheet import and CSS
    ✓ removes the agent test suites and migrates the remaining test references (9 ms)
    ✓ removes the four agent-only dependencies after the zero-use re-check (19 ms)
    ✓ removes agent README sections while preserving agent i18n terminal keys and other entries (2 ms)

Test Suites: 1 passed, 1 total
Tests:       7 passed, 7 total
Time:        0.555 s, estimated 1 s
```

## Run scoped

`NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/utils/helpers.spec.ts tests/unit/components/code-editor.spec.tsx tests/unit/styling/styles-bundle.spec.ts` - exit 0

```
PASS tests/unit/components/code-editor.spec.tsx  (32 tests)
    ✓ updates the demo caller to DecafCodeEditor
PASS tests/unit/styling/styles-bundle.spec.ts  (4 tests)
    ✓ orders compiled core theme and legacy styles
    ✓ copies the icons sprite into the library assets
PASS tests/unit/utils/helpers.spec.ts  (15 tests)
    ✓ removes the window module and aligns getWindow getLocaleFromClassName and formatDate
Test Suites: 3 passed, 3 total
Tests:       51 passed, 51 total
Time:        1.992 s, estimated 2 s
```

Counts match the fixed counts: helpers 15, code-editor 32, styles-bundle 4.

## Run carriers

`NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/i18n/translate.spec.ts tests/unit/terminal-entry.spec.tsx` - exit 0

```
PASS tests/unit/terminal-entry.spec.tsx
    ✓ agent.terminal catalog has the same thirty-six keys in en and pt (16 ms)
PASS tests/unit/i18n/translate.spec.ts
    ✓ resolves the key through the translate service and falls back when missing (1 ms)
Test Suites: 2 passed, 2 total
Tests:       14 passed, 14 total
```

Counts match: translate 6, terminal-entry 8.

## Run s2

`NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/security-f2-html-sinks.spec.tsx tests/unit/security-f3-url-allowlist.spec.tsx tests/unit/barcode-sink-gate.spec.tsx tests/integration/fa1-empty-state-xss.spec.tsx tests/integration/fa2-svg-sanitizer.spec.tsx` - exit 0

```
PASS tests/integration/fa1-empty-state-xss.spec.tsx
PASS tests/unit/security-f2-html-sinks.spec.tsx
PASS tests/unit/security-f3-url-allowlist.spec.tsx
PASS tests/unit/barcode-sink-gate.spec.tsx
PASS tests/integration/fa2-svg-sanitizer.spec.tsx
Test Suites: 5 passed, 5 total
Tests:       45 passed, 45 total
```

## Dependency re-check (own run)

```bash
for dep in "ai" "@ai-sdk/react" "zustand" "zod"; do
  grep -rn --exclude-dir=node_modules --exclude-dir=.git --exclude-dir=dist \
    --exclude-dir=dist-demo --exclude-dir=lib --exclude-dir=storybook-static \
    -E "from ['\"]$dep(/|['\"])|require\(['\"]$dep(/|['\"])" src demo tests scripts .storybook
done
```

Output: no matches for any of the four. Same result as `evidence/after-agent-removal.md`.

`package-lock.json` root entry (`packages[""]`) still declares `ai ^7.0.177`,
`@ai-sdk/react ^4.0.181`, `zustand ^5.1.0`, peer `zod ^3.25.76 || ^4.1.8` and dev `zod ^4.6.7`;
`node_modules/zod` and `node_modules/@decaf-ts/as-zod` are present. `git diff -- package-lock.json`
contains no change to those entries (the lock diff comes from concurrent rows), and the lock mtime
(12:07) predates `package.json` (17:26): the offline refresh did not write the lock, as reported.

## Gates (own run, sequential, foreground)

| Gate | Command | Result |
| --- | --- | --- |
| Lint | `npm run lint` | exit 0, clean, 7.7 s |
| Type-check | `npx tsc --noEmit -p tsconfig.json` | exit 0, no output, 6.4 s |
| Full suite | `npm run test:all` | exit 0, `Test Suites: 330 passed, 330 total`, `Tests: 3520 passed, 3520 total`, 129.6 s (real 2m10.3s) |
| Build + lib gate | `npm run build:prod && npm run test:lib` | exit 0, `test:lib OK - 15 esm, 14 cjs and 58 declared targets verified`, real 24.0 s; `lib/agent` and `lib/agent/styles.css` absent |
| Circular | `npm run test:circular` | exit 0, `no circular dependency was found in your project.`, 1.3 s |
| Program | `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | exit 0, `ok: 34 rows, 357 for-angular sources, 25 contracts`, 0.7 s |
| Demo build | `npm run build:demo` | exit 0, `built in 17.98s`, real 18.6 s |
| Demo type-check | `npx tsc --noEmit -p tsconfig.demo.json` | exit 2, only the three pre-existing errors (`demo/pages/CronPage.tsx:83`, `demo/pages/ListModelPage.tsx:54`, `demo/pages/MathPage.tsx:83`); the literal C11 proof command `test "$(npx tsc --noEmit -p tsconfig.demo.json 2>&1 \| grep -c 'error TS')" = "3" && ! ... grep -E 'demo/(App\|constants\|main\|pages/AgentPage)\.tsx'` exits 0 |
| Storybook build | `npm run build-storybook` | exit 0, `Storybook build completed successfully`, real 17.3 s |

Sensitive-data scan of the row diff (scoped files) and the spec folder: no credential, token, key,
connection string, infrastructure detail, PII or client data found.

## Artifact removals verified on disk

`src/agent` absent, `demo/pages/AgentPage.tsx` absent, `tests/integration/agent` absent,
`tests/playwright/agent-demo.spec.ts` absent, `tests/playwright/agent-a11y.spec.ts` absent,
`lib/agent` absent after the build. `scripts/bundle-styles.mjs`, `demo/styles.css`, `.storybook`
and `demo` carry no `agent` reference; `README.md`, `workdocs/1-Header.md`, `4-Description.md`,
`5-HowToUse.md` and `6-Related.md` carry no agent subpath, `./src/agent/README.md` link, `/agent`
route or `agent` list item; `README.md` keeps `agent.terminal.emulator.unavailable`. `AGENTS.md`
unchanged (line 11 still lists `agent`).
