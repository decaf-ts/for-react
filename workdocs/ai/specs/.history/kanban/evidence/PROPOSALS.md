# Shape proposals - R26 kanban

Three lenses for each shape fork, written before judging. Lens P1 = minimal and local (smallest change at the point of
the symptom); P2 = at the boundary (where the data or the call enters the system); P3 = structural (what removes the
whole class of failure).

## Fork A - drag-and-drop vendor and pointer drag boundary

- **P1 (minimal and local):** keep the current `@dnd-kit` wiring exactly as it is (DndContext + useSortable +
  useDroppable + DragOverlay in the old components) and only rename classes/props around it. Pros: smallest code
  change. Cons: the drag maths and event names stay mixed into the old shape; the reference column contract
  (`cardDroppedEvent` carrying `previousDropListId`/`dropListId`/indices) never exists as a boundary, so board
  validation and rejection reasons cannot be proven isolation from the DOM.
- **P2 (chosen, at the boundary):** keep `@dnd-kit/core` + `@dnd-kit/sortable` (POLICY P2 mapping of the
  Angular-exclusive `@angular/cdk/drag-drop`, already regular dependencies, no change), and put the drop boundary at
  the reference event: the column exposes the droppable id `${instanceId}-${columnId}-drop` and emits
  `cardDroppedEvent { previousDropListId, dropListId, previousIndex, currentIndex, task }`; the board parses the ids
  and runs the single reference validation path (`handleCardDrop` -> rejection table -> `resolveMoveIndices` ->
  commit). Pointer dragging uses dnd-kit (`PointerSensor` distance 4, `closestCorners`, `DragOverlay`); keyboard
  interaction is the board's own state machine, not dnd-kit's `KeyboardSensor`. Blast radius: `src/kanban/**` only.
  Pros: reference ids and payloads preserved; one validation path for pointer, move buttons and keyboard; dnd-kit
  stays loaded only by `./kanban`. Cons: `@angular/cdk/drag-drop` CDK host classes do not exist, so the dropzone
  receiving/dragging feedback must be driven by marker classes (Flags/decisions below).
- **P3 (structural):** build a generic drag-and-drop adapter under `src/lib/` shared by kanban, scrum, gantt and
  storyboard. Blast radius: a shared module outside R26 ownership (`scopes.json` scope `src/lib/` is R16/R01/R08),
  four speculative consumers. Cons: a shared abstraction designed for one row while other entries keep their own
  vendors; crosses ownership.

## Fork B - styling: theme files, old stylesheet and shipped utilities

- **P1 (minimal and local):** keep `src/kanban/kanban.css`, keep `./kanban/styles.css` and the bundle entry, and add
  theme.ts constants that repeat the old CSS class names. Pros: no shared file touched. Cons: violates C2/C4 (theme
  class strings must come from for-angular byte for byte; old component CSS is deleted), keeps a hand-written
  stylesheet next to Tailwind theme maps, and the two sources drift.
- **P2 (chosen, at the boundary):** port the three reference `theme.ts` files byte for byte (Tailwind utilities
  including `dark:` over `dcf-palette-dark`, forced-colors and reduced-motion variants), delete `src/kanban/kanban.css`,
  add `@source "./kanban/**/*.{ts,tsx}";` to `src/tailwind.lib.css` and regenerate `src/assets/core.css` so the shipped
  zero-setup `styles.css` carries the entry utilities, remove the `./kanban/styles.css` export and its
  `scripts/bundle-styles.mjs` block, and update the demo import and README import lines. Blast radius: `src/kanban/**`
  plus five W3 shared files in the final commit. Pros: one styling source matching every other component row; parity
  spec can deep-equal the reference; consumers keep using `@decaf-ts/for-react/styles.css`. Cons: removes a public
  stylesheet subpath export (version 0.0.1, W6); requires R05-scope files in the final commit (flagged).
- **P3 (structural):** a per-entry Tailwind build that emits `lib/kanban/styles.css` from the entry sources. Blast
  radius: new build script plus per-entry config, W3 shared; one entry now. Cons: new build machinery for classes
  the root `styles.css` already ships once `@source` points at the entry.

## Fork C - names, public surface and component contracts

- **P1 (minimal and local):** keep `KanbanBoard`/`KanbanCard`/`KanbanColumn` and the 14-key public surface, adding
  only the new theme and translations. Pros: no caller/test break. Cons: violates AD-015 (`Decaf<Name>`), W6 (no
  aliases), and the reference public surface (internal move helpers stay private); leaves scrum and demo on a
  for-react-only API.
- **P2 (chosen, at the boundary):** reference contracts adapted to React per POLICY: `DecafKanbanBoard`,
  `DecafKanbanCard`, `DecafKanbanColumn`; three render props `renderCard`, `renderColumnHeader`, `renderEmpty`
  replacing the Angular template directives (E11); reference props/defaults/unions with controlled React props
  instead of writable models; outputs as `on<Name>` callbacks plus `node?.emit('<referenceOutputName>', payload)`
  (E4/E8); `node?: IRgxNode` replaces the Angular `handlers`/`events` registries; `uid` from a stable React `useId`
  instead of `generateRandomValue()` (C9); an explicit idempotent `registerKanbanComponents()` registering the three
  `ngx-decaf-*` tags as `display` (E2/E3); public surface of 8 runtime names (`DecafKanbanBoard`, `kanbanBoardTheme`,
  `DecafKanbanCard`, `kanbanCardTheme`, `DecafKanbanColumn`, `kanbanColumnTheme`, `kanbanConfigFromFields`,
  `registerKanbanComponents`) plus types; old names, aliases and internal helpers removed. Blast radius: the entry
  plus the W2 caller updates in `src/scrum`, `demo` and their tests. Pros: matches AD-015, C6, C9, E2/E3/E4/E8/E11 and
  W6. Cons: caller/selector updates (R27/R33-owned files edited minimally, flagged).
