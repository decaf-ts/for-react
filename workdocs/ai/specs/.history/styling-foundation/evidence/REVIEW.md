# Review - R05 styling-foundation

**Verdict:** APPROVED

- Branch: `DECAF-895_newForReact`, reviewed in place.
- Base: `5c5a704ac9ddc3ae2f2804eb5f4a14637ddff952`. Head: `0be840c`.
- Reviewed the whole diff `5c5a704..0be840c` (41 files, including `package-lock.json`), the untracked
  state (`git status --porcelain`: only the pre-existing `workdocs/ai/reports/for-react-r01-review2.md`,
  `workdocs/ai/sessions/` and archived prompt files under `workdocs/ai/specs/.history/`), and the spec
  folder (`plan.md`, `checks.md`, `REPORT.md`, `evidence/*`).
- Code index: not used - `.codegraph/` and `graphify-out/` are absent (checked `ls -d`); callers traced
  through the prompt's Code map, grep and the for-angular reference at `dade7939`.
- Every gate and every `checks.md` proof (and the lone `npm run build-storybook` and
  `check:theme-drift` proofs) was rerun at head; outputs are in `review-head-proofs.md`.

## Refusing findings

None. All gates, all 8 styling spec suites (28 tests), the legacy specs (3 suites, 23 tests), the full
suite (193 suites, 2735 tests), `build:prod && test:lib`, `build:lib-css` fresh-compile parity,
`build-storybook`, `test:circular` and `check-program.mjs` are green at head.

## Sensitive data

- Scan of the whole diff, `REPORT.md`, `evidence/`, `checks.md` and `plan.md`: no credential, token,
  key, connection string, infrastructure detail, PII or client data found (npm registry URLs and
  package names in `package-lock.json` only).

## Notes (not refusing)

- N1 - Proof strength, C10 (`checks.md:67-69`): `tailwind-foundation.spec.ts` "compiles the library
  entry into core css and the ionic overrides into css" checks that `scripts/build-lib-css.mjs`
  contains the expected command markers and that the committed `core.css`/`ionic.css` carry the tokens,
  but it does not execute the script; it would still pass if the script stopped producing those
  outputs. The claim is true at head (the reviewer's fresh Tailwind + Sass compile to a temp dir is
  byte-identical to both committed files, and `npm run build:prod` rewrote them with no tracked diff).
  Running `node scripts/build-lib-css.mjs` inside a temp clone or comparing its output in the test
  would close the gap.
- N2 - Proof strength, C18/C19/C20 (`checks.md:100-108`): `storybook-config.spec.ts` asserts marker
  strings in `.storybook/main.ts`, `.storybook/preview.ts` and `theme.stories.tsx`; it would not catch
  a syntactically broken config. The real proof is `npm run build-storybook` (exit 0,
  `foundation-theme--tokens` in `storybook-static/index.json`), which the row ran and the reviewer
  reran.
- N3 - Coverage gap, AC 15 (`plan.md:147`): `expectThemeOverrideRendered` throws on a sentinel that
  remains after `rerender(undefined)` (`src/lib/shared/theme-testing.ts:160-163`) and on a theme with
  no string leaves (`:83-84`); no spec exercises either branch. C15/C16 proofs cover the walk, restore,
  active-unproven throw, inactive/duplicate skip and proven-leaf requirement. A small spec case for
  those two throws would close the gap.
- N4 - `setupDecafIonic` is now twice removed-from-import-time in `ionic-base.spec.ts:20-38`; the
  test mocks `@ionic/react` so it also proves the root import does not crash without Ionic's side
  effects. Fine.
- N5 - Root import of `@ionic/react` through `src/lib/public-apis.ts:17` is new (no `src/lib` file
  imported Ionic at base). It is required by AC 13 (root export) and AD-014 (Ionic 9 is a required
  peer), and `test:lib` loads the root ESM/CJS in Node successfully; later rows should keep this cost
  in mind (AD-014 already records ~110 KB gzip).
- N6 - `src/assets/core.css` carries `dark:*` utilities compiled from the existing
  `src/lib/engine/form-field-config.ts` (e.g. `.dark\:bg-gray-800:where(.dcf-palette-dark,...)`), a
  live proof that the dark variant compiles to the class selector and not `prefers-color-scheme`.
- N7 - `.storybook/main.ts` imports `mergeConfig` from `vite`, which is not a direct devDependency; it
  resolves through the Storybook Vite peer and builds cleanly, so no action is needed unless the
  dependency policy later tightens.

## Verdict on flagged decisions

Planner (REPORT.md `## Decision`):

1. `lib/styles.css` keeps the legacy `src/lib/**/*.css` sheets after compiled core and compiled
   theme/overrides: **holds** - plan Shape item 5, AC 12 and W5; `bundle-styles.spec.ts` and
   `test:lib` prove the order; entry bundles unchanged.
2. Library Tailwind entry at `src/tailwind.lib.css` instead of `src/lib/tailwind.lib.css`: **holds** -
   `scopes.json` R05 `target` is `["src/assets/", "src/tailwind", ".storybook/", "scripts/bundle-styles.mjs"]`,
   so `src/tailwind.lib.css` is inside the row target and `src/lib/tailwind.lib.css` is not; the
   `@source "./lib/**/*.{ts,tsx}"` scan covers the library sources.
3. Sprite copied to `lib/assets/icons-sprites.svg` and `"./assets/*": "./lib/assets/*"`: **holds** -
   plan door 2 and AC 7; `test:lib` proves the emitted copy matches the source; the `./styles.css`
   convention is followed.
