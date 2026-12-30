# R13 slice S6 - DecafFileUpload implementation report

**Run:** delegate run for slice S6 (`DecafFileUpload`) only, in place on `DECAF-895_newForReact`.
No commit, push, install, worktree, subagent or shared-file edit was made. Legacy
`src/lib/components/file-upload/RgxFileUpload.tsx` is untouched for S7; the crud-field file-input
contract stays green (`tests/unit/components/crud-field.spec.tsx` 7/7).

## Code index

Code index: no index - the prompt's Code map states no Graphify (`graphify-out/` absent) or
CodeGraph (`.codegraph/` absent) index exists; located symbols by the listed paths and exact grep.

## Reference Map (files opened in this run)

- Target: `src/lib/components/file-upload/DecafFileUpload.tsx` (new), `theme.ts` (new),
  `README.md` (new), `DecafFileUpload.stories.tsx` (new), `tests/unit/components/file-upload.spec.tsx`
  (new).
- Angular analog: `../for-angular/src/lib/components/file-upload/theme.ts:1`,
  `../for-angular/src/lib/components/file-upload/file-upload.component.ts:141`,
  `../for-angular/src/lib/components/file-upload/file-upload.component.html:1`,
  `../for-angular/src/lib/components/file-upload/file-upload.stories.ts:1`,
  `../for-angular/src/lib/components/file-upload/README.md:1`,
  `../for-angular/src/lib/components/file-upload/file-upload.component.spec.ts:1-1058`.
- React analogs and kit primitives: `src/lib/components/form-elements/file-input/DecafFileInput.tsx:104`,
  `src/lib/components/crud-field/DecafCrudField.tsx:132,577-598`,
  `src/lib/components/fieldset/DecafFieldset.tsx:1`,
  `src/lib/components/crud-wizard/DecafCrudWizard.stories.tsx:1`,
  `src/lib/components/card/DecafCard.tsx:1`, `src/lib/components/button/DecafButton.tsx:156`,
  `src/lib/components/icon/DecafIcon.tsx:95,135-220`,
  `src/lib/components/modal/modal.helpers.ts:134`,
  `src/lib/components/modal/DecafModal.tsx:640-760`,
  `src/lib/pipes/safe-html.tsx:284`.
- Hooks/services/helpers: `src/lib/hooks/useRgxField.ts:145`, `src/lib/services/RgxContext.tsx:161`,
  `src/lib/services/RgxTranslateService.ts:94`, `src/lib/utils/helpers.ts:782,800,874,1005`,
  `src/lib/utils/constants.ts:150`, `src/lib/engine/interfaces.ts:328`,
  `src/lib/engine/constants.ts:82`, `src/lib/shared/theme-testing.ts:65`.
- Styles and tokens: `fileUploadTheme` copied byte for byte from
  `../for-angular/src/lib/components/file-upload/theme.ts` (38 exported slots incl. `dropArea`
  record and `removeIconSize`; the plan's "36 slots" wording counts fewer keys than the reference
  actually exports - deep-equal assertion against the reference is what the check proves). No
  new CSS/SCSS file; all classes live in the theme module.
- Rules/specs read: `AGENTS.md`, `workdocs/ai/skills/decaf-react-component/SKILL.md`,
  `workdocs/ai/specs/features/crud/plan.md` (door 10, AC34-AC38), `checks.md` (C34-C38),
  `IMPLEMENTER-PROMPT.md`, `REPORT.md`, `evidence/{PLAN.md,PROPOSALS.md,R13-RUN-B-CLAUDEP.md}`,
  `evidence/R13-RUN-A-CLAUDEP.md` (via REPORT), ai-memory `gotchas/` and `_rules/` top hits.
- Gaps found: shared W3 files (`register-defaults.ts`, `components/index.ts`, `public-apis.ts`,
  `surface.spec.ts`, `rendering.spec.tsx`) stay for S7 (same run A/B precedent) because this
  delegate's exclusive write scope forbids them; `ngx-decaf-file-upload` still maps to the
  legacy `RgxFileUpload` until S7. `DecafIcon.resolveSvgSize` parses only numeric CSS lengths, so
  the `removeIconSize` calc string falls back to 24px in the rendered SVG (kit finding).

## What was changed

