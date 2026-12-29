# Form elements - pickers checks

Build: `npm run lint`; `npx tsc --noEmit -p tsconfig.json`; `npm run build:prod`; `npm run test:lib`
Run contract: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/form-elements-pickers-contract.spec.tsx`
Run parity: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/form-elements-pickers-theme-parity.spec.ts`
Run select: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/select.spec.tsx`
Run multiselect: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/multi-select.spec.tsx`
Run multiinput: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/multi-input.spec.tsx`
Run datepicker: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/date-picker.spec.tsx`
Run timepicker: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/time-picker.spec.tsx`
Run fileinput: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/file-input.spec.tsx`
Run folder: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/folder-input.spec.tsx`
Run paths: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/folder-paths.spec.ts`
Run guard: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/surface.spec.ts tests/unit/rendering.spec.tsx tests/unit/components/theme-contract.spec.tsx tests/unit/components/theme-parity.spec.ts tests/unit/components/form-elements-contract.spec.tsx tests/unit/components/form-elements-theme-parity.spec.ts tests/unit/engine/core/exports.spec.ts tests/unit/styling/styles-bundle.spec.ts`
Run s2: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/security-f2-html-sinks.spec.tsx tests/unit/security-f3-url-allowlist.spec.tsx tests/unit/barcode-sink-gate.spec.tsx tests/integration/fa1-empty-state-xss.spec.tsx tests/integration/fa2-svg-sanitizer.spec.tsx`
Run circular: `npm run test:circular`
Run program: `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`
Run lib: `npm run test:lib`
Run full: `npm run test:all`
Plan: `workdocs/ai/specs/features/form-elements-pickers/plan.md`

50 checks in 5 slices · 13 one-way doors · 0 open, of which 0 block

The specs live at `tests/unit/components/{select,multi-select,multi-input,date-picker,time-picker,file-input,folder-input,form-elements-pickers-contract}.spec.tsx`,
`tests/unit/components/folder-paths.spec.ts` and `tests/unit/components/form-elements-pickers-theme-parity.spec.ts`; the
updated files are `tests/unit/surface.spec.ts` and `tests/unit/rendering.spec.tsx`. Test names in the proofs below
are the names the specs must use; the implementer keeps them as written. Table sweeps run inside one `it` with a
loop so the printed line stays stable.

## Checks

### S1 - shared combobox, select and multi-select

**C1** - The select folder ships its files, the theme constant and the shared combobox hook (AC 1)
Proof: run contract | ✓ gives every R11 component its folder README story and spec
Proof: run parity | ✓ matches SELECT_SEARCH_THRESHOLD and FOLDER_INPUT_ICON_SIZE to the for-angular reference
Proof: run select | ✓ renders the label and the combobox trigger without a native select

**C2** - useRgxCombobox computes searchable above six options, active and listbox ids and translated filtering (AC 2)
Proof: run select | ✓ renders the search box only above six options and filters by rendered text with no-results row
Proof: run select | ✓ renders the label and the combobox trigger without a native select
Proof: run multiselect | ✓ shows the search box above six options and filters while keeping selected rows

**C3** - The combobox keyboard model opens, moves with wrap, jumps, selects once, closes and guards disabled (AC 3)
Proof: run select | ✓ follows combobox keyboard model with wrap home end enter escape tab and focusout
Proof: run select | ✓ never opens when disabled or readonly and renders the readonly branch

**C4** - The open panel is promoted through useRgxOverlayPanel and keeps the absolute fallback (AC 4)
Proof: run select | ✓ raises the panel to the top layer and keeps the absolute fallback
Proof: run multiselect | ✓ raises the dropdown wrapper to z-30 while open

**C5** - DecafSelect accepts the selector props with the door 4 defaults (AC 5)
Proof: run select | ✓ renders the label and the combobox trigger without a native select
Proof: run select | ✓ tracks the open and dismiss events and the ref handle open close toggle

