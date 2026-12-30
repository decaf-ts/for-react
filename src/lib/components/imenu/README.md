# DecafIMenu

Guide for LLM agents using this component. Read this before writing consumer code or touching
the component internals.

## What it is

Ionic-native variant of the navigation menu. Wraps the shared `DecafMenu` panel (built from
`useDecafMenuController`) in an `IonMenu`, keeping the route-driven tree, dropdowns, rail
collapsing and keyboard navigation while gaining Ionic menu capabilities: swipe gestures,
overlay/reveal/push transitions, side placement, split-pane integration and `menuController`
control.

## Consumer API

```tsx
<DecafIMenu
  contentId="main-content"           // required: main content element id
  menuId="main-menu"                 // optional; defaults to the instance id
  type="overlay"                     // 'overlay' | 'reveal' | 'push'
  side="start"                       // 'start' | 'end'
  swipeGesture={true}
  disabled={false}
  autoCloseOnNavigate={true}         // close the below-breakpoint drawer on leaf navigation
  collapseButtonPosition="inline"    // 'inline' | 'below'
  hoverable={true}                   // false: two desktop states only
  borders="all"                      // 'none' | 'top' | 'bottom' | 'all'
  glassEffect={false}
  items={items}                      // inherited menu inputs (routes, handlers, states, content)
  theme={{ header: "custom" }}
/>
```

Constants from `theme.ts`: `IMENU_HOVER_OPEN_DELAY = 200`, `IMENU_HOVER_CLOSE_DELAY = 1000`
and the `CollapseButtonPosition` / `MenuBorders` types.

### Behavior contracts

- **IonMenu binding**: `contentId` (defaults to `uid || contentId`), `menuId` (defaults to the
  instance id), `type`, `side`, `swipeGesture` and `disabled`. Classes: `dcf-imenu`,
  `dcf-imenu-glass` (when `glassEffect`), `dcf-collapsable`, `dcf-collapsed` (collapsed and
  unpinned), `dcf-fixed` and `dcf-imenu-no-hover` (when `hoverable` is false).
- **Breakpoint**: at/above `breakpoint` the desktop pane opens in place (`open(false)`) and a
  leaf click never closes it. Below it the menu is a drawer; the header toggle calls
  `menuController.toggle(id)` and leaf clicks or completed navigations call
  `menuController.close(id)` only when `autoCloseOnNavigate` is true.
- **Borders**: `all` with an inline collapse button resolves to the bottom border only; an
  explicit `top` border is respected.
- **Hover**: a mouseenter on the unpinned collapsed rail expands it after twice the open delay
  (`IMENU_HOVER_OPEN_DELAY = 200`); a mouseleave to another element collapses it after
  `IMENU_HOVER_CLOSE_DELAY = 1000`. Leaving the window (`relatedTarget === null`) keeps it
  open. Hover writes the real collapsed state, never a CSS-only reveal.
- **Focus**: focusin expands the unpinned collapsed rail immediately; focusout collapses it
  unless the pointer hovers the panel or a `:focus-visible` element inside holds focus.
- **hoverable: false**: only two desktop states (pinned open and collapsed rail); the menu
  starts open unless a saved choice says otherwise, hover/focus never expand the rail, and the
  toggle button goes straight between open and closed. The saved choice from
  `RgxMenuService.applyChosenMenuState()` wins over the open start.
- **CSS**: `imenu.css` carries the flattened structural rules (header height token, glass
  tints, inset border rules, border colour hidden rules, rail header padding). Stories import
  the sheet themselves; the component does not import CSS.

## Gotchas (do not regress)

- The desktop pane is never closed through the controller; only the below-breakpoint drawer is.
- Do not move the hover delays out of `theme.ts` or replace them with CSS transitions.
- `hoverable: false` must convert the open-unpinned state into pinned (no intermediate state).
- `theme` merges one level deep over `menuTheme` via `mergeTheme`; the header padding override
  must still win over the rail rule (rail padding lives in `imenu.css`).

## Testing

Spec: `tests/unit/components/imenu.spec.tsx`.

Story: `src/lib/components/imenu/DecafIMenu.stories.tsx`.
