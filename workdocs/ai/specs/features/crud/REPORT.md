# REPORT - R13 crud

**Base commit:** 4cc6fe0e154df721705036649e6473f568f9497e

## Playbook

feature

## Throughput

- **Blocking first steps:** S2 must land `DecafCrudForm` + `DecafSection` and the door 3 session fallback before
  the fieldset/wizard can render engine trees; S1 (`DecafCrudField`) depends only on the R10/R11 elements and the
  door 3 fallback, so it can run right after the shared hook edit. S7 (legacy removal) comes last because the
  contracts and callers need the seven new components registered first.
- **Independent workstreams:** after S1/S2 the wizard (S3), fieldset (S4), add-properties (S5), file-upload (S6)
  and the contract/fixture module (S7) touch disjoint folders. The task page requires a single thread and no
  subagents, so the implementer runs the slices in order, grouped as three runs of at most three slices: run A
  S1+S2, run B S3+S4, run C S5+S6+S7 (S7's gate work may move to a fourth run if a run boundary is reached).
- **Shared mutable state:** `src/lib/components/index.ts`, `src/lib/components/register-defaults.ts`,
  `src/lib/public-apis.ts`, `tests/unit/surface.spec.ts`, `tests/unit/rendering.spec.tsx`, the three R03 hooks
  (`useRgxField.ts`, `useRgxSelectorField.ts`, `useRgxForm.ts`), `RgxRenderingEngine.tsx`, `RgxFormService.ts`,
  `RgxFormDirective.ts`, `DecafLayout.tsx` and the generated `src/assets/core.css`; one writer, S2 serialises the hook
  fallback and S7 serialises the removal/shared edits on top of the branch tip.
- **Smallest safe decomposition:** one implementer, seven slices matching `checks.md`: S1 field (AC1-7), S2 form and
  section (AC8-14), S3 wizard (AC15-19), S4 fieldset (AC20-27), S5 add-properties (AC28-33), S6 file-upload
  (AC34-38), S7 legacy removal, contracts, guards and gates (AC39-46).

## Decision

Chosen lens: **at the boundary (P2)** for every shape fork (`evidence/PROPOSALS.md`).

- A-P2 (three R03 hooks fall back to `node.session.formGroup`; the crud-form publishes a subscribable field-options
  store in session globals plus a `DecafCrudFormHandle`; the fieldset renders its active page through
  `useRgxRenderable({ definition, session, node })`) won; A-P1 (component-only props + child rebuilding) lost:
  duplicates engine nodes/controls and breaks `crud-form-read-hook`; A-P3 (move injection into `RenderTree`) lost:
  R01-owned core and every tree contract.
- B-P2 (fieldset renders its own reorderable item row with inline translated Edit/Delete `DecafButton`/`DecafIcon`
  actions; file-upload renders its own read rows with `IonLabel`/`IonSkeletonText` and the theme slots) won; B-P1
  (compose legacy `RgxListItem`) lost: old pattern, no children projection, R14 rewrites/deletes it; B-P3 (build
  `DecafListItem` in R13) lost: R14 scope.
- C-P2 (remove the legacy components, engine render methods, static form registry instance half and layout legacy
  branch; migrate callers with import/call updates; delete/port legacy tests; close contracts with fixture
  list/switcher components) won; C-P1 (keep the legacy path) lost: fails the row deliverables and collides on tags;
  C-P3 (also delete the seven `Rgx*Directive` classes now) lost: R16 scope and breaks R15.

DECISION FLAGGED FOR REVIEW: the R03 hooks resolve the session form store through `options.node?.session?.formGroup`
(additive fallback) vs passing `formGroup` from every form to every child definition — the engine builds and
registers the child nodes before the form mounts and `RgxNodeView` snapshots props, so a prop injection cannot reach
already-built children; the fallback keeps one tree and one registration, and existing callers that pass a prop keep
their behaviour.

DECISION FLAGGED FOR REVIEW: `DecafCrudForm` exposes a React 19 ref handle `DecafCrudFormHandle`
(`setDisabled`/`resetDisabled`/`setFieldOption`/`resetFieldOptions`/`getDisabled`) and publishes a subscribable
`RgxFieldOptionsStore` in `session.globals.fieldOptionsRegistry` vs an Angular signal — AD-004/E4 replaces the
component instance and E7 asks for `useSyncExternalStore` over a store; fields subscribe without re-materializing the
tree.

DECISION FLAGGED FOR REVIEW: `DecafFieldset` renders inline translated Edit/Delete actions on each item row instead
of the nested list-item popover, and `DecafFileUpload` renders its own read rows instead of projecting into
`ngx-decaf-list-item` — R14 owns `DecafListItem` and R13 depends on R11/R12 only; the item actions, confirm flow,
DELETE event, theme slots and read-row structure match the reference.

DECISION FLAGGED FOR REVIEW: the `child-model` contract uses fixture `ngx-decaf-spec-list` and `ngx-decaf-spec-item`
(list parts) and `ngx-decaf-spec-switcher` instead of the production `ngx-decaf-list`/`ngx-decaf-list-item`, which
R14 owns and are still the legacy `RgxList`/`RgxListItem` — the `@uichild` precedence, declared model and operation
claims are preserved against the fixture components and the production `ngx-decaf-crud-form`/`ngx-decaf-fieldset`/
`ngx-decaf-layout`/`ngx-decaf-empty-state`.

DECISION FLAGGED FOR REVIEW: legacy tests that only proved the removed code are deleted and the survivors ported
with their assertions kept (W5) vs keeping them adapted to the new components — keeping tests for deleted
components is impossible and porting every legacy assertion would duplicate the new component specs; the 11 existing
engine contract files and the guards stay intact.

## Complexity

- Score: 9
- Justification: seven new React components with themes, READMEs, stories and specs (crud-field dispatch/options
  pipeline, crud-form submit/buttons/registries, section, crud-wizard pages/gate/events, fieldset FormArray/reorder/
  confirm/read branch, add-properties composition/focus/live region, file-upload validation/serialization/preview), an
  additive session fallback in three R03 hooks, four ported contracts with fixtures, and the removal of the legacy
  components, engine render path, static form registry and legacy layout branch with caller migration and legacy test
  updates; 12 one-way doors, 46 checks and 85 changed/created/deleted paths in the task's file list; behaviour-heavy
  integration with no data migration and no new dependency.

## Regression test

required: the existing `tests/unit/engine/core/**`, the 11 existing `tests/unit/engine/contract/**` files,
`tests/unit/hooks/**`, `tests/unit/components/form-elements-*.spec.*`, `tests/unit/components/theme-contract.spec.tsx`,
`tests/unit/components/theme-parity.spec.ts`, `tests/unit/surface.spec.ts`, `tests/unit/rendering.spec.tsx` and the
POLICY S2 specs guard the engine core, the hooks the CRUD components compose, the form elements they dispatch, the
component pattern and the sanitizer/URL sinks; the new `tests/unit/components/{crud-field,crud-form,section,
crud-wizard,fieldset,add-properties,file-upload}.spec.tsx`, `crud-contract.spec.tsx`, `crud-theme-parity.spec.ts` and
the four contracts guard the new components, the session fallback, the field-options store, the legacy removal and
the closed contracts; `npm run build:prod && npm run test:lib`, `npm run build-storybook` and `npm run build:demo`
guard the emitted package surface, the stories and the migrated demo. `checks.md` C45-C46 are the added checks whose
proofs include those guard specs and gates.

## Baseline gates

All green at base `4cc6fe0e154df721705036649e6473f568f9497e` (see `evidence/baseline-gates.md`): `npm run lint` exit 0;
`npx tsc --noEmit -p tsconfig.json` exit 0; `npm run test:all` 272 suites / 3624 tests passed (81.495 s);
`npm run build:prod` exit 0 and `npm run test:lib` `test:lib OK — 13 esm, 12 cjs and 50 declared targets verified`;
`npm run test:circular` exit 0; `node
workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` `ok: 34 rows, 357 for-angular sources, 25
contracts`.

## Tokens

- planner: not available
- implementer: not available
- reviewer: not available
