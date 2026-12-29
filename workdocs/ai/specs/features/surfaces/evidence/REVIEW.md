# R07 surfaces - review

- **Verdict:** CHANGES REQUESTED
- **Head under review:** `2fb42c6` (`DECAF-895_newForReact`), base `96f1ca3b7c012d833036daf6d7c3f6941dd94979`.
- Working tree: only the pre-existing untracked files (`workdocs/ai/reports/for-react-r01-review2.md`,
  `workdocs/ai/sessions/`, archived prompt files under `workdocs/ai/specs/.history/`). No uncommitted code.
- **Code index:** not used - no Graphify (`graphify-out/` absent) and no CodeGraph (`.codegraph/` absent) index in
  this checkout; `codegraph_explore` answered "not indexed", so callers were verified against the
  `REVIEWER-PROMPT.md` code map paths with grep.
- Evidence: `review-head-proofs.md`, `review-head-gates.md`, `review-head-demo-build.md`.

## Refusing findings

### F1 - The delivery deletes `card.component.css` and `empty-state.component.css` and leaves `demo/main.tsx` importing both

- `demo/main.tsx:8` still has `import "../src/lib/components/card/card.component.css";` and `demo/main.tsx:12`
  still has `import "../src/lib/components/empty-state/empty-state.component.css";`. S6 (`9a76386`) deleted both
  files (plan AC 52) and did not update the demo entry. `index.html` loads `/demo/main.tsx`, so `npm run dev`,
  `npm run build` and `npm run build:demo` fail to resolve the import.
- Proof at head: `npm run build:demo` (`vite build`) exits 1 with
  `Could not resolve "../src/lib/components/card/card.component.css" from "demo/main.tsx"`
  (verbatim output in `review-head-demo-build.md`). Both files existed at base (`96f1ca3`) and `demo/main.tsx`
  is unchanged by the row, so the failure is introduced by this deletion. POLICY W2 requires grepping `demo/`
  importers before a deletion and updating them with the deletion.
- Required output: `npm run build` / `npm run build:demo` exits 0; remove the two deleted stylesheet imports
  from `demo/main.tsx`.
- `demo/main.tsx` was not in the task's `## Files to change` list; per the common rules the implementer edits it
  and flags it when the task needs it.

No other refusing finding. No sensitive data in the diff, `REPORT.md`, `evidence/` or the spec folder (scanned for
credentials, tokens, keys, connection strings, hosts, IPs, PII; the only `token` matches are design-token prose and
the only URLs are `example.com`/`example.test` fixtures and the SVG XML namespaces).

## Notes (non-refusing)

1. **The `dcf-flex*` utilities `DecafContainer` emits have no CSS definition in for-react.** The component renders
   `dcf-flex dcf-flex-center` (AC 6, copied byte for byte from for-angular) but neither `src/assets/core.css`,
   `lib/styles.css` nor the Storybook bundle defines `.dcf-flex` / `.dcf-flex-<position>`; for-angular defines them
   in `src/assets/theme/utils/flex.scss`, which R05's copied theme set did not include. Probe at head: static
   Storybook `surfaces-container--default` rendered
   `dcf-container dcf-container-expand py-7.5 dcf-flex dcf-flex-center` with computed `display: block` and
   `justify-content: normal`. AC 6 and AC 8 are satisfied (the classes and the ported `container.css` match the
   plan), so this is a foundation/plan gap, not an implementer deviation; the base `RgxContainer` had the same gap.
   The container README's line "`position` only styles positions that have a `dcf-flex-*` utility" is therefore
   misleading in for-react. Owner/planner call: port the flex utility sheet (or map to Tailwind `flex` classes in a
   later row); candidate `TICKET-*.md` for the foundation.
2. **Parity spec reads the live sibling checkout.** `tests/unit/components/surfaces-theme-parity.spec.ts` loads
   `../../../../for-angular` at whatever HEAD it has, not the pinned `dade7939`, and fails on a machine without the
   sibling checkout. Matches plan AC 56 (which names `../for-angular`), same note as the R06 review.
3. **Card surface text and divider classes stay as component getters.** `DecafCard`'s `titleClasses`,
   `descriptionClasses` and `dividerClasses` are hard-coded class strings (not theme slots), mirroring the
   for-angular getters; the border-shade sweep in `card.spec.tsx` expects the hard-coded values for
   `default`/`transparent`/`light` rather than reading `CARD_BORDER_SHADES`. Parity, not a defect.
