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

## Implementer report - S4 to S6

Code index: no index (`graphify-out/` and `.codegraph/` absent) -> used the prompt's code map paths.

### What was built

- **S4 (`56b628e`)**: `src/lib/components/spinner/{DecafSpinner.tsx,theme.ts,README.md,DecafSpinner.stories.tsx}`,
  `src/lib/components/loading/{DecafLoading.tsx,theme.ts,README.md,DecafLoading.stories.tsx}`,
  `src/lib/components/progress/{DecafProgress.tsx,theme.ts,README.md,DecafProgress.stories.tsx}` and
  `tests/unit/components/{spinner,loading,progress}.spec.tsx`. `DecafLoading` keeps the door 4 props and callback
  outputs, exposes `DecafLoadingHandle` through a React 19 `ref` prop with `useImperativeHandle` (no `forwardRef`),
  binds Tailwind transition classes while `animated` is true and unmounts on close. `DecafSpinner` and
  `DecafProgress` follow the `enableDarkMode` dark palette class contract.
- **S5 (`f239e31`)**: `src/lib/text/{DecafText.tsx,theme.ts,README.md,DecafText.stories.tsx}`,
  `src/lib/link/{DecafLink.tsx,theme.ts,README.md,DecafLink.stories.tsx}`,
  `src/lib/components/utils/logo/{DecafLogo.tsx,theme.ts,README.md,DecafLogo.stories.tsx}` and
  `tests/unit/components/{text,link,logo}.spec.tsx`. `DecafLogo` resolves every image source from the prop, then
  `window.ENV.logo` through `BrowserEnvKey` for non-empty strings, then the built-in asset, and every source passes
  `safeImageSrc`; `DecafLink` composes `DecafButton` in `button` mode and passes `href` through `safeHref`.
- **S6 (`37ea26d`)**: `workdocs/ai/skills/decaf-react-component/SKILL.md`; `src/lib/components/index.ts` exports the
  nine `Decaf*` modules; `src/lib/components/register-defaults.ts` registers the nine `ngx-decaf-*` tags;
  `package.json` React peers changed to `>=19`; `tests/unit/components/theme-contract.spec.tsx` and
  `tests/unit/components/theme-parity.spec.ts`; `tests/unit/surface.spec.ts` (nine components, `useRgxSvg`, removed
  `RgxIcon`/`RgxSvgDirective`), `tests/unit/engine/core/exports.spec.ts` (`>=19`), `tests/unit/rendering.spec.tsx`
  (nine tags) and `tests/unit/security-f3-url-allowlist.spec.tsx` (`DecafLink` href and `DecafLogo` image probes).
- **Fix commit (`1b7a844`)**: explicit `.js` relative import specifiers on the existing theme and story files
  (build-scripts resolves extensionless imports only as `.ts` and fails on `.tsx`), and the refreshed
  `src/assets/core.css` emitted by `npm run build:prod` for the new utility classes.

### Slice commits

- S4: `56b628e` DECAF-895: feat(primitives): add DecafSpinner, DecafLoading and DecafProgress
- S5: `f239e31` DECAF-895: feat(primitives): add DecafText, DecafLink and DecafLogo
- S6: `37ea26d` DECAF-895: feat(primitives): add component skill, exports, registration and React 19 peers
- Fix: `1b7a844` DECAF-895: fix(primitives): add explicit import specifiers and refresh compiled styles

### Proofs run (verbatim results)

