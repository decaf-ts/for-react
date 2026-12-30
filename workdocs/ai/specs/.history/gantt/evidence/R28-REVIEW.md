# R28 gantt review evidence

- Working folder: `/home/demerson/development/pdm/decaf/decaf-ts/for-react`
- Branch: `DECAF-895_newForReact` (head `d42839210fd30e6b0f590e90489b445699e421cd`; every R28 change is uncommitted in
  the working tree, so `git diff d428392..HEAD` is empty and the row diff is the working-tree diff scoped to the R28
  paths)
- Review date: 2026-12-30
- Reference: `/home/demerson/development/pdm/decaf/decaf-ts/for-angular` at `de3acd1f`
- Code index: not used - no `.codegraph/` index (the CodeGraph server reports the project not indexed) and no
  `graphify-out/`; callers of the changed symbols were checked by direct reads and grep over `src/gantt`, `src/lib`,
  `demo`, `.storybook` and `tests`.

## Diff and preservation

- R28 paths touched: `src/gantt/**` (new `DecafGantt.tsx`, `theme.ts`, `gantt.utils.ts`, `gantt-mapping.ts`,
  `gantt-locale.ts`, `gantt-task-detail.{model,handler}.ts`, `DecafGantt.stories.tsx`, `register-gantt.ts`,
  `gantt.vendor.css`, both READMEs; deleted `Gantt.tsx`, `gantt.types.ts`, `gantt.css`; `public-api.ts`, `index.ts`),
  `tests/unit/gantt-*.spec.ts`, `tests/unit/components/gantt*.spec.tsx`, `tests/unit/gantt-ssr.spec.tsx`,
  `tests/integration/gantt-{packaging,demo}.spec.ts*` (old `tests/unit/gantt.spec.tsx` deleted),
  `demo/pages/GanttPage.tsx`, `src/tailwind.lib.css`, `src/assets/core.css`, `.storybook/preview.ts` (flagged).
- Concurrent rows (R13-R15, R19-R27, R31, R32) own the other modified paths (`src/lib/**`, other entries, `package.json`,
  `scripts/bundle-styles.mjs`, `src/lib/i18n/data/*.json`); `git diff d428392 -- src/lib tests/unit/engine` has no
  `gantt` token. No R28 change outside its owned paths except the flagged `.storybook/preview.ts` (2 CSS imports).
- `src/assets/core.css` carries the gantt utilities (`--gantt-color-*`, `h-\[32rem\]`) and `npm run build:lib-css`
  reproduces it byte-identical (md5 `1c197e3941a41f4b200b50f6b60ae8c4` before and after).
- `package.json`, `scripts/bundle-styles.mjs` and `tests/unit/styling/styles-bundle.spec.ts` keep their gantt entries
  (`./gantt`, `./gantt/styles.css`, gantt bundle block, `"gantt"`); their diffs are other rows' entries. No dependency
  change.

## Gates (rerun at head, sequentially)

