# R15 shell lane — S5-S7 toggles, not-found, menu, imenu, header and shell evidence

Date: 2026-12-30
Task: R15 lane C slices S5-S7 per
`workdocs/ai/specs/features/routes-page-shell/{plan.md,checks.md,IMPLEMENTER-PROMPT.md}` and the
`R15 shell lane` prompt (`prompts/for-react-r15-shell.md`). Base: `d42839210fd30e6b0f590e90489b445699e421cd`
with the uncommitted R13/R14, route base (S1-S3) and concurrent page lane (S4) work preserved.

Code index: not used: no `.codegraph/` or `graphify-out/` index exists in this checkout; the
prompt's code map (`No index available; use the paths below.`) was followed.

## What changed

Created (exclusive scope only; no barrels, registrations, routes, page files, REPORT.md or other
shared files touched; no commits, push, install, build, worktree or delegation):

### S5 — language toggle, theme toggle and not-found

- `src/lib/components/utils/lang-toggle/theme.ts` — `ILangToggleTheme` and `langToggleTheme`
  (3 slots, byte-equal to for-angular `ab55080e`).
- `src/lib/components/utils/lang-toggle/DecafLangToggleButton.tsx` — `DecafLangToggleButton`
  (`ngx-decaf-lang-toggle-button` tag): icon/full modes, dropdown, translated aria label and
  `aria-expanded`, `translate.use(code)` switch with queued `RgxStorage` writes under
  `DCF_LANG_STORAGE_KEY` in write order without delaying the switch, re-selection closes without
  writing, borders/fill/shape/size props and theme override; composes `DecafButton`,
  `DecafDropdown`, `DecafDropdownItem`, `DecafIcon`.
- `src/lib/components/utils/lang-toggle/README.md`,
  `src/lib/components/utils/lang-toggle/DecafLangToggleButton.stories.tsx` (stories `Default`,
  `Icon`, `Full`, `InHeader`, `DarkMode`, `ThemeOverride`).
- `src/lib/components/utils/theme-toggle/theme.ts` — `IThemeToggleTheme` and
  `themeToggleTheme` (2 slots, byte-equal to `ab55080e`).
- `src/lib/components/utils/theme-toggle/DecafThemeToggleButton.tsx` —
  `DecafThemeToggleButton` (`ngx-decaf-theme-toggle-button` tag): media service dark state,
  `toggleDarkMode` click, theme-dependent translated aria label and 20px `sun`/`moon` icon
  props, borders/fill/shape/size and theme override.
- `src/lib/components/utils/theme-toggle/README.md`,
  `src/lib/components/utils/theme-toggle/DecafThemeToggleButton.stories.tsx` (stories
  `Default`, `WithBorder`, `ThemeReactionShowcase`, `DarkMode`, `ThemeOverride`).
- `src/lib/components/utils/not-found/theme.ts` — `INotFoundTheme` and `notFoundTheme`
  (1 slot, byte-equal to `ab55080e`).
- `src/lib/components/utils/not-found/DecafNotFound.tsx` — `DecafNotFound`
  (`ngx-decaf-not-found` tag): translated title/message/back button, inline 404 artwork with
  `role="img"` and `aria-label="404"` plus `text-error-500`, danger `DecafButton` navigating
  `homeRoute`, conditional `© <year> - <appName>` footer and theme override.
- `src/lib/components/utils/not-found/README.md`,
  `src/lib/components/utils/not-found/DecafNotFound.stories.tsx` (stories `Default`,
  `WithAppName`, `DarkMode`, `ThemeOverride`).
- `tests/unit/components/lang-toggle.spec.tsx` (4 cases), `theme-toggle.spec.tsx` (3 cases),
  `not-found.spec.tsx` (3 cases).

### S6 — menu, menu list and builder

