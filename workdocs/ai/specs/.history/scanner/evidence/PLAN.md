# Planning notes - R31 scanner

## Classification

Spec route (feature playbook, `spec-fast` steps). R31 is a roadmap feature row: a new secondary entry `./scanner` with
a component folder, seven pure helpers, a lazy framework-neutral vendor adapter, theme/types/constants, explicit
registration, catalog keys, optional peer declarations, packaging, four new spec files and shared manifest/Tailwind/
guard lines - more than ten non-test files, a new public export surface and no approved spec yet. It is not a bug fix,
not a data migration and not a tiny-fix.

## Dependency determination (Angular-exclusive libraries)

No component or capability is excluded. The reference `src/scanner/` depends on one third-party family: ZXing.

- `@zxing/ngx-scanner` (referenced by `scanner.component.ts` for `ZXingScannerModule`/`ZXingScannerComponent`) is an
  Angular-exclusive wrapper that depends on `@angular/core`. It is **not** a library without a framework-neutral core:
  its core is `@zxing/browser` `^0.1.5` (peer `@zxing/library` `^0.21.0`), which provides `BrowserMultiFormatReader`
  and `BrowserCodeReader` with `decodeFromVideoDevice`, `listVideoInputDevices`, `IScannerControls.stop` and
  `switchTorch`, and re-exports `BarcodeFormat` from `@zxing/library` `^0.21.3`. The numeric `BarcodeFormat` values
  were verified in the reference checkout's installed `@zxing/library` 0.21.3
  (`evidence/reference-delta.md`).
- POLICY P2: "The vendor of an entry may differ from for-angular when the contract holds... Heavy vendors load
  lazily." POLICY P3: "An optional vendor belongs to its entry only and is an optional peer dependency." The React
  entry therefore replaces the Angular wrapper with its framework-neutral core: `@zxing/browser` (plus its
  `@zxing/library` peer) behind one internal lazy adapter `src/scanner/zxing-engine.ts` (door 3). `@zxing/ngx-scanner`
  is never declared or imported. The adapter is the only module that names the vendor and loads it through a
  non-literal dynamic import, so the component, helpers, theme, types, docs, type-check and unit tests need no installed
  vendor; consumers install `@zxing/browser@^0.1.5` and `@zxing/library@^0.21.3` when they import `./scanner`.
- Ionic template elements map through existing policy: POLICY I3 row `R30, R31` lists scanner `modal, spinner`, and
  AD-014 maps them to `IonModal` and `IonSpinner` from the existing required peer `@ionic/react` (`>=9.1 <10`), already
  used by `DecafModal`/`DecafEmptyState`. This is a mapped framework peer, not an Angular-exclusive library.
- Other reference imports are Angular framework/translation pieces with existing for-react mappings: `@angular/core`
  inputs/outputs/signals -> props/callbacks/React state (E4, E7, E8, C6), `TranslateService`/`DcfTranslatePipe` ->
  `useTranslate` (C7), `NgxMediaService` dark toggle -> `useRgxBase` + `ReactEngineKeys.DARK_PALETTE_CLASS` (C4/E7), `@Dynamic()` ->
  explicit `registerScannerComponents()` (E2/E3), `ngx-decaf-icon` -> `DecafIcon` (C5), `ion-modal`/`ion-spinner` ->
  `IonModal`/`IonSpinner` (I3/AD-014). Nothing else needs excluding or substituting.

Builders (`src/builders`, R18), the graph editor (`src/diagrams`, AD-010/R17) and page features (R15/R33) are excluded
from scope. The task's "up to three concurrent component rows" is the owner's standing authorization for independent
component rows to run in parallel; R31 itself is one component row split into three slices.

## Ownership and parallel execution

R31 target ownership (`scopes.json`): `src/scanner/`. Files with a single writer in this row:

- `src/scanner/index.ts`, `src/scanner/public-api.ts`, `src/scanner/register-scanner.ts`, `src/scanner/scanner.helpers.ts`,
  `src/scanner/zxing-engine.ts`, `src/scanner/README.md`
