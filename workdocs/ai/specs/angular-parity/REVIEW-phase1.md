# Review: for-react parity Phase 1 (CSS and theme)

Date: 2026-12-31
Reviewer: independent review, read-only on sources
Range: `dddbcf4..d8aa045` on `DECAF-895_newForReact`
- `861d550` — baseline commit of another session's pending work (checked only for secrets, screenshots,
  skill folders and clearly broken content)
- `1c4cd27` — Phase 1 changes, reviewed against `plan.md` Phase 1 and `REPORT-phase1.md`
- `d8aa045` — `public/assets/icon/favicon.png` (valid 181x180 RGBA PNG, demo asset, not a screenshot)

Skills applied: `code-reviewer` (universal + TypeScript rules), `decaf-react-component` rules from
the repo, owner rules from the task prompt.

## Verification run (HEAD `d8aa045`, clean tree)

| Check | Result |
| --- | --- |
| `npm run lint` | 2 errors (`CategoryModel.ts`, `demo-layout.spec.ts`) — see finding L3 |
| `npx tsc --noEmit -p tsconfig.json` | pass |
| `npx tsc --noEmit -p tsconfig.demo.json` | pass |
| `npm run test:all` | 331/333 suites, 3550/3552 tests. Failures: `form-elements-pickers-theme-parity.spec.ts` (confirmed pre-existing, see below) and `list.spec.tsx:779` (timing flake, passes alone; see N2) |
| `npm run build:prod` | pass; working tree stays clean |
| `npm run test:lib` | pass — 15 esm, 14 cjs, 58 targets, "root styles.css carries compiled theme" |
| `npm run test:circular` | pass |
| `npm run check:theme-stack` | exit 0, all sources `ok` (including `utils/animation.scss`) |
| `npm run check:theme-drift` | exit 0 |
| `node scripts/build-theme-stack.mjs --check` | **exit 1: `STALE src/assets/theme-stack.css`** — see finding H1 |
| Committed `src/assets/theme-stack.css` vs fresh compile | byte-identical (581,647 bytes) once headers are normalized to `demo/theme-stack/*.css` |

## Findings

### H1 (high) `build-theme-stack.mjs`: stack headers depend on the compile directory

`scripts/build-theme-stack.mjs:72-76` (`filePart`) writes `path.relative(ROOT, path.join(fromDir, output))`
into the `/* ... */` part headers, and `assembleStack(targetDir)` is called with the temp directory in
`--check` mode (`:107-108`, `:175`). Proof, run at clean HEAD:

```
$ node scripts/build-theme-stack.mjs --check
ok demo/theme-stack/main.css
... (7 targets ok)
STALE src/assets/theme-stack.css
[build-theme-stack] stale style output: src/assets/theme-stack.css; run `npm run build:theme-stack`
(exit 1)
```

The committed file carries `/* demo/theme-stack/main.css */` (`src/assets/theme-stack.css:3`); the check
mode generates `/* ../../../../../../../tmp/dcf-theme-stack-XXXX/main.css */`. `--check` can therefore
never pass, so the drift guard of the committed 582 KB artifact is non-functional.

