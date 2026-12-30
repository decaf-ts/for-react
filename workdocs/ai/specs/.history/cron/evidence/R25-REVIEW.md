# R25 cron review

Reviewer: independent reviewer run, 2026-12-30, branch `DECAF-895_newForReact`.
Work folder: `/home/demerson/development/pdm/decaf/decaf-ts/for-react`.
Base commit: `d42839210fd30e6b0f590e90489b445699e421cd` (`HEAD == base`; the whole R25 delivery is
uncommitted in the working tree, so the row diff is `git status --porcelain` + working-tree files on
the row paths, with `git diff d428392` for tracked paths).
Reference: `../for-angular` `80bb2db4` (read-only).

Spec window read: `REPORT.md`, `plan.md`, `checks.md`, `REVIEWER-PROMPT.md`,
`evidence/{R25-COMPONENTS.md,R25-INTEGRATION.md,baseline-gates.md,reference-delta.md,PLAN.md,PROPOSALS.md}`.

Code index: `not used: no .graphify-out/ and no .codegraph/ index in the checkout; the REVIEWER-PROMPT.md code map paths were opened directly.`

## Scope check

Row paths touched (working tree, untracked or modified):

- new: `src/cron/components/cron-builder/{DecafCronBuilder.tsx,theme.ts,half-hour-step.ts,cronstrue-loader.ts,README.md,DecafCronBuilder.stories.tsx}`,
  `src/cron/components/cron-selector-field/{DecafCronSelectorField.tsx,theme.ts,README.md,DecafCronSelectorField.stories.tsx}`,
  `src/cron/register-cron.ts`, `tests/unit/components/cron-{builder.spec.tsx,builder-lazy.spec.ts,selector-field.spec.tsx,theme-parity.spec.ts}`,
  `tests/integration/cron-demo.spec.tsx`
- modified: `src/cron/public-api.ts`, `src/cron/index.ts`, `src/cron/README.md`, `demo/pages/CronPage.tsx`,
  `demo/main.tsx`, `tests/integration/cron-packaging.spec.ts`, `src/tailwind.lib.css`, `src/assets/core.css`
- deleted: `src/cron/{CronBuilder.tsx,CronSelector.tsx,CronSelectorField.tsx,cron-utils.ts,CronBuilder.css,CronSelector.css,CronSelectorField.css}`,
  `tests/unit/{cron-builder.spec.tsx,cron-selector-field.spec.tsx,cron-utils.spec.ts,cron-selector.spec.tsx}`
- spec folder: `workdocs/ai/specs/features/cron/**` (all untracked)

`demo/main.tsx` also drops imports of other rows' CSS (`crud-field`, `crud-form`, `pagination`,
`searchbar`, `calendar`, `kanban`, `scrum`, `storyboard`) — concurrent lane edits in a shared file,
not R25; the three cron CSS imports are removed. `package.json` shows no `cronstrue` declaration
change (`peerDependencies`, `peerDependenciesMeta`, `devDependencies` still `^3.43.0`).

Sensitive-data scan of the diff, `REPORT.md`, `evidence/**` and new source matched no credential,
token, key, connection string, PII or client data (only the word `token` as a class-token local
variable in the specs). No allowlist file needed.

## Landing doors

