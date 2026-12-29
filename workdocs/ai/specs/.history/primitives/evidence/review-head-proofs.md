# Review at head - proof runs

- Head under review: `e7a5360` (`DECAF-895_newForReact`), base `d6053a362d217362765136c1fd831968c127cc1a`.
- Working tree: only the pre-existing untracked files (`workdocs/ai/reports/for-react-r01-review2.md`,
  `workdocs/ai/sessions/`, archived prompt files under `workdocs/ai/specs/.history/`). No uncommitted code.
- Run from `/home/demerson/development/pdm/decaf/decaf-ts/for-react`, 2026-12-29, one command at a time.
- Code index: not used - no Graphify (`graphify-out/` absent) and no CodeGraph (`.codegraph/` absent) index in
  this checkout; used the `REVIEWER-PROMPT.md` code map paths.

Every `Run ...` group in `checks.md` was executed at head with its exact command.

| Proof group | Command | Result |
| --- | --- | --- |
| Run shared | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/hooks/useRgxSvg.spec.tsx` | exit 0, `Test Suites: 1 passed, 1 total`, `Tests: 7 passed, 7 total` |
| Run svg-probe | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/integration/fa2-svg-sanitizer.spec.tsx` | exit 0, `Test Suites: 1 passed, 1 total`, `Tests: 9 passed, 9 total` |
| Run button | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/button.spec.tsx` | exit 0, `Test Suites: 1 passed, 1 total`, `Tests: 28 passed, 28 total` |
| Run icon | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/icon.spec.tsx` | exit 0, `Test Suites: 1 passed, 1 total`, `Tests: 17 passed, 17 total` |
| Run badge | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/badge.spec.tsx` | exit 0, `Test Suites: 1 passed, 1 total`, `Tests: 10 passed, 10 total` |
| Run spinner | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/spinner.spec.tsx` | exit 0, `Test Suites: 1 passed, 1 total`, `Tests: 12 passed, 12 total` |
| Run loading | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/loading.spec.tsx` | exit 0, `Test Suites: 1 passed, 1 total`, `Tests: 17 passed, 17 total` |
| Run progress | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/progress.spec.tsx` | exit 0, `Test Suites: 1 passed, 1 total`, `Tests: 15 passed, 15 total` |
| Run text | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/text.spec.tsx` | exit 0, `Test Suites: 1 passed, 1 total`, `Tests: 5 passed, 5 total` |
| Run link | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/link.spec.tsx` | exit 0, `Test Suites: 1 passed, 1 total`, `Tests: 8 passed, 8 total` |
| Run logo | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/logo.spec.tsx` | exit 0, `Test Suites: 1 passed, 1 total`, `Tests: 16 passed, 16 total` |
| Run contract | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/theme-contract.spec.tsx` | exit 0, `Test Suites: 1 passed, 1 total`, `Tests: 8 passed, 8 total` |
| Run parity | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/theme-parity.spec.ts` | exit 0, `Test Suites: 1 passed, 1 total`, `Tests: 1 passed, 1 total` |
| Run security | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/security-f2-html-sinks.spec.tsx tests/unit/security-f3-url-allowlist.spec.tsx tests/unit/barcode-sink-gate.spec.tsx tests/integration/fa1-empty-state-xss.spec.tsx` | exit 0, `Test Suites: 4 passed, 4 total`, `Tests: 41 passed, 41 total` |
| Run legacy | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/surface.spec.ts tests/unit/engine/core/exports.spec.ts tests/unit/rendering.spec.tsx tests/unit/components-behavior.spec.tsx` | exit 0, `Test Suites: 4 passed, 4 total`, `Tests: 44 passed, 44 total` |

## Proof names verified at head (verbatim jest lines)

- Run shared: all 7 check names pass, including `returns a ref callback and markup and is exported from the package root`,
  `renders on the server without window`, `loads a local svg through the media service and exposes the sanitized markup`,
  `resolves the element src attribute when no path is given`,
  `rejects empty remote protocol-relative traversal and backslash paths without loading`,
  `strips executable markup from a fetched svg and exposes only sanitized markup`,
  `ignores a late load result after unmount or a path change`.
- Run svg-probe: all 9 names pass, including `loadSvg still injects a benign same-origin SVG` and
  `useRgxSvg applies the same rejection through loadSvg`.
- Run security suites printed `PASS` for `tests/unit/security-f2-html-sinks.spec.tsx`,
  `tests/unit/security-f3-url-allowlist.spec.tsx`, `tests/unit/barcode-sink-gate.spec.tsx`,
  `tests/integration/fa1-empty-state-xss.spec.tsx`; Run svg-probe `PASS` for `tests/integration/fa2-svg-sanitizer.spec.tsx`.
- Run legacy suites printed `PASS` for `tests/unit/surface.spec.ts`, `tests/unit/engine/core/exports.spec.ts`,
  `tests/unit/rendering.spec.tsx`, `tests/unit/components-behavior.spec.tsx`, including
  `requires React 19 as a peer`, `exports the complete component surface`, `does not export the removed Rgx icon and SVG directive`,
  `registers every component selector exposed by for-angular`.

## Additional review probes run at head

| Probe | Command | Result |
| --- | --- | --- |
| Demo build (refusing finding F1) | `npx vite build` | exit 1, `Could not resolve "../src/lib/components/icon/icon.component.css" from "demo/main.tsx"` (see `review-head-demo-build.md`) |
| Demo type-check | `npx tsc --noEmit -p tsconfig.demo.json` | exit 0 (does not catch the missing CSS module) |
| Theme drift | `npm run check:theme-drift` | exit 0 |
| Storybook index | node count over `storybook-static/index.json` | `total entries 83`, `primitive entries 81` (72 stories + 9 docs pages) |
| Storybook dev | `npx storybook dev --ci --no-open -p 6007` + Playwright load of `?path=/story/primitives-button--default` | server ready, `HTTP=200`, page title `Primitives / Button - Default`, 0 console errors while loading |
