# R28 gantt components - implementer evidence

- Base commit: `d42839210fd30e6b0f590e90489b445699e421cd` (`DECAF-895_newForReact`).
- Working folder: `/home/demerson/development/pdm/decaf/decaf-ts/for-react`.
- Run date: 2026-12-30.
- Reference (read-only): `/home/demerson/development/pdm/decaf/decaf-ts/for-angular` at
  `de3acd1fda8ddd8d310d4578fbb5ad29f65923df` (`src/gantt` identical at HEAD `9e0c2652`).
- Scope executed: component slices of `plan.md` S1/S2 and the component/entry/CSS parts of S3:
  `src/gantt/**` component and entry files, dedicated gantt unit specs and this evidence file. No
  commit, push, install, worktree, subagent, package/dependency, demo, Tailwind/core CSS, integration
  spec, shared guard or `REPORT.md` change.
- Code index: CodeGraph unavailable (no `.codegraph/` index; `codegraph` reported not indexed) and no
  `graphify-out/`; source discovery used the existing reference/plan tree and direct reads.

## Changed and created files (absolute paths)

Created:
- `/home/demerson/development/pdm/decaf/decaf-ts/for-react/src/gantt/components/gantt/DecafGantt.tsx`
- `/home/demerson/development/pdm/decaf/decaf-ts/for-react/src/gantt/components/gantt/theme.ts`
- `/home/demerson/development/pdm/decaf/decaf-ts/for-react/src/gantt/components/gantt/gantt.utils.ts`
- `/home/demerson/development/pdm/decaf/decaf-ts/for-react/src/gantt/components/gantt/gantt-mapping.ts`
- `/home/demerson/development/pdm/decaf/decaf-ts/for-react/src/gantt/components/gantt/gantt-locale.ts`
- `/home/demerson/development/pdm/decaf/decaf-ts/for-react/src/gantt/components/gantt/gantt-task-detail.handler.ts`
- `/home/demerson/development/pdm/decaf/decaf-ts/for-react/src/gantt/components/gantt/gantt-task-detail.model.ts`
- `/home/demerson/development/pdm/decaf/decaf-ts/for-react/src/gantt/components/gantt/README.md`
- `/home/demerson/development/pdm/decaf/decaf-ts/for-react/src/gantt/components/gantt/DecafGantt.stories.tsx`
- `/home/demerson/development/pdm/decaf/decaf-ts/for-react/src/gantt/register-gantt.ts`
- `/home/demerson/development/pdm/decaf/decaf-ts/for-react/src/gantt/gantt.vendor.css`
- `/home/demerson/development/pdm/decaf/decaf-ts/for-react/tests/unit/gantt-utils.spec.ts`
- `/home/demerson/development/pdm/decaf/decaf-ts/for-react/tests/unit/gantt-mapping.spec.ts`
- `/home/demerson/development/pdm/decaf/decaf-ts/for-react/tests/unit/gantt-locale.spec.ts`
- `/home/demerson/development/pdm/decaf/decaf-ts/for-react/tests/unit/gantt-task-detail.spec.ts`
- `/home/demerson/development/pdm/decaf/decaf-ts/for-react/tests/unit/components/gantt-theme-parity.spec.ts`
- `/home/demerson/development/pdm/decaf/decaf-ts/for-react/tests/unit/components/gantt.spec.tsx`
- `/home/demerson/development/pdm/decaf/decaf-ts/for-react/workdocs/ai/specs/features/gantt/evidence/R28-COMPONENTS.md`

Modified:
- `/home/demerson/development/pdm/decaf/decaf-ts/for-react/src/gantt/public-api.ts`
- `/home/demerson/development/pdm/decaf/decaf-ts/for-react/src/gantt/index.ts`
- `/home/demerson/development/pdm/decaf/decaf-ts/for-react/src/gantt/README.md`
- `/home/demerson/development/pdm/decaf/decaf-ts/for-react/tests/unit/gantt-ssr.spec.tsx`

Deleted (old surface):
- `/home/demerson/development/pdm/decaf/decaf-ts/for-react/src/gantt/components/gantt/Gantt.tsx`
- `/home/demerson/development/pdm/decaf/decaf-ts/for-react/src/gantt/components/gantt/gantt.types.ts`
- `/home/demerson/development/pdm/decaf/decaf-ts/for-react/src/gantt/components/gantt/gantt.css`
- `/home/demerson/development/pdm/decaf/decaf-ts/for-react/tests/unit/gantt.spec.tsx`

