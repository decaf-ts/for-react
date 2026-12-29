# Form elements - text checks

Build: `npm run lint`; `npx tsc --noEmit -p tsconfig.json`; `npm run build:prod`; `npm run test:lib`
Run contract: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/form-elements-contract.spec.tsx`
Run parity: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/form-elements-theme-parity.spec.ts`
Run label: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/label.spec.tsx`
Run error: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/field-error.spec.tsx`
Run input: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/input-field.spec.tsx`
Run password: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/password-field.spec.tsx`
Run textarea: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/text-area.spec.tsx`
Run range: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/range.spec.tsx`
Run pin: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/pin.spec.tsx`
Run pinmodal: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/pin-modal.spec.tsx`
Run checkbox: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/checkbox.spec.tsx`
Run radio: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/radio.spec.tsx`
Run surface: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/surface.spec.ts tests/unit/rendering.spec.tsx tests/unit/components/theme-contract.spec.tsx tests/unit/components/theme-parity.spec.ts tests/unit/engine/core/exports.spec.ts tests/unit/styling/styles-bundle.spec.ts`
Run s2: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/security-f2-html-sinks.spec.tsx tests/unit/security-f3-url-allowlist.spec.tsx tests/unit/barcode-sink-gate.spec.tsx tests/integration/fa1-empty-state-xss.spec.tsx tests/integration/fa2-svg-sanitizer.spec.tsx`
Run circular: `npm run test:circular`
Run program: `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`
Run lib: `npm run test:lib`
Run full: `npm run test:all`
Plan: `workdocs/ai/specs/features/form-elements-text/plan.md`

47 checks in 6 slices · 13 one-way doors · 0 open, of which 0 block

The specs live at `tests/unit/components/{label,field-error,input-field,password-field,text-area,pin,pin-modal,checkbox,radio,range,form-elements-contract}.spec.tsx`
and `tests/unit/components/form-elements-theme-parity.spec.ts`; the updated files are `tests/unit/surface.spec.ts`
and `tests/unit/rendering.spec.tsx`. Test names in the proofs below are the names the specs must use; the
implementer keeps them as written. Table sweeps run inside one `it` with a loop so the printed line stays stable.

## Checks

### S1 - shared vocabulary, field helper, label and field error

**C1** - The shared type module exports InputFieldSize and the root re-exports the shared types (AC 1)
Proof: run contract | ✓ exports InputFieldSize from the shared types and the public api

**C2** - The shared field helper module exports the props interfaces and the four pure helpers with the door 1 rules (AC 2, AC 5)
Proof: run contract | ✓ resolves described-by ids in caller error helper order without duplicates
Proof: run contract | ✓ matches field values with string equality empty equivalence and number-only numeric equivalence
Proof: run contract | ✓ applies explicit error and success overrides over control-derived state

**C3** - DecafLabel renders translated text, children, htmlFor, required mark, className and theme overrides (AC 6, AC 8)
Proof: run label | ✓ renders label text from label or text as text never as markup
Proof: run label | ✓ sets the htmlFor attribute when for is provided and omits it when empty
Proof: run label | ✓ renders the required asterisk with the theme requiredMark slot and aria-hidden when required
Proof: run label | ✓ applies className to the label element with the default classes
Proof: run label | ✓ renders children beside the display label span
Proof: run label | ✓ overrides every theme slot through the theme prop

**C4** - DecafFieldError renders nothing while empty and otherwise the alert with the theme wrapper and text slots and the ported error-message.css rule (AC 7)
Proof: run error | ✓ renders nothing when error is empty
Proof: run error | ✓ renders the error with role alert errorId and the wrapper and text slots
Proof: run error | ✓ applies caller className to the wrapper beside dcf-error-message
Proof: run error | ✓ overrides every theme slot through the theme prop
Proof: run contract | ✓ ships the ported stylesheets beside their components