Same root cause corrupts the committed file under `--out`: `:182-186` writes the combined stack to
`STACK_OUTPUT` (`src/assets/theme-stack.css`) from `targetDir` regardless of `--out`. Running
`node scripts/build-theme-stack.mjs --out /tmp/<dir>` on a clean tree rewrote
`src/assets/theme-stack.css` with `/* ../../../../../../../tmp/<dir>/main.css */` headers (each
part header now points at the caller's temp folder). The file was restored with `git checkout`; the
tree is clean.

Fix: build the stack from the stable target names, not `fromDir` — e.g. emit
`/* demo/theme-stack/<output> */` (a manifest constant for the committed layout) in both modes, and in
`--out` mode either skip writing `STACK_OUTPUT` or resolve its headers against `outDir`'s committed
name. Add a unit test that runs `--check` against a fresh temp compile and expects exit 0.

### M1 (medium) Phase 1 "Done when" criteria are not met, but the report marks the phase done

`plan.md` Phase 1 "Done when" requires:

1. `check:theme-stack` and `check:theme-drift` exit 0 — met (verified).
2. "A Playwright spec loads the same page on both apps and compares computed font, colour, padding,
   border, radius and geometry ... in light and dark, at 1440px and 375px" — **no such spec exists**.
   `git show --stat 1c4cd27 -- tests/playwright` is empty, and `tests/playwright/` contains no spec
   that drives both apps (no `8110` / `for-angular` reference).
3. "Storybook and a consumer of `lib/styles.css` show the same values for button, field and menu" —
   the report itself states Storybook rendering, a `lib/styles.css` consumer and 375px were "not
   verified visually" and "covered by code/tests only".

The report is transparent about the gaps, but every row is marked `done` and `STATUS: DONE`. Either
the two missing proofs are delivered (Playwright cross-app computed-style spec + Storybook/lib
consumer check), or the phase is reported as partial with an owner ticket and the plan's Done-when
updated. Code/tests only do not satisfy the written acceptance condition.

### M2 (medium) C2 stack omits `flatpickr.min.css` loaded by the Angular reference

`../for-angular/angular.json:83` loads `node_modules/flatpickr/dist/flatpickr.min.css` between
`tailwind.css` and `app.scss`. for-react depends on `flatpickr` (`package.json:374`) and
`DecafDatePicker.tsx` / `DecafTimePicker.tsx` import it at runtime, yet the stack
(`scripts/theme-stack-manifest.mjs:101-127`, `STACK_GLOBAL_OUTPUTS`) contains no flatpickr CSS
(`src/assets/theme-stack.css` has only the `.flatpickr-wrapper` rule from `react.scss`; no
`node_modules/flatpickr` part). Result: the demo and `lib/styles.css` consumers render an unstyled
flatpickr popup while Angular styles it. The report lists the `gridstack` and `graph-theme.scss`
omissions but is silent about flatpickr. Add the flatpickr stylesheet to the stack in reference order
(or record the omission explicitly under "Differences from the source").

### M3 (medium) The two lint errors are new in the review range, not pre-existing to it

`npm run lint` reports exactly the two errors named by the report, but both were introduced by the
baseline commit `861d550`, inside `dddbcf4..HEAD`:

- `demo/models/CategoryModel.ts:10` — unused `Model`: at `dddbcf4` the class was `extends Model`;
  `861d550` switched it to `extends AppBaseModel` and kept the import.
- `tests/playwright/demo-layout.spec.ts:306` — unused `cardStyle`; the file is new in `861d550`
  (`git show --stat 861d550 -- tests/playwright/demo-layout.spec.ts` → 473 insertions).

"Pre-existing in the baseline tree" is accurate only relative to `1c4cd27`. Relative to `dddbcf4`,
the range this review covers, they are new. Per the workspace root `AGENTS.md` governance, baseline
failures must be owned and fixed, not carried: fix both (one-line each) or open/point to the owner
ticket before the branch moves on.

### L1 (low) Stale and malformed layout docs after C10/C2

The report says "docs updated", but:

- `src/lib/components/layout/col/README.md:10-11` still points to the deleted
  `src/lib/components/layout/width.css` and `src/lib/components/layout/visibility.css`.
- `src/lib/components/layout/flex/README.md:10-12` and
  `src/lib/components/layout/grid/README.md:10-12` contain a broken sentence with a duplicated
  fragment and an unmatched closing parenthesis/backtick:
  the sentence ends with a duplicated fragment: ``... under `src/assets/theme/utils/flex.scss`\n(compiled into the shared theme stack)\n`src/assets/theme/utils/flex.scss`).``

### L2 (low) Temp Tailwind copy written inside `src/` is not ignored

