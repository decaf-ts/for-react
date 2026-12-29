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

## Implementer report - S1 to S3

Code index: no index (`graphify-out/` and `.codegraph/` absent) -> used the prompt's code map paths.

### What was built

- **S1 (`5fb70c9`)**: `src/lib/shared/types.ts` (`ElementColor`, `ElementFill`, `ElementShape`,
  `ElementSize`, `HTMLFormTarget`, `ILoadingEventDetail`); `src/lib/hooks/useRgxSvg.ts` (`IRgxSvgOptions`,
  `IRgxSvg`, `useRgxSvg`, local `.svg` allowlist, stale-result rejection, SSR-safe); `RgxSvgDirective` deleted and
  dropped from the directives barrel; `tests/unit/hooks/useRgxSvg.spec.tsx`; FA-2 probe moved to `useRgxSvg`;
  `RgxSvgDirective` block removed from `tests/unit/components-behavior.spec.tsx`; shared types re-exported from
  `src/lib/public-apis.ts` and `useRgxSvg` from `src/lib/hooks/index.ts`.
- **S2 (`e0ef77f`)**: `src/lib/components/button/{DecafButton.tsx,theme.ts,README.md,DecafButton.stories.tsx}`
  and `tests/unit/components/button.spec.tsx`. `theme.ts` class strings copied byte for byte from for-angular
  `src/lib/components/button/theme.ts` at `dade7939` (doc `@link` names renamed to `DecafButton`). Every for-angular
  `button.component.spec.ts` case that applies was ported. Angular-only cases excluded: host-click delegation
  (`@HostListener`), writable model `disabled.set(...)` (React props are controlled),
  `TestBed.setInput` mechanics, `TranslateModule` setup; the dark contrast file test was ported against the
  for-react `src/assets/theme/variables.scss` and `src/assets/core.css`.
- **S3 (`5a358f5`)**: `src/lib/components/icon/{DecafIcon.tsx,theme.ts,README.md,DecafIcon.stories.tsx}` and
  `src/lib/components/badge/{DecafBadge.tsx,theme.ts,README.md,DecafBadge.stories.tsx}`;
  `RgxIcon.tsx` and `icon.component.css` deleted; `RgxEmptyState`, `RgxListItem` (row actions now pass translated
  `ariaLabel`) and `demo/components/ProductItem.tsx` moved to `DecafIcon`; `components/index.ts`,
  `register-defaults.ts` and `tests/unit/surface.spec.ts` swapped `RgxIcon` -> `DecafIcon`;
  `tests/unit/components/{icon,badge}.spec.tsx`; `RgxIcon` block removed from
  `tests/unit/components-behavior.spec.tsx`; `tests/unit/security-f3-url-allowlist.spec.tsx` replaced the
  `RgxIcon` image block with the `DecafButton` href allowlist probe.

### Slice commits

- S1: `5fb70c9` DECAF-895: feat(primitives): add shared types and useRgxSvg, remove RgxSvgDirective
- S2: `e0ef77f` DECAF-895: feat(primitives): add DecafButton component pattern
- S3: `5a358f5` DECAF-895: feat(primitives): replace RgxIcon with DecafIcon and add DecafBadge
- lint fix: `8c4df8e` DECAF-895: style(primitives): drop unused test import

### Proofs run (verbatim results)

- Run shared (`useRgxSvg.spec.tsx`): 7 passed; all C2-C6 proof names pass, including
  `returns a ref callback and markup and is exported from the package root`,
  `renders on the server without window`, `loads a local svg through the media service and exposes the sanitized markup`,
  `resolves the element src attribute when no path is given`,
  `rejects empty remote protocol-relative traversal and backslash paths without loading`,
  `strips executable markup from a fetched svg and exposes only sanitized markup`,
  `ignores a late load result after unmount or a path change`.
- Run svg-probe (`fa2-svg-sanitizer.spec.tsx`): 9 passed, including `loadSvg still injects a benign same-origin SVG`
  and `useRgxSvg applies the same rejection through loadSvg`.
- Run button (`button.spec.tsx`): 28 passed; all C9-C17 names pass.
- Run icon (`icon.spec.tsx`): 17 passed; all C19-C23 names pass.
- Run badge (`badge.spec.tsx`): 10 passed; all C24-C26 names pass.
- Run security: `Test Suites: 4 passed, 4 total` / `Tests: 31 passed, 31 total`
  (`security-f2-html-sinks`, `security-f3-url-allowlist`, `barcode-sink-gate`, `fa1-empty-state-xss`).
- Run legacy: `Test Suites: 4 passed, 4 total` / `Tests: 43 passed, 43 total`
  (`surface`, `engine/core/exports`, `rendering`, `components-behavior`).
- `npm run lint`: exit 0.
- `npx tsc --noEmit -p tsconfig.json`: exit 0.

### Deviations and flagged decisions

DECISION FLAGGED FOR REVIEW: W3 barrels `src/lib/hooks/index.ts` and `src/lib/public-apis.ts` edited in S1 (not
S6) vs S6-only W3 edits — the S1 proof C2 asserts `useRgxSvg` on the package root, so the export had to land with
the slice.