**C6** - The native combobox trigger renders the combobox contract, selected text or placeholder, chevron and no native select (AC 6)
Proof: run select | ✓ renders the label and the combobox trigger without a native select
Proof: run select | ✓ preselected value marks its option selected and a blank empty option shows the generic label
Proof: run select | ✓ renders the translated placeholder and applies aria-describedby ids

**C7** - The panel renders the search box, listbox rows, option states, check icon and no-results row (AC 7)
Proof: run select | ✓ opens the panel and renders the option rows only while open
Proof: run select | ✓ renders the search box only above six options and filters by rendered text with no-results row
Proof: run select | ✓ ignores disabled options and disabled option rows

**C8** - Selection writes value and control, emits the original value, closes and refocuses, and controlled mode keeps the host value (AC 8)
Proof: run select | ✓ selects an option updates value and control emits change and closes
Proof: run select | ✓ keeps non-string option values and emits the original value
Proof: run select | ✓ controlled mode emits the requested value and keeps the host value

**C9** - Open, cancel and dismiss events and the DecafSelectHandle follow the reference (AC 9)
Proof: run select | ✓ tracks the open and dismiss events and the ref handle open close toggle

**C10** - The clear strip follows the clear rule and clears value and control (AC 10)
Proof: run select | ✓ renders the clear button only per the clear rule and clears value and control

**C11** - The read branch renders the matched translated label or value or dash and no control (AC 11)
Proof: run select | ✓ never opens when disabled or readonly and renders the readonly branch

**C12** - The ionic branch renders IonSelect and IonSelectOption with interface options, state classes and events (AC 12)
Proof: run select | ✓ renders IonSelect with options interface options and state classes when native is false
Proof: run select | ✓ updates value and emits change from ionChange and forwards ionFocus and ionBlur

**C13** - resolveSelectInterface applies the ten and one option boundaries and binds the resolved interface directly (AC 13)
Proof: run select | ✓ resolves the ionic interface scheme with ten and one option boundaries
Proof: run select | ✓ renders IonSelect with options interface options and state classes when native is false

**C14** - The multi-select folder ships its files and the component accepts the selected props with the shared hook (AC 14)
Proof: run contract | ✓ gives every R11 component its folder README story and spec
Proof: run multiselect | ✓ renders chips for the selected prop and omits unknown values

**C15** - The multi-select trigger renders the combobox, chips with named focusable remove buttons, placeholder and chevron (AC 15)
Proof: run multiselect | ✓ renders the combobox and multiselectable listbox with aria-selected rows and check glyph
Proof: run multiselect | ✓ removes a chip through its named remove button and updates value and control

**C16** - Toggling and removing update selected, value and control, emit only selectionChangeEvent, keep the panel open and resync (AC 16)
Proof: run multiselect | ✓ toggles options without closing the panel and emits selectionChangeEvent array
Proof: run multiselect | ✓ removes a chip through its named remove button and updates value and control
Proof: run multiselect | ✓ resyncs selectedOptions from the selected prop

**C17** - The multi-select read branch, disabled state, hint and described-by contract follow the reference (AC 17)
Proof: run multiselect | ✓ renders the read branch chips or dash and never opens while disabled
Proof: run multiselect | ✓ renders the hint and shared field error with described-by ids
Proof: run multiselect | ✓ opens on click enter and space and closes on escape and focusout
Proof: run multiselect | ✓ overrides every theme slot through the theme prop

### S2 - multi-input and file-input

**C18** - The multi-input folder ships its files, theme and disabled-row stylesheet and the component accepts the defaults (AC 18)
Proof: run contract | ✓ gives every R11 component its folder README story and spec
Proof: run contract | ✓ ships the ported stylesheets beside their components
Proof: run multiinput | ✓ renders one row per bound value with shared ids and aria labels