| Door | Status | Evidence at head |
| --- | --- | --- |
| 1 entry surface | OK | `src/cron/public-api.ts` exports exactly the 9 runtime names and 5 types; `src/cron/index.ts` only re-exports `./public-api.js`; old names/helpers removed (builder spec `exports the entry surface without the removed cron aliases`, packaging probes). |
| 2 builder API | OK | `DecafCronBuilderProps` in `DecafCronBuilder.tsx:62-123` carries every reference input/default plus callback props, `formControl` structural type, no ref handle, `useId`-based uid. |
| 3 selector API | OK | `DecafCronSelectorField.tsx:31-58,100-181` on `IFormFieldBaseProps` + `useRgxField`, seed only required CREATE, toggle/clear rules, `key={builderKey}` remount, `DecafFieldError` outside read-only. |
| 4 theme contract | OK | `theme.ts` x2 type-only (`as const satisfies`), 28 + 6 slots; parity spec deep-equals both maps against for-angular `80bb2db4`; the three CSS files are gone. |
| 5 lazy vendor boundary | OK | `cronstrue-loader.ts:95` is the only `import("cronstrue/i18n")`; grep over `src/cron` finds no static import; shared promise cleared on rejection (`:104-113`); `describeCronExpressions`/`describeCronSync`/`resolveCronLocale` exported. |
| 6 registration boundary | OK | `register-cron.ts:27-38` registers both tags with `kind: "field"` through `RgxRenderingEngine.registerComponent`; no import-time registration (specs assert a throw before the call). |
| 7 shipped styling source | **FAIL** | `src/tailwind.lib.css` has no `@source "./cron/**/*.{ts,tsx}";`; `src/assets/core.css` has 0 `cron` occurrences. See F1. |

Flagged decisions spot-checked against code: parallel with R16 (no `src/lib/**` edit); no ref
handle (both function components); field kind (door 6); `useRgxField` composition (selector
`:100`); `cronstrue-loader.ts` (door 5); Tailwind source (door 7 -> FAIL); demo migration
(`CronPage.tsx`, `main.tsx`); inventory/roadmap not edited; `./cron/styles.css` export kept
(`build:prod` logs `wrote lib/cron/styles.css from 0 stylesheets`); `cronstrue` framework-neutral.
Implementer-flagged items also confirmed: `normalizeEveryMinutes` exported outside `public-api.ts`,
`data-show-selector` attribute, `cronstrueLoader` spy host, `onDisplayedScheduleChange` called on
every refresh (mirrors the reference `displayedSchedule` model write).

## Checks (checks.md proofs rerun at head)

| Group | Result |
| --- | --- |
| Run builder (`tests/unit/components/cron-builder.spec.tsx`) | 35 passed / 35; 3.0 s |
| Run lazy (`tests/unit/components/cron-builder-lazy.spec.ts`) | 4 passed / 4 |
| Run field (`tests/unit/components/cron-selector-field.spec.tsx`) | 22 passed / 22 |
| Run parity (`tests/unit/components/cron-theme-parity.spec.ts`) | 1 passed / 1 |
| Run demo (`tests/integration/cron-demo.spec.tsx`, `cron-packaging.spec.ts`) | 3 + 4 passed / 7; 2.1 s |
| Run surface (surface, rendering, theme-contract, theme-parity) | 4 suites, 23 passed |
| Run s2 (5 POLICY S2 specs) | 5 suites, 45 passed |
| Run circular | exit 0, no circular dependency (1.3 s) |
| Run program | exit 0, `ok: 34 rows, 357 for-angular sources, 25 contracts` (0.7 s) |
| Run full (`npm run test:all`) | 354 suites, 3923 tests passed; 134 s |
| Run lib (`npm run build:prod && npm run test:lib`) | build exit 0 (23 s), `test:lib OK — 16 esm, 15 cjs and 62 declared targets verified` (1.3 s) |
| Run storybook (`npm run build-storybook`) | exit 0, `Storybook build completed successfully` (18 s) |
| Build demo (`npm run build:demo`) | exit 0 (22.5 s) |
| Lint (`npm run lint`) | exit 0 (8.7 s) |
| Typecheck (`npx tsc --noEmit -p tsconfig.json`) | exit 0 (6.3 s) — concurrent R21 errors from the planner's baseline are gone at head |

Proof names in checks.md match the specs verbatim except one: checks.md C20 lists
`opens the builder blank on create when not required` (`run field`), which does not exist in
`tests/unit/components/cron-selector-field.spec.tsx` (`grep -c` = 0). See F3.

C26 grep proofs at head:

