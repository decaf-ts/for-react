# CRUD checks

Build: `npm run lint`; `npx tsc --noEmit -p tsconfig.json`; `npm run build:prod`; `npm run test:lib`
Run field: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/crud-field.spec.tsx`
Run form: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/crud-form.spec.tsx`
Run section: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/section.spec.tsx`
Run wizard: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/crud-wizard.spec.tsx`
Run fieldset: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/fieldset.spec.tsx`
Run add-properties: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/add-properties.spec.tsx`
Run file-upload: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/file-upload.spec.tsx`
Run contract: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/crud-contract.spec.tsx tests/unit/components/crud-theme-parity.spec.ts`
Run child-model: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/contract/child-model.spec.tsx`
Run read-hook: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/contract/crud-form-read-hook.spec.tsx`
Run nesting: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/contract/multiple-fieldset-nesting.spec.tsx`
Run root-tag: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/contract/root-tag.spec.tsx`
Run guard: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/surface.spec.ts tests/unit/rendering.spec.tsx tests/unit/engine/core tests/unit/engine/contract tests/unit/hooks tests/unit/components/form-elements-contract.spec.tsx tests/unit/components/form-elements-theme-parity.spec.ts tests/unit/components/form-elements-pickers-contract.spec.tsx tests/unit/components/form-elements-pickers-theme-parity.spec.ts tests/unit/components/theme-contract.spec.tsx tests/unit/components/theme-parity.spec.ts`
Run s2: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/security-f2-html-sinks.spec.tsx tests/unit/security-f3-url-allowlist.spec.tsx tests/unit/barcode-sink-gate.spec.tsx tests/integration/fa1-empty-state-xss.spec.tsx tests/integration/fa2-svg-sanitizer.spec.tsx`
Run circular: `npm run test:circular`
Run program: `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`
Run lib: `npm run test:lib`
Run full: `npm run test:all`
Run storybook: `npm run build-storybook`
Run demo: `npm run build:demo`
Plan: `workdocs/ai/specs/features/crud/plan.md`

46 checks in 7 slices · 12 one-way doors · 0 open, of which 0 block

The new specs live at `tests/unit/components/{crud-field,crud-form,section,crud-wizard,fieldset,add-properties,file-upload}.spec.tsx`,
`tests/unit/components/crud-contract.spec.tsx`, `tests/unit/components/crud-theme-parity.spec.ts`,
`tests/unit/engine/contract/{child-model,crud-form-read-hook,multiple-fieldset-nesting,root-tag}.spec.tsx` and the
fixture module `tests/unit/engine/support/crud-fixtures.tsx` (reusing `registerRendererFixtures` from
`renderer-fixtures.tsx`). Test names in the proofs below are the names the specs must use; the implementer keeps them
as written. Test counts: crud-field 7, crud-form 6, section 4, crud-wizard 5, fieldset 8, add-properties 7,
file-upload 5, crud-contract 4, crud-theme-parity 1, child-model 9, crud-form-read-hook 1, multiple-fieldset-nesting
1, root-tag 2.

## Checks

### S1 - `DecafCrudField`

**C1** - The crud-field folder ships its files, type-only door 2 theme, registration, door 4 props/callbacks and reference stories (AC 1)
Proof: run field | ✓ ships its folder theme story and registration with the door props and callbacks
Proof: run contract | ✓ keeps every CRUD theme module type only and matches the for-angular reference

**C2** - Every type dispatches to its R10/R11 element with the shared props forwarded, including the multiple variants and file accept default (AC 2)
Proof: run field | ✓ dispatches every type to its element and forwards the shared props

**C3** - The control resolves from formGroup/parentForm/node session with path||name, checkbox groups seed from checked options, and child events sync value and dirty state (AC 3)
Proof: run field | ✓ resolves the control from the session group or parent form and syncs value and dirty state

**C4** - The options source is registryEntry ?? options, resolvers run per new reference with stale/rejected settlement handling, and model-class results query the repository DSC (AC 4)
Proof: run field | ✓ runs the options pipeline once per new source and falls back on rejection

**C5** - Option rows run mapper, translation, stripHTML, flag normalization, the SELECT empty option and the string-source column hide (AC 5)
Proof: run field | ✓ maps translates strips and normalizes option rows and handles string sources

