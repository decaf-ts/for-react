# Reference delta - R06 primitives

- Reference checkout: `../for-angular`, branch `DECAF-26_newForAngular`, HEAD
  `dade79394ce1abcf4edcb0c17399b630f8a09f9b` (`dade7939 DECAF-26 fix(menu): space and size of the group titles`).
- The roadmap records `b618a724`; the branch moved to `dade7939` before R02 and `inventory.md` already carries the
  `dade7939` snapshot note (`inventory.md:3-6`).
- `git -C ../for-angular diff --stat b618a724..dade7939 -- src/lib/components/button src/lib/components/icon
  src/lib/components/badge src/lib/components/spinner src/lib/components/loading src/lib/components/progress
  src/lib/components/utils/logo src/lib/directives/svg src/lib/text src/lib/link` printed nothing: no R06 reference
  path changed between the two commits. The only commit in the range was the menu component-only change; the
  inventory snapshot already at `dade7939` stays true and needs no new update.
- R06 reference paths inspected at `dade7939` (read-only):
  - `src/lib/components/button/{button.component.ts,button.component.html,button.component.scss,button.component.spec.ts,button.stories.ts,theme.ts,README.md}`
  - `src/lib/components/icon/{icon.component.ts,icon.component.html,icon.component.scss,icon.component.spec.ts,icon.stories.ts,theme.ts,README.md}`
  - `src/lib/components/badge/{badge.component.ts,badge.component.html,badge.component.spec.ts,badge.stories.ts,theme.ts,README.md}`
  - `src/lib/components/spinner/{spinner.component.ts,spinner.component.html,spinner.component.scss,spinner.component.spec.ts,spinner.stories.ts,theme.ts,README.md}`
  - `src/lib/components/loading/{loading.component.ts,loading.component.html,loading.component.scss,loading.component.spec.ts,loading.stories.ts,theme.ts,README.md}`
  - `src/lib/components/progress/{progress.component.ts,progress.component.html,progress.component.scss,progress.component.spec.ts,progress.stories.ts,theme.ts,README.md}`
  - `src/lib/components/utils/logo/{logo.component.ts,logo.component.html,logo.component.scss,logo.component.spec.ts,logo.stories.ts,theme.ts,README.md}`
  - `src/lib/text/{text.component.ts,text.component.html,text.component.spec.ts,text.stories.ts,theme.ts,README.md}`
  - `src/lib/link/{link.component.ts,link.component.html,link.component.spec.ts,link.stories.ts,theme.ts,README.md}`
  - `src/lib/directives/svg/{svg.directive.ts,svg.directive.spec.ts,svg.directive.stories.ts}`
  - `src/lib/shared/types.ts` (palette and size unions, `HTMLFormTarget`, `ILoadingEventDetail`), `src/lib/engine/types.ts` (`DecafEnvConfig`), `src/lib/security-probes/fa2-svg-sanitizer.probe.spec.ts`, `src/lib/components/theme-contract.spec.ts`
- Reference shape delta observed for the row:
  - None of the nine components uses an `ion-*` element (POLICY I3 lists none for R06), so C12 adds no Ionic binding.
  - `DcfSvgDirective` is the only R06 directive; for-react replaces it with the hook `useRgxSvg`.
  - `DcfLogoComponent` reads `DECAF_ENVIRONMENT`; for-react has no injection token and reads the environment through
    `window.ENV` (`BrowserEnvKey`, `src/lib/services/RgxMenuService.ts:202`), recorded as a flagged decision.
