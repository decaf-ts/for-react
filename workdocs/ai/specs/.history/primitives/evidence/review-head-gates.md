# Review at head - gates

- Head under review: `e7a5360` (`DECAF-895_newForReact`), base `d6053a362d217362765136c1fd831968c127cc1a`.
- Run from `/home/demerson/development/pdm/decaf/decaf-ts/for-react`, 2026-12-29, one heavy command at a time.

| Gate | Command | Result |
| --- | --- | --- |
| Lint | `npm run lint` | exit 0, `eslint .` clean |
| Type-check | `npx tsc --noEmit -p tsconfig.json` | exit 0, `TypeScript: No errors found` |
| Demo type-check | `npx tsc --noEmit -p tsconfig.demo.json` | exit 0 |
| All Jest tests | `npm run test:all` | exit 0, `Test Suites: 205 passed, 205 total`, `Tests: 2883 passed, 2883 total`, `Time: 57.442 s` |
| Library build | `npm run build:prod` | exit 0 |
| Built-artifact gate | `npm run test:lib` | exit 0, `test:lib OK — 13 esm, 12 cjs and 50 declared targets verified` |
| Circular dependencies | `npm run test:circular` | exit 0, `Congratulations, no circular dependency was found in your project.` |
| Program gate | `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | exit 0, `ok: 34 rows, 357 for-angular sources, 25 contracts` |
| Storybook build | `npm run build-storybook` | exit 0, `Storybook build completed successfully` |
| Theme drift | `npm run check:theme-drift` | exit 0 |

`npm run build:prod` regenerated no diff in the tracked tree: `git status --porcelain` after the build showed only the
pre-existing untracked files, confirming the committed `src/assets/core.css` matches the build output at head.

## Gates that fail at head

| Probe | Command | Result |
| --- | --- | --- |
| Demo build (`npm run build` / `npm run build:demo`) | `npx vite build` | exit 1 - `Could not resolve "../src/lib/components/icon/icon.component.css" from "demo/main.tsx"` (see `review-head-demo-build.md`) |
