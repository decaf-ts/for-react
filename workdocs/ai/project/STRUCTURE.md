# Codebase Structure

## Core Sections (Required)

### 1. Top-Level Map

| Path | Purpose | Evidence |
|------|---------|----------|
| `src/lib/` | Main library: `engine/`, `components/`, `hooks/`, `services/`, `storage/`, `guards/`, `handlers/`, `directives/`, `pipes/`, `i18n/`, `shared/`, `text/`, `link/`, `utils/`, `model-builder/`; public surface via `src/lib/public-apis.ts` | `src/index.ts`, `src/lib/index.ts`, `src/lib/public-apis.ts` |
| `src/<subpath>/` | Optional subpath entries: `ascii`, `ascii-core`, `ascii-kit`, `barcode`, `builders`, `calendar`, `camera`, `charts`, `code-editor`, `cron`, `gantt`, `kanban`, `math`, `scanner`, `scrum`, `storyboard`, `terminal` | `package.json` (`exports`), `README.md` |
| `src/assets/` | Theme stylesheets, icons and images | `src/assets/theme/`, `vite.config.ts` |
| `tests/` | Jest suites in `tests/unit/`, `tests/integration/`, `tests/package/`, Playwright specs in `tests/playwright/`, shared `tests/setup.ts` | `jest.config.cjs`, `playwright.config.ts` |
| `demo/` | Demo application (models, pages, layouts, theme stack) served by Vite on port 8111 | `demo/`, `vite.config.ts` |
| `scripts/` | Build/packaging scripts used by `build:prod` and `test:lib` | `package.json`, `scripts/` |
| `public/` | Static demo assets (`i18n/en.json`, `i18n/pt.json`, icons/images) | `public/` |
| `workdocs/` | Public module documentation sources; `workdocs/ai/` holds AI program specs, reports, skills, project docs | `workdocs/`, `workdocs/ai/` |
| `.github/` | GitHub workflows (build, CodeQL, Snyk, Trivy, pages, release) | `.github/workflows/` |
| `bin/` | Release/sync helper shell scripts | `bin/tag-release.sh`, `bin/sync-codex.sh` |
| `lib/`, `docs/`, `dist/`, `dist-demo/`, `storybook-static/` | Generated output — read-only | `package.json` (`main`, `exports`), `.gitignore` |

### 2. Entry Points

- Main runtime entry: `src/index.ts` → `src/lib/index.ts` → `src/lib/public-apis.ts` (curated root public API); published as `lib/esm/index.js` / `lib/cjs/index.cjs` (`package.json` `exports["."]`).
- Secondary entry points: 17 subpath entries listed in `package.json` `exports` (`./builders`, `./code-editor`, `./gantt`, `./barcode`, `./math`, `./cron`, `./calendar`, `./camera`, `./scanner`, `./kanban`, `./scrum`, `./storyboard`, `./charts`, `./terminal`, `./ascii`, `./ascii-core`, `./ascii-kit`) plus `./styles.css` and per-subpath `styles.css`.
- How entry is selected: package `exports` maps each subpath to `lib/esm/<entry>/index.js` and `lib/cjs/<entry>/index.cjs`; tests import source directly from `src/`.

### 3. Module Boundaries

| Boundary | What belongs here | What must not be here |
|----------|-------------------|------------------------|
| `src/lib/engine/` | Rendering engine (`RgxRenderingEngine`), component registry, render tree/session, decoration readers, routes, providers, form service | UI markup components, third-party engines |
| `src/lib/components/` | First-party `Decaf*` components (42 component folders) with per-component `theme.ts`, stories, README and specs | Model decoration logic, network clients |
| `src/lib/hooks/` | React binding hooks (`useRgxRenderable`, `useRgxForm`, `useRgxList`, …) | Engine tree building (delegates to `engine/`) |
| `src/lib/services/` | Context provider and host services (`RgxContext`, translate, router, media, menu) | Component state, storage encryption primitives |
| `src/lib/storage/` | `RgxStorage` async storage with optional AES-GCM encryption and key providers | UI feedback |
| `src/lib/{guards,handlers,directives,pipes,i18n,shared,utils,model-builder}/` | Route guard contracts, event/transaction handlers, visibility directives, pipes, i18n loader, shared types/theme helpers, generic helpers, runtime model builder | Subpath-specific vendor logic |
| `src/<subpath>/` | Self-contained optional subpath feature plus its own `register-*` component registration | Root-only imports of heavy engines (must stay opt-in) |
| `test` / `demo` / `scripts` | Verification, demo hosts, build helpers | Runtime library code |

### 4. Naming and Organization Rules

- File naming pattern: components are `Decaf<Name>.tsx` with `theme.ts`, `README.md`, `<Name>.stories.tsx` in the same folder; engine/service/hook files are PascalCase or camelCase (`RgxRenderingEngine.tsx`, `useRgxRenderable.ts`); directories are kebab-case (`crud-field`, `form-elements`, `code-editor`).
- Directory organization pattern: feature/layer hybrid — engine and services in `src/lib/`, one folder per component under `src/lib/components/`, one folder per optional entry under `src/<entry>/`.
- Import aliasing or path conventions: relative imports carry an explicit `.js` extension in `src/` (ESM/Node resolution); barrel `index.ts` files re-export each folder; tests import from `tests/` paths with a `moduleNameMapper` stripping `.js` in `jest.config.cjs`.

### 5. Evidence

- `src/index.ts`
- `src/lib/index.ts`
- `src/lib/public-apis.ts`
- `package.json`
- `jest.config.cjs`
- `workdocs/ai/skills/decaf-react-component/SKILL.md`
- `workdocs/ai/project/.codebase-scan.txt`