**C5** - Every R10 component merges a theme override one level deep, follows the dark palette gate and renders under StrictMode without window (AC 8)
Proof: run input | ✓ overrides every theme slot through the theme prop
Proof: run input | ✓ applies disabled error and default classes with the size slot and dark class
Proof: run checkbox | ✓ overrides every theme slot through the theme prop
Proof: run radio | ✓ overrides every theme slot through the theme prop
Proof: run contract | ✓ renders every R10 component under StrictMode and on the server without window

### S2 - input field and password field

**C6** - The input field folder ships its files and the component accepts the shared props with the door 5 defaults (AC 9)
Proof: run contract | ✓ gives every R10 component its folder README story and spec
Proof: run input | ✓ renders the label and the editable input with the mapped attributes

**C7** - DecafInputField renders the readonly branch with a masked password and a dash for empty values (AC 10)
Proof: run input | ✓ renders the readonly branch with a masked password value and a dash for empty

**C8** - DecafInputField renders the editable branch with mapped attributes, aria contract, error and hint (AC 11)
Proof: run input | ✓ announces required with aria-required and never adds the native required attribute
Proof: run input | ✓ renders the label and the editable input with the mapped attributes
Proof: run input | ✓ combines described-by ids and renders one shared field error keeping the helper
Proof: run input | ✓ renders the helper id last and skips its own error inside a crud-field host

**C9** - DecafInputField applies size and state classes with the dark palette inside the state entries (AC 12)
Proof: run input | ✓ applies disabled error and default classes with the size slot and dark class

**C10** - DecafInputField renders the clear button only for clearable types with a value and enabled state, and clears value and control on click (AC 13)
Proof: run input | ✓ renders the clear button only for clearable types with a value enabled and not disabled
Proof: run input | ✓ clears the value and the control when the clear button is clicked

**C11** - DecafInputField keeps the native text as the single writer for partial numbers and leading zeros and emits raw event details (AC 14)
Proof: run input | ✓ keeps the typed text as the single writer for partial numbers and leading zeros
Proof: run input | ✓ updates the displayed text when value changes from code or the control
Proof: run input | ✓ emits input change blur and focus events with the raw string value

**C12** - Error and success props override control-derived state and the described-by join covers password, text area and the crud-host (AC 15)
Proof: run contract | ✓ applies explicit error and success overrides over control-derived state
Proof: run password | ✓ renders the hint and the shared field error with described-by ids
Proof: run textarea | ✓ renders the hint and the shared field error with described-by ids

**C13** - The password field folder ships its files, merges the input and password themes, masks the input and renders no clear button (AC 16)
Proof: run contract | ✓ gives every R10 component its folder README story and spec
Proof: run password | ✓ renders the label and a masked password input with the show toggle
Proof: run password | ✓ renders no clear button even with clearInput and hides the toggle with showToggle false
Proof: run password | ✓ overrides every theme slot through the theme prop

**C14** - The password toggle switches type and icon with translated labels, disables when disabled or readonly and masks the readonly branch (AC 17)
Proof: run password | ✓ toggles password visibility when the toggle icon is clicked
Proof: run password | ✓ ignores the toggle when disabled or readonly and disables the icon
Proof: run password | ✓ labels the toggle with the translated show and hide password keys
Proof: run password | ✓ masks the value in the readonly branch

**C15** - DecafPasswordField updates value and control and emits its events (AC 18)
Proof: run password | ✓ updates the value and emits input change blur and focus events

### S3 - text area and range

**C16** - The text area folder ships its files and the component renders the editable and readonly branches with its props (AC 19)
Proof: run contract | ✓ gives every R10 component its folder README story and spec
Proof: run textarea | ✓ renders the label and a textarea with the mapped rows cols and attributes
Proof: run textarea | ✓ renders the readonly branch with the whitespace-pre-wrap value or dash
Proof: run textarea | ✓ applies the shared form field classes with state and dark class
Proof: run textarea | ✓ declares autoGrow without changing the rendered attributes

**C17** - DecafTextArea focuses the textarea on autofocus and emits input, change, blur and focus events (AC 20)
Proof: run textarea | ✓ focuses the textarea when autofocus is true and leaves it unfocused when false
Proof: run textarea | ✓ updates the value and emits input change blur and focus events

