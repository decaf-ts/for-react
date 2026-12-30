# DecafLangToggleButton

Guide for LLM agents using this component. Read this before writing consumer code or touching
the component internals.

## What it is

Dedicated runtime language toggle. Composes `DecafButton`, `DecafDropdown`, `DecafDropdownItem`
and `DecafIcon` around the shared translate service: selecting an entry calls
`translate.use(code)` (every translated string re-renders reactively) and persists the choice
under `DCF_LANG_STORAGE_KEY` in local storage. Two display modes: `icon` (icon-only, like the
theme toggle) and `full` (button showing the active language label).

## Consumer API

```tsx
<DecafLangToggleButton
  mode="icon"                     // 'icon' (default) | 'full'
  languages={[{ code: 'en', label: 'English' }, { code: 'pt', label: 'Português' }]}
  borders={true}                  // icon mode only
  fill="outline"                  // optional; default: 'outline' when bordered, 'clear' otherwise
  size="default"                  // ButtonSize preset
  shape="round"                   // default round for the icon-only toggle
  className="extra"
/>
```

`LangToggleOption` is `{ code, label }` — `code` goes to the translate service `use`, `label`
is the endonym shown in the dropdown and the `full`-mode button. Defaults to English/Portuguese;
codes must have a loaded translation catalog.

### Behavior contracts

- **Dropdown interaction**: the trigger toggles `isOpen`; selecting an entry calls
  `selectLanguage`; re-selecting the active language only closes the dropdown; `Escape` and
  outside interaction close through `DecafDropdown` without changing the language.
- **Persistence**: the chosen code is written to `localStorage[DCF_LANG_STORAGE_KEY]` through
  `RgxStorage`; storage failures are swallowed by `RgxStorage` — the runtime switch still
  applies. Writes are serialized in queued order without delaying the language switch.
- **`full` mode** renders the active language's label (falling back to the raw code when no
  option matches) and a taller, non-circular button sized from `--dcf-control-height`; `icon`
  mode renders the fixed icon with the button's `round` shape (a `--dcf-control-height` square).
- **Color is fixed to `dark`** in both themes — no `color` prop, mirroring the theme toggle.
- **Fill resolution**: explicit `fill` wins; otherwise `borders ? 'outline' : 'clear'`.
- **Accessibility**: the trigger carries `aria-label` `component.lang_toggle.change_language`
  and `aria-expanded`; the active entry carries the `check` icon and the medium weight classes.

## Gotchas (do not regress)

- **Storage writes never break the switch** — `translate.use(code)` runs before the queued
  write.
- **`fill` must keep overriding the border-driven default** (mirrors the theme toggle).
- **Theme override**: `theme` merges one level deep over `langToggleTheme` via `mergeTheme`.

## Testing

Spec: `tests/unit/components/lang-toggle.spec.tsx` — folder/theme/story/override, icon default
vs `full` label, dropdown open/close with `aria-expanded`, language switch with queued ordered
persistence and re-selection no-op, borders/fill/theme override and `--dcf-control-height`
sizing.

Story: `src/lib/components/utils/lang-toggle/DecafLangToggleButton.stories.tsx`.
