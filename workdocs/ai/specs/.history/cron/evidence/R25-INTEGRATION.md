# R25 cron integration lane

Date: 2026-12-30
Branch: `DECAF-895_newForReact` (no commit, no push, no install, no worktree)
Task source: ai-memory page `prompts/for-react-r25-integration.md` (page_id
`01a2c723-5219-7063-a720-ffcf87611b83`).
Scope executed: R25 demo caller and CSS-import migration, R25-specific integration/packaging
tests and this evidence file. S1-S3 component work was already present in the working tree per
`evidence/R25-COMPONENTS.md` and was preserved.

Code index: `not used: no .codegraph/ or graphify-out/ index in the checkout; IMPLEMENTER-PROMPT.md code map paths used.`

## Files changed

- `demo/pages/CronPage.tsx` - imports `DecafCronBuilder` and `DecafCronSelectorField` from
  `../../src/cron`. Selector: `name="selector"`, `label="cron.selector_label"`, `value`,
  `describeCron`, `readonly={disabled}`, `hideDaily`, `hideInterval`, `hideWeekly`,
  `multiple={false}`, `onValueChange={setSelectorValue}`. Builder: `label`, `value`,
  `describeCron`, `disabled`, `multiple`, `hideDaily`, `hideInterval`, `hideWeekly`,
  `onChange={setBuilderValue}`. Page controls and outputs unchanged.
- `demo/main.tsx` - removed the three deleted `src/cron/*.css` imports (`CronSelector.css`,
  `CronBuilder.css`, `CronSelectorField.css`); concurrent removals in the same file were
  preserved.
- `tests/integration/cron-demo.spec.tsx` - new, 3 cases with the fixed names.
- `tests/integration/cron-packaging.spec.ts` - updated to the nine runtime exports, the
  `cronstrue` non-evaluation probes and the four fixed case names.
- `workdocs/ai/specs/features/cron/evidence/R25-INTEGRATION.md` - this file.

## Flagged decisions

DECISION FLAGGED FOR REVIEW: `demo/pages/CronPage.tsx` maps the page's `disabled` checkbox to
`readonly={disabled}` on `DecafCronSelectorField` and `disabled={disabled}` on
`DecafCronBuilder` vs passing `disabled` to the selector - the selector does not read its
base `disabled` prop (it binds builder `disabled` to `isReadOnlyOperation`), so `readonly` is
the only selector prop that suppresses editing today.

DECISION FLAGGED FOR REVIEW: `demo/pages/CronPage.tsx` passes `multiple={false}` to
`DecafCronSelectorField` vs leaving its `true` default - the old `CronSelector` was a
single-expression control and the page shows one selector output; the standalone builder keeps
`multiple={true}`.

DECISION FLAGGED FOR REVIEW: `DecafCronSelectorField` gets `label="cron.selector_label"`
(its header renders the translated label) vs omitting the label - the page section already
has the same heading, kept for parity with the field's header contract.

## Proofs

Focused cron suites (builder 35, lazy 4, selector field 22, parity 1, demo 3, packaging 1 run +
4 skipped because `lib/` is unbuilt):

```bash
NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/components/cron-builder.spec.tsx tests/unit/components/cron-builder-lazy.spec.ts tests/unit/components/cron-selector-field.spec.tsx tests/unit/components/cron-theme-parity.spec.ts tests/integration/cron-demo.spec.tsx tests/integration/cron-packaging.spec.ts
```

Output (tail, verbatim):

```
PASS tests/unit/components/cron-builder-lazy.spec.ts
  DecafCronBuilder lazy cronstrue loading
    ✓ does not import cronstrue when descriptions are off and no chip needs one (23 ms)
    ✓ falls back to the raw expression after import failure and retries on the next description (33 ms)
    ✓ updates accumulated chips after their synchronous raw fallback (38 ms)
    ✓ drops stale refresh results and ignores a result after unmount (23 ms)

PASS tests/integration/cron-packaging.spec.ts
  cron packaging
    ✓ declares ./cron as a dual ESM+CJS export
    built artifacts
      ○ skipped lib/cron is not built; run `npm run build:prod` before this probe
      ○ skipped resolves ./cron through plain-node ESM and exposes the nine exports
      ○ skipped loads ./cron through plain-node CJS and exposes the nine exports
      ○ skipped does not evaluate cronstrue when importing the cron entry

PASS tests/unit/components/cron-theme-parity.spec.ts
  R25 cron theme parity with for-angular
    ✓ matches cronBuilderTheme and cronSelectorFieldTheme to the for-angular reference (56 ms)

Test Suites: 6 passed, 6 total
Tests:       4 skipped, 66 passed, 70 total
Snapshots:   0 total
Time:        3.796 s, estimated 4 s
Ran all test suites matching tests/unit/components/cron-builder.spec.tsx|tests/unit/components/cron-builder-lazy.spec.ts|tests/unit/components/cron-selector-field.spec.tsx|tests/unit/components/cron-theme-parity.spec.ts|tests/integration/cron-demo.spec.tsx|tests/integration/cron-packaging.spec.ts.
```

