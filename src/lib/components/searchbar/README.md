# DecafSearchbar (`ngx-decaf-searchbar`)

Guide for LLM agents using this component. Read this before writing consumer code or
touching the component internals.

## What it is

Configurable search input with debounced emissions, clear/cancel handling, a translated
model-aware placeholder, an optional ⌘K/Ctrl+K shortcut badge, and optional global window
event emission. First-party Tailwind shell — the legacy hidden `ion-searchbar` is gone, so
there is no Ionic theming. React function component (no `forwardRef`); registered as
`ngx-decaf-searchbar` by the components registry.

## Consumer API

```tsx
<DecafSearchbar
  placeholder="Find records..."      // unbound: translated fallback (search / search_by)
  debounce={500}                     // ms before each emission
  model={User}                       // or name="User"; drives search_by placeholder
  showCancelButton="never"           // "always" | "focus" | "never"
  showClearButton="focus"            // "always" | "focus" | "never"
  disableClear={false}               // true never renders the clear button
  size="default"                     // small | default (default) | large
  showShortcutBadge={false}          // ⌘K badge + shortcut focus
  emitEventToWindow={true}           // also dispatch searchbarEvent window events
  disabled={false}
  type="search"
  inputmode="search"
  enterkeyhint="enter"
  autocomplete="off"
  autocorrect="off"
  spellcheck={false}
  searchIcon="search-outline"        // trailing -outline/-sharp/-filled stripped
  isVisible={false}                  // model; flipped by the global toggle event
  value="text"                       // controlled mirror; updates without emitting
  ref={searchbarRef}                 // { search, setFocus, handleClear, handleCancel }
  onSearch={(value) => load(value)}  // string | undefined
  onIsVisibleChange={(visible) => setVisible(visible)}
/>
```

Imperative handle: `search()` (emit current value), `setFocus()` (focus + select),
`handleClear()`, `handleCancel()`. When the component is mounted through the rendering engine
(`node` prop), the same four methods are exposed on `node.api` (`node.api.handleClear()`), so a
model-route handler can clear the searchbar the way the for-angular handler calls
`searchbar.handleClear()`. The exposure is disposed on unmount.

### Behavior contracts

- **Placeholder palette (owner decision 2026-12-10)**: `placeholder:text-gray-500` /
  `dark:placeholder:text-white/50` — 4.84:1 on white and 5.26:1 on the dark surface. The earlier
  `gray-400` (2.60:1) and `white/30` (2.68:1) fail WCAG 2.2 AA and must not come back; disabled
  controls are exempt and keep their own muted color.
- **Clear button position (do not regress)**: a full-height strip at the START of the shell with
  a 1px divider (field border color, light and dark), width `max(2rem, T*8/9)`; while it shows
  the search icon and the value shift right (`iconClearable` / `inputClearable` theme slots) and
  the old end-side reservation is gone (`inputBadge` reserves end room only for the shortcut
  badge). `disableClear` (boolean, default `false`) never renders it. `showClearButton="never"`
  hides it; `always` and `focus` (default) show it while the input has text.
- **Icon roles**: leading find icon and clear X are both 18px, so the glyph pairs with the base
  input text (`--dcf-font-size`, 14px / 16px on coarse pointers).
- **Debounced emissions**: typing re-arms a `debounce` window (default 500 ms); an emission
  fires only when the debounced value differs from the last emitted value. Empty input emits
  `undefined`. Clear emits `undefined` immediately and cancels any pending debounce.
- **Controlled `value` (inherited model)**: when `value` is a string that differs from the
  displayed text, the input mirrors it and cancels any pending debounce, emitting nothing. This
  lets a host clear or restore the text programmatically; leaving `value` undefined keeps the
  uncontrolled behavior. The mirror reacts only to changes of `value` itself, so user typing is
  never reverted while its debounced emission is still pending.
- **Dual-channel events**: `onSearch` always fires; with `emitEventToWindow` (default true)
  each accepted emission also dispatches one `searchbarEvent` window event with `detail.value`.
- **Placeholder resolution**: consumer-bound `placeholder` drives both the input `placeholder`
  and its `aria-label` and is translated unless `translatable` is `false`; a catalog key renders
  its translation and a literal without a matching key renders unchanged (including a bound
  literal `'Search'`). When unbound, the translated `component.searchbar.search` phrase renders,
  or `component.searchbar.search_by` with `{0}` = comma-joined searchable field labels when
  `Model.defaultQueryAttributes` resolves for the bound `name`/`model` (primary key excluded).
  Re-resolved on runtime language change.
- **Visibility toggle**: the global `toggleSearchbarVisibility` window event flips `isVisible`
  (and calls `onIsVisibleChange`); becoming visible focuses the input after 125 ms, cancelled
  on unmount.
- **Focus indicator**: the shell shows it through `focus-within:` (primary border plus a 3px
  ring, the same as the other text fields); the input draws none, so only one indicator shows.
- **⌘K/Ctrl+K**: with `showShortcutBadge`, focuses and selects the input text (no emission).

## Gotchas (do not regress)

- **The debounce timer must be `window.setTimeout`** — the bare global resolves to Node's
  `Timeout` under the spec tsconfig and breaks the browser-number contract.
- **`placeholder` is deliberately sentinel-free**: resolution is `placeholder ?? fallback`; a
  bound literal must never be overwritten by the translated fallback.
- **`clearIcon` and `color` are deprecated API-compatibility stubs** — clear always renders the
  Tabler `x` icon and the shell is Tailwind-styled. Do not re-wire them.
- **`queryKeys` and `wrapper`/`wrapperColor` are declared for API parity only** — the component
  emits values; consumers do the querying.
- **`searchIcon` suffixes are stripped** because the Tabler sprite carries base names only.
- **The visibility-toggle focus timer is cleared on unmount** so a pending 125 ms focus never
  touches a detached input.
- **`onSearch` emits `string | undefined`** (`undefined` for an empty or cleared input), so a
  host predicate should default it (`term ?? ""`).
- **Expose the imperative methods on `node.api`, never through `node.ref`**: `RgxNodeView` passes
  `ref: node.ref` (a DOM-element callback ref) to every rendered component, so `useImperativeHandle`
  on `ref` does not deliver a usable handle to handlers. The `node.api` entry keeps the
  for-angular `handleClear()` contract and cancels the pending debounce as well.

## Testing

Spec: `tests/unit/components/searchbar.spec.tsx` (5 cases: folder/theme parity/stories/
registration readiness/theme override, shell/input attributes/sizes/clear strip,
debounce/emission/clear/window event, translated and bound placeholder across language
changes, cancel/clear/shortcut/visibility/controlled value).

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/searchbar.spec.tsx
```

Story: `src/lib/components/searchbar/DecafSearchbar.stories.tsx`.

## Theme override (`theme` prop)

`theme` accepts a one-level partial of the component theme map merged over `searchbarTheme`,
so only the given slots change; setting it back to `undefined` restores the defaults.

```tsx
<DecafSearchbar theme={{ shell: "custom-shell" }} />
```
