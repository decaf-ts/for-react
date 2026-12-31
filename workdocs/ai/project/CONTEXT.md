# Project Context

> Last updated: <ISO date>
> Source: initial scaffold — fill via /grill-with-docs sessions or manual edits

Shared-language reference for domain vocabulary, decisions, and boundaries.
Agents should read this at startup. Update by appending/merging dated sections —
never regenerate or overwrite existing entries.

## Domain Vocabulary

| Term | Definition | Notes |
|---|---|---|

## Decisions

| Decision | Rationale |
|---|---|

## Boundaries

What this project explicitly does NOT do:

- 

## Open Questions

Carry forward to future sessions:

- Is the root `Dockerfile` (`.mpmrc` typo, `ENTRYPOINT ["node", "lib/cli.cjs"]`) still used, or should it be removed/updated for this library? (from codebase docs `[ASK USER]` 1)
- `package-lock.json` root dependencies include `@ai-sdk/react`, `ai` and `zustand` that are missing from `package.json` — should they be declared in `package.json` or pruned from the lockfile? (from codebase docs `[ASK USER]` 2)
- What is the intended ownership boundary between legacy `Rgx*` components and the new `Decaf*` components — are all `Rgx*` components to be removed by the rewrite program or kept as public contract? (from codebase docs `[ASK USER]` 3)
- What is the target performance expectation for large render trees/forms (any benchmark or budget needed)? (from codebase docs `[ASK USER]` 4)
- Is `.codex/AGENTS.md` still maintained, or should it be regenerated from the current repository guidance? (from codebase docs `[ASK USER]` 5)
