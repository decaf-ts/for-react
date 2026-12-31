# DecafFileUpload (`ngx-decaf-file-upload`)

Card-wrapped file picker with drag-and-drop, type and size validation, image/XML previews
through the modal contract, and serialization of the selection into the form value as a JSON
string of base64 data URLs (`valueType: "base64"`) or `{ name, size, type, source }` records
(`valueType: "files"`). The folder ports the for-angular `DcfFileUploadComponent` contract to a
React function component (`DecafFileUpload`, `IFileUploadTheme`, `fileUploadTheme`).

## Consumer API

Usually rendered through `DecafCrudField` (for `type="file"` with `multiple`); direct use:

```tsx
import { DecafFileUpload } from "@decaf-ts/for-react";

<DecafFileUpload
  name="attachments"
  label="Attachments"
  operation="create" // create | update render the picker; read | delete render the list
  multiple // selection appends; single replaces
  accept={["image/*", ".pdf"]} // *, mime/*, exact mime, extensions; default ["image/*"]
  maxFileSize={2} // MB on input; converted once to bytes internally
  valueType="base64" // "base64" | "files"
  enableDirectoryMode={false} // forces multiple on; adds webkitdirectory
  previewHandler={handler} // checked before EVERY built-in preview branch
  buttonLabel="Pick files"
  showIcon
  size="large"
  position="center"
  locale="component.file_upload"
  refreshing={false} // read branch loading skeleton; default false
  onChange={(detail) => console.log(detail)}
/>;
```

- `name` defaults to `"FileUploadComponent"` and is the form field name; it is never used as
  the locale namespace. `locale` defaults to `component.file_upload`.
- The hidden input is `<input type="file" id="<inputId>-file-input" accept multiple hidden>`;
  `webkitdirectory` is added in directory mode and `multiple` is forced on there.
- The form value is a JSON string: an array of data URLs or of `{ name, size, type, source }`
  records. Restore requires `data:`-form sources; raw base64 and invalid entries are dropped;
  unparseable values log and degrade to an empty list.
- Validation errors render as cards beside the selection (per file: name, translated
  `max_size` with the MB limit or `not_allowed` with the extension) — in single mode too.

### Behavior contracts

- Accepted files sort images after non-images; the hidden input resets (`value = ""`) after
  each selection so picking the same file again re-fires.
- The selection button, "Add more" link and add tile click the hidden input whatever its id.
  A click with no rendered root is a no-op.
- Drag state uses a counter (`dragenter`/`dragleave` pairs across child elements);
  `dragover` also marks dragging; a non-empty list ignores further drops and never re-enters
  the drag state.
- The drop area is a labelled `role="group"` (`component.file_upload.drop_area_label`), its
  classes are `dropArea.base + dcf-flex-{position} + dcf-text-{position} + dcf-{size} + one
  state slot` (`dragging`, `hasFiles` or `empty`) plus `dcf-dragging` while hovering; the
  empty-state error text carries `role="alert"`.
- `handleClear`/`handleRemove` re-serialize into the control (the control receives `null` when
  the list empties) and emit the standard `changeEvent` payload `{ value, name, component }`
  once per change. "Clear all" never opens the picker.
- `handleRemove(i)` refreshes the preview when two or fewer files REMAIN (post-removal count).
- Preview: `previewHandler(component, { data })` wins over everything and is checked before
  every branch; images open the lightbox modal (`dcf-file-preview`, `lightBox: true`) only for
  validated `data:image/*;base64` markup; XML opens an inline modal showing the base64-decoded,
  HTML-escaped content as text in a `<pre>`; undecodable or other content no-ops. React has no
  component instance, so the handler's first argument is a small `DecafFileUploadPreviewApi`
  object (`files`, `errors`, `previewFile`, `previewUrls`, `value`, `setValue`, `handleClear`,
  `preview`).
- The remove button follows the control height (5/9) and its `ti-x` icon receives the
  `removeIconSize` theme slot as the icon size; the button carries an `aria-label` and title.
- READ mode (`read`/`delete`): no drop area; `IonLabel` renders the translated label; empty
  shows the translated `locale.empty` message, `refreshing` (or before mount) shows a two-line
  `DecafSkeleton`; stored files render one own row per entry (`readRow`/`readThumb`/
  `readThumbImage`/`readName`/`readEnd`) that previews on click, Enter or Space. Rows are the
  component's own instead of projecting into `ngx-decaf-list-item` (R14 owns `DecafListItem`).
- Unmounting resets local state only — the bound control keeps its value.

## Stylesheet

`file-upload.css` ports the Angular `file-upload.component.scss` rules: the read label, select
button spacing, error text animation/colours (with dark palette counterpart) and the drop-area
flex baseline/`dcf-large` min-height.

## Gotchas (do not regress)

1. **Preview is a security boundary**: image markup is built only from URLs matching the
   strict `data:image/*;base64` pattern; XML is never re-serialized into the modal's innerHTML
   as markup — keep the `<pre>` + `escapeHtml` path. `previewHandler` is checked before every
   built-in branch.
2. **Single-mode empty selection must not produce a `[undefined]` entry** — the list only
   takes `validFiles[0]` when a valid file exists.
3. **`maxFileSize` converts MB to bytes once per render without mutating the prop** — never
   double-convert.
4. **Locale namespace stays `component.file_upload`** — `name` carries the field name under
   the engine and must never anchor translations.
5. Preview refresh after removal uses the REMAINING count (`<= 2`), not the pre-removal count.
6. File multiplicity is not form-array multiplicity: the R03 field hook is invoked with
   `multiple: false` so `multiple` only controls selection behaviour.

## Theme

`theme` overrides any slot of `fileUploadTheme` one level deep (`dropArea` merges by key).
The theme slots mirror the for-angular reference byte for byte.

## Stories

`DecafFileUpload.stories.tsx`: Default, Multiple, EngineField, Documents, DirectoryMode,
ReadOnly, ReadOnlySingleImage, Dark mode, Theme override.

## Spec

`tests/unit/components/file-upload.spec.tsx` (C34-C38).