- `src/scanner/components/scanner/{DecafScanner.tsx,theme.ts,README.md,DecafScanner.stories.tsx}`
- new specs: `tests/unit/scanner-helpers.spec.ts`, `tests/unit/components/scanner.spec.tsx`,
  `tests/unit/scanner-theme-parity.spec.ts`, `tests/unit/scanner/zxing-engine.stub.ts`,
  `tests/integration/scanner-packaging.spec.ts`
- no demo file: R33 owns the demo rebuild and the task defers page features; there is no existing scanner caller to
  migrate.

Shared mutable state, edited only in the final commit of the row on top of the branch tip, preserving concurrent rows'
lines (W3/W2):

- `package.json` (add only `exports["./scanner"]`, `@zxing/browser` `^0.1.5` and `@zxing/library` `^0.21.3` under
  `peerDependencies` and `peerDependenciesMeta` as optional; no `@zxing/ngx-scanner`, no `dependencies` or
  devDependencies, no lockfile change; the file already has concurrent row edits - flagged)
- `src/tailwind.lib.css` (add `@source "./scanner/**/*.{ts,tsx}";` beside the concurrent `./calendar`, `./kanban`,
  `./scrum`, `./code-editor`, `./storyboard` lines)
- `src/assets/core.css` (regenerated last with `npm run build:lib-css` from the merged `tailwind.lib.css`)
- `tests/integration/for-react-declaration-resolution.spec.ts` (add the scanner declaration target, consumer import and
  `DecafScanner` symbol; the file already carries concurrent edits)
- `src/lib/i18n/data/en.json` and `src/lib/i18n/data/pt.json` (add only the top-level `scanner` namespace copied from
  for-angular `src/assets/i18n/{en,pt}.json`; these are R02-owned shared catalog files not listed in W3 - flagged)

Valid parallel execution: R31 has no logical dependency on R16 (roadmap dependency) or on the other entries: it touches
only `src/scanner/**`, its new specs and clean shared lines, consumes shipped R01/R02/R05/R06 pieces and the existing
`@ionic/react` peer, never imports `src/camera` or `src/lib/**` code, and never edits `src/lib/**` code, barrels,
`register-defaults.ts`, `demo/**` or `src/diagrams/**`. The shared files above are the only serialization points: one
writer per file, final shared commit after concurrent W3 writers land, and `src/assets/core.css` regenerated last. No
dependency install, no worktree and no subagent is needed.

## Baseline

See `baseline-gates.md`. At base `d42839210fd30e6b0f590e90489b445699e421cd` with 552 changed/untracked working-tree
entries (R13-R15 plus concurrent component rows, camera included), the scanner paths and new scanner specs are
absent/clean; the shared files this row will touch are already modified by other rows and must be preserved. Scoped lint
(`src/lib/i18n`, `tests/unit/i18n`), i18n Jest (25 tests), circular and program gates are green. `npx tsc --noEmit -p
tsconfig.json` is red with six errors in the concurrent R28 gantt work (`DecafGantt.tsx`,
`gantt-task-detail.model.ts`, `register-gantt.ts`), not on any R31 path; R31 reports it as a flagged baseline and does
not repair those files. Heavy global gates and builds were not run by the planner while concurrent delegates write the
shared tree.

## Slices and fixed tests

- S1: helpers, theme/types/constants, lazy engine adapter, `scanner` catalog namespace and helper/parity specs
  (`scanner-helpers.spec.ts` 6 tests, `scanner-theme-parity.spec.ts` 2 tests) - the component, entry and packaging
  consume these names and translations.
- S2: `DecafScanner` component folder (component, theme, README, stories), registration, `public-api.ts`/`index.ts`,
  entry README and `tests/unit/components/scanner.spec.tsx` (31 tests) plus its test double
  `tests/unit/scanner/zxing-engine.stub.ts`.
- S3: `tests/integration/scanner-packaging.spec.ts` (6 tests), dual package export and optional zxing peers,
  declaration guard, Tailwind source and regenerated core CSS, README completion, row gates and Storybook visual check.

Fixed test counts: helpers 6, component 31, parity 2, packaging 6.

## Code index

No Graphify index (`graphify-out/` absent) and no CodeGraph index (`.codegraph/` absent) in this checkout; mapping used
the source tree and the for-angular reference checkout.
