# Reproduction — demo layout parity at base `dddbcf4`

Surface: Vite dev server `npx vite --host 127.0.0.1 --port 8111` from the working folder, driven by
Playwright (Chromium) on `http://127.0.0.1:8111`. Reference `../for-angular` is read-only: it was
not served (a dev server / `ng build` writes `.angular/cache` and `dist/` outside this working
folder). Reference expectations therefore cite reference source lines (see `discrepancies.md`).

Screenshots saved under `evidence/`:

- `head-dashboard-1440.png` — `/` at 1440×900, light, before any layout fix.
- `head-dashboard-1280.png` — `/` at 1280×900, light.
- `head-dashboard-375.png` — `/` at 375×812, light, menu closed.
- `head-mobile-menu-open-375.png` — `/` at 375×812 after clicking the header menu button.
- `head-steps-form-1440.png` — `/steps-form` at 1440×900 (blank viewport).

## 1. Content flush, no page padding/max-width

DOM measurements on `/` at 1440×900:

| Element | x | y | width | height | padding | max-width |
| --- | --- | --- | --- | --- | --- | --- |
| `ion-menu` | 0 | 0 | 403.1875 | 900 | 0 | `28%` |
| `aside.dcf-menu-panel` | 0 | 0 | 240 | 900 | 0 | none |
| `.dcf-shell` | 403.1875 | 0 | 1036.8125 | 900 | 0 | none |
| `header.dcf-header` | 403.1875 | 0 | 1036.8125 | 64 | `0px` | none |
| `ion-router-outlet` | 403.1875 | 64 | 1036.8125 | 836 | 0 | none |
| `.app-page` | 403.1875 | 64 | 1036.8125 | 1170.14 | `0px` | none |

At 1280×900: `ion-menu` x=0 w=358.39 (`28%`), `aside` w=240, `.dcf-shell` x=358.39
w=921.61, `header` pad 0, `.app-page` x=358.39 pad 0. No `.dcf-container`, `.dcf-card` or
`[data-testid="decaf-page"]` element exists in the DOM.

Cause candidates confirmed in source:

- Every demo page is a plain `<section className="app-page …">` (`demo/pages/DashboardPage.tsx:12`,
  and the other 17 page wrappers listed in `discrepancies.md`) with `demo/styles.css:104-108`
  `.app-page { display:flex; flex-direction:column; gap:1rem }` — no `IonContent`,
  `DecafContainer`, `DecafCard` or `DecafCardTitle`.
- `demo/styles.css:10-16` overrides `ion-router-outlet { overflow-y:auto; contain:none }` because
  the pages are plain sections, not `ion-content` pages.
- Reference wraps default pages in `IonContent fullscreen` → `ngx-decaf-container` →
  `ngx-decaf-card` → `ngx-decaf-card-title` (`../for-angular/src/lib/components/page/page.component.html:1-46`),
  whose `.dcf-container` has `max-width:1200px; margin:auto; padding-inline:15/30/40px`
  (`../for-angular/src/lib/components/container/container.component.scss:12-38`) and `ngx-decaf-page`
  renders it for every route.

## 2. Sidebar 403 px wide on desktop (28 % viewport)

Measured: `ion-menu` computed `width: 403.1875px` (1440) / `358.39px` (1280), `max-width: 28%`,
computed `--width: 304px`; `aside.dcf-menu-panel` is 240px, leaving a 163px transparent strip
between the 240px panel and the content start at x=403.19 (visible in `head-dashboard-1440.png`).

Cause (confirmed):

- Reference `ionic.scss` draws the desktop menu overlay/pinned/mobile geometry under the Angular
  host selector `ion-split-pane ngx-decaf-imenu > ion-menu…`
  (`../for-angular/src/assets/theme/overrides/ionic.scss:850-923,925-1123`). The React DOM has no
  `ngx-decaf-imenu` element: `DecafShell` renders `IonSplitPane` → `DecafIMenu` → `IonMenu` (an
  `ion-menu.dcf-imenu`), a direct child of the split pane
  (`src/lib/components/structure/shell/DecafShell.tsx:229-290`,
  `src/lib/components/imenu/DecafIMenu.tsx:490-578`). Every structural rule in that block is dead in
  React; Ionic's shadow `:host` defaults (`270px`/`28%`, `--width:304px`) win.
