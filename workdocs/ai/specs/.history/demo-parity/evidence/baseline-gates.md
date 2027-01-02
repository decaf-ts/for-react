# Baseline gates — demo-parity planning run

Repository: `/home/demerson/development/pdm/decaf/decaf-ts/for-react`
Branch: `DECAF-895_newForReact`
Base commit: `dddbcf4` (`DECAF-895: test(docs): resolve the archived R33 spec folder`)
Reference checkout: `../for-angular` at `8f89cebb` (read-only, not served; see `reference-inventory.md`)

| Gate | Command | Result |
| --- | --- | --- |
| Lint | `npm run lint` | exit 0, no output |
| Type-check | `npx tsc --noEmit -p tsconfig.json` | exit 0, no output |
| Scoped Jest | `NODE_ENV=test npx jest --watchman=false tests/unit/demo-shell.spec.tsx tests/unit/components/shell.spec.tsx tests/unit/components/shell-contract.spec.tsx tests/unit/components/imenu.spec.tsx tests/unit/components/logo.spec.tsx tests/unit/components/fieldset.spec.tsx tests/unit/components/crud-wizard.spec.tsx tests/unit/components/page.spec.tsx tests/unit/components/container.spec.tsx tests/unit/styling` | exit 0 — `Test Suites: 17 passed, 17 total`, `Tests: 111 passed, 111 total` (2.659 s) |
| Demo build | `npm run build:demo` | exit 0 — `✓ built in 16.42s` |
| Theme drift vs reference HEAD | `node scripts/check-theme-drift.mjs` | exit 1 — `ok src/tailwind.theme.css`, `ok src/assets/theme/breakpoints.scss`, `DRIFT src/assets/theme/variables.scss`, `ok src/assets/theme/overrides/ionic.scss` |

Notes:

- The `variables.scss` drift is pre-existing at the base: the program copied the theme at
  `b618a724`/`285fee53`; reference HEAD `8f89cebb` adds three menu/row tokens
  (`--dcf-color-text-muted`, `--dcf-color-surface-hover`, `--dcf-color-danger-text`) in
  `:root` and under the dark palette. It is reported, not fixed in this lane (see plan
  `Out of scope`).
- `ionic.scss` and its compiled `ionic.css` are byte-identical to reference HEAD; the
  theme-drift pair stays `ok`.
- No `.codegraph/` and no `graphify-out/` exist in this checkout: `Code index: no index`.
