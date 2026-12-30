# After agent removal - R17 evidence

Measured 2026-12-30 on branch `DECAF-895_newForReact` after the R17 edits (uncommitted working tree
with approved R13-R15 and concurrent R16-R32 changes preserved). No commit, push or install was run.

## Dependency zero-use re-check

Command:

```bash
for dep in "ai" "@ai-sdk/react" "zustand" "zod"; do
  echo "=== $dep ==="
  grep -rn --exclude-dir=node_modules --exclude-dir=.git --exclude-dir=dist \
    --exclude-dir=dist-demo --exclude-dir=lib \
    -E "from ['\"]$dep(/|['\"])|require\(['\"]$dep(/|['\"])" src demo tests scripts .storybook \
    || echo "(no matches)"
done
```

Output:

```
=== ai ===
(no matches)
=== @ai-sdk/react ===
(no matches)
=== zustand ===
(no matches)
=== zod ===
(no matches)
```

Result: all four dependencies have zero remaining direct import/require in `src`, `demo`, `tests`,
`scripts` and `.storybook`; removed from `package.json`:
`dependencies` (`@ai-sdk/react`, `ai`, `zustand`), `peerDependencies` (`zod`),
`devDependencies` (`zod`).

## Offline lockfile refresh

Command:

```bash
npm install --package-lock-only --offline --ignore-scripts
```

Output:

```
npm error code ENOTCACHED
npm error request to https://registry.npmjs.org/@xterm%2faddon-fit failed: cache mode is 'only-if-cached' but no cached response is available.
npm error A complete log of this run can be found in: /home/demerson/.npm/_logs/2026-12-30T20_21_24_600Z-debug-0.log
```

Exit 1. Per the task prompt the lockfile was not hand-edited. `package-lock.json` keeps the stale
root declarations until a network-enabled `npm install --package-lock-only` runs; recorded as owner
dependency debt in `REPORT.md` (DECISION FLAGGED FOR REVIEW).

## Proof outputs

### Run agentremoval

Command:

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/agent-removal.spec.ts
```

Output (key lines, verbatim):

```
PASS tests/unit/agent-removal.spec.ts
  agent removal guard
    ✓ removes every src/agent file and the agent demo page (62 ms)
    ✓ removes the ./agent and ./agent/styles.css package exports (1 ms)
    ✓ removes the bundle-styles agent block and styles-bundle entry (1 ms)
    ✓ removes the agent demo route menu item stylesheet import and CSS (1 ms)
    ✓ removes the agent test suites and migrates the remaining test references (9 ms)
    ✓ removes the four agent-only dependencies after the zero-use re-check (18 ms)
    ✓ removes agent README sections while preserving agent i18n terminal keys and other entries (2 ms)

Test Suites: 1 passed, 1 total
Tests:       7 passed, 7 total
Snapshots:   0 total
Time:        0.631 s
Ran all test suites matching /tests/unit/agent-removal.spec.ts.
```

### Run scoped

Command:

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/utils/helpers.spec.ts tests/unit/components/code-editor.spec.tsx tests/unit/styling/styles-bundle.spec.ts
```

Output (key lines, verbatim):

```
PASS tests/unit/components/code-editor.spec.tsx
    ✓ updates the demo caller to DecafCodeEditor
PASS tests/unit/styling/styles-bundle.spec.ts
    ✓ copies the icons sprite into the library assets
    ✓ copies the fixed grid images into the library assets
    ✓ orders compiled core theme and legacy styles
    ✓ fails without the compiled inputs
PASS tests/unit/utils/helpers.spec.ts
    ✓ removes the window module and aligns getWindow getLocaleFromClassName and formatDate

Test Suites: 3 passed, 3 total
Tests:       51 passed, 51 total
Snapshots:   0 total
Time:        1.401 s, estimated 2 s
```

Counts: helpers 15, code-editor 32, styles-bundle 4.

### Run carriers

Command:

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/i18n/translate.spec.ts tests/unit/terminal-entry.spec.tsx
```

Output (key lines, verbatim):

```
PASS tests/unit/terminal-entry.spec.tsx
    ✓ agent.terminal catalog has the same thirty-six keys in en and pt (7 ms)
PASS tests/unit/i18n/translate.spec.ts
    ✓ resolves the key through the translate service and falls back when missing (1 ms)

Test Suites: 2 passed, 2 total
Tests:       14 passed, 14 total
Snapshots:   0 total
Time:        0.957 s, estimated 1 s
```

Counts: translate 6, terminal-entry 8.

### Run s2

Command:

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/security-f2-html-sinks.spec.tsx tests/unit/security-f3-url-allowlist.spec.tsx tests/unit/barcode-sink-gate.spec.tsx tests/integration/fa1-empty-state-xss.spec.tsx tests/integration/fa2-svg-sanitizer.spec.tsx
```

Output (key lines, verbatim):

```
Test Suites: 5 passed, 5 total
Tests:       45 passed, 45 total
Snapshots:   0 total
Time:        1.371 s, estimated 1 s
```

### Gates

- `npm run lint` - exit 0, clean (8.9 s)
- `npx tsc --noEmit -p tsconfig.json` - exit 0, no output (5.8 s)
- `npm run test:all` - exit 0: `Test Suites: 330 passed, 330 total`, `Tests: 3520 passed, 3520 total`, `Time: 129.468 s` (real 2m10.019s)
- `npm run build:prod && npm run test:lib` - exit 0: `test:lib OK — 15 esm, 14 cjs and 58 declared targets verified` (22.5 s); `lib/agent` absent after the build
- `npm run test:circular` - exit 0: `✅ Congratulations, no circular dependency was found in your project.` (1.3 s)
- `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` - exit 0: `ok: 34 rows, 357 for-angular sources, 25 contracts`
- `npm run build:demo` - exit 0: `✓ built in 19.89s` (20.8 s)
- `npx tsc --noEmit -p tsconfig.demo.json` - exit 2, only the three pre-existing R33 base errors:

```
demo/pages/CronPage.tsx(83,13): error TS2322: Type 'Dispatch<SetStateAction<string>>' is not assignable to type '(value: unknown) => void'.
demo/pages/ListModelPage.tsx(54,17): error TS2322: Type 'typeof AIVendorModel | typeof AIModel' is not assignable to type 'string | Model<false> | undefined'.
demo/pages/MathPage.tsx(83,15): error TS2322: Type 'Dispatch<SetStateAction<string>>' is not assignable to type '(value: unknown) => void'.
TypeScript: 3 errors in 3 files
```

No error in the demo files this row edited (`demo/App.tsx`, `demo/constants.ts`, `demo/main.tsx`,
`demo/styles.css`; `demo/pages/AgentPage.tsx` deleted).

## Preservation check

- `src/lib/i18n/agent-translate-fallback.ts`, `src/lib/i18n/index.ts` and
  `src/lib/i18n/data/{en,pt}.json` were not edited by R17 (`en.json`/`pt.json` carry concurrent
  working-tree edits from another row, preserved); `agent.terminal` catalog parity proves 36 keys
  in `en` and `pt`.
- `src/diagrams/**`, R16 lib-close work, R18 builder files (`src/lib/components/dashboard/**`,
  `src/lib/components/model-builder/**`, `src/lib/utils/structured-output.ts`) and `AGENTS.md` were
  not edited by R17; R16/R18 preserved.
- `lib/agent/styles.css` is absent after `npm run build:prod`.
