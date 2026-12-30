# R25 cron review-fix evidence

- Run: 2026-12-30, delegate `implementer`, working folder
  `/home/demerson/development/pdm/decaf/decaf-ts/for-react`, branch `DECAF-895_newForReact`.
- Base commit: `d42839210fd30e6b0f590e90489b445699e421cd`.
- Reviewed artifact: `workdocs/ai/specs/features/cron/evidence/R25-REVIEW.md` (CHANGES REQUESTED).
- Concurrency check: `workdocs/ai/specs/features/scanner/evidence/R31-INTEGRATION.md` ends with
  `STATUS: DONE`, so F1 (Tailwind source + core.css regeneration) and the full gate set were
  allowed to run.
- Scope: `src/cron/**`, `tests/unit/**cron*`, `src/lib/i18n/data/{en,pt}.json` (cron keys only),
  `src/tailwind.lib.css`/`src/assets/core.css` per the concurrency rule,
  `workdocs/ai/specs/features/cron/**`. No commit, push, install, worktree, subagent or secrets.
  Concurrent work (scanner, terminal, other rows, demo, package.json, README.md) preserved.

## Findings disposition

- **F1 (Blocker):** fixed. Added `@source "./cron/**/*.{ts,tsx}";` and the cron marker comment to
  `src/tailwind.lib.css`; regenerated `src/assets/core.css` with `npm run build:lib-css`.
- **F2 (Major):** fixed. Appended implementer completion, gate proofs, React-inapplicable case
  list and `Storybook visual check` paragraph to `workdocs/ai/specs/features/cron/REPORT.md`
  (planner sections untouched).
- **F3 (Major):** fixed. Added the exact-named test `opens the builder blank on create when not
  required` to `tests/unit/components/cron-selector-field.spec.tsx`; updated the fixed field count
  22 -> 23 in `checks.md` and `plan.md`.
- **F4 (Major):** fixed. Added `component.cron_selector.clear_schedule` to `en.json`
  (`Clear schedule`) and `pt.json` (`Limpar agendamento`); the field spec asserts the clear
  button `aria-label` in both languages.
- **N1, N2:** skipped (owned by R33 per section instructions).

## Proofs

### F1 grep proofs

```text
> node scripts/build-lib-css.mjs
≈ tailwindcss v4.3.5
Done in 167ms
[build-lib-css] wrote src/assets/core.css and src/assets/theme/overrides/ionic.css
EXIT:0
grep -c cron src/assets/core.css -> 1
grep -q '@source "./cron/**/*.{ts,tsx}";' src/tailwind.lib.css -> SOURCE_OK
grep -o dcf-cron-selector-clear src/assets/core.css -> dcf-cron-selector-clear
```

### Field spec (F3/F4)

```text
PASS tests/unit/components/cron-selector-field.spec.tsx
  DecafCronSelectorField
    ...
    ✓ keeps an optional collapsed field empty instead of falling back to default cron (3 ms)
    ✓ opens the builder blank on create when not required (6 ms)
    ✓ computes showSelector from allowEmpty and the current value (24 ms)
    ...
    ✓ clears an optional value and recreates the builder when not collapsable (28 ms)
    ...
Test Suites: 1 passed, 1 total
Tests:       23 passed, 23 total
Snapshots:   0 total
Time:        1.288 s
```

### Cron suites (builder, lazy, field, parity, demo, packaging)

```text
Test Suites: 6 passed, 6 total
Tests:       70 passed, 70 total
Snapshots:   0 total
Time:        4.374 s, estimated 5 s
```

### `npm run lint`

```text
> @decaf-ts/for-react@0.0.1 lint
> eslint .

LINT_EXIT:0
```

### `npx tsc --noEmit -p tsconfig.json`

```text
TSC_EXIT:0
```

### `npm run build:prod && npm run test:lib`

```text
BUILD_EXIT:0
[bundle-styles] wrote lib/cron/styles.css from 0 stylesheets
[patch-barcode-exports] marked "./barcode" ESM-only (import condition only)
PASS  root esm ModelBuilder runtime
PASS  root cjs baseline surface
PASS  root cjs ModelBuilder runtime
PASS  root styles.css carries compiled theme
PASS  assets/icons-sprites.svg emitted
PASS  esm and cjs subpath parity

test:lib OK — 16 esm, 15 cjs and 62 declared targets verified
LIB_EXIT:0
```

### `npm run test:circular` and program gate

```text
• Circular Dependencies
  ✅ Congratulations, no circular dependency was found in your project.

CIRC_EXIT:0
ok: 34 rows, 357 for-angular sources, 25 contracts
PROG_EXIT:0
```

### `npm run build-storybook`

```text
│  Output directory:
│  /home/demerson/development/pdm/decaf/decaf-ts/for-react/storybook-static
│
└  Storybook build completed successfully
SB_EXIT:0
```

### `npm run build:demo`

```text
dist-demo/assets/index-C2I7uDkl.js           14,689.79 kB │ gzip:  3,255.11 kB │ map: 29,067.82 kB
✓ built in 21.36s
DEMO_EXIT:0
```

### `npm run test:all`

```text
Test Suites: 354 passed, 354 total
Tests:       3 skipped, 3924 passed, 3927 total
Snapshots:   0 total
Time:        130.293 s
TESTALL_EXIT:0
```

### Storybook visual check

Served `storybook-static` on `127.0.0.1:6125` via `python3 -m http.server` (stopped by task id
after capture). Playwright MCP opened
`http://127.0.0.1:6125/iframe.html?id=libraries-cron-cron-builder--default&viewMode=story` and
confirmed the styled builder: Quick presets cards, `Daily at` select `09:00`, `Monthly` /
`Weekdays` controls, raw `MINUTE 0`, `HOUR 9`, `DAY *`, `MONTH *`, `WEEKDAY *`, expression
`0 9 * * *`, description `At 09:00`, `Copy` button. Full-page screenshot saved at
`evidence/R25-FIX-storybook-builder-light-1280.png`.

## Flagged decisions

- **DECISION FLAGGED FOR REVIEW: cron marker legal comment added to `src/tailwind.lib.css`** in
  addition to the required `@source` line - mirrors the camera/scanner marker pattern and keeps
  the cron marker classes visible in the shipped `core.css`; no behavior change.
- **DECISION FLAGGED FOR REVIEW: field spec fixed count updated 22 -> 23 in `checks.md` and
  `plan.md`** - F3 requires the exact C20 proof name; no criterion, check or proof text changed.
- **DECISION FLAGGED FOR REVIEW: shared i18n catalogs `en.json`/`pt.json` edited for the cron
  `clear_schedule` key** - explicitly allowed by the task page and required by AC28.

## Token report

not available (harness exposes no token accounting to this delegate).

## Completion

STATUS: DONE
