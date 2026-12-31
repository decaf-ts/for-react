# Report: Phase 2 / Phase 4 (for-react parity)

Date: 2026-12-31
Branch: `DECAF-895_newForReact`
Prompt: ai-memory `prompts/fr-uidec-parity-s1.md` (page_id `01a2cd3d-177a-70f8-aea8-35647c081628`, not truncated)

## Status

Execution stopped before any source edit. The working tree the prompt starts from is already red:
the pre-existing `@decaf-ts/ui-decorators` bump to `1.8.3-2` (uncommitted `package.json` /
`package-lock.json`) was installed against root dependency ranges and npm `overrides` that pin
older `@decaf-ts/*` packages, so the package fails at import time in both Jest and Vite.

## Evidence

- `node_modules/@decaf-ts/ui-decorators/package.json` is `1.8.3-2` and declares:
  - `@decaf-ts/core: ^1.1.3-1`
  - `@decaf-ts/db-decorators: ^1.0.3-0`
  - `@decaf-ts/decoration: ^1.0.1-0`
  - `@decaf-ts/decorator-validation: ^1.26.3-0`
  - `@decaf-ts/logging: ^1.0.1-0`
- Installed in this repository (`package.json` dependencies, `overrides` pins every one of them to
  `"$@decaf-ts/<name>"`, i.e. the root range):
  - `@decaf-ts/core` 1.1.0 (range `^1.0.0`)
  - `@decaf-ts/db-decorators` 1.0.0 (range `^1.0.0`)
  - `@decaf-ts/decoration` 1.0.0 (range `^1.0.0`)
  - `@decaf-ts/decorator-validation` 1.26.1 (range `^1.26.1`)
  - `@decaf-ts/logging` 1.0.0 (range `^1.0.0`)
  The caret ranges on `1.0.0` / `1.26.1` do not select the `1.0.1-0` / `1.26.3-*` prereleases, and
  the `overrides` mask `ui-decorators`' own dependency requirements. `npm ls` reports no invalid
  entries (the lockfile carries the same old resolutions).
- `../for-angular` resolved the same package against `core ^1.1.3-1`, `db-decorators ^1.0.3-0`,
  `decoration ^1.0.1-0`, `decorator-validation ^1.26.3-0`, `logging ^1.0.1-0`
  (`../for-angular/package.json:130-136`) and has those exact versions installed.

### Failure observed

- `npm run dev -- --host localhost --port 8111 --strictPort` -> Vite dependency optimization fails:
  `No matching export in "node_modules/@decaf-ts/decorator-validation/lib/esm/index.js" for import "BaseValidator"`
  (`node_modules/@decaf-ts/ui-decorators/lib/esm/ui/overrides.js:10`) and
  `No matching export in "node_modules/@decaf-ts/decoration/lib/esm/index.js" for import "DecoratorCategories"`
  (`node_modules/@decaf-ts/ui-decorators/lib/esm/overrides/ModelBuilderExtensions.js:12`).
- Jest: `NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/components/theme-parity.spec.ts`
  -> suite fails to run:
  `TypeError: Cannot read properties of undefined (reading 'prototype')` at
  `node_modules/@decaf-ts/ui-decorators/lib/cjs/ui/ui/overrides.js:19`, reached through
  `src/lib/utils/helpers.ts:14` -> `src/lib/i18n/Loader.ts:11` -> `tests/setup.ts:12`.
- `npx tsc --noEmit -p tsconfig.json` exits 0 (types resolve; only runtime exports are missing).

## Why nothing was done

- Part A (H1) needs the for-react demo running to verify the `ion-content` scroll fix in the
  browser; the demo cannot start.
- Part B is the source of the breakage: adopting the package requires the runtime exports of the
  newer `@decaf-ts/*` packages, which are not installed.
- Part C requires `test:all` and the browser comparison; Jest cannot load `src/lib`.
- Fixing it needs a dependency range change and a new install. The prompt forbids further installs
  and the repository rules forbid upgrading dependencies by hand; `node_modules/` is read-only.

## What the owner must do to unblock

Align the root dependency ranges with `@decaf-ts/ui-decorators@1.8.3-2` as `for-angular` did
(`@decaf-ts/core: ^1.1.3-1`, `@decaf-ts/db-decorators: ^1.0.3-0`,
`@decaf-ts/decoration: ^1.0.1-0`, `@decaf-ts/decorator-validation: ^1.26.3-0`,
`@decaf-ts/logging: ^1.0.1-0`, and the matching `peerDependencies` if any), then run
`npm run do-install` so `node_modules` and `package-lock.json` resolve the prereleases. After that
`test:all` and `npm run dev` should load again, and the Phase 2/Phase 4 work can start. The
uncommitted `package.json` / `package-lock.json` changes were left untouched (not committed: they
would commit a red tree).

## Files changed

- `workdocs/ai/specs/angular-parity/REPORT-phase2.md` (this report)

## Gates

| Gate | Result |
| --- | --- |
| `npx tsc --noEmit -p tsconfig.json` | exit 0 |
| `npm run test:all` (probe: `theme-parity.spec.ts`) | FAIL — suite cannot load `@decaf-ts/ui-decorators` (see Evidence); pre-existing from the uncommitted dependency bump |
| `npm run dev` (needed for H1/Phase 2 browser checks) | FAIL — Vite/esbuild missing exports (see Evidence) |

STATUS: BLOCKED - pre-existing @decaf-ts/ui-decorators 1.8.3-2 install is incompatible with the pinned @decaf-ts root dependencies (decoration 1.0.0, decorator-validation 1.26.1, core 1.1.0, db-decorators 1.0.0, logging 1.0.0); Jest and the demo cannot load the package and a further install is forbidden
