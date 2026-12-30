# R29 storyboard components — execution evidence

Prompt: `prompts/for-react-r29-components.md` (page `01a2c79f-759a-70c9-82fe-58a1cbfecb5c`, full body read, not
truncated). Scope executed: R29 component slices (S1-S3) — `src/storyboard/**`, dedicated storyboard unit specs and this
evidence file. No shared file, demo, integration spec, Playwright spec, `package.json`, styles bundle,
`src/tailwind.lib.css`, `src/assets/core.css`, `REPORT.md`, commit or push was touched. Existing work R13-R28 preserved.

## Angular-exclusive library assessment

The storyboard capability uses only React 19 / `react-dom`, Decaf `BadRequestError` and the shipped for-react hooks
(`useRgxBase`, `useTranslate`, `mergeTheme`, `ThemeOverride`, `ReactEngineKeys.DARK_PALETTE_CLASS`,
`RgxRenderingEngine.registerComponent`, `IRgxNode.emit`). No Angular-exclusive third-party library exists in the
reference storyboard contract; **no component was excluded or substituted, and no dependency or i18n catalog changed**
(`package.json` and both catalogs untouched).

## Files

Created (`src/storyboard/components/storyboard-tutorial/`):

- `storyboard-tutorial.types.ts`, `theme.ts`, `storyboard-tutorial.dom.ts`, `storyboard-tutorial.completion.ts`,
  `storyboard-tutorial.engine.ts`, `storyboard-tutorial.serialization.ts`, `storyboard-tutorial.service.ts`,
  `storyboard-tutorial.focus.ts`, `storyboard-tutorial.message.ts`, `DecafStoryboardTutorial.tsx`,
  `DecafStoryboardTutorial.stories.tsx`, `README.md`
- `src/storyboard/register-storyboard.ts`

Changed:

- `src/storyboard/public-api.ts` (59 runtime names + types), `src/storyboard/index.ts`, `src/storyboard/README.md`
- Tests: `tests/unit/storyboard-dom.spec.ts`, `storyboard-completion.spec.ts`, `storyboard-engine.spec.ts`,
  `storyboard-serialization.spec.ts`, `storyboard-focus.spec.ts`, `storyboard-message.spec.ts`,
  `storyboard-service.spec.tsx`, `tests/unit/components/storyboard-tutorial.spec.tsx`,
  `storyboard-contract.spec.tsx`, `storyboard-theme-parity.spec.ts`

Deleted: `src/storyboard/StoryboardTutorial.tsx`, `storyboard.store.ts`, `storyboard.engine.ts`,
`storyboard.completion.ts`, `storyboard.focus.ts`, `storyboard.message.ts`, `storyboard.types.ts`, `storyboard.css`,
and the obsolete `tests/unit/storyboard-component.spec.tsx` / `storyboard-store.spec.tsx` (they imported the removed
modules).

## Proofs run

All focused storyboard suites (fixed counts in `checks.md`):

```
NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/storyboard-dom.spec.ts \
  tests/unit/storyboard-completion.spec.ts tests/unit/storyboard-engine.spec.ts \
  tests/unit/storyboard-serialization.spec.ts tests/unit/storyboard-focus.spec.ts \
  tests/unit/storyboard-message.spec.ts tests/unit/storyboard-service.spec.tsx \
  tests/unit/components/storyboard-tutorial.spec.tsx \
  tests/unit/components/storyboard-contract.spec.tsx \
  tests/unit/components/storyboard-theme-parity.spec.ts
Test Suites: 10 passed, 10 total
Tests:       218 passed, 218 total
```

Static counts (`grep -cE '^\s*(it|test)\('`): dom 3, completion 33, engine 35, serialization 15, focus 28,
message 11, service 25, tutorial 58, contract 9, parity 1.

Targeted lint (storyboard source + the ten specs):

```
npx eslint src/storyboard tests/unit/storyboard-*.spec.ts tests/unit/storyboard-*.spec.tsx \
  tests/unit/components/storyboard-*.spec.ts tests/unit/components/storyboard-*.spec.tsx
ESLint: No issues found
```

Type-check (project `tsconfig.json`, storyboard slice only):

```
npx tsc --noEmit -p tsconfig.json | grep storyboard
(no output - storyboard has no type error)
```

The full project type-check currently reports only pre-existing concurrent work outside this scope
(`src/gantt/components/gantt/Gantt.tsx`, `gantt-task-detail.model.ts`, `src/gantt/public-api.ts` — R13-R28).

## Not run here (out of this delegate's scope / heavy gates)

`npm run build:prod`, `npm run test:lib`, `npm run test:circular`, `npm run build-storybook`, the full
`npm run test:all`, Playwright and the integration/isolation packaging specs were not run (task forbids heavy global
gates and shared-file edits). S4 integration must still update: `demo/pages/StoryboardPage.tsx` and `demo/main.tsx`
(W2), `src/tailwind.lib.css` (`@source "./storyboard/**/*.{ts,tsx}";`), `src/assets/core.css` regeneration,
`package.json` (remove `./storyboard/styles.css`), `scripts/bundle-styles.mjs`, root `README.md`,
`tests/unit/storyboard-subpath-isolation.spec.ts`, `tests/integration/storyboard-packaging.spec.ts` and the
Playwright storyboard specs.

## Tokens

- implementer: not available

STATUS: DONE