DECISION FLAGGED FOR REVIEW: W3 files `src/lib/components/index.ts`, `src/lib/components/register-defaults.ts` and
`tests/unit/surface.spec.ts` edited in S3 (RgxIcon -> DecafIcon swap only) vs S6-only W3 edits — deleting
`RgxIcon.tsx` in S3 breaks tsc and the surface spec unless the barrel, registration and surface list move in the
same commit; S6 still adds the remaining eight primitives and the nine tagged registrations.

DECISION FLAGGED FOR REVIEW: `tests/unit/security-f3-url-allowlist.spec.tsx` gets the `DecafButton` probe in S3;
the `DecafLink` and `DecafLogo` probes are carried to S5 because those components do not exist yet.

DECISION FLAGGED FOR REVIEW: `DecafIcon` unparsable size string falls back to 24 (AC22) vs for-angular returning
the raw string — followed the plan criteria.

DECISION FLAGGED FOR REVIEW: `DecafIcon` renders one `stroke={resolvedColor}` binding (no static
`stroke="currentColor"`) because JSX rejects duplicate attributes; the attribute is absent when no color/fill is
active, matching the for-angular null binding.

### Reference Map

- Target: `src/lib/components/button/DecafButton.tsx:1`, `src/lib/components/icon/DecafIcon.tsx:1`,
  `src/lib/components/badge/DecafBadge.tsx:1`, `src/lib/hooks/useRgxSvg.ts:1`.
- Analog: `../for-angular/src/lib/components/button/theme.ts:112`, `button.component.ts:288`,
  `button.component.html:1`, `button.component.spec.ts:32`; `../for-angular/src/lib/components/icon/theme.ts:77`,
  `icon.component.ts:53`, `icon.component.html:1`; `../for-angular/src/lib/components/badge/theme.ts:69`,
  `badge.component.ts:68`, `badge.component.html:1`; `../for-angular/src/lib/directives/svg/svg.directive.ts:16`;
  `../for-angular/src/lib/shared/types.ts:72,156,264,388`.
- Kit primitives and shared helpers: `mergeTheme` `src/lib/utils/helpers.ts:1005`, `ThemeOverride`
  `src/lib/utils/helpers.ts:35`, `expectThemeOverrideRendered` `src/lib/shared/theme-testing.ts:65`,
  `safeHtml`/`safeHref`/`sanitizeHtmlContent` `src/lib/pipes/safe-html.tsx:37,152,284`, `useTranslate`
  `src/lib/services/RgxContext.tsx:161`, `RgxMediaService.loadSvg` `src/lib/services/RgxMediaService.ts:695`,
  `ReactEngineKeys.DARK_PALETTE_CLASS` `src/lib/engine/constants.ts:26`, `RgxComponentRegistry`
  `src/lib/engine/ComponentRegistry.ts:42`, `BrowserEnvKey` pattern `src/lib/services/RgxMenuService.ts:202`.
- Styles and tokens inherited: `src/tailwind.css:1` (`@custom-variant dark` on `.dcf-palette-dark`),
  `src/assets/theme/variables.scss:22`, `src/assets/core.css:2`; `.storybook/main.ts:10`, `.storybook/preview.ts:12`.
- Repository rules applied: `AGENTS.md`, `POLICY.md`, `../for-angular/workdocs/ai/skills/decaf-angular-component/SKILL.md`,
  `decaf-angular-testing/SKILL.md`, `decaf-angular-storybook/SKILL.md`, `decaf-code-smells/SKILL.md`.
- Gaps: no React component existed in the new pattern before; S4-S6 components and the repository skill are pending.

### Frontend report

- Deviations from the analog: no host-click delegation (React renders the native control directly); no `handlers`/
  `events` model props (node handle owns them); inline icon markup passes `sanitizeHtmlContent` on both branches
  (POLICY S1) instead of the for-angular `safeHtml` bypass; badge renders one `<span>` with `className` appended
  (no outer `div` wrapper); `DecafIcon` keeps `stroke={resolvedColor}` without a static currentColor attribute.
- Quality checklist: decoration `verified` (no reflex decoration; class strings copied from the analog);
  states `verified` (disabled, pressed, icon/button, fill/shape/color states in specs and stories); accessibility
  `verified` in specs (roles, aria-label precedence, aria state forwarding, disabled anchor tabindex, focus ring
  tokens, decorative `aria-hidden`/labelled `role="img"`, sanitized icons); axe audit `not checked`; visual check
  `not visually verified` - Storybook not opened in this run (S4-S6 not built yet); stories to check:
  `Primitives/Button/{Default,Fills,Colors,Sizes,Shapes,States,PressedStates,IconsAndLinks,InvalidTypeInsideForm,DarkMode}`,
  `Primitives/Icon/{Default,Fills,Colors,Sizes,Shapes,States,DarkMode}`,
  `Primitives/Badge/{Default,Fills,Colors,Sizes,Shapes,States,DarkMode}` in light and dark at 375 px and 1280 px.
- BEFORE: none (new components). AFTER screenshots: not taken (visual check deferred; screenshots are not committed).
- Kit findings worth a ticket: none.

### Status

S1 to S3 implemented, committed and verified. S4 to S6 remain.

## Tokens

planner: not available
implementer: not available