4. `setupDecafIonic(config?)` wrapper exported from the root: **holds** - plan door 4 and AC 13;
   `ionic-base.spec.ts` proves invocation-time forwarding, repeat tolerance, no import side effect and
   the internal `expectThemeOverrideRendered`.
5. `expectThemeOverrideRendered({ theme, rerender, container? })` throwing plain errors: **holds** -
   plan door 4 and AC 14-17; `theme-testing.spec.tsx` proves the walk, restore, active-unproven throw,
   inactive/duplicate skip, proof requirement, container/body fallback and no runner/React import.
6. Storybook smoke story in `.storybook/stories/theme.stories.tsx`: **holds** - plan door 5 and
   AC 20; `npm run build-storybook` exits 0 and emits `foundation-theme--tokens`.

Implementer (REPORT.md S1-S4):

7. `@import "./tailwind.theme.css" theme(static)` in both entries (deviation from AC 9's literal
   import): **holds** - AC 11 requires `--color-primary: #5b2ecc` in the committed `core.css`, which
   Tailwind 4 tree-shakes without `theme(static)` because no component utility references it yet; the
   modifier adds no scope, API or behaviour beyond the emitted theme block, and `core.css` is
   fresh-compile byte-identical.
8. Sass `--no-source-map` to avoid an unlisted `ionic.css.map`: **holds** - the map is not in the
   plan or the exports.
9. `/storybook-static` added to `.gitignore`: **holds** - AC 20 states the build output is ignored by
   git.
10. `"storybook-static"` added to `eslint.config.js` ignores: **holds** - the reviewer ran
    `npm run build-storybook` then `npm run lint` and it exits 0 with the build output present; without
    the ignore lint lints 4681 generated errors.
11. Committed `.storybook/storybook.lock`: **holds** - the generated file text instructs committing it
    and it records the CLI run.

## DOC FIXED

Commit `050b000` (`DECAF-895: docs(peers): correct the Ionic and React Router peer statements`):

- DOC FIXED: `README.md:261` - cron Install requirements listed `@ionic/react@^9` as an optional peer
  the root entry never loads; now `cronstrue@^3` optional and `@ionic/react` (`>=9.1 <10`) a required
  peer.
- DOC FIXED: `workdocs/5-HowToUse.md:180` - Dependency line listed `@ionic/react` among optional
  peers; now lists the four required peers (`@ionic/react`, `@ionic/react-router` `>=9.1 <10`,
  `react-router`, `react-router-dom` `>=7.15 <8`).
- DOC FIXED: `workdocs/5-HowToUse.md:255` - same stale cron optional-peer bullet as `README.md:261`.
- DOC FIXED: `workdocs/5-HowToUse.md:604-607` - missing optional peer list named `@ionic/react` for
  `/cron`; `@ionic/react` is a required peer now, so only `cronstrue` remains there for `/cron`.
- DOC FIXED: `src/cron/README.md:7-10,15,18-21,28` - cron README described `@ionic/react` as an
  optional peer at `^9`; corrected to the required peer `>=9.1 <10` and the four required root peers.

Lint re-ran clean after the documentation edits (exit 0).

## Commands run (all from the repository root, 2026-12-29)

- `git rev-parse HEAD`, `git status --porcelain`, `git log --oneline 5c5a704..HEAD`,
  `git diff --stat 5c5a704..HEAD`, `git diff 5c5a704..HEAD -- <paths>`
- `node scripts/check-theme-drift.mjs` -> exit 0 (4 `ok` lines)
- `cmp` of the four copied theme sources against `../for-angular` at `dade7939` -> all identical
- `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/styling/` -> 8 suites,
  28 tests passed (each `Run` group output in `review-head-proofs.md`)
- `NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/surface.spec.ts
  tests/unit/engine/core/exports.spec.ts tests/unit/services.spec.ts` -> 3 suites, 23 tests passed
- `npm run lint` -> exit 0 (before and after `build-storybook`, and after the doc edits)
- `npx tsc --noEmit -p tsconfig.json` -> exit 0
- `npm run build:prod` -> exit 0 (`[build-lib-css] wrote ...`, `[bundle-styles] wrote lib/styles.css
  from 2 compiled stylesheets and 9 component stylesheets`, copied `lib/assets/icons-sprites.svg`)
- `npm run test:lib` -> exit 0 (`test:lib OK — 13 esm, 12 cjs and 50 declared targets verified`)
- `npm run test:all` -> exit 0 (193 suites, 2735 tests, 57.688 s)
- `npm run build-storybook` -> exit 0 (`foundation-theme--tokens` in `storybook-static/index.json`,
  `storybook-static` ignored by git)
- Fresh `tailwindcss -i src/tailwind.lib.css -o <tmp>/core.css --minify` and `sass
  src/assets/theme/overrides/ionic.scss <tmp>/ionic.css --no-source-map` -> byte-identical to the
  committed `src/assets/core.css` and `src/assets/theme/overrides/ionic.css`
- `cmp src/assets/icons-sprites.svg node_modules/@tabler/icons-sprite/dist/tabler-sprite.svg` ->
  identical
- Node check of `package-lock.json` root dependency blocks against `package.json` -> no mismatch
- `npm run test:circular` -> exit 0
- `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` -> exit 0
  (`ok: 34 rows, 357 for-angular sources, 25 contracts`)

## Tokens

reviewer: not available
