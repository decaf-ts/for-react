# DecafShell (`ngx-decaf-shell`)

Guide for LLM agents using this component. Read this before writing consumer code or touching
the component internals.

## What it is

Application shell layout: an `IonSplitPane` hosting the lateral `DecafIMenu` (route-driven
items) beside a content column with the shared `DecafHeader` on top and the
`IonRouterOutlet` (or a custom `main` node) below. Configuration comes from a `ShellModel`
instance, a registered model name, or a repository record resolved by `modelId`; class
defaults apply when nothing resolves. Sidebar presentation state and visibility stay in
`RgxMenuService`; the shell only bridges them.

## Consumer API

```tsx
<DecafShell
  model={shellModel}                 // ShellModel instance or registered name
  modelName="ShellModel"             // repository model name
  modelId="main"                     // reads the record through useRgxModel (READ)
  routes={routes}                    // route table forwarded to the menu
  menuHandlers={{ filter, build, refresh }} // model.menu.filterHandler wins over filter
  menuTop={topNode}                  // forwarded above the menu items
  menuMain={panelNode}               // replaces the menu items
  footer={footerNode}                // renders in the menu footer area
  main={<MyOutlet />}                // replaces the default IonRouterOutlet
  theme={{ shell: "custom" }}
  className="extra"
/>
```

Models exported from `ShellModel.ts`: `ShellModel` (`@uimodel('ngx-decaf-shell')`, `id`
default `'main'`, `inset` default `false`, `menu`, `header`, `logo`), `ShellMenu` (`when`
`'(min-width: 1200px)'`, `glassEffect` true, `fixedOnly` false, `collapseButtonPosition`
`'inline'`, `hoverable` true, `borders` `'all'`, optional `filterHandler`), `ShellHeader`
(`showSearch` true, `showThemeButton` true, `showLangButton` `'icon'`, `searchBreakpoint`
`'xl'`, `mobileOnly` false) and `ShellLogo` (`title` `''`, `subtitle` `''`, asset fields,
`logoWidth`, `logoHeight`, `iconSize`, `alt`). `theme.ts` exports `IShellTheme`,
`shellTheme` (4 slots) and `SHELL_CONTENT_ID = 'dcf-shell-main'`.

### Behavior contracts

- **Split pane**: `contentId` is `SHELL_CONTENT_ID`; `when` comes from the model's menu
  configuration; classes `dcf-collapsed`, `dcf-fixed` (from the menu service snapshot) and
  `dcf-shell-inset` (from `ShellModel.inset`).
- **Visibility bridge**: `DecafIMenu` renders only while `menuService.visible` is true;
  `DecafHeader` renders only while `headerVisible` is true. The content column carries the
  `shell` slot, `shellFull` when the menu is hidden and the caller `className`.
- **Header buttons**: `showBackButton` is `!!operation`; `showMenuButton` is
  `!operation || (operation === 'read' && !modelId)`.
- **Model resolution**: a model instance wins immediately; a string sets `modelName`; a
  non-empty `modelId` reads the repository through `useRgxModel` pinned to `read` once the
  repository resolves; unresolved records keep the defaults; async writes stop after unmount.
- **Menu bridge**: `collapsed`/`fixed` come from the menu service snapshot and changes write
  back through `menuService.setMenuState`; `menuConfig.filterHandler` wins over
  `menuHandlers.filter`; `build` and `refresh` pass through.
- **Content places**: the logo (`DecafLogo`) is projected into the imenu header with the
  current `collapsed` state; `menuTop` and `menuMain` pass to the imenu; `footer` renders in
  the menu footer; `main` replaces the default `IonRouterOutlet`.
- **Inset mode**: `shell.css` carries `--dcf-shell-inset-gap: 0.5rem`,
  `--dcf-shell-inset-radius: 0.5rem` and `--dcf-shell-inset-frame-color` (light
  `--dcf-color-gray-0`, dark `--dcf-color-gray-10`), paints the frame and draws the page
  column as an inset panel with a contrast-verified menu text colour (>= 4.5:1 in both
  palettes).
- **CSS**: `shell.css` is plain structural CSS with no hex/rgb literals; stories import the
  sheet themselves and the component does not import CSS.

## Gotchas (do not regress)

- The shell never keeps its own copy of `collapsed`/`fixed`/`visible`/`headerVisible`; read
  them from the menu service snapshot.
- Missing fields on repository records fall back to the nested model defaults (`ShellMenu`,
  `ShellHeader`, `ShellLogo` classes are copied over the record values).
- `ShellModel.menu.filterHandler` is a runtime function; repository records cannot carry it.
- Do not close the desktop pane through `menuController` from the shell; the imenu owns that.
- `theme` merges one level deep via `mergeTheme`.

## Testing

Spec: `tests/unit/components/shell.spec.tsx`.

Story: `src/lib/components/structure/shell/DecafShell.stories.tsx`.
