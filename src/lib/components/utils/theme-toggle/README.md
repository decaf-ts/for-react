# DecafThemeToggleButton

Guide for LLM agents using this component. Read this before writing consumer code or touching
the component internals.

## What it is

Dedicated light/dark theme toggle button. Composes `DecafButton` and `DecafIcon` around the
shared media service, which owns the color-scheme state, the toggle action and persistent
storage synchronization.

## Consumer API

```tsx
<DecafThemeToggleButton
  borders={true}        // default false; adds the hover border treatment
  fill="outline"        // optional; default: 'outline' when bordered, 'clear' otherwise
  size="default"        // ButtonSize preset
  shape="round"         // default round (circular toggle)
  lightIcon="sun"       // sprite icon while the light theme is active
  darkIcon="moon"       // sprite icon while the dark theme is active
  className="extra"
/>
```

The button is self-contained: clicking calls the media service `toggleDarkMode`; there is no
output to subscribe to. The rendered icon follows the reactive dark state (20px, `darkIcon` in
dark mode, `lightIcon` in light mode).

### Behavior contracts

- **Color is fixed to `dark`** in both themes — no `color` prop.
- **Fill resolution**: explicit `fill` wins; otherwise `borders ? 'outline' : 'clear'`.
- **Base styling** carries gray hover tokens; the button's `round` shape supplies the
  `--dcf-control-height` square, and `borders` adds the light/dark border + hover-border
  classes on top.
- **Aria label** switches with the theme: `component.theme_toggle.to_light` in dark mode,
  `component.theme_toggle.to_dark` in light mode (translated by `DecafButton`).

## Gotchas (do not regress)

- **Theme state lives in the media service, not in the button** — every toggle button observes
  the same shared service; do not add local state.
- **Do not add a `color` prop** — the fixed dark tone is deliberate.
- **`fill` must keep overriding the border-driven default** (spec-asserted).
- **Theme override**: `theme` merges one level deep over `themeToggleTheme` via `mergeTheme`.

## Testing

Spec: `tests/unit/components/theme-toggle.spec.tsx` — folder/theme/story/override, light/dark
icon names and translated aria label, click toggling the media service theme, borders/fill/theme
override and `--dcf-control-height` sizing.

Story: `src/lib/components/utils/theme-toggle/DecafThemeToggleButton.stories.tsx`.
