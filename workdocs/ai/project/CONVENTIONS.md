# Coding Conventions

## Core Sections (Required)

### 1. Naming Rules

| Item | Rule | Example | Evidence |
|------|------|---------|----------|
| Files | React components `Decaf<Name>.tsx`; engine/services PascalCase; hooks `useRgx*`; directories kebab-case | `DecafButton.tsx`, `RgxRenderingEngine.tsx`, `useRgxRenderable.ts`, `crud-field/` | `src/lib/components/button/DecafButton.tsx`, `src/lib/engine/RgxRenderingEngine.tsx`, `workdocs/ai/skills/decaf-react-component/SKILL.md` |
| Functions/methods | camelCase; engine registration helpers `register*` | `registerDefaultComponents()`, `registerChartComponents()`, `renderRequest()` | `src/lib/components/register-defaults.ts:87`, `src/charts/register-charts.ts:27`, `src/lib/engine/RgxRenderingEngine.tsx:359` |
| Types/interfaces | Interfaces prefixed `I` (`I<Name>Theme`, `IRgx*`), type aliases PascalCase; theme constants `<name>Theme` | `IButtonTheme`, `buttonTheme`, `DecafRendererProps` | `src/lib/components/button/theme.ts`, `src/lib/components/renderer/DecafRenderer.tsx` |
| Constants/env vars | UPPER_SNAKE_CASE module constants; default values `*_DEFAULT`; env vars read via `process.env` / `import.meta` with UPPER_SNAKE names | `DCF_STORAGE_IV_LENGTH`, `DEFAULT_GRAPH_BACKEND_URL`, `GLOBAL_CONTEXT_KEYS`, `FOR_REACT_E2E_PORT` | `src/lib/storage/constants.ts`, `src/diagrams/internal/config.ts`, `src/lib/engine/render-tree.ts:33`, `playwright.config.ts:22` |

### 2. Formatting and Linting

- Formatter: Prettier (`.prettierrc`): `trailingComma: "es5"`, tab width 2, max line length 200 (comments ignored).
- Linter: ESLint 8.57 flat config (`eslint.config.js`) with `@eslint/js` recommended, `typescript-eslint` recommended, `eslint-config-prettier` last; `@typescript-eslint/no-explicit-any` is off; ignores `lib`, `bin`, `dist`, `dist-demo`, `storybook-static`, `docs`, `workdocs`.
- Most relevant enforced rules: recommended JS/TS rules only; `no-explicit-any` disabled; formatting delegated to Prettier.
- Run commands: `npm run lint`, `npm run lint-fix`, `npx tsc --noEmit -p tsconfig.json`.

### 3. Import and Module Conventions

- Import grouping/order: no enforced order (ESLint has no import plugin); `import type` used for types in `theme.ts` and engine contracts.
- Alias vs relative import policy: relative imports in `src/` carry the explicit `.js` extension (`import { ... } from "./RgxContext.js"`); one alias `@decaf-ts/core/ram` mapped in `tsconfig.json` and `jest.config.cjs`.
- Public exports/barrel policy: each folder has an `index.ts` barrel re-exporting its module; the package root (`src/index.ts`) exports `src/lib/index.ts` which delegates to the curated `src/lib/public-apis.ts`; optional features are exported via subpath entries only (`package.json` `exports`).

### 4. Error and Logging Conventions

- Error strategy by layer: `InternalError` from `@decaf-ts/db-decorators` for engine/registration/handler failures (e.g. unregistered component tag, missing source, missing db adapter); `DOMException` (`NotSupportedError`, `DataError`) for storage/crypto failures; `GraphBackendUnavailableError` for unreachable diagram backend; HTTP status mapping to `@decaf-ts/core` errors (`AuthorizationError`, `ForbiddenError`, `BadRequestError`) in diagrams clients. Storage public operations contain failures (encrypted reads return raw value on decrypt failure).
- Logging style and required context fields: `@decaf-ts/logging` scoped via `Logging.for("for-react")` in `src/lib/for-react-common.ts` (`getLogger(scope)`), `this.log.for(...)` in handlers; `console.warn` only for production default-backend warning and invalid date warning.
- Sensitive-data redaction rules: no credential reads in `src/`; `.npmtoken`, `.token`, `.confluence-token`, `.dockertoken` are ignored by `.aiignore`/`.gitignore`; Docker build receives the npm token via BuildKit secret.

### 5. Testing Conventions

- Test file naming/location rule: Jest collects only `tests/` (`testRegex: "/tests/.*\\.(test|spec)\\.(ts|tsx)$"`); component specs live in `tests/unit/components/<name>.spec.tsx`; grading/contract suites under `tests/unit/engine/contract/`; packaging checks in `tests/package/`; Playwright in `tests/playwright/`.
- Mocking strategy norm: `jest.config.cjs` `moduleNameMapper` replaces CSS/SCSS with `tests/styleMock.cjs`, assets with `tests/fileMock.cjs`, maps `@decaf-ts/core/ram`, `ofetch`, `node-fetch-native`, `@bwip-js/browser`, `ionicons/components/*`; `tests/setup.ts` polyfills `TextEncoder`/`TextDecoder`, `matchMedia`, `Range` rects, `IntersectionObserver`/`ResizeObserver`, seeds `I18nLoader.cache["en"]` and filters a known Ionic datetime log.
- Coverage expectation: `npm run coverage` runs Jest with `workdocs/reports/jest.coverage.config.cjs`; global thresholds `branches 48`, `functions 53`, `lines 63`, `statements 62`.

### 6. Evidence

- `.prettierrc`
- `eslint.config.js`
- `jest.config.cjs`
- `tsconfig.json`
- `workdocs/reports/jest.coverage.config.cjs`
- `src/lib/for-react-common.ts`
- `src/lib/engine/ComponentRegistry.ts`
- `src/lib/storage/RgxStorage.ts`
- `workdocs/ai/skills/decaf-react-component/SKILL.md`