- **P3 (structural):** a generic template-slot abstraction or drag-state machine shared by every interactive component
  under `src/lib/hooks`. Blast radius: shared engine layer owned by other rows; one consumer now. Cons: speculative
  reuse and ownership crossing.

## Fork D - CDK-only style selectors and the column root

- **P1 (minimal and local):** edit the copied theme strings so the dropzone and card use dnd-kit/React selectors
  instead of `.cdk-drop-list-*`, and render the column as a plain `div` with the old classes. Pros: styles work with
  no marker classes. Cons: breaks byte-for-byte theme parity (C2, parity spec) and stops composing `DecafCard`.
- **P2 (chosen, at the boundary):** keep the theme strings byte for byte; the column puts the marker classes
  `cdk-drop-list-receiving` / `cdk-drop-list-dragging` on the dropzone while dnd-kit reports over/dragging so the
  reference arbitrary-variant rules in `kanbanColumnTheme.dropzone` apply unchanged; the `DragOverlay` preview card
  uses `kanbanCardTheme.dragPreview`; the column composes `DecafCard` (`size="blank"`, `borders`, `divider={false}`)
  inside a semantic wrapper `div` that carries `role="group"`, `data-column-id`, `data-column-title` and
  `aria-labelledby` because `DecafCard` does not forward arbitrary ARIA/data attributes. Blast radius: the three
  components. Pros: theme parity intact, reference DOM semantics preserved, library controls composed (C5).
  Cons: one wrapper element around `DecafCard` and synthetic `cdk-*` marker class names (documented).
- **P3 (structural):** add attribute passthrough to `DecafCard` (and every lib component) so wrappers disappear.
  Blast radius: `src/lib/components/card` shared component across every row; R07-owned. Cons: shared API change
  outside R26 ownership for a presentational wrapper.

## Judgement

Chosen lens: **P2 (at the boundary)** for all four forks.

DECISION FLAGGED FOR REVIEW: R26 planned and built in parallel with R16 (roadmap lists R26 depends on R16) vs waiting
for R16 - every composed library piece, both catalogs with the `component.kanban.*` keys, `@dnd-kit` dependencies and
the `./kanban` export map already exist at the base commit, and the owner explicitly authorizes waiting-free parallel
component rows.

DECISION FLAGGED FOR REVIEW: no component exclusion - `@angular/cdk/drag-drop` is Angular-exclusive with no
framework-neutral core, and POLICY P2 already maps it to `@dnd-kit/core` + `@dnd-kit/sortable` (already regular
dependencies, already used by the current kanban) vs substituting another vendor or excluding kanban - the program
policy decided this vendor relation; no other reference dependency is Angular-exclusive without a for-react equivalent
(`@ngx-translate/core` -> `useTranslate`, `@angular/core` -> React, `@decaf-ts/for-angular` pieces -> shipped library
components).

DECISION FLAGGED FOR REVIEW: public surface trimmed to 8 runtime names plus types (internal move helpers move to
`src/kanban/components/kanban-board/kanban-board.utils.ts` and leave the public API) vs keeping the old 14-key
surface - the reference `public-api.ts` states "Internal move helpers stay private" and the old names violate AD-015
and W6.

DECISION FLAGGED FOR REVIEW: delete `src/kanban/kanban.css` and remove the `./kanban/styles.css` export, add
`@source "./kanban/**/*.{ts,tsx}";` to `src/tailwind.lib.css`, regenerate `src/assets/core.css`, and drop the kanban
block in `scripts/bundle-styles.mjs` (W3 shared, R05 scope) vs keeping the hand-written stylesheet and export - C2/C4
require byte-equal reference themes and deletion of the old CSS; the shipped `styles.css` carries the utilities once
sourced.

DECISION FLAGGED FOR REVIEW: reference CDK-only theme selectors stay byte-equal; the column adds the marker classes
`cdk-drop-list-receiving` / `cdk-drop-list-dragging` from dnd-kit state and wraps `DecafCard` in a semantic `div`
carrying `role="group"`, `data-column-id`, `data-column-title`, `aria-labelledby` (DecafCard has no attribute
passthrough) vs editing theme strings or replacing DecafCard with a plain div - preserves C2 parity and C5
composition.

DECISION FLAGGED FOR REVIEW: W2 caller edits in R27/R33-owned files are minimal (`src/scrum/SprintBoard.tsx`,
`src/scrum/Backlog.tsx`, `demo/pages/KanbanPage.tsx`, `demo/main.tsx`, `src/scrum/README.md`, `tests/unit/scrum.spec.tsx`,
`tests/playwright/kanban-*`) vs leaving them on the removed names/classes - W2 requires updating import/call when a
symbol is removed and the branch stays green at every commit (W5).