**C6** - The error renders alongside the helper with role alert, instance-unique ids and described-by linking, following the failing validator and clearing when valid (AC 6)
Proof: run field | ✓ renders error and helper together with unique ids and accessible linking

**C7** - Resolved visibility hides the field, authored hidden is ignored, the host context exposes inputId and the theme override replaces every slot (AC 7)
Proof: run field | ✓ hides from resolved visibility seeds checkbox groups and overrides every theme slot

### S2 - `DecafCrudForm` and `DecafSection`

**C8** - Both folders ship Decaf<Name>.tsx, a type-only parity theme, README, stories (section included), registration and door 8 props (AC 8)
Proof: run form | ✓ ships its folder theme parity stories and registration
Proof: run section | ✓ ships its folder theme story and registration
Proof: run contract | ✓ gives every CRUD component its folder README story and spec

**C9** - The form root carries className in every branch inside one card (container when fullscreen); CREATE/UPDATE render a form with layout/helper/buttons and READ/DELETE a section with layout/helper/clear and delete only when delete + modelId (AC 9)
Proof: run form | ✓ renders the card branches and root class in every operation

**C10** - Submit/clear/delete/secondary labels, defaults, colors, fills, expands and icons resolve in the door 5 order (AC 10)
Proof: run form | ✓ derives labels button defaults icons and the secondary action

**C11** - Submit resolves the event name, invalid emits onSubmitInvalid/submitInvalidEvent, a disabled submit is a hard gate, the registry resets, delete and secondary emit their own submit events (AC 11)
Proof: run form | ✓ submits validates blocks a disabled submit and resets the registry

**C12** - The field-options store publishes to session globals through the ref handle and joined fields re-render or fall back to declared options (AC 12)
Proof: run form | ✓ publishes the field options store and re-renders joined fields

**C13** - Gap/flexMode resolve from input then model props with nested grids isolated and the theme override replaces every slot (AC 13)
Proof: run form | ✓ resolves gap and flex mode from input or model and overrides every theme slot

**C14** - Section frames from framed + knobs, forwards layout props, emits flex only in flex mode, renders no form semantics and keeps uid on the host only (AC 14)
Proof: run section | ✓ frames the root from framed and the individual knobs
Proof: run section | ✓ forwards layout props and emits the flex slot only in flex mode
Proof: run section | ✓ keeps the uid on the host only and overrides every theme slot

### S3 - `DecafCrudWizard`

**C15** - The crud-wizard folder ships its files, type-only parity theme, registration, door 7 props/handle and reference stories (AC 15)
Proof: run wizard | ✓ ships its folder theme parity stories and registration

**C16** - Titles resolve from pages/pageTitles/number, child pages clamp, startPage coerces, the step list renders tokens and aria-current, and Back disables on page 1 (AC 16)
Proof: run wizard | ✓ resolves pages titles clamping and start page with disabled Back on page one

**C17** - Next validates, emits completed/shown pageEvents, submits the merged payload and emits ValidationError for an invalid modal child (AC 17)
Proof: run wizard | ✓ validates pages emits page events and submits the merged payload

**C18** - The pageChange gate keeps only false/rejection/throw, advances on true/undefined, sets busy with disabled buttons and ignores calls until settled or destroyed (AC 18)
Proof: run wizard | ✓ runs the page gate sync async with busy guard and destroy

**C19** - Non-paginated renders all sections with Back reset and one submit, projected actions sit between Back and Next in paginated mode only, nested childOf and hidden filtering work and the theme override replaces every slot (AC 19)
Proof: run wizard | ✓ renders sections in non paginated mode projects actions and overrides every theme slot

### S4 - `DecafFieldset`

**C20** - The fieldset folder ships its files, type-only parity theme, registration, door 8 props/handle and reference stories (AC 20)
Proof: run fieldset | ✓ ships its folder theme parity stories and registration

**C21** - max=1 forces single, not-multiple forces unorderable, the FormArray resolves via childOf or parentForm/session, only it disables, pk explicit is recorded, the mapper derives and locale defaults to component.fieldset (AC 21)
Proof: run fieldset | ✓ forces mode flags resolves its form array and derives the mapper