- `src/lib/components/menu/menu.builder.ts` — `builMenu(routes)` and
  `filterRoutes(routes, filter)`: labels from `menu.label` or path, promotion of menu children
  of routes without `menu`, absolute URL joins across ancestors, exclusion of `**`, redirects,
  `:` parameter segments and CRUD role segments, separator default for menu routes with menu
  children unless `separator: false`, no-menu children omitted, `icon`/`color`/`activeWhen`/
  `footer` copied, duplicate URLs first-declared wins while separators without URL survive,
  non-mutating subtree filter awaiting async filters. Exports `IDcfRouteOptionsMenu`,
  `IDcfRouteOptions`, `IDcfMenuItem`, `MenuFilterHandler`, `MenuBuildHandler`,
  `MenuRefreshHandler`, `filterRoutes`, `builMenu`.
- `src/lib/components/menu/theme.ts` — `IMenuTheme` and `menuTheme` (30 slots, byte-equal to
  `ab55080e`, separator sizing included) plus `MENU_FALLBACK_ICON = 'ti-file'`.
- `src/lib/components/menu/menu.css` — panel containment and `grid-rows-[0fr]` /
  `grid-rows-[1fr]` fallback rules, no colour literals.
- `src/lib/components/menu/DecafMenuList.tsx` — recursive renderer with leaves (`Link` inside a
  React Router context, `<a>` otherwise), separator buttons/headings with aria wiring,
  independent dropdowns, active/ancestor state classes, collapsed rail dots marker and fallback
  icon, depth indents and `dcf-menu-child-group` closed class.
- `src/lib/components/menu/DecafMenu.tsx` — `useDecafMenuController` shared controller hook and
  `DecafMenu` (`ngx-decaf-menu` tag, no Ionic): route build pipeline (filter then builder),
  sequence guard, single logged build error keeping previous items, explicit items bypass,
  handler-change refresh, refreshHandler subscription with teardown, `RgxMenuService`
  registration/unregistration, three-state `toggleCollapse` persisted through
  `persistMenuState`, `toggleExpanded`, `fixedOnly`, `matchMedia` breakpoint reset,
  `SidebarToggle` event per collapsed change, active-route resolution (exact URL first then
  `activeWhen` first-segment prefix), footer split with nested lifting and empty group
  dropping, projected `header`/`top`/`main`/`footer` nodes, ARIA keyboard navigation
  (ArrowDown/Up/Home/End/ArrowRight/ArrowLeft/Escape), React 19 `ref` imperative handle.
- `src/lib/components/menu/README.md`,
  `src/lib/components/menu/DecafMenu.stories.tsx` (stories `Default`, `Collapsed`,
  `WithFilter`, `ActiveRoute`, `Fixed`, `Empty`, `WithFooterItems`, `WithProjectedFooter`,
  `NarrowViewport`, `DarkMode`, `MenuMain`, `MenuTop`).
- `tests/unit/components/menu-builder.spec.ts` (5 cases), `tests/unit/components/menu.spec.tsx`
  (11 cases).

### S7 — header, imenu and shell

- `src/lib/components/structure/header/theme.ts` — `IHeaderTheme` and `headerTheme` (6 slots,
  byte-equal to `ab55080e`), `header.css` flattened structural rules (height token, button
  flex, search min-width, split-pane menu toggle hiding).
- `src/lib/components/structure/header/DecafHeader.tsx` — `DecafHeader` (`ngx-decaf-header`
  tag, no Ionic import): fixed order menu toggle → back button → `start` → title `<h1>` →
  `end` → controls (searchbar with shortcut badge, theme toggle, language toggle), shared
  `RgxMenuService.toggle(menuId)`, back modes (function invoked, string navigated through the
  router, unset history back), breakpoint search classes, independent controls, theme override.
- `src/lib/components/structure/header/README.md`,
  `DecafHeader.stories.tsx` (stories `Default`, `BackButton`, `WithSearch`, `Bare`, `Slots`,
  `DarkMode`, `ThemeOverride`).
