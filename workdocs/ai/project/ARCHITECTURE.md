# Architecture

> Derived from `workdocs/ai/project/system-map/architecture.json` (Archify system map, revision
> `dddbcf418b2a8c6e84093c2524cbf300517bc61d`). Nodes, links, labels and evidence references come
> from that map; anything the map does not carry stays `[TODO]`.

## Core Sections (Required)

### 1. Architectural Style

- Primary style: layered client-side React library (rendering engine + component kit + React hooks/services), with optional subpath entries.
- Why this classification: the public entry (`src/index.ts`) delegates to `src/lib/index.ts` → `src/lib/public-apis.ts`; the engine (`src/lib/engine/RgxRenderingEngine.tsx`) resolves registered tags to React components; components render through React hooks (`src/lib/hooks/index.ts`) and services (`src/lib/services/RgxContext.tsx`); optional entries register their own tags (`src/charts/register-charts.ts`) and load third-party engines only when imported.
- Primary constraints: browser host only (no backend, database server or auth flow in the repo — system map boundary "Browser host (no backend or database server)"); heavy third-party engines load only through optional subpath exports (`README.md`); the root entry exposes the rendering engine, component kit, hooks, services and ModelBuilder (`README.md`).

### 2. System Flow

```text
React Host Application -> Public Entry -> RgxRenderingEngine
  -> Decaf Component Kit -> React Hooks -> Rgx Services
  -> RgxStorage (browser persistence)
```

- The host application imports the package root (`Public Entry`) — system map connection `host-imports` from `README.md` / `package.json`.
- The public entry exports the engine (`src/index.ts` → `src/lib/index.ts`): connection `entry-engine`.
- `RgxRenderingEngine` resolves registered component tags from the Decaf component kit (`src/lib/components/register-defaults.ts`, `src/lib/components/renderer/DecafRenderer.tsx`): connection `engine-resolves-kit`.
- Components drive the render tree through React hooks (`src/lib/hooks/useRgxRenderable.ts`); hooks use the services injected by `RgxServicesProvider` (`src/lib/services/RgxContext.tsx`): connections `kit-renders-through-hooks`, `kit-uses-services`, `hooks-use-services`.
- The engine reads decorated model metadata from decaf-ts core (`src/lib/engine/RgxRenderingEngine.tsx`): connection `engine-reads-decorations`.
- Browser persistence goes through `RgxStorage` (`src/lib/storage/RgxStorage.ts`), used by media/language services (`src/lib/services/RgxMediaService.ts`): connection `services-media-storage`.

### 3. Layer/Module Responsibilities

| Layer or module | Owns | Must not own | Evidence |
|-----------------|------|--------------|----------|
| Public Entry | Package root export surface | Rendering logic | `src/index.ts`, `src/lib/index.ts` |
| RgxRenderingEngine | Model-driven render tree, component resolution by tag | Browser persistence, React markup | `src/lib/engine/RgxRenderingEngine.tsx` |
| Decaf Component Kit | First-party React components and default tag registration (68 tags per `README.md`) | Model decoration metadata | `src/lib/components/register-defaults.ts`, `src/lib/components/renderer/DecafRenderer.tsx` |
| React Hooks | Headless renderer/form/list bindings | Service implementations | `src/lib/hooks/useRgxRenderable.ts`, `src/lib/hooks/index.ts` |
| Rgx Services | Context provider plus i18n, router, media and menu services | Component markup | `src/lib/services/RgxContext.tsx`, `src/lib/services/index.ts` |
| ModelBuilder | Runtime model builder re-export from `@decaf-ts/decorator-validation` | Decorator runtime itself | `src/lib/model-builder/index.ts` |
| Optional Subpath Entries | Self-contained optional features and their tag registration | Loading heavy engines from the root entry | `src/charts/register-charts.ts`, `README.md` |
| decaf-ts Core | Decorated model metadata (`@decaf-ts/core`, `@decaf-ts/ui-decorators`, `@decaf-ts/decorator-validation`) | UI rendering | `package.json` (dependencies) |
| RgxStorage | Async browser storage with optional AES-GCM encryption and key providers | UI feedback | `src/lib/storage/RgxStorage.ts`, `src/lib/storage/RgxIndexedDbKeyProvider.ts` |
| Third-party Engines | Optional engines (CodeMirror, React Flow, ECharts, dhtmlx-gantt, …) | Root-entry bundle | `package.json` (peerDependencies) |

### 4. Reused Patterns

| Pattern | Where found | Why it exists |
|---------|-------------|---------------|
| Tag-based component registry | `src/lib/engine/RgxRenderingEngine.tsx`, `src/charts/register-charts.ts` | Ports for-angular `ngx-decaf-*` tags to React components; subpaths register their own tags |
| Model-driven render tree/session | `src/lib/engine/RgxRenderingEngine.tsx` (`renderRequest`) | Decorated Decaf models produce a React render tree |
| Headless renderer hook | `src/lib/hooks/useRgxRenderable.ts` | Replaces the for-angular renderer directive in React; owns event routing and session ownership |
| Context-injected services | `src/lib/services/RgxContext.tsx` (`RgxServicesProvider`) | Supplies translate, router, media and menu services to components/hooks |
| Re-export barrel per module | `src/lib/model-builder/index.ts`, `src/lib/storage/index.ts`, `src/lib/services/index.ts` | Single import point per folder |
| Lazy dedup guard in subpath registration | `src/charts/register-charts.ts` (`let registered = false`) | Registration is idempotent per module load |

### 5. Known Architectural Risks

- Browser-only scope: the system map boundary records "Browser host (no backend or database server)"; any server work belongs to host apps, so library-level data access is limited to browser storage.
- Optional subpath entries each register tags onto a shared `RgxRenderingEngine`; registration order/deduplication is the contract (`src/charts/register-charts.ts`).
- `[TODO]` — the system map does not carry a risk entry beyond the browser-host boundary and subpath loading contract.

### 6. Evidence

- `workdocs/ai/project/system-map/architecture.json`
- `workdocs/ai/project/system-map/architecture.html`
- `src/index.ts`
- `src/lib/engine/RgxRenderingEngine.tsx`
- `src/lib/components/register-defaults.ts`
- `src/lib/components/renderer/DecafRenderer.tsx`
- `src/lib/hooks/useRgxRenderable.ts`
- `src/lib/services/RgxContext.tsx`
- `src/lib/storage/RgxStorage.ts`
- `package.json`
