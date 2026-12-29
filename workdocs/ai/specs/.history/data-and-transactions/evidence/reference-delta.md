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

None of the R04 reference paths changed: `src/lib/handlers/**`, `src/lib/directives/repository/**`,
`src/lib/directives/model/**`, `src/lib/directives/list/**`, `src/lib/engine/helpers.ts`,
`src/lib/engine/decorators.ts`, `src/lib/shared/SessionRamAdapter.ts`, `src/lib/shared/providers.ts`,
`src/lib/utils/DecafFakerRepository.ts`, `src/lib/shared/interfaces.ts`, `src/lib/shared/types.ts` and
`src/lib/shared/constants.ts`. `inventory.md` records the R04 note beside the R02/R03 note; this plan records
`dade7939`.

Reference sizes used for the plan:
- `src/lib/handlers/NgxEventHandler.ts` (115 lines) and `NgxEventHandler.spec.ts` (80);
  `NgxTransactionHandler.ts` (720) and `NgxTransactionHandler.spec.ts` (660).
- `src/lib/directives/repository/repository.directive.ts` (652), `config.ts` (56) and spec (193).
- `src/lib/directives/model/model.directive.ts` (266) and spec (828).
- `src/lib/directives/list/list.directive.ts` (1132) and spec (671).
- `src/lib/shared/SessionRamAdapter.ts` (265) and spec; `providers.ts` (348) and spec;
  `interfaces.ts` (1050), `types.ts` (628), `constants.ts`.
- `src/lib/engine/helpers.ts` (138), `decorators.ts` (205), `utils/DecafFakerRepository.ts` (122).
