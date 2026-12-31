# for-react — repository guidance

`@decaf-ts/for-react`: React rendering engine for Decaf decorated models. Rewritten to the current
`@decaf-ts/for-angular` pattern on branch `DECAF-895_newForReact` (AD-002).

## Folders

| Path | Contents |
| --- | --- |
| `src/lib/` | Main library: `engine/`, `components/`, `directives/`, `hooks/`, `services/`, `i18n/`, `pipes/`, `utils/`, `shared/`; `public-apis.ts` is the public surface |
| `src/<entry>/` | Secondary entries: `agent`, `barcode`, `calendar`, `charts`, `code-editor`, `cron`, `gantt`, `kanban`, `math`, `scrum`, `storyboard` (and new entries added by the program) |
| `tests/unit/`, `tests/integration/`, `tests/playwright/` | Jest collects only `tests/`; engine contract specs live in `tests/unit/engine/contract/` |
| `demo/` | Demo application |
| `scripts/` | Build and packaging scripts used by `build:prod` and `test:lib` |
| `workdocs/ai/specs/` | Program and feature specs (`features/for-react-new-pattern-program/POLICY.md` and `roadmap.md`) |
| `workdocs/ai/skills/` | Repository-local skills, created by the program (it starts empty; R06 adds `decaf-react-component`) |
| `workdocs/ai/reports/` | Row execution reports |
| `lib/`, `docs/`, `node_modules/` | Generated output — read-only |

## Commands

| Purpose | Command |
| --- | --- |
| Install (reads the token file itself) | `npm run do-install` |
| Lint | `npm run lint` |
| Type-check | `npx tsc --noEmit -p tsconfig.json` |
| All tests (Jest, excluding Playwright) | `npm run test:all` |
| Single spec / subset | `NODE_ENV=test npx jest --watchman=false --verbose <paths>` |
| Library build | `npm run build:prod` |
| Built-artifact gate | `npm run test:lib` |
| Circular dependency check | `npm run test:circular` |
| Program roadmap gate | `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` |

Never open, print or copy `.npmtoken`, `.token` or `.env*`. Do not add, upgrade or remove a
dependency by hand.

## Gates of every row

```bash
npm run lint
npx tsc --noEmit -p tsconfig.json
npm run test:all
npm run build:prod && npm run test:lib
npm run test:circular
node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs
```

A gate that is already red is reported to the owner before it is touched. The branch stays green at
every commit.

## Commit format

`DECAF-895: <type>(<scope>): <summary>` — no co-author and no tool attribution line. `git add` by
explicit path. Push only when the owner asks. Never amend, rebase, reset or stash on the program
branches.

## Program rules and skills

- Rules for every row: [POLICY.md](workdocs/ai/specs/features/for-react-new-pattern-program/POLICY.md).
  The roadmap order is [roadmap.md](workdocs/ai/specs/features/for-react-new-pattern-program/roadmap.md).
- The program's reference is `../for-angular` (read-only). Its repository skills live at
  `../for-angular/workdocs/ai/skills/<name>/SKILL.md` and load first for the rows that name them:
  `spec-lean`, `decaf-angular-renderer`, `decaf-angular-testing`, `decaf-angular-component`,
  `decaf-angular-styling`, `decaf-code-smells`, `decaf-angular-storybook`, `decaf-angular-pages`,
  `decaf-angular-providers`, `decaf-angular-route-access`.
- Global skills used by the program include `typescript`, `vitest` (reference only; Jest stays the
  runner), `context7-mcp`, `frontend-design`, `accessibility-audit`, `playwright-cli`,
  `playwright-tests`, `security-check` and `code-reviewer`.

## Overview

`@decaf-ts/for-react` — React rendering engine and Decaf component kit for the decaf-ts stack:
model-driven forms, CRUD views, lists, shell and routes, hooks and services, runtime
`ModelBuilder` tooling, and optional subpath exports for editors, diagrams, charts, calendars,
boards, camera, scanner and terminal.

## First: Load Repository Skills (MANDATORY)

Before the first edit, review, or answer about a repository area, the main agent itself MUST:

1. List the repo-local skill dirs (`workdocs/ai/skills`, `skills`) and read the skill table in the repo agent config (this file).
2. Load every matching skill. If `Skill` returns "Unknown skill", Read the `SKILL.md` at that path. Never skip it.
3. Name the loaded skills in the first reply that acts on the area. If none matches, say so in one line.

Passing a skill path to a subagent does not satisfy the main agent's own duty.

## Startup Preferences

| Preference   | Value   | Notes                                              |
| ------------ | ------- | -------------------------------------------------- |
| Caveman Mode | enabled | Activate the `caveman` skill at session start. |
| ponytail     | full    | Prefer the simplest working implementation.        |

