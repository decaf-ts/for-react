# Reviewer proofs at HEAD - R09 overlays

- Branch `DECAF-895_newForReact`, base `3a55b83ef259ed70d3c3e86b8ae6a06933fd79ec`, head `49beddc`.
- Run from `/home/demerson/development/pdm/decaf/decaf-ts/for-react`, one heavy command at a time, 2026-12-29.
- Every `checks.md` Run proof group and lone proof was rerun at HEAD; all exit 0.

## Run host

`NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/utils/overlay-host.spec.tsx`

```
PASS tests/unit/utils/overlay-host.spec.tsx
  overlay host
    ✓ returns undefined without document (11 ms)
    ✓ mounts into document.body synchronously and unmounts once (39 ms)
Test Suites: 1 passed, 1 total
Tests:       2 passed, 2 total
Time:        0.533 s
exit: 0
```

## Run spinner

`NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/utils/overlay-spinner.spec.tsx`

```
PASS tests/unit/utils/overlay-spinner.spec.tsx
  RgxSpinner service
    ✓ mounts one loading overlay updates it and removes it (23 ms)
    ✓ does not stack overlays when show calls overlap (3 ms)
    ✓ accepts an options object as the show message overload (4 ms)
    ✓ maps cssClass to className and forwards only the enumerated loading keys (5 ms)
    ✓ destroys the host after didDismiss and stays inert on the server (55 ms)
    ✓ seeds the singleton with the first call options only (1 ms)
    ✓ logs a mount failure through the logger
    ✓ opens an overlay when update runs before show (3 ms)
    ✓ advances numeric progress without regressing and caps it at 99 (4 ms)
    ✓ uses the tracked message when true marks a percentage update (3 ms)
    ✓ uses a progress label when a numeric progress update has no message (3 ms)
    ✓ keeps a sensible label when a percentage-mode update has no message (3 ms)
    ✓ removes the overlay resets progress and avoids numeric regressions (6 ms)
    ✓ reports the tracked message through getMessage (2 ms)
Test Suites: 1 passed, 1 total
Tests:       14 passed, 14 total
Time:        0.744 s
exit: 0
```

## Run toast-util

`NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/utils/overlay-toast.spec.tsx`

```
PASS tests/unit/utils/overlay-toast.spec.tsx
  RgxToast service
    ✓ applies facade defaults and the semantic color to the created toast (3 ms)
    ✓ merges a partial override in inform and forces the dark color (1 ms)
    ✓ presents a created toast exactly once and returns it (40 ms)
    ✓ presents a toast from show exactly once (7 ms)
    ✓ presents a toast and dismisses it before presenting its replacement (6 ms)
    ✓ does not stack toasts when show calls overlap (6 ms)
    ✓ serializes concurrent show and error calls without orphaning a toast (41 ms)
    ✓ maps the legacy cssClass option to the component className input (12 ms)
    ✓ merges a partial options override over the toast defaults in show (7 ms)
    ✓ keeps DEFAULT_TOAST_OPTIONS unchanged across overrides (7 ms)
    ✓ accepts a complete DecafToastOptions object and keeps its values (14 ms)
    ✓ destroys the host after didDismiss and resolves without a document (58 ms)
    ✓ seeds the singleton with a partial override on the first factory call
Test Suites: 1 passed, 1 total
Tests:       13 passed, 13 total
Time:        0.701 s
exit: 0
```

## Run modal

`NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/modal.spec.tsx`

