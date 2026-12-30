# Shape proposals - R25 cron

Three lenses for each shape fork, written before judging. Lens P1 = minimal and local (smallest port of the existing
React components); P2 = at the boundary (fit for the current for-angular contract and React 19 under POLICY); P3 =
structural (what removes the class of problem across entries).

## Fork A - builder component internals and form binding

- **P1 (minimal and local):** keep the current `CronBuilder.tsx` function component and its `forwardRef` handle,
  swap the Ionic controls for the React kit controls and rename the aliases to `DecafCronBuilder`. Rejected: keeps
  `forwardRef` (POLICY C9), keeps the 1016-line single-file implementation with no `theme.ts`, no messages/description
  signal model and an imperative handle the reference does not expose, and does not follow the component folder pattern
  (C1/C2).
- **P2 (chosen, boundary fit):** rewrite the builder as `src/cron/components/cron-builder/DecafCronBuilder.tsx` following
  the reference state model in React: `useState` snapshots for the five raw fields (`fieldValues`), accumulated list,
  copied flash, displayed schedule; derived `currentCron` and `elementClass`; effects for the media dark class and
  description refresh; `useRgxBase` for `isDarkMode`; `useTranslate` for every key; `mergeTheme` over
  `cronBuilderTheme`; controls composed from `DecafButton`, `DecafIcon`, `DecafSelect`, `DecafMultiSelect`; the
  half-hour expansion/collapse in `half-hour-step.ts`; the lazy `cronstrue/i18n` loading in `cronstrue-loader.ts`
  (shared promise, cleared on rejection, stale request guard, unmount guard); output mapping `changeEvent` ->
  `onChange` callback plus `node.emit("changeEvent", value)` and `onValueChange` + `formControl?.setValue(value, {
  emitEvent: true })`; no imperative ref handle (the reference exposes none; gestures drive the behavior, C8).
  Rejected alternative under this lens: a reducer/state-machine abstraction for the five fields and accumulators (two
  independent groups do not need a reducer; plain state mirrors the reference more closely and keeps the diff small).
- **P3 (structural):** a shared "cron field model" store used by builder and selector, or a generic multi-expression
  editor abstraction. Rejected: one consumer pair in one entry, no second entry uses cron fields, and the builder's
  form model is simple enough to live in the component.

## Fork B - selector field composition (reference extends `DcfCrudFieldComponent`)

- **P1 (minimal and local):** keep the current `CronSelectorField.tsx` provider-based adapter (`ControlFieldProps`,
  `formProvider`, `addFormControl`/`subscribe`) and rename it to `DecafCronSelectorField`. Rejected: that is the old
  for-react form-provider contract (pre-R03), not the current `RgxFormControl`/`useRgxField` contract the R13 crud
  field uses; it would not work inside a R13 `DecafCrudForm` or engine-rendered form and keeps an Ionic checkbox.
- **P2 (chosen, boundary fit):** `DecafCronSelectorField` as a function component taking `IFormFieldBaseProps` plus
  the reference cron inputs, resolving its control through `useRgxField` (the React replacement for the inherited
  `DcfFormFieldDirective`, E9/E10) and composing `DecafCronBuilder`, `DecafButton`, `DecafIcon` and `DecafFieldError`.
  The reference behavior is kept: `defaultCron`, `effectiveAllowEmpty`, `cronValue`/`usesDefault`, `showSelector`,
  `toggleLabel`, mount seed only for required CREATE, toggle rules (required keeps the value, optional clears), clear
  value + builder remount via a React `key`, read-only suppression, error rendering through `DecafFieldError`, header
  layout and theme slots. Rejected alternative under this lens: wrapping `DecafCrudField` with a new `type="cron"` case
  (that file is R13 `crud` ownership and is still uncommitted; a custom field composes the hook directly, like
  `DecafFileUpload`, and stays inside `src/cron/`). Rejected alternative: a subclass/class component (C9 function
  components only).
- **P3 (structural):** add a generic `useRgxToggleField` or extend `DecafCrudField` with custom field type registration
  for every entry. Rejected: `src/lib/**` is R16 ownership and one component does not justify a shared abstraction.

## Fork C - lazy `cronstrue/i18n` loading and description locale

- **P1 (minimal and local):** keep the static `import cronstrue from "cronstrue/i18n.js"` from `cron-utils.ts` and call
  it synchronously. Rejected: the reference contract and README forbid a static import; the vendor must load on demand
  (optional peer, POLICY P2), and the lazy spec cases (deferred load, import retry, accumulated chip update, stale
  result) cannot hold.
