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
