# Reference delta - R08 layout-and-positioning

- Reference checkout: `../for-angular`, branch `DECAF-26_newForAngular`, HEAD
  `dade79394ce1abcf4edcb0c17399b630f8a09f9b` (`dade7939 DECAF-26 fix(menu): space and size of the group titles`).
- The roadmap records `b618a724`; the branch moved to `dade7939` before R02 and `inventory.md` already carries the
  `dade7939` snapshot note (`inventory.md:3-6`). R06 and R07 also recorded `dade7939` in their plans and evidence.
- `git -C ../for-angular diff --stat b618a724..dade7939 -- src/lib/components/layout src/lib/components/dropdown
  src/lib/components/tab src/lib/directives/grid src/lib/directives/overlay-panel src/lib/directives/tooltip
  src/lib/directives/visible-when src/assets/theme/utils` printed nothing: no R08 reference path changed between
  the two commits. The inventory snapshot at `dade7939` stays true and needs no new update.
- `git -C ../for-angular diff --stat b618a724..dade7939` touched only
  `src/assets/core.css`, `src/lib/components/imenu/README.md`, `src/lib/components/menu/README.md`,
  `src/lib/components/menu/menu.component.spec.ts` and `src/lib/components/menu/theme.ts` - none of them an R08 path.
- R08 reference paths inspected at `dade7939` (read-only):
  - `src/lib/components/layout/{layout.component.ts,layout.component.html,layout.component.scss,layout.component.spec.ts,layout.decorator.spec.ts,layout.helpers.ts,layout.helpers.spec.ts,layout.stories.ts,theme.ts,README.md}`
  - `src/lib/components/layout/{grid,flex,col}/{*.component.ts,*.component.html,*.component.scss,*.component.spec.ts,theme.ts,README.md}` and `grid/flex` stories
  - `src/lib/components/dropdown/{dropdown.component.ts,dropdown.component.html,dropdown.component.spec.ts,dropdown.stories.ts,theme.ts,README.md}` and `dropdown/item/{dropdown-item.component.ts,dropdown-item.component.html,dropdown-item.component.spec.ts,theme.ts,README.md}`
  - `src/lib/components/tab/{tab.component.ts,tab.component.html,tab.component.spec.ts,tab.stories.ts,theme.ts,README.md}`
  - `src/lib/directives/grid/{grid.directive.ts,grid.directive.spec.ts,constants.ts,helpers.ts,interfaces.ts,README.md}`
  - `src/lib/directives/overlay-panel/{overlay-panel.directive.ts,overlay-panel.directive.spec.ts,overlay-panel.helpers.ts,README.md}`
  - `src/lib/directives/tooltip/{tooltip.directive.ts,tooltip.directive.spec.ts,config.ts,tooltip.stories.ts,README.md}`
  - `src/lib/directives/visible-when/{visible-when.directive.ts,visible-when.directive.spec.ts,config.ts}`
  - `src/assets/theme/utils/{grid,width,flex,visibility,tooltip}.scss`, `src/assets/theme/{breakpoints,variables}.scss`
  - `src/lib/shared/types.ts` (`TooltipColor`, `LayoutGridGap`), `src/lib/shared/interfaces.ts` (`ITooltipConfig`),
    `src/lib/directives/base/base.directive.ts`, `src/lib/directives/parent-component/parent-component.directive.ts`,
    `src/lib/components/table/table.component.html` (the `[ngx-decaf-tooltip]` caller)
- Reference shape delta observed for the row:
  - `@Dynamic()` registered components are layout, grid, flex, col and tab (5 tags). Dropdown, dropdown item, the
    tooltip directive and the visible-when directive are not registered tags.
  - Only grid/flex/col/layout extend no base directive; layout and dropdown extend `DcfBaseDirective` (the
    `enableDarkMode` input); tab toggles `dcf-palette-dark` on its host through the media service without an
    `enableDarkMode` input.
  - The layout stylesheet and the grid/flex/width/visibility utility sheets live in the global theme SCSS in
    for-angular; R05 copied only the theme tokens, breakpoints, variables and Ionic overrides, so for-react has no
    definition for `dcf-grid*`, `dcf-width-*`, `dcf-flex*`, `dcf-hidden` or `dcf-tooltip` today (the R07 review noted
    the missing `dcf-flex*` utilities).
  - No Ionic element exists in the R08 components (POLICY I3 lists none for R08).
  - The tooltip directive inspects the rendered host DOM after render to write role/name attributes and appends the
    bubble inside the host; the legacy for-react `RgxTooltip` is an always-rendered inline span with no
    hover/focus behaviour and no theme, and `ITooltipConfig.position` in `src/lib/engine/interfaces.ts` accepts
    `left`/`right` and lacks `color` and `announce`.
  - Layout and dropdown read `Router.navigateByUrl` in for-angular; for-react uses the R02 `RgxRouterService`
    through `useRgxBase().router` (same mapping R07 used for the card and empty state).
