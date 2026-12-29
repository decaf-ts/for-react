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

None of the R03 reference paths changed: `src/lib/services/NgxFormService/**`, `src/lib/shared/ValidatorFactory.ts`,
`src/lib/shared/tokens.ts`, `src/lib/directives/form/**`, `src/lib/directives/form-field/**`,
`src/lib/directives/form-selector-field/**`, `src/lib/directives/parent-component/**`,
`src/lib/engine/contract/form-display-elements-contract.spec.ts`,
`src/lib/engine/contract/read-delete-no-form-group-contract.spec.ts`, and the form-control part of
`src/lib/engine/contract/node-change-dispatch-contract.spec.ts`. `inventory.md` now records the R03 note beside the R02 note;
this plan records `dade7939`.

Reference sizes used for the plan:
- `src/lib/services/NgxFormService/NgxFormService.ts` (1052 lines) and `NgxFormService.spec.ts` (990 lines).
- `src/lib/shared/ValidatorFactory.ts` (301 lines) and `ValidatorFactory.spec.ts`; `src/lib/shared/tokens.ts` (18 lines).
- `src/lib/directives/form/form.directive.ts` (352 lines), `form-field/form-field.directive.ts` (738 lines),
  `form-field/config.ts` (51 lines), `form-selector-field/form-selector-field.directive.ts` (127 lines),
  `parent-component/parent-component.directive.ts` (149 lines).
- `src/lib/engine/contract/form-display-elements-contract.spec.ts` (409 lines) and
  `read-delete-no-form-group-contract.spec.ts` (137 lines).
