# REPORT - R07 surfaces

**Base commit:** 96f1ca3b7c012d833036daf6d7c3f6941dd94979

## Playbook

feature

## Throughput

- **Blocking first steps:** S1 must land first because every card, container and alert theme/props type imports the
  extended `src/lib/shared/types.ts` vocabulary (W3 shared, edited early for that reason) and the card/alert specs read
  the copied `theme.ts` constants; S6 is the last commit and carries the W3 shared edits (barrels, registration,
  `scripts/bundle-styles.mjs`, `surface.spec.ts`, `rendering.spec.tsx`) on top of the branch tip.
- **Independent workstreams:** after S1, S2 (card and companions), S3 (alert), S4 (empty state) and S5 (image family)
  touch disjoint folders and could run in parallel, but the task page requires a single thread and no subagents, so the
  implementer runs the slices in order.
- **Shared mutable state:** `src/lib/shared/types.ts`, `src/lib/components/index.ts`,
  `src/lib/components/register-defaults.ts`, `scripts/bundle-styles.mjs`, `tests/unit/surface.spec.ts`,
  `tests/unit/rendering.spec.tsx`, `tests/unit/components.spec.tsx`,
  `tests/unit/components/theme-contract.spec.tsx`, `tests/unit/security-f2-html-sinks.spec.tsx`,
  `tests/unit/security-f3-url-allowlist.spec.tsx`, `tests/integration/fa1-empty-state-xss.spec.tsx` and the caller
  files `src/lib/components/layout/RgxLayout.tsx`, `src/lib/components/stepped-form/RgxSteppedForm.tsx`,
  `src/lib/components/list/RgxList.tsx`, `src/lib/components/table/RgxTable.tsx` and the demo pages; one writer, S6
  serialises the deletions and caller migration.
- **Smallest safe decomposition:** one implementer, six slices matching `checks.md` (S1 shared types, assets and
  container; S2 card and companions; S3 alert; S4 empty state; S5 image family; S6 removals, callers, registration,
  security specs, contract/parity specs and gates).

## Decision

Chosen lens: **P2 - at the boundary** for all three shape choices (`evidence/PROPOSALS.md`). The shared surface
vocabulary extends the W3-shared `src/lib/shared/types.ts`; card internal navigation and the empty-state string link
go through `useRgxBase().router` (`RgxRouterService`); the for-angular container/alert utility rules and the six grid
assets live beside their components and ship through the existing bundle script. The change admitted more than one
valid shape, so the proposals were written and judged before the criteria were written.

- A-P1 (local types per component) lost: duplicates the for-angular shared vocabulary and pushes R09/R14 to import
  from a component folder; A-P3 (separate `surface.types.ts`) lost: splits six related types with no consumer gain.
- B-P1 (native anchors only) lost: drops the SPA navigation contract and the `navigationDirection` state; B-P3
  (React Router hooks) lost: pulls R15's route integration into R07 and breaks standalone rendering without a Router
  provider.
- C-P1 (Tailwind-only utilities) lost: the byte-for-byte `dcf-container*`/`dcf-alert-*` class strings and the
  overridable theme slots become inert; C-P3 (R05 compiled entries) lost: edits R05-owned generated and
  drift-checked files for no consumer benefit.

DECISION FLAGGED FOR REVIEW: extending the W3-shared `src/lib/shared/types.ts` in S1 (not the last commit) vs
deferring the edit to S6 - every R07 `theme.ts`/props imports the new unions and the component slices cannot compile
without them; R06 recorded the same forced early W3 edit.

DECISION FLAGGED FOR REVIEW: card internal hrefs and the empty-state string `buttonLink` navigate through
`useRgxBase().router` (`RgxRouterService` History API) vs React Router `useNavigate` hooks - R15 owns the
`IonReactRouter`/`toReactRoutes` integration, `useNavigate` throws outside a Router context and breaks standalone
stories/specs, and R02 established `RgxRouterService` as the React router service.

DECISION FLAGGED FOR REVIEW: `src/lib/components/container/container.css` and
`src/lib/components/alert/alert.css` as component-owned plain CSS (imported by their stories, bundled by
`scripts/bundle-styles.mjs`) vs expressing the rules as Tailwind arbitrary classes or adding them to R05's compiled
`src/assets/core.css` - POLICY C2 requires the for-angular class strings byte for byte and the theme slots stay
overridable; R05's compiled/drift-checked files are outside the row's surface.

DECISION FLAGGED FOR REVIEW: copying `src/assets/images/grid-image/image-0{1..6}.svg` into `src/assets/` and
extending `scripts/bundle-styles.mjs` to emit them under `lib/assets/images/grid-image/` vs leaving the fixed demo
components pointing at missing assets - the for-angular fixed image components and stories hard-code
`/assets/images/grid-image/image-0N.svg` and the `./assets/*` package export expects them under `lib/assets/`.

DECISION FLAGGED FOR REVIEW: card `target="_blank"` merges `noopener noreferrer` (like `DecafButton`/`DecafLink`) and
a disabled anchor sets `tabindex="-1"` (like `DecafButton`) vs copying the for-angular card template verbatim - POLICY
C8 and the React kit security/accessibility floor; the card's URLs still pass `safeHref`/`safeImageSrc` per POLICY S1.

