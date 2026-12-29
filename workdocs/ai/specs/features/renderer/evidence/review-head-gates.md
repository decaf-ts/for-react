# Review at head - row gates

- Head under review: `e8b41a8`.
- Run from `/home/demerson/development/pdm/decaf/decaf-ts/for-react`, 2026-12-29, one heavy command at a time.

| Gate | Command | Result |
| --- | --- | --- |
| Lint | `npm run lint` | exit 0, `eslint .` clean |
| Type-check | `npx tsc --noEmit -p tsconfig.json` | exit 0, `TypeScript: No errors found` |
| All tests | `npm run test:all` | exit 0, `Test Suites: 272 passed, 272 total`, `Tests: 3624 passed, 3624 total`, 84.125 s |
| Library build | `npm run build:prod` | exit 0 |
| Built-artifact gate | `npm run test:lib` | exit 0, `test:lib OK — 13 esm, 12 cjs and 50 declared targets verified` |
| Circular dependencies | `npm run test:circular` | exit 0, `no circular dependency was found in your project.` |
| Program gate | `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | exit 0, `ok: 34 rows, 357 for-angular sources, 25 contracts` |
| Storybook build | `npm run build-storybook` | exit 0, `Storybook build completed successfully` |

Built-package surface confirmed in `lib/esm`:

- `lib/esm/lib/components/index.js` exports `./renderer/DecafRenderer.js` and `./renderer/theme.js`
  (`rendererTheme`, `IRendererTheme`).
- `lib/esm/lib/hooks/index.js` exports `./useRgxRenderable.js`.
- `lib/esm/lib/components/register-defaults.js` registers
  `RgxComponentRegistry.register("ngx-decaf-renderer", DecafRenderer)` at line 122.
- `lib/esm/lib/public-apis.js` re-exports the components and hooks barrels.

Working tree after the gates: no tracked modification (`git status --porcelain` showed only the
pre-existing untracked files; `src/assets/core.css` unchanged by the build).

## Code-reviewer scripts (supporting evidence)

- `pr_analyzer.py --base 4d823ce --head HEAD --json`: 26 files, +4278/-13, complexity 8; two
  `csharp_blocking_async` high hits on TypeScript files (false positives of a C# heuristic, no
  async deadlock construct exists in `useRenderTree.ts` or the hook spec).
- `code_quality_checker.py`: exited 2 (no report produced for the given path arguments).
- `review_report_generator.py`: score 50/100, heuristic verdict REQUEST CHANGES, driven only by
  the false positives above plus a `console` hit on JSDoc/example text and a `!` non-null operator
  in the renderer spec. Structural heuristics only; no critical issue reported.
