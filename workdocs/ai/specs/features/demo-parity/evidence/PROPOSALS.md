# Fix proposals — three lenses per fork

Three lenses, generated before judging: P1 minimal/local, P2 at the boundary, P3 structural.
Chosen lens recorded in `REPORT.md` `## Decision`.

## Fork 1 — where the React menu structural geometry lives (discrepancy B3/B4/B5)

Cause: `src/assets/theme/overrides/ionic.scss:850-1123` targets the Angular host
`ngx-decaf-imenu > ion-menu` / `ngx-decaf-icon` / `.split-pane-main`. React DOM
(`DecafShell.tsx:229-290` → `IonSplitPane` → `IonMenu.dcf-imenu`) has no such wrapper. The file is
frozen byte-identical to `../for-angular` by `scripts/check-theme-drift.mjs`, so it cannot be edited.

- **P1 minimal/local** — add a demo-only block in `demo/styles.css` with `.dcf-imenu` rules copied
  from `ionic.scss:850-923,1079-1105` and import `imenu.css`. Fastest diff, but the library consumer
  outside this demo still gets a 403px menu; the demo sheet duplicates component geometry and
  breaks again on any shell change.
- **P2 at the boundary** — rewrite the Angular-host selectors as React-native selectors inside the
  own component stylesheets: `src/lib/components/imenu/imenu.css` (`ion-menu.dcf-imenu` geometry
  desktop/mobile, z-index, `--width`, aside width, transitions, no-hover relative, collapsed rail)
  and `src/lib/components/structure/shell/shell.css` (`.dcf-shell` margin-left for expanded / 0 for
  `dcf-fixed` and `dcf-imenu-no-hover`), plus state rules for React markup emitted by
  `menu/theme.ts`/`DecafIcon` (collapse label hidden when collapsed, pin rotation, header column
  for `below`, rail icon centering). Demo imports `imenu.css` in `demo/styles.css`. Keeps theme-drift
  untouched, and the library owns its own DOM's geometry.
- **P3 structural** — add a React `MenuHost` wrapper component whose DOM mirrors the Angular
  `ngx-decaf-imenu` element so `ionic.scss` selectors apply verbatim. Removes duplicate CSS, but
  every Angular host selector (`ngx-decaf-imenu`, `ngx-decaf-icon`, `slot`, `.split-pane-main`)
  would still need DOM parity (`ion-split-pane :has(> ngx-decaf-imenu)` impossible without
  custom element or class), and a custom element changes the public DOM contract and component
  tree for tests/snapshots. Largest blast radius for no behavioural gain.

**Judged: P2.** P1 leaves the library broken; P3 changes the public DOM contract to chase Angular
selectors. P2 is the smallest change at the component boundary where the geometry belongs.

## Fork 2 — how the demo pages get the reference page frame (discrepancy C1/C2/C3/C4/C5/C6)

- **P1 minimal/local** — add padding/max-width rules to `.app-page` in `demo/styles.css`
  (`padding: 30px 15px; max-width: 1200px; margin: 0 auto`). Smallest diff, but diverges from the
  reference structure (`ion-content` scroller + `DecafContainer` + `DecafCard`), keeps the
  `ion-router-outlet { overflow-y:auto }` patch, and cannot fix the `/list-model` `ion-infinite-scroll`
  warning (needs a real `ion-content` ancestor). The reference host-style `max-width:1400px` in the
  old `.app-content` is not the current reference (1200px container content-box), so copying it is
  also wrong by 200px.
- **P2 at the boundary** — give each existing demo page the same frame as the reference host pages:
  an `ion-content fullscreen` root → `DecafContainer` (or `DecafPage` where the page is a plain
  single-card page) → `DecafCard` → `DecafCardTitle className="mb-6"`. Use `DecafPage` where its
  fixed shape matches (title + renderer); keep custom page-specific markup for `LoginPage`
  (reference `.dcf-login-page` flex/15vh layout), `ModelPage` (`max-width:56rem`), `DashboardPage`
  (dashboard layout), `ListModelPage` (list in `ion-content`). Drop the outlet overflow workaround
  in `demo/styles.css:10-16`. This mirrors `page.component.html:1-46` and the custom reference
  pages without porting deferred features.
- **P3 structural** — port the full `model/:modelName/:operation/:modelId` route engine and every
  reference custom page (`layout-replica`, `form-elements`, ...) so all pages render through the
  generic model route. Out of this parity lane (page-feature ports, deferred); much larger scope
  and touches `src/lib` routing.

**Judged: P2.** P1 cannot fix the infinite-scroll warning and keeps visual drift; P3 is a page
feature program, not layout parity.

## Fork 3 — the `/steps-form` fieldset crash (discrepancy E1)

- **P1 minimal/local** — make `RgxFormService.addControlFromProps` skip the throw when the child
  is inside a re-rendered synthetic layout, or special-case `ngx-decaf-layout` with `parentForm`.
  One-line guard in the engine, but the engine no longer enforces its documented orphan rule and
  the underlying missing context remains (a child field set rendered without `page` would not
  register at the right page). Existing test `tests/unit/engine/forms/form-service.spec.ts:439`
  pins the throw, so P1 must weaken an existing contract.
- **P2 at the boundary** — propagate the fieldset node's context (`page`, `childOf`, `pages`) from
  the parent `DecafFieldset` node into the synthetic layout props built by `activeDefinition`
  (`DecafFieldset.tsx:923-944`; and `visibleChildDefinitions`/`activatePage` where child props are
  cloned) so `RenderTree.build` hands the same parent context to `addControlFromProps` that the
  first render had. The engine keeps its orphan rule, the bug is fixed where context is lost, and a
  regression test mounts a paged wizard with a nested fieldset and asserts the active page renders
  without the throw.
- **P3 structural** — split the fieldset active-page view out of the form renderer (dedicated
  non-registering render pass, or pre-register controls once and skip re-registration on re-render).
  Cleanest long-term engine model, but rewrites `RenderTree.build`/form registration semantics across
  every renderer and is a `src/lib` engine refactor far beyond layout parity.

**Judged: P2.** P1 weakens an engine contract guarded by a test; P3 is an engine rewrite. P2
restores the lost parent context at the fieldset boundary.

## Fork 4 — default route and menu model

Options: (a) keep `/` as dashboard, add `/dashboard` alias + menu changes only for existing pages;
(b) mirror reference root `''` → redirect `login`, move dashboard to `dashboard`, add
`menu.logout` footer and group menu model for existing pages, leave deferred routes out.

Judged: **P2 = option (b)** — reference `AppRoutes.ts:42-43` and `app.config.ts:71` define root
redirect to login and a menu footer; parity of the shell includes this. Deferred routes stay out
of scope, so menu groups only list routes we have. Flagged as a decision for the owner
(`DECISION FLAGGED FOR REVIEW` in `REPORT.md`) because it changes the demo's landing page.