- The same dead block carries the mobile drawer width (`--dcf-sidebar-width-mobile: 288px` and
  `aside { width:100%; max-width:100% }`, `ionic.scss:911-923`), the collapsed rail width
  `48px` (`:879-882`), the pinned state (`:883-887`), the `hoverable:false` relative state
  (`:1079-1103`) and the split-pane main margin (`:894-901,1103-1105`).
- `src/assets/theme/overrides/ionic.scss` must stay byte-identical to the reference
  (`scripts/check-theme-drift.mjs:22-27`; `tests/unit/styling/theme-drift.spec.ts`), so the fix
  cannot edit that file; React needs its own structural rules in the component sheets.

## 3. Header flush, no inner spacing

Measured `header.dcf-header` computed `padding-left: 0px`, `padding-top: 0px`,
`border-bottom-width: 0px` despite class `px-3.75 py-3 border-b … min-[640px]:px-7.5 min-[992px]:px-10`
(`src/lib/components/structure/header/theme.ts:42-43`). The utilities exist in the compiled
Tailwind sheet (`.px-3\.75{padding-inline:calc(var(--spacing)*3.75)}`), but a probe element with
`class="px-3.75 border-b py-3"` also computes `padding-left: 0px`, `border-bottom-width: 0px`.

Cause (confirmed): CSS cascade-layer order.

- `demo/main.tsx:6` imports `../src/assets/theme/overrides/ionic.css` **before** `./tailwind.css`
  (`:7`). `ionic.css:1020` has an unlayered-from-Tailwind `@layer utilities { … }` block, so it
  declares layer `utilities` first. Tailwind's sheet (`demo/tailwind.css` → `src/tailwind.css`) then
  declares `@layer properties; @layer theme, base, components, utilities;` (`tailwindcss v4.3.5`),
  which fixes the order as `utilities < properties < theme < base < components`.
- Tailwind's preflight (`@layer base`, `* { padding:0; border-width:0 }`) then wins over
  `@layer utilities`. Reference loads `src/tailwind.css` before `src/assets/theme/overrides/ionic.scss`
  (`../for-angular/angular.json:76-85`: `src/assets/main.scss`, `src/tailwind.css`, …, `ionic.scss`),
  and Storybook already does the same (`tests/unit/styling/storybook-config.spec.ts:38-42`).

## 4. Logo clipping in menu header

`head-dashboard-1440.png`: the menu header shows the 84×24 Decaf wordmark image followed by the
text block `Decaf` / `for-react demo`, overflowing the 240px panel and clipped by
`dcf-menu-header-brand … overflow:hidden`.

Cause: `demo/App.tsx:38-41` passes `logo: new ShellLogo({ title: "Decaf", subtitle: "for-react demo" })`;
the reference shell model sets only the menu (`../for-angular/src/app/app.component.ts:18`
`new ShellModel({ menu: new ShellMenu({ hoverable: false }) })`), so the logo renders the image
only (`../for-angular/src/lib/components/utils/logo/logo.component.html:60-69` skips both text spans
when empty). Also `public/assets/images/` lacks `decaf-logo-icon.svg` (reference has it at
`../for-angular/src/assets/images/decaf-logo-icon.svg`; the built-in collapsed icon path
`assets/images/decaf-logo-icon.svg` is referenced at `src/lib/components/utils/logo/DecafLogo.tsx:22`).

## 5. Mobile menu open covers content

At 375×812 before the click: `ion-menu` `display:none`, `aside` 0×0, `.dcf-shell` 0..375, header 375
(`head-dashboard-375.png`). After clicking `button.dcf-header-menu-toggle`:

- `ion-menu.show-menu`: x=0, y=0, **w=375** (full viewport), computed `--width: 304px`,
- `aside.dcf-menu-panel`: w=240 (not 288 / 100%),
- `.dcf-shell` still 375 under the overlay (`menu-content-open`), no visible backdrop in the
  screenshot, and a 135px menu-background strip fills the rest of the drawer.

