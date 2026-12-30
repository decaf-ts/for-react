# R32 terminal review-fix lane

- Reviewer input: `workdocs/ai/specs/features/terminal/evidence/R32-REVIEW.md` (CHANGES REQUESTED).
- Branch `DECAF-895_newForReact`, HEAD `d42839210fd30e6b0f590e90489b445699e421cd` (row uncommitted).
- No commit, push, install, worktree, subagent or secrets.

## Finding 1 (Blocker) - free-text rows confirm/submit on every keydown

Root cause: both components bound `onKeyDown={handleEnter}` on the free-text row and
`handleEnter` unconditionally called `event.preventDefault()` then `confirm()`/`submit()`.
The for-angular reference binds `(keydown.enter)` only
(`terminal-approval.component.html:291`, `terminal-question.component.html:141`), so every
printable key bubbled, was prevented and emitted a premature decision/answer.

Fix:
- `src/terminal/components/terminal-approval/DecafTerminalApproval.tsx` (`handleEnter`)
- `src/terminal/components/terminal-question/DecafTerminalQuestion.tsx` (`handleEnter`)

Both now return without touching the event unless `event.key === "Enter"` and the event is not
an IME composition (`event.nativeEvent.isComposing` or `event.keyCode === 229`); only then
`preventDefault()` and `confirm()`/`submit()`.

Regression tests added (Enter tests kept unchanged):
- `tests/unit/components/terminal-approval.spec.tsx`: "ignores non-Enter keydowns on the
  free-text input without confirming" - fires `key: "a"` on the free-text input, asserts
  `event.defaultPrevented === false` and no decision emitted.
- `tests/unit/components/terminal-question.spec.tsx`: "ignores non-Enter keydowns in the
  free-text input without submitting" - fires `key: "a"` on the free-text input, asserts
  `event.defaultPrevented === false` and no result emitted.

## Finding 2 (Major) - `package-lock.json` not refreshed for optional xterm peers

Attempted offline lock refresh exactly as instructed, in a scratch copy inside the repo so the
shared concurrent `package-lock.json` could not be damaged:

```text
$ mkdir -p .lock-scratch && cp package.json package-lock.json .lock-scratch/
$ cd .lock-scratch && npm install --package-lock-only --offline --ignore-scripts
npm error code ENOTCACHED
npm error request to https://registry.npmjs.org/@xterm%2faddon-fit failed: cache mode is 'only-if-cached' but no cached response is available.
EXIT:1
```

The scratch lock stayed byte-identical to the repo lock (`cmp` unchanged); scratch removed.
Per the owner rule the lockfile was NOT hand-edited and `package.json` xterm declarations were
not modified. Recorded as pending owner dependency debt: `package-lock.json` needs an online
`npm install --package-lock-only --ignore-scripts` run by the owner/integration to add
`@xterm/xterm` `^6.0.0` and `@xterm/addon-fit` `^0.11.0`.

## Gates

### 7 terminal unit suites

```text
Test Suites: 7 passed, 7 total
Tests:       75 passed, 75 total
Snapshots:   0 total
Time:        2.308 s
```

Per suite: entry 8, parity 5, approval 15, question 16, surface 12, emulator 15, helpers 4
(73 before + 2 new regression tests = 75).

### `npm run lint`

```text
> @decaf-ts/for-react@0.0.1 lint
> eslint .
LINT_EXIT:0
```

### `npx tsc --noEmit -p tsconfig.json`

```text
TSC_EXIT:0
```

### `npm run test:all`

```text
Test Suites: 354 passed, 354 total
Tests:       3928 passed, 3928 total
Snapshots:   0 total
Time:        133.445 s
Ran all test suites matching /tests.
TESTALL_EXIT:0
```

(Previous review head: 354 suites / 3926 tests; +2 = the new regression tests.)

### `npm run build:prod && npm run test:lib`

```text
[bundle-styles] wrote lib/terminal/styles.css from 1 stylesheets
BUILD_EXIT:0
PASS  ./terminal esm import
PASS  ./terminal cjs require
test:lib OK — 16 esm, 15 cjs and 62 declared targets verified
TESTLIB_EXIT:0
```

## Scope and preservation

Changed/added files in this lane:
- `src/terminal/components/terminal-approval/DecafTerminalApproval.tsx`
- `src/terminal/components/terminal-question/DecafTerminalQuestion.tsx`
- `tests/unit/components/terminal-approval.spec.tsx`
- `tests/unit/components/terminal-question.spec.tsx`
- `workdocs/ai/specs/features/terminal/evidence/R32-FIX.md`

Concurrent work untouched: `package.json`, `package-lock.json` and `src/assets/core.css` still
carry only their pre-existing working-tree edits; no other row files changed by this lane.

STATUS: DONE
