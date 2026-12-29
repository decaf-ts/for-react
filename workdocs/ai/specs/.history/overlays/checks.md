# Overlays checks

Build: `npm run lint`; `npx tsc --noEmit -p tsconfig.json`; `npm run build:prod`; `npm run test:lib`
Run host: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/utils/overlay-host.spec.tsx`
Run spinner: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/utils/overlay-spinner.spec.tsx`
Run toast-util: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/utils/overlay-toast.spec.tsx`
Run modal: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/modal.spec.tsx`
Run confirm: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/modal-confirm.spec.tsx`
Run helpers: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/modal-helpers.spec.tsx`
Run offcanvas: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/offcanvas.spec.tsx`
Run toast: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/toast.spec.tsx`
Run contract: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/overlays-contract.spec.tsx`
Run parity: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/overlays-theme-parity.spec.ts`
Run engine: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/overlay-engine.spec.tsx`
Run legacy: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/surface.spec.ts tests/unit/rendering.spec.tsx tests/unit/components.spec.tsx tests/unit/utils.spec.tsx tests/unit/security-f2-html-sinks.spec.tsx tests/unit/components/theme-contract.spec.tsx tests/unit/engine/core/exports.spec.ts tests/unit/styling/styles-bundle.spec.ts`
Run s2: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/security-f2-html-sinks.spec.tsx tests/unit/security-f3-url-allowlist.spec.tsx tests/unit/barcode-sink-gate.spec.tsx tests/integration/fa1-empty-state-xss.spec.tsx tests/integration/fa2-svg-sanitizer.spec.tsx`
Run circular: `npm run test:circular`
Run program: `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`
Run lib: `npm run test:lib`
Run full: `npm run test:all`
Plan: `workdocs/ai/specs/features/overlays/plan.md`

53 checks in 6 slices · 8 one-way doors · 0 open, of which 0 block

The specs live at `tests/unit/components/{modal,modal-confirm,modal-helpers,offcanvas,toast,overlays-contract}.spec.tsx`,
`tests/unit/components/overlays-theme-parity.spec.ts`, `tests/unit/utils/{overlay-host,overlay-spinner,overlay-toast}.spec.tsx`,
`tests/unit/engine/overlay-engine.spec.tsx` and the updated `tests/unit/{surface,utils}.spec.tsx`,
`tests/unit/rendering.spec.tsx`, `tests/unit/components.spec.tsx`, `tests/unit/security-f2-html-sinks.spec.tsx`.
Test names in the proofs below are the names the specs use; the implementer keeps them as written. Table sweeps run
inside one `it` with a loop so the printed line stays stable.

## Checks

### S1 - shared vocabulary, overlay host and spinner/toast services

**C1** - The shared vocabulary, roles, defaults and root exports match the for-angular contract (AC 1)
Proof: run contract | ✓ exports the R09 shared vocabulary from the shared modules and root
Proof: run contract | ✓ exports the overlay defaults and ActionRoles matching for-angular

**C2** - The overlay host mounts synchronously into document.body, unmounts once and returns undefined without document (AC 2)
Proof: run host | ✓ mounts into document.body synchronously and unmounts once
Proof: run host | ✓ returns undefined without document

**C3** - RgxSpinner implements IDecafSpinner over DecafLoading with defaults, serialized show, option forwarding and cleanup (AC 3)
Proof: run spinner | ✓ mounts one loading overlay updates it and removes it
Proof: run spinner | ✓ does not stack overlays when show calls overlap
Proof: run spinner | ✓ accepts an options object as the show message overload
Proof: run spinner | ✓ maps cssClass to className and forwards only the enumerated loading keys
Proof: run spinner | ✓ destroys the host after didDismiss and stays inert on the server
Proof: run spinner | ✓ seeds the singleton with the first call options only
Proof: run spinner | ✓ logs a mount failure through the logger

**C4** - RgxSpinner update, progress, remove, options and message behave like the for-angular helper (AC 4)
Proof: run spinner | ✓ opens an overlay when update runs before show
Proof: run spinner | ✓ advances numeric progress without regressing and caps it at 99
Proof: run spinner | ✓ uses the tracked message when true marks a percentage update
Proof: run spinner | ✓ uses a progress label when a numeric progress update has no message
Proof: run spinner | ✓ keeps a sensible label when a percentage-mode update has no message
Proof: run spinner | ✓ removes the overlay resets progress and avoids numeric regressions

**C5** - RgxToast implements IDecafToast semantic helpers and singleton with the for-angular defaults (AC 5)
Proof: run toast-util | ✓ applies facade defaults and the semantic color to the created toast
Proof: run toast-util | ✓ merges a partial override in inform and forces the dark color
Proof: run toast-util | ✓ seeds the singleton with a partial override on the first factory call

**C6** - RgxToast show and create serialize, replace the current toast, forward only the enumerated keys and clean up (AC 6)
Proof: run toast-util | ✓ presents a created toast exactly once and returns it
Proof: run toast-util | ✓ presents a toast from show exactly once
Proof: run toast-util | ✓ presents a toast and dismisses it before presenting its replacement
Proof: run toast-util | ✓ does not stack toasts when show calls overlap
Proof: run toast-util | ✓ serializes concurrent show and error calls without orphaning a toast
Proof: run toast-util | ✓ maps the legacy cssClass option to the component className input
Proof: run toast-util | ✓ merges a partial options override over the toast defaults in show
Proof: run toast-util | ✓ keeps DEFAULT_TOAST_OPTIONS unchanged across overrides
Proof: run toast-util | ✓ accepts a complete DecafToastOptions object and keeps its values
Proof: run toast-util | ✓ destroys the host after didDismiss and resolves without a document

**C7** - The legacy utilities spec asserts the component-backed spinner and toast behaviour (AC 7)
Proof: run legacy | ✓ shows updates and removes a component-backed spinner overlay
Proof: run legacy | ✓ renders toasts and resolves a role

### S2 - DecafModal over IonModal

**C8** - The modal folder ships the R09 pattern files, the type-only theme, the for-angular theme constant and the ported stylesheet (AC 8)
Proof: run contract | ✓ gives every R09 component its pattern files and non-empty spec
Proof: run contract | ✓ keeps every R09 theme module free of runtime imports
Proof: run parity | ✓ matches every R09 theme constant to the for-angular reference
Proof: run modal | ✓ ships the ported modal stylesheet without a palette declaration

**C9** - DecafModal accepts the for-angular prop surface and renders one IonModal with the host classes, resolved options and ref (AC 9, 10)
Proof: run modal | ✓ declares the for-angular prop defaults
Proof: run modal | ✓ renders one IonModal with the host classes variants and resolved options
Proof: run modal | ✓ adds the dark palette class and forwards the ref to the IonModal element

**C10** - The modal panel, header and title follow the for-angular layout, floating variants and sanitized translation (AC 11)
Proof: run modal | ✓ renders the centered panel dialog with the header title and floating variants
Proof: run modal | ✓ translates the title and follows language changes
Proof: run modal | ✓ sanitizes the translated title through the HTML sink

**C11** - The modal actions render the expand toggle, close button and derived icon color (AC 12)
Proof: run modal | ✓ renders the expand toggle and flips the expanded state and labels
Proof: run modal | ✓ renders the close button and cancels the modal
Proof: run modal | ✓ derives the icon color from the header background transparency and lightbox

**C12** - The modal body renders the loading spinner, inline content placement and children (AC 13)
Proof: run modal | ✓ renders the panel body and loading spinner when no content source is set
Proof: run modal | ✓ renders inline content before or after the main content and children after

**C13** - Inline content keeps the string, HTMLElement images-only and ReactNode channels safe (AC 14)
Proof: run modal | ✓ sanitizes a hostile string inlineContent
Proof: run modal | ✓ rebuilds an HTMLElement inlineContent images-only skipping non-image content
Proof: run modal | ✓ attaches HTMLElement images once per element and resets on swap
Proof: run modal | ✓ renders a ReactNode inlineContent as a trusted child

**C14** - The modal body resolves the model, tag, both and loading hops through RgxComponentRenderer (AC 15)
Proof: run modal | ✓ renders the model hop through RgxComponentRenderer and prefers it over tag
Proof: run modal | ✓ renders the tag hop only with globals and renders nothing for an unresolvable model
Proof: run modal | ✓ renders the panel body and loading spinner when no content source is set

**C15** - Field events are ignored and child emissions confirm with data or cancel otherwise, including submit outcomes (AC 16)
Proof: run modal | ✓ ignores field events and confirms or cancels on child emissions
Proof: run modal | ✓ routes submit outcomes with data to confirm and without data to cancel

**C16** - Modal prepare, present, create, popstate cancel, cancel/confirm roles, willDismiss and frozen inputs follow the contract (AC 17)
Proof: run modal | ✓ merges options three layers in prepare and binds handlers onto the model
Proof: run modal | ✓ presents with removeFocusTrap and cancels on browser popstate once
Proof: run modal | ✓ dismisses through IonModal with cancel and confirm roles and emits pending details
Proof: run modal | ✓ emits the dismissal detail data or event on willDismiss
Proof: run modal | ✓ accepts deep-frozen options and globals without mutation

**C17** - presentModal mounts the modal, defaults the operation and returns the full IDecafModal adapter (AC 18)
Proof: run helpers | ✓ presentModal defaults globals.operation to create and returns the presented adapter
Proof: run helpers | ✓ presentModal exposes every IDecafModal member and unmounts the host once dismissed
Proof: run helpers | ✓ presentModal returns undefined without document

**C18** - Every modal theme slot renders from the constant and the theme override reaches every leaf (AC 19)
Proof: run modal | ✓ overrides every modal theme slot through the theme prop
Proof: run contract | ✓ renders every R09 component under StrictMode and on the server without window

### S3 - DecafModalConfirm

**C19** - DecafModalConfirm accepts the for-angular props and merges modalTheme under modalConfirmTheme with the override (AC 20)
Proof: run confirm | ✓ merges the confirm theme over the modal theme one level and restores defaults
Proof: run confirm | ✓ declares the confirm prop defaults

**C20** - The confirm role, translated message, caller message and sanitized title/message follow the contract (AC 21)
Proof: run confirm | ✓ resolves the translated operation message and falls back to delete for unknown roles
Proof: run confirm | ✓ uses a caller message as given and sanitizes translated title and message

**C21** - The confirm badge color, icon, alert and plain layouts resolve from the role and props (AC 22)
Proof: run confirm | ✓ resolves the badge color and icon per mode and role
Proof: run confirm | ✓ renders the plain and alert title layouts
Proof: run confirm | ✓ accepts deep-frozen confirm props without mutation

**C22** - The confirm code gate generates a lowercase code and unlocks submission only on a matching typed value (AC 23)
Proof: run confirm | ✓ locks submission with the generated confirmation code and unlocks on match
Proof: run confirm | ✓ associates the code message with the input and confirm button only while required

**C23** - The confirm action buttons render the alert OK or plain cancel/confirm pair with defaults, visibility and payload (AC 24)
Proof: run confirm | ✓ renders the alert OK button and plain cancel and confirm buttons with defaults
Proof: run confirm | ✓ hides the buttons when showCancelButton or showConfirmButton is false
Proof: run confirm | ✓ confirms with the modal confirm payload and cancels through handleAction

**C24** - presentModalConfirm and presentModalAlert open the confirm and alert shapes and return the adapter (AC 25)
Proof: run helpers | ✓ presentModalConfirm builds the confirm modal with transparent header and confirm classes
Proof: run helpers | ✓ presentModalAlert builds the alert modal with the alert shape and close default role

**C25** - Every confirm theme slot, including each badge color entry, renders and the theme override reaches every leaf (AC 26)
Proof: run confirm | ✓ overrides every confirm theme slot through the theme prop
Proof: run confirm | ✓ walks every icon badge color entry from the theme constant

### S4 - DecafOffcanvas

**C26** - The offcanvas folder ships the pattern files, the byte-identical theme and the ported stylesheet (AC 27)
Proof: run contract | ✓ gives every R09 component its pattern files and non-empty spec
Proof: run parity | ✓ matches every R09 theme constant to the for-angular reference
Proof: run offcanvas | ✓ ships the ported offcanvas stylesheet without a host selector or palette

**C27** - DecafOffcanvas accepts the for-angular props and handle, renders no Ionic elements and stays SSR-safe (AC 28)
Proof: run offcanvas | ✓ has the documented defaults and renders an inert closed panel
Proof: run offcanvas | ✓ renders no Ionic elements and renders on the server without window
Proof: run offcanvas | ✓ keeps the panel in flow in push mode and renders no mask

**C28** - The offcanvas root, mask and panel compose the theme classes, ARIA state and open-only shadow (AC 29)
Proof: run offcanvas | ✓ renders every theme slot for each side and open state
Proof: run offcanvas | ✓ paints the panel shadow only while open
Proof: run offcanvas | ✓ renders the mask and its states only with the overlay

**C29** - The offcanvas header renders the translated text title, slots, close variants and override props (AC 30)
Proof: run offcanvas | ✓ renders the title as translated text with the close action and empty message
Proof: run offcanvas | ✓ renders the title as text never as HTML
Proof: run offcanvas | ✓ renders the icon button and none close variants and override props
Proof: run offcanvas | ✓ hides the whole header when none is set with no title and no header prop

**C30** - The offcanvas body renders children, renderer content by model or tag, the empty message and the footer slot (AC 31)
Proof: run offcanvas | ✓ renders content by children and by renderer model or tag
Proof: run offcanvas | ✓ renders the title as translated text with the close action and empty message
Proof: run full | Tests: passed,

**C31** - The offcanvas open and close transitions emit the lifecycle outputs, lock scroll and move and restore focus (AC 32)
Proof: run offcanvas | ✓ opens closes and toggles through the handle and emits the lifecycle outputs in order
Proof: run offcanvas | ✓ locks page scroll while the overlay is open and restores it on close
Proof: run offcanvas | ✓ moves focus into the panel on open and restores it on close
Proof: run offcanvas | ✓ leaves focus outside when the user closed the panel from an outside control

**C32** - Escape, Tab containment and focus pull-back follow escClose, defaultPrevented and the mask state (AC 33)
Proof: run offcanvas | ✓ closes on Escape unless escClose is false and honours defaultPrevented
Proof: run offcanvas | ✓ wraps the overlay Tab focus from the last focusable element to the first and back
Proof: run offcanvas | ✓ keeps focus on the overlay panel when it has no focusable element
Proof: run offcanvas | ✓ pulls focus back into the overlay panel when focus lands outside
Proof: run offcanvas | ✓ does not contain focus without the overlay

**C33** - Outside click closes only on the armed same-target click, never on drags, push mode, bgClose false or prevented clicks (AC 34)
Proof: run offcanvas | ✓ closes on an outside click but not on a drag or a lone pointerup
Proof: run offcanvas | ✓ does not close when the confirming click is default-prevented
Proof: run offcanvas | ✓ does not close on outside clicks when bgClose is false
Proof: run offcanvas | ✓ lets the clicked toggle control close the panel instead of being flipped back open
Proof: run offcanvas | ✓ never closes on an outside click in push mode but Escape still closes

**C34** - The scroll lock restores the exact body overflow and listeners and lock release on destroy (AC 35)
Proof: run offcanvas | ✓ locks page scroll while the overlay is open and restores it on close
Proof: run offcanvas | ✓ releases the document listeners and the scroll lock on destroy

**C35** - The fullscreen top layer shows on open, defers hide on close, toggles while open and ignores push and closed states (AC 36)
Proof: run offcanvas | ✓ escapes into the top layer while open when fullscreen is on
Proof: run offcanvas | ✓ returns to the page only after the slide-out transition ends
Proof: run offcanvas | ✓ falls back to the hide timer when no transitionend fires
Proof: run offcanvas | ✓ re-shows after a close that is still sliding out
Proof: run offcanvas | ✓ toggles the top layer while the panel stays open
Proof: run offcanvas | ✓ has no effect in push mode the panel never leaves the flow
Proof: run offcanvas | ✓ cancels the deferred exit on destroy no stray hide lands later
Proof: run offcanvas | ✓ never touches the popover layer by default and keeps the closed panel out of it
Proof: run offcanvas | ✓ applies the UA-neutralizing fullscreen root classes

**C36** - Every offcanvas theme slot renders from the constant and the theme override reaches every leaf (AC 37)
Proof: run offcanvas | ✓ overrides every offcanvas theme slot through the theme prop

### S5 - DecafToast

**C37** - The toast folder ships the pattern files, the byte-identical theme and the ported stylesheet (AC 38)
Proof: run contract | ✓ gives every R09 component its pattern files and non-empty spec
Proof: run parity | ✓ matches every R09 theme constant to the for-angular reference
Proof: run toast | ✓ ships the ported toast stylesheet without a host selector or palette

**C38** - DecafToast accepts the for-angular props, renders nothing closed and mounts the positioned container open (AC 39)
Proof: run toast | ✓ declares the default props and renders nothing while closed
Proof: run toast | ✓ renders the surface classes borders states and positions from the theme

**C39** - The toast surface composes base, border, state and layout classes with the status role (AC 40)
Proof: run toast | ✓ renders the surface classes borders states and positions from the theme

**C40** - The toast content renders the icon badge, header, message, children and close control per layout (AC 41)
Proof: run toast | ✓ renders the contextual icon and custom icon overrides with the badge classes
Proof: run toast | ✓ uses the divider plain and stacked content classes by layout and icon presence
Proof: run toast | ✓ renders the header message and children and the close control with the layout classes

**C41** - Toast buttons partition by side, resolve color, fill, classes and icon, and run handlers with false suppression (AC 42)
Proof: run toast | ✓ runs button handlers and suppresses dismissal when the handler returns false
Proof: run toast | ✓ partitions start and end buttons and resolves button colors fills and classes
Proof: run toast | ✓ renders the string shorthand buttons and icon labels

**C42** - Presentation follows the enter animation, callbacks, isOpen and duration auto-dismiss contract (AC 43)
Proof: run toast | ✓ presents the toast emits the presentation callbacks and sets isOpen
Proof: run toast | ✓ starts the enter animation only after the hidden state paints with two frames
Proof: run toast | ✓ auto-dismisses after the duration with the timeout role and keeps open at zero

**C43** - Dismissal follows the exit animation, callbacks, isOpen and boolean return contract (AC 43)
Proof: run toast | ✓ dismisses the toast emits the dismissal callbacks and sets isOpen false

**C44** - onWillDismiss and onDidDismiss resolve and replay the detail, isOpen drives transitions and the ref handle exposes the API (AC 44)
Proof: run toast | ✓ resolves onWillDismiss and onDidDismiss and replays the last detail
Proof: run toast | ✓ exposes present dismiss onWillDismiss and onDidDismiss through the ref handle

**C45** - The toast spec covers the theme contract, StrictMode, SSR and the theme override (AC 45)
Proof: run toast | ✓ overrides every toast theme slot through the theme prop
Proof: run toast | ✓ walks every toast color icon and border entry from the theme constant
Proof: run toast | ✓ renders under StrictMode and on the server without window

### S6 - contract/parity, legacy removal, engine wiring and gates

**C46** - The R09 contract spec proves pattern files, type-only themes, StrictMode/SSR, no forwardRef, shared exports, removal, tags and root exports (AC 46)
Proof: run contract | ✓ gives every R09 component its pattern files and non-empty spec
Proof: run contract | ✓ keeps every R09 theme module free of runtime imports
Proof: run contract | ✓ renders every R09 component under StrictMode and on the server without window
Proof: run contract | ✓ never uses forwardRef in a R09 component source
Proof: run contract | ✓ exports the R09 shared vocabulary from the shared modules and root
Proof: run contract | ✓ removes the legacy RgxModal file and its exported names
Proof: run contract | ✓ registers the four R09 engine tags to the Decaf components
Proof: run contract | ✓ exports the R09 components helpers and services from the package root

**C47** - Every R09 theme constant deep-equals the for-angular reference at dade7939 (AC 47)
Proof: run parity | ✓ matches every R09 theme constant to the for-angular reference

**C48** - The legacy modal is removed, the barrels and registration list the new surface and the updated specs use DecafModal (AC 48)
Proof: run contract | ✓ removes the legacy RgxModal file and its exported names
Proof: run contract | ✓ registers the four R09 engine tags to the Decaf components
Proof: run legacy | ✓ exports the complete component surface
Proof: run legacy | ✓ exports engine, services, pipes, and utils
Proof: run legacy | ✓ registers every component selector exposed by for-angular
Proof: run legacy | ✓ renders DecafModal through IonModal
Proof: run legacy | ✓ sanitizes string inlineContent inside the open modal

**C49** - The engine delegates getModal, getToast and getSpinner, drops presentModalBridge and keeps the transaction handler on getRgxToast (AC 49)
Proof: run engine | ✓ getModal lazily loads the modal helper defaults operation create and returns the adapter
Proof: run engine | ✓ getModal rejects with an InternalError on the server without document
Proof: run engine | ✓ getToast and getSpinner delegate to the RgxToast and RgxSpinner singletons
Proof: run engine | ✓ removes presentModalBridge and the static modal import from the engine source
Proof: run engine | ✓ keeps RgxTransactionHandler reporting through getRgxToast

**C50** - The five POLICY S2 security specs stay green (AC 50)
Proof: run s2 | ✓ sanitizes string inlineContent inside the open modal
Proof: run s2 | ✓ allows safe DecafEmptyState buttonLink targets and blocks dangerous ones
Proof: run s2 | ✓ still binds the exact validated markup when the encoder output passes the gate
Proof: run s2 | ✓ DecafEmptyState escapes the search value before the subtitle interpolation
Proof: run s2 | ✓ loadSvg does not execute a hostile cross-origin SVG

**C51** - The services stay SSR-safe and unmount their hosts after dismissal (AC 51)
Proof: run spinner | ✓ destroys the host after didDismiss and stays inert on the server
Proof: run toast-util | ✓ destroys the host after didDismiss and resolves without a document
Proof: run host | ✓ returns undefined without document

**C52** - The overlay specs cover the for-angular component cases adapted to React (AC 52)
Proof: run modal | ✓ merges options three layers in prepare and binds handlers onto the model
Proof: run modal | ✓ dismisses through IonModal with cancel and confirm roles and emits pending details
Proof: run modal | ✓ presents with removeFocusTrap and cancels on browser popstate once
Proof: run modal | ✓ renders the expand toggle and flips the expanded state and labels
Proof: run modal | ✓ renders the centered panel dialog with the header title and floating variants
Proof: run modal | ✓ renders the model hop through RgxComponentRenderer and prefers it over tag
Proof: run modal | ✓ routes submit outcomes with data to confirm and without data to cancel
Proof: run modal | ✓ rebuilds an HTMLElement inlineContent images-only skipping non-image content
Proof: run confirm | ✓ resolves the translated operation message and falls back to delete for unknown roles
Proof: run confirm | ✓ renders the plain and alert title layouts
Proof: run confirm | ✓ locks submission with the generated confirmation code and unlocks on match
Proof: run confirm | ✓ renders the alert OK button and plain cancel and confirm buttons with defaults
Proof: run offcanvas | ✓ has the documented defaults and renders an inert closed panel
Proof: run offcanvas | ✓ renders every theme slot for each side and open state
Proof: run offcanvas | ✓ closes on Escape unless escClose is false and honours defaultPrevented
Proof: run offcanvas | ✓ moves focus into the panel on open and restores it on close
Proof: run toast | ✓ presents the toast emits the presentation callbacks and sets isOpen
Proof: run toast | ✓ runs button handlers and suppresses dismissal when the handler returns false

**C53** - The row gates pass, the bundled stylesheet carries the overlay rules and the stories were checked (AC 53)
Proof: run full | Tests: passed,
Proof: run lib | test:lib OK
Proof: run circular | no circular dependency was found
Proof: run program | ok: 34 rows
Proof: `npm run build-storybook`

## Coverage

| Set (size) | Member -> proof | Unproven |
| --- | --- | --- |
| shared vocabulary exports (6) | ToastPosition C1 · ToastOptions C1 · ActionRole C1 · DefaultModalOptions C1 · DEFAULT_SPINNER_OPTIONS C1 · DEFAULT_TOAST_OPTIONS C1 | - |
| ActionRoles new keys (5) | close C1 · create C1 · read C1 · update C1 · delete C1 | - |
| overlay host outcomes (4) | mount into body C2 · synchronous render C2 · unmount once C2 · no document C2 | - |
| RgxSpinner members (8) | isVisible C3 · show C3 · update C4 · remove C4 · getOptions C4 · getMessage C4 · getRgxSpinner C3 · constructor defaults C3 | - |
| RgxToast members (7) | error C5 · warn C5 · success C5 · inform C5 · show C6 · create C6 · getRgxToast C5 | - |
| R09 components (4) | DecafModal C8 · DecafModalConfirm C19 · DecafOffcanvas C26 · DecafToast C37 | - |
| pattern files per component (4) | table-driven over all 4 C46 | - |
| registered tags (4) | ngx-decaf-modal C46 · ngx-decaf-modal-confirm C46 · ngx-decaf-offcanvas C46 · ngx-decaf-toast C46 | - |
| removed legacy names (4) | RgxModal C48 · RgxModalConfirm C48 · presentRgxModal C48 · PresentedModal C48 | - |
| modal host classes (8) | fullscreen C9 · no-borders C9 · expanded C11 · lightbox C9 · expand C9 · no-header C9 · header-transparent C9 · no-title C9 | - |
| modal resolved options (4) | backdropDismiss C9 · showBackdrop C9 · animated C9 · canDismiss C9 | - |
| modal inline channels (3) | string C13 · HTMLElement C13 · ReactNode C13 | - |
| modal content hops (4) | model C14 · tag C14 · model-wins C14 · loading/neither C12 | - |
| modal field events ignored (6) | focusEvent C15 · blurEvent C15 · inputEvent C15 · changeEvent C15 · clickEvent C15 · codeChangeEvent C15 | - |
| modal lifecycle paths (5) | prepare C16 · present/popstate C16 · cancel/confirm C16 · willDismiss C16 · frozen inputs C16 | - |
| IDecafModal adapter members (26) | isOpen C17 · title C17 · tag C17 · options C17 · globals C17 · inlineContent C17 · inlineContentPosition C17 · fullscreen C17 · expandable C17 · borders C17 · lightBox C17 · headerTransparent C17 · headerBackground C17 · showHeader C17 · showCloseButton C17 · expanded C17 · iconColor C17 · modal C17 · prepare C17 · present C17 · create C17 · cancel C17 · confirm C17 · handleEvent C17 · handleWillDismiss C17 · handleExpandToggle C17 · willDismissEvent C17 | - |
| confirm roles (5) | delete C20 · create C20 · read C20 · update C20 · unknown fallback C20 | - |
| confirm badge colors (14) | table-driven over all 14 entries C25 | - |
| confirm buttons (3) | ok C23 · cancel C23 · confirm C23 | - |
| offcanvas sides (2) | left C28 · right C28 | - |
| offcanvas modes (3) | slide C28 · push C27 · none C28 | - |
| offcanvas states (2) | open C36 · closed C36 | - |
| offcanvas close variants (3) | icon C29 · button C29 · none C29 | - |
| offcanvas outputs (4) | willOpen C31 · open C31 · willClose C31 · close C31 | - |
| offcanvas fullscreen transitions (9) | open show C35 · transitionend hide C35 · fallback hide C35 · re-show cancel C35 · toggle while open C35 · push ignored C35 · destroy cancel C35 · closed untouched C35 · UA classes C35 | - |
| toast positions (3) | top C38 · bottom C38 · middle C38 | - |
| toast layouts (2) | baseline C40 · stacked C40 | - |
| toast colors (11) | table-driven over all 11 entries C45 | - |
| toast lifecycle events (4) | willPresent C42 · present C42 · willDismiss C43 · didDismiss C43 | - |
| toast button sides (2) | start C41 · end C41 | - |
| modal theme slots (12) | table-driven over all 12 slots C18 | - |
| confirm theme slots (10) | table-driven over all 10 slots C25 | - |
| offcanvas theme slots (20) | table-driven over all 20 slots C36 | - |
| toast theme slots (5) | table-driven over all 5 slots C45 | - |
| theme constants (4) | modalTheme C47 · modalConfirmTheme C47 · offcanvasTheme C47 · toastTheme C47 | - |
| ported sheets (3) | modal.css C8 · offcanvas.css C26 · toast.css C37 | - |
| engine methods (3) | getModal C49 · getToast C49 · getSpinner C49 | - |
| compatibility specs (5) | surface C48 · rendering C48 · components C48 · utils C7 · security-f2 C48 | - |
| POLICY S2 specs (5) | security-f2-html-sinks C50 · security-f3-url-allowlist C50 · barcode-sink-gate C50 · fa1-empty-state-xss C50 · fa2-svg-sanitizer C50 | - |
| gates (7) | lint C53 · tsc C53 · test:all C53 · build:prod/test:lib C53 · test:circular C53 · check-program C53 · build-storybook C53 | - |

## Swept

- validation: C13, C20, C22, C50
- failure modes: C16, C33, C35, C51
- idempotency: C3, C6, C16, C36, C51
- authorization: C50
- concurrency: C3, C6, C44
- data lifecycle: n/a - the components hold no persisted data; the ported sheets are static CSS and only the transient offcanvas scroll lock writes the body
- dependency failure: C3, C35
- state transitions: C31, C32, C33, C35, C42, C43
- observability: C3 (mount failure logged through the logger)

## Handoff

- **Settled mid-build:** none
- **Dispatched:** none
- **Boundary:** none closed yet
- **Abandoned:** none
- **Walked:** none yet