- `src/lib/components/imenu/theme.ts` — `IMENU_HOVER_OPEN_DELAY = 200`,
  `IMENU_HOVER_CLOSE_DELAY = 1000`, `CollapseButtonPosition`, `MenuBorders`, constants equal to
  `ab55080e`.
- `src/lib/components/imenu/imenu.css` — flattened rail/glass/inset/border/padding structural
  rules from the reference SCSS with React class hooks and no colour literals.
- `src/lib/components/imenu/DecafIMenu.tsx` — `DecafIMenu` (`ngx-decaf-imenu` tag) reusing the
  shared menu controller inside an `IonMenu` bound to `contentId` (`uid || contentId`),
  `menuId`, `type`, `side`, `swipeGesture`, `disabled`, classes `dcf-imenu`,
  `dcf-imenu-glass`, `dcf-collapsable`, `dcf-collapsed`, `dcf-fixed`, `dcf-imenu-no-hover`;
  inline collapse button borders resolution, below-breakpoint drawer control through
  `menuController.toggle/close` only when `autoCloseOnNavigate`, desktop pane in-place open
  and no leaf close, debounced hover expansion/collapse (window leave stays open), focusin/
  focusout with `:focus-visible` hold and pointer interaction guard, `hoverable: false`
  two-state mode restoring the saved choice from `RgxMenuService`.
- `src/lib/components/imenu/README.md`,
  `src/lib/components/imenu/DecafIMenu.stories.tsx` (stories `Default`, `CollapsedRail`,
  `Pinned`, `GlassOff`, `Drawer`, `InteractiveStates`, `ExpandedUnpinned`,
  `RailSeparatorMarkers`, `CollapseButtonInline`, `CollapseButtonBelow`, `BordersNone`,
  `BordersTop`, `BordersBottom`, `BordersAllBelow`, `HoverableFalse`, `RailFallbackIcon`,
  `DarkMode`, `MenuMain`, `MenuTop`, `TokenOverride`).
- `src/lib/components/structure/shell/ShellModel.ts` — `ShellMenu`, `ShellHeader`, `ShellLogo`
  and `ShellModel` (`@uimodel('ngx-decaf-shell')`) with reference defaults and `ModelArg`
  constructors.
- `src/lib/components/structure/shell/theme.ts` — `IShellTheme`, `shellTheme` (4 slots,
  byte-equal to `ab55080e`) and `SHELL_CONTENT_ID = 'dcf-shell-main'`.
- `src/lib/components/structure/shell/shell.css` — flattened shell/header/content/inset rules,
  inset tokens `--dcf-shell-inset-gap: 0.5rem`,
  `--dcf-shell-inset-radius: 0.5rem`, `--dcf-shell-inset-frame-color` light
  `var(--dcf-color-gray-0)` / dark `var(--dcf-color-gray-10)`, forced-colors outline and no
  colour literals.
- `src/lib/components/structure/shell/DecafShell.tsx` — `DecafShell` (`ngx-decaf-shell` tag):
  `IonSplitPane` (`contentId`, `when`, `dcf-collapsed`/`dcf-fixed`/`dcf-shell-inset`),
  `DecafIMenu` only when `menuService.visible`, `DecafHeader` only when `headerVisible`,
  header button rules from operation/modelId, `DecafLogo` projected into the menu header,
  default `IonRouterOutlet` replaced by `main`, `menuTop`/`menuMain`/`footer` forwarded,
  model instance wins, string sets `modelName`, non-empty `modelId` reads the repository
  through `useRgxModel` pinned to READ, cancels async writes after unmount, collapses/fixed
  bridge both ways through `RgxMenuService`, `filterHandler` model precedence over
  `menuHandlers.filter`.
- `src/lib/components/structure/shell/README.md`,
  `DecafShell.stories.tsx` (stories `Default`, `CustomModel`, `MenuOptions`, `FooterItems`,
  `CustomFooterComponent`, `InsetPinned`, `InsetCollapsed`, `InsetPinnedDark`,
  `InsetCollapsedDark`, `MenuMain`, `MenuTop`, `MainContent`).
