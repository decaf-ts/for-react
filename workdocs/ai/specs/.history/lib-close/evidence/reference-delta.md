# Reference delta - R16 lib-close

- Reference checkout: `../for-angular`, branch `DECAF-26_newForAngular`, HEAD
  `285fee53321e29ddbbb66ff312ebe9fd149a1342` (`DECAF-26 fix(graph): keep cleared literal ports empty on save`),
  inspected 2026-12-30, read-only committed state.
- The roadmap records `b618a724`. `git -C ../for-angular diff --stat b618a724..HEAD -- src/lib/public-apis.ts
  src/lib/components/index.ts src/lib/for-angular-common.module.ts` printed only `src/lib/components/index.ts | 3 +`:
  the three added lines are `export * from './context-menu/context-menu.component';`,
  `export * from './context-menu/theme';` and `export * from './dialog/dialog.component';` - post-pin components with
  no for-react source in the program, not part of R16's port.
- Broader `src/lib/engine` delta from the pin (not an R16 barrel contract): `NgxRenderingEngine.ts` (+12/-2) changes
  `readCurrent` to unwrap any Angular signal with `isSignal` and tolerate NG0950; `NgxRenderingEngine.spec.ts` (+100)
  adds the signal tests; `src/lib/engine/contract/route-handlers-contract.spec.ts` (+16/-8) adjusts route-handler
  expectations. None changes the registry/defaults/barrel shape R16 ports.
- Reference files inspected at `285fee53`:
  - `src/lib/public-apis.ts`: exports `VERSION`, `./components`, `./directives`, `./engine`,
    `./for-angular-common.module`, `./guards`, `./handlers`, `./i18n`, `./link`, `./pipes`, `./services`, `./shared`,
    `./storage`, `./text`, `./utils`; it has no `src/lib/index.ts` or `src/index.ts` counterpart.
  - `src/lib/components/index.ts`: exports component modules and a subset of theme modules; it has no
    `register-defaults.ts`, no host-style `src/lib/model-builder/` (for-react adds these per AD-012 and inventory).
  - `src/lib/for-angular-common.module.ts`: `ForAngularCommonModule` Angular module with `forRoot()` and
    `@NgModule`; inventory line 328 marks it `do not port` for R16.
  - `src/lib/shared/dynamic-components.ts`: `provideDecafDynamicComponents(...components)` returns the constructor
    list for Angular `providers`; for-react keeps `for-react-common.ts` but its old no-op
    `provideDynamicComponents` has no callers and is not needed by React registration (door 1/assumption).
  - `src/lib/engine/NgxRenderingEngine.ts`: static registration/readers reference; for-react's strict registry
    (`RgxRenderingEngine.registerComponent`, `RgxComponentRegistry.registerStrict`) already ports the E2/E3 shape in
    R01, so R16 only removes the legacy `RgxComponentRegistry.register` path.
- Reference component/theme surface observation: `for-angular/src/lib/components/index.ts` exports theme modules for
  context-menu, crud-field, editable-table, input-field, pin, range, loading, progress and spinner only; for-react
  has a `theme.ts` in every component folder per the C2 contract. R16 exports all 64 for-react theme modules from
  the components barrel (flagged decision) rather than copying the reference's partial list.
- No reference `@Dynamic()` list, directive inheritance or NgModule is ported; those are the old Angular pieces that
  R16 deletes from `src/lib/engine/`.
