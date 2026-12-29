# REPORT - R05 styling-foundation

**Base commit:** 5c5a704ac9ddc3ae2f2804eb5f4a14637ddff952

## Playbook

feature

## Throughput

- **Blocking first steps:** the dependency edit and `npm run do-install` land first because Tailwind, Sass, Storybook,
  Ionic 9.1 and React Router 7 are not installed at baseline; every later slice compiles or imports them. The copied
  theme sources (S1) also block the Tailwind/compiled outputs (S2) and Storybook (S3).
- **Independent workstreams:** the drift script, sprite script, Ionic helper and theme-testing helper touch disjoint
  files; the task page requires a single thread and no subagents, so the implementer runs the slices in order.
- **Shared mutable state:** `package.json`, `package-lock.json`, `src/lib/public-apis.ts`, `scripts/test-lib.mjs`,
  `scripts/bundle-styles.mjs` and `workdocs/ai/specs/features/for-react-new-pattern-program/inventory.md` are shared
  (W3) and are edited in the last commit of the row on top of the branch tip; no concurrent writer.
- **Smallest safe decomposition:** one implementer, four slices matching `checks.md` (S1 dependency contract, copied
  theme sources and sprite; S2 Tailwind theme, dark variant and compiled styles; S3 Ionic base and theme-override
  helper; S4 Storybook, packaging, compatibility and gates), each with its own spec files and commits.

## Decision

Chosen lens: **P1 - copied sources plus a two-stage compile** (`evidence/PROPOSALS.md`). P2 (React-native translation
without copied SCSS) loses because AD-006 requires the themes and tokens copied from for-angular and the roadmap asks
for the drift script; P3 (publish sources and let consumers compile) loses because the roadmap asks for a compiled
`styles.css` and consumers must not need Tailwind or Sass. The change admits more than one valid shape, so the
proposals were written before judging.

DECISION FLAGGED FOR REVIEW: `lib/styles.css` keeps the existing legacy `src/lib/**/*.css` sheets after the compiled
Tailwind core and compiled theme/Ionic overrides vs replacing `lib/styles.css` with compiled Tailwind only — W5 keeps
the legacy components styled and the branch green until each component row deletes its own CSS; the export path and
its additive layers stay compatible.

DECISION FLAGGED FOR REVIEW: the library Tailwind entry is `src/tailwind.lib.css` (for-react `src` root) vs the
for-angular path `src/lib/tailwind.lib.css` — `src/lib/tailwind.lib.css` is outside the R05 `scopes.json` target while
`src/tailwind*` is inside it; the `@source "./lib/**/*.{ts,tsx}"` scan still covers the library sources.

DECISION FLAGGED FOR REVIEW: `src/assets/icons-sprites.svg` is copied to `lib/assets/icons-sprites.svg` by
`scripts/bundle-styles.mjs` and `package.json` gains `"./assets/*": "./lib/assets/*"` vs leaving the sprite only in
`src/assets` for Storybook — consumers need one shipped path for `assets/icons-sprites.svg`, matching the existing
`./styles.css` -> `./lib/styles.css` convention.

DECISION FLAGGED FOR REVIEW: `setupDecafIonic(config?: IonicConfig): void` wraps Ionic React's `setupIonicReact(config)`
and is exported from the root vs re-exporting `setupIonicReact` directly — the wrapper gives the library one documented
boot call, stays side-effect free at import time (C9/I6), and Storybook/later rows call it.

DECISION FLAGGED FOR REVIEW: `expectThemeOverrideRendered` takes `{ theme, rerender, container? }` and throws plain
errors vs porting the Angular `ComponentFixture`/`setInput` helper or importing a test runner — React has no fixture
signal API and the helper ships inside `src/lib/shared`, where importing `jest`/`vitest` or React would leak a test
dependency into the published build.

DECISION FLAGGED FOR REVIEW: Storybook ships a minimal `.storybook/stories/theme.stories.tsx` smoke story instead of
deferring Storybook to R06 — Storybook needs at least one story to prove the builder, Tailwind Vite plugin and
light/dark toolbar; R06 adds the first component story and one-story-per-component coverage (AD-008).

## Complexity

- Score: 6
- Justification: dependency and peer contract change plus install, four copied theme sources with a drift script,
  two Tailwind entries and a two-stage Sass/Tailwind compile into a consumer stylesheet, icons sprite generation and
  packaging, an Ionic boot helper, a React theme-testing helper and Storybook foundation across ~30 files and build
  scripts; cross-cutting build/packaging risk without runtime component logic.

## Regression test

required: the new `tests/unit/styling/` specs guard the peer/dependency contract, drift script, sprite output,
Tailwind dark-variant compile, compiled `core.css`/`ionic.css`, styles bundle ordering, `setupDecafIonic`, the theme
override helper and Storybook configuration; the existing `tests/unit/surface.spec.ts`,
`tests/unit/engine/core/exports.spec.ts`, `tests/unit/services.spec.ts` and `tests/integration/*-packaging.spec.ts`
guard the package exports and entry stylesheet bundles this row extends; `npm run build:prod && npm run test:lib`
guards the emitted `lib/styles.css` and `lib/assets/icons-sprites.svg`.

## Baseline gates

Recorded in `evidence/baseline-gates.md` at base commit `5c5a704`: `npm run lint` exit 0, `npx tsc --noEmit -p
tsconfig.json` exit 0, `npm run test:all` exit 0 (185 suites, 2707 tests, 52.774 s), `npm run build:prod` exit 0,
`npm run test:lib` exit 0 (`test:lib OK — 13 esm, 12 cjs and 50 declared targets verified`), `npm run test:circular`
exit 0, `check-program.mjs` exit 0 (`ok: 34 rows, 357 for-angular sources, 25 contracts`). No gate was red before the
change. No Graphify (`graphify-out/` absent) and no CodeGraph (`.codegraph/` absent) index exists in this checkout.

## Tokens

planner: not available
implementer: not available
