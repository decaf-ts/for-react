# Baseline gates - R25 cron

- Base commit: `d42839210fd30e6b0f590e90489b445699e421cd` (`DECAF-895: docs(handoff): hand off the for-react rewrite
  before R13 run A`, branch `DECAF-895_newForReact`).
- Working tree: holds the uncommitted R13 `crud`, R14 `lists-and-tables`, R15 `routes-page-shell`, R19 `barcode`,
  R21 `code-editor` and R24 `calendar` work plus concurrent delegates' files (375 entries at session start) -
  preserved as-is, not committed and not altered by this planning run.
- Run from `/home/demerson/development/pdm/decaf/decaf-ts/for-react`, 2026-12-30, one heavy command at a time.
- Code index: no Graphify index (`graphify-out/` absent) and no CodeGraph index (`.codegraph/` absent; `codegraph
  explore` answered `no .codegraph/ index exists`). Mapping used the source files and the for-angular reference tree.
- Reference: for-angular `DECAF-26_newForAngular` HEAD `80bb2db404cd56d2f7347ad83dcd7ac2c470dfb9` (read-only; the
  `src/cron/` paths are unchanged from the roadmap pin `b618a724` - `evidence/reference-delta.md`).

| Gate | Command | Result |
| --- | --- | --- |
| Program gate | `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | exit 0, `ok: 34 rows, 357 for-angular sources, 25 contracts` |
| Type-check | `npx tsc --noEmit -p tsconfig.json` | exit 2, 2 errors in `src/agent/components/chat-artifact-editor/ChatArtifactEditor.tsx` (TS2305 `CodeEditor`, TS7006 implicit `any`) - concurrent R21 code-editor caller migration in progress; outside R25 paths, no `src/cron/**` or cron spec error |
| Scoped lint (R25 area) | `npx eslint src/cron tests/unit/cron-builder.spec.tsx tests/unit/cron-selector-field.spec.tsx tests/unit/cron-utils.spec.ts tests/unit/cron-selector.spec.tsx tests/integration/cron-packaging.spec.ts demo/pages/CronPage.tsx` | exit 0, `ESLint: No issues found` |
| Scoped Jest (cron unit) | `NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/cron-builder.spec.tsx tests/unit/cron-selector-field.spec.tsx tests/unit/cron-utils.spec.ts tests/unit/cron-selector.spec.tsx` | exit 0, `Test Suites: 4 passed, 4 total`, `Tests: 95 passed, 95 total`, 2.528 s |

The full `npm run lint`, `npm run test:all`, `npm run test:circular` and the build-only gates (`npm run build:prod`,
`npm run test:lib`, `npm run build-storybook`, `npm run build:demo`) were not re-run by the planner: the role records
the scoped baseline gates, the working tree is shared with concurrent delegates, and the build commands write generated
output outside the allowed planning folder. The implementer runs every row gate (`plan.md` AC30, `checks.md` C25).

**Pre-existing red gate reported:** `npx tsc --noEmit` fails at the base commit on the concurrent R21 code-editor
caller migration (`src/agent/components/chat-artifact-editor/ChatArtifactEditor.tsx` imports `CodeEditor`, which the
R21 delegate is replacing with `DecafCodeEditor`). No R25 path is involved; the R25 implementer does not fix or revert
that file.

Existing behaviour the row touches (included in the scoped runs, all green):

- `src/cron/CronBuilder.tsx` (`CronBuilder`, `CronBuilderComponent`, `RgxCronBuilder`, `CronBuilderProps`,
  `CronBuilderHandle`), `src/cron/CronSelectorField.tsx` (`CronSelectorField`, `CronSelectorFieldComponent`,
  `RgxCronSelectorField`, `CronSelectorFieldProps`, `registerCronComponents`), `src/cron/CronSelector.tsx`
  (`CronSelector`, `CronSelectorComponent`, `RgxCronSelector`, `CronSelectorProps`, `CronSelectorHandle`,
  `CronSelectorFormControlLike`), `src/cron/cron-utils.ts` (`CRON_FIELD_KEYS`, `DEFAULT_CRON`, `DEFAULT_FIELD_VALUES`,
  `DEFAULT_SCHEDULE`, `HOUR_INTERVALS`, `WEEKDAY_OPTIONS`, `buildCronFromFields`, `createTimedCron`,
  `describeCronValue`, `extractTime`, `fieldsFromCron`, `isModeHidden`, `parseIntervalValue`, `resolveCronLocale`,
  `scheduleToCron`, `splitTime`, `visibleModes`), `src/cron/public-api.ts`, `src/cron/index.ts`
- specs in the scoped run: `tests/unit/cron-builder.spec.tsx` (36 cases), `tests/unit/cron-selector-field.spec.tsx`
  (11 cases), `tests/unit/cron-utils.spec.ts` (24 cases), `tests/unit/cron-selector.spec.tsx` (24 cases), and
  `tests/integration/cron-packaging.spec.ts` (3 cases; the 2 built-artifact probes skip until `lib/cron` is built)
- callers the row updates under W2: `demo/pages/CronPage.tsx` (`CronBuilder` and `CronSelector` call-sites),
  `demo/main.tsx:9-11` (imports the three `src/cron/*.css` files that the row deletes)
- library pieces the new components compose (already shipped): `src/lib/hooks/useRgxField.ts:145` (`useRgxField`),
  `src/lib/hooks/useRgxBase.ts:74` (`useRgxBase`), `src/lib/services/RgxContext.tsx:161` (`useTranslate`),
  `src/lib/engine/constants.ts:27` (`ReactEngineKeys.DARK_PALETTE_CLASS`), `src/lib/utils/helpers.ts:35,835,1005`
  (`ThemeOverride`, `copyToClipboard`, `mergeTheme`), `src/lib/components/button/DecafButton.tsx`,
  `src/lib/components/icon/DecafIcon.tsx`, `src/lib/components/form-elements/select/DecafSelect.tsx`,
  `src/lib/components/form-elements/multi-select/DecafMultiSelect.tsx`,
  `src/lib/components/form-elements/error-message/DecafFieldError.tsx`, `src/lib/engine/form-controls.ts`
  (`RgxFormControl`, `RgxFormGroup`), `src/lib/engine/RgxRenderingEngine.tsx:236` (`registerComponent`),
  `src/lib/engine/ComponentRegistry.ts:70` (`registerStrict`), `src/lib/shared/theme-testing.ts:65`
  (`expectThemeOverrideRendered`)
- shipped i18n keys `component.cron_builder.*` and `component.cron_selector.*` exist in both
  `src/lib/i18n/data/en.json` and `src/lib/i18n/data/pt.json` and deep-equal the for-angular catalog values (checked
  with Python JSON comparison; no catalog edit is needed)
- optional peer `cronstrue` `^3.43.0` is already declared in `package.json` `peerDependencies` (optional in
  `peerDependenciesMeta`) and in `devDependencies`, and `cronstrue` 3.43.0 is installed in `node_modules`; no dependency
  manifest change is needed
- `scripts/bundle-styles.mjs:162-166` bundles `src/cron/*.css` into `lib/cron/styles.css`; `package.json:148` exports
  `./cron/styles.css`; `tests/unit/styling/styles-bundle.spec.ts:19` keeps `cron` in its `ENTRIES` list - an empty
  `src/cron` directory still produces a header-only bundle, so both stay untouched
- `src/tailwind.lib.css` scans only `./lib/**/*.{ts,tsx}`: the shipped root `styles.css` lacks the cron entry utilities
  (`h-(--dcf-control-height)`, `h-[calc(var(--dcf-control-height)*4/9)]`, `w-[calc(var(--dcf-control-height)*2/3)]`,
  `flex-wrap`, `size-9`, `sm:grid-cols-2`, `xl:grid-cols-5`, `lg:grid-cols-5`, `uppercase`, `tracking-wide`,
  `pointer-events-none`, `opacity-50`, etc.) unless the final shared commit adds the `@source` line and regenerates
  `src/assets/core.css`
- guards in the row gates: `tests/unit/surface.spec.ts`, `tests/unit/rendering.spec.tsx`,
  `tests/unit/components/theme-contract.spec.tsx`, `tests/unit/components/theme-parity.spec.ts`, the five POLICY S2
  specs (`security-f2-html-sinks`, `security-f3-url-allowlist`, `barcode-sink-gate`, `fa1-empty-state-xss`,
  `fa2-svg-sanitizer`), `src/diagrams/**` out of the program (AD-010, W8)
