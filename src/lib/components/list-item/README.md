# DecafListItem (`ngx-decaf-list-item`)

`DecafListItem` renders one mapped list entry. It supports title, description, info, subinfo,
icon, inline/popover actions, responsive swipe actions, and projected content inside the titled
item.

## Consumer API

```tsx
<DecafListItem
  item={{ uid: 7, title: "Category", description: "A row", info: "Active" }}
  model={{ id: 7 }}
  pk="id"
  operations={["read", "update", "delete"]}
  actions="inline" // "inline" | "popover"
  lines="full" // "inset" | "full" | "none"
  route="categories"
  locale="component.list_item"
  onClick={(event) => onItemAction(event)}
/>
```

- `item`: mapped entry carrying the display positions (`uid`, `title`, `description`, `info`,
  `subinfo`, optional `icon`) and optionally the nested `model`/`mapper`.
- `model`: raw record backing the item; used by the mapper and primary-key resolution.
- `option`: parsed option `{ title, description? }` taking precedence over mapper resolution;
  a description equal to the title is omitted.
- `content`: React node rendered inside the titled item when a title resolves, replacing the
  description and information blocks while preserving the Ionic item chrome. Without resolved
  positions it renders bare.
- `children`: projected content rendered bare when no positions resolve (React counterpart of
  `<ng-content>`).
- `uid`: stable per-instance id; defaults to a React `useId` value (never random during render).
- `onClick`: callback receiving `{ target, action, pk, data: uid, name: "ClickEvent",
  component: "ngx-decaf-list-item" }`; also broadcast on `window` as `ListItemClickEvent`.

## Execution contract

- **Positions**: resolved in the order `option` -> explicit `title`/`description`/`info`/`subinfo`
  -> `mapper` over the record (explicit `mapper` wins over a nested entry `mapper`) -> entry
  fields. The first mapper with object entries wins; function mappers never resolve positions.
  `title` input always wins over the mapper.
- **Dates**: a `Date` instance read from the record (mapper path) or from the entry is formatted
  with `formatDate` for the active language and re-renders on a runtime language switch. Strings
  and numbers, including date-like ones, render as they are. The `locale` prop is the i18n key
  root and does not affect date formatting.
- **Icon**: the `icon` prop wins over the entry `icon`; the value is passed to `DecafIcon`, which
  strips the legacy `ti-` prefix and resolves the registered Tabler name. The icon renders at
  `iconSlot` (`start` by default) and is hidden for `lines="inset"`.
- **Branching**: with a resolved title or description the item renders inside
  `IonItemSliding`/`IonItem` with `dcf-lines-*` classes, `dcf-modal-child` for modal children and
  id `item-<resolvedUid>` (or the host `uid` when the resolved id is empty). Without positions
  the `content` node renders bare, otherwise `children` render bare, and with neither nothing of
  the row chrome renders.
- **Row click**: when `READ` is included in `operations` clicking the row emits a `ClickEvent`
  with the READ action and resolved uid. Without `READ` the row is not clickable.
  `UPDATE`/`DELETE` controls remain separate actions.
- **Navigation**: with `route` set (and neither `emitEvent` nor `isModalChild`) actions navigate
  to `/{route}/{action}/{uid}` through `useRgxBase().changeOperation` instead of emitting. Modal
  children and `emitEvent` items always emit. A resolved empty uid is a no-op for both emission
  and navigation.
- **Actions**: `UPDATE`/`DELETE` render as inline translated icon buttons (`aria-label` from
  `<locale>.operations.<op>`) by default, or as a popover menu (`dots-vertical` button,
  `IonPopover` with the translated action list, dismissed before the action runs). At viewport
  widths up to 639 px with mutable operations they render as `IonItemOptions`/`IonItemOption`
  slide options carrying a translated `aria-label`; read-only items hide them.
- **Safety**: title and label markup passes through `sanitizeHtmlContent` (no trusted HTML
  bypass) and hostile content stays inert.
- **Locale**: default `component.list_item`; action labels resolve
  `component.list_item.actions` and `component.list_item.operations.{read,update,delete}`.

## Actions popover teardown (do not regress)

With `actions="popover"` the menu is an `IonPopover` bound to `actionMenuOpen`. Ionic moves a
presented inline overlay to `document.body`, outside this component's DOM, and keeps its focus
trap active. When the item unmounts while the menu is open or opening, the component dismisses
the overlay, replaces `present` on the element and removes it on the next animation frame.
Immediate removal can make Ionic reject an in-flight presentation with `framework delegate is
missing`; the frame delay also prevents Ionic from re-attaching the overlay after teardown
(BUG-24-11-2026-03, BUG-23-11-2026-07). The popover teardown tests in
`tests/unit/components/list-item.spec.tsx` cover the open, opening and same-tick cases.

## Theme override (`theme` prop)

`theme` accepts a partial of the component theme map; it is merged one level deep over the
default theme constant through `mergeTheme`, so only the given slots change.

```tsx
<DecafListItem theme={{ base: "custom-class" }} item={{ uid: 1, title: "Row" }} />
```

Nested maps merge one level (overriding one key keeps its siblings), and setting `theme` to
`undefined` restores the defaults.

## Testing

Spec: `tests/unit/components/list-item.spec.tsx` — folder/theme/story contract, position
resolution and date formatting with language switch, row/action events and navigation, inline,
popover and slide actions with popover teardown, projected content and label sanitization, and
the theme override helper.

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/list-item.spec.tsx
```

Stories: `src/lib/components/list-item/DecafListItem.stories.tsx`.