```
PASS tests/unit/components/modal.spec.tsx
    ✓ ships the ported modal stylesheet without a palette declaration (62 ms)
    ✓ declares the for-angular prop defaults (79 ms)
    ✓ renders one IonModal with the host classes variants and resolved options (65 ms)
    ✓ adds the dark palette class and forwards the ref to the IonModal element (70 ms)
    ✓ renders the centered panel dialog with the header title and floating variants (79 ms)
    ✓ translates the title and follows language changes (69 ms)
    ✓ sanitizes the translated title through the HTML sink (70 ms)
    ✓ renders the expand toggle and flips the expanded state and labels (73 ms)
    ✓ renders the close button and cancels the modal (69 ms)
    ✓ derives the icon color from the header background transparency and lightbox (79 ms)
    ✓ renders the panel body and loading spinner when no content source is set (71 ms)
    ✓ renders inline content before or after the main content and children after (69 ms)
    ✓ sanitizes a hostile string inlineContent (66 ms)
    ✓ rebuilds an HTMLElement inlineContent images-only skipping non-image content (93 ms)
    ✓ attaches HTMLElement images once per element and resets on swap (71 ms)
    ✓ renders a ReactNode inlineContent as a trusted child (66 ms)
    ✓ renders the model hop through RgxComponentRenderer and prefers it over tag (66 ms)
    ✓ renders the tag hop only with globals and renders nothing for an unresolvable model (69 ms)
    ✓ ignores field events and confirms or cancels on child emissions (67 ms)
    ✓ routes submit outcomes with data to confirm and without data to cancel (67 ms)
    ✓ merges options three layers in prepare and binds handlers onto the model (66 ms)
    ✓ presents with removeFocusTrap and cancels on browser popstate once (70 ms)
    ✓ dismisses through IonModal with cancel and confirm roles and emits pending details (70 ms)
    ✓ emits the dismissal detail data or event on willDismiss (69 ms)
    ✓ accepts deep-frozen options and globals without mutation (62 ms)
    ✓ overrides every modal theme slot through the theme prop (102 ms)
    ✓ renders every modal theme slot from the constant (70 ms)
Test Suites: 1 passed, 1 total
Tests:       27 passed, 27 total
Time:        2.635 s
exit: 0
```

## Run confirm

`NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/modal-confirm.spec.tsx`

```
PASS tests/unit/components/modal-confirm.spec.tsx
    ✓ merges the confirm theme over the modal theme one level and restores defaults (97 ms)
    ✓ declares the confirm prop defaults (70 ms)
    ✓ resolves the translated operation message and falls back to delete for unknown roles (76 ms)
    ✓ uses a caller message as given and sanitizes translated title and message (75 ms)
    ✓ resolves the badge color and icon per mode and role (76 ms)
    ✓ renders the plain and alert title layouts (71 ms)
    ✓ accepts deep-frozen confirm props without mutation (66 ms)
    ✓ locks submission with the generated confirmation code and unlocks on match (76 ms)
    ✓ associates the code message with the input and confirm button only while required (71 ms)
    ✓ renders the alert OK button and plain cancel and confirm buttons with defaults (71 ms)
    ✓ hides the buttons when showCancelButton or showConfirmButton is false (69 ms)
    ✓ confirms with the modal confirm payload and cancels through handleAction (69 ms)
    ✓ overrides every confirm theme slot through the theme prop (178 ms)
    ✓ walks every icon badge color entry from the theme constant (86 ms)
Test Suites: 1 passed, 1 total
Tests:       14 passed, 14 total
Time:        1.857 s
exit: 0
```

## Run helpers

`NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/modal-helpers.spec.tsx`

```
PASS tests/unit/components/modal-helpers.spec.tsx
    ✓ presentModal defaults globals.operation to create and returns the presented adapter (236 ms)
    ✓ presentModal exposes every IDecafModal member and unmounts the host once dismissed (212 ms)
    ✓ presentModal returns undefined without document (202 ms)
    ✓ presentModalConfirm builds the confirm modal with transparent header and confirm classes (208 ms)
    ✓ presentModalAlert builds the alert modal with the alert shape and close default role (207 ms)
Test Suites: 1 passed, 1 total
Tests:       5 passed, 5 total
Time:        1.812 s
exit: 0
```

## Run offcanvas

`NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/offcanvas.spec.tsx`

