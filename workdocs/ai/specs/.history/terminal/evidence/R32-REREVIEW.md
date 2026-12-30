# R32 terminal re-review

- Reviewer run: 2026-12-30, work folder `/home/demerson/development/pdm/decaf/decaf-ts/for-react`,
  branch `DECAF-895_newForReact`, HEAD `d42839210fd30e6b0f590e90489b445699e421cd` (row uncommitted).
- Input: `R32-FIX.md` against `R32-REVIEW.md` (CHANGES REQUESTED); spec folder `plan.md`, `checks.md`,
  `REPORT.md`, `evidence/`.
- Reference: for-angular `f359ab49` (read-only).
- Verdict: **APPROVED** (both review findings resolved; no new refusing finding).

## Finding 1 (Blocker) - re-verified as fixed

`src/terminal/components/terminal-approval/DecafTerminalApproval.tsx:259-264` and
`src/terminal/components/terminal-question/DecafTerminalQuestion.tsx:222-227`:

```tsx
const handleEnter = (event: React.KeyboardEvent<HTMLElement>): void => {
  if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
  if (event.keyCode === 229) return;
  event.preventDefault();
  confirm(); // question: submit();
};
```

- Non-Enter keydown returns before `preventDefault()` and before `confirm()`/`submit()`. Only
  Enter (non-composing, not keyCode 229) prevents default and acts.
- Other keydown handlers in both components only act on their own keys (Escape, ArrowUp/Down,
  Enter/Space on the rows) and do not prevent default for other keys.
- for-angular `f359ab49` binds `(keydown.enter)` only:
  `src/terminal/components/terminal-approval/terminal-approval.component.html:291` and
  `src/terminal/components/terminal-question/terminal-question.component.html:141`; its
  `handleEnter` is `preventDefault(); confirm()/submit()`
  (`terminal-approval.component.ts:290-293`, `terminal-question.component.ts:286-289`). The React
  port matches the Angular binding semantics and adds the IME composition guard.
- Regression tests present:
  - `tests/unit/components/terminal-approval.spec.tsx:584-600` fires `key: "a"` on the free-text
    input, asserts `event.defaultPrevented === false` and `decisions === []`.
  - `tests/unit/components/terminal-question.spec.tsx:598-609` fires `key: "a"` on the free-text
    input, asserts `event.defaultPrevented === false` and `results === []`.
  - Both tests would fail on the pre-fix handler (`preventDefault()` then `confirm()`/`submit()`
    unconditionally), so they pin the regression.
- Enter tests unchanged and passing: approval
  "confirms with Enter on a row and the free-text input while Space only selects", question
  "submits when Enter is pressed in the free-text input and moves focus with arrow keys".

## Finding 2 (Major) - lock unchanged, accepted deferral recorded

- `grep -n '"@xterm' package-lock.json` -> no output (lock still lacks `@xterm/xterm` and
  `@xterm/addon-fit`).
- `git diff -- package-lock.json | grep -i xterm` -> no output. The working-tree lock diff is
  unrelated concurrent code-editor work (codemirror moves), not this lane.
- `package-lock.json` mtime `2026-12-30 12:07:45 -0300`, earlier than the lane's edits at
  `15:27`; `.lock-scratch` does not exist. No hand-edit and no partial refresh.
- `package.json` still declares the optional xterm peers at lines 290-291, 335-336, 449-455.
- Recorded as pending owner dependency debt: online
  `npm install --package-lock-only --ignore-scripts` to add `@xterm/xterm` `^6.0.0` and
  `@xterm/addon-fit` `^0.11.0`; same accepted-deferral policy as the `@zxing/*` scanner lock. No
  network install attempted.

## Gates rerun at the head (sequential)

| Gate | Result |
| --- | --- |
| `npm run lint` | exit 0, no output |
| `npx tsc --noEmit -p tsconfig.json` | exit 0, `TypeScript: No errors found` |
| 7 terminal unit suites (`terminal-entry`, `terminal-theme-parity`, `terminal-approval`, `terminal-question`, `terminal-surface`, `terminal-emulator`, `terminal-emulator-helpers`) | 7 suites / 75 tests passed; per suite entry 8, parity 5, approval 15, question 16, surface 12, emulator 15, helpers 4 |
| `npm run test:all` | 354 suites / 3928 tests passed, 173.263 s, exit 0 |
| `npm run build:prod && npm run test:lib` | exit 0; `[bundle-styles] wrote lib/terminal/styles.css from 1 stylesheets`; `PASS ./terminal esm import`; `PASS ./terminal cjs require`; `test:lib OK — 16 esm, 15 cjs and 62 declared targets verified` |
| `npm run test:circular` | exit 0, no circular dependency found |

No unrelated failure occurred, so no external-failure marking was needed.

## Scope and preservation

- Only files changed after `R32-REVIEW.md` (`15:25:56`): the two components
  (`15:27:51-52`) and the two specs (`15:27:54-55`). `plan.md`, `checks.md`, `REPORT.md` and
  `evidence/R32-INTEGRATION.md` have older mtimes; no criterion, check or proof was weakened or
  removed.
- Fixed regression file/line list matches `R32-FIX.md`; no other terminal source or test changed.
- Concurrent working-tree edits (`package.json`, `package-lock.json`, `src/assets/core.css`) are
  external rows; no R32 lane edit beyond the four files above.
- Sensitive data scan of the changed files and this evidence: none. "Deploy token" and
  "secret-token" are fictional test/story strings, not credentials.
- Code index: not used - the project has no `.codegraph/` directory; `handleEnter` is a local
  closure called only from the row JSX in the same component, verified by direct read.

## Tokens

- reviewer: not available (harness exposes no token accounting to this run)

STATUS: DONE