4. **Callers' `empty` option `title`/`subtitle` are no longer rendered.** `RgxList`/`RgxTable` now pass the fixed
   i18n keys `component.list.{search,empty}.{title,subtitle}` per Landing door 5, so a caller-supplied
   `empty.title`/`empty.subtitle` (the defaults in `DefaultListEmptyOptions`) no longer reach the markup; a missing
   catalog key now renders the key verbatim instead of the old fallback string. Matches the plan mapping; R14 owns
   the list/table rewrite.
5. **`dcf-color-<color>` on the empty-state title/subtitle is inert in for-react** (the compiled theme defines no
   such class). Kept verbatim per the plan assumption and C2 parity; mapping it to Tailwind text utilities is a
   product decision for a later row.
6. **Storybook dark palette hydration is asynchronous.** In the first evaluation right after a story load the
   `RgxMediaService` store can still be light for `surfaces-alert--colors?globals=colorScheme:dark`; it resolves to
   `dcf-palette-dark` on the alerts once hydrated (re-evaluated). Same service contract as `DecafCard`, no component
   defect.

## Verdict on each flagged decision

Planner decisions (`REPORT.md` `## Decision`):

1. **P2 - extend the W3-shared `src/lib/shared/types.ts` in S1 (not the last commit)** - HOLDS. Every R07
   `theme.ts`/props module imports the six new unions and cannot compile without them; the plan assumptions row
   confirms the timing (W3 records the same forced early edit for R06) and the contract spec asserts the six
   exports and the root re-export.
2. **P2 - card internal `href` and empty-state string `buttonLink` navigate through `useRgxBase().router`
   (`RgxRouterService`) vs React Router `useNavigate`** - HOLDS. Matches Landing door 2/4 and the plan assumptions;
   R15 owns the React Router integration, and the card/empty-state specs prove the navigation state and the
   standalone rendering without a Router provider.
3. **P2 - component-owned `container.css`/`alert.css` plus the six copied grid assets and the
   `bundle-styles.mjs` copy** - HOLDS for the class-string contract (C2/AC 8/AC 9) and asset shipping (grid asset
   check passes, contract spec byte-compares the SVGs); see note 1 for the unported `flex.scss` utilities.
4. **Card `target="_blank"` merges `noopener noreferrer` and a disabled anchor sets `tabindex="-1"`** - HOLDS.
   POLICY C8 and the React kit security/accessibility floor; the card spec proves the merged rel without
   duplicates and the disabled anchor attributes.
5. **`DecafAlert` local shown/leaving/hidden state with `animationend` and a 200 ms fallback** - HOLDS. Landing
   door 4 fixes the shape; the alert spec proves the enter/leave classes, the animationend path, the timeout
   fallback and the immediate unmount with `animated=false`; `alert.css` ports the keyframes with a reduced-motion
   guard.
6. **`DecafEmptyState` renders the `IonSpinner` from `@ionic/react` only while `refreshing`** - HOLDS. POLICY I3
   assigns the spinner to R07 empty state; the contract spec proves StrictMode and `renderToStaticMarkup` without
   `window`, and the empty-state spec proves the attached props.
7. **`DecafEmptyState` keeps `dcf-color-<color>` verbatim on title/subtitle** - HOLDS for the byte-for-byte parity
   contract; the token is inert in for-react (note 5) and mapping it is a later decision.
8. **`visible={false}` hides the alert immediately; the close action and action buttons run the leave sequence** -
   HOLDS. AC 29 requires rendering nothing while `visible` is false; AC 35 ties the leave sequence to closing;
   the alert spec proves both.

Implementer decisions:

1. **`DecafCardTitle` types `ariaLevel` as `string` and coerces it to a number for `aria-level`** - HOLDS.
   For-angular input parity; numeric strings render the same `aria-level="1"`/`"2"` and invalid values omit the
   attribute (`card-title.spec.tsx` covers the default, configured and translated cases).
2. **`tests/unit/styling/styles-bundle.spec.ts` edited outside `## Files to change`** - HOLDS. `scripts/bundle-styles.mjs`
   now requires `src/assets/images/grid-image/`, so the existing test fixture would fail without the directory;
   W2 allows the row's specs and W3 `scripts/**` ownership, and W5 requires the branch green. The spec proves the
   copy and the script still exits 1 on a missing directory.