**C22** - The edit branch renders the root classes/roles/id, the card/header/clear button, form area, max message, buttons row and heading aria-level 3 (AC 22)
Proof: run fieldset | ✓ renders the edit branch card header clear button max message and actions

**C23** - Add validates, enforces unique values with positional interpolation, appends bounded by max, updates in place with cancel revert and binds active-page children without overwriting child multiple (AC 23)
Proof: run fieldset | ✓ adds validates uniqueness and updates in place with active page bindings

**C24** - Persisted removals open the confirm modal, non-persisted remove silently, UPDATE persisted removals emit one DELETE event, first/last/max removal recovery holds (AC 24)
Proof: run fieldset | ✓ confirms persisted removals emits delete events and recovers groups

**C25** - Drag and keyboard reorder move items and FormArray controls, renumber, setValue and focus the landed handle; the handle renders only when ordenable and is disabled under 2 items (AC 25)
Proof: run fieldset | ✓ reorders by drag and keyboard while keeping the form array aligned

**C26** - The read branch renders the loading spinner/status, empty text and one read layout per entry with hidden filtering (AC 26)
Proof: run fieldset | ✓ renders the read branch loading empty and per entry layouts

**C27** - Refresh fills groups or read blocks without running a parser, setValue retains valid/disabled/persisted rows, clear resets, extraction omits untouched rows and the theme override replaces every slot (AC 27)
Proof: run fieldset | ✓ refreshes from data retains valid groups clears and overrides every theme slot

### S5 - `DecafAddProperties`

**C28** - The add-properties folder ships its files, type-only parity theme, registration, door 9 props and reference stories (AC 28)
Proof: run add-properties | ✓ ships its folder theme and registration

**C29** - Four DecafInputField positions and four round clear DecafButton actions with aria-hidden DecafIcon compose the markup with zero raw controls, unique translated names and code-level readonly guards (AC 29)
Proof: run add-properties | ✓ composes the four input fields and four round actions without raw controls

**C30** - The boundary row model normalizes keys/drafts/readonly, saving commits and emits, deleting tombstones inherited keys so they leave rows/keys/objects (AC 30)
Proof: run add-properties | ✓ commits row drafts and tombstones deleted inherited keys

**C31** - The new-property row reveals add/discard on a non-empty name, add merges and clears both inputs, discard clears and focuses, and a re-added deleted key re-enables (AC 31)
Proof: run add-properties | ✓ adds and discards the new property row clearing typed values

**C32** - Editable labels resolve the input id, readonly captions omit for, no dangling associations or duplicate ids exist, and accessible names exist uniquely in en and pt (AC 32)
Proof: run add-properties | ✓ renders labels ids and unique accessible names in both locales

**C33** - Focus moves after add/delete/discard with readonly fallbacks, the polite live region announces add/delete, control boxes use --dcf-control-height, axe passes in light and dark and the theme override replaces every slot (AC 33)
Proof: run add-properties | ✓ moves focus and announces add and delete through the live region
Proof: run add-properties | ✓ derives control boxes from the token passes axe and overrides every theme slot

### S6 - `DecafFileUpload`

**C34** - The file-upload folder ships its files, type-only parity theme, registration, door 10 props and reference stories (AC 34)
Proof: run file-upload | ✓ ships its folder theme parity stories and registration

**C35** - Selection validates accept/size, records rejections, appends or replaces, sorts images after non-images, directory forces multiple+webkitdirectory, buttons click the hidden input and the drop area is a labelled group (AC 35)
Proof: run file-upload | ✓ validates accept and size appends or replaces sorts and resets the input

**C36** - Base64 and files serialization, previewFile, restore/degrade, clear, clear-all without picker, removal re-serialization and files-mode round-trip behave as in door 10 (AC 36)
Proof: run file-upload | ✓ serializes restores removes and clears files in both value types

**C37** - previewHandler wins first, images use validated data-image markup, XML renders escaped pre text, invalid URLs no-op, hostile payloads stay inert, and error cards render in single mode too (AC 37)
Proof: run file-upload | ✓ previews images and xml safely and honours the preview handler

**C38** - The drop-area state classes and drag counter work, the read branch renders label/empty/skeleton/rows with preview gestures, destroy resets local state only, name never anchors locale and the theme override replaces every slot (AC 38)
Proof: run file-upload | ✓ renders drop and read branches and overrides every theme slot

