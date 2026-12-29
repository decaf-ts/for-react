# Implementer prompt - R02 services-i18n-storage

## Task

Implement row R02 of the for-react new pattern program: `services-i18n-storage` on branch `DECAF-895_newForReact`.

- Work folder: `/home/demerson/development/pdm/decaf/decaf-ts/for-react`. Run every command from there.
- Spec: `workdocs/ai/specs/features/services-i18n-storage/plan.md`.
- Checks: `workdocs/ai/specs/features/services-i18n-storage/checks.md`.
- Report: `workdocs/ai/specs/features/services-i18n-storage/REPORT.md` (read the planner sections and `## Decision`;
  keep them untouched; add your completion report and `## Tokens` line).
- Evidence: `workdocs/ai/specs/features/services-i18n-storage/evidence/` (`baseline-gates.md`, `reference-delta.md`,
  `PROPOSALS.md`).
- Read `AGENTS.md` first. The program rules are
  `workdocs/ai/specs/features/for-react-new-pattern-program/POLICY.md`; the roadmap row is R02; file ownership is
  `scopes.json`. The reference is `../for-angular` at `dade7939` (read-only).

## Boundaries

- Branch `DECAF-895_newForReact`, in place. No worktree, no new branch.
- Work directly on that branch, alone. No subagents; single thread.
- Never push. Never amend, rebase, reset or stash.
- Never read, print or copy `.npmtoken`, `.token` or `.env*`.
- Do not add, upgrade or remove a dependency by hand.
- `src/diagrams/**` is out of the program: do not touch it.
- `../for-angular` is read-only reference.
- One heavy command at a time (test, build, lint, type-check). Never two at once.
- Files outside this task already changed in the working tree stay as they are: the handoff move under
  `workdocs/ai/artifacts/`, `workdocs/ai/reports/for-react-r01-review2.md` and `workdocs/ai/sessions/`. Do not stage,
  revert or edit them.
- Commit format: `DECAF-895: <type>(<scope>): <summary>` with no co-author or tool attribution line. `git add` by
  explicit path; commit only the task's files.
- Respond in caveman mode. Every file you write is in English.

## Implementer steps (feature playbook, copied as written)

1. Build in small slices that each end in a check; verify each before the next; commit per slice. Follow
   `## Regression test`: when `required`, the test comes with the slice, before the code.
2. Surgical edits; a shared primitive changed for this feature is carried to all its consumers, each verified.
3. Run the live scenario on the surface; save `after-*` evidence. Run the affected gates (flow, "Gates"; and every
   `checks.md` proof on the spec route).
4. Report in `REPORT.md`: what was built, the data shape, deviations, flagged decisions, the scenario's result,
   `## Tokens`.

## Slices

Execute S1 to S6 as listed in `checks.md`; one commit per slice:

1. S1 storage (`tests/unit/storage/`)
2. S2 media service (`tests/unit/services/media.spec.ts`)
3. S3 menu and router services (`tests/unit/services/menu.spec.ts`, `router.spec.ts`)
4. S4 i18n, catalogs and translate service/provider (`tests/unit/i18n/`)
5. S5 pipes, sanitizer and shared helpers (`tests/unit/pipes/`, `tests/unit/utils/helpers.spec.ts`)
6. S6 useRgxBase, services context, barrels, compatibility specs (`tests/unit/hooks/`, `tests/unit/services/context.spec.tsx`,
   `tests/unit/services/exports.spec.ts`, updated legacy specs, shared barrels)

Record each slice commit's sha in `REPORT.md`. Run the affected tests for each slice and the full gates at the end,
one heavy command at a time. Run every `checks.md` proof (`Run ...` lines and lone proofs) and paste its result in
`REPORT.md`. If a choice appears that changes scope, public API or behaviour and is not already decided, stop and reply
`STATUS: BLOCKED - <reason>`. If you cannot finish, stop cleanly at a slice boundary and reply
`STATUS: PARTIAL - <what is missing>`.

## Files to change