- Run shared (`useRgxSvg.spec.tsx`): `PASS` / `Tests: 7 passed, 7 total`.
- Run svg-probe (`fa2-svg-sanitizer.spec.tsx`): `PASS` / `Tests: 9 passed, 9 total`.
- Run button (`button.spec.tsx`): `PASS` / `Tests: 28 passed, 28 total`.
- Run icon (`icon.spec.tsx`): `PASS` / `Tests: 17 passed, 17 total`.
- Run badge (`badge.spec.tsx`): `PASS` / `Tests: 10 passed, 10 total`.
- Run spinner (`spinner.spec.tsx`): `PASS` / `Tests: 12 passed, 12 total` (C27-C31 names all pass).
- Run loading (`loading.spec.tsx`): `PASS` / `Tests: 17 passed, 17 total` (C32-C35 names all pass).
- Run progress (`progress.spec.tsx`): `PASS` / `Tests: 15 passed, 15 total` (C36-C39 names all pass).
- Run text (`text.spec.tsx`): `PASS` / `Tests: 5 passed, 5 total` (C40-C41 names all pass).
- Run link (`link.spec.tsx`): `PASS` / `Tests: 8 passed, 8 total` (C42-C44 names all pass).
- Run logo (`logo.spec.tsx`): `PASS` / `Tests: 16 passed, 16 total` (C45-C48 names all pass).
- Run contract (`theme-contract.spec.tsx`): `PASS` / `Tests: 8 passed, 8 total` (C1, C7, C8, C18, C49, C51 names all pass).
- Run parity (`theme-parity.spec.ts`): `PASS` / `Tests: 1 passed, 1 total` (C52 passes).
- Run security: `Test Suites: 4 passed, 4 total` / `Tests: 41 passed, 41 total` (1 s).
- Run legacy: `Test Suites: 4 passed, 4 total` / `Tests: 44 passed, 44 total` (2 s).
- `npm run lint`: exit 0 (5 s).
- `npx tsc --noEmit -p tsconfig.json`: exit 0 (4 s).
- `npm run test:all`: `Test Suites: 205 passed, 205 total` / `Tests: 2883 passed, 2883 total` (61.871 s; 62 s wall).
- `npm run build:prod`: exit 0 (15 s).
- `npm run test:lib`: `test:lib OK — 13 esm, 12 cjs and 50 declared targets verified` (2 s).
- `npm run test:circular`: `Congratulations, no circular dependency was found in your project.` (1 s).
- `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`: `ok: 34 rows, 357 for-angular sources, 25 contracts` (0 s).
- `npm run build-storybook`: `Storybook build completed successfully` (7 s).

### Deviations and flagged decisions

DECISION FLAGGED FOR REVIEW: `src/assets/core.css` refreshed by `npm run build:prod` for the new component
utility classes vs leaving the generated stylesheet untouched — the build script regenerates it and the bundled
`lib/styles.css` must carry the component utilities; it is outside the prompt's file list and committed in `1b7a844`.

DECISION FLAGGED FOR REVIEW: explicit `.js` relative import specifiers added to the S2-S5 `theme.ts` and
`*.stories.tsx` files in `1b7a844` vs leaving extensionless imports — `npm run build:prod` fails in the
build-scripts CJS specifier transformer (`Failed to resolve path ./DecafBadge`) because it resolves extensionless
imports only as `.ts`; the repository convention already uses explicit `.js` specifiers.

DECISION FLAGGED FOR REVIEW: `DecafLink` button mode passes the dark palette class through `DecafButton`'s
`className` prop so the rendered root carries `dcf-palette-dark` on a dark scheme exactly like the text/none
branches — the for-angular button mode ignores caller `className`, but AC 48 requires the link root to carry the
class.

DECISION FLAGGED FOR REVIEW: `DecafLoading` transition and translucent Tailwind classes live as local constants in
the component vs adding slots to `loadingTheme` — C52 theme parity deep-equals the 3-slot for-angular
`loadingTheme`, so transition/translucent classes stay in the component while `theme.ts` stays byte-identical to
the reference.

### Documented symbols

