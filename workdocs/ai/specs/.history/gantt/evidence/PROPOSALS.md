# Proposals - R28 gantt

Three shapes per fork, written before judging: **P1 minimal and local** (smallest change at the point of the symptom),
**P2 at the boundary** (port the reference contract where it enters), **P3 structural** (remove the class of problem).
No code.

## Fork A - vendor boundary and dhtmlx adaptation

- **P1 minimal and local:** keep `Gantt.tsx` nearly as-is, add the missing props/theme pieces around its current
  static dhtmlx import and decorators, and add a light theme object. Pros: smallest file movement. Cons: keeps the old
  static vendor import (P2 says heavy vendors lazy), old aliases/types/CSS and the old five-scale/English/default
  markup; the reference contract (35 theme slots, groups, hour, detail model, render props, ARIA/announcements)
  requires rewriting most of the file anyway and leaves the old public surface.
- **P2 at the boundary:** keep the already policy-mapped `dhtmlx-gantt` dependency (POLICY P2), load it lazily in a
  browser effect, and port the complete reference contract onto the existing adapter: theme/types/helpers/locale,
  dhtmlx mapping with groups/hour/dependencies, shell and theme slots in React, portal-rendered `renderBar`, custom
  vendor CSS selectors for dhtmlx internals, and the React task detail model/handler. Delete old `Gantt.tsx`,
  `gantt.types.ts`, `gantt.css` and aliases. Pros: exact reference public contract and behavior on the existing
  vendor; no new dependency or Angular-exclusive import; SSR/root isolation. Cons: dhtmlx internals need adapter
  CSS/DOM decoration and careful jsdom rendering; more implementation than a wrapper patch.
- **P3 structural:** introduce a framework-neutral Gantt engine in `src/lib/` shared by future timeline/pages and
  replace dhtmlx with a new vendor or own renderer. Cons: outside R28 ownership, speculative abstraction (YAGNI), an
  unapproved substitution for `@worktile/gantt`, and a large new dependency/renderer surface.

**Judgement:** P2 wins (POLICY P2 mapping, existing installed vendor, reference contract and lazy loading). P1 loses on
contract fidelity and leaves old surface/CSS; P3 loses on ownership and forbidden substitution. Flagged for review
because `@worktile/gantt` is Angular-exclusive without a framework-neutral core while the task wording names
exclusion; POLICY P2 already supplies the only vendor mapping, so no capability is excluded and no new substitution is
proposed.

## Fork B - component folder, props, theme and markup

- **P1 minimal and local:** rewrite `Gantt.tsx` in place, keep `Gantt`/`GanttComponent`/`RgxGantt`, `GanttProps`,
  `GanttHandle` and old props. Cons: violates AD-015, W6, C1/C2/C6/C9 and the reference props/defaults; no theme
  parity or folder layout.
- **P2 at the boundary:** create `src/gantt/components/gantt/{DecafGantt.tsx,theme.ts,README.md,
  DecafGantt.stories.tsx}`; merge all reference types and the 35-slot `ganttTheme` (byte-equal classes, local
  structural group type); reference controlled props/defaults without `columns`/`style`/string `renderBar`; accepted
  reference callbacks plus model-write callbacks and `node`; React 19 `ref` handle and render props; reference root/
  toolbar/states/canvas/detail/help/live markup with composed library controls; 29 stories in one file. Blast radius:
  `src/gantt/**`, component spec and caller migration. Pros: one name, exact reference contract/folder/theme;
  follows every prior component row. Cons: public names change and callers/specs migrate in the row.
- **P3 structural:** wrap the component in a generic `useDecafGantt` hook/service layer shared with future timeline
  entries. Cons: one consumer, no reuse, obscures the reference mapping.

**Judgement:** P2 wins (AD-015, C1/C2/C6/C11, W6, E8 and reference markup). P1 loses naming/folder/contract; P3 loses on
speculative abstraction.

## Fork C - controlled interaction, validation and accessibility

- **P1 minimal and local:** keep the old uncontrolled viewType/internal selected state, old English announcements and
  partial validation, adding only theme/props. Cons: reference controlled model-write behavior, rejection ordering,
  keyboard shortcuts, detail commits and accessible names/live announcements are missing; fails S2.
- **P2 at the boundary:** controlled `items`/`selectedId`/`viewType`/`locale`/`refreshing`; selection/scale clicks emit
  `onSelectedIdChange`/`onViewTypeChange` plus `node.emit` and never self-mutate; one validation path for
  `applyDateChange`/`setProgress`, keyboard, drag and detail with the exact reference reason order; callbacks + node
  emits for the eight upstream outputs; group/autoHeight/today/bar tag/locale/i18n/dark/a11y behavior from the
  reference; read-only selection/detail and focus return. Pros: reference behavior and tests hold in jsdom; standard
  controlled React semantics. Cons: host must apply selection/scale callbacks to see visual changes.