**C18** - The range folder ships its files and DecafRange renders the native slider, label or fallback name and class slots (AC 21)
Proof: run contract | ✓ gives every R10 component its folder README story and spec
Proof: run range | ✓ renders a native range input with the translated fallback aria label
Proof: run range | ✓ associates the label and marks required with the label theme slot
Proof: run range | ✓ renders the size slot for every supported size and the focus and disabled slots
Proof: run range | ✓ reflects value min max and step in the native input
Proof: run range | ✓ overrides every theme slot through the theme prop

**C19** - DecafRange computes effectiveValue and fillPercent, uses the midpoint fill without writing and follows a bound control read-only (AC 22)
Proof: run range | ✓ paints the fill percent up to the thumb and drops the fill when disabled
Proof: run range | ✓ uses the midpoint fill for an absent or non-numeric value without writing it
Proof: run range | ✓ follows a bound control without ever writing a value into it

**C20** - Moving the range updates value and control, emits events, renders the readout, error and hint and ships range.css (AC 23)
Proof: run range | ✓ updates the numeric value and emits input and change events
Proof: run range | ✓ tracks the live readout with suffix when showValue is true
Proof: run range | ✓ renders the error alert and keeps the helper described
Proof: run contract | ✓ ships the ported stylesheets beside their components

### S4 - pin and pin modal

**C21** - The pin folder ships its files and the component accepts the shared props with the door 9 defaults (AC 24)
Proof: run contract | ✓ gives every R10 component its folder README story and spec
Proof: run pin | ✓ renders four boxes with sr-only digit labels and numeric attributes

**C22** - DecafPin renders the boxes with type, length fallback, masking, state classes, title, icon, reason, mismatch, error and hint (AC 25)
Proof: run pin | ✓ renders the box type length and masking attributes
Proof: run pin | ✓ resolves a non-positive or non-finite length to four boxes
Proof: run pin | ✓ masks filled boxes by default and renders digits plainly when isCodeHidden is false
Proof: run pin | ✓ renders the icon title reason mismatch hint and shared field error with described-by ids
Proof: run pin | ✓ overrides every theme slot through the theme prop

**C23** - Typing in the PIN accepts allowed characters, advances focus, emits partial and complete events and rejects invalid input (AC 26)
Proof: run pin | ✓ accepts digits advances focus and emits partial and complete code events
Proof: run pin | ✓ rejects characters outside onlyNumbers and accepts alphanumerics when false

**C24** - Paste filters and fills forward and blurs, Backspace clears and moves with its guard, Delete clears in place (AC 27)
Proof: run pin | ✓ filters pasted text from the focused box and blurs after a paste
Proof: run pin | ✓ clears the current box on Backspace and moves back unless isPrevFocusableAfterClearing is false
Proof: run pin | ✓ clears in place on Delete without moving focus

**C25** - The confirm stage stores the first code, completes on match, reports a mismatch and resets only when configured (AC 28)
Proof: run pin | ✓ runs the confirm step and reports a mismatch inline without completing
Proof: run pin | ✓ resets on mismatch only when resetOnMismatch is true
Proof: run pin | ✓ completes after the corrected confirmation entry

**C26** - External code, value and control changes normalize into the boxes with the code prop winning and the control resolver precedence (AC 29)
Proof: run pin | ✓ applies an external code prop and value or control changes normalized

**C27** - Pin focus rules run on mount and on click, and the readonly branch masks or shows the value (AC 30)
Proof: run pin | ✓ focuses the initial field and the last box on click when configured
Proof: run pin | ✓ renders the readonly masked display with bullets or plain digits

**C28** - DecafPinHandle exposes reset and focusOnField with the index bound check (AC 31)
Proof: run pin | ✓ exposes the ref handle reset and focusOnField with the index bound check