**C19** - The multi-input editable branch renders the IonReorderGroup rows, row inputs, remove and keyboard reorder handle (AC 19)
Proof: run multiinput | ✓ renders one row per bound value with shared ids and aria labels
Proof: run multiinput | ✓ reorders rows through ionReorderEnd and commits the order completing false
Proof: run multiinput | ✓ moves a row through keyboard reorder and focuses the landed handle
Proof: run multiinput | ✓ hides add remove and reorder affordances when disabled and handles not ordenable

**C20** - The clean payload and editing rows stay separate and typing, add, remove and reorder emit the reference events (AC 20)
Proof: run multiinput | ✓ commits the clean payload on keystroke and emits inputEvent raw row
Proof: run multiinput | ✓ filters blank rows and parses numbers when type is number
Proof: run multiinput | ✓ adds a row and hides the add button at maxItems with the counter palettes
Proof: run multiinput | ✓ removes a row and keeps the last row invariant
Proof: run multiinput | ✓ preserves a trailing typed row when external value writes match the clean payload

**C21** - maxItems hides the add button, renders the counter palettes and uses add_first while empty (AC 21)
Proof: run multiinput | ✓ adds a row and hides the add button at maxItems with the counter palettes
Proof: run multiinput | ✓ renders a single row without an add button at maxItems 1
Proof: run multiinput | ✓ uses the component.multi_input locale keys for add_first add remove reorder and counter

**C22** - External value writes rebuild rows only on clean differences, normalize scalars and arrays, and the read branch renders lines (AC 22)
Proof: run multiinput | ✓ preserves a trailing typed row when external value writes match the clean payload
Proof: run multiinput | ✓ renders the read branch per value or dash and readonly input

**C23** - The file-input folder ships its files and the component accepts the door 9 props with no native required (AC 23)
Proof: run contract | ✓ gives every R11 component its folder README story and spec
Proof: run fileinput | ✓ renders the native file input with accept multiple and aria attributes

**C24** - The empty value renders the native file input and a chosen file swaps to the preview only when preview is on and single (AC 24)
Proof: run fileinput | ✓ renders the native file input with accept multiple and aria attributes
Proof: run fileinput | ✓ swaps the native input for the preview row and back after Remove
Proof: run fileinput | ✓ keeps the native input with selectionPreview false or multiple

**C25** - Validation rejects accept and size failures without mutating values, maps the error messages and serializes base64 or files (AC 25)
Proof: run fileinput | ✓ defaults to base64 and sets control and value to the data URL
Proof: run fileinput | ✓ keeps the FileList in the control while value and event carry the file name in files mode
Proof: run fileinput | ✓ rejects an accept mismatch without changing value or control and maps not_allowed message
Proof: run fileinput | ✓ sets the max_size error with the MB limit when the file exceeds maxFileSize

**C26** - The preview row shows thumbnail or icon, name, Remove, moves focus and announces in one polite live region (AC 26)
Proof: run fileinput | ✓ swaps the native input for the preview row and back after Remove
Proof: run fileinput | ✓ shows a thumbnail for an image data URL and an icon and name for other files
Proof: run fileinput | ✓ moves focus to Remove after a choice and back to the input after Remove
Proof: run fileinput | ✓ announces choice and removal in a polite live region

**C27** - Remove and empty selection clear value and control, emit undefined, return the input and ignore disabled (AC 27)
Proof: run fileinput | ✓ swaps the native input for the preview row and back after Remove
Proof: run fileinput | ✓ clears value control and emits undefined on empty selection
Proof: run fileinput | ✓ names every control and keeps label association and no dangling described-by ids

**C28** - The file read branch renders the shared row or text, follows the bound control and keeps described-by and blur rules (AC 28)
Proof: run fileinput | ✓ renders the read branch row or text for data URLs files and plain text
Proof: run fileinput | ✓ follows the bound control value reset and disabled changes
Proof: run fileinput | ✓ marks blur touched emits change and blur events and forwards onListenEvent
Proof: run fileinput | ✓ paints the input default and disabled surfaces and keeps a single focus indicator

### S3 - date-picker and time-picker