```
grep -q '@source "./cron/\*\*/\*.{ts,tsx}";' src/tailwind.lib.css            -> exit 1
grep -q "Storybook visual check" workdocs/ai/specs/features/cron/REPORT.md  -> exit 1
grep -q "R13-R15 preserved" workdocs/ai/specs/features/cron/REPORT.md       -> exit 0
test ! -e tests/unit/cron-builder.spec.tsx && ... (four legacy specs)       -> exit 0
```

Legacy CSS checks: `src/cron/*.css` absent. Component folders: both carry `Decaf<Name>.tsx`,
`theme.ts`, `README.md`, `Decaf<Name>.stories.tsx`. Story sets match AC6. `src/cron/**` has no
`Ionic`, `forwardRef`, `dangerouslySetInnerHTML`. StrictMode/SSR cases pass in both component specs.
`cronstrue` only in `cronstrue-loader.ts` (dynamic import) plus comments.

## Live scenario (head)

Servers started and stopped by PID (no process left running): `vite preview --port 8111` for
`dist-demo`; `python3 -m http.server 6107` for `storybook-static`.

- Storybook (`review-head-storybook-*`): Builder `Default` at 1280 px light renders the Tailwind
  theme (preset cards grid, raw fields, result block, `At 09:00`); `DarkMode` at 1280 px dark
  renders the dark palette (`dcf-palette-dark` on `html`, dark surfaces/borders/text); Selector
  `Default` renders label `Schedule*`, open required builder, no toggle/error; `Optional` shows the
  `Enable schedule` eye button, opens blank (`-`, Copy disabled) and flips to `Close schedule`;
  `DarkMode` at 375 px renders required fields, described field (`At 14:15, on day 1 of the month`)
  and the read-only field correctly.
- Demo (`review-head-demo-*`): `/cron` renders both regions with outputs `0 9 * * *`; selector
  `Next value` updates the selector output to `1 9 * * *`; builder `Step value in minutes = 15`
  updates the builder output to `*/15 * * * *`; language switch EN -> PT re-renders the description
  as `A cada 15 minutos` and back; dark toggle switches the `dcf-palette-dark` class. Console: 0
  errors, 8 warnings. The demo build compiles no Tailwind utilities (`dist-demo/assets/index-*.css`
  has 0 `.flex-col` and 0 `cron` matches), so the cron components render unstyled in the demo page —
  see N2.
- No `review-head-*` pair was saved by the implementers (no implementer visual evidence existed).

Screenshots saved under `workdocs/ai/specs/features/cron/evidence/` (untracked, not committed):
`review-head-storybook-builder-light-1280.png`, `review-head-storybook-builder-dark-1280.png`,
`review-head-storybook-selector-dark-375.png`, `review-head-demo-light-1280.png`,
`review-head-demo-dark-1280.png`, `review-head-demo-light-375.png`, `review-head-demo-dark-375.png`.

## Findings — refusing

**F1 (Blocker — door 7, AC27, C26).** `src/tailwind.lib.css` does not contain
`@source "./cron/**/*.{ts,tsx}";` and the regenerated `src/assets/core.css` carries no cron
utilities. Command at head: `grep -q '@source "./cron/\*\*/\*.{ts,tsx}";' src/tailwind.lib.css`
exits 1; `grep -c cron src/assets/core.css` prints 0. Consequence: the shipped `styles.css` /
`core.css` omits the cron entry utilities and the demo page renders the components unstyled. Both
`evidence/R25-INTEGRATION.md:144-150` and `REPORT.md:101-104` record the file as intentionally
untouched/deferred, so the row's own final-commit obligation was not delivered.

**F2 (Major — REPORT.md proof gap, AC25/AC30, C26).** `REPORT.md` ends with the planner's
completion only: no implementer completion report, no pasted proofs, no gate results, no
`Storybook visual check` record (`grep -q "Storybook visual check" .../REPORT.md` exits 1), no
token line from the implementer (line 170 `implementer: not available` belongs to the planner
section), and no list of React-inapplicable reference cases (AC25; it exists only in
`evidence/R25-COMPONENTS.md:137-175`). `evidence/R25-INTEGRATION.md:142-160` states that
`build:prod`, `test:lib`, `test:all`, `build-storybook` and the visual check were never run; the
gates themselves are green at head (rerun table above), so the defect is the missing report/proof
record required by checks.md C26 and REVIEWER-PROMPT.md.

