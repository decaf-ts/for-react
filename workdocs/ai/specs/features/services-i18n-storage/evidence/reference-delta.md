# Reference delta - for-angular since the roadmap commit

- Roadmap recorded reference: `b618a724` (`DECAF-26_newForAngular`).
- Reference at planner run: `dade7939` (HEAD of `DECAF-26_newForAngular`).
- Commits between them: `dade7939 DECAF-26 fix(menu): space and size of the group titles`.

Changed files between `b618a724..dade7939`:

```
src/assets/core.css
src/lib/components/imenu/README.md
src/lib/components/menu/README.md
src/lib/components/menu/menu.component.spec.ts
src/lib/components/menu/theme.ts
```

None of the R02 reference paths changed: `src/lib/services/**`, `src/lib/i18n/**`, `src/lib/pipes/**`,
`src/lib/storage/**`, `src/lib/utils/index.ts`, `src/lib/directives/base/**`, `src/lib/shared/helpers.ts`.
`inventory.md` now records the snapshot commit and this delta. The R02 plan records `dade7939`.

Reference sizes used for the plan:
- `src/lib/i18n/data/en.json` and `pt.json`: 3085 lines each.
- `src/lib/storage`: `constants.ts`, `crypto.ts`, `interfaces.ts`, `NgxStorage.ts`, `NgxIndexedDbKeyProvider.ts`,
  `NgxPassphraseKeyProvider.ts`, `index.ts` plus three specs.
- `src/lib/directives/base`: `base.directive.ts` (1136 lines) and `helpers.ts` (58 lines).
- `src/lib/shared/helpers.ts`: 1093 lines; the for-react `src/lib/utils/helpers.ts` lacked `isFormOperation`,
  `getComponentFinalTitle`, `sanitizeHtml`, `mapperProperty`, `resolveAcceptAttribute`, `validateFileConstraints`,
  `copyToClipboard`, `escapeHtml`, `isObject`, `getInObject`, `isDefinitionVisibilityHidden`, `resolveDefinitionVisibility`,
  `resolveFormLayoutGap`, `mergeTheme` and `getWindow` (from `window.ts`).
