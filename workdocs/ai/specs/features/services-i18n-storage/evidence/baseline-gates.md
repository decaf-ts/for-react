# Baseline gates - R02 services-i18n-storage

- Base commit: `462883b67c50b17051768767444ce8b165f1d84a` (`DECAF-895_newForReact`), working tree had only the pre-existing handoff
  move and untracked `workdocs/ai/reports/` and `workdocs/ai/sessions/`.
- Run from `/home/demerson/development/pdm/decaf/decaf-ts/for-react`, one heavy command at a time, 2026-12-28.

| Gate | Command | Result |
| --- | --- | --- |
| Lint | `rtk proxy npm run lint` | exit 0, `eslint .` clean |
| Type-check | `npx tsc --noEmit -p tsconfig.json` | exit 0, `TypeScript: No errors found` |
| All Jest tests | `npm run test:all` | exit 0, `Test Suites: 150 passed, 150 total`, `Tests: 2319 passed, 2319 total`, 75.993 s |
| Library build | `npm run build:prod` | exit 0, `Command - Scripts built successfully`, declaration specifiers repaired, styles bundled |
| Built-artifact gate | `npm run test:lib` | exit 0, `test:lib OK — 13 esm, 12 cjs and 50 declared targets verified` |
| Circular dependencies | `npm run test:circular` | exit 0, `no circular dependency was found in your project` |
| Program gate | `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | exit 0, `ok: 34 rows, 357 for-angular sources, 25 contracts` |

Affected existing specs for R02 (included in the full run, all green):
- `tests/unit/services.spec.ts`
- `tests/unit/utils.spec.tsx`
- `tests/unit/components-behavior.spec.tsx`
- `tests/unit/surface.spec.ts`
- `tests/unit/security-f2-html-sinks.spec.tsx`
- `tests/unit/security-f3-url-allowlist.spec.tsx`
- `tests/unit/barcode-sink-gate.spec.tsx`
- `tests/integration/fa1-empty-state-xss.spec.tsx`
- `tests/integration/fa2-svg-sanitizer.spec.tsx`

No gate was red before the change.