- **P2 (chosen, boundary fit):** an internal `src/cron/components/cron-builder/cronstrue-loader.ts` owning the only
  dynamic `import("cronstrue/i18n")`, the shared promise cleared on rejection, `describeCronExpressions(cron, locale)`
  (split `;`, trim, filter, `toString` options `throwExceptionOnParseError: false`, `use24HourTimeFormat: true`, join
  `; `), `describeCronSync(module, cron, locale)` and `resolveCronLocale(language)` (`pt*` -> `pt_BR`, `en*` -> `en`,
  other `-` -> `_`). The builder keeps a `cronstrueModule` state published when the load resolves (chips re-render), a
  request id for stale results and an unmounted ref; failure logs the message and falls back to the raw expression.
  `cronstrue` stays the already-declared optional peer/devDependency (no manifest change). It is a framework-neutral
  JavaScript package, so no component is excluded on library grounds. Rejected alternative under this lens: a public
  `describeCron` loader prop for tests (leaks test-only API into the contract).
- **P3 (structural):** a shared lazy-vendor loader in `src/lib/` reused by every entry. Rejected: `src/lib/**` is R16
  ownership and other entries have different vendor contracts (CodeMirror, bwip-js, echarts).

## Fork D - entry surface, exports and registration

- **P1 (minimal and local):** keep `CronBuilder`, `CronSelectorField`, `CronSelector` and their aliases in
  `public-api.ts` and the existing `registerCronComponents()` using `RgxComponentRegistry.register` (with
  `app-cron-selector-field`). Rejected: violates AD-015 (`Decaf<Name>`), AD-001 (`CronSelector` must not exist),
  W6 (no aliases), E2 (explicit registration through the engine, no legacy registry) and keeps deleted helpers in the
  surface.
- **P2 (chosen, boundary fit):** `src/cron/public-api.ts` exports the reference barrel (the builder theme constants and
  types, the builder component, the selector field theme and component) plus `registerCronComponents()`. Runtime names:
  `CRON_FIELD_KEYS`, `DEFAULT_CRON`, `DEFAULT_FIELD_VALUES`, `parseIntervalValue`, `DecafCronBuilder`,
  `cronBuilderTheme`, `DecafCronSelectorField`, `cronSelectorFieldTheme`, `registerCronComponents`. Types:
  `CronFieldKey`, `ICronBuilderTheme`, `DecafCronBuilderProps`, `ICronSelectorFieldTheme`,
  `DecafCronSelectorFieldProps`. `src/cron/register-cron.ts` registers `ngx-decaf-cron-builder` and
  `ngx-decaf-cron-selector-field` as `kind: "field"` (both declare a `formControl` prop, the reference
  `isDisplayOnly` rule) idempotently, never on import. `src/cron/index.ts` only re-exports `public-api.ts`. All old
  names and the schedule helpers of the deleted `CronSelector` leave. Rejected alternative under this lens: keeping the
  old helper exports (`scheduleToCron`, `WEEKDAY_OPTIONS`, ...) for consumers (W6 and AD-001; no consumer outside the
  demo and the specs).
- **P3 (structural):** a program-wide entry registration convention in `src/lib/shared`. Rejected: R16/lib-close scope,
  one entry at a time (barcode, code-editor already established the per-entry `register<Entry>Components()` pattern).

## Fork E - theme override and styling source

- **P1 (minimal and local):** keep the three CSS files and the Ionic class names, add `theme.ts` only for a few slots.
  Rejected: C2/C4 require Tailwind-only `theme.ts` with reference class strings and deletion of the old `.css` files;
  the Ionic controls are removed (I4).
- **P2 (chosen, boundary fit):** two type-only `theme.ts` files with `ICronBuilderTheme`/`cronBuilderTheme` (28 slots)
  and `ICronSelectorFieldTheme`/`cronSelectorFieldTheme` (6 slots), class strings byte-equal to reference `80bb2db4`;
  both components take `theme?: ThemeOverride<...>` and render `mergeTheme`; the selector root joins
  `theme.field`, the operation and caller `className`. The component `.scss` files contain only `:host { display:
  block; }`, so no CSS file is shipped for the entry. Add `@source "./cron/**/*.{ts,tsx}";` to `src/tailwind.lib.css`
  and commit the regenerated `src/assets/core.css` in the final shared commit (R05 scope, flagged). Rejected
  alternative: a dedicated `src/cron/cron.css` entry stylesheet (needs shared build script/export changes and
  duplicates the root token stylesheet).
- **P3 (structural):** compile a per-entry stylesheet pipeline for every secondary entry. Rejected: shared build
  infrastructure, outside component ownership, and the root `styles.css` already ships the zero-setup utilities.

## Fork F - tests, callers and shared files