`DecafSpinner`, `DecafSpinnerProps`, `ISpinnerTheme`, `SpinnerName`, `SpinnerSize`, `spinnerLoadingKey`,
`spinnerTheme`, `DecafLoading`, `DecafLoadingHandle`, `DecafLoadingProps`, `ILoadingTheme`, `LoadingSpinnerName`,
`loadingTheme`, `DecafProgress`, `DecafProgressProps`, `IProgressTheme`, `IProgressPaletteEntry`,
`ProgressLabelPosition`, `ProgressSize`, `progressTheme`, `progressSizes`, `DecafText`, `DecafTextProps`,
`ITextTheme`, `TextColor`, `TextSize`, `TextTransform`, `textTheme`, `DecafLink`, `DecafLinkProps`, `ILinkTheme`,
`LinkColor`, `LinkMode`, `linkTheme`, `DecafLogo`, `DecafLogoProps`, `ILogoTheme`, `LogoDimension`, `logoTheme`,
`resolveRel` (link), `parsePaletteRule`, `matchesPaletteRule`, `createDeferred`, `environmentPath`,
`readEnvironmentLogo`, `resolveDimension`, and the new barrel/registration exports and repository skill.

### Frontend report (S4 to S6)

- **Reference Map** (every path opened in this run):
  - Target: `src/lib/components/spinner/DecafSpinner.tsx:1`, `src/lib/components/loading/DecafLoading.tsx:1`,
    `src/lib/components/progress/DecafProgress.tsx:1`, `src/lib/text/DecafText.tsx:1`,
    `src/lib/link/DecafLink.tsx:1`, `src/lib/components/utils/logo/DecafLogo.tsx:1`.
  - Analog: `../for-angular/src/lib/components/spinner/{theme.ts:1,spinner.component.ts:1,spinner.component.html:1,spinner.component.scss:1,spinner.component.spec.ts:1}`;
    `../for-angular/src/lib/components/loading/{theme.ts:1,loading.component.ts:1,loading.component.html:1,loading.component.scss:1,loading.component.spec.ts:1}`;
    `../for-angular/src/lib/components/progress/{theme.ts:1,progress.component.ts:1,progress.component.html:1,progress.component.scss:1,progress.component.spec.ts:1}`;
    `../for-angular/src/lib/text/{theme.ts:1,text.component.ts:1,text.component.html:1,text.component.spec.ts:1}`;
    `../for-angular/src/lib/link/{theme.ts:1,link.component.ts:1,link.component.html:1,link.component.spec.ts:1}`;
    `../for-angular/src/lib/components/utils/logo/{theme.ts:1,logo.component.ts:1,logo.component.html:1,logo.component.scss:1,logo.component.spec.ts:1}`;
    React pattern: `src/lib/components/button/DecafButton.tsx:1`, `src/lib/components/icon/DecafIcon.tsx:1`,
    `src/lib/components/badge/DecafBadge.tsx:1`, `tests/unit/components/button.spec.tsx:1`.
  - Kit primitives and helpers used: `useTranslate` `src/lib/services/RgxContext.tsx:161`, `useRgxServices`
    `src/lib/services/RgxContext.tsx:98`, `useRgxBase` `src/lib/hooks/useRgxBase.ts:74`, `mergeTheme`
    `src/lib/utils/helpers.ts:1005`, `ThemeOverride` `src/lib/utils/helpers.ts:35`, `expectThemeOverrideRendered`
    `src/lib/shared/theme-testing.ts:65`, `safeHref` `src/lib/pipes/safe-html.tsx:152`, `safeImageSrc`
    `src/lib/pipes/safe-html.tsx:168`, `ReactEngineKeys.DARK_PALETTE_CLASS` `src/lib/engine/constants.ts:26`,
    `BrowserEnvKey` pattern `src/lib/services/RgxMenuService.ts:202`, shared unions
    `src/lib/shared/types.ts:1`, `DecafSpinner` composed by `DecafLoading`, `DecafButton` composed by `DecafLink`.
  - Styles and tokens inherited: `.storybook/main.ts:10-16` (stories glob and `/assets` static dir),
    `.storybook/preview.ts:12-31` (dark toolbar toggling `dcf-palette-dark`), the copied for-angular class maps
    and `src/assets/core.css` regenerated by the build.
  - Repository rules applied: `AGENTS.md`, `POLICY.md`, the for-angular reference skills
    `decaf-angular-component`, `decaf-angular-testing`, `decaf-angular-storybook`, `decaf-code-smells`, and the
    new `workdocs/ai/skills/decaf-react-component/SKILL.md`.
  - Gaps: no React component in the new pattern existed before S2; the for-angular `loading.component.scss`
    animations became Tailwind transition classes and `loading.component.html`'s `animate.enter/leave` bindings
    became conditional utilities on unmount.
