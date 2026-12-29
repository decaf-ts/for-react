# DecafFileInput

Standalone file upload input form element rendering the for-angular `ngx-decaf-file-input`
contract with validation, base64 or `FileList` serialization and a chosen-file preview row.

## What it is

Single-file picker bound to the R03 field hook (`useRgxField`). Chosen files are validated with
`validateFileConstraints` against `accept` and `maxFileSize` (megabytes, converted once to bytes
without mutating the prop), serialized as a base64 data URL (`valueType="base64"`, default) or a
`FileList` (`valueType="files"`), and shown in a preview row with a thumbnail (`DecafImage`,
`safeImageSrc`) or file icon, the name and a Remove button.

## Consumer API

```tsx
<DecafFileInput
  name="avatar"
  label="Avatar"                   // translated; for omitted while the preview shows
  accept={["image/*", ".pdf"]}     // string or array; joined for the accept attribute
  valueType="base64"               // "base64" (default) | "files"
  maxFileSize={2}                  // MB, default 1; converted once internally
  selectionPreview                 // default true; false keeps the native input
  required                         // aria-required only; never native required
  multiple
  hint="Up to 2 MB"                // or helperText; translated
  formControl={control}            // bound control value/disabled/reset is followed
  operation={operation}            // READ / DELETE or readonly -> read row or text
  onValueChange={(next) => save(next)}
  onChange={(detail) => save(detail)} // { value, event }
  onBlur={(event) => blur(event)}
  onListenEvent={forward}
/>
```

- Empty values render the native `<input type="file">` (no native `required`); a chosen file
  swaps to the preview row only when `selectionPreview` is true and `multiple` is false.
- Validation failure marks the bound control dirty first, sets the control error
  `{ not_allowed | max_size: "component.file_upload.errors.<key>|<argument>" }` (extension after
  the last dot or the whole name; MB limit for `max_size`) and leaves the previous value and
  control value untouched.
- Success reads a data URL through `FileReader` in `base64` mode (set to value, control and
  emitted value) or writes the `FileList` to the control while `value` and the event carry
  `file.name` in `files` mode. The event is `{ value, event }`.
- The preview row (`role="group"`, label translated when labelled) shows a `DecafImage`
  thumbnail for `data:image/*;base64` values else the `ti-file-text` `DecafIcon`, the file name
  from the chosen file, the URL/path last segment decoded, the first `File.name`, or the
  translated `component.file_input.selected_file` fallback, and Remove only outside the read
  branch. Remove is named `component.file_input.remove_named` with `{ name }`.
- Focus moves to Remove after a user choice and back to the input after Remove (never on preset
  or code writes). One polite `role="status"` live region announces
  `component.file_input.chosen { name }` and `component.file_input.removed`.
- Remove and empty selections clear value and control to `undefined` (marking the control dirty)
  and emit `{ value: undefined, event }`; Remove ignores clicks while disabled.
- The read branch renders the shared file row (no Remove, no input, no focus move) for data URLs
  and file objects, else the value or `"-"`.
- Blur marks the bound control touched and emits `onBlur`; every output is forwarded through
  `onListenEvent` as `{ name, component: "DecafFileInput", ...detail }`.

## Testing

Spec: `tests/unit/components/file-input.spec.tsx`.

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/file-input.spec.tsx
```

## Theme override (`theme` prop)

`theme` accepts a partial of `IFileInputTheme`, merged one level deep over `fileInputTheme` by
`mergeTheme`; setting `theme` to `undefined` restores the defaults.
