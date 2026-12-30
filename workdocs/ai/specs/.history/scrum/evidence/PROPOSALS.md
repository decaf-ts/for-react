# Shape proposals - R27 scrum

Three lenses for each shape fork, written before judging. Lens P1 = minimal and local (smallest change at the point of
the symptom); P2 = at the boundary (where the data or the call enters the system); P3 = structural (what removes the
whole class of failure).

## Fork A - select composition and controlled interaction

- **P1 (minimal and local):** keep the native `<select>` elements in `SprintSelector.tsx` / `Backlog.tsx` and add the
  new props, translated strings and CSS classes around them. Pros: smallest change, no dependency on R11 `DecafSelect`.
  Cons: violates C5 (compose library controls with the reference selection) and C12 (the reference renders
  `ngx-decaf-select`, whose combobox semantics, options and focus indicator the reference specs assert); leaves two
  different select controls in the product; the reference accessibility cases (combobox focus indicator, option list,
  described-by wiring) cannot be proven on a native select.
- **P2 (chosen, at the boundary):** render the R11 `DecafSelect` in controlled mode in both places. The sprint
  selector passes `control`/`label`/`placeholder`/`options`/`controlled`/`disabled`/`ariaDescribedBy` and keeps the
  host `selectedSprintId` as its `value`; the backlog assignment select is wrapped in `theme.control`, named through
  `component.scrum.backlog.assignment_name` and stops pointer/touch/keyboard events at its wrapper. The components
  normalize the raw change detail (`{ value, event }`) into the reference value and emit the typed events. Blast
  radius: `src/scrum/**`. Pros: one select control across the product, reference ARIA/status semantics preserved, no
  new vendor (Ionic stays inside `DecafSelect` exactly as R11 shipped it). Cons: relies on `DecafSelect`'s controlled
  contract and its focus/described-by props (verified in `DecafSelect.tsx` and its props).
- **P3 (structural):** build a scrum-specific combobox/select adapter under `src/lib/` shared with other pickers.
  Blast radius: shared library owned by R11/R16; speculative consumer. Cons: crosses ownership and duplicates
  `DecafSelect`.

## Fork B - styling: theme files, old stylesheet and shipped utilities

- **P1 (minimal and local):** keep `src/scrum/scrum.css`, keep `./scrum/styles.css` and the bundle entry, and add
  `theme.ts` constants that repeat the old class names. Pros: no shared file touched. Cons: violates C2/C4 (theme class
  strings must come from for-angular byte for byte; old component CSS is deleted), keeps a hand-written stylesheet next
  to Tailwind theme maps, and the two sources drift.
- **P2 (chosen, at the boundary):** port the three reference `theme.ts` files byte for byte (Tailwind utilities
  including `dark:` over `dcf-palette-dark`, forced-colors and reduced-motion variants), delete
  `src/scrum/scrum.css`, add `@source "./scrum/**/*.{ts,tsx}";` to `src/tailwind.lib.css` and regenerate
  `src/assets/core.css` so the shipped zero-setup `styles.css` carries the entry utilities, remove the
  `./scrum/styles.css` export and its `scripts/bundle-styles.mjs` block, and update the demo import and README import
  lines. Blast radius: `src/scrum/**` plus five W3 shared files in the final commit. Pros: one styling source matching
  every other component row; parity spec can deep-equal the reference; consumers keep using
  `@decaf-ts/for-react/styles.css`. Cons: removes a public stylesheet subpath export (version 0.0.1, W6); requires
  R05/R26-scope files in the final commit (flagged); R26 edits the same shared files in its final commit, so R27's
  shared commit must follow R26's.
- **P3 (structural):** a per-entry Tailwind build that emits `lib/scrum/styles.css` from the entry sources. Blast
  radius: new build script plus per-entry config, W3 shared; one entry now. Cons: new build machinery for classes the
  root `styles.css` already ships once `@source` points at the entry.

## Fork C - names, public surface and component contracts