### S7 - legacy removal, contracts, guards and row gates

**C39** - The legacy component folders/files, legacy engine render methods, static form registry/legacy instance API, formProvider type and layout legacy props/branch are gone while the R03 statics stay (AC 39)
Proof: run contract | ✓ exports the CRUD surface and registers the seven tags
Proof: run guard | ✓ exports engine, services, pipes, and utils
Proof: run guard | ✓ removes the repository directive, Dynamic and the axios adapter from the package root

**C40** - Legacy callers migrate to DecafRenderer/DecafCrudForm/DecafCrudField with no removed import, the build stays green and the legacy tests are deleted or ported (AC 40)
Proof: `npx tsc --noEmit -p tsconfig.json`
Proof: `npm run build:prod`
Proof: `npm run build:demo`

**C41** - `child-model.spec.tsx` ports the active for-angular cases with the fixture list/switcher components (AC 41)
Proof: run child-model | Tests: 9 passed, 9 total

**C42** - `crud-form-read-hook.spec.tsx` ports the 1 case (fieldset rendered once in READ and UPDATE) (AC 42)
Proof: run read-hook | Tests: 1 passed, 1 total

**C43** - `multiple-fieldset-nesting.spec.tsx` ports the 1 case (nested multiple fieldsets keep arrays and isolate enabled state) (AC 43)
Proof: run nesting | Tests: 1 passed, 1 total

**C44** - `root-tag.spec.tsx` ports the 2 cases (layout root and crud-form root both render the columns) (AC 44)
Proof: run root-tag | Tests: 2 passed, 2 total

**C45** - Registration, barrels, surface/rendering guards drop the removed names and list the seven components/tags/themes, and the contract spec proves the component pattern (AC 45)
Proof: run contract | ✓ exports the CRUD surface and registers the seven tags
Proof: run contract | ✓ renders the components under StrictMode and on the server without window and never uses forwardRef
Proof: run guard | ✓ exports the complete component surface
Proof: run guard | ✓ registers every component selector exposed by for-angular

**C46** - Every row gate exits 0, the five POLICY S2 specs stay green, and the Storybook visual check is recorded with no committed screenshots (AC 46)
Proof: run guard | ✓ exports the engine core from the package root
Proof: run s2 | Test Suites: 5 passed, 5 total
Proof: run circular | no circular dependency was found
Proof: run program | ok: 34 rows
Proof: run lib | test:lib OK
Proof: run full | Test Suites: passed,
Proof: run storybook | Storybook build completed successfully
Proof: run demo | built in

## Coverage