- **P1 (minimal and local):** keep the legacy specs at `tests/unit/cron-*.spec.tsx` and update their expectations plus
  the packaging spec; leave the demo as it is. Rejected: C1 requires `tests/unit/components/<name>.spec.tsx`; the demo
  imports `CronSelector` and three deleted CSS files, so `build:demo`/`test:all` would fail (W2/W5).
- **P2 (chosen, boundary fit):** replace the four legacy cron specs with `tests/unit/components/cron-builder.spec.tsx`
  (35 cases), `tests/unit/components/cron-builder-lazy.spec.ts` (4 cases),
  `tests/unit/components/cron-selector-field.spec.tsx` (22 cases), `tests/unit/components/cron-theme-parity.spec.ts`
  (1 case), adapt `tests/integration/cron-packaging.spec.ts` (4 cases: 9 runtime exports, no `cronstrue` evaluation on
  entry import), add `tests/integration/cron-demo.spec.tsx` (3 cases) and give `demo/pages/CronPage.tsx` and
  `demo/main.tsx` the minimal W2 migration (import/call to `DecafCronBuilder`/`DecafCronSelectorField`, drop the three
  deleted CSS imports). Rejected alternative: deleting the demo page (R33 owns the demo rebuild).
- **P3 (structural):** a generic entry-contract spec generator. Rejected: no such tooling exists, and each entry's
  reference cases differ.

## Judgement

Chosen lens: **P2 (at the boundary)** for all six forks.

DECISION FLAGGED FOR REVIEW: R25 planned and built in parallel with R16 (roadmap lists R25 depends on R16) vs waiting
for R16 - R25 has no logical dependency on R16: it touches only `src/cron/**`, its specs and the demo Cron caller
call-sites; every composed library piece, i18n key, optional peer and export-map entry already exists at the base
commit, and the owner explicitly authorizes waiting-free parallel component rows.

DECISION FLAGGED FOR REVIEW: no public imperative ref handle on either component (DOM gestures drive the behavior)
vs porting the old `CronBuilderHandle` / exposing builder methods - the reference exposes no imperative consumer API
(`changeEvent` and the two-way `value` model are the contract); the old handle is not a source of behavior.

DECISION FLAGGED FOR REVIEW: `registerCronComponents()` registers both tags with `kind: "field"` vs `display` - both
reference components declare a `formControl` input, so the reference `isDisplayOnly` rule classifies them as fields
(POLICY E3).

DECISION FLAGGED FOR REVIEW: `DecafCronSelectorField` composes `useRgxField` directly instead of extending
`DecafCrudField` or registering a new field type in R13's `src/lib/components/crud-field` - React has no class
inheritance for function components (C9), `DecafCrudField` is uncommitted R13 ownership, and `DecafFileUpload` shows
the composite field pattern.

DECISION FLAGGED FOR REVIEW: an internal `cronstrue-loader.ts` module owns the only dynamic `import("cronstrue/i18n")`
instead of importing inside the component - React has no component instance to spy on for import rejection/retry and
stale-result cases; the module keeps the vendor boundary single and testable.

DECISION FLAGGED FOR REVIEW: `src/tailwind.lib.css` (`@source "./cron/**/*.{ts,tsx}";`) and regenerated
`src/assets/core.css` in the final shared commit (both in R05 scope) vs leaving the shipped `styles.css` without the
cron utilities - the zero-setup stylesheet omits the entry's sizing/grid/disabled utilities otherwise.

DECISION FLAGGED FOR REVIEW: `demo/pages/CronPage.tsx` and `demo/main.tsx` (drop the three deleted `src/cron/*.css`
imports) receive a minimal import/call migration vs leaving the R33-owned demo untouched - W2 requires updating callers
of removed symbols and W5 keeps the branch green.

DECISION FLAGGED FOR REVIEW: `workdocs/ai/specs/features/for-react-new-pattern-program/inventory.md` and `roadmap.md`
are not edited by this planning run vs the roadmap sentence that the planner records the new reference commit - the
task page allows only this row's spec folder; no `src/cron/` reference path changed between `b618a724` and `80bb2db4`
(`evidence/reference-delta.md`).

DECISION FLAGGED FOR REVIEW: the `./cron/styles.css` export and the `scripts/bundle-styles.mjs` cron entry stay
(emitting a header-only `lib/cron/styles.css` after the three CSS files are deleted) vs removing the export and the
script entry - both are W3 shared files outside the component scope and the empty bundle keeps the packaging contract
intact.

No framework-exclusive underlying library blocks R25: `cronstrue` is a framework-neutral JavaScript package already
declared as an optional peer and installed; neither reference component uses Ionic or any Angular-only runtime.