`scripts/build-theme-stack.mjs:152-164` writes `src/.theme-stack-tailwind.tmp.css`, removed in
`finally`, but `.gitignore` has no entry for it. A killed/interrupted build leaves an untracked file
in `src/`. Add the pattern to `.gitignore` (or write the temp copy under `os.tmpdir()` with absolute
`@source` globs).

### L3 (low) Storybook dark-scheme boot race (nit, unverified in a browser)

`.storybook/preview.ts:20` calls `provideDecafDarkMode()` at module load; `initTheme` asynchronously
reads storage and applies the scheme (`RgxMediaService.ts:223-246`), while the preview decorator
(`.storybook/preview.ts:40-48`) independently writes `localStorage` and toggles `dcf-palette-dark`
on every story. Both mutate the same document state with no ordering guarantee. Not reproduced
visually (Storybook was not run in this review); route the toolbar through
`defaultMediaService.setColorScheme(...)` or defer the decorator toggle until after hydration.

### N1 (nit) `overrides/react.scss` storyboard rule matches no React DOM

`src/assets/theme/overrides/react.scss:43` keys on `.dcf-storyboard-model-controls` and
`.dcf-grid-collapse`; no React component renders `.dcf-storyboard-model-controls` (grep over
`src/`, `demo/` finds only `src/app.scss` and the override). Harmless dead rule; keep if the
storyboard host is coming, otherwise drop the line.

### N2 (nit) `list.spec.tsx` timing flake under full-suite load

`tests/unit/components/list.spec.tsx:779` (`waitFor(..., { timeout: 2000 })`) failed once during the
full `test:all` run and passes in isolation. Not caused by this change; worth a wider timeout.

## Claims checked

