# Review: for-react parity Lane C

Date: 2026-12-31
Reviewer: independent review, clean context
Commits reviewed (`DECAF-895_newForReact`): `06449d3` (ascii entries), `81340fd` (kanban/scrum dark
stories), `da9e3d3` (demo-shell ascii route spec), `9378e74` and `047755b` (terminal emulator story
and terminal stylesheet restore), `ebe157d` (ascii-kit specs), `2c5b8bf` (model builder port),
against `workdocs/ai/specs/angular-parity/REPORT-lane-c.md` and `../for-angular` (read-only).
Not reviewed: `15cdb04` (lane A), `5eb1db4` (button/badge fix, another lane), `1e9042b`
(docs). The lane B `BarcodePage.tsx` deletion carried in `81340fd` is documented in the report and
is lane B's file.

## How verified

- Servers reused as they were running, none stopped: Angular demo `localhost:8110`, React demo
  `localhost:8111`, Angular Storybook `localhost:6007`, React Storybook `localhost:6021` (already
  running with the current worktree: it serves `Libraries/Ascii/*` and `Builders/Model Builder`).
  `localhost:6006` is a stale React Storybook without the ascii/builders stories and was not used.
- Demo pages on screen at 1280 x 800 and 375 x 800, light and dark: `/ascii` vs `/features/ascii`
  (top, banner section and bottom summary), `/model-builder` vs `/builders/model` (empty, Example
  loaded and after Build), `/kanban` vs `/features/kanban`, `/scrum` vs `/features/scrum`,
  `/storyboard` vs `/features/storyboard`. Screenshots kept outside the commit, not committed.
- Story pairs on 6021 vs 6007: `entries-camera--default` vs `libraries-camera--default`,
  `entries-terminal-emulator--default` vs `libraries-terminal-emulator--default`,
  `kanban-board--dark-mode` vs `libraries-kanban--dark-mode`; computed styles probed on the camera
  error message.
- Code read: `src/ascii/**`, `src/ascii-core/**`, `src/ascii-kit/**`, `src/builders/**`,
  `tests/unit/builders/model-builder.spec.tsx`, `tests/unit/ascii-kit/**`, `package.json`,
  `src/lib/components/{index,register-defaults}.ts`, `scripts/test-lib.mjs`,
  `tests/unit/{surface,lib-close,docs-consistency,demo-shell}.spec.tsx`, `demo/App*.ts(x)`,
  `workdocs/ai/specs/features/for-react-new-pattern-program/{POLICY,roadmap}.md`,
  `README.md`, `workdocs/5-HowToUse.md`, the Angular counterparts (`src/builders/model`,
  `src/ascii/**`, `src/app/models/{Kanban,Scrum,Storyboard}PageModel.ts`,
  `src/app/handlers/{Kanban,Scrum,Storyboard}Handler.ts`, `src/app/AppRoutes.ts`).
- Gates re-run: type-check, lint, full Jest suite, ascii-kit suites, circular check and
  `check-program.mjs` (results in N below).

## Verified as matching

- **ascii demo page** (`/ascii` vs `/features/ascii`): 1280 light and dark and 375 dark match
  section for section — Pieces (static grid, animated, options, object), Canvas and mono, Banner
  (fonts, effects, shadows, colors, mono, custom themes), Direct mounting / Library summary
  (`0.4.0`, 246 pieces, 113 canvas pieces, 8 banner fonts, 5 banner shadows, `isPiece('donut')`
  true, `banner('ASCII') name` ASCII). Dark palette applies to the text and canvas surfaces in
  both. The only visible differences are the animated frames caught at different instants and the
  demo language (pt on 8111, en on 8110).
- **Model builder page** (`/model-builder` vs `/builders/model`): empty, Example-loaded and Built
  states match at 1280 dark and light and at 375 dark — panel layout, settings card, property
  cards, badges, preview panel. `Exemplo` loads the same `User` example; `Construir Modelo`
  produces the same live CREATE preview through `DecafRenderer` (Username, Email Address, Age,
  Role, Biography, Avatar upload). The `component.model_builder` catalog (90 keys) is identical
  to the for-angular library catalog; the demo overrides were removed correctly.
