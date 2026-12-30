# R17 agent-removal review

Independent reviewer pass for row R17 `agent-removal` on branch `DECAF-895_newForReact`.

- Base commit: `d42839210fd30e6b0f590e90489b445699e421cd` (HEAD == base; the row is uncommitted on the
  shared working tree that also holds the approved R13-R15 and concurrent R16-R32 work).
- Read: `REPORT.md`, `plan.md`, `checks.md`, `REVIEWER-PROMPT.md`, `evidence/` (baseline-gates,
  dependency-audit, reference-delta, PROPOSALS, PLAN, after-agent-removal), `AGENTS.md`, POLICY/roadmap
  R17, and the scoped working-tree diff of every R17 path plus shared files.
- Live-run evidence: `evidence/review-head-agent-removal.md` (own runs, 2026-12-30).
- No code or test edit; only this verdict file and the head-run evidence were written. No commit, push,
  install, worktree or subagent.

Verdict: **APPROVED**

## Proof match (own reruns vs REPORT.md / checks.md)

| Proof group | Rerun | Matches REPORT |
| --- | --- | --- |
| agentremoval | 7/7 passed, fixed names match C1-C9 | yes |
| scoped | 51 passed: helpers 15, code-editor 32, styles-bundle 4 | yes |
| carriers | 14 passed: translate 6, terminal-entry 8 | yes |
| s2 | 5 suites / 45 tests passed | yes |
| circular | no circular dependency found | yes |
| program | `ok: 34 rows, 357 for-angular sources, 25 contracts` | yes |
| lib | `test:lib OK - 15 esm, 14 cjs and 58 declared targets verified`; `lib/agent` absent | yes |
| full | 330 suites / 3520 tests passed | yes |
| demo | `built in 17.98s`; demo tsc exit 2 with only the three R33 base errors, literal C11 proof exit 0 | yes |
| lint / tsc | exit 0 / exit 0 | yes |
| build-storybook (page prompt) | exit 0 | n/a (not in REPORT) |

`checks.md` greps verified: `zero-use` (4 hits), `AGENTS.md` (8 hits), `R16/R18 preserved` (1 hit) in
`REPORT.md`.

## Doors 1-8

1. Door 1: `src/agent` absent (71 guarded files, 47 folders); `package.json` `exports` has no `./agent`
   or `./agent/styles.css`; all other exports present. Pass.
2. Door 2: no agent bundle block in `scripts/bundle-styles.mjs`, no `"agent"` in `ENTRIES`, no
   `lib/agent/styles.css` after `npm run build:prod`. Pass.
3. Door 3: `demo/pages/AgentPage.tsx` absent; `demo/App.tsx` has no import/`"/agent"` title/route;
   `demo/constants.ts` has no `menu.agent`; `demo/main.tsx` has no agent CSS import; `demo/styles.css`
   has no `.agent-demo`; other routes/menu/styles remain (`.charts-page__visually-hidden`,
   `.dcf-storyboard-tutorial` asserted in the guard). Pass.
4. Door 4: `tests/integration/agent` and both Playwright agent specs absent; helpers 15, code-editor
   32 (test renamed), styles-bundle 4; new 7-test guard present with the exact fixed names. Pass.
5. Door 5: zero-use re-check empty for `ai`, `@ai-sdk/react`, `zustand`, `zod` across `src`, `demo`,
   `.storybook`, `tests`, `scripts` (own run); the four declarations gone from `package.json`
   (dependencies, peerDependencies, devDependencies); `package-lock.json` was not hand-edited and was
   not refreshed (offline `ENOTCACHED`) - owner dependency debt, flag confirmed; transitive `zod`
   (`node_modules/zod`, `node_modules/@decaf-ts/as-zod`) retained. Pass with flagged debt.
6. Door 6: README and the four root workdocs sources lose the agent sections and keep non-agent text;
   `agent.terminal.emulator.unavailable` kept; `src/agent/README.md` gone with the folder; full README
   regeneration not run; `AGENTS.md` unchanged (line 11 `agent` entry) and flagged. Pass.
7. Door 7: `tests/unit/agent-removal.spec.ts` has exactly the seven fixed tests; guard scans
   `src`/`demo`/`tests`/`scripts`/`.storybook` skipping itself. Pass.
8. Door 8: all gates green; S2 specs green; `src/lib/i18n/agent-translate-fallback.ts`,
   `src/lib/i18n/index.ts`, `src/diagrams/**`, R18 builder files and `AGENTS.md` unchanged; the
   uncommitted edits on `src/lib/i18n/data/{en,pt}.json`, `src/lib/components/dashboard/RgxDashboard.tsx`,
   `src/terminal/**`, `check-program.mjs` and `README.md` non-agent lines belong to concurrent rows.
   Pass.

## Flagged decisions spot-check

- Dependency removal + offline lock: code matches the flag (`package.json` clean, lock stale, not
  hand-edited). Accepted as owner dependency debt by the review prompt.
- Root docs split with R33: matches; README keeps concurrent-row sections and non-agent text.
- `AGENTS.md` untouched: matches; stale line 11 recorded.
- Dead `.agent-demo` CSS removal: matches; no other demo selectors lost.
- Code-editor test rename: matches (line 978 `updates the demo caller to DecafCodeEditor`, 32 tests).

## Findings

### Refusing

None.

### Notes (not refusing)

- Major (accepted owner debt, flagged): `package-lock.json` root package entry still declares `ai`,
  `@ai-sdk/react`, `zustand` and `zod` while `package.json` no longer declares them. The permitted
  offline refresh failed (`ENOTCACHED` for `@xterm/addon-fit`); no hand edit was made. A
  network-enabled `npm install --package-lock-only` must run before release/publish and before any
  CI `npm ci` on this tree. AC 9's lock clause is therefore unmet by design of the prompt's carve-out.
- Minor: `REPORT.md` points to `evidence/after-agent-removal.md` for the verbatim proof outputs and
  grep outputs instead of pasting them inline (AC 16 wording); the evidence file carries them and all
  `checks.md` proofs pass.
- Minor: `AGENTS.md:11` still lists `agent` in the folder table (R00-owned, flagged for owner/R33).
- Minor (R33/other-row debt, not R17): `workdocs/4-Description.md` and `workdocs/5-HowToUse.md` still
  list `calendar`/`kanban`/`scrum`/`storyboard` as stylesheet subpaths and say `math` has no
  stylesheet, while concurrent rows removed those style exports and added `./math/styles.css`. R17
  only removed `agent`; full workdocs rewrite is R33 work.
- Note (structural heuristic): `code_quality_checker.py` on `tests/unit/agent-removal.spec.ts` scores
  100/A with one medium `long_function` smell (`countTests` length, a parser artifact of the table
  arrays); `scripts/bundle-styles.mjs` scores 95/A (`copyGridImages` length/complexity, pre-existing,
  not R17). `pr_analyzer.py` not run: the row is uncommitted, so no commit range isolates it.
- Note (spec diff): the spec folder `workdocs/ai/specs/features/agent-removal/` is untracked and has
  no earlier committed revision, so no approved-vs-current diff exists; `plan.md` `Approved` line
  matches the recorded owner authorization.

## Sensitive data

None in the diff, the spec folder, `REPORT.md` or `evidence/`.

## Tokens

- reviewer: not available (harness exposes no token report for this run)