DECISION FLAGGED FOR REVIEW: `DecafAlert` implements the for-angular enter/leave animation with a local leaving
state, `animationend` and a 200 ms fallback, keeping both `alertTheme.animation` slots rendered vs unmounting
immediately like R06 `DecafLoading` - the alert theme carries the `animation.enter`/`animation.leave` slots and the
keyframes are ported in `alert.css`; the state keeps C11's theme-slot walk meaningful.

DECISION FLAGGED FOR REVIEW: `DecafEmptyState` renders the `IonSpinner` from `@ionic/react` only while `refreshing`
(and keeps its status region mounted) vs using the first-party `DecafSpinner` - POLICY I3 and AD-014 assign the
`ion-spinner` element to the R07 empty state; the for-angular template renders `<ion-spinner color="primary"
name="circular">`.

DECISION FLAGGED FOR REVIEW: `dcf-color-<color>` classes on the empty-state title/subtitle are kept verbatim from
for-angular although the compiled React theme defines no such class vs mapping to Tailwind text color utilities - the
class contract is copied byte for byte (C2) and the mapping is a behaviour decision for a later row if any.

## Complexity

- Score: 8
- Justification: thirteen React components with copied theme contracts, three legacy component removals with caller
  migration across shared files, two ported utility sheets, six copied assets, one packaging script edit, 5 one-way
  doors, 52 checks and about 95 changed files; wide UI/accessibility/security surface with cross-row caller updates,
  but no data migration or engine rewrite.

## Regression test

required: the existing `tests/unit/surface.spec.ts`, `tests/unit/rendering.spec.tsx`,
`tests/unit/components.spec.tsx`, `tests/unit/components-behavior.spec.tsx`,
`tests/unit/components/theme-contract.spec.tsx`, `tests/unit/engine/contract/*` and the five security specs
(`security-f2-html-sinks`, `security-f3-url-allowlist`, `barcode-sink-gate`, `fa1-empty-state-xss`,
`fa2-svg-sanitizer`) guard the root surface, the registered tags, the layout/stepped-form/list/table behavior, the R06
component pattern and the HTML/URL/SVG sanitizers this row changes; the new `tests/unit/components/` specs, the
`surfaces-contract.spec.tsx` and `surfaces-theme-parity.spec.ts` guard the thirteen new component contracts, the
theme parity with for-angular, the theme overrides, the shared surface types, the removals and the copied assets;
`npm run build:prod && npm run test:lib` and `npm run build-storybook` guard the emitted package surface, the copied
assets and the stories.

## Baseline gates

Recorded in `evidence/baseline-gates.md` at base commit `96f1ca3`: `npm run lint` exit 0, `npx tsc --noEmit -p
tsconfig.json` exit 0, `npm run test:all` exit 0 (205 suites, 2883 tests, 58.613 s), `npm run build:prod` exit 0,
`npm run test:lib` exit 0 (`test:lib OK — 13 esm, 12 cjs and 50 declared targets verified`), `npm run test:circular`
exit 0, `check-program.mjs` exit 0 (`ok: 34 rows, 357 for-angular sources, 25 contracts`). No gate was red before the
change. No Graphify (`graphify-out/` absent) and no CodeGraph (`.codegraph/` absent) index exists in this checkout.

## Tokens

planner: not available
implementer: not available (harness exposes no token counters)

## Implementation report - S1 to S3 (partial run)

