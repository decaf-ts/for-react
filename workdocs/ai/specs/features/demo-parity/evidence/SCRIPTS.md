# CSS base parity scripts and package alignment

Owner scope change: CSS itself and page parity are owned by another session. This work only adds the scripts and `package.json` wiring needed to mirror and compile the for-angular global style stack.

## What changed

### New scripts

- `scripts/theme-stack-manifest.mjs` — single manifest for the mirrored stack:
  - 16 verbatim sources: `src/assets/main.scss`, `src/assets/main.no-core.scss`, `src/global.scss`, `src/tailwind.theme.css`, `src/assets/theme/breakpoints.scss`, `src/assets/theme/variables.scss`, `src/assets/theme/overrides/ionic.scss`, `src/assets/theme/overrides/apexcharts.scss`, and the eight `src/assets/theme/utils/*.scss` files.
  - 2 adapted sources with explicit transforms: `src/tailwind.css` (React `.tsx` + `demo/` scan globs) and `src/app.scss` (drops the unavailable `@use "./diagrams/assets/theme/graph-theme"`).
  - 6 Sass compile targets: `main.scss -> demo/theme-stack/main.css` (pulls `core.css`, `main.no-core.scss`, theme utils and `variables.scss`), `app.scss -> app.css`, `variables.scss -> variables.css`, `overrides/ionic.scss -> ionic.css`, `overrides/apexcharts.scss -> apexcharts.css`, `global.scss -> global.css`.
- `scripts/sync-theme-stack.mjs` — copies/adapts the reference stack from `../for-angular` (`--source`, `--target`, `--dry-run`, `--help`). Exits 1 on adaptation errors, 2 on missing source files.
- `scripts/build-theme-stack.mjs` — runs local `node_modules/.bin/sass` over the compile targets into `demo/theme-stack` (`--out`, `--check`, `--help`). `--check` compiles into a temp directory and compares byte-for-byte without writing CSS. Requires `src/assets/core.css` from `npm run build:lib-css`.
- `scripts/check-theme-stack.mjs` — full-stack drift detector (verbatim byte comparison + expected adapted output) with the same `ok`/`DRIFT`/`MISSING` output and exit codes as `check-theme-drift.mjs` (`--source`, `--target`, `--help`).

### `package.json`

Added next to the existing styling scripts:

```json
"sync:theme-stack": "node scripts/sync-theme-stack.mjs",
"build:theme-stack": "node scripts/build-theme-stack.mjs",
"check:theme-stack": "node scripts/check-theme-stack.mjs"
```

- `check:theme-drift`, `build:lib-css`, `build:prod` and `bundle-styles` are unchanged and keep their existing package assertions.
- No devDependency change was needed: `sass` is already declared as `^1.97.3`; scripts use Node built-ins only.
- No obsolete demo CSS script existed to remove; no duplicate added.
- No install, commit, push, worktree or browser validation was performed.

## Verification (fast, non-browser)

- `node scripts/sync-theme-stack.mjs --help` — exit 0, lists 16 copies and 2 adaptations.
- `node scripts/sync-theme-stack.mjs --dry-run` — exit 0, prints `would sync <path>` for every manifest entry.
- `node scripts/sync-theme-stack.mjs --target /tmp/dcf-theme-sync-test2` — exit 0, 18 files written; `node scripts/check-theme-stack.mjs --target /tmp/dcf-theme-sync-test2` — exit 0, all `ok`.
- `node scripts/check-theme-stack.mjs` — exit 0, all 18 current mirrored files `ok`.
- `node scripts/build-theme-stack.mjs --out /tmp/dcf-theme-stack-test2` — exit 0, compiled six CSS files; `--check --out /tmp/dcf-theme-stack-test2` — exit 0, all `ok`. Existing `demo/theme-stack/{main,app,variables,ionic,apexcharts}.css` match the fresh compile byte-for-byte; `global.css` is not in `demo/theme-stack` because CSS ownership is with the other session (the build script generates it).
- `node scripts/check-theme-stack.mjs --source ../for-angular --target /tmp/no-such-target` — exit 1, all `MISSING`.
- `node scripts/check-theme-drift.mjs` — exit 0, all four theme pairs `ok`.
- `npx eslint scripts/theme-stack-manifest.mjs scripts/sync-theme-stack.mjs scripts/check-theme-stack.mjs scripts/build-theme-stack.mjs` — no issues.
- `NODE_ENV=test npx jest --watchman=false --verbose tests/unit/styling/theme-drift.spec.ts tests/unit/styling/package-peers.spec.ts tests/unit/styling/styles-bundle.spec.ts tests/unit/styling/tailwind-foundation.spec.ts` — 15/16 pass. Unrelated failure: `tailwind-foundation.spec.ts` expects `@source not ...` exclusions in `src/tailwind.css`; the current CSS entry (owned by the other session, not touched here) uses the reference for-angular globs instead.

## Files

- Created `scripts/theme-stack-manifest.mjs`
- Created `scripts/sync-theme-stack.mjs`
- Created `scripts/build-theme-stack.mjs`
- Created `scripts/check-theme-stack.mjs`
- Changed `package.json` (3 scripts added)
- Created `workdocs/ai/specs/features/demo-parity/evidence/SCRIPTS.md`

## Tokens

- implementer: not available

STATUS: DONE