- **Component themes** compared string-normalized against for-angular: kanban board/card/column,
  scrum backlog/sprint board/sprint selector, storyboard tutorial (the differences are
  comments/formatting), ascii and ascii-banner, camera, scanner, terminal approval/question/
  surface/emulator, model builder (only quote style differs).
- **Dark stories fix (`81340fd`)**: `kanban-board--dark-mode` on 6021 now renders dark and matches
  the Angular dark board; the six edited story files carry the `dcf-palette-dark` decorator.
- **Story pairs**: camera default error message computes the same tokens in both Storybooks
  (`14px / 600 / 20px`, `oklch(0.490541 0.182901 27.326)`); terminal emulator default renders the
  same 288 px tall xterm surface with the hidden helper textarea.
- **ascii entries**: runtime modules differ from for-angular only by `.js` specifiers and
  module comments; `public-api.ts` exposes the same names mapped to the React components; themes
  equal; the demo page renders inside the shared page shell.

## Findings

### H1 (high) Root public API break on `RgxModelBuilder` and roadmap conflict on `./builders`

`2c5b8bf` deleted `src/lib/components/model-builder/RgxModelBuilder.tsx`, its
`export * from "./model-builder/RgxModelBuilder.js"` in `src/lib/components/index.ts`, and its
default registration (`["ngx-decaf-model-builder", RgxModelBuilder, "display"]` in
`register-defaults.ts`, 72 -> 71 tags). The same commit removed `RgxModelBuilder` from the guards
that exist to catch exactly this: `requiredRootExports` in `scripts/test-lib.mjs`,
`tests/unit/surface.spec.ts` and `tests/unit/lib-close.spec.ts`. After the commit a host that
imports `RgxModelBuilder` from `@decaf-ts/for-react`, or relies on `registerDefaultComponents()`
to resolve `ngx-decaf-model-builder`, breaks; there is no deprecated alias and the report records
the removal only in passing, not as a breaking change with owner approval.