**C29** - Both picker folders ship their files and props and package.json adds flatpickr only (AC 29)
Proof: run contract | ✓ gives every R11 component its folder README story and spec
Proof: run datepicker | ✓ initializes flatpickr with the reference config and alt format per language
Proof: run timepicker | ✓ initializes flatpickr in time-only mode and emits H:i values

**C30** - DecafDatePicker lazily initializes flatpickr with the reference config and locale alt formats and destroys it (AC 30)
Proof: run datepicker | ✓ initializes flatpickr with the reference config and alt format per language
Proof: run datepicker | ✓ re-applies locale and alt format when the language changes to pt
Proof: run datepicker | ✓ destroys the flatpickr instance on unmount

**C31** - Typed dates commit as ISO, invalid text stays, values and events follow the contract and clear calls flatpickr clear (AC 31)
Proof: run datepicker | ✓ commits a typed date on enter and blur as ISO and emits change and dateChange
Proof: run datepicker | ✓ keeps the prior value and invalid typed text when parsing fails
Proof: run datepicker | ✓ renders the clear button per the clear rule and clears flatpickr

**C32** - The date-picker alt input mirrors attributes and classes, the clear rule and branches follow, and the CSS and story import rules hold (AC 32)
Proof: run datepicker | ✓ renders the label required aria and described-by attributes on the visible alt input
Proof: run datepicker | ✓ renders the clear button per the clear rule and clears flatpickr
Proof: run datepicker | ✓ renders the standalone and form group theme slots icons and hint
Proof: run datepicker | ✓ renders the readonly branch with the value or dash
Proof: run contract | ✓ ships the ported stylesheets beside their components

**C33** - DecafTimePicker lazily initializes flatpickr in time-only mode, commits H:i values, clears and reads defaultTime once (AC 33)
Proof: run timepicker | ✓ initializes flatpickr in time-only mode and emits H:i values
Proof: run timepicker | ✓ reads defaultTime only at initialization
Proof: run timepicker | ✓ renders the clear button per the clear rule and clears flatpickr
Proof: run timepicker | ✓ destroys the flatpickr instance on unmount

**C34** - Both pickers render their branches, attributes and icons and forward their outputs through onListenEvent (AC 34)
Proof: run timepicker | ✓ renders label required aria described-by and the clock icon
Proof: run timepicker | ✓ renders the readonly branch and the form and standalone branches
Proof: run timepicker | ✓ forwards change and timeChange through onListenEvent
Proof: run datepicker | ✓ forwards change and dateChange through onListenEvent
Proof: run datepicker | ✓ overrides every theme slot through the theme prop
Proof: run timepicker | ✓ overrides every theme slot through the theme prop

### S4 - folder input

**C35** - The folder-input folder ships its files, exports the handler constants and types and the theme constants (AC 35)
Proof: run contract | ✓ gives every R11 component its folder README story and spec
Proof: run contract | ✓ exports the R11 handler constants types and path helpers from the barrels
Proof: run paths | ✓ knows the root of each kind of path

**C36** - The path helpers parse Linux, Windows and UNC roots, separators, normalization, parents, names, steps and containment (AC 36)
Proof: run paths | ✓ knows the root of each kind of path
Proof: run paths | ✓ knows the separator of each kind of path
Proof: run paths | ✓ normalizes Linux Windows and UNC paths
Proof: run paths | ✓ goes up to the root and stops there
Proof: run paths | ✓ goes into a folder with the separator of the path
Proof: run paths | ✓ names a folder by its last segment or by its root
Proof: run paths | ✓ gives the steps to a folder from the root in both path styles
Proof: run paths | ✓ tells whether a folder lives inside another in both path styles

**C37** - DecafFolderInput renders its label, composed input, strip, chevron, messages and read branch with button availability rules (AC 37)
Proof: run folder | ✓ renders the label or translated sr-only label and composes the kit input without duplicate alerts
Proof: run folder | ✓ places the pick strip the input and the chevron in DOM order and reserves padding
Proof: run folder | ✓ draws the pick strip only with a pick handler and browse and the chevron only with listFolders
Proof: run folder | ✓ turns both buttons off with browse false and uses the browser chooser default
Proof: run folder | ✓ renders the read branch for readonly read and delete

