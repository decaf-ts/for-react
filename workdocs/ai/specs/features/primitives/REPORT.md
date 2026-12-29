# REPORT - R06 primitives

**Base commit:** d6053a362d217362765136c1fd831968c127cc1a

## Playbook

feature

## Throughput

- **Blocking first steps:** S1 (shared component unions and `useRgxSvg` with `RgxSvgDirective` removal) lands first
  because every component `theme.ts` and props import `src/lib/shared/types.ts` and the FA-2 probe moves to the hook;
  S2 (`DecafButton`) sets the component pattern every later component copies. S6 edits the shared barrels,
  `register-defaults.ts`, `package.json` and the skill on top of the branch tip (W3).
- **Independent workstreams:** S3 (icon and badge), S4 (spinner, loading, progress) and S5 (text, link, logo) touch
  disjoint folders and could run in parallel after S2, but the task page requires a single thread and no subagents, so
  the implementer runs the slices in order.
- **Shared mutable state:** `src/lib/shared/types.ts`, `src/lib/public-apis.ts`, `src/lib/components/index.ts`,
  `src/lib/hooks/index.ts`, `src/lib/directives/index.ts`, `src/lib/components/register-defaults.ts`, `package.json`,
  `tests/unit/surface.spec.ts`, `tests/unit/rendering.spec.tsx`, `tests/unit/engine/core/exports.spec.ts`,
  `tests/unit/components-behavior.spec.tsx` and `tests/unit/security-f3-url-allowlist.spec.tsx` are shared (W3) and
  are edited in the last commit of the row (S6) on top of the branch tip; no concurrent writer.
- **Smallest safe decomposition:** one implementer, six slices matching `checks.md` (S1 shared contract and
  `useRgxSvg`, S2 button, S3 icon and badge, S4 spinner/loading/progress, S5 text/link/logo, S6 skill, exports, peers
  and gates); each slice has its own specs and commit.

## Decision

Chosen lens: **P2 - at the boundary** for both shape choices (`evidence/PROPOSALS.md`). The shared component unions
live in a new `src/lib/shared/types.ts` (the W3-shared folder) and the components are function components with plain
props, callback outputs (`on` + name without `Event`), a React 19 `ref` prop handle on `DecafLoading`, and
`theme?: ThemeOverride<I<Name>Theme>` merged through `mergeTheme`. The change admits more than one valid shape, so
the proposals were written before judging. `useRgxSvg` had one obvious shape (the existing hook option/result
convention) and skipped the proposal.

DECISION FLAGGED FOR REVIEW: shared component unions in a new `src/lib/shared/types.ts` vs extending
`src/lib/engine/types.ts` — R01 owns the engine file and it is outside the row's allowed surface; `src/lib/shared/**`
is W3-shared and matches the for-angular shared vocabulary, though it creates a second `types.ts` beside the engine
one.

DECISION FLAGGED FOR REVIEW: `DecafLoading` uses `isOpen` + `onIsOpenChange` + callback outputs and a React 19 `ref`
prop exposing `DecafLoadingHandle` (`present`, `dismiss`, `willDismiss`, `didDismiss`), with Tailwind transition
classes and immediate unmount on close vs a declarative-only overlay or an Angular `animate.leave` DOM hold —
POLICY C9 forbids `forwardRef`, React has no native leave binding, and R09's spinner service needs the imperative
contract.

DECISION FLAGGED FOR REVIEW: `DecafLogo` resolves the brand paths from `window.ENV.logo` through `BrowserEnvKey`
(the pattern `RgxMenuService` uses) vs adding an Angular-style `DECAF_ENVIRONMENT` injection token/provider —
for-react has no such token and R02 established `window.ENV` as the environment source.

DECISION FLAGGED FOR REVIEW: `startIcon`/`endIcon` on `DecafButton` and `DecafBadge` go through
`sanitizeHtmlContent` (`safeHtml`) vs copying the for-angular `safeHtml` sanitizer bypass — POLICY S1 requires every
string that reaches `dangerouslySetInnerHTML` to pass `sanitizeHtmlContent`; inline icon markup is sanitized on both
branches.

DECISION FLAGGED FOR REVIEW: `workdocs/ai/skills/decaf-react-component/SKILL.md` is created by R06 although
`scopes.json` maps `workdocs/ai/skills/` to R00 (pending) vs deferring it to R00/R16 — the roadmap row R06 and AD-013
assign the skill to R06, written from the finished button, and later rows load it first.

## Complexity

- Score: 7
- Justification: nine React components with copied theme contracts and exhaustive union walks, one sanitizing SVG hook
  replacing a directive, shared palette unions, a new repository skill, one peer range change, sanitized HTML/URL
  sinks and WCAG 2.2 AA markup across 70 changed files and 55 checks; wide UI/accessibility/security surface with
  cross-row caller updates, but no data migration or engine rewrite.

## Regression test

required: the existing `tests/unit/surface.spec.ts`, `tests/unit/engine/core/exports.spec.ts`,
`tests/unit/rendering.spec.tsx`, `tests/unit/components-behavior.spec.tsx` and the five security specs
(`security-f2-html-sinks`, `security-f3-url-allowlist`, `barcode-sink-gate`, `fa1-empty-state-xss`,
`fa2-svg-sanitizer`) guard the root surface, the React peer range, the registered default tags, the legacy component
behaviours and the HTML/URL/SVG sanitizers this row modifies; the new `tests/unit/components/` and
`tests/unit/hooks/useRgxSvg.spec.tsx` specs guard the nine new component contracts, the theme parity with for-angular,
the theme overrides, `useRgxSvg` and the loading lifecycle; `npm run build:prod && npm run test:lib` and
`npm run build-storybook` guard the emitted package surface and the stories.

## Baseline gates

Recorded in `evidence/baseline-gates.md` at base commit `d6053a3`: `npm run lint` exit 0, `npx tsc --noEmit -p
tsconfig.json` exit 0, `npm run test:all` exit 0 (193 suites, 2735 tests, 76.398 s), `npm run build:prod` exit 0,
`npm run test:lib` exit 0 (`test:lib OK — 13 esm, 12 cjs and 50 declared targets verified`), `npm run test:circular`
exit 0, `check-program.mjs` exit 0 (`ok: 34 rows, 357 for-angular sources, 25 contracts`). No gate was red before the
change. No Graphify (`graphify-out/` absent) and no CodeGraph (`.codegraph/` absent) index exists in this checkout.

## Tokens

planner: not available