- **Picker theme-parity failure predates the change — CONFIRMED.** Re-ran
  `tests/unit/components/form-elements-pickers-theme-parity.spec.ts`: fails because the reference
  `../for-angular` `folder-input/theme.ts` (now at `74649d34`) no longer puts `skeletonIcon` /
  `skeletonBar` in the theme object literal (they remain only as `@deprecated` optional type fields).
  Neither the spec nor `src/lib/components/form-elements/folder-input/theme.ts` was touched in
  `dddbcf4..HEAD` (`git log --oneline dddbcf4..HEAD -- <both>` is empty). The drift is external
  (the Angular working tree moved since the plan's pinned `2692c11d`).
- **Lint: 2 errors, both in `CategoryModel.ts` / `demo-layout.spec.ts` — CONFIRMED**, with the range
  caveat in M3.
- **Dark-mode boot matches Angular — CONFIRMED.** `provideDecafDarkMode` in
  `src/lib/engine/providers.tsx:138-143` mirrors `../for-angular/src/lib/shared/providers.ts:207-213`
  (`allowDarkMode`, `has-dark-mode`, `initTheme(defaultScheme)`), and both demo and Storybook boot it.
- **C1 icon size — CONFIRMED.** `DecafIcon.tsx:70-78` forwards non-numeric CSS lengths; `1em` and
  unknown words pass through, blank falls back to 24; 8 non-story `size="1em"` call sites exist;
  unit test covers all cases.
- **C4 form-field width hooks — CONFIRMED.** All 10 `dcf-*-component` hook classes from
  `react.scss:19-31` exist in `Decaf*` components and are applied on the root element (including the
  readonly branches); `dcf-multi-input-component` comes from `multiInputTheme.component`.
- **C10 deletions — CONFIRMED.** No code imports the deleted `layout/{flex,grid,width,visibility}.css`;
  only the stale README in L1 mentions them.
- **Owner rules — CONFIRMED.** No `ngx-decaf-*` CSS class remains in React components (`ngx-decaf-menu`
  → `dcf-menu`, header/shell hooks moved to `dcf-header` / `dcf-shell-pane`); remaining `ngx-decaf-*`
  strings in `src/lib` are model/route tags and comments; no skill folder, screenshot, `.playwright-mcp`
  output or secret in any of the three commits; no `@decaf-ts/ui-decorators` code copied; commit
  messages carry no co-author or tool attribution.
- **Baseline `861d550`** — no secrets, no screenshots, no skill folders. It commits relative symlinks
  `.artifacts -> workdocs/ai/artifacts` and `.specs -> workdocs/ai/specs`, plus generated
  `graphify-out/` and `workdocs/ai/project/system-map/architecture.html` (17k lines); unusual but
  not forbidden by the review scope. The only "broken content" it introduces is the two lint errors
  (M3).

## Flagged decisions

| Decision | Verdict |
| --- | --- |
| One compiled stack shared by demo, Storybook and `lib/styles.css` | **Accept.** The order matches `angular.json` (minus the omissions in M2), the committed artifact is reproducible byte-for-byte, and `build:prod` keeps the tree clean. Cost: 582 KB generated file committed alongside the per-target `demo/theme-stack/*.css` (duplicated storage), and its drift protection is broken until H1 is fixed. |
| Tailwind `source(none)` injected into a temp copy | **Accept** the technique (mirror stays byte-identical, `check:theme-stack` passes); fix the untracked temp file (L2). |
| `dcf-*-component`, `dcf-col`, `dcf-empty-state` hook classes in JSX only | **Accept.** Keeps theme strings byte-identical to Angular; verified every hook is present on the rendered root. |
| Deleting the duplicate layout CSS sheets | **Accept.** Utilities reach all targets through the stack; update the missed `col` README (L1). |
| Keeping the demo-only `body { background }` rule | **Accept** as a demo-only difference already recorded in the report. |

## Verdict

H1 is a tooling defect with a silent-corruption path on a documented CLI option and a permanently
failing `--check`; M1 leaves written acceptance criteria unmet; M2 and M3 are concrete parity/lint
gaps. Fix H1 and M3 (small), resolve M1/M2 with either the missing work or a recorded, owner-ticketed
deferral, and clean up L1 while in there.

CHANGES REQUESTED

STATUS: DONE

---

## Round 2

Fix commit reviewed: `b3473fd` (`DECAF-895: fix(theme): address the Phase 1 CSS and theme review`),
the only commit after `c37721c`. Scope: the findings above plus regressions.

### Verification run (HEAD `b3473fd`, clean tree)

| Check | Result |
| --- | --- |
| `npm run lint` | pass — 0 errors, 0 warnings |
| `npx tsc --noEmit -p tsconfig.json` / `-p tsconfig.demo.json` | pass |
| `npm run test:all` | 333/334 suites, 3553/3554 tests. Only failure: `form-elements-pickers-theme-parity.spec.ts` (pre-existing external reference drift, Phase 2 folder-input row; unchanged by this round) |
| `npm run build:prod` | pass; tree stays clean |
| `npm run test:lib` | pass — 15 esm, 14 cjs, 58 targets |
| `npm run test:circular` | pass |
| `npm run check:theme-stack` / `npm run check:theme-drift` | exit 0 |
| `node scripts/build-theme-stack.mjs --check` | exit 0 — all 9 entries and `src/assets/theme-stack.css` `ok` |
| `node scripts/build-theme-stack.mjs --out <tmp>` | exit 0, tree clean (stable headers, no rewrite drift) |
| `npx playwright test --config=./playwright.config.ts tests/playwright/parity-computed-styles.spec.ts` | 8 passed (6.9s), against the running for-angular on 8110 |
| `tests/unit/styling/theme-stack.spec.ts`, `storybook-config.spec.ts`, `demo-shell.spec.tsx` | 25 passed |

### Finding status

| Finding | Status | Evidence |
| --- | --- | --- |
| H1 stack headers / `--check` / `--out` | **Fixed** | `scripts/build-theme-stack.mjs:73` and `:130` emit stable `${STACK_ENTRY_DIR}/${output}` headers from the manifest (`scripts/theme-stack-manifest.mjs:134`), for global and legacy parts (`:132` fixes the `.map(filePart)` index-as-header trap). `--check` exits 0; `--out <tmp>` leaves the tree clean; new `tests/unit/styling/theme-stack.spec.ts` pins both and asserts no temp path leaks. |
| M1 Done-when proofs | **Addressed** | `tests/playwright/parity-computed-styles.spec.ts` compares both apps on `/login` and `/dashboard`, light/dark, 1440x900 and 375x812 (header, menu, menu row, icon, container, card, field, input, label, button; font, colour, background, padding, border, radius, box). 8/8 pass locally. The one residual difference (375px submit button box, React root button vs Angular `ngx-decaf-button` host) is isolated as `EXCEPTIONS = {"375 button.box"}`, asserted box-only (`y`/`height` equal, `x`/`width` differ), and owned by `workdocs/ai/artifacts/TICKET-31-12-2026-01-mobile-submit-button-box-parity-with-for.md`. Storybook and `lib/styles.css` consumer comparison stays a manual scratch probe recorded in the report (6/6 across Button, CrudField, Menu); committed coverage is the cross-app spec plus config/stack unit tests. |
| M2 flatpickr omitted | **Fixed** | `scripts/theme-stack-manifest.mjs:104` adds `node_modules/flatpickr/dist/flatpickr.min.css` with `tool: "copy"` between `tailwind.css` and `app.css` (`:122`), matching `../for-angular/angular.json:83`. `demo/theme-stack/flatpickr.css` is byte-identical to the dependency; `src/assets/theme-stack.css` contains `.flatpickr-calendar`; `demo-shell.spec.tsx` order test updated. |
| M3 lint errors | **Fixed** | Unused `Model` removed from `demo/models/CategoryModel.ts:10`; unused `cardStyle` removed from `tests/playwright/demo-layout.spec.ts:306`. `npm run lint` is clean. |
| L1 layout READMEs | **Fixed** | `col/README.md:8-11`, `flex/README.md:10-11`, `grid/README.md:10-11` point to `src/assets/theme/utils/{width,visibility,flex,grid}.scss` in the shared stack; malformed sentences repaired. |
| L2 temp Tailwind file | **Fixed** | `**/.theme-stack-tailwind.tmp.css` added to `.gitignore` and `.aiignore`; build removes the copy in `finally`; tree clean after `build:prod`. |
| L3 Storybook dark race | **Fixed** | `.storybook/preview.ts:47` now calls `defaultMediaService.setColorScheme(theme)` (persist + apply under the service's revision guard); `storybook-config.spec.ts` asserts the wiring and the absence of direct `localStorage.setItem` / `classList.toggle`. Dropping the inline `root.style.colorScheme` is safe: `color-scheme` is declared per palette in `src/assets/theme/variables.scss:118,372` and `overrides/ionic.css:47,273`, matching Angular. |
| N1 dead storyboard rule | **Fixed** | Rule and comment removed from `src/assets/theme/overrides/react.scss`; stack regenerated (diff removes the rule and the doc line). |
| N2 list flake | Not touched (nit, pre-existing); passed in the full run this round. |

### Regression check

- New `@charset "UTF-8"` stripping in `scripts/build-theme-stack.mjs:179-187` applies to Sass outputs only;
  `demo/theme-stack/{main,app,variables,ionic}.css` and the stack lose only the per-part
  `@charset` line; `--check` and `build:prod` reproduce the committed bytes.
- New `.storybook/preview-head.html` sets `globalThis.ENV` (mirrors `index.html`) so `@decaf-ts/logging`
  resolves its browser environment in Storybook dev; no effect on the demo or the library.
- New files: `tests/unit/styling/theme-stack.spec.ts` (spawns `--check`, ~2s), the Playwright spec
  (skips in CI without `FOR_ANGULAR_URL`; local skip when the reference is unreachable),
  `demo/theme-stack/flatpickr.css` (vendored copy), and the ticket. No secrets, screenshots or
  skill folders; commit message has no attribution line.
- No source behaviour changed outside the listed findings; the full suite, build, circular check,
  theme checks and the Playwright spec are green.

APPROVED

ROUND2: DONE
