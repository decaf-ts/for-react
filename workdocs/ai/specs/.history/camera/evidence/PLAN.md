# Planning notes - R30 camera

## Classification

Spec route (feature playbook, `spec-fast` steps). R30 is a roadmap feature row: a new secondary entry `./camera` with a
component folder, pure helpers, theme/types, registration, catalog keys, packaging, four new spec files and shared
manifest/Tailwind/guard lines - more than ten non-test files, a new public export surface and no approved spec yet. It
is not a bug fix, not a data migration and not a tiny-fix.

## Dependency determination (Angular-exclusive libraries)

No exclusion and no substitution. The reference `src/camera/` imports only Angular framework modules (`@angular/core`,
`@angular/common`), `@ngx-translate/core`, the Ionic spinner wrapper, for-angular helpers (`DcfTranslatePipe`, `Dynamic`,
`generateRandomValue`, `NgxMediaService`, `AngularEngineKeys`, `IDecafComponent`) and type-only `UIFunctionLike` from
`@decaf-ts/ui-decorators`. It uses no third-party camera, barcode, scanner, media or UI library. The rules that change an
outcome (`mapCameraError`, `resolveMirrored`, `nextDeviceIndex`, `captureSize`, the state machine and the stream
ownership) are plain TypeScript and browser APIs; the React port uses the shipped `useRgxBase`, `useTranslate`,
`mergeTheme`, `ThemeOverride`, `ReactEngineKeys.DARK_PALETTE_CLASS`, `useId`, `useImperativeHandle` with the React 19
`ref` prop and `RgxRenderingEngine.registerComponent`.

Policy mappings that apply:

- POLICY I3 row `R30, R31` lists the camera spinner; AD-014 maps the reference `<ion-spinner>` to `IonSpinner` from the
  already-declared required peer `@ionic/react` (`>=9.1 <10`). This is a mapped framework peer, not an Angular-exclusive
  library without a framework-neutral core.
- The scanner entry `./scanner` (R31) is separate: its `@zxing/ngx-scanner` is an Angular wrapper around the
  framework-neutral `@zxing/browser` / `@zxing/library` core, and camera contains no `@zxing` reference (reference camera
  README and `decaf-angular-component` skill). R31 is out of R30 scope.
- POLICY P2 vendor divergence and P3 optional peer do not apply: no vendor is added.

Builders (`src/builders`, R18), the graph editor (`src/diagrams`, AD-010/R17) and page features (R15/R33) are excluded from
scope. The task's "up to three concurrent component rows" is the owner's standing authorization for independent component
rows to run in parallel; R30 itself is one component row split into three slices.

## Ownership and parallel execution

R30 target ownership (`scopes.json`): `src/camera/`. Files with a single writer in this row:

- `src/camera/index.ts`, `src/camera/public-api.ts`, `src/camera/register-camera.ts`, `src/camera/camera.helpers.ts`,
  `src/camera/README.md`
- `src/camera/components/camera/{DecafCamera.tsx,theme.ts,README.md,DecafCamera.stories.tsx}`
- new specs: `tests/unit/camera-helpers.spec.ts`, `tests/unit/components/camera.spec.tsx`,
  `tests/unit/camera-theme-parity.spec.ts`, `tests/integration/camera-packaging.spec.ts`
- no demo file: R33 owns the demo rebuild and the task defers page features; there is no existing camera caller to migrate.

Shared mutable state, edited only in the final commit of the row on top of the branch tip, preserving concurrent rows'
lines (W3/W2):

- `package.json` (add only `exports["./camera"]`; the file already has concurrent row edits, and no dependency changes)
- `src/tailwind.lib.css` (add `@source "./camera/**/*.{ts,tsx}";` beside the concurrent `./calendar`, `./kanban`,
  `./scrum`, `./code-editor`, `./storyboard` lines)
- `src/assets/core.css` (regenerated last with `npm run build:lib-css` from the merged `tailwind.lib.css`)
- `tests/integration/for-react-declaration-resolution.spec.ts` (add the camera declaration target, consumer import and
  `DecafCamera` symbol; the file already carries concurrent edits)
- `src/lib/i18n/data/en.json` and `src/lib/i18n/data/pt.json` (add only the top-level `camera` namespace copied from
  for-angular `src/assets/i18n/{en,pt}.json`; these are R02-owned shared catalog files not listed in W3 - flagged)

Valid parallel execution: R30 has no logical dependency on R16 (roadmap dependency) or on the other entries: it touches
only `src/camera/**`, its new specs and clean shared lines, consumes shipped R01/R02/R05/R06 pieces and the existing
`@ionic/react` peer, and never edits `src/lib/**` code, barrels, `register-defaults.ts`, `demo/**` or `src/diagrams/**`.
The shared files above are the only serialization points: one writer per file, final shared commit after concurrent W3
writers land, and `src/assets/core.css` regenerated last. No dependency install, no worktree and no subagent is needed.

## Baseline

See `baseline-gates.md`. At base `d42839210fd30e6b0f590e90489b445699e421cd` with 529 changed/untracked working-tree
entries (R13-R15 plus concurrent component rows), the camera paths and new camera specs are absent/clean; the four shared
files this row will touch are already modified by other rows and must be preserved. Scoped lint (`src/lib/i18n`,
`tests/unit/i18n`), i18n Jest (25 tests), circular and program gates are green. `npx tsc --noEmit -p tsconfig.json` is
red with four errors in the concurrent R28 gantt work (`Gantt.tsx`, `gantt-task-detail.model.ts`, `gantt/public-api.ts`),
not on any R30 path; R30 reports it as a flagged baseline and does not repair those files. Heavy global gates and builds
were not run by the planner while concurrent delegates write the shared tree.

## Slices and fixed tests

- S1: helpers, theme/types/constants, `camera` catalog namespace and their specs (`camera-helpers.spec.ts` 6 tests,
  `camera-theme-parity.spec.ts` 2 tests) - the component, entry and packaging consume these names.
- S2: `DecafCamera` component folder (component, theme, README, stories), registration, `public-api.ts`/`index.ts`,
  entry README and `tests/unit/components/camera.spec.tsx` (24 tests).
- S3: `tests/integration/camera-packaging.spec.ts` (6 tests), package export, declaration guard, Tailwind source and
  regenerated core CSS, README completion, every row gate and the Storybook visual check (all shared edits in the final
  commit, preserving concurrent rows' lines).

## Proposals

See `PROPOSALS.md` for the five design forks and their three-lens proposals; the chosen shapes and flagged decisions are
in `REPORT.md` `## Decision`.