**Code index:** no index - use the paths below (no `graphify-out/` and no `.codegraph/` exist in this checkout;
CodeGraph answered not indexed through the prompt's `## Code map`).

**Scope of this run:** S1, S2 and S3 only. S4 (empty state), S5 (image family) and S6 (removals, callers,
registration, security, contract/parity and gates) remain for the next run.

**Slice commits (branch `DECAF-895_newForReact`, in place):**

| Slice | Commit | Summary |
| --- | --- | --- |
| S1 | `70cd73a` | `DECAF-895: feat(surfaces): add shared surface types, grid assets and DecafContainer` |
| S2 | `8e60c83` | `DECAF-895: feat(surfaces): add DecafCard and its four companions` |
| S3 | `3ec1b0e` | `DECAF-895: feat(surfaces): add DecafAlert` |

### What was built

- **S1** - `src/lib/shared/types.ts` extended with `ElementBoxShadow`, `FlexPosition`, `ToastLayout`,
  `ToastColor`, `IToastButton`, `IToastEventDetail` (Landing door 1). Six grid assets copied byte for byte from
  `../for-angular/src/assets/images/grid-image/` at `dade7939` (sha256 verified identical). New
  `src/lib/components/container/{DecafContainer.tsx,theme.ts,container.css,README.md,DecafContainer.stories.tsx}`
  and `tests/unit/components/container.spec.tsx`. `container.css` ports `container.component.scss` with literal
  `640px`/`992px` media queries and no `:root` palette; the story imports it.
- **S2** - `src/lib/components/card/` with `DecafCard.tsx`, `DecafCardTitle.tsx`, `DecafCardSubtitle.tsx`,
  `DecafCardDescription.tsx`, `DecafCardMeta.tsx`, `theme.ts` (all five theme constants copied byte for byte from
  `card/theme.ts`), `README.md` and one `Decaf<Name>.stories.tsx` per component; specs
  `tests/unit/components/{card,card-title,card-subtitle,card-description,card-meta}.spec.tsx`. `DecafCard` mirrors
  the for-angular getters (`elementClass`, `contentClasses`, `titleClasses`, `descriptionClasses`,
  `dividerClasses`, `hasBorder`, `showDivider`), routes `href` through `safeHref`, `image` through `safeImageSrc`,
  internal routes through `useRgxBase().router.navigate(href, undefined, { state: { navigationDirection } })`,
  hardens `target="_blank"` rel with `noopener noreferrer`, accepts the React 19 `ref` prop on the root, and
  `DecafCardDescription` sanitizes every content item with `sanitizeHtmlContent`. The card spec includes the
  engine-materialized `ngx-decaf-card` node cases through `useRenderTree`/`RgxNodeView`.
- **S3** - `src/lib/components/alert/` with `DecafAlert.tsx`, `theme.ts` (byte-for-byte copy including
  `ALERT_ASSERTIVE_COLORS`), `alert.css` (ported keyframes with a `prefers-reduced-motion: reduce` guard),
  `README.md` and `DecafAlert.stories.tsx` (imports `alert.css`); `tests/unit/components/alert.spec.tsx`.
  `DecafAlert` composes `DecafButton` and `DecafIcon`, implements the local shown/leaving/hidden state with
  `animationend` and the 200 ms fallback, translates header/message, assigns role `alert` for `danger`/`warning`,
  and includes the engine-materialized alert cases.

### Deviations from the analog and flagged decisions

- No new scope/API decision: every behavior follows the approved plan `## Decision` and Landing doors 1-4.
- Implementation detail (flagged): `DecafCardTitle` types `ariaLevel` as `string` like the for-angular input and
  coerces it to a number for React's `aria-level` attribute (invalid values omit the attribute), so the rendered
  attribute for numeric strings is identical (`aria-level="1"`/`"2"`).
- Implementation detail (flagged): `visible={false}` hides the alert immediately (AC 29), while the close
  action and action buttons run the leave sequence when `animated` is true (door 4, AC 35). `onClose` and
  `onVisibleChange(false)` emit immediately on the close action.
- No file outside the `## Files to change` list was created or edited in S1-S3.

### Proofs run in this run (verbatim results)

| Proof | Command | Result |
| --- | --- | --- |
| Run container | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/container.spec.tsx` | `PASS tests/unit/components/container.spec.tsx`; `Test Suites: 1 passed, 1 total`; `Tests: 12 passed, 12 total` |
| Run card | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/card.spec.tsx` | `PASS tests/unit/components/card.spec.tsx`; `Test Suites: 1 passed, 1 total`; `Tests: 36 passed, 36 total` |
| Run card-title | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/card-title.spec.tsx` | `PASS`; 5 passed |
| Run card-subtitle | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/card-subtitle.spec.tsx` | `PASS`; 2 passed |
| Run card-description | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/card-description.spec.tsx` | `PASS`; 12 passed |
| Run card-meta | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/card-meta.spec.tsx` | `PASS`; 2 passed |
| Run alert | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/alert.spec.tsx` | `PASS`; `Tests: 31 passed, 31 total` |
| Combined S1-S3 specs | the seven spec files above in one Jest run | `Test Suites: 7 passed, 7 total`; `Tests: 100 passed, 100 total`; `Time: 1.366 s, estimated 2 s` |
| Type-check | `npx tsc --noEmit -p tsconfig.json` | exit 0, no output (4.2 s) |
| Lint | `npm run lint` | exit 0, `eslint .` clean (4.6 s) |

Not run in this run (belong to S6 per `checks.md`; C1/C2/C7 contract/parity proofs need the S6 contract and
parity specs): `run contract`, `run parity`, `run security`, `run svg-probe`, `run legacy`, `run circular`,
`run program`, `run full`, `run lib`, `build:prod`/`test:lib`, `build-storybook` and
`test -f lib/assets/images/grid-image/image-01.svg`.

### Frontend report

**Reference Map** (files opened in this run):

- Target: `src/lib/shared/types.ts:1-85` (extended at `:85`); new `src/lib/components/container/DecafContainer.tsx:1`,
  `src/lib/components/container/theme.ts:1`, `src/lib/components/container/container.css:1`,
  `src/lib/components/card/DecafCard.tsx:1`, `src/lib/components/card/DecafCardTitle.tsx:1`,
  `src/lib/components/card/DecafCardSubtitle.tsx:1`, `src/lib/components/card/DecafCardDescription.tsx:1`,
  `src/lib/components/card/DecafCardMeta.tsx:1`, `src/lib/components/card/theme.ts:1`,
  `src/lib/components/alert/DecafAlert.tsx:1`, `src/lib/components/alert/theme.ts:1`,
  `src/lib/components/alert/alert.css:1`.
- Analog (for-angular at `dade7939`): `src/lib/components/container/{container.component.ts:53,container.component.html:1,container.component.scss:1,theme.ts:9,README.md:1,container.stories.ts:1}`,
  `src/lib/components/card/{card.component.ts:259,card.component.html:1,theme.ts:34,card.component.spec.ts:19,card-base-directive.contract.spec.ts:70,README.md:1,card.stories.ts:1}`,
  `src/lib/components/alert/{alert.component.ts:55,alert.component.html:1,alert.component.scss:1,theme.ts:36,alert.component.spec.ts:11,alert-base-directive.contract.spec.ts:70,README.md:1,alert.stories.ts:1}`,
  `src/lib/shared/types.ts:103,145,152,159,186,385`.
- React kit primitives: `src/lib/components/button/{DecafButton.tsx:156,theme.ts:112,README.md:1,DecafButton.stories.tsx:1}`,
  `src/lib/components/icon/DecafIcon.tsx:95`, `src/lib/shared/theme-testing.ts:65`, `src/lib/utils/helpers.ts:35,877,1005`.
- Inherited sinks and services: `src/lib/pipes/safe-html.tsx:152,168,284`, `src/lib/services/RgxContext.tsx:161`,
  `src/lib/services/RgxTranslateService.ts:94`, `src/lib/services/RgxRouterService.ts:165`,
  `src/lib/hooks/useRgxBase.ts:74`, `src/lib/engine/constants.ts:26,100,227`, `src/lib/engine/RgxNodeView.tsx:36-41`,
  `src/lib/engine/render-tree.ts:219-340`, `src/lib/engine/ComponentRegistry.ts:42`.
- Styles/tokens: `container/container.css` ports `container.component.scss:1-141` with `src/assets/theme/breakpoints.scss`
  (`640px`/`992px`); `alert/alert.css` ports `alert.component.scss:1-43`; Tailwind classes live in each `theme.ts`.
- Repository rules and skill: `AGENTS.md`, `workdocs/ai/specs/features/for-react-new-pattern-program/POLICY.md` (C1-C12,
  I3, S1, W2, W3, W6), `workdocs/ai/skills/decaf-react-component/SKILL.md`, `plan.md`, `checks.md`.

**Deviations from the analog:** the React ports follow the plan's Landing doors (React 19 `ref` prop instead of
Angular host refs, `RgxRouterService.navigate` instead of `Router.navigateByUrl`, `safeHref`/`safeImageSrc`/`sanitizeHtmlContent`
sinks, component-owned `container.css`/`alert.css`, local alert visibility/animation state). No unplanned deviation.

**Quality checklist:**

- Decoration: `verified` - no tracked caps eyebrow, gradient wash, middle-dot meta or numbered decoration added; classes are the copied for-angular theme strings.
- States and feedback: `verified` in unit specs - alert hidden/shown/leaving/closed states, disabled cards, image/URL rejection, translated and verbatim text; empty/refreshing states come with S4.
- Accessibility: `verified` in unit specs - heading roles and aria levels, `aria-disabled`/`tabindex` on disabled anchors, icon badge `aria-hidden`, translated `sr-only` close name, `role="alert"`/`"status"` on alert, missing `window` not read (SSR check belongs to the S6 contract spec); contrast and focus ring classes carried from the copied theme.
- Keyboard/focus and visual check: `not checked` in this run.

**BEFORE and AFTER screenshots:** `not visually verified` - this run stops at S3; Storybook (`build-storybook` and
opening the stories in light and dark at 375 px and 1280 px) is part of the S6 gate per POLICY gates, and the S4-S5
stories do not exist yet. Stories already created that the owner/reviewer must open: `Surfaces/Container`,
`Surfaces/Card`, `Surfaces/Card/Title`, `Surfaces/Card/Subtitle`, `Surfaces/Card/Description`,
`Surfaces/Card/Meta`, `Surfaces/Alert` (all in light and dark; the remaining six story files come with S4-S5).

**Kit findings worth a ticket:** none new in this run beyond the plan's flagged `dcf-color-<color>` token note.

**Documented symbols (JSDoc):** `ElementBoxShadow`, `FlexPosition`, `ToastLayout`, `ToastColor`,
`IToastButton`, `IToastEventDetail`; `ContainerVerticalPaddingClass`, `ContainerSizes`,
`ContainerVerticalPaddingClasses`, `ContainerSizeClasses`, `IContainerTheme`, `containerTheme`,
`DecafContainerProps`, `DecafContainer`; `CardRouterDirection`, `CardSize`, `CARD_COLOR_CLASSES`,
`CARD_BORDER_SHADES`, `ICardTheme`, `cardTheme`, `ICardMetaTheme`, `cardMetaTheme`, `ICardSubtitleTheme`,
`cardSubtitleTheme`, `ICardTitleTheme`, `cardTitleTheme`, `ICardDescriptionTheme`, `cardDescriptionTheme`,
`DecafCardProps`, `DecafCard`, `resolveRel`, `isInternalHref`, `DecafCardMetaProps`, `DecafCardMeta`,
`DecafCardSubtitleProps`, `DecafCardSubtitle`, `DecafCardTitleProps`, `DecafCardTitle`,
`DecafCardDescriptionProps`, `DecafCardDescription`; `IAlertTheme`, `ALERT_ASSERTIVE_COLORS`, `alertTheme`,
`DecafAlertProps`, `DecafAlert`, `getButtonText`, `getButtonIcon`, `getButtonClasses`, `getButtonFill`,
`getButtonColor`; plus every new spec module header.

## Implementation report - S4 to S6 (completion run)

**Code index:** no index - use the paths below (no `graphify-out/` and no `.codegraph/` exist in this checkout;
CodeGraph answered not indexed through the prompt's `## Code map`).

**Slice commits (branch `DECAF-895_newForReact`, in place):**

| Slice | Commit | Summary |
| --- | --- | --- |
| S4 | `4f46e62` | `DECAF-895: feat(surfaces): add DecafEmptyState` |
| S5 | `530f106` | `DECAF-895: feat(surfaces): add the image family` |
| S6 | `9a76386` | `DECAF-895: feat(surfaces): remove the legacy surfaces and register the R07 set` |

### What was built

- **S4** - `src/lib/components/empty-state/` with `DecafEmptyState.tsx`, `theme.ts` (`emptyStateTheme` copied byte for
  byte from `empty-state/theme.ts`), `README.md` and `DecafEmptyState.stories.tsx`; spec
  `tests/unit/components/empty-state.spec.tsx`. `DecafEmptyState` composes `DecafCard`, `DecafCardTitle`,
  `DecafCardSubtitle`, `DecafIcon`, `DecafButton` and `IonSpinner` from `@ionic/react` (POLICY I3), keeps the
  `role="status"` wrapper mounted with `aria-busy` and the translated `component.loading.loading` label (fallback
  `Loading`), renders `IonSpinner` only while `refreshing`, projects icon (`mb-4 opacity-75`), title, translated
  `{0}` subtitle sanitized through `sanitizeHtmlContent` with `escapeHtml(searchValue)`, and the action button inside
  a `mt-3` wrapper. Action visibility follows `buttonText`/`buttonLink`/`model`+`route`+`isAllowed('create',
  operations)`; clicks route string `buttonLink` through `safeHref` and `useRgxBase().router`, invoke function links,
  navigate to `/<route>/create` for `model`+`route`, and always emit `onButton` once.
- **S5** - `src/lib/components/image/` with `DecafImage.tsx`, `DecafImageGrid.tsx`, `theme.ts` (`imageTheme` and
  `imageGridTheme` copied byte for byte from `image.theme.ts` / `image-grid.theme.ts`), `README.md`,
  `DecafImage.stories.tsx`, `DecafImageGrid.stories.tsx`; subfolders `responsive-image/`, `two-column-image-grid/`,
  `three-column-image-grid/` with their `Decaf<Name>.tsx`, `theme.ts`, `README.md` and `Decaf<Name>.stories.tsx`;
  specs `tests/unit/components/{image,image-grid,responsive-image,two-column-image-grid,three-column-image-grid}.spec.tsx`.
  Every `src` passes `safeImageSrc` (rejected values omit the attribute), captions render `figure`/`figcaption`
  literally, grid cells are keyed by `image.src`, grid columns fall back to 2 for unknown values, and the three fixed
  variants render the six copied grid assets without registration or a dark reaction.
- **S6** - deleted `RgxCard.tsx`, `card.component.css`, `RgxContainer.tsx`, `RgxEmptyState.tsx`,
  `empty-state.component.css`; migrated `RgxLayout` and `RgxSteppedForm` to `DecafCard`
  (`size={cardBody}`, `boxShadow={cardType === 'shadow' ? 'default' : 'none'}`), `RgxList` and `RgxTable` to
  `DecafEmptyState` (translation keys, `searchValue`, icon, `showIcon`, `buttonText`, `buttonLink`, `onButton`), and
  the seven demo pages to `DecafCard`/`DecafEmptyState`; exported the thirteen components from
  `src/lib/components/index.ts`; registered the eight `ngx-decaf-*` tags in `src/lib/components/register-defaults.ts`;
  extended `scripts/bundle-styles.mjs` to copy `src/assets/images/grid-image/` to `lib/assets/images/grid-image/`;
  updated `tests/unit/surface.spec.ts`, `tests/unit/rendering.spec.tsx`, `tests/unit/components.spec.tsx`,
  `tests/unit/components/theme-contract.spec.tsx`, `tests/unit/security-f2-html-sinks.spec.tsx`,
  `tests/unit/security-f3-url-allowlist.spec.tsx` and `tests/integration/fa1-empty-state-xss.spec.tsx`; added
  `tests/unit/components/surfaces-contract.spec.tsx` and `tests/unit/components/surfaces-theme-parity.spec.ts`.
  `tests/unit/components-behavior.spec.tsx` needed no change (caller update kept it green).

### Proofs run in this run (verbatim results)

| Proof | Command | Result |
| --- | --- | --- |
| Run container | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/container.spec.tsx` | `PASS`; `Tests: 12 passed, 12 total`; `Time: 0.541 s` |
| Run card | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/card.spec.tsx` | `PASS`; `Tests: 36 passed, 36 total`; `Time: 0.755 s` |
| Run card-title | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/card-title.spec.tsx` | `PASS`; `Tests: 5 passed, 5 total`; `Time: 0.512 s` |
| Run card-subtitle | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/card-subtitle.spec.tsx` | `PASS`; `Tests: 2 passed, 2 total`; `Time: 0.506 s` |
| Run card-description | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/card-description.spec.tsx` | `PASS`; `Tests: 12 passed, 12 total`; `Time: 0.548 s` |
| Run card-meta | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/card-meta.spec.tsx` | `PASS`; `Tests: 2 passed, 2 total`; `Time: 0.501 s` |
| Run alert | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/alert.spec.tsx` | `PASS`; `Tests: 31 passed, 31 total`; `Time: 0.829 s` |
| Run empty-state | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/empty-state.spec.tsx` | `PASS`; `Tests: 18 passed, 18 total`; `Time: 0.656 s` |
| Run image | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/image.spec.tsx` | `PASS`; `Tests: 7 passed, 7 total`; `Time: 0.516 s` |
| Run image-grid | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/image-grid.spec.tsx` | `PASS`; `Tests: 10 passed, 10 total`; `Time: 0.522 s` |
| Run responsive-image | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/responsive-image.spec.tsx` | `PASS`; `Tests: 2 passed, 2 total`; `Time: 0.5 s` |
| Run two-column-image-grid | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/two-column-image-grid.spec.tsx` | `PASS`; `Tests: 2 passed, 2 total`; `Time: 0.503 s` |
| Run three-column-image-grid | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/three-column-image-grid.spec.tsx` | `PASS`; `Tests: 2 passed, 2 total`; `Time: 0.532 s` |
| Run contract | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/surfaces-contract.spec.tsx` | `PASS`; `Tests: 8 passed, 8 total`; `Time: 0.797 s` |
| Run parity | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/surfaces-theme-parity.spec.ts` | `PASS`; `Tests: 1 passed, 1 total`; `Time: 0.58 s` |
| Run security | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/security-f2-html-sinks.spec.tsx tests/unit/security-f3-url-allowlist.spec.tsx tests/unit/barcode-sink-gate.spec.tsx tests/integration/fa1-empty-state-xss.spec.tsx` | `Test Suites: 4 passed, 4 total`; `Tests: 35 passed, 35 total`; `Time: 1.174 s` |
| Run svg-probe | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/integration/fa2-svg-sanitizer.spec.tsx` | `PASS`; `Tests: 9 passed, 9 total`; `Time: 0.573 s` |
| Run legacy | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/surface.spec.ts tests/unit/rendering.spec.tsx tests/unit/components.spec.tsx tests/unit/components-behavior.spec.tsx tests/unit/components/theme-contract.spec.tsx tests/unit/engine/core/exports.spec.ts` | `Test Suites: 6 passed, 6 total`; `Tests: 67 passed, 67 total`; `Time: 2.338 s` |
| Run circular | `npm run test:circular` | exit 0; `no circular dependency was found in your project.` |
| Run program | `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | `ok: 34 rows, 357 for-angular sources, 25 contracts` |
| Lint | `npm run lint` | exit 0, `eslint .` clean (5.160 s) |
| Type-check | `npx tsc --noEmit -p tsconfig.json` | exit 0, no output (4.499 s) |
| Demo type-check | `npx tsc --noEmit -p tsconfig.demo.json` | exit 0, no output |
| Build | `npm run build:prod` | exit 0 (15.002 s); `[bundle-styles] wrote lib/styles.css from 2 compiled stylesheets and 8 component stylesheets`; `[bundle-styles] copied 6 grid images to lib/assets/images/grid-image` |
| Run lib | `npm run test:lib` | exit 0; `test:lib OK — 13 esm, 12 cjs and 50 declared targets verified` (2.380 s) |
| Grid asset | `test -f lib/assets/images/grid-image/image-01.svg` | exits 0 (`GRID_ASSET_OK`) |
| Run full | `npm run test:all` | `Test Suites: 220 passed, 220 total`; `Tests: 3028 passed, 3028 total`; `Time: 60.401 s` |
| Storybook build | `npm run build-storybook` | exit 0; `Storybook build completed successfully` (7.621 s) |

### Deviations, difficulties and flagged decisions

- No scope or public-API deviation: S4-S6 follow the approved plan `## Decision`, Landing doors 1-5 and the criteria.
- DECISION FLAGGED FOR REVIEW: `tests/unit/styling/styles-bundle.spec.ts` edited (outside `## Files to change`) vs
  leaving the suite red — `scripts/bundle-styles.mjs` now requires `src/assets/images/grid-image/` and the spec
  fixture had no such directory, so two existing tests failed after the S6 script change. The fixture gains the
  `image-01.svg` file and a test asserting the copy (`copies the fixed grid images into the library assets`);
  the script still fails on a missing grid-image directory.
- DECISION FLAGGED FOR REVIEW: `src/assets/core.css` refreshed by `npm run build:prod` for the new R07 utility
  classes vs leaving the compiled stylesheet untouched — the build script regenerates it, `lib/styles.css` must
  carry the component utilities, and it is outside the prompt's file list; committed with this report (same pattern
  as R06 `1b7a844`).