```
PASS tests/unit/components/offcanvas.spec.tsx
    ✓ ships the ported offcanvas stylesheet without a host selector or palette (2 ms)
    ✓ has the documented defaults and renders an inert closed panel (18 ms)
    ✓ renders no Ionic elements and renders on the server without window (10 ms)
    ✓ keeps the panel in flow in push mode and renders no mask (9 ms)
    ✓ renders every theme slot for each side and open state (8 ms)
    ✓ paints the panel shadow only while open (4 ms)
    ✓ renders the mask and its states only with the overlay (5 ms)
    ✓ renders the title as translated text with the close action and empty message (5 ms)
    ✓ renders the title as text never as HTML (3 ms)
    ✓ renders the icon button and none close variants and override props (5 ms)
    ✓ hides the whole header when none is set with no title and no header prop (2 ms)
    ✓ renders content by children and by renderer model or tag (10 ms)
    ✓ opens closes and toggles through the handle and emits the lifecycle outputs in order (5 ms)
    ✓ locks page scroll while the overlay is open and restores it on close (4 ms)
    ✓ moves focus into the panel on open and restores it on close (6 ms)
    ✓ leaves focus outside when the user closed the panel from an outside control (4 ms)
    ✓ closes on Escape unless escClose is false and honours defaultPrevented (6 ms)
    ✓ wraps the overlay Tab focus from the last focusable element to the first and back (8 ms)
    ✓ keeps focus on the overlay panel when it has no focusable element (2 ms)
    ✓ pulls focus back into the overlay panel when focus lands outside (3 ms)
    ✓ does not contain focus without the overlay (3 ms)
    ✓ closes on an outside click but not on a drag or a lone pointerup (19 ms)
    ✓ does not close when the confirming click is default-prevented (3 ms)
    ✓ does not close on outside clicks when bgClose is false (2 ms)
    ✓ lets the clicked toggle control close the panel instead of being flipped back open (12 ms)
    ✓ never closes on an outside click in push mode but Escape still closes (4 ms)
    ✓ releases the document listeners and the scroll lock on destroy (2 ms)
    ✓ overrides every offcanvas theme slot through the theme prop (46 ms)
      ✓ never touches the popover layer by default and keeps the closed panel out of it (3 ms)
      ✓ escapes into the top layer while open when fullscreen is on (2 ms)
      ✓ applies the UA-neutralizing fullscreen root classes (3 ms)
      ✓ returns to the page only after the slide-out transition ends (3 ms)
      ✓ falls back to the hide timer when no transitionend fires (325 ms)
      ✓ re-shows after a close that is still sliding out (4 ms)
      ✓ toggles the top layer while the panel stays open (4 ms)
      ✓ has no effect in push mode the panel never leaves the flow (3 ms)
      ✓ cancels the deferred exit on destroy no stray hide lands later (403 ms)
Test Suites: 1 passed, 1 total
Tests:       37 passed, 37 total
Time:        1.479 s
exit: 0
```

## Run toast

`NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/toast.spec.tsx`

```
PASS tests/unit/components/toast.spec.tsx
    ✓ ships the ported toast stylesheet without a host selector or palette (3 ms)
    ✓ declares the default props and renders nothing while closed (26 ms)
    ✓ renders the surface classes borders states and positions from the theme (9 ms)
    ✓ renders the contextual icon and custom icon overrides with the badge classes (6 ms)
    ✓ uses the divider plain and stacked content classes by layout and icon presence (6 ms)
    ✓ renders the header message and children and the close control with the layout classes (10 ms)
    ✓ runs button handlers and suppresses dismissal when the handler returns false (10 ms)
    ✓ partitions start and end buttons and resolves button colors fills and classes (5 ms)
    ✓ renders the string shorthand buttons and icon labels (2 ms)
    ✓ presents the toast emits the presentation callbacks and sets isOpen (5 ms)
    ✓ starts the enter animation only after the hidden state paints with two frames (4 ms)
    ✓ auto-dismisses after the duration with the timeout role and keeps open at zero (4 ms)
    ✓ dismisses the toast emits the dismissal callbacks and sets isOpen false (1 ms)
    ✓ resolves onWillDismiss and onDidDismiss and replays the last detail (2 ms)
    ✓ exposes present dismiss onWillDismiss and onDidDismiss through the ref handle (1 ms)
    ✓ overrides every toast theme slot through the theme prop (268 ms)
    ✓ walks every toast color icon and border entry from the theme constant (11 ms)
    ✓ renders under StrictMode and on the server without window (5 ms)
Test Suites: 1 passed, 1 total
Tests:       18 passed, 18 total
Time:        0.899 s
exit: 0
```

