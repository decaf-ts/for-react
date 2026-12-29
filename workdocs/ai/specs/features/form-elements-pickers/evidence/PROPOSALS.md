# Shape proposals - R11 form-elements-pickers

Written before the criteria, per `skt-teams` playbook README ("Fix proposals: the planner writes three
fixed lenses"). Each fork lists the three lenses; the judgement lives in `REPORT.md` `## Decision`.

## Fork A - date/time picker engine

- **A-P1 minimal and local:** implement the date picker with native `<input type="date">` (and
  `<input type="time">` for the time picker) and no new dependency; accept that `multiple`/`range` modes and
  the localized `m/d/Y` / `d/m/Y` alt format are not rendered.
  Where it changes: `date-picker/DecafDatePicker.tsx`, `time-picker/DecafTimePicker.tsx`. Blast radius: the two
  components and their specs; no `package.json`. Pros: zero install, smallest code. Cons: loses the reference
  contract the for-angular spec pins (typed ISO commits, invalid typed text kept, locale month names, range /
  multiple modes, `dateChangeEvent` payload with the picker instance). Risk: a consumer ported from for-angular
  breaks on modes and typed dates.
- **A-P2 at the boundary:** add `flatpickr` (`^4.6.13`, the same package and range as for-angular) to
  `package.json` dependencies and bind it through one React effect per picker, mirroring the reference config
  (`mode`, `dateFormat: "Y-m-d"`, `altInput`, `altFormat` per language, `allowInput`, locale, `static: true`),
  with `date-picker.css` and the README note for the vendor stylesheet import.
  Where it changes: `package.json` (+ lockfile through `npm run do-install`), `date-picker/`, `time-picker/`.
  Blast radius: the two components, the dependency manifest and lockfile; the config lives in one effect per
  component. Pros: exact contract and payload shape, one small vendor, same install the reference uses. Cons:
  one new runtime dependency and a consumer-facing stylesheet import. Risk: install requires the package token
  (the implementer runs `npm run do-install`).
- **A-P3 structural:** build a shared internal date/time picker engine over `react-day-picker` (already an
  optional peer) + `date-fns` and replace flatpickr with it.
  Where it changes: a new internal picker module plus the two components and stories. Blast radius: promoted
  optional peer into the core entry, new popup/positioning/parsing code. Pros: no new package, reuses a peer.
  Cons: re-implements flatpickr's typed parsing, locale alt format and time mode; `dateChangeEvent` cannot carry
  a flatpickr instance; violates the analog-first rule with no contract gain. Risk: divergent behaviour and more
  code than the reference component.

## Fork B - combobox logic of select and multi-select

- **B-P1 minimal and local:** duplicate the open/active/search/keyboard/highlight state in `DecafSelect` and
  `DecafMultiSelect`.
  Where it changes: both component files. Blast radius: local to each component. Pros: no shared module.
  Cons: two copies of the keyboard, search threshold, top-layer and focus rules drift; the reference shares
  them through the base class. Risk: select/multi-select accessibility regressions.
- **B-P2 at the boundary:** one hook `useRgxCombobox` in `select/select-combobox.ts` owns the shared state
  (open, active index, search term, filtered options, top-layer panel via `useRgxOverlayPanel`, keyboard
  handlers, ids); `DecafSelect` adds single-value semantics and `DecafMultiSelect` adds chip/toggle semantics.
  Where it changes: the new helper file and the two components. Blast radius: R11-owned folder only. Pros:
  one tested implementation of the shared contract; mirrors the inheritance the reference has without class
  components. Cons: one extra helper module. Risk: low.
- **B-P3 structural:** introduce a generic listbox/combobox primitive in the shared kit (outside the R11 files)
  and rebuild select and multi-select on it.
  Where it changes: `src/lib/components/form-elements/` shared area (owned by R10) or a new kit primitive.
  Blast radius: shared code outside R11 ownership; future rows must adopt it. Pros: reusable across rows.
  Cons: new primitive not in the analog; touches a folder R11 does not own; over-builds for two components.
  Risk: scope and ownership violation.

## Fork C - folder-input handler registry

- **C-P1 minimal and local:** accept only a `handlers` prop and read callbacks from it.
  Where it changes: `folder-input/DecafFolderInput.tsx`. Blast radius: the component. Pros: simplest. Cons:
  a folder input rendered by the engine from `@uihandlers`/route handlers would not see the node registry.
- **C-P2 at the boundary:** accept the `handlers` prop and, when it has no key, fall back to the node handler
  registry (`node.handlers.get(key)` / `resolveHandler`) — the same resolution the engine already owns.
  Where it changes: `folder-input/DecafFolderInput.tsx` plus a small resolver helper in the folder.
  Pros: works standalone and through the engine; reuses `resolveHandler`/`CallbackRegistry`. Cons: tiny
  resolution helper. Risk: low.
- **C-P3 structural:** add a React handler-provider service to the kit and route all future handler-driven
  components through it.
  Where it changes: services/engine shared code outside R11 ownership. Blast radius: shared engine.
  Pros: one provider for future components. Cons: new engine API not requested by the row; the node registry
  already exists. Risk: large shared surface for one customer.

## Fork D - folder-input field composition and single error

- **D-P1 minimal and local:** render a raw `<input>` styled with the input-field classes inside the folder
  input and render one `DecafFieldError`.
  Where it changes: `folder-input/DecafFolderInput.tsx`. Pros: full control of ids and errors. Cons: bypasses
  the kit `DecafInputField` (POLICY C5; the reference composes `ngx-decaf-input`), duplicating its single-writer
  text logic and class builder. Risk: divergence from the kit input.
- **D-P2 at the boundary:** compose `DecafInputField` for the text field and keep one validation error in the
  DOM by passing the error/success/described-by state through it (the field error owns the validation alert;
  the folder input adds only the handler error alert), with the folder input's label, strip, chevron and panel
  around it.
  Where it changes: `folder-input/DecafFolderInput.tsx`. Blast radius: R11-owned folder. Pros: kit reuse,
  single alert, reference composition. Cons: the described-by order needs the caller ids to carry the
  validation error id before the handler error id. Risk: low.
- **D-P3 structural:** add an opt-out prop to `DecafInputField` (suppress its error/hint) and rebuild
  folder-input on it.
  Where it changes: `src/lib/components/form-elements/input-field/` (R10-owned, outside R11 ownership) plus
  folder-input. Pros: explicit composition control. Cons: edits an archived row's component public API for one
  caller. Risk: cross-row ownership and API change.

## Fork E - select `interface="modal"` presentation

- **E-P1 minimal and local:** keep the interface resolution contract (`popover` upgrades to `modal` above 10
  options; `popover` forced at <= 1 option; other interfaces pass through) and bind the Ionic select branch to
  the resolved interface directly (Ionic 9 accepts `modal`), rendering all options; no click interception or
  list modal until R14 ships `DecafList`.
  Where it changes: `select/DecafSelect.tsx`. Pros: no new component, no legacy dependency; the branch stays
  usable above 10 options. Cons: the reference hides non-selected options on the modal branch and presents a
  translated list modal; R11 excludes that presentation case until R14. Risk: listed as an exclusion.
- **E-P2 at the boundary:** build a small option-list body on `presentModal` inside the select folder and
  intercept the modal-interface click now.
  Where it changes: a new select modal helper plus select. Pros: reference behaviour today. Cons: new modal
  content not in the analog, later replaced by R14's list modal (W5 dead code). Risk: duplicated list UI.
- **E-P3 structural:** wire `presentModal` to the legacy `RgxList` via the engine's `ngx-decaf-list` tag,
  porting `getNgxSelectOptionsModal`.
  Where it changes: `select` plus `modal` helpers (R09-owned). Pros: closest to the reference code.
  Cons: depends on the legacy list R14 rewrites, edits R09-owned helpers, brings legacy list props into the new
  path. Risk: breakage at R14.