- Implementation detail (flagged): `DecafEmptyState` attaches its React 19 `ref` to the always-mounted `role="status"`
  wrapper div rather than the card, because the card is withheld while `refreshing`; the status wrapper is always
  present so engine nodes resolve a stable host element.
- No other file outside the `## Files to change` list was created or edited. DIFFICULTY: the first `npm run test:all`
  exposed the `styles-bundle` fixture failure above (2 of 3027 tests); fixed and the full suite rerun green
  (220 suites, 3028 tests).

### Frontend report

**Reference Map** (files opened in this run):

- Target: new `src/lib/components/empty-state/{DecafEmptyState.tsx:1,theme.ts:1,README.md:1,DecafEmptyState.stories.tsx:1}`,
  `src/lib/components/image/{DecafImage.tsx:1,DecafImageGrid.tsx:1,theme.ts:1,README.md:1,DecafImage.stories.tsx:1,DecafImageGrid.stories.tsx:1}`
  and the three subfolders `{responsive-image,two-column-image-grid,three-column-image-grid}/{Decaf<Name>.tsx:1,theme.ts:1,README.md:1,Decaf<Name>.stories.tsx:1}`.
- Analog (for-angular at `dade7939`):
  `../for-angular/src/lib/components/empty-state/{empty-state.component.ts:39,empty-state.component.html:1,empty-state.component.scss:1,empty-state.component.spec.ts:15,theme.ts:25,empty-state.stories.ts:1}`,
  `../for-angular/src/lib/components/image/{image.component.ts:16,image.component.html:1,image-grid.component.html:1,image.theme.ts:37,image-grid.theme.ts:33,image.component.spec.ts:7,README.md:1,image.stories.ts:1}`
  and `{responsive-image,two-column-image-grid,three-column-image-grid}/{*.component.ts:1,*.component.html:1,theme.ts:1,*.component.spec.ts:1,README.md:1}`.