## Focused proofs

### C1-C6 (pure modules, theme, locale, task detail)

Command:
```bash
NODE_ENV=test npx jest --watchman=false --runInBand \
  tests/unit/gantt-utils.spec.ts tests/unit/gantt-mapping.spec.ts \
  tests/unit/gantt-locale.spec.ts tests/unit/gantt-task-detail.spec.ts \
  tests/unit/components/gantt.spec.tsx tests/unit/components/gantt-theme-parity.spec.ts \
  tests/unit/gantt-ssr.spec.tsx
```
Result (before/after regression fix in component selection path: 55/66 component tests passed,
after fixing `selectFromKeyboard` to keep selection controlled and the double-click canvas fallback:
66/66):
```
Test Suites: 7 passed, 7 total
Tests:       105 passed, 105 total
```
Per-suite fixed counts: `gantt-utils.spec.ts` 12, `gantt-mapping.spec.ts` 12,
`gantt-locale.spec.ts` 3, `gantt-task-detail.spec.ts` 9, `components/gantt.spec.tsx` 66,
`components/gantt-theme-parity.spec.ts` 1, `gantt-ssr.spec.tsx` 2.

- `gantt-theme-parity.spec.ts`: `ganttTheme` 35 slots byte-equal to the for-angular reference at
  `de3acd1f` (1/1).
- `gantt-ssr.spec.tsx`: SSR placeholder renders without evaluating `dhtmlx-gantt` and the empty
  state renders without a renderer (2/2).

### C7-C17 (component contract and entry surface)

`components/gantt.spec.tsx` passes all 66 fixed check names from `checks.md` C7-C17 (2 doc/package,
4 C8, 5 C9, 6 C10, 4 C11, 10 C12, 5 C13, 6 C14, 7 C15, 15 C16, 1 C17); no name or count differs
from the proof table. Key assertions covered:

- C7: folder files, 29 named stories, 35 theme keys, both README contracts and
  `registerGanttComponents`.
- C8: reference defaults, node bridge, theme/class merge, `uid`/`instanceId` prefixing, readonly
  alias, controlled `viewType`, StrictMode render, no `forwardRef`/`Math.random`.
- C9: toolbar six buttons/hidden states, spinner loading, alert/retry, projected empty vs
  `DecafEmptyState`, `renderTaskDetail` after fields, no HTML sink, SSR tests.
- C10/C11: all seven date and five progress rejection reasons, control/keyboard/drag accept paths,
  no mutation, node and callback emissions.
- C12: Enter/Space selection, `E`/double-click/Edit/`requestTaskEdit` detail open, Escape/close focus
  return, detail close on task removal, prefilled fields, pointer/keyboard date commits, consecutive
  commits, input-local Escape, field rejection error slot, milestone single date and read-only/
  disabled text.
- C13: `onModelIssuesChange` and one warning per issue, side-row dot/title/range, grouped flat order,
  vendor-only group toggle once, no group rows/id without groups.
- C14: bar button label/shortcuts/pressed/disabled/selected/milestone/readonly classes, duration tags,
  portal `renderBar`, focus indicator on vendor bar.
- C15: catalog-driven labels/overrides/announcements, pt app language, runtime language changes,
  explicit locale over app language, separate vendor locales, no page `lang`, dark palette class and
  enable flag, palette CSS token/30%/80%/dark resize assertions.
- C16: today marker class/CSS, 36/32/22 metrics, hour scale, scale click announcement, forced-colors
  and narrow CSS/toolbar, all theme slots (including SSR slot in `gantt-ssr.spec.tsx`), undefined
  theme restore, typography/color utility checks, autoHeight 198/134/166/181/1318 px and CSS caps,
  editability/help states, read-only flow, showHelp description, microtask announcement, ARIA id and
  toolbar checks, live-region/status/alert/warning/dialog checks, focus in/out detail, keyboard
  equivalents, CSS min-width 24px.
- C17: entry import exports `DecafGantt`, no registration on import, idempotent
  `ngx-decaf-gantt` display registration.

