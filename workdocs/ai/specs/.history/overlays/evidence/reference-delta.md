# Reference delta - R09 overlays

- Reference checkout: `../for-angular`, branch `DECAF-26_newForAngular`, HEAD
  `dade79394ce1abcf4edcb0c17399b630f8a09f9b` (`dade7939 DECAF-26 fix(menu): space and size of the group titles`).
- The roadmap records `b618a724`; the branch moved to `dade7939` before R02 and `inventory.md` already carries the
  `dade7939` snapshot note (`inventory.md:3-6`). R06, R07 and R08 also recorded `dade7939` in their plans and evidence.
- `git -C ../for-angular diff --stat b618a724..dade7939 -- src/lib/components/modal src/lib/components/offcanvas
  src/lib/components/toast src/lib/utils/NgxSpinner.ts src/lib/utils/NgxToast.ts` printed nothing: no R09 reference path
  changed between the two commits. The inventory snapshot at `dade7939` stays true and needs no new update.
- R09 reference paths inspected at `dade7939` (read-only):
  - `src/lib/components/modal/{modal.component.ts,modal.component.html,modal.component.scss,modal.component.spec.ts,modal-confirm.component.ts,modal-confirm.component.html,modal-confirm.component.spec.ts,modal-helpers.spec.ts,modal.stories.ts,theme.ts,README.md}` and `modal/testing/{modal-testing.ts,theme.ts}`
  - `src/lib/components/offcanvas/{offcanvas.component.ts,offcanvas.component.html,offcanvas.component.scss,offcanvas.component.spec.ts,offcanvas.stories.ts,theme.ts,README.md}`
  - `src/lib/components/toast/{toast.component.ts,toast.component.html,toast.component.scss,toast.component.spec.ts,toast.stories.ts,theme.ts,README.md}`
  - `src/lib/utils/{NgxSpinner.ts,NgxSpinner.spec.ts,NgxToast.ts,NgxToast.spec.ts}`
  - `src/lib/engine/NgxRenderingEngine.ts:417-480` (`getToast`, `getSpinner`, `getModal`) and `NgxRenderingEngine.spec.ts:1302-1400`
  - `src/lib/shared/{types.ts,constants.ts,interfaces.ts}` (ToastPosition/ToastLayout/ToastColor/IToastButton/IToastEventDetail/ToastOptions/ActionRole, DefaultModalOptions/CrudOperationRoles/DEFAULT_SPINNER_OPTIONS/DEFAULT_TOAST_OPTIONS, overlay interfaces)
  - `src/lib/directives/base/base.directive.ts`, `src/lib/directives/parent-component/parent-component.directive.ts` (`title`, `translatable`, `name`, `model`, `locale`, `uid`, `className`)
  - `src/lib/i18n/data/en.json` (`component.modal`, `component.offcanvas`, `component.toast`, `component.spinner` keys already copied to for-react by R02)
- Reference shape delta observed for the row:
  - Ionic elements (POLICY I3): the modal and modal confirm use `ion-modal` (React `IonModal` from `@ionic/react` 9.1.2 installed); the offcanvas and toast use no Ionic element. The modal confirm code input is `ngx-decaf-input` in for-angular, a form element R10 has not ported yet.
  - `@Dynamic()` registered components are modal, modal confirm, offcanvas and toast (4 tags). The modal presentation helpers live in the modal folder; the engine `getModal` resolves the modal through the registry and never imports the modal module statically.
  - `toast.component.scss` carries `:host` / `:host-context` selectors (Angular-only); the React port drops them and keeps the container, inline context, transitions and layout rules. `offcanvas.component.scss` carries only `.dcf-offcanvas-panel { max-width: 100vw; }` plus `:host`.
  - `modal.component.scss` live rules target the `ion-modal` host shell and state hooks; most of the file is a commented legacy block. The React port keeps only the live rules in `modal.css`.
  - for-angular's modal uses `DcfRendererComponent` (`listenEvent` output) for `model`/`tag` content and `DcfParentComponentDirective` for the model/title/initialization contract; for-react has no R12 renderer yet, so `RgxComponentRenderer` plus an `onListenEvent` callback bridges until R13 (roadmap row).
  - for-angular's `NgxSpinner`/`NgxToast` create components through the engine (`createHostComponent`/`destroyHostComponent`); for-react has no such engine API, so `overlay-host.ts` (`react-dom/client` `createRoot`) mounts `DecafLoading`/`DecafToast`/`DecafModal`.
  - for-angular `ActionRoles` includes `close` and the four CRUD operation keys; for-react `ActionRoles` today lacks them. for-react `shared/types.ts` already has `ToastLayout`, `ToastColor`, `IToastButton` and `IToastEventDetail` from earlier rows but lacks `ToastPosition`, `ToastOptions` and `ActionRole`.
  - `NgxToast` awaits dismissal for `error`/`warn` and resolves presentation for `success`/`inform`; `NgxSpinner` serializes concurrent shows, caps numeric progress at 99 without regressing and honours the boolean progress mode.