- `tests/unit/components/imenu.spec.tsx` (8 cases), `header.spec.tsx` (8 cases),
  `shell.spec.tsx` (10 cases).

## Flagged decisions

- DECISION FLAGGED FOR REVIEW: `DecafHeader` back navigation uses the shared
  `RgxRouterService` (`navigate(string)` and `backToLastPage()`) rather than React Router's
  `useNavigate`/`useLocation`, vs importing React Router hooks directly — `useNavigate` throws
  outside a Router and the header must render under `StrictMode` and on the server without
  `window`; `RgxRouterService` pushes/replaces through the History API and dispatches
  `popstate`, which React Router's `BrowserRouter` observes, and it is the same navigation
  service `DecafCard`, `DecafDropdownItem`, `DecafEmptyState` and `DecafNotFound` already use.
  A function `backButtonLink` is invoked as-is. The spec proves the function/string/history
  branches through a spied `RgxRouterService`.
- DECISION FLAGGED FOR REVIEW: `DecafIMenu` opens the desktop pane in place through the
  `IonMenu` element's `open(false)` method (captured through a React 19 `ref`) with
  `menuController.open(id)` as fallback, vs calling `menuController.open(id)` always —
  `MenuControllerI.open(menuId?: string | null)` has no `animated` parameter; the reference
  calls `menuElement.open(false)` for the same reason. The spec proves the in-place call by
  spying the element `open` method across the breakpoint transition.
- DECISION FLAGGED FOR REVIEW: the panel mouseleave handler reads
  `event.nativeEvent.relatedTarget` instead of the React synthetic `event.relatedTarget` and
  treats both `null` and `window` as leaving the window, vs using the synthetic property —
  React's enter/leave plugin rewrites `relatedTarget` to `window` (observed in jsdom for a
  `mouseleave` with `relatedTarget: null`), which would otherwise schedule the hover collapse
  when the pointer leaves the window; the native `mouseout` relatedTarget carries the true
  target (`null` for the window, an element when moving to another node), mirroring the
  reference Angular event.
- DECISION FLAGGED FOR REVIEW: `DecafShell` normalizes the nested `menu`/`header`/`logo`
  configuration by spreading a fresh `ShellMenu`/`ShellHeader`/`ShellLogo` under the resolved
  record values, vs relying on repository records carrying complete nested model instances —
  repository records can omit nested fields and deserialize plain objects; spreading the class
  defaults keeps the documented defaults for missing fields. A model instance is used
  synchronously (`effectiveRecord = modelProp ?? shellRecord`) before the effect runs, so a
  supplied instance wins on the first render and does not trigger a spurious default-config
  menu build with `menuHandlers.filter`; repository records load through `useRgxModel` once
  the repository resolves, keep the defaults when nothing resolves, and discard writes after
  unmount.
- DECISION FLAGGED FOR REVIEW: the header DOM order follows plan door 9 / AC30 (menu toggle →
  back button → `start` → title `<h1>` → `end` → controls), which differs from the for-angular
  template where controls precede the `end` slot — the plan and AC30 are the explicit contract
  and the parity spec asserts the plan order.
- DECISION FLAGGED FOR REVIEW: menu/imenu icons pass `size="1em"` exactly like the reference
  markup while keeping the reference theme font-size classes; the existing `DecafIcon`
  `resolveSvgSize` currently maps `1em` to a 24px SVG, so the rail icon glyph size is driven
  by that existing component behavior instead of the fractional `text-[length:calc(...)]`
  wrapper classes — `DecafIcon` is outside the S5-S7 write scope and was not modified.

## Proofs

Command:
`NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/lang-toggle.spec.tsx tests/unit/components/theme-toggle.spec.tsx tests/unit/components/not-found.spec.tsx tests/unit/components/menu-builder.spec.ts tests/unit/components/menu.spec.tsx tests/unit/components/imenu.spec.tsx tests/unit/components/header.spec.tsx tests/unit/components/shell.spec.tsx`

