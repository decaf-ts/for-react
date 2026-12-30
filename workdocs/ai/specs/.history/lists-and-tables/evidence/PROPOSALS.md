# Shape proposals - R14 lists-and-tables

The row admits three shape forks. Each is written with the three fixed lenses before judging. No code here.

## Fork A - how table/editable-table build cell rows from the list hook

The reference `DcfTableComponent` overrides the protected `mapResults` method of the list directive to build
`{ _data, "<index>": { prop, value, index }, uid }` rows, run column `valueParserFn` and child render/click handlers;
`DcfEditableTableComponent` overrides it again. React tables compose the R04 `useRgxList` hook, which maps results
inside `parseResult` (called by `getFromRequest`, `getFromModel`, `handleCreate`, `handleUpdate`).

- **P1 minimal and local:** let `DecafTable` call `useRgxList` with the plain mapper and transform `items` in the
  component with `useMemo`/effect before rendering. Where it changes: `table/`, `editable-table/` only. Blast radius
  low (two folders). Pros: no shared hook edit. Cons: `valueParserFn` and child render events are async and must run
  per fetch (also on observation create/update and search), so post-mapping in render duplicates the hook's fetch
  lifecycle, races with `refreshing`/`searching`, and forces re-runs on every render or misses parser updates. Risk
  high on correctness.
- **P2 at the boundary:** add an optional `transformResults?: (records, api) => Promise<KeyValue[]>` to
  `IRgxListOptions`; `parseResult`, `handleCreate` and `handleUpdate` route through it when present and keep today's
  `mapResults` otherwise; tables pass the transform that builds cell rows, runs parsers and child events. Where it
  changes: `src/lib/hooks/useRgxList.ts` (additive option) and the two table folders. Blast radius: all R04 list
  callers, but behavior is unchanged when the option is absent (guarded by `tests/unit/hooks/useRgxList.spec.tsx`).
  Pros: one mapping point for initial fetch, search, paging and observation reactions; no duplicated lifecycle.
  Cons: touches an R04-owned hook file (same pattern as R13 door 3 hook fallback). Risk medium-low, proven by the
  existing hook suite.
- **P3 structural:** create a dedicated `useRgxTable` hook or a table-specific list engine (its own fetch/paging/
  search/observation state) that shares nothing with `useRgxList`. Where it changes: new hook module and two folders.
  Blast radius: none existing. Pros: clean table API. Cons: duplicates ~1100 lines of R04 list behavior and drifts
  from `DecafList`/`useRgxList` on cursors, filters and observation reactions; violates the reuse rule. Risk high
  maintenance.

**Judgment:** P2 wins on right boundary (mapping where records enter the hook), smallest correct diff, testability
through the existing hook suite and no duplicated state. P1 loses on async parser/event timing; P3 loses on
duplication. Close call with P1 (shared file vs hook file): recorded as a flagged decision in `plan.md` and
`REPORT.md`.

## Fork B - how `DecafEditableTable` reuses `DecafTable`

Angular uses class inheritance (`DcfEditableTableComponent extends DcfTableComponent`). React function components
cannot inherit.

- **P1 minimal and local:** implement `DecafEditableTable` independently with its own fetch/mapping code copied from
  `DecafTable`. Where it changes: `editable-table/` only. Pros: no shared internals. Cons: duplicates columns,
  filter, pagination, infinite scroll, sanitizer and observation behavior; two sources of truth drift. Risk high.
- **P2 at the boundary:** extract the shared table behavior into a hook/helper module under `src/lib/components/table/`
  (composes `useRgxList` with Fork A's transform, column resolution, actions gating, paging/search state) used by
  both `DecafTable` and `DecafEditableTable`, each rendering its own template (cells vs editable inputs). Where it
  changes: `table/` and `editable-table/`. Pros: mirrors the reference inheritance relation at the behavior boundary
  while keeping two templates; testable in Jest; no duplication. Cons: internal hook not exported publicly (no
  contract surface to maintain beyond the row). Risk low.
- **P3 structural:** make `DecafTable` accept a `renderCell`/`mode` prop and have `DecafEditableTable` wrap it. Where
  it changes: `table/`. Pros: one component. Cons: public `DecafTable` gains editing props/render callback it must
  not have (C6 input names), changes the public surface and complicates the table contract for one consumer. Risk
  medium (public API pollution).

**Judgment:** P2 wins: mirrors the reference behavior boundary without polluting `DecafTable`'s public props.
Rejected P1 for duplication, P3 for public API pollution.

## Fork C - R14/R15 route-handler dependency (`list-model-handlers`)

The contract's four cases in for-angular navigate through `provideDecafRoutes` + `DcfPageComponent` (R15-owned in
for-react).

- **P1 minimal and local:** defer the whole `list-model-handlers` contract to R15 and close only `list-row-mapper` in
  R14. Where it changes: `checks.md` contracts slice. Pros: no adaptation. Cons: R14 ships lists without any proven
  handler precedence; the roadmap says R14 closes `list-model-handlers`; weakens the row's requirements.
- **P2 at the boundary:** R14 proves all four assertions at the engine/`DecafRenderer` `handlers` boundary (the exact
  channel R15 supplies from route config) and records the route-transport obligation for R15's `route-handlers`
  contract (generated-route list case). Where it changes: `tests/unit/engine/contract/list-model-handlers.spec.tsx`
  and the R15 obligation in `plan.md`/`REPORT.md`. Pros: every handler-precedence assertion is proven in R14 against
  production `DecafRenderer`/`DecafList`/`DecafCrudForm`; no production code outside scopes; R15 adds the route hop
  where routes exist. Cons: the route wrapper itself is proven in the next row (flagged). Risk low.
- **P3 structural:** implement a minimal page/router test harness (or `toReactRoutes` skeleton) inside R14 to mirror
  `provideDecafRoutes`. Where it changes: new page/route files (R15 scopes). Pros: literal parity. Cons: implements
  R15 production code in R14, violating `scopes.json` ownership and W4, and risks divergent routes. Risk high.

**Judgment:** P2 wins on ownership boundary and completeness: no assertion is dropped (all four remain in R14 at the
renderer boundary), and the route transport is explicitly owned by R15. P1 loses by weakening the row; P3 loses by
scope violation. Recorded as a flagged decision for the owner.
