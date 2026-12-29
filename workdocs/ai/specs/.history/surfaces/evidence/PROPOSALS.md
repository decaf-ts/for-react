# Shape proposals - R07 surfaces

Three shape choices in this row admit more than one valid form: where the extended shared surface types live, how
the card and empty-state navigation reaches the router, and where the ported container/alert utility rules and the
fixed grid assets live. Three lenses are written for each before judging any of them.

## A. Shared surface vocabulary (`ElementBoxShadow`, `FlexPosition`, `ToastLayout`, `ToastColor`, `IToastButton`, `IToastEventDetail`)

Today `src/lib/shared/types.ts` (R06, W3-shared) holds `ElementColor`, `ElementFill`, `ElementShape`, `ElementSize`,
`HTMLFormTarget` and `ILoadingEventDetail`; the R07 card, container and alert themes and props need the six remaining
for-angular surface types.

### A-P1 - minimal and local: declare the types in each component folder

- **Where it changes:** `src/lib/components/card/theme.ts` declares `ElementBoxShadow` and
  `CardRouterDirection`; `src/lib/components/container/theme.ts` declares `FlexPosition`;
  `src/lib/components/alert/theme.ts` declares `ToastLayout`, `ToastColor`, `IToastButton` and `IToastEventDetail`.
- **Blast radius:** the three R07 theme modules; no shared file; R09 (toast) and R14 (list) re-declare or import from
  a sibling component.
- **Pros:** no edit to a W3 file before the last commit; smallest single-row diff.
- **Cons:** duplicates the for-angular shared vocabulary; theme parity imports drift from the shared module; R09 and
  R11 need the same toast types and would import from `components/alert/theme`, a component folder, or copy them.
- **Risk:** low build risk, medium pattern debt across rows.

### A-P2 - at the boundary: extend `src/lib/shared/types.ts`

- **Where it changes:** `src/lib/shared/types.ts` gains the six exported types with the for-angular shapes (Landing
  door 1); card, container and alert `theme.ts`/props import them from `../shared/types`; the root already re-exports
  the module.
- **Blast radius:** one W3-shared module edited in S1 (forced early, as R06 recorded for its own S1) and its importers;
  later rows import one stable module; no engine file changes.
- **Pros:** the shared component vocabulary stays in the boundary the R06 door 1 created; the types match
  `../for-angular/src/lib/shared/types.ts` one for one; R09 lands on the same toast types with no import change.
- **Cons:** one W3 edit before the last commit; a reviewer must confirm the new names collide with nothing in
  `engine/types.ts`.
- **Risk:** low; a name collision fails `tsc`.

### A-P3 - structural: a separate `src/lib/shared/surface.types.ts` family module

- **Where it changes:** a new module under `src/lib/shared/` and a barrel line in `public-apis.ts`.
- **Blast radius:** one new file, one barrel line, two `types` modules beside each other; later rows choose between
  the two for every prop union.
- **Pros:** keeps R06's file untouched.
- **Cons:** splits the component vocabulary across two modules for no consumer difference, invents a convention
  for-angular does not have (one `shared/types.ts`), and complicates theme parity imports.
- **Risk:** pattern debt and review churn with no measurable gain.

### Judgement

**Chosen: A-P2.** The shared component vocabulary belongs in the W3-shared `src/lib/shared/types.ts` beside the R06
unions it extends, exactly like for-angular. A-P1 loses because it duplicates the vocabulary and makes R09/R14 import
from a component folder; A-P3 splits six related types across two modules with no consumer gain.

## B. Navigation for card internal hrefs and the empty-state action

For-angular injects the Angular `Router` in the base directive: a card `href` starting with `/` (not `//`, no
`target`) is navigated through `Router.navigateByUrl` with `state: { navigationDirection }`; the empty-state
`buttonLink` string navigates through `Router.navigate([link])` and `model`+`route` navigates to `/{route}/create`.
For-react has the R02 `RgxRouterService` (History API, exposed by `useRgxBase().router`) and the required
`react-router-dom` peer R05 added for Ionic Router (R15 owns the route integration).

### B-P1 - minimal and local: native anchors only, no programmatic navigation

- **Where it changes:** the card never intercepts clicks; the empty-state string link opens via `window.open` or
  `window.location` only.
- **Blast radius:** the card and empty-state components; no router import.
- **Pros:** smallest component code; no router service dependence.
- **Cons:** loses the for-angular internal-route state contract (`navigationDirection`), breaks SPA navigation inside
  `IonReactRouter` (a full page load) and drops the reference card spec case for internal routing; the empty state
  cannot route to `/{route}/create` without a full reload.
- **Risk:** medium review refusal against C6/E15 parity.

### B-P2 - at the boundary: `useRgxBase().router` (`RgxRouterService`)

- **Where it changes:** `DecafCard` and `DecafEmptyState` call `useRgxBase().router.navigate(href, undefined, {
  state: { navigationDirection: routerDirection } })` for internal hrefs and `router.navigate(link)` for the
  empty-state string link; `safeHref` runs first on both inputs; a function `buttonLink` is invoked and `onButton`
  fires always.
- **Blast radius:** the card and empty-state components and their specs; `RgxRouterService` already exists from R02
  and is supplied by `RgxServicesProvider` or the default singleton; no React Router context is required.
