# External Integrations

## Core Sections (Required)

### 1. Integration Inventory

| System | Type (API/DB/Queue/etc) | Purpose | Auth model | Criticality | Evidence |
|--------|---------------------------|---------|------------|-------------|----------|
| Graph execution backend (diagrams subpath) | HTTP + SSE API | Executes workflow graphs and streams run events (`POST /graph/execute`, `GET /graph/events`, `GET /graph/results/:runId`, `POST /graph/runs`, `GET/POST /graph/workflows/...`, `GET /graph/health/live`) | Browser cookies (`credentials: "include"`); backend maps `401`/`403` to `AuthorizationError`/`ForbiddenError`; no auth implementation in the library | high for diagrams subpath, none for root | `src/diagrams/execution/GraphExecutionService.ts`, `src/diagrams/runs/GraphRunClient.ts`, `src/diagrams/services/GraphSaveService.ts`, `src/diagrams/validation/GraphWorkflowValidateClient.ts` |
| Graph backend origin config | Config default | Default `http://localhost:3000` in development, warns once in production build; hosts pass their own origin as props/constructor args | none | medium | `src/diagrams/internal/config.ts:11-27` |
| decaf-ts core runtime | In-process package | Decorated model metadata (`@decaf-ts/core`, `@decaf-ts/ui-decorators`, `@decaf-ts/decorator-validation`, `@decaf-ts/db-decorators`), logging, repositories | none | high | `package.json` (dependencies), `src/lib/engine/RgxRenderingEngine.tsx` |
| React/Ionic/React Router host peers | In-process UI peers | React 19, Ionic 9, React Router 7 integration | none | high | `package.json` (peerDependencies), `README.md` |
| Optional third-party engines | Subpath-only client libraries | CodeMirror 6, React Flow (`@xyflow/react`), ECharts, dhtmlx-gantt, bwip-js, mathlive, xterm, zxing, flatpickr, react-day-picker, dnd-kit, Tabler icons, compute-engine, cronstrue | none | low (opt-in per subpath) | `package.json` (peerDependencies), `README.md` |

### 2. Data Stores

| Store | Role | Access layer | Key risk | Evidence |
|-------|------|--------------|----------|----------|
| Browser `localStorage` | Default async key-value persistence (language, theme, consumer data) | `RgxStorage` static API (`src/lib/storage/RgxStorage.ts`) | Storage unavailable in SSR/privacy mode; values are encrypted only when a secret or key provider is configured | `src/lib/storage/RgxStorage.ts:28-46,168-173` |
| `IndexedDB` | Key material persistence for AES-GCM encryption | `RgxIndexedDbKeyProvider` (`src/lib/storage/RgxIndexedDbKeyProvider.ts`) | Key provider is optional; passphrase provider is the alternative | `src/lib/storage/RgxIndexedDbKeyProvider.ts:28`, `src/lib/storage/RgxPassphraseKeyProvider.ts` |
| Custom storage backend | Host-supplied driver (`IDcfStorageBackend`) | `RgxStorage.initialize({ driver })` | Driver contract failures surface in storage operations | `src/lib/storage/interfaces.ts`, `src/lib/storage/RgxStorage.ts:54-72` |

### 3. Secrets and Credentials Handling

- Credential sources: package scripts read `.npmtoken` for installation and Docker BuildKit `TOKEN` secret for `npm ci`; `.token`, `.confluence-token`, `.dockertoken` are listed in `.aiignore` (never read by agents) and `.gitignore`; `.env` is git-ignored and must not be read.
- Hardcoding checks: no credential reads found in `src/` (network clients send only `Content-Type: application/json` and `credentials: "include"`).
- Rotation or lifecycle notes: [TODO] — no rotation procedure documented in the repository; `README.md`/`workdocs/tutorials/For Developers.md` cover install/publish flow only.

### 4. Reliability and Failure Behavior

- Retry/backoff behavior: none implemented in library HTTP clients; Playwright retries `2` under `CI` only (`playwright.config.ts`).
- Timeout policy: `GraphRunClient` numeric writes use `AbortSignal.timeout(10_000)`; backend unavailability surfaces as `GraphBackendUnavailableError` (`src/diagrams/runs/GraphRunClient.ts`).
- Circuit-breaker or fallback behavior: none; storage operations swallow failures and encrypted reads fall back to the raw value (`src/lib/storage/RgxStorage.ts`).

### 5. Observability for Integrations

- Logging around external calls: diagrams services rely on thrown errors rather than logging; library logging via `@decaf-ts/logging` (`src/lib/for-react-common.ts`).
- Metrics/tracing coverage: none found in `src/`.
- Missing visibility gaps: no request-level logging, metrics, or tracing for diagrams backend calls; [TODO] whether host apps provide their own.

### 6. Evidence

- `src/diagrams/internal/config.ts`
- `src/diagrams/execution/GraphExecutionService.ts`
- `src/diagrams/runs/GraphRunClient.ts`
- `src/diagrams/services/GraphSaveService.ts`
- `src/diagrams/validation/GraphWorkflowValidateClient.ts`
- `src/lib/storage/RgxStorage.ts`
- `src/lib/storage/RgxIndexedDbKeyProvider.ts`
- `package.json`
- `Dockerfile`
- `.aiignore`