- `DecafFileUpload.tsx`: door 10 props (`IFormFieldBaseProps` plus theme, name, locale, subType,
  multiple, valueType, buttonLabel, size, position, accept, showIcon, enableDirectoryMode,
  previewHandler, maxFileSize, refreshing), `DecafFileUploadPreviewApi`,
  `DecafFileUploadPreviewHandler`, `FileUploadEntry`, hidden `<input type="file"
  id="<inputId>-file-input" accept multiple webkitdirectory hidden>`, `useRgxField` with
  `multiple: false` (file multiplicity is not form-array multiplicity), edit branch
  (`create`/`update`) with card, drop area classes (`base + dcf-flex-{position} +
  dcf-text-{position} + dcf-{size} + one of dragging/hasFiles/empty` plus `dcf-dragging`),
  labelled `role="group"`, drag enter/over/leave counter and drop guard, selection validation
  via `validateFileConstraints` with `{ name, error, size }` records, append/replace, image-last
  sort, input reset, base64/files serialization and restore (`data:`-form only, raw base64 and
  invalid entries dropped, unparseable JSON logged and degraded empty), `maxFileSize` converted
  once to bytes without mutating the prop, select/add-more/add-tile clicking the hidden input
  through the root ref (no-op without root), `handleClear`/`handleRemove` re-serialization
  (`null` when empty, preview refresh at `<= 2` remaining, one change emission), preview with
  `previewHandler` before every branch, validated `data:image/*;base64` lightbox and escaped
  `<pre>` XML inline modal, error cards in single and multiple modes, read branch
  (`read`/`delete`) with `IonLabel`, `IonSkeletonText` on `refreshing`/pre-mount, own
  `readList`/`readRow`/`readThumb`/`readThumbImage`/`readName`/`readEnd` rows previewing on
  click/Enter/Space, remove button `aria-label`/`title`, no locale anchoring on `name`, local
  state only on unmount, theme override through `mergeTheme`.
- `theme.ts`: `IFileUploadTheme` and `fileUploadTheme` (`as const satisfies`), no imports,
  byte-for-byte reference values.
- `README.md`: consumer API, behavior contracts, gotchas (preview security boundary, single-mode
  guard, MB conversion once, locale namespace, post-removal preview count, multiplicity), theme,
  stories and spec.
- `DecafFileUpload.stories.tsx`: CSF3 stories Default, Multiple, EngineField, Documents,
  DirectoryMode, ReadOnly, ReadOnlySingleImage, DarkMode (`Dark mode`), ThemeOverride
  (`Theme override`).
- `tests/unit/components/file-upload.spec.tsx`: 5 cases with the exact `checks.md` names
  (`ships its folder theme parity stories and registration`, `validates accept and size appends
  or replaces sorts and resets the input`, `serializes restores removes and clears files in both
  value types`, `previews images and xml safely and honours the preview handler`, `renders drop
  and read branches and overrides every theme slot`).

## Deviations from the analog

- React has no component instance/`viewComponent()`; `handleClickToSelect` resolves the hidden
  input through the root ref (root-less call is a no-op), and `previewHandler` receives a
  `DecafFileUploadPreviewApi` object as its first argument instead of the Angular component.
- React has no `initialized` directive signal: the edit/read branches render directly, and the
  read branch uses a mount-effect `initialized` flag plus the React-side `refreshing` prop for the
  `IonSkeletonText` branch.
- `preview` File variant and XML inline modal follow the reference helpers on the React
  `presentModal` helper (`className: "dcf-modal"` passed explicitly because the React helper does
  not append it; lightbox passes `className: "dcf-file-preview"` and `lightBox: true`).
- Inline image `src` uses `undefined` rather than `""` when no preview URL exists yet, avoiding a
  React empty-src warning while keeping the same rendered branches.
- Read rows are the component's own with `IonLabel`/`IonSkeletonText` (plan B-P2, R14 owns
  `DecafListItem`); no legacy `RgxFileUpload` or CSS was touched.
- `IonLabel` renders `<ion-label>Files<!----></ion-label>` in jsdom while its `textContent` reads
  empty (Stencil scoped-slot relocation); the spec asserts the `ion-label` element and its
  `innerHTML` carrying the translated label.

## Flagged decisions

DECISION FLAGGED FOR REVIEW: `previewHandler` first argument is a `DecafFileUploadPreviewApi`
object (files, errors, previewFile, previewUrls, value, setValue, handleClear, preview) vs passing
the Angular-like component instance — React function components have no instance; the object
exposes the same state and actions a handler could need and keeps the `{ data }` second argument
as in door 10.

DECISION FLAGGED FOR REVIEW: `refreshing?: boolean` added to `DecafFileUploadProps` vs deriving a
loading phase internally — the reference read branch keys `IonSkeletonText` off the directive
`refreshing` signal, which has no counterpart in `IFormFieldBaseProps`; the extra prop mirrors
the fieldset/wizard React-side flags and defaults to `false`.

DECISION FLAGGED FOR REVIEW: `DecafIcon` receives `removeIconSize` as its `size` prop, but the
icon resolves only numeric sizes and paints the calc length at 24px vs extending `DecafIcon` to
accept CSS lengths — the icon is a shared R06 kit primitive outside this slice's write scope;
flagged as a kit finding (the theme value and wiring match the reference).