- **Deviations from the analog**: React renders the native controls directly (no host delegation); Angular
  `animate.enter`/`animate.leave` processed by `@angular/animations` is replaced by Tailwind transition classes
  bound while `animated` is true and immediate unmount on close (door 4); `DecafLoading` exposes its imperative API
  through the React 19 `ref` prop (`useImperativeHandle`) instead of a component class; `DecafLink` passes the dark
  palette class to `DecafButton` in button mode; `DecafLogo` reads `window.ENV.logo` through `BrowserEnvKey`
  instead of the Angular `DECAF_ENVIRONMENT` token, and every source passes `safeImageSrc` with the built-in asset
  fallback; `DecafText`/`DecafProgress`/`DecafSpinner` toggle `dcf-palette-dark` on their root element rather than a
  host element.
- **Quality checklist**: decoration `verified` (theme class strings copied byte for byte from the analog and
  proven by `theme-parity.spec.ts`; no added decoration); states `verified` (spinner designs/sizes/paused, loading
  open/closed/backdrop/translucent/animated/keyboard, progress determinate/indeterminate/gradient/palette/sizes,
  text colors/sizes/transforms, link modes/disabled, logo collapsed/expanded/dimensions); accessibility `verified`
  in specs (status roles, `aria-live`, `aria-busy`, progressbar min/max/now/valuetext, `aria-labelledby` message
  id, traps excluded from the focusable-hidden set, sr-only translated announcements, keyboard Enter/Space
  backdrop dismissal, Enter-blocked disabled link, visibility-based single accessible logo image, alt fallbacks);
  axe audit `not checked`; visual check `verified` via the static Storybook build served locally: 162 visits
  covering all 72 non-docs primitive stories in light and dark at 1280 px plus the nine default stories in light
  and dark at 375 px, with no page errors and the dark palette class matching the scheme (the nine Dark mode
  stories intentionally force dark in both schemes). The `storybook dev` server on port 6006 crashed in its preview
  runtime (`TypeError: Cannot read properties of undefined (reading 'env')`), so the check ran against the
  `storybook-static` build; servers stopped by PID; screenshots not committed.
- **BEFORE**: none (new components). **AFTER**: no screenshots committed (POLICY).
- **Kit findings worth a ticket**: none.

### Status

S4 to S6 implemented, committed and verified. The row's checks and gates are green.

## Tokens

planner: not available
implementer: not available (harness exposes no token counters)

## Fix round 1 - F1 demo entry imports the deleted icon stylesheet

- Fix commit: `f530a29` DECAF-895: fix(primitives): drop deleted icon stylesheet import from demo entry
- Change: removed `import "../src/lib/components/icon/icon.component.css";` from `demo/main.tsx:13`, the only
  remaining reference in `demo/` to a file this row deleted (`icon.component.css`, `RgxIcon`, `RgxSvgDirective` grep
  clean; every other `../src/*.css` import in `demo/` resolves).
- DECISION FLAGGED FOR REVIEW: `demo/main.tsx` edited outside the prompt's `## Files to change` list vs leaving the
  demo build broken — S3 deleted `src/lib/components/icon/icon.component.css` (AC 19) and the demo entry imported it;
  the icon styling now lives in the `DecafIcon` theme classes.
- Proofs at head `f530a29`:
  - `npx vite build`: exit 0 (`✓ built in 19.23s`; the only warnings are existing chunk-size and dynamic-import
    notices).
  - `npx tsc --noEmit -p tsconfig.demo.json`: exit 0 (`TypeScript: No errors found`).
  - `npm run lint`: exit 0.
  - `npx tsc --noEmit -p tsconfig.json`: exit 0 (`TypeScript: No errors found`).
