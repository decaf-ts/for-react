# Testing Patterns

## Core Sections (Required)

### 1. Test Stack and Commands

- Primary test framework: Jest 30 (`jest` `^30.5.2`) with `ts-jest` and `jest-environment-jsdom`; E2E via `@playwright/test`.
- Assertion/mocking tools: `@testing-library/react` (`^16.3.0`), `@testing-library/jest-dom`, `@testing-library/user-event`, `@testing-library/dom`; Jest module mappers in `jest.config.cjs`.
- Commands:

```bash
npm run test:all          # Jest, all /tests except /tests/playwright/
npm run test:unit         # Jest unit only
npm run test:integration  # Jest integration only
npm run test:e2e          # Playwright against Vite demo (port 8111)
npm run coverage          # Jest with workdocs/reports/jest.coverage.config.cjs
npm run test:lib          # built-artifact gate
```

### 2. Test Layout

- Test file placement pattern: `tests/` folder only (`testRegex: "/tests/.*\\.(test|spec)\\.(ts|tsx)$"`); unit under `tests/unit/`, integration under `tests/integration/`, packaging checks under `tests/package/`, Playwright specs under `tests/playwright/`.
- Naming convention: `<area>.spec.tsx` / `<name>.spec.ts`; component specs are `tests/unit/components/<name>.spec.tsx`; theme parity spec `tests/unit/components/theme-parity.spec.ts`.
- Setup files and where they run: `tests/setup.ts` (`setupFilesAfterEach` via `setupFilesAfterEnv`) runs before every Jest suite; CSS/asset mocks `tests/styleMock.cjs` and `tests/fileMock.cjs` mapped by `jest.config.cjs`.

### 3. Test Scope Matrix

| Scope | Covered? | Typical target | Notes |
|-------|----------|----------------|-------|
| Unit | yes | Components, engine core/forms/data/overlay/routes, hooks, guards, handlers, i18n, pipes, scanner, services, storage, styling, terminal, utils, ascii-kit, builders | 74 entries under `tests/unit/`; engine contract specs live in `tests/unit/engine/contract/` |
| Integration | yes | Subpath demo/packaging suites, XSS/SVG sanitizer, feature-flags demo, model demo routes | `tests/integration/` |
| E2E | yes | Demo app flows and accessibility (charts, dashboard-builder, kanban, scrum, storyboard, demo-layout) | `tests/playwright/` with Vite web server on `8111` |
| Packaging | yes | Subpath packaging/isolation (`barcode-packaging`, `charts-subpath-isolation`, `gantt`/`kanban`/…/`terminal-packaging`, declaration resolution) | `tests/integration/` and `tests/package/` |

### 4. Mocking and Isolation Strategy

- Main mocking approach: module mapping (`jest.config.cjs`) swapping CSS/assets for mocks and pinning `@decaf-ts/core/ram`, `ofetch`, `node-fetch-native`, `@bwip-js/browser`, `ionicons/components/*`; jsdom environment; `tests/setup.ts` polyfills browser APIs (`TextEncoder`/`TextDecoder`, `matchMedia`, `Range` rects, `IntersectionObserver`, `ResizeObserver`) and seeds `I18nLoader.cache["en"]` with keys used by components.
- Isolation guarantees: `jest` per-file module registry; `tests/setup.ts` filters only one known Ionic log line; Playwright `fullyParallel: true`, retries under `CI`.
- Common failure mode in tests: missing browser API must be polyfilled in `tests/setup.ts` (e.g. `TextEncoder`); Ionic datetime hydration log noise.

### 5. Coverage and Quality Signals

- Coverage tool + threshold: `jest --coverage` via `workdocs/reports/jest.coverage.config.cjs`, global thresholds `branches 48`, `functions 53`, `lines 63`, `statements 62`.
- Current reported coverage: [TODO] — no committed coverage summary in the project docs; reports are generated under `workdocs/reports/` (ignored).
- Known gaps/flaky areas: `tests/playwright/` requires a running/auto-started Vite demo on port `8111` and has a Playwright-specific `PAPERCLIP_SANDBOX` fontconfig workaround (`playwright.config.ts`).

### 6. Evidence

- `jest.config.cjs`
- `playwright.config.ts`
- `tests/setup.ts`
- `workdocs/reports/jest.coverage.config.cjs`
- `tests/unit/engine/contract/`
- `tests/integration/`
- `tests/playwright/`
- `tests/package/`
- `package.json` (`scripts.test*`)
