# Technology Stack

## Core Sections (Required)

### 1. Runtime Summary

| Area | Value | Evidence |
|------|-------|----------|
| Primary language | TypeScript (`.ts` / `.tsx`) with JSX (`react-jsx`) | `tsconfig.json` |
| Runtime + version | Node.js `>=22.0.0`, npm `>=10.0.0`; browser DOM target (React `>=19` peer) | `package.json` (`engines`, `peerDependencies`) |
| Package manager | npm (lockfile v3 committed as `package-lock.json`) | `package-lock.json` |
| Module/build system | ESM package (`"type": "module"`); Vite for demo/build, SWC for decorator + JSX transform; dual ESM/CJS library output via `build-scripts --prod` | `package.json` (`type`, `exports`, `scripts.build:prod`), `vite.config.ts` |

### 2. Production Frameworks and Dependencies

| Dependency | Version | Role in system | Evidence |
|------------|---------|----------------|----------|
| `react` / `react-dom` | `>=19` (peer) | React runtime for every component and hook | `package.json` (peerDependencies) |
| `@ionic/react`, `@ionic/react-router` | `>=9.1 <10` (peer) | Host UI shell integration | `package.json` (peerDependencies), `README.md` |
| `react-router`, `react-router-dom` | `>=7.15 <8` (peer) | Route generation (`toReactRoutes` / `renderReactRoutes`) | `package.json`, `src/lib/engine/routes.ts` |
| `@decaf-ts/core`, `@decaf-ts/db-decorators`, `@decaf-ts/decorator-validation`, `@decaf-ts/ui-decorators`, `@decaf-ts/logging`, `@decaf-ts/decoration`, `@decaf-ts/injectable-decorators`, `@decaf-ts/transactional-decorators`, `@decaf-ts/styles`, `@decaf-ts/for-http` | `^1.0.0` / pinned minors | Decaf metadata, decorators, repositories, logging, shared styles | `package.json` (dependencies) |
| `@dnd-kit/core`, `@dnd-kit/sortable` | `6.3.1`, `10.0.0` | Drag-and-drop surfaces (dashboard/canvas components) | `package.json` (dependencies) |
| `@xyflow/react` | `^13.0.2` | React Flow graph editor in the `diagrams` subpath | `package.json` (dependencies), `src/diagrams/` |
| `dhtmlx-gantt` | `^10.0.0` | Gantt renderer in the `gantt` subpath | `package.json` (dependencies), `src/gantt/` |
| `flatpickr` | `^4.6.13` | Date picker input | `package.json` (dependencies) |
| `@tabler/icons-sprite` | `^3.47.0` | Icon sprite used by components/demo | `package.json` (dependencies), `src/assets/` |
| Optional subpath peers | peer versions in `package.json` | CodeMirror 6 (`code-editor`), ECharts (`charts`), bwip-js (`barcode`), mathlive (`math`), xterm (`terminal`), zxing (`scanner`), cronstrue (`cron`), date-fns (`calendar`), `@cortex-js/compute-engine`, `@decaf-ts/as-graph` (`diagrams`) | `package.json` (peerDependencies), `README.md` |

### 3. Development Toolchain

| Tool | Purpose | Evidence |
|------|---------|----------|
| `typescript` | Type checking (`npx tsc --noEmit`, `tsconfig.json`, `tsconfig.demo.json`) | `package.json`, `tsconfig.json` |
| `eslint` 8.57 + `typescript-eslint` + `eslint-config-prettier` + `eslint-plugin-storybook` | Lint (`npm run lint`) | `eslint.config.js`, `package.json` |
| `prettier` | Formatting (`.prettierrc`) | `.prettierrc` |
| `jest` 30 + `ts-jest` + `jest-environment-jsdom` + `@testing-library/react` 16 | Unit/integration tests (`npm run test:all`) | `jest.config.cjs`, `package.json` |
| `@playwright/test` | Browser E2E tests for the demo (`npm run test:e2e`) | `playwright.config.ts` |
| `storybook` 10 + `@storybook/react-vite` | Component stories/catalog (`npm run storybook`) | `package.json` |
| `vite` + `@tailwindcss/vite` + `@tailwindcss/cli` + `sass` + `unplugin-swc` | Demo build, Tailwind/Sass styles | `vite.config.ts`, `package.json` |
| `dpdm` | Circular dependency gate (`npm run test:circular`) | `package.json` (`scripts.test:circular`) |

### 4. Key Commands

```bash
npm run do-install        # npm install using the token file
npx tsc --noEmit -p tsconfig.json   # type-check
npm run lint              # eslint .
npm run test:all          # Jest unit + integration (excludes tests/playwright)
npm run test:e2e          # Playwright against the Vite demo on port 8111
npm run build:prod        # production library build into lib/
npm run test:lib          # built-artifact gate
npm run docs              # Typedoc/docs build into docs/
```

### 5. Environment and Config

- Config sources: `package.json`, `tsconfig.json`, `tsconfig.jest.json`, `tsconfig.demo.json`, `jest.config.cjs`, `playwright.config.ts`, `vite.config.ts`, `eslint.config.js`, `.prettierrc`.
- Environment variables: `PAPERCLIP_SANDBOX` (Playwright fontconfig workaround, `playwright.config.ts`), `FOR_REACT_E2E_PORT` (Playwright port, default `8111`), `CI` (Playwright retries/workers), `NODE_ENV` (Jest, diagrams warning check). No `.env.example`/`.env.template` exists; `.env` is git-ignored and must not be read.
- Deployment/runtime constraints: browser-side library consumed as a peer-dependency package; Node 22 toolchain; `Dockerfile` builds a Node 22 Alpine image copying `lib/`.

### 6. Evidence

- `package.json`
- `package-lock.json`
- `tsconfig.json`
- `vite.config.ts`
- `jest.config.cjs`
- `playwright.config.ts`
- `eslint.config.js`
- `.prettierrc`
- `Dockerfile`
- `workdocs/ai/project/.codebase-scan.txt`
