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
implementer: not available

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

