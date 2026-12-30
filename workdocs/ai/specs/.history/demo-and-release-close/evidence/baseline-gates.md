# Baseline gates - R33 demo-and-release-close

- Base commit: `d42839210fd30e6b0f590e90489b445699e421cd` (`DECAF-895: docs(handoff): hand off the for-react
  rewrite before R13 run A`, branch `DECAF-895_newForReact`).
- The working tree at planning time carries the uncommitted R13-R32 row work: 579 entries (365 untracked, 75
  deleted, 139 modified). Every gate below was measured on that tree; planning changed only
  `workdocs/ai/specs/features/demo-and-release-close/`.
- Run from `/home/demerson/development/pdm/decaf/decaf-ts/for-react`, one heavy command at a time, 2026-12-30.

| Gate | Command | Result |
| --- | --- | --- |
| Lint | `npm run lint` | exit 0 (8.0 s) |
| Type-check (library) | `npx tsc --noEmit -p tsconfig.json` | exit 0 (6.7 s, no output) |
| Type-check (demo) | `npx tsc --noEmit -p tsconfig.demo.json` | exit 2, 3 errors |
| Program gate | `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | exit 0, `ok: 34 rows, 357 for-angular sources, 25 contracts` |
| Scoped demo/integration specs | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/integration/{cron,gantt,barcode,code-editor,dashboard-builder}-demo.spec.tsx tests/unit/components/list.spec.tsx` | exit 0, 6 suites / 37 tests passed (6.9 s) |
| Demo build | `npm run build:demo` | exit 0 (24.8 s); `dist-demo/assets/index-*.css` 358643 bytes |

## Red baseline: demo type check

`npx tsc --noEmit -p tsconfig.demo.json` fails at the base working tree with:

```
demo/pages/CronPage.tsx(83,13): error TS2322: `onValueChange={setSelectorValue}` does not match the selector field prop.
demo/pages/ListModelPage.tsx(54,17): error TS2322: `model={type === "infinite" ? AIVendorModel : AIModel}` does not match the list model prop.
demo/pages/MathPage.tsx(83,15): error TS2322: `onValueChange={setValue}` does not match the math input prop.
```

These three call sites are inside the demo pages the route-table rewrite touches; AC8 fixes them as call-site updates
with no component API change. Flagged in `REPORT.md`.

## Demo build baseline: compiled CSS markers

`dist-demo/assets/index-*.css` (358643 bytes) from the base demo build:

| Marker | Occurrences |
| --- | --- |
| `--dcf-control-height` | 0 |
| `rounded-lg` | 0 |
| `dcf-cron` | 0 |
| `flex-col` | 1 |
| `dcf-gantt` | 1 |

Cause: `vite.config.ts` registers only `unplugin-swc` (no `@tailwindcss/vite` plugin) and `demo/main.tsx` imports the
precompiled `@decaf-ts/styles` and legacy component CSS; `src/tailwind.css` excludes `demo` (`@source not "../demo"`).
Storybook compiles the same sources through its own `tailwindcss()` plugin (` .storybook/main.ts:25`).

## Not run at baseline

- `npm run test:all`, `npm run build:prod && npm run test:lib`, `npm run test:circular`, `npm run build-storybook`:
  not run during this planning pass (read-only lane; the full suite and builds belong to the implementer and reviewer
  runs). The R33 change touches no library source, so their status is unchanged by this row; the reviewer runs them at
  the head per `checks.md` C25.
- `npm run playwright`: requires the built demo and a browser; run by the implementer/reviewer per C26.

## Existing specs that touch the R33 surface

- Demo integration specs: `tests/integration/cron-demo.spec.tsx`, `gantt-demo.spec.tsx`, `barcode-demo.spec.tsx`,
  `code-editor-demo.spec.tsx`, `dashboard-builder-demo.spec.tsx`, and `tests/unit/components/list.spec.tsx:48`
  (imports `ListModelPage`).
- Playwright demo paths: `tests/playwright/{charts-demo,charts-a11y,charts-curve-editor,dashboard-builder,dashboard-builder-a11y,kanban-board,kanban-a11y,kanban-keyboard,scrum-board,scrum-a11y,storyboard-*}.spec.ts`; the agent
  Playwright specs (`agent-*.spec.ts`) belong to R17.
- Guards named by the row: `tests/unit/surface.spec.ts:330` (demo/README mentions),
  `tests/unit/components/layout-contract.spec.tsx:247`, `tests/unit/components/theme-contract.spec.tsx:131`,
  `tests/unit/components/code-editor.spec.tsx:981`, `tests/unit/crud-field-provider-sync.spec.tsx:3`
  (`ListModelPage`/`DemoForm` references), and the nine POLICY S2 specs
  (`tests/unit/{security-f2-html-sinks,security-f3-url-allowlist,barcode-sink-gate}.spec.*`,
  `tests/integration/{fa1-empty-state-xss,fa2-svg-sanitizer}.spec.*`).
- Built-artifact gates: `scripts/test-lib.mjs`, `tests/integration/for-react-declaration-resolution.spec.ts` and the
  12 entry packaging specs under `tests/integration/*-packaging.spec.ts`.