DECISION FLAGGED FOR REVIEW: W3 shared registration/barrel/surface/rendering updates are left to
S7 (same precedent as run A/B) because the S6 prompt forbids touching shared files; the C34 spec
proves the folder files, byte-identical type-only theme, story exports and component surface, and
`ngx-decaf-file-upload` remains deliberately mapped to the legacy component until S7.

## Focused tests and gates run (verbatim)

- `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/file-upload.spec.tsx tests/unit/components/crud-field.spec.tsx`
  -> exit 0:

```
PASS tests/unit/components/file-upload.spec.tsx
    ✓ ships its folder theme parity stories and registration (45 ms)
    ✓ validates accept and size appends or replaces sorts and resets the input (220 ms)
    ✓ serializes restores removes and clears files in both value types (142 ms)
    ✓ previews images and xml safely and honours the preview handler (70 ms)
    ✓ renders drop and read branches and overrides every theme slot (316 ms)
PASS tests/unit/components/crud-field.spec.tsx
    ✓ ships its folder theme story and registration with the door props and callbacks (17 ms)
    ✓ dispatches every type to its element and forwards the shared props (63 ms)
    ✓ resolves the control from the session group or parent form and syncs value and dirty state (6 ms)
    ✓ runs the options pipeline once per new source and falls back on rejection (44 ms)
    ✓ maps translates strips and normalizes option rows and handles string sources (34 ms)
    ✓ renders error and helper together with unique ids and accessible linking (7 ms)
    ✓ hides from resolved visibility seeds checkbox groups and overrides every theme slot (17 ms)
Test Suites: 2 passed, 2 total
Tests:       12 passed, 12 total
Time:        2.757 s
```

- `npx eslint src/lib/components/file-upload/DecafFileUpload.tsx src/lib/components/file-upload/theme.ts src/lib/components/file-upload/DecafFileUpload.stories.tsx tests/unit/components/file-upload.spec.tsx`
  -> exit 0: `ESLint: No issues found`
- `npx tsc --noEmit -p tsconfig.json` -> exit 0 (no output).
- Not run in this bounded slice (prompt: focused tests, no builds or heavy shared gates):
  `npm run test:all`, `npm run build:prod`, `npm run test:lib`, `npm run test:circular`,
  `check-program.mjs`, Storybook build, demo build and the full `legacy removal`/contract specs;
  those remain S7's row gates.

## Tokens

- implementer: not available

## Quality checklist (frontend)

- Decoration: verified (no CSS file added; theme values byte-identical to the reference; no
  reflexive decoration).
- States: verified by specs for empty/has-files/dragging drop states, single/multiple selection,
  validation errors (max_size/not_allowed) in single and multiple modes, files/base64 restore and
  invalid/raw-base64 degradation, read empty/refreshing/rows, preview handler precedence and
  invalid/hostile preview no-ops. Visual states not checked in Storybook (see below).
- Accessibility: verified by specs for `role="group"` translated `aria-label`, `role="alert"`
  error text, hidden input not focusable through the group, translated button and remove
  `aria-label`s, row `role="button"` with Enter/Space preview, no dangling `for`/`id`, and
  translated labels; axe not run in this slice.
- Localization: existing `component.file_upload` en/pt catalogs used; `name` never anchors the
  locale (test asserts the select label is `Select File` with `name="avatar"`); no i18n files
  changed.
- Visual verification: `not visually verified - check Default, Multiple, EngineField, Documents,
  DirectoryMode, ReadOnly, ReadOnlySingleImage, Dark mode and Theme override canvases in light
  and dark at 1280 px and 375 px`; no BEFORE/AFTER screenshots were taken (new screen; Storybook
  build/server was not started in this bounded slice).
- Kit findings worth a ticket: `DecafIcon` ignores non-numeric CSS lengths passed as `size`
  (`removeIconSize` calc falls back to 24px); `IonLabel` textContent is unreliable in jsdom while
  `innerHTML` carries the slotted text.

## Changed paths

- Created:
  - `src/lib/components/file-upload/DecafFileUpload.tsx`
  - `src/lib/components/file-upload/theme.ts`
  - `src/lib/components/file-upload/README.md`
  - `src/lib/components/file-upload/DecafFileUpload.stories.tsx`
  - `tests/unit/components/file-upload.spec.tsx`
  - `workdocs/ai/specs/features/crud/evidence/R13-S6-CLAUDEP.md`
- Modified: none.
- Not committed (prompt forbids commit); legacy `RgxFileUpload.tsx`, shared files, REPORT.md and
  i18n untouched.

## Documented symbols

`DecafFileUpload`, `DecafFileUploadProps`, `DecafFileUploadPreviewApi`,
`DecafFileUploadPreviewHandler`, `FileUploadEntry`, `IFileUploadTheme`, `fileUploadTheme`.

STATUS: DONE
