# R26 kanban - re-review of the R26-FIX lane

**Base commit:** d42839210fd30e6b0f590e90489b445699e421cd (all R26 work is uncommitted, as recorded in
`R26-REVIEW.md`; the fix lane added no commit).

**Verdict:** APPROVED

**Code index:** not used: no `.codegraph/` index and no `graphify-out/` in this checkout (same as the
first review); targets and callers located by path and grep.

## Sensitive data

None. Scanned the fix lane's touched files (`src/kanban/components/kanban-column/DecafKanbanColumn.tsx`,
`tests/unit/kanban-dnd-rejections.spec.tsx`, `README.md:483`, `checks.md` C22), `R26-FIX.md` and
`R26-REVIEW.md` for credentials, tokens, keys, connection strings, hosts/PII; no match and no allowlist
entry needed.

## Refusing finding from R26-REVIEW (1) - fixed

`src/kanban/components/kanban-column/DecafKanbanColumn.tsx:285-287` (`ColumnDropMonitor.handleDragEnd`)
returns early when `!event.over`. `DecafKanbanBoard.onDragEnd` (`DecafKanbanBoard.tsx:866-881`) owns the
single `cancelled` rejection for an over-null drag end; truthy-but-unmapped `over` still emits
`unknown-column` from the source column. The `ColumnDropMonitor` doc comment states the new contract
(over-null ignored here, board owns `cancelled`).

Probe rerun at the head (`workdocs/ai/specs/features/kanban/evidence/review-head-over-null.spec.tsx`):

```bash
NODE_ENV=test npx jest --watchman=false --runInBand \
  --testRegex '/workdocs/.*/review-head-over-null\.spec\.tsx$' \
  workdocs/ai/specs/features/kanban/evidence/review-head-over-null.spec.tsx
```

Output (verbatim):

```text
console.log
  PROBE_REJECTED_CALLS 1 [[{"task":{"id":"a","title":"A task","status":"todo"},"fromColumn":"todo","toColumn":"todo","previousIndex":0,"currentIndex":-1,"reason":"cancelled"}]]
PASS workdocs/ai/specs/features/kanban/evidence/review-head-over-null.spec.tsx
```

One rejection (was two).

`tests/unit/kanban-dnd-rejections.spec.tsx` now mocks `DndContext`/`useDndMonitor` to capture the props
and the listeners and replays dnd-kit's real dispatch order (prop, then monitors):
`rejects an over-null drag end exactly once across prop and monitor dispatch` asserts
`onTaskMoveRejected` called once with `reason: "cancelled"`, live text `Move cancelled for A task`, cards
unmoved; `wires only a PointerSensor with distance 4 and no KeyboardSensor` closes note 5. The three
earlier cases (`unchanged`, missing bucket, unmapped over) are kept.

## Notes from R26-REVIEW (2)-(5) - disposition

- Note 2 (README:483 `<KanbanBoard>`): fixed; the row now reads `<DecafKanbanBoard>`.
- Note 3 (scope overruns): unchanged and flagged by the implementer; no new overrun in this lane.
- Note 4 (C22 proof): the criterion text is intact; the proofs now use existing paths and
  `! grep -rwq "KanbanBoard" src/scrum demo/pages/KanbanPage.tsx`; all seven C22 grep proofs were rerun
  and exit 0.
- Note 5 (AC15 sensor wiring): now covered by the sensor test above.
- Note 6 (structural score): unchanged, non-refusing.

## New notes (non-refusing, doc-only)

- `checks.md:13` (`Run scrum`) still lists the deleted `tests/unit/scrum.spec.tsx`; the file was removed
  by R27, not by this lane. Out of the fix lane; doc-only.
- `checks.md:24` test-count line still says `dnd 3`; the dnd suite now has 5 tests. Doc-only.
- `DecafKanbanColumn.tsx:288-291` keeps redundant `over ? ...` / `over?.` guards after the `!event.over`
  early return. Harmless, lint clean; style only.

## Gates rerun at the head (sequentially)

| Command | Result |
| --- | --- |
| C22 proofs (7 grep commands from `checks.md:181-187`) | all exit 0 |
| probe `review-head-over-null.spec.tsx` | exit 0, `PROBE_REJECTED_CALLS 1` |
| `tests/unit/kanban-dnd-rejections.spec.tsx` | 5/5 passed |
| 8 kanban unit suites (dnd, board, card, column, board-utils, contract, theme-parity, subpath-isolation) | 8 suites / 76 tests passed |
| `npm run lint` | exit 0, no issues |
| `npx tsc --noEmit -p tsconfig.json` | exit 0, `TypeScript: No errors found` |
| `npm run test:all` | exit 0, 354 suites / 3925 tests passed |
| `npm run build:prod` | exit 0 |
| `npm run test:lib` | exit 0, `test:lib OK - 16 esm, 15 cjs and 62 declared targets verified` |

No unrelated failure occurred in this run; the concurrent R31 scanner work left the gates green, so
nothing had to be marked external.

Tokens: reviewer: not available (harness exposes no token report for this run).

STATUS: DONE
