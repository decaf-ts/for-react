# R15 routes-page-shell — independent review

Date: 2026-12-30
Reviewer: independent review run (read-only on code; only this evidence folder was written).
Work folder: `/home/demerson/development/pdm/decaf/decaf-ts/for-react`, branch `DECAF-895_newForReact`.
Base commit: `d42839210fd30e6b0f590e90489b445699e421cd`; the R15 implementation is uncommitted on top of
the approved uncommitted R13 `crud` and R14 `lists-and-tables` work.
Spec: `workdocs/ai/specs/features/routes-page-shell/{plan.md,checks.md,REVIEWER-PROMPT.md}` and
`evidence/{R15-ROUTES,R15-PAGE,R15-SHELL,R15-INTEGRATION}.md`.

Code index: not used: no `.codegraph/` and no `graphify-out/` index exists in this checkout, so the
reviewer prompt's Code map paths were used for caller and blast-radius checks (callers of `toReactRoutes`,
`useRgxPage`, `DecafPage`, `RgxGuard`, `useRgxRepository` were read in the registered components, contracts
and specs).

## Verdict

**APPROVED** — no refusing finding. All R15 `checks.md` proof groups and the row gates pass at the head
except two gates whose failures are solely in concurrent `src/terminal` work (recorded as external below).
See notes 1-5 for non-refusing observations.

## Proofs re-run at the head

All commands run from the work folder, one heavy command at a time, foreground.

| `checks.md` group | Command | Result at head | Expected |
| --- | --- | --- | --- |
| decorators | jest `tests/unit/engine/contract/ui-route-decorators.spec.tsx` | 1 suite / 4 tests passed | 4 |
| routes | jest `tests/unit/engine/routes.spec.tsx` | 1 / 13 passed | 13 |
| guard | jest `tests/unit/guards/RgxGuard.spec.tsx` | 1 / 6 passed | 6 |
| page-hook | jest `tests/unit/hooks/useRgxPage.spec.tsx` | 1 / 5 passed | 5 |
| page | jest `tests/unit/components/page.spec.tsx` | 1 / 8 passed | 8 |
| lang-toggle | jest `tests/unit/components/lang-toggle.spec.tsx` | 1 / 4 passed | 4 |
| theme-toggle | jest `tests/unit/components/theme-toggle.spec.tsx` | 1 / 3 passed | 3 |
| not-found | jest `tests/unit/components/not-found.spec.tsx` | 1 / 3 passed | 3 |
| menu-builder | jest `tests/unit/components/menu-builder.spec.ts` | 1 / 5 passed | 5 |
| menu | jest `tests/unit/components/menu.spec.tsx` | 1 / 11 passed | 11 |
| imenu | jest `tests/unit/components/imenu.spec.tsx` | 1 / 8 passed | 8 |
| header | jest `tests/unit/components/header.spec.tsx` | 1 / 8 passed | 8 |
| shell | jest `tests/unit/components/shell.spec.tsx` | 1 / 10 passed | 10 |
| shell-contract | jest `tests/unit/components/shell-contract.spec.tsx` | 1 / 4 passed | 4 |
| parity | jest `tests/unit/components/shell-theme-parity.spec.ts` | 1 / 1 passed | 1 |
| precedence | jest `tests/unit/engine/contract/route-data-precedence.spec.tsx` | 1 / 10 passed | 10 |
| doc | jest `tests/unit/engine/contract/route-access-doc.spec.tsx` | 1 / 2 passed | 2 |
| crud-route | jest `tests/unit/engine/contract/crud-route.spec.tsx` | 1 / 4 passed | 4 |
| selection | jest `tests/unit/engine/contract/page-component-selection.spec.tsx` | 1 / 3 passed | 3 |
| views-route | jest `tests/unit/engine/contract/views-route.spec.tsx` | 1 / 12 passed | 12 |
| handlers | jest `tests/unit/engine/contract/route-handlers.spec.tsx` | 1 / 9 passed | 9 |
| model-support | jest `tests/unit/engine/contract/model-support.spec.tsx` | 1 / 4 passed (3 existing + 1 added route case) | +1 added case |
| surface | jest `surface.spec.ts rendering.spec.tsx theme-contract.spec.tsx layout-contract.spec.tsx` | 4 suites / 30 tests passed | 4 suites |
| s2 | jest the five POLICY S2 specs | 5 suites / 45 tests passed (implementer recorded 44; see external E3) | 5 suites |
| circular | `npm run test:circular` | exit 0, 260/260 modules, no circular dependency | exit 0 |
| program | `node .../check-program.mjs` | exit 0, `ok: 34 rows, 357 for-angular sources, 25 contracts` | exit 0 |
| lib | `npm run build:prod && npm run test:lib` | exit 0, 25 s, `test:lib OK — 14 esm, 13 cjs and 54 declared targets verified` | exit 0 |
| full | `npm run test:all` | exit 0, 134.4 s, 352 suites / 3911 tests passed | exit 0 |
| demo | `npm run build:demo` | exit 0, `✓ built in 19.89s` | exit 0 |
| storybook | `npm run build-storybook` | exit 1, external E1 | exit 0 |

