# Report: CSS parity — Scrum page (and route sweep)

Date: 2027-01-01
Branch: `DECAF-895_newForReact`
Prompt: ai-memory `prompts/react-css-parity-scrum-20270101.md` (page_id
`01a2d195-bc95-72c9-b048-6158a6907ddb`, not truncated).
Servers: React demo reused on 8111 (never stopped); Angular demo started with `npm start` on 8110
and stopped at the end (`src/environments/environment.ts` restored).
Reference: `../for-angular` (read-only). No push, no install.

## 1. Owner report

> "tô na página do Scrum aqui. Já tô vendo que tá diferente. O botão tá meio fodido. Ainda tem CSS
> que não tá batendo. Ou não tá compilado direito isso, ou tem CSS a mais que não deveria, tem algo
> mal."

## 2. Root cause

Tailwind compilation was **not** the problem: every utility used by the model routes is generated
in the theme stack (probe-confirmed). The mismatch came from four real causes:

1. **Legacy hand-written pages instead of model/handler routes.** `/scrum`, `/kanban`,
   `/storyboard` and `/steps-form` rendered React-only page components (`demo/pages/*Page.tsx`) with
   raw HTML controls and React-only styling, while Angular serves the same pages through
   `@uipage` model routes with Decaf components and handlers (open
   `TICKET-31-12-2026-02`). The Reset button differences (size, outline fill, colours, hover/focus)
   came from that: Angular renders `ngx-decaf-button` through the model route.
2. **Extra demo CSS `demo/styles.css` (1441 lines).** It carried leftover blocks for already-ported
   routes (`.scrum-page`, `.kanban-page`, `.storyboard-page`, `.charts-page`, `.code-editor-page`,
   `.barcode-page`, `.math-page`, `.cron-page`, `.calendar-page`, `.dcf-storyboard-tutorial`) that
   Angular does not have, and referenced tokens that do not exist in the theme
   (`--dcf-color-text`, `--dcf-border-radius`, `--dcf-border-radius-small`,
   `--dcf-tutorial-z-index`) with light-only hex fallbacks (`var(--dcf-color-text, #1f2933)`).
   In dark mode that put dark text on the dark palette (invisible headings / Reset button text).
3. **Duplicated tutorial CSS.** `.dcf-storyboard-tutorial*` rules in `demo/styles.css` duplicated
   the component theme (`src/storyboard/.../theme.ts`), adding styles Angular does not load.
4. **Prebuilt theme stack + missing `<base href="/">`.** The demo imports the prebuilt
   `src/assets/theme-stack.css`, so new utility classes need `npm run build:theme-stack` (done). The
   React `index.html` lacked Angular's `<base href="/" />`, breaking relative `assets/...`
   sprite/logo URLs on nested routes (`/features/ascii`).

## 3. Files changed

Demo routes and models (ports of the Angular models/handlers):

- `demo/models/ScrumPageModel.ts`, `demo/handlers/ScrumHandler.ts` (new)
- `demo/models/KanbanPageModel.ts`, `demo/handlers/KanbanHandler.ts` (new)
- `demo/models/StoryboardPageModel.ts`, `demo/handlers/StoryboardHandler.ts` (new)
- `demo/components/StoryboardDemo.tsx` (new; React counterpart of `app-storyboard-demo`, theme
  strings copied verbatim)
- `demo/AppRoutes.ts` — scrum/kanban/storyboard/steps-form now `model:` routes with `isCrud: false`
- `demo/main.tsx` — registers scrum, kanban, storyboard components and `app-storyboard-demo`
- deleted `demo/pages/ScrumPage.tsx`, `KanbanPage.tsx`, `StoryboardPage.tsx`, `StepsFormPage.tsx`
- `demo/styles.css` — pruned 151 legacy rule lines for the ported/duplicated selectors; no
  undefined `--dcf-*` tokens remain
- `index.html` — added `<base href="/" />` after charset
- `demo/theme-stack/tailwind.css`, `src/assets/theme-stack.css` — regenerated theme stack

Library fixes found by the port (Angular parity):

- `src/lib/components/searchbar/DecafSearchbar.tsx` — exposes its imperative handle on the engine
  node `api` (`node.expose`) so handler-driven hosts can clear/search; README updated
- `src/scrum/components/scrum-backlog/DecafScrumBacklog.tsx` — supplied `label`/`columnTitle` and
  message keys are translated like Angular (`translate(value || default)`); README updated
- `src/scrum/components/scrum-sprint-board/DecafScrumSprintBoard.tsx` — same translation parity;
  README updated

Tests:

- `tests/unit/demo-css-parity.spec.ts` (new) — **root-cause guard**: fails if `demo/styles.css`
  uses an undefined `--dcf-*` token or a hex fallback, if a legacy route selector returns, if the
  scrum/kanban/storyboard routes stop being model routes, or if the model/handler files or
  component registrations disappear