| Set (size) | Member -> proof | Unproven |
| --- | --- | --- |
| doors (12) | crud field C4 · crud form C9 · section C14 · wizard C17 · fieldset C23 · add-properties C30 · file-upload C36 · session store C3 · themes C1 · legacy removal C39 · registration C45 · folders C8 | - |
| field dispatch types (9) | pin C2 · password C2 · textarea C2 · radio C2 · select C2 · multi-select C2 · checkbox C2 · file input C2 · text input C2 | - |
| field dispatch file variant (2) | single file input C2 · multiple file upload C2 | - |
| option pipeline stages (6) | registry precedence C4 · mapper C5 · translation C5 · stripHTML C5 · flag normalization C5 · select empty option C5 | - |
| crud-form branches (4) | create C9 · update C9 · read C9 · delete C9 | - |
| crud-form buttons (4) | submit C10 · clear C10 · delete C10 · secondary C10 | - |
| crud-form states (4) | valid submit C11 · invalid submit C11 · disabled submit C11 · registry reset C11 | - |
| section knobs (5) | framed C14 · outline C14 · rounded C14 · padding C14 · centered C14 | - |
| wizard pages (3) | pages array C16 · pageTitles C16 · numeric synthesis C16 | - |
| wizard gate answers (5) | true C18 · undefined C18 · false C18 · rejected C18 · throw C18 | - |
| wizard modes (2) | paginated C16 · sectioned C19 | - |
| fieldset branches (3) | edit C22 · read loading C26 · read items C26 | - |
| fieldset actions (6) | add C23 · update C23 · cancel C23 · remove C24 · reorder C25 · clear C27 | - |
| fieldset removal guards (3) | persisted confirm C24 · non-persisted C24 · repository UPDATE DELETE event C24 | - |
| fieldset retention rules (4) | disabled kept C27 · valid kept C27 · persisted kept C27 · invalid trailing dropped C27 | - |
| fieldset theme sets (3) | maxMessage pending/reached C27 · layoutRowGap all C27 · slots C20 | - |
| add-properties actions (4) | save C29 · delete C29 · add C29 · discard C29 | - |
| add-properties focus targets (4) | new row value C33 · next delete C33 · previous delete C33 · add-row name C33 | - |
| file-upload accept forms (4) | star C35 · mime wildcard C35 · exact mime C35 · extension C35 | - |
| file-upload value types (2) | base64 C36 · files C36 | - |
| file-upload preview paths (4) | image lightbox C37 · xml pre C37 · previewHandler C37 · invalid no-op C37 | - |
| file-upload branches (2) | edit C38 · read C38 | - |
| contracts closed (4) | child-model C41 · crud-form-read-hook C42 · multiple-fieldset-nesting C43 · root-tag C44 | - |
| removed legacy symbols (7) | RgxSteppedForm C39 · RgxComponentRenderer C39 · RgxModelRenderer C39 · legacy engine render C39 · static form registry C39 · legacy layout branch C39 · formProvider type C39 | - |
| migrated callers (10) | DecafModal C40 · DecafOffcanvas C40 · RgxDashboard C40 · BaseChart C40 · DswSettingsDrawer C40 · DashboardPage C40 · FieldsetPage C40 · StepsFormPage C40 · ModelPage C40 · DemoForm C40 | - |
| new components exported (7) | DecafCrudField C45 · DecafCrudForm C45 · DecafSection C45 · DecafCrudWizard C45 · DecafFieldset C45 · DecafAddProperties C45 · DecafFileUpload C45 | - |
| new tags registered (7) | ngx-decaf-crud-field C45 · ngx-decaf-crud-form C45 · ngx-decaf-section C45 · ngx-decaf-crud-wizard C45 · ngx-decaf-fieldset C45 · ngx-decaf-add-properties C45 · ngx-decaf-file-upload C45 | - |
| existing guards (10) | engine core C46 · 11 existing contracts C46 · hooks C45 · form elements contract C45 · form elements parity C45 · pickers contract C45 · pickers parity C45 · surface C45 · rendering C45 · theme guards C45 | - |
| POLICY S2 specs (5) | security-f2-html-sinks C46 · security-f3-url-allowlist C46 · barcode-sink-gate C46 · fa1-empty-state-xss C46 · fa2-svg-sanitizer C46 | - |
| row gates (8) | lint C46 · tsc C40 · test:all C46 · build and test:lib C40 · circular C46 · check-program C46 · storybook C46 · build:demo C40 | - |
| new specs (13) | crud-field C1 · crud-form C8 · section C8 · crud-wizard C15 · fieldset C20 · add-properties C28 · file-upload C34 · crud-contract C45 · crud-theme-parity C45 · child-model C41 · crud-form-read-hook C42 · multiple-fieldset-nesting C43 · root-tag C44 | - |

## Swept

- validation: C2, C3, C5, C6, C23, C35, C37
- failure modes: C4, C11, C18, C23, C27, C36
- idempotency: C12, C18, C24, C25, C36
- authorization: n/a - the CRUD components add no access check; route guards arrive with R15
- concurrency: C4, C18, C23, C26
- data lifecycle: C27, C30, C31, C36, C37
- dependency failure: C4, C35, C36, C46
- state transitions: C11, C16, C17, C18, C22, C23, C24, C26
- observability: existing - R01 engine logs hook/callback failures; `REPORT.md` records the visual check

## Handoff

- **Settled mid-build:** none; the build has not started
- **Before the build:** baseline gates green at `4cc6fe0e154df721705036649e6473f568f9497e` (`evidence/baseline-gates.md`); reference delta empty for the R13 paths (`evidence/reference-delta.md`); shape proposals written and judged (`evidence/PROPOSALS.md`, `REPORT.md` `## Decision`)
- **Dispatched:** none
- **Boundary:** none closed yet
- **Abandoned:** none
- **Walked:** none yet