- React kit primitives and composition targets: `src/lib/components/card/DecafCard.tsx:142`,
  `src/lib/components/card/DecafCardTitle.tsx:50`, `src/lib/components/card/DecafCardSubtitle.tsx:41`,
  `src/lib/components/button/DecafButton.tsx:156`, `src/lib/components/icon/DecafIcon.tsx:95`,
  `src/lib/shared/ionic.ts:8` (`@ionic/react` `IonSpinner`), `src/lib/hooks/useRgxBase.ts:74`,
  `src/lib/services/RgxContext.tsx:161`, `src/lib/pipes/safe-html.tsx:152,168,284`, `src/lib/utils/helpers.ts:877,1005`,
  `src/lib/shared/theme-testing.ts:65`, `src/lib/engine/ComponentRegistry.ts:42`.
- Styles/tokens: `emptyStateTheme` (`empty-state/theme.ts:1`), `imageTheme`/`imageGridTheme` (`image/theme.ts:1`) and
  the three subfolder themes copied byte for byte; `src/assets/theme/breakpoints.scss`; `.storybook/main.ts:10-16`
  (stories scan and `/assets` static dir); `.storybook/preview.ts:12-31` (colorScheme toolbar toggling
  `dcf-palette-dark`).
- Callers and registrations read: `src/lib/components/layout/RgxLayout.tsx:3,200`,
  `src/lib/components/stepped-form/RgxSteppedForm.tsx:6,166`, `src/lib/components/list/RgxList.tsx:14,311`,
  `src/lib/components/table/RgxTable.tsx:8,257`, `src/lib/components/index.ts:1`, `src/lib/components/register-defaults.ts:1,42`,
  `scripts/bundle-styles.mjs:1-140`, `demo/pages/*.tsx`, `tests/unit/surface.spec.ts:25`,
  `tests/unit/rendering.spec.tsx:84`, `tests/unit/components.spec.tsx:3`, `tests/unit/components/theme-contract.spec.tsx:129`,
  `tests/unit/security-f2-html-sinks.spec.tsx:14`, `tests/unit/security-f3-url-allowlist.spec.tsx:11`,
  `tests/integration/fa1-empty-state-xss.spec.tsx:19`.