**F3 (Major — fixed test-name contract, checks.md C20).** `checks.md:134` requires the proof
`run field | ✓ opens the builder blank on create when not required`; no test in
`tests/unit/components/cron-selector-field.spec.tsx` carries that name (`grep -c` = 0). `checks.md`
lines 20-25 state the implementer keeps the test names verbatim and fixes the counts. The closest
existing test (`keeps an optional collapsed field empty instead of falling back to default cron`)
asserts the collapsed state, not the opened blank builder on create; the first-edit behavior is
covered only incidentally by the toggle test.

**F4 (Major — untranslated accessible name in the new clear button).**
`src/cron/components/cron-selector-field/DecafCronSelectorField.tsx:208` labels the clear button
with `component.cron_selector.clear_schedule`. That key exists in neither
`src/lib/i18n/data/en.json` nor `pt.json` (`component.cron_selector` has `remove`, `close`,
`close_schedule`, `enable_schedule`, `remove_schedule`). `RgxTranslateService.translate`
(`src/lib/services/RgxTranslateService.ts:124`) returns the key itself when undefined, so
`aria-label` renders the literal `component.cron_selector.clear_schedule` in English and
Portuguese. The for-angular reference at `80bb2db4` has the same gap (the React port copies the
key); the button is newly introduced by R25, and AC28 requires the translated shipped keys. Needs a
catalog key (or a product decision on the key name) — a change outside this reviewer's scope.

## Findings — notes

**N1.** `demo/pages/CronPage.tsx` intro copy still reads "React CronSelector and CronBuilder ports"
(names removed by R25); R33 owns the demo copy.

**N2.** The demo build (`npm run build:demo`) compiles no Tailwind (`dist-demo` CSS 358 kB, 0
`.flex-col`, 0 `cron`); the migrated components render unstyled there. The base demo never loaded
Tailwind either (hand-written `demo/styles.css` plus per-component CSS); the Storybook story
renders the theme correctly because `src/tailwind.css` scans `src/**`. R33 owns the demo rebuild;
recording here because AC24/the live scenario touch the demo page.

**N3.** `python3 .../code_quality_checker.py src/cron`: 11 files, average 89.5 (B); `DecafCronBuilder.tsx`
scores 56 (F) from structural heuristics only (962 lines, 428-line component, complexity 11.2).
Not a finding; no proof of a correctness defect. `pr_analyzer.py` / `review_report_generator.py`
skipped: the delivery is uncommitted and `HEAD == base`, so there is no commit range to analyze.

**N4.** `reason`: the demo `Header` toggles `dcf-palette-dark` on `document.documentElement`
directly instead of the media service, so the builder's own dark class is not added in the demo;
the dark variant still applies through the ancestor class. Not R25.

**N5.** `common` docs/READMEs and JSDoc in `src/cron/**` are accurate for the reviewed behavior;
one README sample comment was wrong and was fixed (see DOC FIXED below).

## DOC FIXED

`DOC FIXED: src/cron/components/cron-selector-field/README.md:31 - the `collapsable` sample comment`
described the opposite of the default (`collapsable  // builder always open ...; default true`);
now `collapsable={false}  // when false the builder stays open and an optional value gets a clear
button; default true`. Not committed (task page: no commit). `npx eslint src/cron` re-run: exit 0,
`ESLint: No issues found`.

## Tokens

- reviewer: not available (harness exposes no token report for this run)

## Verdict

CHANGES REQUESTED — F1 (Blocker), F2, F3, F4 (Major) refuse the delivery; N1-N5 are notes.

STATUS: DONE
