# DecafHeader (`ngx-decaf-header`)

Guide for LLM agents using this component. Read this before writing consumer code or touching
the component internals.

## What it is

Sticky application top bar. Renders the built-in header order with no Ionic import: menu
toggle, back button, `start` content, page title (`<h1>`), `end` content, then the right-side
controls (search box with shortcut badge, theme toggle, language toggle).

## Consumer API

```tsx
<DecafHeader
  title="Dashboard"                  // optional; renders the <h1> between start and end
  showMenuButton={true}              // default true
  showBackButton={false}             // default false
  showThemeButton={true}             // default true
  showLangButton="icon"              // false | 'icon' | 'full'; default 'icon'
  showSearch={true}                  // default true
  searchBreakpoint="xl"              // 'always' | 'lg' | 'xl'; default 'xl'
  menuId="main-menu"                 // passed to RgxMenuService.toggle(menuId)
  backButtonLink="/home"             // string | () => void | undefined
  start={startNode}
  end={endNode}
  theme={{ title: "custom" }}        // one-level theme override
  className="extra"
  uid="my-header"
/>
```

### Behavior contracts

- **DOM order** (fixed): menu toggle → back button → `start` → title `<h1>` → `end` →
  controls (searchbar with `showShortcutBadge`, theme toggle, language toggle).
- **Menu toggle** calls `RgxMenuService.toggle(menuId)` and carries `aria-label`
  `menu.collapse` (translated by `DecafButton`).
- **Back button** carries `aria-label` `component.crud_form.back`; a function
  `backButtonLink` is invoked as-is, a string navigates through the shared router
  (`RgxRouterService.navigate`), and unset restores the previous history entry
  (`RgxRouterService.backToLastPage`).
- **Search classes**: the searchbar wrapper carries `dcf-header-search`, the breakpoint class
  (`block`, `hidden lg:block` or `hidden xl:block`) and `w-full xl:w-[430px]`, and always
  enables the shortcut badge.
- **Controls toggle independently**: `showThemeButton` renders the theme toggle;
  `showLangButton` renders the language toggle with `mode` `'full'` or `'icon'` (default);
  `false` hides it. Both receive `themeToggle` as their className.
- **No Ionic**: this component imports no Ionic element; the mobile drawer is controlled
  through `RgxMenuService`.
- **CSS**: `header.css` owns the header height token and structural rules; stories import
  the sheet themselves and the component does not import CSS.

## Gotchas (do not regress)

- Do not move the controls before the `end` slot — the order is fixed by the parity contract.
- Do not import Ionic into the header.
- `theme` merges one level deep via `mergeTheme`; the header root appends `ngx-decaf-header`
  and `className` after the theme classes.
- Aria labels are passed as catalog keys to `DecafButton`, which translates them; do not
  translate twice.

## Testing

Spec: `tests/unit/components/header.spec.tsx`.

Story: `src/lib/components/structure/header/DecafHeader.stories.tsx`.
