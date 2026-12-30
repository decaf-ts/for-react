# DecafAddProperties

Editable key/value properties editor ported from the for-angular
`DcfAddPropertiesComponent` (`ngx-decaf-add-properties`) as a React function component
composed from the library `DecafInputField`, `DecafButton` and `DecafIcon` controls.

## What it is

Renders one row per property (read-only property name view, value field, save/delete round
actions) and a new-property row (name/value fields, add/discard round actions). Keeps per-row
value drafts, tombstones keys deleted from `inputObject`, manages focus after add/delete/discard
and announces add/delete through one polite live region.

## Composition

- Four `DecafInputField` positions: existing-row name (always `readonly`), existing-row value
  (editable unless the key is in `readonlyProperties`), new-property name and new-property value.
- Four `DecafButton` round clear actions (`shape="round"`, `fill="clear"`): save (`success`),
  delete (`error`), add (`success`) and discard (`error`), each projecting a `DecafIcon`
  (`check`/`x`/`check`/`x`) whose glyph is hidden from assistive technology (`aria-hidden`).
- The component source carries zero raw `<input>` or `<button>` tags.

## Consumer API

```tsx
<DecafAddProperties
  inputObject={{ name: "Alice", role: "admin" }}
  readonlyProperties={["name"]}
  className="extra"
  enableDarkMode
  uid="props-editor"
  locale=""
  refreshing={false}
  theme={{ root: "custom-root" }}
  onObjectBuild={(value) => console.log(value)}
  onLocaleChange={(locale) => console.log(locale)}
  onRefreshingChange={(refreshing) => console.log(refreshing)}
  onListen={(event) => console.log(event)}
/>
```

- `inputObject` (`Record<string, unknown>`, default `{}`) supplies the base keys and values.
- `readonlyProperties` (`readonly string[]`, default `[]`) lists keys that cannot be edited or
  deleted: their fields render the library read-only view, their save/delete actions are
  disabled, and the edit/delete/draft paths ignore them.
- `onObjectBuild` (`Record<string, unknown>`) receives the merged object after every edit, add
  or delete; the same payload is emitted through `node.emit("objectBuildEvent", payload)` when
  a node is supplied.
- `className` appends to the theme `root` slot, `uid` is the optional root `id`, and
  `enableDarkMode` (default `true`) follows the active dark palette. `locale`, `refreshing`,
  `onLocaleChange`, `onRefreshingChange` and `onListen` are accepted for the component contract.

## Behavior contracts

- **Boundary row view model**: the rendered rows normalize `inputObject`, `builtObject`,
  `deletedKeys`, `readonlyProperties` (as a Set) and `rowDrafts` into `{ key, value, readonly }`
  rows tracked by `key`, so typing never rebuilds row controls or loses focus.
- **Per-row drafts**: the value field binds `rowDrafts[key]` when present, otherwise the
  committed value. Saving calls `modifyProperty(key, draft)`, which commits the value, clears
  the draft entry and emits the built object; deleting clears the draft entry with the key;
  draft entries for keys removed from the snapshot are pruned. The row name field is a
  read-only view and never enters the emitted object.
- **Delete tombstones inherited keys**: deleting a key that came from `inputObject` removes it
  from the rendered rows and the next emitted object; a later add does not resurrect it unless
  the key is added again through the new-property row.
- **Readonly is enforced in code**: the edit/delete/draft handlers no-op for keys in
  `readonlyProperties`, not only in the disabled controls.
- **New-property row**: typing a non-empty name reveals the add and discard actions (named
  after the draft name); add merges the pair, clears both inputs and emits; discard clears both
  inputs and focuses the add-row name input. Adding a previously deleted key re-enables it.
- **Labels**: editable fields pass `label` to `DecafInputField`, whose `DecafLabel` resolves
  the inner input id. Read-only fields render a separate translated `DecafLabel` caption
  without `for` next to the read-only `DecafInputField` view (never pass `label` to a readonly
  field: its read-only branch would emit a `for` with no matching id). No dangling
  `for`/`aria-describedby`/`aria-labelledby`, no duplicate ids, no static id on a repeatable row.
- **Accessible names**: save/delete are named after the row key (`Save property {name}`,
  `Delete property {name}`); add/discard are named after the draft name (`Add property {name}`,
  `Discard new property {name}`). Every rendered action carries a unique translated name in
  both `en` and `pt`.
- **Focus and live region**: after add, focus moves to the new row's value input; after delete,
  to the next focusable row's delete action, else the previous focusable row's delete action
  (read-only rows have disabled actions and are skipped), else the add-row name input;
  discarding the draft moves focus to the add-row name input. Focus resolves through the
  `data-add-properties-*` markers after render and falls back to the add-row name input when the
  requested target is disabled or has no editable field. Add and delete write
  `Property {name} added` / `Property {name} removed` into the single `sr-only`
  `aria-live="polite"` region, cleared then set so a repeated action re-announces.
- **Theme slots** live in `theme.ts` (`addPropertiesTheme`): `root`, `row`, `field`, `actions`,
  `addRow`. Fields and round actions derive their boxes from `--dcf-control-height` through the
  composed `DecafInputField` and `DecafButton` themes; no `.dcf-touch-target` class is used.
- **i18n**: labels, placeholders, aria-label values and announcements resolve from
  `component.add_properties.*` keys in both `en` and `pt` catalogs. Parameters use `{name}`.

## Gotchas (do not regress)

- Keep the save action bound to the row `key` and its displayed draft value — never to an index.
- Keep `deletedKeys` filtering in `snapshot()` so inherited keys stay deleted across merges.
- Keep the readonly guard inside the handlers as well as on the disabled buttons.
- Keep resetting both new-property inputs on add and discard so a typed value cannot stay
  displayed or pollute the next add/discard.
- Never pass `label` to a readonly `DecafInputField` (dangling `for`); render the caption
  separately.

## Testing

Spec: `tests/unit/components/add-properties.spec.tsx` — folder/theme/story contract, composition
and zero raw controls, drafts and delete tombstones, add/discard flow, labels/ids/accessible
names in both locales, focus target after add/delete/discard and live-region announcements,
token-derived control boxes, axe in light and dark and the theme override.

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/add-properties.spec.tsx
```

Story: `src/lib/components/add-properties/DecafAddProperties.stories.tsx`.

## Theme override (`theme` prop)

`theme` accepts a partial of `IAddPropertiesTheme`, merged one level deep over
`addPropertiesTheme` by `mergeTheme`; setting `theme` to `undefined` restores the defaults.

```tsx
<DecafAddProperties theme={{ root: "custom-class" }} />
```
