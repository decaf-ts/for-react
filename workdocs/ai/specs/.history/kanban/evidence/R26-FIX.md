# R26 kanban review-fix lane

**Base commit:** d42839210fd30e6b0f590e90489b445699e421cd (R26 work uncommitted; no commit made, per prompt).

**Code index:** not used - the checkout has no `.codegraph/` index and no `graphify-out/`; targets were
located by path and grep, same as the review.

## Changes

1. **Major - duplicate over-null rejection.** `src/kanban/components/kanban-column/DecafKanbanColumn.tsx`
   `ColumnDropMonitor.handleDragEnd` now returns early when `!event.over`; the board's
   `DecafKanbanBoard.onDragEnd` prop owns the single `cancelled` rejection for an over-null drag end.
   Doc comment of `ColumnDropMonitor` updated with the new contract. Truthy-but-unmapped `over` still
   emits `unknown-column` from the source column.
   `tests/unit/kanban-dnd-rejections.spec.tsx` now captures `DndContext` props and `useDndMonitor`
   listeners and replays dnd-kit's real dispatch order (prop first, then monitors):
   - new case: over-null gesture emits exactly one rejection (`reason: "cancelled"`, live text
     `Move cancelled for A task`, no card movement) - the previous probe scenario;
   - new case: `DndContext.sensors` is a single `PointerSensor` with `activationConstraint.distance: 4`
     and no `KeyboardSensor` (optional AC15 runtime check, item 4);
   - existing `unchanged` / missing-bucket / unmapped-over cases kept.
2. **Note - README stale name.** `README.md:483` `` `<KanbanBoard>` `` changed to `` `<DecafKanbanBoard>` ``
   with an exact-string edit; no other README line touched by this lane.
3. **Note - `checks.md` C22 proofs.** Criterion text unchanged. Proof commands narrowed to existing
   paths and word-boundary matching after the R27 rewrite removed `src/scrum/SprintBoard.tsx`,
   `src/scrum/Backlog.tsx` and `tests/unit/scrum.spec.tsx`:
   - `grep -rq "DecafKanbanBoard" src/scrum` (was the two deleted scrum files)
   - `! grep -rwq "KanbanBoard" src/scrum demo/pages/KanbanPage.tsx` (was substring `-q`, unsatisfiable
     next to `DecafKanbanBoard`)
   - `! grep -rq "KanbanBoardComponent\|RgxKanban" src/scrum demo/pages/KanbanPage.tsx tests/unit/scrum-utils.spec.ts tests/unit/scrum-subpath-isolation.spec.ts tests/playwright`
     (was the deleted `tests/unit/scrum.spec.tsx`; a whole-`tests/unit` scope would hit the contract
     assertions that intentionally list the forbidden tokens).

## Proofs

| Command | Result |
| --- | --- |
| `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/kanban-dnd-rejections.spec.tsx tests/unit/components/kanban-board.spec.tsx tests/unit/components/kanban-card.spec.tsx tests/unit/components/kanban-column.spec.tsx tests/unit/components/kanban-board-utils.spec.ts tests/unit/components/kanban-contract.spec.tsx tests/unit/components/kanban-theme-parity.spec.ts tests/unit/kanban-subpath-isolation.spec.ts` | 8 suites / 76 tests passed (dnd rejections 5/5) |
| review probe `review-head-over-null.spec.tsx` | `PROBE_REJECTED_CALLS 1 [{"task":{"id":"a","title":"A task","status":"todo"},"fromColumn":"todo","toColumn":"todo","previousIndex":0,"currentIndex":-1,"reason":"cancelled"}]` - 1 rejection (was 2) |
| `npm run lint` | exit 0, `ESLint: No issues found` |
| `npx tsc --noEmit -p tsconfig.json` | exit 0 |
| `npm run test:all` | exit 0: 354 suites / 3925 tests passed |
| `npm run build:prod` | exit 0 |
| `npm run test:lib` | exit 0, `test:lib OK - 16 esm, 15 cjs and 62 declared targets verified` |
| C22 proofs | all exit 0 (the 7 narrowed/literal commands above) |

Probe output before fix (from `R26-REVIEW.md`):

```text
PROBE_REJECTED_CALLS 2 [[{"task":{"id":"a","title":"A task","status":"todo"},"fromColumn":"todo","toColumn":"todo","previousIndex":0,"currentIndex":-1,"reason":"cancelled"}],[{"task":{"id":"a","title":"A task","status":"todo"},"fromColumn":"todo","toColumn":"","previousIndex":0,"currentIndex":-1,"reason":"unknown-column"}]]
```

Probe output after fix:

```text
PROBE_REJECTED_CALLS 1 [[{"task":{"id":"a","title":"A task","status":"todo"},"fromColumn":"todo","toColumn":"todo","previousIndex":0,"currentIndex":-1,"reason":"cancelled"}]]
```

## Notes

- Concurrent R31 scanner integration was already touching `package.json`, `src/assets/core.css` and
  `README.md`; only the line-483 token was edited here. `build:prod` regenerated `src/assets/core.css`
  as its normal build step (working tree preserved, no commit).
- `npm run test:lib` reported 16 esm / 15 cjs / 62 targets (review saw 15 / 14 / 58) because concurrent
  rows added subpaths; gate still exit 0.

STATUS: DONE