- **P3 structural:** an internal uncontrolled state machine plus optional controlled props (dual mode). Cons: two state
  models, harder SSR/tests, contradicts E4/E7 and the reference controlled README.

**Judgement:** P2 wins (reference interaction contract and controlled React props). P1 loses required behavior; P3
introduces a second state model.

## Fork D - built-in detail model/handler and projected templates

- **P1 minimal and local:** keep only the old projected `renderTaskDetail` React node, no built-in fields/handler/model;
  keep `renderBar` returning a string. Cons: loses the inventory's task detail handler/model, reference prefills,
  commits, milestone single field, rejection error slot and ReactNode bar template; fails AC6/AC12.
- **P2 at the boundary:** port `GanttTaskDetailModel`/`GanttTaskDetailHandler` with the React engine decorators,
  `@uimodel("ngx-decaf-crud-form")`, `@uielement` date/input fields, `@uion`/`@uihandlers`, `RgxRenderingEngine`.
  `getDecorators`, `RgxEventHandler` and `RgxFormControl.setErrors`; create one model/host per edited task, render via
  `DecafRenderer` inside `DecafOffcanvas`, prefill translated fields, drop `end` for milestones, route commits through
  the same validation path, render rejection in the field error slot and `renderTaskDetail` after the fields;
  `renderBar` returns ReactNode through a portal. Pros: reference detail behavior in React, no Angular forms
  dependency, no HTML string sink. Cons: detail tests adapt Angular controls to `RgxFormControl`, and vendor bar
  portals need careful mount/cleanup.
- **P3 structural:** add a shared generic task-edit form engine in `src/lib/` for gantt and future timeline rows.
  Cons: outside ownership, speculative reuse and duplicate of R13 form infrastructure.

**Judgement:** P2 wins (inventory row, reference detail contract, security/no HTML sink and React engine reuse). P1
loses required built-in detail/model features; P3 loses on ownership and YAGNI.

## Fork E - entry surface and registration

- **P1 minimal and local:** keep old aliases/types/leaked mapping exports and register the tag from
  `register-defaults.ts`. Cons: violates W6/E2/E3 and reference public-api (mapping/locale private), edits a W3 shared
  file outside ownership.
- **P2 at the boundary:** `public-api.ts` exports exactly fourteen runtime names (component, explicit registration
  helper, theme, two constants, nine helpers) plus the reference types and props/handle types; `register-gantt.ts`
  adds idempotent `registerGanttComponents()` registering `ngx-decaf-gantt` as `display`, never called at import;
  `index.ts` is a side-effect-free barrel; old aliases/exports/files delete. Pros: matches E2/E3/W6 and sibling entries.
  Cons: old demo/spec imports migrate in the row.
- **P3 structural:** add a shared entry-registration registry/convention in `src/lib/shared` for every entry. Cons:
  outside R28 ownership, program-wide scope, no second consumer needing it now.

**Judgement:** P2 wins (E2/E3/W6, reference surface, sibling entry parity). P1 loses alias/registration rules; P3 loses
on ownership/scope.

## Fork F - styles, shared build files, package and fixed tests

- **P1 minimal and local:** keep old BEM `gantt.css`, do not add Tailwind source, leave package/bundle untouched, update
  only old specs in place. Cons: old CSS classes/colors remain (C4), shipped core `styles.css` lacks gantt utilities,
  no C1 component spec path/theme parity/packaging proof, old test names/counts remain.
- **P2 at the boundary:** delete old `gantt.css`; add palette-only `src/gantt/gantt.vendor.css` for dhtmlx internal
  selectors (reference SCSS equivalent), keep `./gantt/styles.css` export and bundle block, add `@source` to
  `src/tailwind.lib.css` and regenerate `src/assets/core.css` in the final shared commit; migrate demo imports/props;
  add/rewrite the nine fixed specs (119 tests) and delete old `tests/unit/gantt.spec.tsx`; leave package/dependency
  entries unchanged and optional date peers flagged. Pros: shipped styling works, vendor internals stay scoped,
  reference tests and parity/packaging/security guards cover the row. Cons: final shared commit must be serialized
  with other rows' `tailwind.lib.css`/core edits.
- **P3 structural:** build a new per-entry CSS compiler pipeline or remove dhtmlx reliance from styles entirely.
  Cons: shared build infrastructure outside ownership, no need, and dhtmlx internal DOM still needs vendor CSS.

**Judgement:** P2 wins (C4, zero-setup shipped styles, vendor needs, fixed tests). P1 loses styling/guards; P3 loses on
ownership and scope.
