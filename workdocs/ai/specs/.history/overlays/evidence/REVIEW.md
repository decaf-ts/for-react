# Review - R09 overlays

- Branch `DECAF-895_newForReact`, base `3a55b83ef259ed70d3c3e86b8ae6a06933fd79ec`, head `49beddc`.
- Route: spec route (`plan.md` + `checks.md`), feature playbook. Reviewed the whole diff
  `3a55b83..49beddc` (55 files, +12231/-829) and `git status --porcelain` (only pre-existing
  untracked files, no uncommitted code).
- Code index: not used: no Graphify index (`graphify-out/` absent) and no CodeGraph index
  (`.codegraph/` absent); the Code map paths and the for-angular reference at `dade7939` were
  read directly.

## Verdict

**CHANGES REQUESTED** - one refusing finding (a user-facing bug in the confirm/alert
presentation path). Every gate, proof group and the demolish check are green at HEAD; the
refusal is a behaviour defect the named helper proofs do not catch.

## Refusing finding

### F1 - `presentModalConfirm` / `presentModalAlert` open an empty modal

- **Severity:** Blocker (a user calling the public helpers sees an empty dialog).
- **Where:** `src/lib/components/modal/modal.helpers.ts:173-206` (helpers open `DecafModal` with
  `tag="ngx-decaf-modal-confirm"`), `src/lib/components/modal/DecafModalConfirm.tsx:282-296`
  (renders a second `DecafModal`), `src/lib/components/register-defaults.ts:83` (tag resolves to
  `DecafModalConfirm`), `src/lib/components/modal/DecafModal.tsx:722-726` (tag hop).
- **Defect:** the helper mounts an outer `DecafModal` whose body renders the registered
  `DecafModalConfirm` through `RgxComponentRenderer`; `DecafModalConfirm` then renders its own
  `DecafModal` with the default `isOpen=false` (the helper never passes `isOpen`), so the inner
  Ionic modal renders nothing inside the opened outer modal. In for-angular the confirm
  component's own template is only the body (`modal-confirm.component.html`); the React port
  wraps a full modal in it and the two compositions fight.
- **Proof (run at HEAD `49beddc`):** a temporary reviewer spec (deleted after the run, recorded in
  `evidence/review-head-proofs.md`) rendered `presentModalConfirm` and `presentModalAlert`:
  ```
  PROBE_COMPARE {
    "inlineBody": "<div class=\"dcf-modal-content\" id=\"dcf-modal-content\"><p>hello probe</p></div>",
    "confirmBody": "",
    "confirmBodyEmpty": true
  }
  ```
  and the opened modal's sections were only the panel/header and an empty body:
  ```
  PROBE_SECTIONS { "sections": [ { "cls": "dcf-modal-panel ...", ... }, { "cls": "dcf-modal-body", "html": "" } ], "templates": 0 }
  ```
  `presentModal({ inlineContent })` renders its body correctly, so the defect is specific to the
  confirm/alert composition.
- **Expected:** criterion 25 and the for-angular reference - `presentModalConfirm` /
  `presentModalAlert` open a modal whose body shows the confirm content (badge, message,
  buttons), and `engine.getModal({ tag: "ngx-decaf-modal-confirm" })` renders the same.
- **Same root cause, second symptom:** a standalone `<DecafModalConfirm title="...">` renders the
  title twice - the modal header `h3` plus the confirm body `h2`. The implementer's own recorded
  screenshot `evidence/after-overlays-modal-confirm-light-1280.png` shows "Delete User" both in
  the header row (with the close button) and as the body heading. The for-angular dialog shows
  it once.
