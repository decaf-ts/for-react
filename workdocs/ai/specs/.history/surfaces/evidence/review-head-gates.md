# Review at head - gates

- Head under review: `2fb42c6` (`DECAF-895_newForReact`), base `96f1ca3b7c012d833036daf6d7c3f6941dd94979`.
- Run from `/home/demerson/development/pdm/decaf/decaf-ts/for-react`, 2026-12-29, one heavy command at a time.

| Gate | Command | Result |
| --- | --- | --- |
| Lint | `npm run lint` | exit 0, `eslint .` clean |
| Type-check | `npx tsc --noEmit -p tsconfig.json` | exit 0, no output |
| Demo type-check | `npx tsc --noEmit -p tsconfig.demo.json` | exit 0, no output |
| All Jest tests | `npm run test:all` | exit 0, `Test Suites: 220 passed, 220 total`, `Tests: 3028 passed, 3028 total`, `Time: 63.134 s` |
| Library build | `npm run build:prod` | exit 0; `[bundle-styles] copied 6 grid images to lib/assets/images/grid-image` |
| Grid asset | `test -f lib/assets/images/grid-image/image-01.svg` | exit 0 (`GRID_ASSET_OK`) |
| Built-artifact gate | `npm run test:lib` | exit 0, `test:lib OK — 13 esm, 12 cjs and 50 declared targets verified` |
| Circular dependencies | `npm run test:circular` | exit 0, `no circular dependency was found in your project.` |
| Program gate | `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | exit 0, `ok: 34 rows, 357 for-angular sources, 25 contracts` |
| Storybook build | `npm run build-storybook` | exit 0, `Storybook build completed successfully` |

`npm run build:prod` regenerated no diff in the tracked tree: `git status --porcelain` after the build showed only
the pre-existing untracked files, confirming the committed `src/assets/core.css` matches the build output at head.

`storybook-static/assets/images/grid-image/` holds the six copied `image-01.svg` .. `image-06.svg` files and
`storybook-static/index.json` lists 98 `Surfaces/*` entries (85 stories + 13 docs pages).

## Gates that fail at head

| Probe | Command | Result |
| --- | --- | --- |
| Demo build (`npm run build` / `npm run build:demo`) | `npm run build:demo` (`vite build`) | exit 1 - `Could not resolve "../src/lib/components/card/card.component.css" from "demo/main.tsx"` (see `review-head-demo-build.md`) |
