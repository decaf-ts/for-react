---
author: claude/neutron
session: 07c227df-b090-40cd-ab8d-8e8727759141
date: 2026-12-31
---

# TICKET-31-12-2026-03 — Update consumer skills after the ./builders entry and legacy RgxModelBuilder restore

Found on 2026-12-31 during the Lane C parity review (`workdocs/ai/specs/angular-parity/REVIEW-lane-c.md`,
finding M4).

## What is missing

The skills writer owns `workdocs/ai/skills/` and `skills/`; Lane C cannot edit them. After the
model builder was ported into the `./builders` secondary entry (and legacy `RgxModelBuilder` was
kept as a deprecated root compatibility surface), these references are stale:

- `workdocs/ai/skills/decaf-react/references/library-gaps.md:31` still says
  "No `/builders` subpath entry".
- `workdocs/ai/skills/decaf-react/references/components.md:48`,
  `workdocs/ai/skills/decaf-react/SKILL.md:141`,
  `workdocs/ai/skills/decaf-react-providers/SKILL.md:64` and
  `workdocs/ai/skills/decaf-react-component/SKILL.md:217` still describe `RgxModelBuilder` as the
  only builder and say "72 default tags" (now 71 default tags plus the registered
  `ngx-decaf-model-builder` builder tag in the builders entry).
- `skills/decaf-react-ui/` generated guides and `api.json` do not yet list
  `DecafModelBuilder` under `./builders`.

## Starting point

Regenerate the consumer UI skill with `node skills/decaf-react-ui/scripts/build.mjs` (and check
with `node skills/decaf-react-ui/scripts/check.mjs`), then update the `decaf-react*` skill
documents to describe `DecafModelBuilder` in `@decaf-ts/for-react/builders` and the deprecated
root `RgxModelBuilder` contract. Use `src/builders/model/README.md` as the source of truth.

## Closing

The agent that resolves this MUST move this file to `workdocs/ai/artifacts/.history/` in the same
change that completes it; in a team-mode session the orchestrator's closing commit does it, after
the reviewer approves.
