# Project Instructions

Human-authored calibration for AI agents working in this repository.

**This file is never overwritten by any tool.** Edit it freely. Update sections by
appending and merging — never delete confirmed knowledge unless it is wrong.

Structural truth lives in the live indexes (codegraph, graphify). This file holds
what no index can infer: your corrections, vocabulary, and conventions.

---

## Scope Boundaries

Paths agents should include or skip beyond `.aiignore` / `.gitignore`:

```
# Example:
# include: migrations/**
# skip: src/legacy/**  — deprecated, do not touch
```

---

## Domain Vocabulary

Terms the project uses with project-specific meaning. Flag ambiguities.

| Term | Meaning here | Notes |
|---|---|---|
| <!-- | | --> |

---

## Decisions

Confirmed decisions agents must not re-litigate. Append, dedupe by text.

| Decision | Rationale |
|---|---|
| **MANDATORY, no exceptions:** whenever a spec or plan is requested, invoke the `spec-lean` skill via the `Skill` tool before writing anything. Never draft a spec or plan inline, never emulate the skill, and never substitute another planning flow — even for requests that look small or obvious. | Guarantees the structured 4-phase flow (Specify, Design, Tasks, Execute), requirement traceability, atomic tasks, and independent verification. Skipping it is a contract violation, not a shortcut. |
| <!-- | | --> |

---

## Gotchas

Non-obvious behavior, traps, root causes worth remembering.

- <!-- Example: the `Repository` pattern here is custom — do not assume standard DDD semantics. -->

---

## Conventions

Naming, structure, or style rules specific to this repository.

- Tickets follow the bug-report naming with `BUG` swapped for `TICKET`: `TICKET-DD-MM-YYYY-NN.md`,
  authored via the `handoff` skill, resolved by moving to
  `workdocs/ai/artifacts/.history/`.
- Source files stay under 1500 lines of code, blank lines and comments not counted. Where ESLint is
  already configured, enforce it with the core rule `max-lines`
  (`"max-lines": ["error", { max: 1500, skipBlankLines: true, skipComments: true }]`, no plugin needed). Existing files above the
  limit: start the rule as `warn` or scope it to new files, then tighten. Where no linter exists, do
  not add one for this (see the validation gate below); open a `TICKET`.


### Pre-Commit and Documentation Quality Gate

- Before creating any commit, inspect `git diff` for changes in documentation and for any new undocumented code.
- If undocumented or out-of-date code/JSDoc is found, update the documentation or invoke `/dmc-document`.
- Execute the full validation chain whith no errors of Mandatory End-of-Task Validation

### Mandatory End-of-Task Validation

Before marking any task as complete, run every validation step below that applies to this
repository, in order, stopping at the first failure. Discover the real commands from the project's
manifest and tooling (`package.json` scripts, `composer.json`, `pyproject.toml`, `Makefile`,
`Cargo.toml`, `go.mod`, CI workflows, etc.) — never invent a command that is not configured.

| Step | Applies when | Examples | Pass criteria |
|---|---|---|---|
| 1. Type-check / compile | The language has a type checker or compile step | `npx tsc --noEmit` (per tsconfig: lib, spec, app), `mypy`, `phpstan`, `go build ./...`, `cargo check` | 0 errors |
| 2. Lint | A linter is configured | `npm run lint`, `npx ng lint`, `eslint`, `ruff`, `phpcs`, `golangci-lint` | 0 errors, 0 warnings |
| 3. Tests | A test suite exists | `npm test`, `npx ng test --no-watch`, `pytest`, `phpunit`, `go test ./...`, `cargo test` | All tests pass, non-interactive / no watch mode |
| 4. Build | A build script exists and the change affects built output | `npm run build`, `ng build`, `composer dump-autoload`, `cargo build` | Build succeeds |
| 5. Docs | A docs generation command exists | `npm run docs` (Typedoc/JSDoc), `phpdoc`, `mkdocs build`, `sphinx-build` | Docs build without errors |

Record the resolved commands for this repository here once confirmed, so later sessions skip discovery:

```bash
# Example (TypeScript/Angular library):
# npx tsc -p tsconfig.spec.json --noEmit && npx tsc -p tsconfig.lib.json --noEmit && npx ng lint lib && npx ng test app --no-watch && npm run docs
```

- Skip a step only when its tooling genuinely does not exist in the repository; state each skipped step and why in the task completion report.
- Never add missing tooling (test runner, linter, docs generator) just to satisfy this gate — open a `TICKET` instead.
- A failing step blocks completion; fix the root cause, never disable the check.