- Repository rules and skill: `AGENTS.md`, `workdocs/ai/specs/features/for-react-new-pattern-program/POLICY.md`
  (C1-C12, I3, S1, W2, W3, W6), `workdocs/ai/skills/decaf-react-component/SKILL.md`, `plan.md`, `checks.md`.

**Deviations from the analog:** the React ports follow the plan's Landing doors (React 19 `ref` prop on the status
wrapper instead of an Angular host, `RgxRouterService.navigate` instead of Angular router navigation,
`safeHref`/`safeImageSrc`/`sanitizeHtmlContent` sinks, `IonSpinner` for the empty-state refresh, literal Tailwind
layout classes replacing `empty-state.component.scss`, fixed image variants kept unregistered with no dark
reaction). No unplanned deviation.

**Quality checklist:**

- Decoration: `verified` - no tracked caps eyebrow, gradient wash, middle-dot meta or numbered decoration added; every class string is the copied for-angular theme string and the parity spec deep-equals all 19 theme constants.
- States and feedback: `verified` - empty-state defaults, refreshing spinner (Ionic), mounted status region, translated search subtitle with escaped search value, action visibility and click paths; image fluid vs explicit width, captions, grid columns with fallback, mixed/captioned cells, stable `src` keys, unsafe-source rejection; Storybook opened all 85 surface stories in light and dark at 1280 px plus the 13 default stories in light and dark at 375 px.
- Accessibility: `verified` in unit specs and browser - `role="status"`, `aria-busy`, translated `aria-label` following language changes, subtitle `role="heading"` level 3, icon `aria-hidden` with `ariaLabel=""`, `alt` forwarded (empty string for fixed grids), literal caption `figcaption`, no horizontal overflow at 375 px in either scheme; axe audit `not checked`.
- Keyboard/focus: `not checked` in this run (the surface components add no new focusable control beyond the existing `DecafButton`/`DecafCard` paths proven in S2-S3).
- Visual check: `verified` against the static Storybook build served locally on port 6099: 85 light + 85 dark visits at 1280 px across every non-docs stories entry under `Surfaces/*`, plus 13 light + 13 dark default-story visits at 375 px (196 visits total), no page errors, no empty story roots, every `<img>` loaded (`complete`, `naturalWidth > 0`, 640 px wide), dark palette class matching the scheme (the nine `Dark mode` stories intentionally force `dcf-palette-dark` in both schemes), and no horizontal overflow at 375 px. State samples confirmed visually in the DOM: card branch/size/shadow/image-position/color galleries, companion heading levels, container sizes/padding/positions/fullscreen, alert colors/borders/stacked/buttons/custom icon/close-reopen, empty-state fills/colors/sizes/icon sizes/message-only/loading/search-result, image explicit-width/custom-class/caption, image-grid columns/captions/custom class. The HTTP server was stopped by PID and the browser closed; screenshots not committed (POLICY).