Observed (verbatim test names and summary):

```
PASS tests/unit/components/lang-toggle.spec.tsx
  DecafLangToggleButton
    ✓ renders the icon-only mode by default and the label in full mode
    ✓ opens and closes the dropdown and reflects aria-expanded
    ✓ switches the active language persists the choice in order and ignores re-selecting it
    ✓ applies borders fill and theme overrides and sizes from --dcf-control-height
PASS tests/unit/components/theme-toggle.spec.tsx
  DecafThemeToggleButton
    ✓ renders the configured light and dark icon names for each theme and the translated aria label
    ✓ toggles the media service theme when clicked
    ✓ applies borders fill and theme overrides and sizes from --dcf-control-height
PASS tests/unit/components/not-found.spec.tsx
  DecafNotFound
    ✓ renders the translated heading danger artwork message and back button
    ✓ navigates to the configured home route and hides the footer without an app name
    ✓ renders the footer with the app name and year and overrides every theme slot
PASS tests/unit/components/menu-builder.spec.ts
  menu.builder
    ✓ labels items from menu label or route path and promotes children of routes without menu
    ✓ joins absolute urls across ancestors and drops wildcard redirect and parameterized routes
    ✓ defaults menu routes with menu children to a separator and respects separator false
    ✓ copies menu icon color activeWhen and footer and dedupes urls first declared wins
    ✓ filters denied route subtrees without mutating the input and awaits async filters
PASS tests/unit/components/menu.spec.tsx
  DecafMenu
    ✓ ships its folder theme parity stories registration and overrides every slot
    ✓ renders explicit items without building and fills the menu from routes through the builder
    ✓ applies the filter before the build handler and rebuilds when handlers change
    ✓ guards async builds against stale results and logs one error keeping previous items
    ✓ registers in the menu service emits SidebarToggle and applies the three state collapse cycle
    ✓ runs matchMedia at the breakpoint resets state below it and keeps fixedOnly pinned
    ✓ renders nav leaves separators and dropdown buttons with translated labels and aria wiring
    ✓ keeps dropdowns independent and tracks the active leaf by exact url then activeWhen
    ✓ renders dots markers fallback icons and depth indents in the collapsed rail
    ✓ splits footer items moves nested ones drops empty groups and honors projected footer and main content
    ✓ moves focus with arrow home end and escape keys across visible items
PASS tests/unit/components/imenu.spec.tsx
  DecafIMenu
    ✓ ships its folder theme parity stories registration and overrides every slot
    ✓ binds the IonMenu shell to content id menu id type side swipe and disabled
    ✓ closes the drawer below the breakpoint on leaf navigation only when autoCloseOnNavigate is true
    ✓ never closes the desktop pane on a leaf click and opens it in place
    ✓ resolves borders all inline to bottom only and keeps an explicit top border
    ✓ debounce expands on mouse enter and collapses on mouse leave to another element
    ✓ keeps the panel open while focus visible content holds it and collapses after focus leaves
    ✓ supports hoverable false two states and restores the saved choice
PASS tests/unit/components/header.spec.tsx
  DecafHeader
    ✓ ships its folder theme parity stories registration and overrides every slot
    ✓ renders the built in order and hides the menu toggle and back button when switched off
    ✓ delegates the menu toggle to the menu service with the menu id
    ✓ navigates back by function route string and history when backButtonLink is set or unset
    ✓ renders the title between the start and end slots
    ✓ switches the search box visibility classes by breakpoint and enables the shortcut badge
    ✓ toggles the theme and language controls independently
    ✓ imports no Ionic element and passes className to the header root
PASS tests/unit/components/shell.spec.tsx
  DecafShell
    ✓ defines ShellModel ShellMenu ShellHeader and ShellLogo defaults and the shell uimodel tag
    ✓ ships its folder theme parity stories registration and overrides every slot
    ✓ renders split pane with imenu header logo and outlet from ShellModel defaults
    ✓ re renders hosted inputs when the model changes and forwards menu options
    ✓ reads model string and repository record by modelId and falls back to defaults
    ✓ removes imenu when visible false and header when headerVisible false
    ✓ binds header back and menu buttons to operation and model id
    ✓ bridges collapsed and fixed state onto split pane and content width classes
    ✓ marks inset mode on the split pane and keeps inset tokens and contrast
    ✓ replaces outlet with main prop and forwards menuTop menuMain and footer
Test Suites: 8 passed, 8 total
Tests:       52 passed, 52 total
```