The change also contradicts the recorded decision: `roadmap.md:42` and `:102-104` still say R18
(`builders`) is "excluded - owner decision out of program" and "`./builders` is not exported",
and `tests/unit/docs-consistency.spec.ts:145,161-163` asserts that text is present. The code now
exports `./builders`. The base task ("every secondary entry point ... builders ... everything
else of for-angular must exist in for-react") may well be the later owner reversal, but the
report does not cite it and the roadmap/POLICY/spec were not reconciled.

Fix: confirm the reversal with the owner and update `roadmap.md`, the out-of-program text and
`docs-consistency.spec.ts` in the same change, or keep the legacy symbol reachable (a deprecated
`RgxModelBuilder` re-export and/or the default registration) until the break is explicitly
approved. Do not leave the public-surface guards edited to match a silent removal.

### M1 (medium) Kanban, scrum and storyboard demo pages are not at parity; the report's "look matches" is false

Lane C's scope includes the demo pages, and the report claims `/kanban` vs `/features/kanban`
"look matches" (and compares scrum and storyboard the same way). On screen they differ in
structure, controls and copy:

- **Kanban** (1280 light and 375 light): Angular renders its model route
  (`../for-angular/src/app/models/KanbanPageModel.ts` + `handlers/KanbanHandler.ts`): a toolbar
  bar with **Reset Board**, a **Search** input, **Read / Error / Loading** switches and a
  `Read-only Off` pill. React renders the old hand-written `demo/pages/KanbanPage.tsx`:
  `Adicionar cartão`, `Reiniciar`, `Limpar tarefas` buttons, checkboxes `Apenas leitura`,
  `Desativado`, `A carregar`, `Erro`, `Apenas Ada`, no search, different intro copy and fixture
  tasks.
- **Scrum**: Angular has a full-width toolbar bar (Reset, Search, Read only/Loading/Error,
  `No scrum event yet.`) and a bordered `Sprint` panel; React draws the controls inline with no
  bar, the Sprint select outside a panel, and different copy/fixtures.
- **Storyboard**: Angular (`StoryboardPageModel` + `StoryboardHandler`) is the name field,
  Confirm button and status card; React shows a scenario select, a `Campo de exploração do
  tutorial` form card with extra textarea and a `Notas de lançamento` card.
- **Code**: the React pages use `kanban.*` / `scrum.*` / `storyboard.*` keys; Angular uses
  `kanbanPage.*` / `scrumPage.*` / `storyboardPage.*` (present in both catalogs). Lane B
  converted its routes to `model:` + `isCrud: false` + the Angular menu title and deleted the old
  `demo/pages/*Page.tsx` (e.g. `727684e`); lane C did not for these three.

Fix: port the three pages to the Angular model/handler routes (as lane B did) or record them as
deferred with an owner ticket and correct the coverage rows in `REPORT-lane-c.md`.

### M2 (medium) `ascii` route moves off the Angular path

`06449d3` changed the existing menu entry from `features/ascii` to `ascii` (`demo/App.tsx:159`)
and mounted the page at top level (`demo/AppRoutes.ts:221`). Angular mounts it as a `features`
child (`/features/ascii`, `../for-angular/src/app/AppRoutes.ts:233-235`). `ascii` was not an
existing for-react page, so it is not covered by the 14 existing-route deviations documented in
`REVIEW-menu.md` ("the 22 remaining entries use the Angular paths verbatim"), and the report does
not mention the change. Restore the `features/ascii` path and menu entry, or add it to the
documented deviation list.

### M3 (medium) Model builder Build button is full width in React and content width in Angular

At 1280 (light and dark) the React `Construir Modelo` button is `468 x 36` and fills the footer;
the Angular `Build Model` button is `140.7 x 36` at the same place. Both buttons carry `w-full`
(`DecafButton expand="block"`). In Angular the inner `<div>` wrapper around the button stays at
content width because `:host([expand="block"]) > div { flex: 1 }` in
`../for-angular/src/lib/components/button/button.component.scss` never matches — the
`ngx-decaf-button` host has no `expand` attribute in the DOM (only `_ngcontent-*`/`_nghost-*`),
so the host only stretches as a flex item. The root cause is the cross-framework button host
contract (lane A / for-angular), not the model-builder theme, but the model-builder screens do
not match. File it against the button (or align React), and record it in the report as a known
difference instead of leaving the page claim unconditional.

### M4 (medium) Stale docs still describe `RgxModelBuilder` as the root component

- `README.md:211-216` and `workdocs/5-HowToUse.md:169-171`: "The builders ship in the root
  package (`src/lib/model-builder/`). They are unrelated to `RgxModelBuilder`, the model-builder
  UI component that is also part of the root surface ..." and `README.md:817-818` /
  `workdocs/5-HowToUse.md:773-774` repeat it. Those paragraphs are false after `2c5b8bf`; the
  commit added the `./builders` bullet to both files but left them.
- `skills/decaf-react-ui/INDEX.md:75` and `skills/decaf-react-ui/components/model-builder.md:28`
  still document `RgxModelBuilder` at `src/lib/components/model-builder/RgxModelBuilder.tsx`
  (deleted); `workdocs/ai/skills/decaf-react/references/library-gaps.md:31` still says
  "No `/builders` subpath entry"; `components.md:48`, `decaf-react/SKILL.md:141`,
  `decaf-react-providers/SKILL.md:64` and `decaf-react-component/SKILL.md:217` still name
  `RgxModelBuilder` and "72 default tags" (now 71). Skills writer owns `skills/` and
  `workdocs/ai/skills`, so lane C cannot edit them, but the report should raise the ticket; the
  lane-owned workdocs sources and the regenerated `README.md` must be fixed here.

### L1 (low) Report and ported-spec hygiene

- `REPORT-lane-c.md` RUN2 gate row for `npm run test:all` literally reads `TESTALL_RESULT`; the
  gate result is missing from the report.
- RUN2 says the skipped ascii-kit cases are documented in `src/ascii/parity/SKIPPED.md`; that file
  exists only in `../for-angular`, not in for-react, and several ported spec skip reasons still
  name `DcfAsciiComponent` / the Angular runner (`tests/unit/ascii-kit/kit/index.spec.ts`,
  `image.spec.ts`).
- `06449d3` also carries an undescribed `demo/App.tsx` `withPageShell` change (skip wrapping
  routes whose `resolve.modelName` is a function) that has nothing to do with ascii; attribute or
  document it.

### N (note) Gates at review time

- `npx tsc --noEmit -p tsconfig.json` exit 0; `-p tsconfig.demo.json` exit 0.
- `npm run lint` exit 1 only on `skills/decaf-react-ui/scripts/build.mjs` (`sourceFile` unused,
  skills writer); scoped lint of every lane C path reports 0 issues.
- `npm run test:all`: 358/359 suites, 4178/4206 tests (26 skipped). The only failing suite is
  `tests/unit/demo-shell.spec.tsx` (2 tests: gantt menu label/icon and a read of the removed
  `demo/pages/GanttPage.tsx`), caused by lane B's in-progress gantt model route on disk, not lane
  C.
- `tests/unit/ascii-kit`: 16 suites, 496 passed, 26 skipped. `tests/unit/components/ascii.spec.tsx`,
  `tests/unit/terminal-entry.spec.tsx`, `tests/unit/builders/model-builder.spec.tsx`,
  `lib-close`, `surface` and `docs-consistency` pass.
- `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` still reports
  only the pre-existing "owned by 0 rows" set (dialog, skeleton, `src/ascii*`); `npm run
  test:circular` clean. `npm run build:prod` / `test:lib` were not re-run in this review.

## Verdict

`CHANGES REQUESTED` — the ascii port, the model builder component and the dark-story/terminal
fixes are visually and functionally sound and their themes/catalogs match for-angular, but the
lane breaks the root public API (`RgxModelBuilder` export and default registration) while the
roadmap still records the opposite decision (H1), the kanban/scrum/storyboard demo pages are not
ported to the Angular model route and the report claims they match (M1), the ascii route leaves
the Angular path undocumented (M2), the model builder Build button differs on screen (M3), the
lane-owned docs still describe the removed component (M4), and the report carries an unfilled
gate placeholder (L1). Fix or explicitly document with owner approval, then re-run the gates.

STATUS: DONE

## Round 2 — re-review of RUN3 fixes

Date: 2026-12-31
Fixes re-reviewed: `REPORT-lane-c.md` RUN3 section and the working-tree changes it lists
(`2c5b8bf` is still the last lane C code commit; the RUN3 fixes are present in the working tree
and the shared index, not yet in a commit).

### How verified

- Source read and diffed against `2c5b8bf` / pre-removal `2c5b8bf^`: restored
  `src/lib/components/model-builder/RgxModelBuilder.tsx` (byte-identical to the pre-removal file
  plus the `@deprecated` JSDoc), root export in `src/lib/components/index.ts`,
  `register-defaults.ts` registration (`72` tags in `lib-close`), `scripts/test-lib.mjs`
  `requiredRootExports`, `tests/unit/surface.spec.ts`, `tests/unit/rgx-model-builder.spec.tsx`,
  `src/builders/register-builders.ts` (`{ kind: "display", override: true }`,
  `RgxComponentRegistry.registerStrict` replaces the legacy default registration and stays
  idempotent for the same component), `src/builders/model/DecafModelBuilder.tsx` build button
  (`className="self-start"`, no `expand="block"`).
- Roadmap/POLICY and docs: `roadmap.md` R18 row is `partial - owner reversed for model builder
  (RUN2); dashboard blocked on gridstack owner decision`, the out-of-program paragraph records the
  RUN2 reversal for the model builder only and keeps the dashboard deferred;
  `docs-consistency.spec.ts` asserts the new text; `workdocs/5-HowToUse.md` and the regenerated
  `README.md` describe `./builders` and the deprecated root `RgxModelBuilder`;
  `src/builders/README.md` and `model/README.md` updated (M3 gotcha included).
- Demo: `demo/App.tsx` and `demo/AppRoutes.ts` back to `features/ascii`, `demo-shell` assertions
  updated. Live on 8111: `/features/ascii` loads the ASCII art page (title `Arte ASCII`, canvas
  and sections render) and the menu highlights the entry; `/model-builder` Build button is now
  content width (`x=322 y=753 178.06x36` with the pt label `Construir Modelo`; Angular's
  `Build Model` is `140.7x36` — same content-width behavior, label length differs), matching the
  Angular box model.
- Tickets exist: `TICKET-31-12-2026-02` (kanban/scrum/storyboard model routes) and
  `TICKET-31-12-2026-03` (skills docs), both with findings, starting point and closing rule.
  Coverage rows for kanban/scrum/storyboard now say `route parity deferred —
  TICKET-31-12-2026-02`; the ascii row and RUN2 report were corrected; the `TESTALL_RESULT`
  placeholder is gone; `src/ascii/parity/SKIPPED.md` added for for-react/Jest/`DecafAscii`; skip
  comments in `tests/unit/ascii-kit/kit/{index,image}.spec.ts` rewritten; the `06449d3`
  `withPageShell` change is documented in the report.
- Gates re-run in this review: `npx tsc --noEmit -p tsconfig.json` 0 and
  `-p tsconfig.demo.json` 0; scoped eslint of lane C paths 0, full `npm run lint` fails only on
  `skills/decaf-react-ui/scripts/build.mjs` (skills writer, TICKET-03); targeted Jest
  (model-builder, rgx-model-builder, lib-close, surface, rendering, components, docs-consistency,
  demo-shell, ascii, terminal-entry) all pass; `npm run build:prod` exit 0; `npm run test:lib`
  exit 0 (19 esm, 18 cjs, 74 targets, root baseline surface PASS); `npm run test:circular` clean;
  `npm run test:all` 360/361 suites pass, 4193/4220 tests, 26 skipped — the only failure is
  `tests/unit/components/radio.spec.tsx` ("renders the single radio branch with checked and
  change semantics"), reproduced from lane B's `6386bea` `useRgxField` value effect, untouched by
  lane C.

### Findings resolved

- **H1 fixed**: `RgxModelBuilder` is exported from the root again and default-registered
  (`ngx-decaf-model-builder`), the surface/test-lib guards are restored, `registerBuilderComponents()`
  overrides that default tag with `DecafModelBuilder`, the roadmap/docs-consistency record the
  owner reversal for the model builder only, and README/5-HowToUse describe both surfaces. No
  public API break remains.
- **M1 deferred with ticket**: `TICKET-31-12-2026-02` opened and the three coverage rows corrected
  to `route parity deferred`. Accepted as the documented deferral the Round 1 fix allowed; the
  on-screen gap itself stays open until the ticket is done.
- **M2 fixed**: ascii route and menu entry are `features/ascii` again (verified live).
- **M3 fixed**: Build button rendered at content width through `self-start`; verified on 8111
  and documented in the component README.
- **M4 fixed (lane-owned)**: README/5-HowToUse/builders README updated; skills writer scope moved
  to `TICKET-31-12-2026-03`.
- **L1 fixed**: report placeholder replaced, `SKIPPED.md` added, skip comments fixed,
  `withPageShell` change documented.

### Remaining / accepted

- RUN3 fixes are not committed yet: the shared index/worktree holds them and the shared index is
  stale against HEAD (`D src/builders/*`, `D tests/unit/ascii-kit/*` plus untracked copies).
  Commit the lane C paths by explicit path (private index) before closing; do not sweep the
  other lanes' unstaged `DecafSection`/`grid.scss`/skills edits.
- `registerBuilderComponents()` now uses `override: true`, so calling it after a host has
  registered its own `ngx-decaf-model-builder` component will replace it; boot order
  (`registerDefaultComponents()` -> `registerBuilderComponents()` -> host overrides) is the
  intended sequence. Note only, matches the compatibility requirement.
- The `tests/unit/components/radio.spec.tsx` regression from lane B `6386bea` lacks an owner
  ticket in `workdocs/ai/artifacts/` (governance requires one); outside lane C files, reported
  for its owner.
- Dashboard builder remains blocked on the owner `gridstack` decision (not a finding, as before).

## Verdict (Round 2)

`APPROVED` — every Round 1 finding is fixed or accepted as a documented deferral with an owner
ticket; the public API is restored, the ascii route and Build button match Angular on screen, the
gates are green for lane C (the only failing suite is lane B's radio regression), and the RUN3
fixes are ready to commit.

ROUND2: DONE