**C29** - Pin output events forward through onListenEvent with their output names and the detail payload (AC 32)
Proof: run pin | ✓ forwards output events through onListenEvent with the output names
Proof: run contract | ✓ forwards output events through onListenEvent with the output event name

**C30** - presentModalPin registers the pin tag, mounts the modal pin with its globals, returns the adapter or awaits the code and returns undefined without document (AC 33)
Proof: run pinmodal | ✓ registers the pin tag and presents ngx-decaf-pin with the modal pin classes and globals
Proof: run pinmodal | ✓ returns undefined without a document
Proof: run pinmodal | ✓ returns the presented adapter by default without awaiting dismissal
Proof: run pinmodal | ✓ resolves the confirmed code when awaitDismiss is true
Proof: run pinmodal | ✓ resolves undefined when awaitDismiss is true and the modal is cancelled
Proof: run pinmodal | ✓ confirms the modal with the code when codeCompleteEvent carries data
Proof: run pinmodal | ✓ ignores a data-less codeChangeEvent in the modal

### S5 - checkbox and radio

**C31** - The checkbox folder ships its files and the component accepts selector props with the door 11 defaults (AC 34)
Proof: run contract | ✓ gives every R10 component its folder README story and spec

**C32** - The single checkbox box, check and minus icons, label text, required mark and layout/color classes follow the reference (AC 35)
Proof: run checkbox | ✓ renders the single box appearance with the label and check icon when checked
Proof: run checkbox | ✓ renders the indeterminate minus icon and clears it on change
Proof: run checkbox | ✓ applies justify alignment label placement and color classes
Proof: run checkbox | ✓ renders label and option text as text never as markup

**C33** - The checkbox switch renders the hidden role switch input, track and knob classes, toggles and emits, and ignores disabled (AC 36)
Proof: run checkbox | ✓ renders the switch appearance with the hidden role switch input and track and knob classes
Proof: run checkbox | ✓ toggles the switch and emits changeEvent with the string boolean value
Proof: run checkbox | ✓ ignores clicks when disabled and paints the disabled switch
Proof: run checkbox | ✓ announces required on the single inputs and never on the options group

**C34** - The checkbox options group renders per-option boxes, toggles array values, disables options, labels the group and auto-selects once on required create (AC 37)
Proof: run checkbox | ✓ renders the options checkbox group and toggles array values
Proof: run checkbox | ✓ disables single options and labels the group through aria-labelledby
Proof: run checkbox | ✓ auto-selects the first option in a required create options group

**C35** - Checked derives from a non-null value, keeps the checked prop on null and the readonly branch renders the translated badge (AC 38)
Proof: run checkbox | ✓ derives checked from a non-null value and leaves it untouched when the value is null
Proof: run checkbox | ✓ renders the readonly badge with yes no or enabled disabled keys per appearance

**C36** - Checkbox renders the per-branch hint, shared error and described-by join (AC 39)
Proof: run checkbox | ✓ renders the hint per branch and the shared field error with described-by ids
Proof: run checkbox | ✓ overrides every theme slot through the theme prop

**C37** - The radio folder ships its files and the component accepts selector props with the door 12 defaults and mode fallback (AC 40)
Proof: run contract | ✓ gives every R10 component its folder README story and spec
Proof: run radio | ✓ falls an unknown mode value back to the default appearance

**C38** - The radio options group renders the shared-name inputs, mode widgets, selection, empty-selection guard and disabled rules (AC 41)
Proof: run radio | ✓ renders the options radiogroup with a shared name and translated labels
Proof: run radio | ✓ selects an option updates the value and emits a change event
Proof: run radio | ✓ allows clearing the selection only when allowEmptySelection is true
Proof: run radio | ✓ renders the default checkbox and switcher modes with their control classes
Proof: run radio | ✓ ignores clicks on disabled options and the disabled group
Proof: run radio | ✓ renders label and option text as text never as markup

**C39** - The single radio branch re-emits the current value and a required create group auto-selects once (AC 42)
Proof: run radio | ✓ renders the single radio branch with checked and change semantics
Proof: run radio | ✓ auto-selects the first option in a required create group