- **Fix direction (implementer's call, criteria 20 + 25 compatible):** keep `DecafModalConfirm`
  usable standalone (`<DecafModalConfirm isOpen ...>`) but make the tag/helper path render the
  confirm body inside the presented modal (e.g. the helpers mount `DecafModalConfirm` directly
  with `isOpen`/`headerTransparent`/`className` rather than through `tag`, or `DecafModalConfirm`
  renders only its body when it is modal child content), and stop the duplicate title in the
  standalone layout. The planner may need to restate criterion 20/25 so the two shapes no longer
  conflict (`DECISION FLAGGED FOR REVIEW` candidate for the planner).

### F1b - the helper proofs pass with an empty modal (proof gap)

- **Severity:** Major (a test that would still pass when the claim is false).
- **Where:** `tests/unit/components/modal-helpers.spec.tsx:135-173` (C24 proofs
  "presentModalConfirm builds the confirm modal with transparent header and confirm classes" /
  "presentModalAlert builds the alert modal with the alert shape and close default role").
- **Defect:** both assert only the outer `ion-modal` classes and the adapter fields; neither
  asserts that the confirm body (badge/message/buttons) is rendered inside the opened modal, so
  the C24 claim ("opens the confirm and alert shapes") passes while the dialog body is empty.
- **Proof:** the same probe output above, plus the spec body at lines 135-173.
- **Fix:** add an assertion on the rendered confirm body (message text / confirm button / badge)
  inside the opened outer modal; this test would have failed at HEAD.

## Notes (not refusing)

- `overlays-theme-parity.spec.ts:13,19-37` reads `../for-angular` from the working tree, not from
  `git show dade7939`; the values match today (for-angular HEAD `2b6bc784` theme files equal
  `dade7939`), but a newer for-angular commit could change the spec without a code change here.
  Pin the reference commit (or extract via `git show dade7939:...`).
- `toast/theme.ts` is not literally byte-for-byte with for-angular: the unused
  `import type { ToastColor } from '../../shared/types';` line is dropped (values identical, lint
  requires no unused import). The plan/report wording ("byte for byte") is slightly stronger than
  what shipped; the parity spec (deep `toEqual`, every leaf) proves the values.
- `overlays-theme-parity.spec.ts` compares with `toEqual` (every leaf), not a sample - confirmed.
- Sweeps read the classes from the constants and iterate the declared sizes: modal 12 slots
  (`modal.spec.tsx:1081-1109`), confirm badge map via `Object.entries` over
  `modalConfirmTheme.iconBadgeColor` (`modal-confirm.spec.tsx:666-692`), offcanvas and toast via
  `expectThemeOverrideRendered` over the full theme objects and `Object.entries` over
  `toastTheme.border/icon` (`toast.spec.tsx:626-738`). Modal/confirm/offcanvas/toast overrides
  restore defaults.
- `checks.md` C30 proof row is `run full | Tests: passed,` (a weak full-suite proof) while the
  named offcanvas test "renders content by children and by renderer model or tag" proves the
  claim; C53 proofs are gate-level. Cosmetic only.
- `presentModal` does not wire `onIsOpenChange(false)` to unmount; unmount happens on
  `onWillDismiss`/`onDidDismiss`, matching criterion 18 (`unmounts the host once dismissed`).
- `overlay-toast.spec.tsx` logs a React `act(...)` warning on dismissal (`DecafToast.tsx:379`
  setState outside `act` in the spec); the spec passes.
- The `storybook` preview change (`.storybook/preview.ts:12-16`) seeds `I18nLoader.cache` with the
  bundled `en`/`pt` catalogs - storybook only, no runtime behaviour change.
- The offcanvas root does not carry `dcf-palette-dark`; the dark palette class is applied to the
  document root by `RgxMediaService` (`src/lib/services/RgxMediaService.ts:428`) as in
  for-angular; for-angular's offcanvas root classes match the React ones.
- Demolish check: no stale import of `RgxModal`, `RgxModalConfirm`, `presentRgxModal`,
  `PresentedModal`, `RgxModalProps` or `presentModalBridge` in `src/`, `tests/` or `demo/` (only
  negative assertions remain). `npm run build:demo` exits 0.
- Sensitive data: scanned the diff and the spec/evidence Markdown files; no credentials, tokens,
  keys, connection strings, infrastructure details or PII. The only match is the coverage label
  `authorization: C50` in `checks.md`.

## Flagged decisions - reviewer verdict

Planner's decisions (`REPORT.md` `## Decision`):

1. **`onListenEvent` through `globals` vs a new engine sink** - holds. Matches plan door 5 and
   the roadmap note; `RgxComponentRenderer` is untouched; `handleEvent` routing is proven.
2. **`inlineContent: string | HTMLElement | ReactNode` vs branded `SafeHtml`** - holds.
   `sanitizeHtmlContent` stays the only HTML path, `ReactNode` is React's trusted channel, and
   POLICY S2 security specs stay green.
3. **Native confirm-code input vs waiting for R10** - holds. Accessible native input with
   label/`aria-describedby`/`autocomplete`/`maxLength` and theme class; swappable in R10.
4. **Local `overlay-host.ts` (`createRoot` + `flushSync`) vs engine host API** - holds. SSR guard
   and single unmount proven (C2); keeps engine core outside the row.
5. **`presentModal` `undefined` without `document`; `engine.getModal` rejects `InternalError`** -
   holds. Matches criteria 18 and 49 and is proven by specs.
6. **Offcanvas `header`/`footer` ReactNode props and `DecafOffcanvasHandle` via `ref`** - holds.
   POLICY E11 and the R06 ref-handle pattern.
7. **`RgxSpinner`/`RgxToast` keep the `Rgx` names** - holds. AD-005 and `scopes.json`.

Implementer's decisions:

8. **Toast component files created in S1 ahead of S5** - holds. S1's `RgxToast` needs the
   component; S5 delivered README/story/spec; all proof groups pass.
9. **`handleRef` for the imperative controller while `ref` stays on the `ion-modal` element** -
   holds. Keeps criterion 10/C9 (ref forwarded to IonModal) and gives helpers/tests the
   controller; proven in the modal and helper specs.
10. **Contract/parity specs created early and extended in S4-S6** - holds. Final
    `overlays-contract.spec.tsx` lists all four components, four themes, removal, tags and root
    exports (9 tests green).
11. **New `src/lib/engine/model-resolution.ts` outside `## Files to change`** - holds. Breaks
    `RgxRenderingEngine -> modal.helpers -> DecafModal -> RgxRenderingEngine`; `test:circular`
    green; `RgxRenderingEngine.resolveModelComponent` delegates to it with unchanged behaviour.
    Flagged file outside the list is allowed when the task needs it.
12. **`src/assets/core.css` refreshed by `npm run build:prod`** - holds. Generated artifact, one
    minified line changed; `git status` stays clean after a fresh `build:prod`.
13. **`.storybook/preview.ts` seeds `I18nLoader.cache`** - holds. Storybook only; makes the
    stories render translated text like the runtime app.

No flagged decision is wrong; F1/F1b are an implementation/composition defect (with a criteria
tension between 20 and 25 worth a planner restatement).

## Documentation fixed by the reviewer

- `DOC FIXED: src/lib/components/modal/README.md:59-63` - the "Renderer hops" bullet said the
  model tag resolves through `RgxRenderingEngine.resolveModelComponent`; the component actually
  calls the shared `resolveModelComponent` in `src/lib/engine/model-resolution.ts` (which the
  engine method delegates to). Updated the line to name the shared helper and why.

## Commands run (one heavy command at a time)

| Step | Command | Result |
| --- | --- | --- |
| Proofs | every `checks.md` `Run ...` group (host, spinner, toast-util, modal, confirm, helpers, offcanvas, toast, contract, parity, engine, legacy, s2) | all exit 0 (see `review-head-proofs.md`) |
| Parity diff | `diff -u <(git -C ../for-angular show dade7939:src/lib/components/<name>/theme.ts) src/lib/components/<name>/theme.ts` | modal/offcanvas IDENTICAL; toast differs only by the unused import line |
| Probe | temporary `evidence/review-probe.spec.tsx` under jest | `PROBE_COMPARE` confirm body empty; `PROBE_SECTIONS` body `""` |
| Lint | `npm run lint` | exit 0 |
| Type-check | `npx tsc --noEmit -p tsconfig.json` | exit 0 |
| All tests | `npm run test:all` | 245 suites, 3334 tests passed, exit 0 |
| Build + lib gate | `npm run build:prod`; `npm run test:lib` | exit 0; `test:lib OK — 13 esm, 12 cjs and 50 declared targets verified` |
| Styles | `grep -o <rule> lib/styles.css \| wc -l` | dcf-modal-component 9, dcf-offcanvas-panel 1, dcf-toast-container 3 |
| Circular | `npm run test:circular` | exit 0 |
| Program | `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | `ok: 34 rows, 357 for-angular sources, 25 contracts`, exit 0 |
| Storybook | `npm run build-storybook` | exit 0 |
| Demo | `npm run build:demo` | exit 0 |
| Demolish grep | `grep -rn "RgxModal\|presentRgxModal\|PresentedModal\|RgxModalProps\|RgxModalConfirm\|presentModalBridge" src tests demo` | only negative test assertions |
| Sensitive scan | `git diff 3a55b83..HEAD \| grep -nEi ...` and grep over the spec folder | no sensitive data |

## Tokens

reviewer: not available (this harness exposes no token counters)