## Run contract

`NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/overlays-contract.spec.tsx`

```
PASS tests/unit/components/overlays-contract.spec.tsx
    ✓ exports the R09 shared vocabulary from the shared modules and root (3 ms)
    ✓ exports the overlay defaults and ActionRoles matching for-angular (5 ms)
    ✓ gives every R09 component its pattern files and non-empty spec (2 ms)
    ✓ keeps every R09 theme module free of runtime imports
    ✓ renders every R09 component under StrictMode and on the server without window (59 ms)
    ✓ never uses forwardRef in a R09 component source (1 ms)
    ✓ removes the legacy RgxModal file and its exported names
    ✓ registers the four R09 engine tags to the Decaf components
    ✓ exports the R09 components helpers and services from the package root (1 ms)
Test Suites: 1 passed, 1 total
Tests:       9 passed, 9 total
Time:        0.926 s
exit: 0
```

## Run parity

`NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/overlays-theme-parity.spec.ts`

```
PASS tests/unit/components/overlays-theme-parity.spec.ts
    ✓ matches every R09 theme constant to the for-angular reference (33 ms)
Test Suites: 1 passed, 1 total
Tests:       1 passed, 1 total
Time:        0.602 s
exit: 0
```

## Run engine

`NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/overlay-engine.spec.tsx`

```
PASS tests/unit/engine/overlay-engine.spec.tsx
    ✓ getModal rejects with an InternalError on the server without document (212 ms)
    ✓ getModal lazily loads the modal helper defaults operation create and returns the adapter (337 ms)
    ✓ getToast and getSpinner delegate to the RgxToast and RgxSpinner singletons (201 ms)
    ✓ removes presentModalBridge and the static modal import from the engine source (201 ms)
    ✓ keeps RgxTransactionHandler reporting through getRgxToast (201 ms)
Test Suites: 1 passed, 1 total
Tests:       5 passed, 5 total
Time:        1.853 s
exit: 0
```

## Run legacy

`NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/surface.spec.ts tests/unit/rendering.spec.tsx tests/unit/components.spec.tsx tests/unit/utils.spec.tsx tests/unit/security-f2-html-sinks.spec.tsx tests/unit/components/theme-contract.spec.tsx tests/unit/engine/core/exports.spec.ts tests/unit/styling/styles-bundle.spec.ts`

```
PASS tests/unit/components.spec.tsx
PASS tests/unit/rendering.spec.tsx
PASS tests/unit/components/theme-contract.spec.tsx
PASS tests/unit/security-f2-html-sinks.spec.tsx
PASS tests/unit/styling/styles-bundle.spec.ts
PASS tests/unit/utils.spec.tsx
PASS tests/unit/engine/core/exports.spec.ts
PASS tests/unit/surface.spec.ts
Test Suites: 8 passed, 8 total
Tests:       66 passed, 66 total
Time:        2.725 s
exit: 0
```

## Run s2

`NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/security-f2-html-sinks.spec.tsx tests/unit/security-f3-url-allowlist.spec.tsx tests/unit/barcode-sink-gate.spec.tsx tests/integration/fa1-empty-state-xss.spec.tsx tests/integration/fa2-svg-sanitizer.spec.tsx`

```
PASS tests/integration/fa1-empty-state-xss.spec.tsx
PASS tests/unit/security-f2-html-sinks.spec.tsx
PASS tests/unit/security-f3-url-allowlist.spec.tsx
PASS tests/unit/barcode-sink-gate.spec.tsx
PASS tests/integration/fa2-svg-sanitizer.spec.tsx
Test Suites: 5 passed, 5 total
Tests:       44 passed, 44 total
Time:        1.345 s
exit: 0
```