**C40** - The radio readonly branch, hint, shared error, described-by join, size/color/placement classes and radio.css follow the reference (AC 43)
Proof: run radio | ✓ renders the readonly branch with the matched translated option label
Proof: run radio | ✓ renders the hint and the shared field error with described-by ids
Proof: run radio | ✓ applies size color placement and alignment classes
Proof: run radio | ✓ overrides every theme slot through the theme prop
Proof: run contract | ✓ ships the ported stylesheets beside their components

### S6 - parity, contract, registration and gates

**C41** - Registration and barrels expose the nine components, presentModalPin, the themes and the nine tags (AC 44)
Proof: run surface | ✓ exports the complete component surface
Proof: run surface | ✓ registers every component selector exposed by for-angular

**C42** - The surface and rendering specs list the R10 names and no legacy form-element alias exists (AC 45)
Proof: run surface | ✓ exports the complete component surface
Proof: run surface | ✓ registers every component selector exposed by for-angular
Proof: run contract | ✓ never uses forwardRef or dangerouslySetInnerHTML in an R10 component

**C43** - Theme parity deep-equals every R10 theme constant and the reference arrays against for-angular at 8d9202f1 (AC 46)
Proof: run parity | ✓ matches every R10 theme constant to the for-angular reference
Proof: run parity | ✓ matches INPUT_FIELD_CLEAR_BUTTON_TYPES and radioModes to the for-angular reference

**C44** - The contract spec proves the pattern files, type-only themes, StrictMode and server render, frozen props, no sinks and onListenEvent forwarding (AC 47)
Proof: run contract | ✓ gives every R10 component its folder README story and spec
Proof: run contract | ✓ keeps every R10 theme module free of runtime imports
Proof: run contract | ✓ renders every R10 component under StrictMode and on the server without window
Proof: run contract | ✓ never uses forwardRef or dangerouslySetInnerHTML in an R10 component
Proof: run contract | ✓ renders a deep-frozen props object without mutation
Proof: run contract | ✓ forwards output events through onListenEvent with the output event name

**C45** - The ported stylesheets are bundled and the Storybook build exits 0 (AC 48)
Proof: run lib | test:lib OK
Proof: `npm run build-storybook`

**C46** - Every visible string resolves through useTranslate and the shipped catalog keys are used unchanged (AC 49)
Proof: run contract | ✓ uses only shipped catalog keys for visible strings
Proof: run contract | ✓ renders label text from label or text as text never as markup
Proof: run label | ✓ renders label text from label or text as text never as markup
Proof: run pin | ✓ renders the icon title reason mismatch hint and shared field error with described-by ids

**C47** - All row gates exit 0, the POLICY S2 specs stay green and the story visual check is recorded (AC 50)
Proof: run full | Tests: passed,
Proof: run circular | no circular dependency was found
Proof: run program | ok: 34 rows
Proof: run surface | ✓ exports the complete component surface
Proof: run s2 | ✓ sanitizes string inlineContent inside the open modal
Proof: `npm run build-storybook`

## Coverage