Counts: lang-toggle 4, theme-toggle 3, not-found 3, menu-builder 5, menu 11, imenu 8,
header 8, shell 10 (fixed counts respected; checks C15-C25).

Command:
`npx tsc --noEmit -p tsconfig.json`

Observed: exit 0 with no diagnostics.

Command:
`npx eslint src/lib/components/utils/lang-toggle src/lib/components/utils/theme-toggle src/lib/components/utils/not-found src/lib/components/menu src/lib/components/imenu src/lib/components/structure/header src/lib/components/structure/shell tests/unit/components/lang-toggle.spec.tsx tests/unit/components/theme-toggle.spec.tsx tests/unit/components/not-found.spec.tsx tests/unit/components/menu-builder.spec.ts tests/unit/components/menu.spec.tsx tests/unit/components/imenu.spec.tsx tests/unit/components/header.spec.tsx tests/unit/components/shell.spec.tsx`

Observed: exit 0 with no lint errors or warnings.

Full `npm run test:all`, `npm run build:prod && npm run test:lib`, `npm run build-storybook`,
`npm run test:circular`, `check-program.mjs` and the Storybook visual check were not run in this
lane run (the lane prompt forbids builds and commits; integration S8 owns the row gates, the
shared barrels/registration and the visual check).

## Documented symbols

- S5: `LangToggleOption`, `DecafLangToggleButtonProps`, `DecafLangToggleButton`,
  `ILangToggleTheme`, `langToggleTheme`; `DecafThemeToggleButtonProps`,
  `DecafThemeToggleButton`, `IThemeToggleTheme`, `themeToggleTheme`; `DecafNotFoundProps`,
  `DecafNotFound`, `INotFoundTheme`, `notFoundTheme` (JSDoc on each exported symbol plus module
  headers and README consumer guides).
- S6: `IDcfRouteOptionsMenu`, `IDcfRouteOptions`, `IDcfMenuItem`, `MenuFilterHandler`,
  `MenuBuildHandler`, `MenuRefreshHandler`, `filterRoutes`, `builMenu`;
  `IMenuTheme`, `menuTheme`, `MENU_FALLBACK_ICON`; `DecafMenuController`,
  `DecafMenuListProps`, `DecafMenuList`; `IDecafMenuControllerOptions`,
  `DecafMenuControllerApi`, `useDecafMenuController`, `DecafMenuHandle`, `DecafMenuProps`,
  `DecafMenu` (JSDoc on each public symbol, internal helpers included, plus README guides).
- S7: `IHeaderTheme`, `headerTheme`, `DecafHeaderProps`, `DecafHeader`;
  `IMENU_HOVER_OPEN_DELAY`, `IMENU_HOVER_CLOSE_DELAY`, `CollapseButtonPosition`, `MenuBorders`,
  `DecafIMenuProps`, `DecafIMenu`; `ShellMenu`, `ShellHeader`, `ShellLogo`, `ShellModel`,
  `IShellTheme`, `shellTheme`, `SHELL_CONTENT_ID`, `DecafShellMenuHandlers`, `DecafShellProps`,
  `DecafShell` (JSDoc on each public symbol, private helper types included, plus README guides).
- Documentation prompts consulted: `skt-code-documenter` skill and
  `<global-ai>/prompts/documentation/typescript/doc.md`.

## Tokens

- implementer: not available (harness exposes no token report for this run)

STATUS: DONE
