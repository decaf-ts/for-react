# Reviewer gates at HEAD - R09 overlays

- Branch `DECAF-895_newForReact`, head `49beddc`, clean tracked working tree before and after
  the runs (`git status --porcelain` shows only the pre-existing untracked files).
- Run from `/home/demerson/development/pdm/decaf/decaf-ts/for-react`, one heavy command at a time,
  2026-12-29.

| Gate | Command | Result |
| --- | --- | --- |
| Lint | `npm run lint` | exit 0 (`eslint .` clean) |
| Type-check | `npx tsc --noEmit -p tsconfig.json` | exit 0 (no output) |
| All Jest tests | `npm run test:all` | exit 0, `Test Suites: 245 passed, 245 total`, `Tests: 3334 passed, 3334 total`, 78.381 s |
| Library build | `npm run build:prod` | exit 0 (bundle-styles wrote every subpath sheet, barcode ESM-only patch applied) |
| Built-artifact gate | `npm run test:lib` | exit 0, `test:lib OK — 13 esm, 12 cjs and 50 declared targets verified` |
| Overlay CSS in `lib/styles.css` | `grep -o <rule> lib/styles.css \| wc -l` | `dcf-modal-component: 9`, `dcf-offcanvas-panel: 1`, `dcf-toast-container: 3` |
| Circular dependencies | `npm run test:circular` | exit 0, `no circular dependency was found in your project.` |
| Program gate | `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | exit 0, `ok: 34 rows, 357 for-angular sources, 25 contracts` |
| Storybook build | `npm run build-storybook` | exit 0, `Storybook build completed successfully` |
| Demo build (demolish check) | `npm run build:demo` | exit 0, `✓ built in 21.13s` |

Baseline at `3a55b83` was green (`evidence/baseline-gates.md`); no gate regressed at HEAD.

## Sensitive data scan

`git diff 3a55b83..HEAD` and the text files under
`workdocs/ai/specs/features/overlays/` (`REPORT.md`, `plan.md`, `checks.md`, `evidence/*.md`)
were scanned for credentials, tokens, keys, connection strings, infrastructure details and PII.
The only match is the word `authorization: C50` in `checks.md` (a swept-coverage label).
No sensitive data found; no `workdocs/ai/project/secret-allowlist.md` entry needed.
