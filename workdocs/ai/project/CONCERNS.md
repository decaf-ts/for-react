# Codebase Concerns

## Core Sections (Required)

### 1. Top Risks (Prioritized)

| Severity | Concern | Evidence | Impact | Suggested action |
|----------|---------|----------|--------|------------------|
| high | Lockfile root dependencies drift from `package.json`: `package-lock.json` root lists `@ai-sdk/react`, `ai`, `zustand` that are absent from `package.json` dependencies/devDependencies | `package-lock.json` (root package entry, per `.codebase-scan.txt` STACK DETECTION), `package.json` | Installs/builds may resolve undeclared packages or break reproducibility; CI `npm ci` behavior unclear | Reconcile `package.json` and `package-lock.json` (remove stale lock entries or declare intended deps) |
| high | `Dockerfile` references paths that do not exist: `COPY ./.mpmrc` (typo for `.npmrc`) and `ENTRYPOINT ["node", "lib/cli.cjs"]` (no CLI entry in this library) | `Dockerfile` | Docker build/publish flow is broken or ships a non-runnable image entrypoint | Fix or remove the Dockerfile image config; confirm intended usage |
| medium | Over-size source files above the repository's 1500-line convention (blank/comment lines not counted): `src/gantt/components/gantt/DecafGantt.tsx` (2240 lines), `src/diagrams/catalog/GraphNodeManifestSnapshot.ts` (1432), `src/lib/components/fieldset/DecafFieldset.tsx` (1375, raw lines; below limit after excluding comments?), `DecafFolderInput.tsx` (1361), `src/lib/engine/routes.ts` (1197) | `wc -l` over `src/**/*.ts(x)`, `workdocs/ai/project/instructions.md` (Conventions) | Harder to review and maintain concentrated logic | Track/split where feasible; enforce `max-lines` when the component is touched |
| medium | `AGENTS.md` (before this init) described `src/public-apis.ts` and `workdocs/ai/skills` states; actual public surface is `src/lib/public-apis.ts` and the repo has a private `decaf-react-component` skill | `src/lib/public-apis.ts`, `src/index.ts`, `workdocs/ai/skills/decaf-react-component/SKILL.md` | Agents following stale path guidance waste time | Path doc corrected in AGENTS.md during init; keep repository guidance in sync |
| medium | `graphify-out/graph.json` semantic extraction was partial during init (37/38 semantic chunks failed with HTTP 429/503 rate limit from the local LLM; 788/798 dispatched files absent from the semantic graph) | `graphify-out/graph.json`, init run log | Graph queries cover AST nodes only for most files; community labels/report are incomplete | Re-run `graphify extract .` later when the LLM provider is not rate-limited; run `graphify cluster-only .` to generate `GRAPH_REPORT.md` |
| low | `.codex/AGENTS.md` prompt pack describes an older build (`build:prod` via `build-scripts --prod`, `tests/bundling`, `lib/cli.cjs`) | `.codex/AGENTS.md`, `package.json` scripts | Agents/Codex CLI guided by stale repo commands | Regenerate or remove the stale Codex context file |

### 2. Technical Debt

| Debt item | Why it exists | Where | Risk if ignored | Suggested fix |
|-----------|---------------|-------|-----------------|---------------|
| Mixed legacy `Rgx*` and new `Decaf*` naming in the component library; `src/lib/components/index.ts` exports both `RgxDashboard` and `Decaf*` components | Rewrite program replaced components row by row (R06–R33) | `src/lib/components/index.ts`, `workdocs/ai/specs/features/for-react-new-pattern-program/roadmap.md` | Confusing public surface | Complete remaining legacy removals per program roadmap |
| Duplicate `GraphBackendUnavailableError` / backend client classes in diagrams subpath with pinned default URL | Ported from legacy package; no shared client factory | `src/diagrams/execution/GraphExecutionService.ts`, `src/diagrams/runs/GraphRunClient.ts`, `src/diagrams/services/GraphSaveService.ts`, `src/diagrams/validation/GraphWorkflowValidateClient.ts` | Inconsistent timeout/auth handling changes across clients | Centralize request/error-mapping helper if more endpoints are added |
| Storybook/demo dependencies are all installed even when out of scope for a test run | Large monorepo-style toolchain packaged in one `package.json` | `package.json`, `vite.config.ts` | Slower installs | Only prune when maintainers confirm |
| `tests/playwright` needs Vite dev server on port 8111 and sandbox fontconfig workaround | Demo-served E2E harness | `playwright.config.ts` | Environment-dependent flakiness | Keep workaround scoped to sandbox; document port override `FOR_REACT_E2E_PORT` |

### 3. Security Concerns