## Project Instructions

These files are imported below, so they load with this file at session start — reading them is
not optional and does not depend on the agent remembering to open them.

@./workdocs/ai/project/instructions.md
@./workdocs/ai/project/CONTEXT.md

`instructions.md` holds human-authored calibration (scope boundaries, vocabulary, decisions,
gotchas, conventions). `CONTEXT.md` holds the shared-language reference.
Follow the protocols, boundaries and conventions defined there.

If an import above resolves to nothing, say so before proceeding on general knowledge.

Durable project decisions go in `instructions.md` under Decisions.

## Directory Map

| Path | Description | Notes |
| --- | --- | --- |
| `src/lib/` | Main library: `engine/`, `components/`, `hooks/`, `services/`, `storage/`, `guards/`, `handlers/`, `directives/`, `pipes/`, `i18n/`, `shared/`, `utils/`, `model-builder/`; public surface `src/lib/public-apis.ts` | Source of the root package entry |
| `src/<entry>/` | Optional subpath entries: `agent`, `barcode`, `calendar`, `camera`, `charts`, `code-editor`, `cron`, `diagrams`, `gantt`, `kanban`, `math`, `scanner`, `scrum`, `storyboard`, `terminal` | Heavy third-party engines load only through these subpaths |
| `src/assets/` | Theme stylesheets, icons and images | Register/bundle via `scripts/build-lib-css.mjs`, `scripts/bundle-styles.mjs` |
| `tests/unit/`, `tests/integration/`, `tests/playwright/`, `tests/package/` | Jest suites (unit/integration), Playwright demo specs, packaging checks; `tests/setup.ts` shared setup | Jest collects only `tests/`; engine contract specs live in `tests/unit/engine/contract/` |
| `demo/` | Demo application served by Vite on port 8111 | `npm run dev`, `npm run build:demo` |
| `scripts/` | Build and packaging scripts used by `build:prod` and `test:lib` | |
| `public/` | Demo static assets and i18n JSON catalogs | |
| `workdocs/` | Public module documentation sources; `workdocs/ai/` holds program specs, artifacts, reports, skills, project docs | Edit `workdocs/Readme.md` sources, not generated `README.md` |
| `workdocs/ai/project/` | Human knowledge files (`instructions.md`, `CONTEXT.md`) and generated codebase docs | Generated snapshots; refresh via `/dmc-codebase-analysis generate` |
| `.github/` | GitHub Actions workflows (build, CodeQL, Snyk, Trivy, pages, release) | |
| `bin/` | Release/sync helper shell scripts | |
| `lib/`, `docs/`, `dist/`, `dist-demo/`, `storybook-static/` | Generated output | Read-only |

## Read-Only Directories

Never modify the following directories unless the user explicitly asks:

- `lib/`
- `docs/`
- `node_modules/`
- `dist/`
- `dist-demo/`
- `storybook-static/`

## Local Security Rules

- Never read, modify, or expose the contents of `.env`, `.npmtoken`, `.token`, `.confluence-token` or `.dockertoken`.
- Never exfiltrate secrets or private data.
- Do not perform any destructive commands unless explicitly requested by the owner.
- **Exception — SQL execution:** when the user explicitly asks to run SQL commands or database queries, use credentials from `.env` only in-session. Never save credentials, query results, or database data to any persisted location.

## Architecture Mindset

The essence of the `architect` agent, applied in every session.

1. **Orient first.** Query codegraph/graphify (or grep as fallback) for existing patterns, symbols, and blast radius before designing anything. Reuse beats creation; building what exists a few files over is a defect.
2. **Trace the flow end to end** before choosing where a change goes. The right layer matters more than the easy layer.
3. **Design before code** for anything non-trivial: name the interface, what it hides, and one rejected alternative with the reason it lost.
4. **Prefer deep modules** — small interface, real behavior behind it. No pass-through layers, no speculative abstraction.
5. **State trade-offs.** Two plausible designs → present both with a recommendation, never silently pick. Say what the choice gives up.
6. **Record decisions** where they live by scope: feature-scoped → the spec skill's own log (`.specs/STATE.md`); cross-cutting → an ADR in the repository's project docs (`workdocs/ai/project/`). Never re-litigate a recorded decision.
7. **Think in systems, not features.** Good architecture makes the next 100 features cheaper; bad architecture makes the next one a rewrite. Treat tech debt like financial debt — track it, pay it down deliberately; ignoring it compounds.

## Delegation to Other Harnesses

