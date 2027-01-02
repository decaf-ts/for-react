# DecafFieldset (`ngx-decaf-fieldset`)

Dynamic, collapsible fieldset for grouping form controls over a parent `RgxFormArray`.
The same folder ports the for-angular `DcfFieldsetComponent` contract to React function
components (`DecafFieldset`, `IFieldsetTheme`, `fieldsetTheme`, `DecafFieldsetHandle`).

## Consumer API

Usually engine-rendered for a model child; direct bindings:

```tsx
import { DecafFieldset } from "@decaf-ts/for-react";

<DecafFieldset
  name="contacts"
  title="Contacts"
  description="Add one or more contacts"
  operation="create" // create | update | read | delete
  parentForm={rootForm}
  childOf="contacts" // dotted path to the owned FormArray
  pk="id" // explicit pk enables persistence gating
  repository={repo} // enables confirm modal + DELETE event
  _data={entries}
  multiple // forced off when max === 1
  max={5} // add action hides at the limit
  ordenable // forced off when not multiple
  editable
  required={false}
  borders
  mapper={{ title: "name", description: "email" }}
  ref={handleRef}
/>;
```

- `max === 1` forces single mode (`multiple = false`); single mode forces `ordenable = false`.
- The owned group resolves through `childOf` (dotted path walked in `parentForm`/session) or a
  direct `RgxFormArray` `parentForm`/session group. Only that FormArray disables while multiple.
- `pk` bound as an input is recorded before the mapper gains `{ [pk]: pk }`; the mapper derives
  `title` (explicit pk or first key), `description` (second distinct key) and `index`.
- Labels translate under `component.fieldset` (`locale` prop); `name` is never a locale anchor.
- Per-item Edit/Delete actions render inline as translated `DecafButton`/`DecafIcon` buttons
  (the for-angular list-item popover is deferred to R14).

### Handle (`DecafFieldsetHandle`)

`ref.current` exposes `handleCreateItem`, `handleUpdateItem`, `handleCancelUpdateItem`,
`handleRemoveItem`, `handleClear`, `handleReorderItems` and `handleItemAction`.

### Behavior

- Add: first call opens the form area; empty/invalid groups add nothing; duplicates set
  `isUniqueError` (positional `not_unique` interpolation); valid creates append a group bounded
  by `max`; updates save in place and re-point the active index at the trailing group; cancel
  restores the snapshot (`setValue`).
- Active-page children are copied with `activeFormGroupIndex`, `arrayItem`, `formGroup`,
  `formControl`, `value` and `parentForm`; a child's declared `props.multiple` is never overwritten.
- Removal: persisted rows (explicit `pk` + non-empty value + `repository`) confirm through
  `presentModalConfirm` under `delete`; a repository-backed removal during UPDATE emits one
  DELETE payload through `node.emit("listenEvent")`/`onListen`, named by the base form hook
  resolver (`resolveSubmitEventName`: a sole non-submit handler key, else `SubmitEvent`).
- Reorder: `IonReorderGroup` drag (`onIonReorderEnd`) and ArrowUp/ArrowDown on the
  `data-fieldset-handle` wrapper move items and FormArray controls, renumber 1-based indices,
  call `setValue` and focus the landed handle.
- Refresh: READ/DELETE map each entry to visible child definitions with values; CREATE/UPDATE
  fill the FormArray groups and run `setValue` retention (`disabled || valid || persisted ||
  (index < lastIndex && hasValue)` plus non-empty values).
- Loading status: `refreshing` renders the `loadingContainer` (plus `dcf-fieldset-loading`) with
  `role="status"`, `aria-busy="true"`, translated loading label and a three-line `DecafSkeleton`
  (`w-full max-w-sm`, `aria-hidden="true"`). The ported `fieldset.css` carries the read-item,
  fields-list/card state, max-message and not-unique host rules from the Angular sheet.

## Theme

`theme` overrides any slot of `fieldsetTheme` one level deep (`layoutRowGap` and
`maxMessage.pending/reached` merge by key). The theme slots mirror the for-angular reference.

## Stories

`DecafFieldset.stories.tsx`: Default, Without borders, SingleItem, ReadOnly, EngineChild,
Gaps, Dark mode, Theme override.

## Spec

`tests/unit/components/fieldset.spec.tsx` (C20-C27).