Test-name comparison against the `checks.md` fixed names: 21 of 22 proof groups match exactly. One name
mismatch in `views-route.spec.tsx` (note 1). The `model-support` group has the added route case present
(`expands list-only models to CRUD routes and keeps fixed-operation and form-only models single through
toReactRoutes`) plus its three pre-existing cases.

`npm run lint`: exit 1 at the head, 4 errors, all in `src/terminal` (external E1). Scoped lint over every
R15 source, shared barrel, contract and spec path: `ESLint: No issues found`, exit 0.
`npx tsc --noEmit -p tsconfig.json`: exit 0, no diagnostics.

C33 grep proofs: `grep -q "Storybook visual check" REPORT.md` exit 0; `grep -q "R13/R14 preserved"
REPORT.md` exit 0.

## External gate failures (not attributable to R15)

- **E1 - `npm run lint` and `npm run build-storybook` fail solely in `src/terminal`.** Files touched by the
  concurrent terminal row (`src/terminal/components/terminal-approval/DecafTerminalApproval.tsx`,
  `.../terminal-emulator/DecafTerminalEmulator.tsx`, `.../terminal-question/DecafTerminalQuestion.tsx`,
  `.../terminal-surface/DecafTerminalSurface.tsx` at 14:36 today; `.../terminal-emulator/terminal-xterm-loader.ts`
  at 14:00 today) post-date the R15 delivery (last R15 file 05:38, evidence 05:50). Lint errors:
  `'refreshing' is assigned a value but never used` at 97:3, 165:3, 90:3, 102:3. Storybook build fails with
  `Rollup failed to resolve import "@xterm/xterm" from src/terminal/components/terminal-emulator/terminal-xterm-loader.ts`;
  `@xterm/xterm` and `@xterm/addon-fit` are declared in `package.json` but not installed in `node_modules`.
- **E2 - live Storybook visual re-check could not be reproduced at the head.** The built Storybook is blocked
  by E1; the Storybook dev server renders every story (including the pre-R15 `components-button--default`)
  blank with `TypeError: Cannot read properties of undefined (reading 'env')` from the `@decaf-ts/logging`
  dependency chunk (`globalThis.process.env`), a dev-environment issue. Details and the cleanup in
  `evidence/review-head-notes.md`; the dev server was stopped by PID. The implementer's 288-capture record
  (`REPORT.md`, `R15-INTEGRATION.md`) is unverified visually here.
- **E3 - POLICY S2 count 45 vs 44.** `tests/unit/barcode-sink-gate.spec.tsx` was modified at 05:59 today
  (concurrent barcode row) and now runs one extra test; all five S2 suites still pass.
- **E4 - full-suite count growth.** 352 suites / 3911 tests at the head vs the implementer's 315 / 3828;
  the extra suites belong to concurrent rows (scanner, terminal, camera, barcode, etc.) and all pass.

