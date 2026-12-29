# Re-review 1 - R09 overlays fix round

- Branch `DECAF-895_newForReact`, previous review commit `277b0a6`, head under review `d826d5f`
  (fix commit `4af9bf2`, report `d826d5f`).
- Reviewed ONLY the incremental diff `277b0a6..d826d5f`:
  `src/lib/components/modal/DecafModalConfirm.tsx`, `src/lib/components/modal/modal.helpers.ts`,
  `src/lib/components/modal/README.md`, `tests/unit/components/modal-confirm.spec.tsx`,
  `tests/unit/components/modal-helpers.spec.tsx`, `workdocs/ai/specs/features/overlays/REPORT.md`
  (52 added lines, implementer fix report).
- Code index: not used: no Graphify index (`.codegraph/` and `graphify-out/` absent).

## Verdict

**APPROVED** - both refusing findings (F1, F1b) are resolved with proof at `d826d5f`; no new
refusing finding in the incremental diff.

## F1 - resolved

`DecafModalConfirm` now reads the modal-child bridge (`isModalChild === true && typeof
onListenEvent === "function"` from the renderer `globals`) and, in that mode, renders only the
confirm body (`DecafModalConfirm.tsx:106-115` destructure + `childMode`, `:303` early return) and
routes confirm/cancel through `onListenEvent` to the outer modal's `handleEvent`
(`:190-210`). Standalone it renders `DecafModal` with `title=""` so the title renders once.
`modal.helpers.ts:27-41,139` registers `ngx-decaf-modal-confirm` to `DecafModalConfirm` when the
host has not registered defaults.

Probe rerun at `d826d5f` (temporary spec under `evidence/`, deleted after the run):

```
PROBE_R2_CONFIRM {
  "confirmBodyEmpty": false,
  "confirmText": "Delete UserConfirm action?component.modal.confirm.buttons.cancelcomponent.modal.confirm.buttons.confirm",
  "buttons": 2,
  "modalCount": 1
}
PROBE_R2_ALERT {
  "alertBodyEmpty": false,
  "alertText": "Alert titleAlert action?component.modal.confirm.buttons.ok",
  "buttons": 1,
  "hasAlertClass": true
}
```

(The raw `component.modal.confirm.buttons.*` text is only because `tests/setup.ts` seeds a
minimal i18n cache; the runtime catalogs carry the keys, as the component specs prove.)

Standalone single-title probe at `d826d5f` (same probe file, `ionMount` dispatched as the spec
does):

```
PROBE_R2_STANDALONE {
  "duplicateHeadings": 1,
  "tags": [ "H2" ],
  "headerTitle": null,
  "bodyText": "Standalone titleStandalone messagecomponent.modal.confirm.buttons.cancelcomponent.modal.confirm.buttons.confirm"
}
```

Before the fix the same probe produced an empty `section.dcf-modal-body` and two headings.

## F1b - resolved

- `tests/unit/components/modal-helpers.spec.tsx:135-204` (C24 confirm) now waits for
  `ion-modal.dcf-modal-confirm section.dcf-modal-body .dcf-modal-confirm-body`, asserts title +
  message text, `.dcf-icon-badge`, no `dcf-modal-alert`, two buttons, single title heading, and
  that clicking confirm calls the outer `IonModal.dismiss` with
  `{ role: "confirm", data: { uid, item, pk } }`, `"confirm"`.
- `tests/unit/components/modal-helpers.spec.tsx:206-238` (C24 alert) asserts the alert body,
  title/message, badge, `dcf-modal-alert` class and one OK button.
- `tests/unit/components/modal-confirm.spec.tsx:396-401` asserts the standalone title renders
  once and no `ion-modal h3` exists.
- The spec bodies were read; they would fail on the pre-fix code (empty body, two headings).

## Gates and proofs at `d826d5f`

| Step | Command | Result |
| --- | --- | --- |
| Changed specs | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/modal-confirm.spec.tsx tests/unit/components/modal-helpers.spec.tsx` | 2 suites, 19 tests passed, exit 0 |
| Lint | `npm run lint` | exit 0 |
| Type-check | `npx tsc --noEmit -p tsconfig.json` | exit 0 |
| Circular | `npm run test:circular` | exit 0, no circular dependency (new `modal.helpers -> DecafModalConfirm` edge acyclic) |
| All tests | `npm run test:all` | 245 suites, 3334 tests passed, exit 0 |
| Build + lib gate | `npm run build:prod`; `npm run test:lib` | exit 0; `test:lib OK — 13 esm, 12 cjs and 50 declared targets verified` |
| Probes | temporary `evidence/review-probe.spec.tsx` (deleted) | confirm/alert bodies rendered; standalone single title |
| Sensitive scan | `git diff 277b0a6..d826d5f \| grep -nEi ...` | no sensitive data |

Working tree tracked files stay clean after the gates; the untracked screenshots and other
evidence files are untouched; no code touched by the reviewer in this round.

## Notes

- Follow-up (non-refusing): the helper path relies on the `isModalChild` +
  `onListenEvent` prop pair reaching `DecafModalConfirm` through the renderer `globals`; if a
  consumer passes `globals.props` with its own object the renderer uses `globals.props` as the
  prop source and the `isModalChild`/`onListenEvent` keys from `globals` would not reach the
  component (same pre-existing renderer source precedence as `RgxComponentRenderer:40-44`). The
  helpers do not set `globals.props`, so the delivered helper and engine paths are unaffected;
  worth keeping in mind for R13 when the renderer is replaced.
- `ensureConfirmTagRegistered` only covers the `ngx-decaf-modal-confirm` tag in `presentModal`;
  documented in the README, matches the helper contract.

## Tokens

reviewer: not available (this harness exposes no token counters)
