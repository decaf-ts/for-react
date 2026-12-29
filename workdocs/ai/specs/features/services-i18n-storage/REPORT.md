# REPORT - R02 services-i18n-storage

**Base commit:** 462883b67c50b17051768767444ce8b165f1d84a

## Playbook

feature

## Throughput

- **Blocking first steps:** the storage module (`src/lib/storage/`) and the utils constants/helpers land first because
  media, menu and i18n consume `RgxStorage`, `DCF_LANG_STORAGE_KEY` and the helper contracts; then services and i18n,
  sanitizer/pipes/helpers, and finally context/hooks and the shared barrels.
- **Independent workstreams:** slices S1 (storage), S2 (media), S3 (menu/router), S4 (i18n/translate), S5 (pipes/helpers)
  and S6 (hooks/context) touch mostly disjoint files, but the task page requires a single thread and no subagents, so the
  implementer runs them in order. Inside this session they are not parallelised.
- **Shared mutable state:** the barrels (`src/lib/services/index.ts`, `src/lib/i18n/index.ts`, `src/lib/pipes/index.ts`,
  `src/lib/utils/index.ts`, `src/lib/hooks/index.ts`, `src/lib/public-apis.ts`) and `tests/unit/services.spec.ts` /
  `tests/unit/utils.spec.tsx` are shared by several slices and run in sequence in the last slice; no concurrent writer.
- **Smallest safe decomposition:** one implementer, six slices (S1 storage, S2 media, S3 menu+router, S4 i18n+translate,
  S5 pipes+helpers, S6 hooks+context+barrels+compatibility); each slice has its own spec files and commits.

## Decision

Chosen lens: **P2 - at the boundary** (`evidence/PROPOSALS.md`). P1 (minimal/local) loses because it keeps the old
callback lists and old loader merge/interpolation shape that POLICY E7 and the reference specs replace, causing a second
pass over the same files. P3 (structural generic store + DI container + crypto registry) loses because no second consumer
exists yet and it introduces a pattern outside POLICY E13. The change admits more than one valid shape, so the proposals
were written before judging.

DECISION FLAGGED FOR REVIEW: `RgxStorage`, `RgxMenuService`, `RgxIndexedDbKeyProvider`, `RgxPassphraseKeyProvider` vs
`NgxStorage`, `NgxMenuService`, `NgxIndexedDbKeyProvider`, `NgxPassphraseKeyProvider` — the row keeps the names existing
for-react services had (`RgxMediaService`, `RgxRouterService`, `RgxTranslateService`), AD-005 uses the `Rgx` prefix for
non-component classes and AD-015 limits `Decaf<Name>` to component classes; the reference `Ngx*` names would clash with
the for-react convention.

DECISION FLAGGED FOR REVIEW: `RgxMenuService.setRouteSnapshot(snapshot)` supplied by the later shell/routes vs importing
Angular Router or React Router into the service now — R02 runs before React Router and Ionic become library peers in R05
and before the shell/route wiring in R15; the snapshot shape keeps the deepest-defined route data and operation/modelId
rules testable in Jest without a routing dependency.

## Complexity
- Score: 9
- Justification: 118 checks in 6 slices and 7 one-way doors across six subsystems (services, i18n, pipes, storage, utils,
  hooks), touching persisted encryption/key formats, sanitizer sinks and many existing consumers (components, demo,
  security specs), with broad regression risk.

## Regression test

required: the five security specs (`security-f2-html-sinks`, `security-f3-url-allowlist`, `barcode-sink-gate`,
`fa1-empty-state-xss`, `fa2-svg-sanitizer`) and the existing compatibility specs (`services.spec.ts`, `utils.spec.tsx`,
`components-behavior.spec.tsx`, `surface.spec.ts`) guard the existing sanitizer, SVG loader, i18n loader, service and
package-surface behaviour this row changes; checks C115 and C116 keep them green, and the new specs in S1-S6 guard the
new/changed for-angular contracts.

## Baseline gates

Recorded in `evidence/baseline-gates.md` at base commit `462883b`: lint exit 0, `npx tsc --noEmit -p tsconfig.json`
exit 0, `npm run test:all` exit 0 (150 suites, 2319 tests, 75.993 s), `npm run build:prod` exit 0, `npm run test:lib`
exit 0 (13 esm, 12 cjs, 50 declared targets), `npm run test:circular` exit 0, `check-program.mjs` exit 0 (`ok: 34 rows,
357 for-angular sources, 25 contracts`). No gate was red before the change.

## Tokens

planner: not available
