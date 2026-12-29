# REPORT - R03 forms

**Base commit:** e9747b2a7f3300e5bad767d488888587c0f98f54

## Playbook

feature

## Throughput

- **Blocking first steps:** the control model (`src/lib/engine/form-controls.ts`) and the store/session wiring
  (`RenderTree`/`RgxRenderingEngine` + the `RgxFormService` statics) land first because the display-element and
  read/delete contracts and every hook read them; `ValidatorFactory` follows (control creation validates through it);
  then the field/selector/parent hooks, the form hook, and the contract ports with compatibility and gates.
- **Independent workstreams:** the store and validator files, the hook files and the contract specs touch mostly
  disjoint files, but the task page requires a single thread and no subagents, so the implementer runs them in
  order. Inside this session they are not parallelised.
- **Shared mutable state:** `render-tree.ts`, `RgxRenderingEngine.tsx`, `interfaces.ts`, the barrels
  (`src/lib/engine/index.ts`, `src/lib/hooks/index.ts`), the extended `node-change-dispatch.spec.tsx` and
  `engine/core/exports.spec.ts` are shared across slices and edited in sequence; no concurrent writer.
- **Smallest safe decomposition:** one implementer, five slices matching `checks.md` (S1 control model and
  session ownership, S2 form service helpers and seeds, S3 validator factory, S4 field/selector/parent hooks,
  S5 form hook, contracts, compatibility and gates); each slice has its own spec files and commits.

## Decision

Chosen lens: **P2 - at the boundary** (`evidence/PROPOSALS.md`). P1 (minimal/local plain-object control records)
loses because the reference contracts call the Angular control API (`at`, `push`, `get`, `disable`, `enable`,
`setValue`, `valid`, `errors`), E7 needs a cached snapshot per store for `useSyncExternalStore`, and the node
handle needs a stable control for the sibling-disable contract. P3 (structural generic form engine with async
validators and a DI container) loses because no consumer exists for those abstractions and it adds a pattern
outside POLICY E6/E7/E13. The change admits more than one valid shape, so the proposals were written before
judging.

DECISION FLAGGED FOR REVIEW: hand-written `RgxFormControl`/`RgxFormGroup`/`RgxFormArray` classes in
`src/lib/engine/form-controls.ts` vs plain control records on the session — for-react has no Angular dependency
(no `@angular/forms`) and no new dependency may be added; the class subset mirrors the reference contracts and
gives E7 snapshots and the node-handle sibling control.

DECISION FLAGGED FOR REVIEW: the registered `kind` (`field`/`display`, default `display`, R01 door 4) classifies a
display element vs reflecting a `formControl` input at runtime — React function components expose no input
metadata, and POLICY E3 declares the kind at registration; the reference's "unregistered tag means field" case is
adapted to a direct `addControlFromProps` default (field) because R01 refuses unregistered tags at `renderRequest`.

## Complexity

- Score: 9
- Justification: 59 checks in 5 slices and 5 one-way doors across a new reactive form model, session ownership
  and store helpers, a control-based validator factory and four hooks, touching shared engine files, a display
  and visibility contract and legacy compatibility specs, with broad regression risk.

## Regression test

required: the eight legacy compatibility specs (`tests/unit/engine.spec.ts`, `tests/unit/validation.spec.ts`,
`tests/unit/rendering.spec.tsx`, `tests/unit/visibility.spec.tsx`, `tests/unit/form-validation-parity.spec.tsx`,
`tests/unit/components-behavior.spec.tsx`, `tests/unit/crud-field-provider-sync.spec.tsx`,
`tests/unit/surface.spec.ts`) and the R01 engine core and contract specs guard the legacy static form registry,
the `ValidatorFactory` value wrapper and the R01 render tree behaviour this row extends; checks C57 and C58 keep
them green, and the new specs in S1-S5 guard the new and changed contracts.

## Baseline gates

Recorded in `evidence/baseline-gates.md` at base commit `e9747b2`: `npm run lint` exit 0, `npx tsc --noEmit -p
tsconfig.json` exit 0, `npm run test:all` exit 0 (168 suites, 2459 tests, 52.33 s), `npm run build:prod` exit 0,
`npm run test:lib` exit 0 (`test:lib OK — 13 esm, 12 cjs and 50 declared targets verified`), `npm run test:circular`
exit 0, `check-program.mjs` exit 0 (`ok: 34 rows, 357 for-angular sources, 25 contracts`). No gate was red before the
change.

## Tokens

planner: not available
