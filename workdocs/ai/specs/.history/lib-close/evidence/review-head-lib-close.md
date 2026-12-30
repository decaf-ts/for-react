# Review head - R16 lib-close

Live rerun at the working-tree head on branch `DECAF-895_newForReact`, base commit
`d42839210fd30e6b0f590e90489b445699e421cd`. All commands ran from
`/home/demerson/development/pdm/decaf/decaf-ts/for-react`, sequentially, one heavy command at a
time. No UI screen is added or changed by this row, so no screenshot and no Storybook visual
check apply; the Storybook and demo builds are the build gates only.

## Code index

No Graphify index (`graphify-out/` absent) and no CodeGraph index (`.codegraph/` absent).
`codegraph` answers `not indexed`; the planner's `## Code map` paths were used.

## Proof groups (checks.md)

| Group | Command | Result | Duration |
| --- | --- | --- | ---: |
| Run surface | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/surface.spec.ts` | 1 suite, 11 tests passed | 3615 ms |
| Run libclose | `... tests/unit/lib-close.spec.ts` | 1 suite, 6 tests passed | 1448 ms |
| Run engine | `... tests/unit/engine.spec.ts` | 1 suite, 6 tests passed | 1021 ms |
| Run registry | `... tests/unit/engine/core/registry.spec.tsx` | 1 suite, 9 tests passed | 1268 ms |
| Run rendering | `... tests/unit/rendering.spec.tsx` | 1 suite, 5 tests passed | 1308 ms |
| Run crud | `... tests/unit/components/crud-contract.spec.tsx` | 1 suite, 4 tests passed | 1521 ms |
| Run modal | `... tests/unit/components/{modal,offcanvas,pin-modal}.spec.tsx` | 3 suites, 71 tests passed (modal 27, offcanvas 37, pin-modal 7) | 6043 ms |
| Run exports | `... tests/unit/engine/core/exports.spec.ts` | 1 suite, 6 tests passed | 1252 ms |
| Run theme | `... tests/unit/components/{theme,surfaces,layout}-contract.spec.tsx` | 3 suites, 24 tests passed (8 + 8 + 8) | 1823 ms |
| Run s2 | `... tests/unit/security-f2-html-sinks.spec.tsx tests/unit/security-f3-url-allowlist.spec.tsx tests/unit/barcode-sink-gate.spec.tsx tests/integration/fa1-empty-state-xss.spec.tsx tests/integration/fa2-svg-sanitizer.spec.tsx` | 5 suites, 45 tests passed | 1924 ms |

Fixed counts match `checks.md`: surface 11, lib-close 6, engine 6, registry 9, rendering 5,
crud-contract 4, modal 27, offcanvas 37, pin-modal 7, exports 6, theme-contract 8,
surfaces-contract 8, layout-contract 8.

## Row gates

| Gate | Result | Duration |
| --- | --- | ---: |
| `npm run lint` | exit 0, clean | 8226 ms |
| `npx tsc --noEmit -p tsconfig.json` | exit 0, no output | 6262 ms |
| `npm run test:circular` | exit 0, `no circular dependency was found` | 1195 ms |
| `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | exit 0, `ok: 34 rows, 357 for-angular sources, 25 contracts` | 644 ms |
| `npm run build:prod && npm run test:lib` | exit 0 both; `test:lib OK — 16 esm, 15 cjs and 62 declared targets verified` | 24386 ms |
| `npm run test:all` | exit 0; `Test Suites: 355 passed, 355 total`, `Tests: 3936 passed, 3936 total` | 152352 ms (Jest 151.725 s) |
| `npm run build-storybook` | exit 0; `Vite ✓ built in 16.29s`, `Storybook build completed successfully` | 18356 ms |
| `npm run build:demo` | exit 0; `✓ built in 26.22s` | 26969 ms |

## Leftover and surface spot checks

- `find src/lib/components -name 'Rgx*.tsx' -o -name '*.component.css'` returns only
  `dashboard/RgxDashboard.tsx`, `model-builder/RgxModelBuilder.tsx` and
  `dashboard/dashboard.component.css`.
- `src/lib/engine/` holds no `Rgx*Directive.ts`, `RgxEventHandler.ts` or `DynamicModule.ts`;
  `engine/index.ts` exports `./uidecorators/index.js`, `./routes.js` and `../guards/index.js`.
- `RgxComponentRegistry` has no `register`; the legacy scan over `src`, `tests` and `demo` finds
  no `RgxComponentRegistry.register(` and no removed directive/emitter/module symbol in source.
- `src/lib/components/index.ts` exports 64 `theme.js` modules; `find src/lib -name theme.ts`
  finds 66 (the extra two are `src/lib/text/theme.ts` and `src/lib/link/theme.ts`, outside the
  components barrel and outside the row's 64-theme scope). `DecafMenuList`, `table/useTable.ts`
  and `crud-form/model-props.ts` stay unexported.
- `src/lib/components/register-defaults.ts`: one typed 68-entry table, 16 `field` (the 16 named
  tags) and 52 `display`; the nine unregistered tags are absent; no module-level `registered`
  flag; `RgxRenderingEngine.registerComponent(tag, component, { kind })` loop.
- `workdocs/5-HowToUse.md` and `workdocs/ai/skills/decaf-react-component/SKILL.md` checked in
  full: exact install command, React `>= 19`, Ionic/React Router peers, `setupIonicReact()`,
  `registerDefaultComponents()`, `RgxI18nProvider`, `DecafRenderer`, strict 68-tag 16/52
  statement, custom tags through `RgxRenderingEngine.registerComponent`, and the integrated
  `Decaf*` names plus `register<Entry>Components()` helpers; no `getRgxRenderingEngine().render`,
  no `>= 18`, no `RgxComponentRegistry`, no old component names. The 19 documented entry symbols
  exist in `src/`.
- Sensitive-data scan over the row diff, `tests/unit/lib-close.spec.ts` and the whole
  `workdocs/ai/specs/features/lib-close/` folder: clean (only `password-field` tag names and the
  word "token" in token-report prose).