- `tests/integration/model-demo-routes.spec.tsx` (new) — renders the three page models through
  `DecafRenderer`: outline Reset button classes, counts (cards/checkboxes/radios/kanban cards), aria
  labels, read-only/error/loading toggles, reset flows, storyboard start/next/abort
- `tests/unit/demo-shell.spec.tsx`, `tests/unit/agent-removal.spec.ts`,
  `tests/unit/components/searchbar.spec.tsx`,
  `tests/unit/components/scrum-backlog.spec.tsx`,
  `tests/unit/components/scrum-sprint-board.spec.tsx` — assertions updated/added
- Playwright specs rewritten to the model-route DOM and behaviours:
  `tests/playwright/{scrum,kanban,storyboard}-helpers.ts`, `scrum-board`, `scrum-a11y`,
  `kanban-board`, `kanban-keyboard`, `kanban-a11y`, `storyboard-tour`, `storyboard-blocking`,
  `storyboard-completion`, `storyboard-placement`, `storyboard-labels-i18n`, `storyboard-a11y`,
  `demo-layout` (title selector widened for model routes; mobile menu close waits for `show-menu`)

Ticket closed: `TICKET-31-12-2026-02` moved to `workdocs/ai/artifacts/.history/`;
`REPORT-lane-c.md` rows updated.

## 4. Routes compared (React 8111 vs Angular 8110)

Method: side-by-side screenshots (light/dark, 1280/375) saved under
`workdocs/ai/specs/angular-parity/evidence/` (untracked), plus computed-style probes of buttons
(base/hover/focus), section geometry, horizontal overflow and interaction flows.

| Route | Result |
| --- | --- |
| `/scrum` vs `/features/scrum` | Parity. Section frames, 4 cards, 3 checkboxes, 3 radios, badge position (`x=1047` both), Reset button geometry/classes (`border-primary-500`/`text-primary-500`), hover token colour same value, focus ring box-shadow identical. Dark mode now matches (Reset purple, headings visible). Overflow none at 375 and 1280 both apps. Light + dark screenshots: `evidence/scrum-{react,angular}-{light,dark}-{1280,375}.png` |
| `/kanban` vs `/features/kanban` | Parity. Pixel-identical geometry light 1280; radios, searchbar, badge, reset flows equal; overflow none at 375/1280 light/dark; focus ring identical. Screenshots: `evidence/kanban-*` |
| `/storyboard` vs `/features/storyboard` | Parity except a 4 px cumulative grid-row height offset (React root 392 px vs Angular 396 px). Intro, controls (Start enabled, others disabled), name field, Confirm button, `app-storyboard-demo` status lines and the 4-step soft-spotlight tour (start/next/prev/name/confirm/finish/abort) behave identically. Overflow none at 375/1280 light/dark. Screenshots: `evidence/storyboard-*` |
| `/steps-form` vs Angular steps form | Ported to the model route (was legacy hand-written page). Covered by `demo-shell` + Playwright layout run |
| `/features/ascii` | Nested route assets (sprite/logo) now load with `<base href="/">` |
| Other demo routes | Sweep for the same class of defect (undefined tokens, hex fallbacks, duplicated component CSS): none left in `demo/styles.css`. Remaining legacy React-only pages (crud/fieldset/model/list-model/components/model-builder/ascii/login/dashboard) are pre-existing out-of-scope deviations already tracked in the lane reports |

Remaining known differences (documented, not bugs to fix here):

- Angular sprint-selector clear leaves the placeholder and emits no badge event; React emits
  `sprintSelected: none` and the selector re-displays the kept sprint (handler keeps the last sprint
  per the Angular reference).
- Storyboard scenario id is `for-react-feature-page-tour` (Angular `for-angular-feature-page-tour`);
  scenario labels localize at mount (language switch needs reload — same as Angular).
- Kanban/storyboard light-375 button probe reported `btnParity false` only because browsers
  serialize the same colour in different spaces (`oklch(...)` vs `oklab(...)`/`lab(...)`); the
  computed colour values are equivalent.
- Kanban model route does not commit drag moves into items (Angular handler behaviour).

## 5. Gates

| Command | Result |
| --- | --- |
| `npm run lint` | pass, 0 errors 0 warnings |
| `npx tsc --noEmit -p tsconfig.json` + `npm run typecheck` | pass |
| `npm run test:all` | pass — 369 suites, 4295 tests passed, 26 skipped (pre-existing skips) |
| `npm run build:prod && npm run test:lib` | pass — `test:lib OK — 19 esm, 18 cjs and 74 declared targets verified` |
| `npm run test:circular` | pass — no circular dependency |
| `npm run check:theme-stack` | pass — all ok |
| `npx playwright test` | pass — 83 passed |
| `npx playwright test tests/playwright/demo-layout.spec.ts --repeat-each=2` | pass — 26 passed |
| `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | pre-existing red 306 (ticketed: `TICKET-01-01-2027-01-check-program-mjs-baseline-unowned-files.md`); not touched |

STATUS: DONE