**Whenever you need to delegate work to agents of other harnesses (e.g. `claude`, `claudez`, `claudex`, `codex`, `agy`, `opencode`, `hermes`), you MUST use the `runner` skill.**

- Invoke it via the `Skill` tool. Never launch another harness CLI directly through ad hoc shell commands.
- If the user did not name a harness, ask which one before delegating.
- You remain the mediator: verify the delegated result before reporting it as done.

## Working Rules

- Confirm the working directory before creating or modifying files.
- Do not write files until the startup chain above has been completed.
- Keep changes inside the repository root unless a higher-priority instruction explicitly allows an external path.
- This file is the source of truth for repository-specific behavior such as caveman mode, command usage, and startup preferences.

## Relevant Skills

| Skill | Use cases in this repo |
| --- | --- |
| `accessibility-audit` | Audit and fix WCAG 2.2 AA issues in `Decaf*` components and their tests (`tests/unit/components`, Playwright a11y specs). |
| `archify` | Build and refresh the repository system map under `workdocs/ai/project/system-map/` and architecture diagrams. |
| `code-reviewer` | Review TypeScript/React diffs for correctness, regressions, pattern adherence and test coverage before merge. |
| `codebase-analysis` | Regenerate the seven codebase docs in `workdocs/ai/project/` and inspect calibration files. |
| `context7-mcp` | Fetch current docs for React 19, Ionic 9, React Router 7, CodeMirror, ECharts, React Flow, Vite and other dependencies. |
| `frontend-design` | Design and build new first-party React components/pages while respecting the existing Decaf kit and tokens. |
| `graphify` | Answer codebase/architecture questions from `graphify-out/graph.json` (when present); query before broad greps. |
| `playwright-cli` | Drive the demo on port 8111 for UI inspection and manual browser checks. |
| `playwright-tests` | Write and debug E2E specs in `tests/playwright/` and Playwright config/test infrastructure. |
| `security-check` | Threat-model and scan changes touching storage encryption, sanitization (`safe-html`) or the diagrams HTTP clients. |
| `skt-code-documenter` | Maintain JSDoc/TSDoc and component `README.md` files; keep the docs parity checks green. |
| `spec-lean` | Author specs (`plan.md`, `checks.md`) for feature work — required for every spec/plan request in this repository. |
| `implement` | Execute a planned spec or ticket with proof-backed checks and an independent verifier. |
| `surgical-patch` | Fix bugs or small behavior changes at the narrowest responsible layer with regression proof. |
| `safe-refactor` | Restructure shared components/engine code while preserving behavior. |
| `verify-and-stop` | Run the row gates and prove acceptance conditions without expanding scope. |
| `handoff` | Write `HANDOFF-*`, `BUG-*` and `TICKET-*` artifacts under `workdocs/ai/artifacts/` and close them into `.history/`. |
| `grill-with-docs` | Guided sessions that produce/update `workdocs/ai/project/CONTEXT.md`. |
| `learn` | Record confirmed gotchas/rules as ai-memory pages and retrieve prior lessons before risky work. |
| `ai-memory-retrieval` | Read prior sessions, decisions, rules and handoffs from ai-memory. |
| `ai-memory-durable-pages` | Explicit saves of durable or time-bounded project knowledge. |
| `ai-memory-handoff` | Cross-session/cross-agent handoff continuity. |
| `ai-memory-learning-maintenance` | Consolidation, linting and maintenance of the ai-memory wiki. |
| `ai-memory-messaging` | Cross-project inbox messaging from/to this repository. |
| `ai-memory-routing-install` | Install/refresh ai-memory routing snippets and Agent Skills. |
| `typescript` | Advanced generics, conditional/mapped types, decorators and strict typing used across `src/`. |
| `vitest` | Reference only for Vite config/library build patterns; Jest remains the test runner. |
| `runner` | Delegate work to other installed harness CLIs (Codex, etc.) when the owner requests it. |
| `skill-creator` | Author or update repository-local skills under `workdocs/ai/skills/`. |

## Codebase Docs

Generated snapshots under `workdocs/ai/project/` (read on demand; never `@`-imported). For live
structure or architecture questions, query codegraph/graphify first.

| Doc | Read before |
| --- | --- |
| `workdocs/ai/project/ARCHITECTURE.md` | changing layers, modules or flows |
| `workdocs/ai/project/CONVENTIONS.md` | writing new code |
| `workdocs/ai/project/INTEGRATIONS.md` | touching external services or data stores |
| `workdocs/ai/project/TESTING.md` | writing or running tests |
| `workdocs/ai/project/STACK.md`, `STRUCTURE.md`, `CONCERNS.md` | onboarding, or locating code and known risks |
