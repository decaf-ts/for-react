# Reference delta - R07 surfaces

- Reference checkout: `../for-angular`, branch `DECAF-26_newForAngular`, HEAD
  `dade79394ce1abcf4edcb0c17399b630f8a09f9b` (`dade7939 DECAF-26 fix(menu): space and size of the group titles`).
- The roadmap records `b618a724`; the branch moved to `dade7939` before R02 and `inventory.md` already carries the
  `dade7939` snapshot note (`inventory.md:3-6`). R06 also recorded `dade7939` in its plan and evidence.
- `git -C ../for-angular diff --stat b618a724..dade7939 -- src/lib/components/card src/lib/components/container
  src/lib/components/alert src/lib/components/empty-state src/lib/components/image` printed nothing: no R07 reference
  path changed between the two commits. The inventory snapshot at `dade7939` stays true and needs no new update.
- `git -C ../for-angular diff --stat b618a724..dade7939` touched only
  `src/assets/core.css`, `src/lib/components/imenu/README.md`, `src/lib/components/menu/README.md`,
  `src/lib/components/menu/menu.component.spec.ts` and `src/lib/components/menu/theme.ts` - none of them an R07 path.
- R07 reference paths inspected at `dade7939` (read-only):
  - `src/lib/components/card/{card.component.ts,card.component.html,card.component.scss,card.component.spec.ts,card-base-directive.contract.spec.ts,card.stories.ts,theme.ts,README.md}`
  - `src/lib/components/container/{container.component.ts,container.component.html,container.component.scss,container.component.spec.ts,container.stories.ts,theme.ts,README.md}`
  - `src/lib/components/alert/{alert.component.ts,alert.component.html,alert.component.scss,alert.component.spec.ts,alert-base-directive.contract.spec.ts,alert.stories.ts,theme.ts,README.md}`
  - `src/lib/components/empty-state/{empty-state.component.ts,empty-state.component.html,empty-state.component.scss,empty-state.component.spec.ts,empty-state.stories.ts,theme.ts,README.md}`
  - `src/lib/components/image/{image.component.ts,image.component.html,image.component.spec.ts,image.theme.ts,image-grid.theme.ts,image.stories.ts,README.md}`
  - `src/lib/components/image/responsive-image/`, `two-column-image-grid/` and `three-column-image-grid/`
  - `src/lib/components/{list/list.component.html,table/table.component.html}` (the `ngx-decaf-empty-state` callers)
  - `src/lib/shared/types.ts` (`ElementBoxShadow`, `ToastLayout`, `ToastColor`, `IToastButton`, `IToastEventDetail`,
    `ElementPosition`, `FlexPosition`), `src/lib/shared/constants.ts` (`ElementPositions`, `RouteDirections`)
  - `src/lib/security-probes/fa1-empty-state-xss.probe.spec.ts`, `src/assets/images/grid-image/image-0{1..6}.svg`
  - `src/lib/directives/base/base.directive.ts` (the inherited inputs/outputs the three base-derived components use)
- Reference shape delta observed for the row:
  - None of the five image components is `@Dynamic()` registered or extends the base directive; only the card and
    its four companions, the container, the alert and the empty state are registered tags (8 tags).
  - Only the empty state uses an Ionic element (`ion-spinner`, POLICY I3); the card, container, alert and images have
    none.
  - The container sheet is compiled with `ViewEncapsulation.None` and carries a palette contract (never `@use` the
    full theme); for-react ports the plain CSS rules with literal breakpoint media queries and keeps the no-palette
    guard.
  - The alert enter/leave keyframes live in `alert.component.scss` driven by Angular `animate.enter`/`animate.leave`;
    for-react keeps the class strings and keyframes with a React leaving state (door 4 of `plan.md`).
  - The fixed image components reference `/assets/images/grid-image/image-0N.svg`; for-react had no
    `src/assets/images/` folder, so R07 copies the six SVGs and ships them under `lib/assets/`.