| Gate | Result |
| --- | --- |
| `npm run lint` | exit 0 (9.9 s; implementer's external R31/R32 unused-vars no longer present) |
| `npx tsc --noEmit -p tsconfig.json` | exit 0 (6.7 s) |
| Row specs (`utils`, `mapping`, `locale`, `detail`, `component`, `parity`, `ssr`, `demo`) | 8 suites / 113 tests passed (12+12+3+9+66+1+2+8) |
| Row packaging spec (after `build:prod`) | 1 suite / 6 tests passed -> 119 total |
| `run guards` | 6 suites / 33 tests passed |
| `run s2` | 5 suites / 45 tests passed |
| `npm run test:all` | exit 1: 1 failed suite `tests/integration/storyboard-packaging.spec.ts` (CJS probe, concurrent storyboard lane; `lib` rewritten mid-run). Rerun of that spec alone: 4 tests passed. External. Remaining: 353 suites / 3915 tests passed after the failed suite. |
| `npm run build:prod && npm run test:lib` | exit 0 (22.5 s); `test:lib OK — 16 esm, 15 cjs and 62 declared targets verified` (counts grew with concurrent entries) |
| `npm run test:circular` | exit 0, no circular dependency |
| `node .../check-program.mjs` | exit 0, `ok: 34 rows, 357 for-angular sources, 25 contracts` |
| `npm run build-storybook` | exit 0 (17.1 s) |
| `npm run build:demo` | exit 0 (19.0 s) |
| `checks.md` grep proofs (24) | all exit 0 |
| `checks.md` proof test names (115) | all present in the specs |
| `code_quality_checker.py src/gantt` | score 85 (B), no critical/high structural issue |

## Live scenario at head

Built Storybook (`storybook-static`) and demo (`dist-demo`) served locally; stopped by PID after the check.

Confirmed on `entries-gantt--default` (1280 px and 375 px, light and dark):

- region "Project timeline" named, `aria-describedby` resolves to the help paragraph, no dangling `aria-*` id;
  toolbar "Timeline scale" horizontal, six scales, `aria-pressed`/roving `tabindex` (week pressed, tab 0, others -1);
  Edit button disabled until a task is selected.
- treegrid rows with color dot, title, locale range, progress; bars are `role=button` `tabindex=0` with
  `aria-label`, `aria-pressed`, `aria-keyshortcuts`; duration tag `3 d · 40%`, milestone `Mar 9`; dependency link.
- scale click switches the controlled `viewType` and announces "Month scale".
- `entries-gantt--grouped-rows`: group rows `design 2`, `release 1`, `No group 1` in first-appearance order with
  caret, title and count.
- 375 px: side grid hidden (`display:none`), timeline cell spans the canvas, `bodyScrollWidth == 375`, no horizontal
  overflow; dark palette rows/container resolve to dark tokens (`oklch(0.21 ...)`).
- detail open with `E` on a focused bar moves focus into the dialog (Close button); `Escape` closes it and returns
  focus to the same bar; live region announcements fire ("Alpha selected", "Editing Alpha", progress "50 percent").
- read-only toggle on the demo: bar still selects and opens the detail; fields render as text (no inputs/buttons).

Not confirmed / defects (see Findings F1 and F2):

- After selecting a bar (Enter/Space or click) the focused bar node is detached and `document.activeElement` is
  `BODY`; the next shortcut (`E`, `Alt+Arrow`, `[`/`]`) does nothing until the user focuses a bar again.
- `entries-gantt--task-detail`, `--task-detail-milestone`, `--task-detail-read-only`, `--task-detail-rejected` open the
  dialog with an empty `.dcf-gantt-detail-fields` (0 inputs, no built-in Start/End/Progress fields).
- Demo page canvas collapses to 23 px (note N1).

Screenshots saved in this folder: `review-head-default-1280-light.png`, `review-head-default-375-light.png`,
`review-head-grouped-1280-light.png`, `review-head-dark-375-dark.png` (not committed).

## Findings

### F1 - Major (refusing): bar selection drops keyboard focus

- `src/gantt/components/gantt/DecafGantt.tsx:1657-1670` (`applyVendorSelection`), effect at
  `src/gantt/components/gantt/DecafGantt.tsx:1923-1938`, `focusBar` at `:949-958`, misleading comment at `:1015-1022`.
- Proof (Storybook built artifact, `entries-gantt--default`):
  - focus `.gantt_task_content[data-gantt-task-id="a"]`, press `Enter`: status becomes `Alpha selected`, row selected,
    `aria-pressed=true`;
  - then `document.activeElement` is `BODY`, the old bar node has `isConnected === false`;
  - pressing `e` afterwards leaves the dialog closed (`aria-hidden="true"`, status unchanged).
  - same on click selection and in the built demo (`activeElement = BODY`, old node detached, status "… selected").
- Cause: the controlled round trip (`onSelectedIdChange` -> `selectedId` prop) runs the selection effect which calls
  the vendor `selectTask`, and the vendor re-renders/replaces the bar element. Nothing restores focus after a
  selection (only `closeDetail` and task removal call `focusBar`). The comment at `:1017` ("so the vendor does not
  replace the focused bar node") does not hold live.
- Task requires: "Enter/Space on a bar SHALL select ... E ... SHALL emit ... and open the detail" and the keyboard
  equivalent for selecting, editing, moving, resizing and progress (AC 12/13, C16); a keyboard user cannot select
  then edit.
- Why tests miss it: `tests/unit/components/gantt.spec.tsx:768-784`, `:1693-1710` and `:1800-1838` reuse the same
  `bar` node reference and never wire `selectedId` updates, so the vendor `selectTask` re-render path never runs in
  jsdom.

### F2 - Major (refusing): the TaskDetail stories render no built-in detail fields

- `src/gantt/components/gantt/DecafGantt.stories.tsx` (no `registerDefaultComponents()`), `.storybook/preview.ts`
  (no registration), `src/lib/hooks/useRgxRenderable.ts:368-385` (`tagIsRegistered`), `DecafGantt.tsx:2149-2158`.
- Proof (Storybook built artifact, `entries-gantt--task-detail` and `--task-detail-milestone`, 3 s wait):
  - dialog open with title `Alpha` / `Milestone`;
  - `.dcf-gantt-detail-fields` `innerHTML` is empty; `input` count 0; dialog text is only the title.
- Cause: the detail model's `@uimodel('ngx-decaf-crud-form')` is not registered in Storybook (preview does not call
  `registerDefaultComponents()` and the gantt story does not either). `DecafRenderer` returns `null` when the
  definition tag is unregistered. The repository pattern is a per-story call
  (`DecafRenderer.stories.tsx:56`, `DecafFieldset.stories.tsx:20`, `DecafOffcanvas.stories.tsx:192`); the demo works
  because `demo/main.tsx:21` calls it.
- Task requires: the 29-story set (AC 7) and the live detail predicate (translated start/end/progress fields,
  milestone single date, read-only READ, rejection error slot). The implementer's visual check only opened
  `default`, `grouped-rows` and `dark-mode`, so the four TaskDetail stories were never checked.

### Notes

- N1 (Minor, out of R28 scope): the demo page does not load the compiled Tailwind utilities (no `src/assets/core.css`
  or `lib/styles.css`), so the gantt canvas computes to 23 px, dhtmlx renders only 2 of the 5 rows, and the detail
  form's `hidden` buttons-grid shows a `Create` button. The same missing Tailwind utilities affect the whole demo
  (`rounded-lg` -> 0 px on `/crud`); R33 owns the demo rebuild. Logged for R33.
- N2 (Minor): the README gantt stylesheet import starts with a leading space to dodge the C9
  `^import .*dhtmlx-gantt` grep (`src/gantt/README.md:16`).
- N3 (Minor): `REPORT.md` gate evidence for `test:lib` (13 esm / 12 cjs / 50 targets) differs from the rerun
  (16/15/62) because concurrent rows added entries; not an R28 deviation.

## Checks vs rerun

- `checks.md` C1-C19 proofs rerun; every fixed count matches (utils 12, mapping 12, locale 3, detail 9, component 66,
  ssr 2, parity 1, packaging 6, demo 8 = 119). Every proof test name exists in the specs.
- C16/C12 prove the keyboard and detail contracts only in jsdom with a non-controlled `selectedId` and without
  default component registration; live on the controlled host and on Storybook they fail as F1/F2.

## Flagged decisions spot-check

- `@worktile/gantt`/`date-fns` absent under `src/gantt`; `dhtmlx-gantt` only through `import("dhtmlx-gantt")` in
  `loadGanttVendor`; `ganttTheme` byte-equal to `de3acd1f` (parity spec passes); controlled props and
  `node.emit` names; `renderBar` portal (no HTML sink); palette-only `gantt.vendor.css` with `dcf-palette-dark`;
  `syncBarHosts` before `decorateBars`; decorators after `export` in the detail model; demo minimal migration;
  `.storybook/preview.ts` vendor CSS imports - all match the code as flagged.

## Sensitive data

- Scanned the diff, new files and `workdocs/ai/specs/features/gantt/**`: no credentials, tokens, keys, connection
  strings, PII or client data.

## Tokens

- reviewer: not available (harness exposes no token report for this run)

## Verdict

CHANGES REQUESTED - F1 and F2 have reproducible live proofs at the head. Both are small fixes: restore focus to the
re-selected bar after the controlled selection effect, and register the default components in the gantt story (or
preview) so the TaskDetail stories render the built-in fields.

STATUS: DONE
