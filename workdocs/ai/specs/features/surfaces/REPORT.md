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
