# HANDOFF-31-12-2026-01 — Demo CSS parity with for-angular

Date: 2026-12-31
Branch: `DECAF-895_newForReact`
HEAD: `ddbcf4` (`DECAF-895: test(docs): resolve the archived R33 spec folder`)

## State

- Program rows R13–R33 are DONE, reviewed APPROVED, committed (`e199c17`, `1300020`, `ddbcf4`).
- Current follow-up: for-react demo must reach CSS parity with today's for-angular demo (`../for-angular` HEAD `8f89cebb`, read-only; reference app running by owner at `http://localhost:8110`).
- Owner drives the CSS base parity in another session. This session stopped; no subagents running; our vite dev server on 5173 was stopped. Do NOT kill owner's 8110 Angular server or the for-angular storybook on 6007 (not ours).
- Spec: `workdocs/ai/specs/features/demo-parity/` (plan.md S1–S4 / 30 ACs / 31 checks, REPORT.md, IMPLEMENTER-PROMPT.md, REVIEWER-PROMPT.md, evidence/). Owner scoped current work to CSS base only (no page parity / no browser validation by delegate).

## Uncommitted working tree (345 entries; not committed yet)

Piece 1 parity work (implementer `ab3a6902098e8c2a1`, evidence `demo-parity/evidence/PIECE1.md`):
- `demo/main.tsx` CSS order tailwind-first; `demo/theme.css` (partial port), `demo/styles.css` library imports + legacy cleanup, `demo/components/PageShell.tsx` (IonContent + DecafContainer + DecafCard), `demo/App.tsx` ShellModel defaults + page wrapper, `demo/pages/LoginPage.tsx` reference login frame, removed nested cards in Crud/ModelBuilder/Model/ListModel/Components pages, `index.html` reference metadata/favicons, `public/assets/icon/favicon.{svg,png}`, `public/assets/images/decaf-logo-icon.svg`.
- Fix `/steps-form` white screen: `src/lib/components/fieldset/DecafFieldset.tsx` (`activeDefinition` copies `childOf`/`page`/`pages` from owning node) + `tests/unit/components/fieldset-wizard.spec.tsx`.
- React menu geometry: `src/lib/components/imenu/imenu.css` (240px desktop, 48px rail, 288px mobile drawer), `src/lib/components/structure/shell/shell.css` (no-hover margin-left 0), `src/assets/theme/variables.scss` + `src/assets/theme/overrides/ionic.css` synced to reference, `tests/unit/demo-shell.spec.tsx` updated, `tests/unit/docs-consistency.spec.ts` allows active `demo-parity` feature.

CSS base stack (owner session, in progress when handoff written):
- New mirrored reference files: `src/assets/main.scss`, `src/assets/main.no-core.scss`, `src/global.scss`, `src/app.scss`, `src/assets/theme/utils/*.scss` (a11y, builder-dashboard, flex, grid, math-keyboard, tooltip, visibility, width), `src/assets/theme/overrides/apexcharts.scss`, compiled `demo/theme-stack/` output, `demo/components/AppMenuFooter.tsx`, `demo/models/BaseModel.ts`, `src/lib/components/crud-form/crud-form.css`, `tests/playwright/demo-layout.spec.ts`, `src/tailwind.css` modifications.

Theme-stack scripts (delegate `af433f39d37dae918`, evidence `demo-parity/evidence/SCRIPTS.md`):
- `scripts/theme-stack-manifest.mjs` (16 verbatim for-angular sources + 2 adapted + 6 sass compile targets), `scripts/sync-theme-stack.mjs`, `scripts/build-theme-stack.mjs`, `scripts/check-theme-stack.mjs`.
- `package.json` scripts added: `sync:theme-stack`, `build:theme-stack`, `check:theme-stack` (no new deps; `sass` already present). `check:theme-drift`, `build:lib-css`, `build:prod`, `bundle-styles` unchanged.
- Commands: `npm run sync:theme-stack`, `npm run build:theme-stack`, `npm run check:theme-stack`. Flags: `--source`, `--target`, `--out`, `--check`, `--dry-run`.

## Known open items

- `tailwind-foundation` unit test failed 1 assertion expecting `@source not ...` globs in `src/tailwind.css`, which the owner CSS session changed to reference globs. Reconcile test vs reference `src/tailwind.css` before commit.
- `demand: check-theme-stack` vs `check:theme-drift` kept separate (theme-drift spec temp trees only have the 4 original files).
- Untracked prompt/screenshot files under `workdocs/ai/specs/.history/**` and `.claude/`, `.agents/` stay out of commits.
- Deferred/out of scope: porting the ~57 reference demo pages (Features/Builders/Demos, graph, diagrams, workflows, access, etc.) and missing camera/scanner/terminal demo routes; owner dependency debt lockfile refresh (`npm run do-install` online) for `@zxing/*`, `@xterm/*`, removed `ai`/`@ai-sdk/react`/`zustand`/`zod`.

## Next steps

1. Finish CSS base parity with owner's session: compiled stack in reference order (main -> tailwind -> app -> variables -> ionic), legacy `demo/styles.css` conflicts removed, computed parity vs `http://localhost:8110`.
2. Run gates: `npm run lint`, `npx tsc --noEmit -p tsconfig.json`, `npx tsc --noEmit -p tsconfig.demo.json`, `npm run test:all`, `npm run build:demo`, `npm run check:theme-drift`, `npm run check:theme-stack`, `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`. Fix `tailwind-foundation` test if needed.
3. Commit parity work with explicit paths, format `DECAF-895: <type>(<scope>): <summary>`, NO attribution/co-author lines. Only after owner approves parity.
4. If page parity ever resumes: piece 2 scope in `prompts/for-react-parity-piece2.md` and `demo-parity/plan.md` S2/S4.