**C38** - Opening and listing render crumbs, up row, folder rows, truncated note, states, choose and announce (AC 38)
Proof: run folder | ✓ opens the tree lists startPath typed value then default and renders rows crumbs and states
Proof: run folder | ✓ enters a folder stays open enables up and stops at rootPath clamping a declared parent
Proof: run folder | ✓ chooses a folder by name and Use this folder closes announces and refocuses the field
Proof: run folder | ✓ shows loading skeletons empty state truncated note and failure with retry

**C39** - Use this folder and pickFolder handlers apply answers, treat cancel as no-op and show thrown messages (AC 39)
Proof: run folder | ✓ chooses a folder by name and Use this folder closes announces and refocuses the field
Proof: run folder | ✓ runs a registered pickFolder handler applies answers and treats cancel and AbortError as no-op
Proof: run folder | ✓ shows handler messages for failed list create and pick without changing the value

**C40** - The inline New folder row creates on click and Enter, reloads, announces, keeps failures and drops stale answers (AC 40)
Proof: run folder | ✓ offers New folder only with createFolder and newFolder and creates inline on click and Enter
Proof: run folder | ✓ cancels the inline create row and refocuses New folder
Proof: run folder | ✓ drops stale list create and pick answers after close newer request and unmount

**C41** - The tree keyboard model and focus management follow the reference (AC 41)
Proof: run folder | ✓ moves through rows with arrows home end wraps and Enter ArrowRight ArrowLeft and Escape
Proof: run folder | ✓ ignores arrows typed in text inputs and focuses the first row or retry after outcomes

**C42** - Folder outputs, onListenEvent forwarding and handler resolution through the prop and node registry follow the contract (AC 42)
Proof: run folder | ✓ emits inputEvent changeEvent blur and focus and writes the bound control
Proof: run folder | ✓ forwards every output through onListenEvent
Proof: run folder | ✓ resolves handlers through resolveHandler and node handlers fallback

**C43** - Described-by lists the validation error, handler error and helper in order, with hint and error visibility rules (AC 43)
Proof: run folder | ✓ renders validation error handler error and hint with described-by order
Proof: run folder | ✓ names every icon button and row control keeps a live region and no dangling ids

### S5 - parity, contract, registration and gates

**C44** - Registration and barrels expose the seven components, their themes and helpers (AC 44)
Proof: run guard | ✓ exports the complete component surface
Proof: run guard | ✓ registers every component selector exposed by for-angular
Proof: run contract | ✓ exports the R11 handler constants types and path helpers from the barrels

**C45** - The surface and rendering specs list the seven R11 names and tags and no legacy alias exists (AC 45)
Proof: run guard | ✓ exports the complete component surface
Proof: run guard | ✓ registers every component selector exposed by for-angular

**C46** - Theme parity deep-equals every R11 theme constant and constant to for-angular and themes are type-only (AC 46)
Proof: run parity | ✓ matches every R11 theme constant to the for-angular reference
Proof: run parity | ✓ matches SELECT_SEARCH_THRESHOLD and FOLDER_INPUT_ICON_SIZE to the for-angular reference
Proof: run contract | ✓ keeps every R11 theme module free of runtime imports

**C47** - The contract spec proves the pattern files, type-only themes, StrictMode and server render, frozen props, no sinks and onListenEvent forwarding (AC 47)
Proof: run contract | ✓ gives every R11 component its folder README story and spec
Proof: run contract | ✓ renders every R11 component under StrictMode and on the server without window
Proof: run contract | ✓ never uses forwardRef or dangerouslySetInnerHTML in an R11 component
Proof: run contract | ✓ renders a deep-frozen props object without mutation
Proof: run contract | ✓ forwards output events through onListenEvent with the output event name
Proof: run contract | ✓ uses only shipped catalog keys for visible strings