Cause: same dead Angular selector block (`ionic.scss:911-923`): the mobile `--width: 288px` and
`aside { width:100%; max-width:100% }` rules never match the React DOM.

## 6. `/steps-form` white screen

Navigated to `/steps-form` at 1440×900: `document.body.innerText === ""`, `.app-page` absent,
screenshot `head-steps-form-1440.png` is blank. Console error:

```
Error: Property 'page' is required and greather than 0 on name
    at RgxFormService.addControlFromProps (http://127.0.0.1:8111/src/lib/engine/RgxFormService.ts:346:23)
    at RenderTree.build (http://127.0.0.1:8111/src/lib/engine/render-tree.ts:500:28)
    at RenderTree.build (http://127.0.0.1:8111/src/lib/engine/render-tree.ts:520:32)
    at RgxRenderingEngine.renderNode (http://127.0.0.1:8111/src/lib/engine/RgxRenderingEngine.tsx:362:21)
    at useRgxRenderable (http://127.0.0.1:8111/src/lib/hooks/useRgxRenderable.ts:215:51)
    at FieldsetLayout (http://127.0.0.1:8111/src/lib/components/fieldset/DecafFieldset.tsx:75:24)
```

(`RgxFormService.ts:487` in the source line numbers carried by the repo; the served stack reports
`:346:23` after the dev transform.)

Cause (confirmed in source):

- `SteppedForm` is a `pages: 3` wizard (`demo/forms/SteppedForm.ts:12-30`) whose first page child is
  a `ngx-decaf-fieldset` (`:33-36`). The wizard registers page 1 in an `RgxFormArray`
  (`RenderTree.build` → `RgxFormService.addControlFromProps`, `src/lib/engine/RgxFormService.ts:458-495`).
- The fieldset re-renders its active page through a synthetic `ngx-decaf-layout` node
  (`DecafFieldset.tsx:923-944`) and `FieldsetLayout` → `useRgxRenderable` (`:249-259`). The
  wrapper's props omit the fieldset node's `page` and `childOf` (and `pages`).
- `RenderTree.build` recurses into the rebuilt children with that wrapper as parent
  (`src/lib/engine/render-tree.ts:542-567,715-720`); for a child with `path`/`childOf`
  (e.g. `category.name`) `addControlFromProps` sees `parentPages` (from `session.parentProps`
  `{ pages: 3 }`, `render-tree.ts:648-651`) and `props.childOf = "category"` ≠
  `parentProps.childOf = undefined` with no `page` on either → throws the message at
  `RgxFormService.ts:478-490`.
- In Angular the fieldset active-page layout is rendered from the parent-provided children inside
  the already-built wizard page, without re-running the paged-parent registration check
  (`../for-angular/src/lib/components/fieldset/fieldset.component.ts:1090-1122` and
  `fieldset.component.html:56-79`; the template passes `parentForm` explicitly).

## 7. `/list-model` console error

Console on `/list-model`:

```
[ERROR] <ion-infinite-scroll> must be used inside ion-content.
[WARNING] Deprecated "String" type in options  (x2)
```

Cause: the demo page is a plain `<section className="app-page">` (`demo/pages/ListModelPage.tsx:42`),
not inside `IonContent`; `DecafList` renders `IonInfiniteScroll` for `type="infinite"`
(reference pages always render inside `ion-content`, e.g.
`../for-angular/src/lib/components/page/page.component.html:1` and every custom page template).

## 8. Missing pages / routes and reference demo roster

Reference `AppRoutes.ts` declares 57 `path` entries (52 routes plus aliases/redirects); the
for-react demo declares 22. Full comparison in `reference-inventory.md`. The shell menu in the
reference also groups routes under `features`, `builders`, `demos`, `layouts`, `handlers` and shows a
sticky `AppMenuFooterComponent` logout (`../for-angular/src/app/components/menu-footer/app-menu-footer.component.html:1-19`,
wired in `../for-angular/src/app/app.config.ts:71`); the for-react demo has a flat menu with no
footer.