3. **`src/assets/core.css` refreshed by `npm run build:prod`** - HOLDS. The build regenerates it and the
   reviewer's own `npm run build:prod` left the tracked tree clean, so the committed file is exactly the build
   output (same pattern as R06 `1b7a844`).
4. **`DecafEmptyState` attaches the React 19 `ref` to the always-mounted `role="status"` wrapper** - HOLDS. The
   card is withheld while `refreshing`, so the status wrapper is the only always-present root element and gives
   an engine node a stable host.

## Other checklist confirmations

- Component pattern (door 2): folder layout, type-only `theme.ts` (contract spec checks every theme file's
  imports), `theme` overrides through `expectThemeOverrideRendered` in all 13 specs, `className`/`locale`/`uid`
  props, callback outputs (`onClick`, `onClose`, `onButton`, `onVisibleChange`), `children`, no `forwardRef`
  (contract spec), function components, React 19 `ref` attached on the root of card/alert/empty-state/container,
  the eight `ngx-decaf-*` tags registered in `registerDefaultComponents` with the five image components
  unregistered, README + story beside every component, specs in `tests/unit/components/`.
- Landing doors: door 1 (six shared types + root re-export) proven by the contract spec; door 2 files/tags by
  contract + rendering specs; door 3 `container.css`/`alert.css` (no `:root`, literal breakpoints, story imports)
  and the six copied assets + `bundle-styles.mjs` copy proven; door 4 alert lifecycle; door 5 the five legacy
  deletions, caller mapping in `RgxLayout`, `RgxSteppedForm`, `RgxList`, `RgxTable` and the seven demo pages, no
  alias (`surface.spec.ts` asserts the three removed names are undefined).
- Theme parity: the parity spec transpiles and evaluates every for-angular theme module and `toEqual`s all 19
  constants plus `cardTheme.bodyWrap` for all 5 `CardSize` values in one loop, so it compares every leaf and the
  function output, not a sample; it passes at head.
- Security rules: card `href` passes `safeHref` (`target="_blank"` rel hardened), card and image `src` pass
  `safeImageSrc`, `DecafCardDescription` items and the empty-state subtitle pass `sanitizeHtmlContent`, the
  empty-state string `buttonLink` passes `safeHref` before `router.navigate`; probes proven in
  `security-f2-html-sinks`, `security-f3-url-allowlist`, `barcode-sink-gate`, `fa1-empty-state-xss`,
  `fa2-svg-sanitizer`; `RgxCard`, `RgxContainer`, `RgxEmptyState` and their sheets are gone.
- Regression test (`required`): the updated surface/rendering/components/components-behavior/theme-contract and five
  security specs, the thirteen component specs and the new contract/parity specs exist and are green at head;
  `scripts/test-lib.mjs` and `build-storybook` pass at head.
- Check proofs map to their claims; table sweeps iterate the declared sizes and read the class strings from the
  theme constants (13 card colors, 13 border shades, 5 sizes, 5 shadows, 10 alert colors plus unset, 3 empty-state
  sizes, 4 grid columns).
- Frontend focus: the empty state composes `DecafCard`/`DecafCardTitle`/`DecafCardSubtitle`/`DecafIcon`/
  `DecafButton`/`IonSpinner`; the alert composes `DecafButton`/`DecafIcon`; states, translation keys, `sr-only`
  close name, roles and `aria-busy`/`aria-hidden` are proven in the specs; the story visual check is recorded in
  `REPORT.md` (screenshots not committed per POLICY gates) and was spot-rechecked by the reviewer (see
  `review-head-proofs.md`).
- No documentation fix was needed (`DOC FIXED:` none).

## Commands run and results

- `review-head-proofs.md`: all 21 `Run ...` proof groups in `checks.md` green at head.
- `review-head-gates.md`: lint, tsc, demo tsc, `test:all` (220 suites / 3028 tests), `build:prod` +
  `test:lib`, the grid asset check, `test:circular`, `check-program`, `build-storybook` green; `npm run build:demo`
  red - F1 (`review-head-demo-build.md`).

## Tokens

reviewer: not available (harness exposes no token counters)