| Set (size) | Member -> proof | Unproven |
| --- | --- | --- |
| doors (13) | shared vocabulary C2 · folders and bridge C6 · themes and CSS C20 · label and error C3 · input field C8 · password field C13 · text area C16 · range C18 · pin C22 · pin modal C30 · checkbox C32 · radio C38 · registration C41 | - |
| R10 components (9) | DecafLabel C3 · DecafFieldError C4 · DecafInputField C8 · DecafPasswordField C13 · DecafTextArea C16 · DecafPin C22 · DecafCheckbox C32 · DecafRadio C38 · DecafRange C18 | - |
| registered tags (9) | ngx-decaf-label C41 · ngx-decaf-field-error C41 · ngx-decaf-input C41 · ngx-decaf-password-field C41 · ngx-decaf-text-area C41 · ngx-decaf-pin C41 · ngx-decaf-checkbox C41 · ngx-decaf-radio C41 · ngx-decaf-range C41 | - |
| theme constants and arrays (11) | table-driven over all 11 constants C43 | - |
| shared helpers (4) | resolveDescribedBy C2 · matchesFieldValue C2 · effectiveError C2 · effectiveSuccess C2 | - |
| label props (7) | theme C3 · for C3 · label C3 · text C3 · required C3 · className C3 · children C3 | - |
| field-error props (4) | theme C4 · error C4 · errorId C4 · className C4 | - |
| input field branches (4) | readonly C7 · editable C8 · clear button C10 · single writer C11 | - |
| input field states (5) | disabled C9 · error C9 · success or default C9 · clearable types C10 · crud host C8 | - |
| clearable types (5) | table-driven over all 5 types C10 | - |
| input field events (4) | input C11 · change C11 · blur C11 · focus C11 | - |
| password props (4) | showToggle C13 · autocomplete C13 · readonly C14 · no clear button C13 | - |
| password toggle labels (2) | show_password C14 · hide_password C14 | - |
| text area props (6) | rows C16 · cols C16 · autoGrow C16 · spellcheck C16 · inputmode C16 · autofocus C17 | - |
| range sizes (3) | small C18 · default C18 · large C18 | - |
| range states (4) | disabled C18 · focus C18 · readout C20 · error C20 | - |
| pin box types (4) | tel C22 · number C22 · text C22 · password C22 | - |
| pin key paths (3) | Backspace C24 · Delete C24 · Paste C24 | - |
| pin stages (2) | entry C23 · confirm C25 | - |
| pin output events (6) | inputEvent C29 · changeEvent C29 · blurEvent C29 · focusEvent C29 · codeChangeEvent C29 · codeCompleteEvent C29 | - |
| presentModalPin outcomes (4) | adapter C30 · awaitDismiss code C30 · cancel undefined C30 · server undefined C30 | - |
| checkbox views (3) | single box C32 · switch C33 · options C34 | - |
| checkbox colors (2) | blue C32 · gray C32 | - |
| checkbox label placements (5) | start C32 · end C32 · floating C32 · stacked C32 · fixed C32 | - |
| checkbox alignments (3) | start C32 · center C32 · end C32 | - |
| checkbox justifications (3) | start C32 · end C32 · space-between C32 | - |
| radio modes (3) | default C38 · checkbox C38 · switcher C38 | - |
| radio sizes (2) | md C40 · sm C40 | - |
| radio colors (2) | blue C38 · gray C38 | - |
| shipped catalog keys (12) | component.input_field.clear C46 · component.range.aria_label C46 · component.pin.intro C46 · component.pin.confirm C46 · component.pin.mismatch C46 · component.pin.digit C46 · common.show_password C46 · common.hide_password C46 · common.yes C46 · common.no C46 · common.enabled C46 · common.disabled C46 | - |
| ported sheets (3) | error-message.css C4 · radio.css C40 · range.css C20 | - |
| POLICY S2 specs (5) | security-f2-html-sinks C47 · security-f3-url-allowlist C47 · barcode-sink-gate C47 · fa1-empty-state-xss C47 · fa2-svg-sanitizer C47 | - |
| gates (7) | lint C47 · tsc C47 · test:all C47 · build:prod and test:lib C47 · test:circular C47 · check-program C47 · build-storybook C47 | - |

## Swept

- validation: C3, C10, C12, C25, C26
- failure modes: C26, C28, C30
- idempotency: C29, C34, C39
- authorization: n/a - the components expose no privilege or access check; the consumer decides who may edit
- concurrency: n/a - no asynchronous shared resource; PIN stages are synchronous state transitions
- data lifecycle: n/a - no persisted data; controls live in the R03 session form store
- dependency failure: C30 - no document resolves undefined; C11 - DOM writes are guarded
- state transitions: C22, C25, C26, C33
- observability: n/a - no logging requirement in this row

## Handoff

- **Settled mid-build:** none
- **Dispatched:** none
- **Boundary:** none closed yet
- **Abandoned:** none
- **Walked:** none yet