Demo spec alone:

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/integration/cron-demo.spec.tsx
```

```
PASS tests/integration/cron-demo.spec.tsx
  Cron demo page — end to end
    ✓ renders the migrated cron demo page with the builder and selector field (71 ms)
    ✓ updates the builder output when a preset is applied (44 ms)
    ✓ updates the selector field value through the cron builder (35 ms)

Test Suites: 1 passed, 1 total
Tests:       3 passed, 3 total
```

Scoped ESLint:

```bash
npx eslint demo/pages/CronPage.tsx demo/main.tsx tests/integration/cron-demo.spec.tsx tests/integration/cron-packaging.spec.ts src/cron
```

Output: `ESLint: No issues found` / `eslint exit: 0`.

Scoped TypeScript:

```bash
npx tsc --noEmit -p tsconfig.json
```

Output (only pre-existing concurrent R21 errors, outside R25 paths):

```
src/agent/components/chat-artifact-editor/ChatArtifactEditor.tsx(10,10): error TS2305: Module '"../../../code-editor/public-api.js"' has no exported member 'CodeEditor'.
src/agent/components/chat-artifact-editor/ChatArtifactEditor.tsx(121,26): error TS7006: Parameter 'value' implicitly has an 'any' type.
tsc exit: 2
```

Surface regression suites (`surface`, `rendering`, `theme-contract`, `theme-parity`):
`Test Suites: 4 passed, 4 total` / `Tests: 23 passed, 23 total`.

Circular dependencies: `npm run test:circular` exit 0 (`no circular dependency was found in your project`).
Program roadmap: `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`
exit 0 (`ok: 34 rows, 357 for-angular sources, 25 contracts`).

Legacy reference checks:

```bash
test ! -e tests/unit/cron-builder.spec.tsx && test ! -e tests/unit/cron-selector-field.spec.tsx && test ! -e tests/unit/cron-utils.spec.ts && test ! -e tests/unit/cron-selector.spec.tsx && echo "legacy cron specs removed"
test ! -e src/cron/CronBuilder.css && test ! -e src/cron/CronSelector.css && test ! -e src/cron/CronSelectorField.css && echo "legacy cron css removed"
```

Output: `legacy cron specs removed` and `legacy cron css removed`. A grep over `demo`,
`tests/integration` and `src/cron` shows no remaining `CronSelector`/`CronBuilder` legacy
component import or `src/cron/*.css` import.

## Exclusions / blockers

- Shared CSS/registries are deferred by the task page until R24/R26 integrations finish.
  At the time of this run R26 was still editing shared files (`src/tailwind.lib.css` gained
  `@source "./calendar/..."` and `@source "./kanban/..."` at 10:31; `src/assets/core.css` was
  last regenerated at 10:29, before the kanban source line). Not touched by this lane:
  `src/tailwind.lib.css` (`@source "./cron/**/*.{ts,tsx}";` still missing),
  `src/assets/core.css`, `package.json`, `package-lock.json`, `scripts/bundle-styles.mjs`,
  shared registries.
- `npm run build:prod`, `npm run test:lib`, `npm run test:all`, `npm run build-storybook` and
  the Storybook visual check were not run: they are shared/heavy gates that wait for the
  R24/R26 integrations, and `lib/cjs/cron` is not built (only a partial `lib/esm/cron` from
  10:30 exists). Consequently the three built-artifact packaging probes skip with
  `lib/cron is not built; run npm run build:prod before this probe`; the dual-export case
  passes. `tests/integration/cron-packaging.spec.ts` now expects the nine exports and the
  `cronstrue` non-evaluation probes once `lib/` is rebuilt.
- `workdocs/ai/specs/features/cron/REPORT.md` and the component `evidence/R25-COMPONENTS.md`
  were not modified.
- No commit was created (task page: never commit).

STATUS: DONE
