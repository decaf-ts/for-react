# Reference delta - R33 demo-and-release-close

- Reference: `../for-angular` (`DECAF-26_newForAngular`), HEAD `285fee53321e29ddbbb66ff312ebe9fd149a1342`.
- Roadmap pin: `b618a724`. The reference moved after the pin; the delta over the R33 paths is below.
- Read-only; no file in `../for-angular` was written.

## Delta `b618a724..285fee53` on the R33 paths

| Path | Change | R33 effect |
| --- | --- | --- |
| `src/app/AppRoutes.ts` | +9 lines: `features/graph` child gets `showMenu: false`; new top-level `graph` alias route with `showMenu: false`, no menu entry | Graph is out of the for-react program (AD-010); the demo route table has no graph route. No React change. |
| `src/app/app.component.ts` | `ShellModel` drops `inset: true`; the page is full-bleed on desktop and the menu is only open or closed (`hoverable: false`) | React demo passes `model={new ShellModel({ menu: new ShellMenu({ hoverable: false }) })}`-shaped config to `DecafShell`; no `inset` prop exists on the React `ShellModel` (it is `ShellModel` menu config); matches the full-bleed default. |
| `src/app/components/menu-footer/*` | Demo menu-footer component restyled with theme/README | For-react demo has no menu footer (footer slot of `DecafShell` stays empty); deferred with the page-feature ports. |
| `src/lib/components/menu/theme.ts`, `menu.component.spec.ts`, `menu/README.md`, `imenu/README.md` | Menu theme/docs/spec updates for the new node-view/theme slots | R15 library code is already shipped in for-react; R33 does not touch `src/lib`. Recorded as observation; R16 owns library close. |
| `src/app/pages/graph/**` | Large graph editor work | Out of the for-react program (AD-010). |

## Earlier pin delta relevant to the R33 paths (`b618a724` base)

- Route table shape: `@uiroutes()` class with `@uipage` fields (`path`, `loadComponent`, `menu: { label, icon }`,
  `showMenu`, `showHeader`, `redirectTo`, `pathMatch`), root `''` redirecting to `login`, `login` with
  `showMenu: false` and `showHeader: false` (`src/app/AppRoutes.ts:40-57`).
- Shell composition: `AppComponent` builds `new ShellModel({ menu: new ShellMenu({ hoverable: false }) })` and the
  template renders only `<ngx-decaf-shell [model]="shell"></ngx-decaf-shell>` (`src/app/app.component.ts:1-17`,
  `src/app/app.component.html:1`).
- Route snapshot wiring in Angular happens through `provideDecafRoutes(AppRoutes, { reuseStrategy:
  IonicRouteStrategy })` in `src/app/app.config.ts:67`; for-react has no `provideDecafRoutes` equivalent, so the demo
  wires `RgxMenuService.setRouteSnapshot` from `demo/components/RouteSync.tsx` (flagged).
- Nav labels and footer: `appMenuFilter` in `src/app/pages/access/access.ts` filters the menu by access rules;
  for-react demo has no access rules and uses the route table's own `menu` metadata.
- React demo pages (R13-R32) keep the current for-react page components; for-angular page feature ports (access,
  graph, reports, new scrum/storyboard pages) are deferred (owner decision) and out of R33.

## Skills delta observed

No new or renamed for-angular skill matching the R33 paths: `decaf-angular-pages`, `decaf-angular-route-access`,
`decaf-angular-providers`, `decaf-angular-styling`, `decaf-angular-testing`, `decaf-angular-storybook` and
`decaf-angular-consumer-migration` exist at the reference; for-react has only `decaf-react-component` locally.