**BEFORE and AFTER screenshots:** BEFORE none (new components; the legacy surfaces had no Storybook story). AFTER
screenshots not committed (POLICY gates); the check was recorded above instead.

**Kit findings worth a ticket:** none new beyond the plan's flagged `dcf-color-<color>` token note (kept verbatim
on the empty-state title/subtitle per `## Decision`).

**Documented symbols (JSDoc):** `IEmptyStateTheme`, `emptyStateTheme`, `DecafEmptyStateProps`, `DecafEmptyState`;
`IImageTheme`, `imageTheme`, `IImageGridTheme`, `imageGridTheme`, `DecafImageProps`, `DecafImage`, `ImageGridEntry`,
`DecafImageGridProps`, `DecafImageGrid`; `IResponsiveImageTheme`, `responsiveImageTheme`,
`DecafResponsiveImageProps`, `DecafResponsiveImage`; `ITwoColumnImageGridTheme`, `twoColumnImageGridTheme`,
`DecafTwoColumnImageGridProps`, `DecafTwoColumnImageGrid`; `IThreeColumnImageGridTheme`,
`threeColumnImageGridTheme`, `DecafThreeColumnImageGridProps`, `DecafThreeColumnImageGrid`; updated `RgxLayout` and
`RgxTable` class documentation; `scripts/bundle-styles.mjs` file header; module headers of the new specs
`empty-state.spec`, `image.spec`, `image-grid.spec`, `responsive-image.spec`, `two-column-image-grid.spec`,
`three-column-image-grid.spec`, `surfaces-contract.spec`, `surfaces-theme-parity.spec` and the updated security
spec headers.

