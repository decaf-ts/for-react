# R15 page lane — S4 useRgxPage and DecafPage implementation evidence

Date: 2026-12-30
Task: R15 lane B slice S4 per
`workdocs/ai/specs/features/routes-page-shell/{plan.md,checks.md,IMPLEMENTER-PROMPT.md}` and the
`R15 page lane` prompt (`prompts/for-react-r15-page.md`). Base: `d42839210fd30e6b0f590e90489b445699e421cd`
with the uncommitted R13/R14 and route base (S1-S3) work preserved.

Code index: not used: no `.codegraph/` or `graphify-out/` index exists in this checkout; the
prompt's code map (`First query: no index - use the paths below.`) was followed.

## What changed

Created (exclusive scope only; no barrels, registration, routes, REPORT.md or other files
touched; no commits, push, install, build, worktree or delegation):

- `src/lib/hooks/useRgxPage.ts` — headless page hook: view selection (`views.crud` with a resolved
  operation, `views.list` otherwise), list globals (`model`, unblocked `operations`,
  `type: "infinite"`, `createButton: true`, `route`, then view `props`) and CRUD globals
  (`operation`, unblocked `operations`, `modelId`, `allowClear: false`, then view `props`),
  operation resolution via `RgxRenderingEngine.resolveOperation` (form-only model resolves to
  `create`), view model source resolution (name, class, instance, lazy loader with a WeakMap
  cache per loader and resolution-counter stale discard), locale title keys
  (`${locale}.${operation}` / `${locale}.title`) with `getComponentFinalTitle` translation,
  stale translation discard and `RgxMenuService.setPageTitle`, record lifecycle (`refresh`,
  `resolveState` clearing record/error state on list state and refreshing on known CRUD
  operations, `errors.not_found` error state) and `navigateToCreate` / `navigateBack` through
  `RgxRouterService.navigate` with the route input or URL-derived base. Exports `useRgxPage`,
  `IRgxPage`, `IRgxPageOptions`, `IDcfPageView`.
- `src/lib/components/page/DecafPage.tsx` — `DecafPage` (`ngx-decaf-page` tag, function component,
  no `forwardRef`): one `IonContent fullscreen` wrapping `<div data-testid="decaf-page">` with
  `pageTheme.root`, `DecafContainer` (`size`, `fullscreen`, `className`), `DecafCard` (`card`),
  `DecafCardTitle` (`content` = hook resolved title, `translatable`, only outside fullscreen when
  `title` is set) and one `DecafRenderer` (`tag`, `model`, `operation`, `modelId`, `globals`,
  `props`, `handlers`, `onListen`). Exports `DecafPage`, `DecafPageProps`. No nested `<main>`.
- `src/lib/components/page/theme.ts` — `IPageTheme` and `pageTheme`
  (`root: 'dcf-page min-h-full w-full'`), no imports, byte-equal to for-angular `ab55080e`.
- `src/lib/components/page/page.css` — flattened `:host` structural rule (`.dcf-page`).
- `src/lib/components/page/README.md` — consumer guide, route views, title/tab-title contract,
  tests and theme override.
- `src/lib/components/page/DecafPage.stories.tsx` — CSF3 stories: `Default`,
  `ExplicitListComponent`, `Fullscreen`, `CreateOperation`, `PropsForwarding`, `ThemeOverride`.
- `tests/unit/hooks/useRgxPage.spec.tsx` — 5 cases (C12).
- `tests/unit/components/page.spec.tsx` — 8 cases (C11, C13).

## Flagged decisions

- DECISION FLAGGED FOR REVIEW: `useRgxPage` reads the `:operation` / `:modelId` URL params through
  `useParams()` (safe outside a router, returning `{}`) when the matching props are empty, vs
  requiring the route transform to inject params as props — `toReactRoutes` CRUD children carry
  only the parent data map and declarative React Router has no `withComponentInputBinding`, so
  the generated `:operation` and `:operation/:modelId` children would otherwise always render the
  list view. Explicit props keep precedence over the params.
- DECISION FLAGGED FOR REVIEW: `useRgxPage`'s record refresh executes the CREATE empty-instance
  and READ/UPDATE/DELETE read branches itself over the `useRgxModel` surface (`repository.class`,
  `handleRead`) instead of calling `useRgxModel.load`, vs delegating to `load` — `useRgxModel`
  reads its options through a ref updated at render time, so a `resolveState` call in the same
  tick would load with the previous operation; the hook still reuses `useRgxModel`'s repository
  resolution and transaction-handler read.
