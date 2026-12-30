# R16 lib-close - review

Base commit: `d42839210fd30e6b0f590e90489b445699e421cd` (branch `DECAF-895_newForReact`).
Scope reviewed: the working-tree R16 diff on the row's named files plus the sanctioned shared
files and caller migrations; the tree also carries the approved R13/R14/R15 and concurrent
integrated entry work uncommitted, which was not attributed to this row.

## Verdict

APPROVED

## Code index

No Graphify index (`graphify-out/` absent) and no CodeGraph index (`.codegraph/` absent);
`codegraph` answered `not indexed`. Callers were checked from the planner's `## Code map`:
`RgxComponentRegistry` callers (`register-defaults.ts`, `modal.helpers.ts`, `pin-modal.ts`,
`register-charts.ts`, `demo-components.tsx`) all go through `RgxRenderingEngine.registerComponent`;
`RgxRenderingEngine.registerComponent` delegates to `registerStrict`; the engine barrel keeps
`../guards/index.js`, `./uidecorators/index.js` and `./routes.js`.

## Checks.md criteria

- C1-C4 (S1): the nine legacy engine files are absent, the engine barrel exports are removed,
  `RgxComponentRegistry` exposes only `registerStrict`/`get`/`entries`/`entry`/`clear`,
  `RgxRenderingEngine.registerComponent` delegates to it, every caller and spec was migrated
  with explicit `display`/`field` kinds, `provideDynamicComponents`,
  `DefaultFormReactiveOptions` and the `RgxFormDirective` logger scope are gone. Proved by
  `libclose`, `surface`, `registry`, `engine`, `modal`, `crud` (all green).
- C5-C7 (S2): `registerDefaultComponents()` registers 68 tags (16 `field`, 52 `display`),
  leaves the nine unregistered tags out, is idempotent for the same components, restores all 68
  after `RgxComponentRegistry.clear()`, throws `InternalError` on a conflicting entry without
  replacing it, and uses one typed table with no module flag or legacy register call. Proved by
  `libclose`, `registry`, `rendering`.
- C8-C10 (S3): `src/lib/components/index.ts` exports all 64 component themes and every built-in
  component, keeps `DecafMenuList`/`useTable`/`model-props` internal and keeps the R18 exports;
  the root barrel chain (`public-apis.ts`, `lib/index.ts`, `src/index.ts`,
  `model-builder/index.ts`, `global.d.ts`) is unchanged; `surface.spec.ts` has 11 tests with the
  two fixed new names. Proved by `surface` and `exports`.
- C11-C12 (S4): every touched spec has its fixed count and name; `crud-contract.spec.tsx`
  asserts `src/lib/engine/RgxFormDirective.ts` absent; `pin-modal.spec.tsx` asserts
  `ngx-decaf-pin` kind `field`; `tests/unit/lib-close.spec.ts` has exactly the six fixed tests.
  Proved by the individual proof runs.
- C13-C14 (S5): the leftover scan passes; the how-to and component skill carry the required
  final text and no removed name. Proved by `libclose` and `theme`.
- C15: all row gates exit 0 (`lint`, `tsc`, `test:all` 355 suites / 3936 tests, `build:prod &&
  test:lib`, `circular`, `check-program`), the five POLICY S2 specs are green, and
  `REPORT.md` records `R13/R14/R15 preserved`.

## Landing doors

1. Nine files absent; `engine/index.ts` cleaned while retaining `../guards/index.js`,
   `./uidecorators/index.js` and `./routes.js`; no `register`; dead helpers gone; logger scope
   `useRgxForm`. Confirmed in source and by `libclose`.
2. `register-defaults.ts`: one typed 68-entry table, 16/52 kinds, no module flag, strict
   same-component idempotence, clear restore and conflict `InternalError`. Confirmed.
3. All 64 `theme.ts` exports in the components barrel, internal helpers excluded, R18 exports
   preserved. Confirmed.
4. Caller migrations in `modal.helpers.ts`, `pin-modal.ts`, `src/charts/register-charts.ts` and
   `demo/pages/dashboard-builder/demo-components.tsx`, plus the touched specs. Confirmed.
5. `surface.spec.ts` 11 tests with the two fixed new names; `lib-close.spec.ts` 6 tests.
   Confirmed.
6. Leftover scan and R18 exceptions (dashboard, `RgxModelBuilder`, `structured-output`).
   Confirmed.
7. `workdocs/5-HowToUse.md` and `workdocs/ai/skills/decaf-react-component/SKILL.md` updated;
   root `README.md` and `workdocs/4-Description.md` left to R33. Confirmed.

## Flagged decisions judged

- Remove `RgxComponentRegistry.register` (R01-owned file): accepted; R01 deferred it to R16,
  POLICY E2/W6 forbid the alias, and all callers were migrated.
- Remove `provideDynamicComponents` and `DefaultFormReactiveOptions`: accepted; no callers,
  docs or tests referenced them.
- Export all missing component themes (64 total): accepted; all 64 theme modules under
  `src/lib/components` are public and covered by the surface spec.
- Minimal demo/charts call-site migration: accepted; only the legacy registration calls changed.
- Docs scope: accepted; source docs updated, generated README and `4-Description.md` left to R33.
- No commits in the working tree: accepted (lane forbids commits).
- `DEFAULT_COMPONENTS` built inside `registerDefaultComponents()` instead of module scope:
  accepted; preserves R15's `jest.spyOn` contract and still satisfies AC8 (one typed table, no
  module flag).
- `ComponentType<any>` entry type: accepted; bare `ComponentType` fails `tsc` for components
  with required props.
- Generated `src/assets/core.css` left modified and uncommitted: accepted (lane forbids commits).

## Preservation

`package.json`, `package-lock.json`, `src/agent/**`, `src/diagrams/**`, root `README.md`,
`workdocs/4-Description.md` and `check-program.mjs` show working-tree changes that belong to
the concurrent integrated-entry work and earlier rows, not to R16; the R16 implementer's changed
file list matches the R16 diff. `R13/R14/R15 preserved` is recorded in `REPORT.md`.

## Sensitive data

No credential, token, key, connection string, infrastructure detail, PII or client data in the
R16 diff, `tests/unit/lib-close.spec.ts` or the `lib-close` spec folder.

## Code-reviewer scorer

`code_quality_checker.py src/lib/components/register-defaults.ts --json`: score 98, grade A,
0 smells, one low DIP note (71 component imports, inherent to the default table). The git-range
PR analyzer was not applicable because R16 is uncommitted on top of the base commit.

## Findings

None refusing. Notes:

- `workdocs/5-HowToUse.md:543` still describes chart tag registration as "with the component
  registry"; the implementation now goes through `RgxRenderingEngine.registerComponent`. Wording
  only; not a criterion gap.
- `src/lib/text/theme.ts` and `src/lib/link/theme.ts` remain unexported from the components
  barrel; they are outside the row's 64-theme scope and pre-existing, so left as-is.
- The per-call `DEFAULT_COMPONENTS` table and `ComponentType<any>` are deliberate, flagged
  trade-offs (see above).

## Tokens

- reviewer: not available (harness exposes no token report for this run)

STATUS: DONE