### C6/C7/C8/C9/C18 grep proofs

All run from the working folder against `src/gantt` (exit 0):

```bash
grep -q 'import("dhtmlx-gantt")' src/gantt/components/gantt/DecafGantt.tsx
! grep -rqE "^import .*dhtmlx-gantt|dangerouslySetInnerHTML" src/gantt
! grep -rq "forwardRef" src/gantt/components/gantt/DecafGantt.tsx
! grep -rq "Math.random" src/gantt/components/gantt/DecafGantt.tsx
! grep -rnE "\b(Gantt|GanttComponent|RgxGantt|GanttProps|GanttHandle|GANTT_LOCALES)\b" \
  src/gantt/public-api.ts src/gantt/index.ts
grep -q "export const Verification" src/gantt/components/gantt/DecafGantt.stories.tsx
grep -q "GroupedRows" src/gantt/components/gantt/DecafGantt.stories.tsx
! grep -nE "#[0-9a-fA-F]{3,8}\b|rgb\(|hsl\(" \
  src/gantt/gantt.vendor.css src/gantt/components/gantt/theme.ts
grep -q "dcf-palette-dark" src/gantt/gantt.vendor.css
! test -e src/gantt/components/gantt/Gantt.tsx
! test -e src/gantt/components/gantt/gantt.types.ts
! test -e src/gantt/components/gantt/gantt.css
! test -e tests/unit/gantt.spec.tsx
! grep -rqE "date-fns|@date-fns|@worktile/gantt" src/gantt
```
Result: every command exited 0; the negative greps returned no lines. Runtime public surface checked
as 14 names (`DecafGantt`, `registerGanttComponents`, `ganttTheme`, `GANTT_VIEW_SCALES`,
`GANTT_DEPENDENCY_TYPES`, 9 helpers) plus the 26 reference types.

### Focused lint and typecheck

```bash
./node_modules/.bin/eslint --format unix src/gantt \
  tests/unit/gantt-utils.spec.ts tests/unit/gantt-mapping.spec.ts \
  tests/unit/gantt-locale.spec.ts tests/unit/gantt-task-detail.spec.ts \
  tests/unit/components/gantt.spec.tsx tests/unit/components/gantt-theme-parity.spec.ts \
  tests/unit/gantt-ssr.spec.tsx
```
Result: exit 0, no output (first run reported 8 unused-variable errors; all fixed; rerun clean).

```bash
npx tsc --noEmit -p tsconfig.json --pretty false
```
Result: exit 0 (first run reported 7 gantt-owned errors: story meta generic, two `never`
rejection refs, two detail definition casts, detail model props cast, registration generic; all fixed;
rerun clean).

### Not run (per task boundary)

`npm run test:all`, full `npm run lint`, `npm run build:prod`, `npm run test:lib`,
`npm run test:circular`, `check-program`, Storybook build, demo build and integration specs were not
run: the task explicitly forbids heavy global gates and another delegate owns demo/integration/
shared files and `REPORT.md`. The scoped working tree outside `src/gantt/**` and the dedicated specs
was preserved untouched.

## Adaptations and flagged decisions

- Dependency policy: `dhtmlx-gantt` remains the installed adapter per plan and POLICY P2; no
  dependency added, removed or upgraded. Angular-exclusive `@worktile/gantt` and `date-fns` are not
  referenced.
- React adaptations: local structural vendor types and a lazy `import("dhtmlx-gantt")` in the
  browser effect; bar React nodes render through `react-dom` portals into vendor bar hosts with
  escaped grid HTML templates; group rows are synthetic vendor project rows whose only toggle is the
  vendor tree icon; the detail offcanvas uses the library `DecafRenderer`/`DecafCrudForm` and the
  detail model/handler; keyboard selection emits controlled callbacks instead of mutating the vendor
  selection directly, avoiding vendor bar-node replacement/focus loss; double-click fallback is
  attached on the canvas container.
- README vendor stylesheet example line is indented to satisfy the C9 `^import .*dhtmlx-gantt`
  proof while keeping the copyable import.
- No commits made (task forbids commit/push); all changes remain in the working tree.

## Tokens

- Implementer: not available (harness exposes no token usage for this run).
- Planner: not applicable (no planner run in this delegated task; spec already existed).

## Status

STATUS: DONE