- DECISION FLAGGED FOR REVIEW: `DecafPage` renders `DecafCardTitle` with the hook-resolved
  `finalTitle` as `content` and passes `translatable` through, and shows the card title only when
  the explicit `title` prop is set (mirroring the reference `@if (title())` gate), vs rendering
  the raw `title` key and letting `DecafCardTitle` translate synchronously — keeps the async
  resolution and stale-discard contract visible in the DOM while re-translation of an already
  translated string is a no-op (`instant` returns unknown keys unchanged).
- DECISION FLAGGED FOR REVIEW: `DecafPage` accepts `onSizeChange` for the two-way `size` model
  contract and does not invoke it, vs calling it on mount with the `expand` default —
  `DecafContainer` has no internal size change and the repository already uses accepted-but-unused
  model-write callbacks (`onRefreshingChange` in `DecafAddProperties`).
- DECISION FLAGGED FOR REVIEW: view model loaders are invoked synchronously inside the hook
  effect (result cached per loader in a `WeakMap`) with a resolution counter for stale discard,
  vs deferring the call to a microtask — matches the reference effect timing and keeps the
  loader call observable immediately after render.

## Proofs

Command:
`NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/hooks/useRgxPage.spec.tsx`

Observed (verbatim test names and summary):

```
PASS tests/unit/hooks/useRgxPage.spec.tsx
  useRgxPage
    ✓ derives list globals and crud globals from the active view and blocks operations
    ✓ resolves form-only models to create and unknown operations to the list view
    ✓ resolves each view model source once and discards a stale loader completion
    ✓ resolves the locale title keys and ignores a stale translation result
    ✓ navigates to create and back from the page route and clears the record on list state
Test Suites: 1 passed, 1 total
Tests:       5 passed, 5 total
```

Command:
`NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/page.spec.tsx`

Observed (verbatim test names and summary):

```
PASS tests/unit/components/page.spec.tsx
  DecafPage
    ✓ ships its folder theme parity stories registration and overrides every slot
    ✓ renders one renderer inside the themed page root without a nested main landmark
    ✓ switches the container to fullscreen and hides the card title while keeping className
    ✓ passes page inputs and list globals into the renderer
    ✓ passes the model name and active operation for the form renderer branch
    ✓ renders a form-only model without a pinned component and a raw views object
    ✓ renders the resolved title after the async resolution and follows title changes
    ✓ translates the title only while translatable is true and filters blocked operations
Test Suites: 1 passed, 1 total
Tests:       8 passed, 8 total
```

Counts: page-hook 5, page 8 (fixed counts respected; checks C11, C12, C13).

Command:
`NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/engine/routes.spec.tsx tests/unit/engine/contract/ui-route-decorators.spec.tsx tests/unit/guards/RgxGuard.spec.tsx tests/unit/engine/contract/route-access-doc.spec.tsx tests/unit/hooks/useRgxModel.spec.tsx tests/unit/hooks/useRgxRenderable.spec.tsx`

Observed:

```
Test Suites: 6 passed, 6 total
Tests:       74 passed, 74 total
```

Command:
`npx eslint src/lib/hooks/useRgxPage.ts src/lib/components/page tests/unit/hooks/useRgxPage.spec.tsx tests/unit/components/page.spec.tsx`

Observed: `ESLint: No issues found` (exit 0).

Command: `npx tsc --noEmit -p tsconfig.json`

Observed: no diagnostics in any page-lane file. The only remaining errors belong to the concurrent
shell lane working in other component folders (not touched by this lane):

```
src/lib/components/menu/DecafMenu.tsx(364,6): error TS2300: Duplicate identifier 'tree'.
src/lib/components/menu/DecafMenu.tsx(417,13): error TS2300: Duplicate identifier 'tree'.
src/lib/components/utils/lang-toggle/DecafLangToggleButton.stories.tsx(12,29): error TS2307: Cannot find module '../../structure/header/DecafHeader.js' or its corresponding type declarations.
```

Full `test:all`, `build:prod && test:lib`, `build-storybook`, `build:demo`, `test:circular` and
`check-program.mjs` were not run in this lane run (the lane prompt forbids builds and commits;
integration S8 owns the row gates and the shared barrels/registration).

## Documented symbols

- Hook: `useRgxPage`, `IRgxPage`, `IRgxPageOptions`, `IDcfPageView` (JSDoc on each, module header
  on the file; `IPageState` internal type documented).
- Component: `DecafPage`, `DecafPageProps` (JSDoc with props, behaviour, example and module
  header); `IPageTheme`, `pageTheme` (JSDoc in `theme.ts`); README consumer guide
  `src/lib/components/page/README.md`.
- Documentation prompts consulted: `skt-code-documenter` skill and
  `<global-ai>/prompts/documentation/typescript/doc.md`.

## Tokens

- implementer: not available (harness exposes no token report for this run)

STATUS: DONE