## R13/R14 preservation and diff scope

- The R13/R14 working-tree paths named in the reviewer prompt show no file modified after 03:53 today, while
  the first R15 file (`src/lib/engine/uidecorators/constants.ts`) was created at 04:26: no R15 write touched
  those paths. The legacy deletions (`Rgx*` components) are the approved R13/R14 work.
- Shared files changed in R15: `src/lib/components/index.ts`, `src/lib/components/register-defaults.ts`,
  `src/lib/engine/index.ts`, `src/lib/hooks/index.ts`, `tests/unit/surface.spec.ts`,
  `tests/unit/rendering.spec.tsx`, `tests/unit/engine/contract/model-support.spec.tsx` (R15 section at 05:09-05:10),
  plus the flagged `src/lib/hooks/useRgxRepository.ts` (05:21) and `tests/unit/hooks/useRgxRepository.spec.tsx`.
- `src/lib/public-apis.ts` unchanged (wildcard re-exports).
- `workdocs/ai/specs/features/for-react-new-pattern-program/inventory.md` unchanged (2026-12-29 14:00;
  `check-program.mjs` was changed at 03:53 by an earlier row, not R15).
- No legacy file is removed by R15 (`RgxPageDirective.ts`, `RgxModelPageDirective.ts`, `DynamicModule.ts` present).

## Spec-vs-approved check

The spec folder is untracked at base `d428392` (no commit ever contained it), so no git baseline exists to
diff `plan.md`/`checks.md` against the owner-approved text. Timestamps show `plan.md` (04:19), `checks.md`
(04:20) and both dispatch prompts (04:21) all predate the first R15 implementation file (04:26), so no
post-approval edit is evidenced. Limitation recorded.

## Landing doors 1-12 (spot-checked against the code)

1. Nine component folders with theme/README/story/spec and the nine tags: present; story exports match the
   plan lists exactly (Page 6, Header 7, Shell 12, Menu 12, IMenu 20, LangToggle 6, ThemeToggle 5, NotFound 4;
   72 stories in the Storybook index for those titles).
2. `src/lib/engine/uidecorators/{constants,decorators,interfaces,types,readers,index}.ts` + README: `RouteKeys`,
   `RouteActivationHandlerKeys`, `DEFAULT_INHERIT_KEYS` exact; `@uiroutes`/`@uipage`/`@uiguard` + four slot
   decorators delegate to `uiguard(undefined, true, { slot })`; readers exported; `decoration-readers.ts`
   unchanged (not in working-tree modifications); `route-access-doc` contract (2 cases) passes.
3. `src/lib/engine/routes.ts`: `toReactRoutes`, `renderReactRoutes(routes)` and `absolutePath` exported;
   `IRgxRouteObject` carries `path`/`index`/`children`/`element`, `menu`, `data`, `guards`, `resolve.modelName`,
   top-level access keys.
4. `src/lib/guards/{RgxGuard,index}.ts`: `RgxGuard` with four slots returning `true`, `IRgxGuardContext`
   `{ route, params, url, data, services }`, class detection by slot method + `new Guard()` per evaluation,
   guard boundary in the generated element.
5. Reserved `@uiguard` props throw `InternalError`; `inheritKeys` omitted/array/false, access-key join and
   `blockOperations` resolution match AC13-AC15 (routes specs 13 cases pass).
6. `useRgxPage` + `DecafPage`: view selection, list/CRUD globals, blocked operations filtered, title/Tab title
   (`setPageTitle` mirrors the reference effect), `resolveState`/navigation, `DecafPage` markup with one
   renderer and no nested `<main>`.
7. `ShellModel` (`@uimodel('ngx-decaf-shell')`, `id 'main'`, `inset false`) and `DecafShell`: `IonSplitPane`,
   class bridge, header button rules, logo projection, content places, model resolution; flagged decisions
   present in code.