- src/lib/storage/constants.ts
- src/lib/storage/crypto.ts
- src/lib/storage/interfaces.ts
- src/lib/storage/RgxStorage.ts
- src/lib/storage/RgxIndexedDbKeyProvider.ts
- src/lib/storage/RgxPassphraseKeyProvider.ts
- src/lib/storage/index.ts
- src/lib/services/RgxMediaService.ts
- src/lib/services/RgxMenuService.ts
- src/lib/services/RgxRouterService.ts
- src/lib/services/RgxTranslateService.ts
- src/lib/services/RgxContext.tsx
- src/lib/services/index.ts
- src/lib/i18n/Loader.ts
- src/lib/i18n/FakeLoader.ts
- src/lib/i18n/agent-translate-fallback.ts
- src/lib/i18n/data/en.json
- src/lib/i18n/data/pt.json
- src/lib/i18n/data/en.ts (delete)
- src/lib/i18n/data/pt.ts (delete)
- src/lib/i18n/index.ts
- src/lib/pipes/safe-html.tsx
- src/lib/pipes/translate.ts
- src/lib/pipes/truncate.ts
- src/lib/pipes/index.ts
- src/lib/utils/helpers.ts
- src/lib/utils/constants.ts
- src/lib/utils/index.ts
- src/lib/utils/window.ts (delete)
- src/lib/hooks/useRgxBase.ts
- src/lib/hooks/helpers.ts
- src/lib/hooks/index.ts
- src/lib/public-apis.ts
- src/lib/for-react-common.ts (import of getWindow only)
- src/agent/react/useAgentChat.ts (import of getWindow only)
- tests/unit/storage/storage.spec.ts
- tests/unit/storage/indexeddb-key-provider.spec.ts
- tests/unit/storage/passphrase-key-provider.spec.ts
- tests/unit/services/media.spec.ts
- tests/unit/services/menu.spec.ts
- tests/unit/services/router.spec.ts
- tests/unit/services/context.spec.tsx
- tests/unit/services/exports.spec.ts
- tests/unit/i18n/loader.spec.ts
- tests/unit/i18n/translate.spec.ts
- tests/unit/i18n/provider.spec.tsx
- tests/unit/pipes/safe-html.spec.tsx
- tests/unit/pipes/translate.spec.tsx
- tests/unit/pipes/truncate.spec.ts
- tests/unit/utils/helpers.spec.ts
- tests/unit/hooks/useRgxBase.spec.tsx
- tests/unit/services.spec.ts
- tests/unit/utils.spec.tsx
- tests/unit/surface.spec.ts
- workdocs/ai/specs/features/services-i18n-storage/REPORT.md

The list guides, it does not restrict. Record every file changed outside it in `REPORT.md` as a
`DECISION FLAGGED FOR REVIEW` with the path and why. Do not add files under `src/lib/shared/` (owned by R01).

## Skills

There are no repository-local skills yet (`workdocs/ai/skills/` does not exist; R06 creates the first). Read in this
order:

1. `/home/demerson/development/pdm/decaf/decaf-ts/for-angular/workdocs/ai/skills/spec-lean/SKILL.md` - plan/checks/build
   discipline; load its `references/build.md` before committing.
2. `/home/demerson/development/pdm/decaf/decaf-ts/for-angular/workdocs/ai/skills/decaf-angular-renderer/SKILL.md` -
   engine/decorator contract reference (read-only reference; React applies the React sections of the plan).
3. `/home/demerson/development/pdm/decaf/decaf-ts/for-angular/workdocs/ai/skills/decaf-angular-testing/SKILL.md` -
   what a spec must cover, adapted from Vitest to Jest.
4. `/home/demerson/development/saaskit/utils/ai/skills/typescript/SKILL.md` - types for stores, key providers and public
   API.
5. `/home/demerson/development/saaskit/utils/ai/skills/vitest/SKILL.md` - reference only; Jest stays the runner.
6. `/home/demerson/development/saaskit/utils/ai/skills/context7-mcp/SKILL.md` - React 19, React Router and WebCrypto /
   IndexedDB facts if needed.
7. `/home/demerson/development/saaskit/utils/ai/skills/security-check/SKILL.md` - HTML, SVG, URL sinks, storage
   encryption and sanitizer review.

## Common rules

1. **Code documentation stays current.** When you change code, update the documentation comments of what you touched
   in the same change, in the language's own format (JSDoc/TSDoc): description, parameters, return, thrown errors and
   examples must match the new behaviour. A new public symbol gets its doc comment, following the convention of the
   neighbouring files. Do not rewrite or delete documentation of code you did not change. List the documented symbols
   in the completion summary.
2. **Token report.** Report the input and output tokens your own harness exposes for this run and add them to
   `REPORT.md`'s `## Tokens` section as the `implementer:` line. When the harness exposes none, write `not available` -
   never estimate.

## Gates

- **Task scope:** as in Boundaries. A denied command is reported, not worked around.
- **Completion gate:** end with an explicit summary: exactly which files were created/changed/deleted and how, each
  slice commit sha, the result of every `checks.md` proof and gate, the token report and the documented symbols.
- **Decision gate:** on ambiguity, make the best-reasoned call, apply it, and flag it:
  `DECISION FLAGGED FOR REVIEW: <what was decided> vs <the alternative> — <reasoning>`.
- **Never narrate.** End the reply with `STATUS: DONE`, `STATUS: PARTIAL - <what is missing>` or
  `STATUS: BLOCKED - <reason>`.