- **P1 (minimal and local):** keep `Backlog`/`SprintBoard`/`SprintSelector` and the 8-key surface, adding the themes
  and translations around them. Pros: no caller/test break. Cons: violates AD-015 (`Decaf<Name>`), W6 (no aliases),
  and the reference public surface (themes, constant and helper are separate entry exports; no registration function is
  mandatory from POLICY E2); leaves the demo and tests on a for-react-only API.
- **P2 (chosen, at the boundary):** reference contracts adapted to React per POLICY: `DecafSprintSelector`,
  `DecafScrumSprintBoard`, `DecafScrumBacklog`; reference props/defaults/unions with controlled React props instead of
  writable models (`readonly` keeps the reference input name, no `readOnly` alias); `renderCard` render prop replacing
  the Angular card template projection (E11); outputs as `on<Name>` callbacks plus
  `node?.emit('<referenceOutputName>', payload)` (E4/E8); `node?: IRgxNode` replaces the Angular `handlers`/`events`
  registries; `uid` from a stable React `useId` instead of `generateRandomValue()` (C9); an explicit idempotent
  `registerScrumComponents()` registering the three `ngx-decaf-*` tags as `display` (E2/E3); public surface of 9
  runtime names (`DecafSprintSelector`, `sprintSelectorTheme`, `DecafScrumSprintBoard`, `scrumSprintBoardTheme`,
  `DecafScrumBacklog`, `scrumBacklogTheme`, `SCRUM_BACKLOG_COLUMN_ID`, `scrumSprintIdOf`, `registerScrumComponents`)
  plus types; old names and aliases removed. Blast radius: the entry plus the W2 caller updates in the demo page and
  its tests. Pros: matches AD-015, C6, C9, E2/E3/E4/E8/E11 and W6. Cons: caller/selector updates (R33-owned demo page
  edited minimally, flagged).
- **P3 (structural):** a generic controlled-field adapter/template-slot abstraction shared by every composed component
  under `src/lib/hooks`. Blast radius: shared engine layer owned by other rows; one consumer now. Cons: speculative
  reuse and ownership crossing.

## Fork D - sprint board and backlog composition with the R26 kanban board

- **P1 (minimal and local):** re-implement the sprint board/backlog markup around a reused card list without the R26
  `DecafKanbanBoard`, or wait on the old `KanbanBoard` name. Pros: no R26 dependency. Cons: violates C5/E11 and the
  reference composition (both scrum boards are thin wrappers over `/kanban`); breaks the roadmap dependency and the
  old name no longer exists on the shared tree.
- **P2 (chosen, at the boundary):** both components compose `DecafKanbanBoard` (R26 approved contract): the sprint
  board passes the sprint-scoped items and the same `config` plus a wrapped `renderCard` and re-emits five task
  callbacks with `sprintId`; the backlog passes the backlog-scoped items and a one-column `KanbanConfig` with
  `SCRUM_BACKLOG_COLUMN_ID`, wraps each card through `renderCard` (theme card wrapper, data hook, caller render prop
  or title, assignment `DecafSelect` below) and maps reorders/rejections/selections. Blast radius: the two components
  plus the W2 caller updates. Pros: one drag/keyboard engine, the reference `renderCard` projection semantics, no
  duplicated dnd wiring, stable `data-kanban-task-id` hooks preserved. Cons: hard dependency on R26 landing first
  (flagged; the implementation starts after R26's kanban slices).
- **P3 (structural):** a generic "projected card + header slot" wrapper under `src/lib/` shared across entries. Blast
  radius: shared library owned by other rows; speculative. Cons: crosses ownership; R26 already exposes the render
  props needed.

## Judging

Rubric: right boundary, blast radius, testability, smallest diff.

- Fork A: P2 wins (reference control and ARIA semantics; `DecafSelect` already shipped).
- Fork B: P2 wins (C2/C4 parity; one stylesheet source; matches R26 precedent).
- Fork C: P2 wins (AD-015/W6/reference surface; explicit entry registration per POLICY E2).
- Fork D: P2 wins (reference composition over the approved R26 contract; no duplicated drag engine).