| Risk | OWASP category (if applicable) | Evidence | Current mitigation | Gap |
|------|--------------------------------|----------|--------------------|-----|
| Optional storage encryption falls back to returning raw ciphertext/plaintext on decrypt failure | A02 Cryptographic Failures / A04 Insecure Design | `src/lib/storage/RgxStorage.ts` (class doc + `get`/`decrypt`) | Explicit opt-in via `secret`/`keyProvider`; AES-GCM via WebCrypto (`src/lib/storage/crypto.ts`) | Silent fallback makes corruption indistinguishable from plaintext; document/consider warning |
| Diagrams backend HTTP calls carry no auth token from the library (`credentials: "include"`) | A07 Identification and Authentication Failures | `src/diagrams/runs/GraphRunClient.ts`, `src/diagrams/execution/GraphExecutionService.ts` | Backend maps 401/403 to `AuthorizationError`/`ForbiddenError` | Host must run same-origin/cookie-authorized backend; default `http://localhost:3000` emits CORS-cookied calls if misconfigured |
| XSS surfaces (HTML/SVG sanitization) covered by dedicated specs | A03 Injection | `tests/package/fa1-empty-state-xss.spec.tsx`, `tests/package/fa2-svg-sanitizer.spec.tsx`, `src/lib/pipes/safe-html.tsx` | Sanitizer pipe + tests | [TODO] full sanitizer coverage beyond the tests found |
| Credential-bearing files in repo root (`.npmtoken`, `.token`, `.env`) | A02/A05 | `.aiignore`, `.gitignore` | Ignored by VCS and AI ignore lists; Docker uses BuildKit secret | Scripts read them; ensure local permissions |

### 4. Performance and Scaling Concerns

| Concern | Evidence | Current symptom | Scaling risk | Suggested improvement |
|---------|----------|-----------------|-------------|-----------------------|
| Heavy third-party engines (ECharts, React Flow, CodeMirror, dhtmlx-gantt, xterm, mathlive, bwip-js, zxing) | `package.json` peers, `README.md` | Root entry excludes them by design; subpath imports load them | Host bundle size grows when subpaths are imported | Keep new heavy deps behind subpath entries and verify `charts-subpath-isolation`-style packaging specs |
| `vite.config.ts` bundles demo with sourcemaps and externalizes `elkjs` only | `vite.config.ts` | Demo build artifacts are large (`dist-demo` per scan metrics) | Demo-only; not library distribution | No action required for library |
| No memoization/perf harness in tests | `.codebase-scan.txt` — no performance testing configs detected | Unknown render-tree scaling | Large models with many fields may rerender often | Add targeted render benchmarks if hosts report slowness `[ASK USER]` |

### 5. Fragile/High-Churn Areas

| Area | Why fragile | Churn signal | Safe change strategy |
|------|-------------|-------------|----------------------|
| `package.json` | Frequent script/export/dependency edits from rewrite program | 26 changes in last 90 days (`.codebase-scan.txt` HIGH-CHURN) | Re-run `npm run test:lib`, `npm run test:circular`, `npm run build:prod` after edits |
| `src/lib/engine/RgxRenderingEngine.tsx` | Core engine used by every component/hook; 67 callers (codegraph) | 13 changes / 90 days | Cover with `tests/unit/engine/` and component contract specs before editing |
| `src/lib/components/register-defaults.ts` | Registers 68 default tags used everywhere | 10 changes / 90 days | Keep `register-defaults` specs and `registerDefaultComponents` tests green |
| `src/lib/components/index.ts`, `src/lib/hooks/index.ts` | Public barrels re-exporting all component APIs | 10 / 9 changes / 90 days | Check `tests/unit/surface.spec.ts` |
| `README.md`, `workdocs/5-HowToUse.md`, `workdocs/ai/specs/.../roadmap.md` | Generated/curated docs updated per row | 17 / 17 / 21 changes / 90 days | Edit source docs (`workdocs/Readme.md`, includes) rather than generated README |

### 6. `[ASK USER]` Questions

1. [ASK USER] Is the root `Dockerfile` (`.mpmrc` typo, `ENTRYPOINT ["node", "lib/cli.cjs"]`) still used, or should it be removed/updated for this library?
2. [ASK USER] `package-lock.json` root dependencies include `@ai-sdk/react`, `ai` and `zustand` that are missing from `package.json` — should they be declared in `package.json` or pruned from the lockfile?
3. [ASK USER] What is the intended ownership boundary between legacy `Rgx*` components and the new `Decaf*` components — are all `Rgx*` components to be removed by the rewrite program or kept as public contract?
4. [ASK USER] What is the target performance expectation for large render trees/forms (any benchmark or budget needed)?
5. [ASK USER] Is `.codex/AGENTS.md` still maintained, or should it be regenerated from the current repository guidance?

### 7. Evidence

- `workdocs/ai/project/.codebase-scan.txt` (HIGH-CHURN FILES, STACK DETECTION, CODE METRICS)
- `package.json`
- `package-lock.json`
- `Dockerfile`
- `.codex/AGENTS.md`
- `src/lib/storage/RgxStorage.ts`
- `src/lib/engine/RgxRenderingEngine.tsx`
- `graphify-out/graph.json`
- `tests/package/fa1-empty-state-xss.spec.tsx`
- `tests/package/fa2-svg-sanitizer.spec.tsx`