## Fix round 1 - F1 demo entry imports the deleted surface stylesheets

- **Review:** `evidence/REVIEW.md` (CHANGES REQUESTED, one refusing finding F1) and
  `evidence/review-head-demo-build.md`.
- **Fix commit:** `6908b10` `DECAF-895: fix(surfaces): drop deleted surface stylesheet imports from the demo entry`
- **Change:** removed `import "../src/lib/components/card/card.component.css";` and
  `import "../src/lib/components/empty-state/empty-state.component.css";` from `demo/main.tsx` (the two stylesheets
  were deleted by S6 `9a76386`, AC 52). `grep -rn "card.component.css\|empty-state.component.css\|RgxCard\|RgxContainer\|RgxEmptyState" demo`
  returns no matches; no other demo importer of the deleted files or components remains.
- DECISION FLAGGED FOR REVIEW: `demo/main.tsx` edited outside the prompt's `## Files to change` list vs leaving the
  demo entry broken — S6 deleted both stylesheets and `demo/main.tsx` still imported them, so `npm run build:demo`
  failed with `Could not resolve "../src/lib/components/card/card.component.css" from "demo/main.tsx"`; the card
  and empty-state styling now live in the copied `theme.ts` classes and the component sheets.
- Proofs at head `6908b10`:
  - `npm run build:demo`: exit 0 (`✓ built in 19.95s`; 20.522 s wall; the only messages are the existing chunk-size
    and dynamic-import notices).
  - `npx tsc --noEmit -p tsconfig.demo.json`: exit 0, no output (3.923 s).
  - `npm run lint`: exit 0, `eslint .` clean (4.686 s).
  - `npx tsc --noEmit -p tsconfig.json`: exit 0, no output (4.211 s).
- Documented symbols changed in this round: none (`demo/main.tsx` has no documentation comments).