- **Pros:** mirrors the for-angular navigation contract; works in any React app and in tests with the R02 service;
  leaves the React Router `useNavigate`/`IonReactRouter` wiring to R15 as the roadmap assigns; keeps the URL
  allowlist in one place (`safeHref`).
- **Cons:** navigation is history-based (RgxRouterService dispatches `popstate`), not React Router state; the card
  does not use `useNavigate` when an app mounts a React Router.
- **Risk:** low; the R02 router service is covered by its own spec.

### B-P3 - structural: React Router hooks inside the components

- **Where it changes:** the card and empty state import `useNavigate`/`useHref` from `react-router-dom`, guarded by a
  context check or with a fallback.
- **Blast radius:** both components, their specs and stories would need a Router provider; standalone JSX
  (`<DecafCard href="/x">`) outside a router throws or needs a guard; R15's `IonReactRouter` integration would be
  pulled into a surfaces row.
- **Pros:** native SPA navigation with React Router state.
- **Cons:** `useNavigate` throws outside a Router context, forcing a context probe or a provider in every consumer,
  story and spec; R15 owns the route integration; violates the props-first React contract C6/C9 (standalone JSX must
  render).
- **Risk:** high; scope creep into R15 and a fragile guarded hook.

### Judgement

**Chosen: B-P2.** `RgxRouterService` is the established React router boundary (R02, R04, R15 plans) and needs no
provider context to render standalone; the card stores the same `navigationDirection` state and the empty state
keeps the three click paths. B-P1 loses the SPA navigation contract; B-P3 pulls R15's route integration into R07 and
breaks standalone rendering.

## C. Ported utility rules and the six fixed grid assets

For-angular ships `container.component.scss` (`.dcf-container` width/padding utilities) and the alert keyframes
(`alert.component.scss`) as component SCSS; the six fixed grid SVGs live in `src/assets/images/grid-image/`. For-react
compiles Tailwind from `src/tailwind.lib.css` into `src/assets/core.css` (R05, generated) and keeps the for-angular
class strings byte for byte (POLICY C2).

### C-P1 - minimal and local: express the rules as Tailwind classes in the components

- **Where it changes:** the container theme classes are replaced or augmented by inline Tailwind arbitrary utilities
  (`max-w-[1200px]`, `px-[calc(var(--spacing)*3.75)]`, ...); the alert keyframes are dropped and `animated` toggles
  Tailwind transition utilities.
- **Blast radius:** the two components; no CSS files; the fixed image stories point to missing assets.
- **Pros:** no new files; Tailwind-only styling as C4 prefers.
- **Cons:** the for-angular class strings (`dcf-container-small`, `dcf-container-expand`, `dcf-alert-enter/leave`) must
  stay byte for byte for the theme parity, so the component would carry two parallel systems; the `theme` size and
  verticalPadding slots become inert unless the arbitrary utilities are split; no keyframes exist for the animation
  class names.
- **Risk:** medium review refusal against C2/C11.

### C-P2 - at the boundary: component-owned CSS sheets plus copied assets

- **Where it changes:** `src/lib/components/container/container.css` ports the for-angular container rules with
  literal 640px/992px media queries and no `:root` palette; `src/lib/components/alert/alert.css` ports the two
  keyframes, the enter/leave classes and a reduced-motion guard; both stories import their sheet;
  `src/assets/images/grid-image/image-0{1..6}.svg` are copied byte for byte; `scripts/bundle-styles.mjs` copies that
  folder to `lib/assets/images/grid-image/` (and already concatenates `src/lib/**/*.css` into `lib/styles.css`).
- **Blast radius:** two new R07-owned sheets, six copied assets, one W3 packaging script edit in the last commit.
- **Pros:** the for-angular class strings stay meaningful and byte for byte; the `theme` slots stay overridable; the
  assets resolve in Storybook (`staticDirs ../src/assets`) and from `@decaf-ts/for-react/assets/...`; the bundle
  script keeps one shipped `styles.css`.
- **Cons:** two CSS files live inside `src/lib`, which C4's Tailwind-utility rule normally avoids; the copy adds one
  asset folder to the published package.
- **Risk:** low; the sheets are plain CSS and have no palette block.

### C-P3 - structural: extend R05's compiled theme pipeline

- **Where it changes:** `src/tailwind.theme.css` (or a new Tailwind `@layer components` entry imported by
  `src/tailwind.lib.css`) declares the `.dcf-container*` and alert animation rules; `scripts/build-lib-css.mjs`
  recompiles `src/assets/core.css`; `scripts/bundle-styles.mjs` copies images.
- **Blast radius:** R05-owned Tailwind entries, the generated `src/assets/core.css` (68 KB) and the theme drift
  contract; every later component adds rules to the shared theme entry.
- **Pros:** one compiled stylesheet; Tailwind utilities and the custom classes compile together.
- **Cons:** edits R05's target paths outside the row's surface, changes the drift-checked theme sources and the
  generated core (a huge diff), and puts component rules in the shared foundation instead of beside the component.
- **Risk:** medium; ownership violation and a noisy generated diff.

### Judgement

**Chosen: C-P2.** The copied class strings and the asset paths are the contract; keeping the rules beside the
component that owns them is the smallest faithful port and ships through the existing bundle script. C-P1 loses the
theme slots and the keyframes; C-P3 edits R05's generated and drift-checked foundation files for no consumer benefit.