**C48** - The ported stylesheets and the flatpickr dependency reach the built package and Storybook builds (AC 48)
Proof: run lib | test:lib OK
Proof: `npm run build-storybook`

**C49** - The existing guard specs and the POLICY S2 specs stay green (AC 49, regression guard)
Proof: run guard | ✓ exports the complete component surface
Proof: run guard | ✓ registers every component selector exposed by for-angular
Proof: run guard | ✓ gives every primitive its folder README story spec and theme module
Proof: run guard | ✓ matches every component theme constant to the for-angular reference
Proof: run guard | ✓ orders compiled core theme and legacy styles
Proof: run s2 | ✓ sanitizes string inlineContent inside the open modal

**C50** - All row gates exit 0 and the story visual check is recorded (AC 50)
Proof: run full | Tests: passed,
Proof: run circular | no circular dependency was found
Proof: run program | ok: 34 rows
Proof: `npm run build-storybook`
Proof: run guard | ✓ exports the complete component surface

## Coverage

| Set (size) | Member -> proof | Unproven |
| --- | --- | --- |
| doors (13) | combobox hook C2 · folders and bridge C47 · themes and CSS C32 · select C6 · multi-select C15 · multi-input C19 · date-picker C32 · time-picker C34 · file-input C26 · paths C36 · folder input C37 · dependency C29 · registration C44 | - |
| R11 components (7) | DecafSelect C6 · DecafMultiSelect C15 · DecafMultiInput C19 · DecafDatePicker C32 · DecafTimePicker C34 · DecafFileInput C26 · DecafFolderInput C37 | - |
| registered tags (7) | ngx-decaf-select C44 · ngx-decaf-multi-select C44 · ngx-decaf-multi-input C44 · ngx-decaf-date-picker C44 · ngx-decaf-time-picker C44 · ngx-decaf-file-input C44 · ngx-decaf-folder-input C44 | - |
| theme constants and arrays (9) | table-driven over all 9 in C46 | - |
| select branches (2) | combobox C6 · Ionic select C12 | - |
| combobox keyboard paths (8) | Enter open C3 · Space open C3 · ArrowDown open/move C3 · ArrowUp C3 · Home C3 · End C3 · Enter select once C3 · Escape refocus C3 | - |
| combobox close paths (3) | Tab C3 · focusout C3 · disabled/readonly never open C3 | - |
| select interface resolution (3) | >10 popover -> modal C13 · <=1 popover C13 · other passthrough C13 | - |
| select clear states (5) | clearInput C10 · required without clearInput hidden C10 · disableClear hidden C10 · disabled/readonly hidden C10 · empty hidden C10 | - |
| select events (6) | openEvent C9 · dismissEvent C9 · cancelEvent C9 · changeEvent C8 · blurEvent C12 · focusEvent C12 | - |
| multi-select views (3) | chips editable C15 · read chips/dash C17 · disabled C17 | - |
| multi-select chip actions (2) | remove click C15 · remove Enter/Space C15 | - |
| multi-input views (3) | editable rows C19 · read lines C22 · disabled C19 | - |
| multi-input row states (4) | default C19 · disabled C19 · error C19 · success C19 | - |
| multi-input max palettes (2) | pending C21 · reached C21 | - |
| multi-input events (3) | inputEvent C20 · changeEvent C20 · blurEvent C20 | - |
| date-picker modes (4) | single C30 · multiple C30 · range C30 · time C30 | - |
| date-picker branches (3) | standalone C32 · form group C32 · readonly C32 | - |
| time-picker branches (3) | standalone C34 · form group C34 · readonly C34 | - |
| file-input value types (2) | base64 C25 · files C25 | - |
| file-input states (3) | empty C24 · chosen C26 · read C28 | - |
| file-input preview affordances (4) | thumbnail C26 · icon C26 · name C26 · Remove C27 | - |
| folder path kinds (3) | POSIX C36 · Windows drive C36 · UNC C36 | - |
| folder tree states (7) | closed C37 · loading C38 · listed C38 · empty C38 · failed C38 · truncated C38 · creating C40 | - |
| folder handlers (3) | listFolders C38 · createFolder C40 · pickFolder C39 | - |
| folder keyboard paths (7) | ArrowUp/Down C41 · Home/End C41 · Enter C41 · ArrowRight C41 · ArrowLeft C41 · Escape C41 · input keys ignored C41 | - |
| folder outputs (5) | inputEvent C42 · changeEvent C42 · blurEvent C42 · focusEvent C42 · folderChosenEvent C42 | - |
| picker output events (11) | openEvent C9 · cancelEvent C9 · dismissEvent C9 · changeEvent C8/C31/C33/C42 · blurEvent C12/C42 · focusEvent C12/C42 · selectionChangeEvent C16 · dateChangeEvent C31 · timeChangeEvent C33 · folderChosenEvent C42 · inputEvent C20/C42 | - |
| shipped catalog keys (28) | component.select.clear C10 · component.select.search C7 · component.select.no_selection C6 · component.select.no_results C7 · common.select C6 · component.multi_select.remove_option C15 · component.multi_select.toggle_options C15 · component.multi_input.add C21 · component.multi_input.add_first C21 · component.multi_input.remove C19 · component.multi_input.reorder C19 · component.multi_input.row_label C19 · component.multi_input.max_items C21 · component.multi_input.max_items_reached C21 · component.date_picker.clear C32 · component.time_picker.clear C34 · component.file_input.chosen C26 · component.file_input.removed C26 · component.file_input.selected_file C26 · component.file_input.remove_named C27 · component.file_upload.buttons.remove C26 · component.file_upload.errors.not_allowed C25 · component.file_upload.errors.max_size C25 · component.folder_input.browse C37 · component.folder_input.pick C37 · component.folder_input.field C37 · component.folder_input.panel C38 · component.folder_input.path C38 · component.folder_input.up C38 · component.folder_input.enter C38 · component.folder_input.use C39 · component.folder_input.new_folder C40 · component.folder_input.new_folder_name C40 · component.folder_input.create C40 · component.folder_input.cancel C40 · component.folder_input.loading C38 · component.folder_input.empty C38 · component.folder_input.failed C39/C40 · component.folder_input.retry C38 · component.folder_input.truncated C38 · component.folder_input.chosen C38 · component.folder_input.created C40 | - |
| ported sheets (2) | date-picker.css C32 · multi-input.css C18 | - |
| POLICY S2 specs (5) | security-f2-html-sinks C49 · security-f3-url-allowlist C49 · barcode-sink-gate C49 · fa1-empty-state-xss C49 · fa2-svg-sanitizer C49 | - |
| guard specs (8) | surface C44/C49 · rendering C44/C45 · theme-contract C49 · theme-parity C49 · form-elements-contract C47 · form-elements-theme-parity C46 · engine exports C49 · styles-bundle C49 | - |
| gates (7) | lint C50 · tsc C50 · test:all C50 · build:prod and test:lib C48 · test:circular C50 · check-program C50 · build-storybook C48/C50 | - |

## Swept

- validation: C25, C36, C43
- failure modes: C30, C39, C40
- idempotency: C16, C22, C27
- authorization: n/a - the pickers expose no privilege or access check; `rootPath` is a screen bound and the server enforces access
- concurrency: C40 - request tokens drop late list/create/pick answers
- data lifecycle: C31, C37 - entered values commit and come back through value/control
- dependency failure: C39 - a cancelled or unavailable folder chooser is a no-op; C30/C33 - flatpickr loads lazily in the effect and never breaks server render
- state transitions: C3, C24, C38, C40
- observability: n/a - no logging requirement in this row

## Handoff

- **Settled mid-build:** none
- **Dispatched:** none
- **Boundary:** none closed yet
- **Abandoned:** none
- **Walked:** none yet