## Theme parity byte comparison (reference at dade7939)

`diff -u <(git -C ../for-angular show dade7939:src/lib/components/<name>/theme.ts) src/lib/components/<name>/theme.ts`

```
=== modal ===
IDENTICAL
=== offcanvas ===
IDENTICAL
=== toast ===
--- /dev/fd/63
+++ ../for-react/src/lib/components/toast/theme.ts
@@ -5,8 +5,6 @@
  * {@link DcfToastComponent}. Shared shapes such as {@link ToastColor} are imported from
  * `src/lib/shared/`, never redeclared here.
  */
-import type { ToastColor } from '../../shared/types';
-
```

Only difference: the unused type-only import line in `toast/theme.ts`; every
`modalTheme`/`modalConfirmTheme`/`offcanvasTheme`/`toastTheme` value is byte-identical.
The parity spec (`overlays-theme-parity.spec.ts`) compares with `toEqual`, so every leaf is
compared, but it reads the `../for-angular` working tree (not `git show dade7939`).

## Demolish check

`grep -rn "RgxModal|presentRgxModal|PresentedModal|RgxModalProps|RgxModalConfirm|presentModalBridge" src tests demo`

Only negative assertions remain: `tests/unit/surface.spec.ts:76-79`,
`tests/unit/components/overlays-contract.spec.tsx:262-269`,
`tests/unit/engine/overlay-engine.spec.tsx:142-163`. `npm run build:demo` exits 0.

## Probe - confirm helper composition (REFUSING FINDING)

Temporary spec under `evidence/` (deleted after the run; not committed), run with:

`NODE_ENV=test npx jest --watchman=false --runInBand --testRegex "evidence/review-probe\\.spec\\.tsx$" workdocs/ai/specs/features/overlays/evidence/review-probe.spec.tsx`

Body of the probe:

```tsx
it("inspects presentModal inline body and presentModalConfirm body", async () => {
  let a = await presentModal({ uid: "probe-inline", title: "Inline", inlineContent: "<p>hello probe</p>" });
  const inlineBody = (document.querySelector("ion-modal.dcf-modal-component section.dcf-modal-body") as HTMLElement | null)?.innerHTML || "";
  let b = await presentModalConfirm({ data: { uid: "u1", item: "User", pk: "id" } }, "delete");
  const confirmBody = (document.querySelector("ion-modal.dcf-modal-confirm section.dcf-modal-body") as HTMLElement | null)?.innerHTML || "";
  console.log("PROBE_COMPARE", JSON.stringify({ inlineBody, confirmBody, confirmBodyEmpty: confirmBody.trim() === "" }));
});
```

Output at HEAD (`49beddc`):

```
PROBE_COMPARE {
  "inlineBody": "<div class=\"dcf-modal-content\" id=\"dcf-modal-content\"><p>hello probe</p></div>",
  "confirmBody": "",
  "confirmBodyEmpty": true
}
```

A second probe dumped the opened confirm modal's sections at HEAD:

```
PROBE_SECTIONS {
  "sections": [
    { "cls": "dcf-modal-panel ...", "html": "<div class=\"dcf-modal-panel-header ...\">...<button ... aria-label=\"component.modal.buttons.close\">...</div>" },
    { "cls": "dcf-modal-body", "html": "" }
  ],
  "templates": 0
}
```

Same result for `presentModalAlert`: one open `ion-modal.dcf-modal-confirm.dcf-modal-alert.dcf-close`
with an empty `section.dcf-modal-body`.

The implementer's own Storybook screenshot
`workdocs/ai/specs/features/overlays/evidence/after-overlays-modal-confirm-light-1280.png`
shows the second symptom of the same composition: "Delete User" rendered twice (modal header
plus the confirm body heading).

## Tokens

reviewer: not available (this harness exposes no token counters)