8. `menu.builder.ts` (`builMenu`, `filterRoutes`), `DecafMenu`, `DecafIMenu`: present; 30-slot `menuTheme`,
   `MENU_FALLBACK_ICON = 'ti-file'`, `IMENU_HOVER_OPEN_DELAY = 200`, `IMENU_HOVER_CLOSE_DELAY = 1000`,
   `SHELL_CONTENT_ID = 'dcf-shell-main'`.
9. Header DOM order and no Ionic import in header/toggles/menu/not-found; Ionic imports only in
   `DecafPage` (`IonContent`), `DecafShell` (`IonRouterOutlet`, `IonSplitPane`), `DecafIMenu` (`IonMenu`,
   `menuController`).
10. Registration of the nine tags in `register-defaults.ts`; barrels export the components/themes/`ShellModel`/
    routes/guard/`useRgxPage`; `public-apis.ts` re-exports them; `rendering.spec.tsx` lists the nine tags;
    `surface.spec.ts` names present.
11. Six contract specs + `model-support` route case present with the fixed counts; the R15 obligation is closed
    by the three generated-route list cases in `route-handlers.spec.tsx` (model `@uihandlers` list handler
    reaches the list node, route handler override, explicit list tag receives none), exercised through
    `toReactRoutes`/`renderReactRoutes`/`MemoryRouter`/`Routes`/`DecafRenderer`.
12. Five CSS sheets exist (`page/page.css`, `header.css`, `shell.css`, `menu.css`, `imenu.css`); no hex/rgb
    literals in them; inset contrast test computes real WCAG contrast (>= 4.5).

Flagged planner decisions spot-checked in code: route objects + `renderReactRoutes` (door 3), guard context and
`new Guard()` (guard boundary), `canMatch` false renders nothing and `canDeactivate` restores the previous
location, explicit `routes`/`menuHandlers`/`footer` props with `ShellModel.menu.filterHandler` precedence,
`DecafPage` drops `providers` and `matcher` is read but not emitted, `inventory.md` untouched.

## REPORT.md record

- Base commit, `## Decision`, `## Complexity`, `## Regression test` (`required`), `## Tokens` with an
  `implementer:` line (`not available`), deviations, flagged decisions, Storybook visual check count and
  `R13/R14 preserved` are present and match the reruns where rerunnable.
- Sensitive-data scan of the R15 sources, tests, spec folder (`plan.md`, `checks.md`, prompts, `REPORT.md`,
  `evidence/`): no credential, token, key, connection string, PII or client data found; no invisible or
  instruction-like injected text in the spec folder.

## Findings

No refusing finding.

Notes (non-refusing):

1. `tests/unit/engine/contract/views-route.spec.tsx` test name is `keeps update operation on the route model
   when the list model is configured`, while `checks.md` C29 pins `keeps update operations on the route
   model when the list model is configured` (singular vs plural). The case exists, passes and is the only
   name mismatch across the 22 proof groups; the pasted evidence matches the actual name.
2. `REPORT.md` records the Storybook visual check count but has no explicit frontend quality checklist section
   (WCAG 2.2 AA / UX states / anti-AI-slop) or screenshot-path / `not visually verified - check <list>` line.
   `REVIEWER-PROMPT.md` asks for it; the required spec records (visual check, preservation, tokens) are present.
3. `plan.md` Regression test last line says `checks.md` C34 while `checks.md` defines 33 checks ending at C33
   (`REPORT.md` planner completion says C33). Spec-internal wording inconsistency, no behaviour impact.
4. `../for-angular` HEAD has moved past the pinned `ab55080e` to `285fee53` after planning. The parity and
   contract specs pin `ab55080e` via `git show`, so parity is still checked against the intended reference;
   informational only.
5. The spec folder was never committed, so `plan.md`/`checks.md` could only be checked by timestamp (no
   post-approval edit evidenced), not by diff against the approved version.

## Token report

- reviewer: not available (harness exposes no token report for this run)

STATUS: DONE
