# Review - R11 form-elements-pickers

**Verdict: APPROVED**

- Base commit: `8caaf023a83814b52d7956e48b61443644bdc3e4`; head under review: `5a3ffa8`.
- Branch: `DECAF-895_newForReact` (in place, no push, no history rewrite).
- Code index: not used: no `.codegraph/` or `graphify-out/` index exists in this checkout; the
  prompt's code-map paths, the R10/R06/R03 shared modules and the for-angular reference at
  `720db8f6` were read directly.
- Spec diff: the folder's first commit is `0e6f3c7`; `git diff 0e6f3c7..HEAD -- plan.md checks.md`
  is empty, so no criterion, check, proof, scope or Approved line changed after the plan commit.

## Refusing findings

None. Every `checks.md` proof group and every gate of `checks.md` / POLICY.md is green at the head
(`review-head-proofs.md`, `review-head-gates.md`), no sensitive data is present, and no user-facing
bug was found. The verdict relies on the verified runs, not on `REPORT.md` claims.

## Notes (not refusing)

1. **Coverage table overclaim on date-picker modes.** `checks.md` coverage claims
   `date-picker modes (4) | single C30 · multiple C30 · range C30 · time C30`. The C30 proof
   (`tests/unit/components/date-picker.spec.tsx:182`) renders `mode="range"` and the default
   `single`; `multiple` and `time` are never rendered. `/tests/unit/components/date-picker.spec.tsx`
   passes at the head, and `mode` is forwarded unchanged, so this is a coverage gap, not a failing
   run or a user-hitting bug.
2. **Contract SSR proof of the folder tree.** `form-elements-pickers-contract.spec.tsx:259` renders
   `DecafFolderInput` for server output with the tree closed; the open tree panel is not part of
   the SSR markup proof (it is proven only in jsdom in `folder-input.spec.tsx`).
3. **Lockfile diff beyond the flatpickr entry.** `package-lock.json` also normalizes
   `peerDependencies` `react`/`react-dom` from `^19.0.0` to `>=19` (already the value in
   `package.json`); produced by `npm run do-install`, not hand-edited. `package.json` adds only
   `flatpickr ^4.6.13`.
4. **Coverage table count.** The "shipped catalog keys (28)" row lists 42 keys; cosmetic.
5. **`handlers` prop type** is `Record<string, unknown>` instead of the door 11 literal
   `Record<string, HandlerLike>` (see flagged decision below); the public API is wider, the
   runtime behaviour is correct.
6. **Reviewer scripts.** `review_report_generator.py` prints BLOCK (score 0) from heuristic false
   positives: "SQL concatenation" on `src/assets/core.css` and `plan.md` prose, "C# blocking async"
   on TypeScript files, and conventional-commit format warnings against the repo's `DECAF-895:`
   commit format. No real critical issue; no secret or injection.

## Judgment on the flagged decisions

Planner decisions (all hold):

1. **`flatpickr` `^4.6.13` runtime dependency** — holds: matches the for-angular dependency, only
   dependency added, lazily imported per picker (door 12).
2. **Select `interface="modal"` deferred to R14** — holds: `resolveSelectInterface` is kept, the
   resolved interface is bound directly (Ionic 9 `SelectInterface` includes `modal`) and all options
   render; list modal listed Out of scope.
3. **Folder-input single validation alert** — holds: `DecafFolderInput` composes `DecafInputField`
   and renders exactly one validation `role="alert"` plus the handler error alert (spec proves it).
4. **Date-picker native `required` conflict** — holds: follows README and sibling fields
   (`aria-required` only, never native `required`); conflict recorded in `reference-delta.md` and
   `REPORT.md`.
5. **Lazy flatpickr import inside a React effect** — holds: SSR proof renders both pickers without
   `window` before any effect runs; static import would break SSR.

Implementer decisions (all hold; two owner notes):

6. Parity partial test name deferred to S4/S5 — holds; resolved at the head (combined
   `SELECT_SEARCH_THRESHOLD and FOLDER_INPUT_ICON_SIZE` test exists).
7. Date-picker source input explicit `type="hidden"` — holds; React re-render otherwise restores
   the type; contract spec proves a single visible input.
8. CSS imports moved to the stories — holds; `test:lib` and the contract stylesheet proof pass.
9. `handlers?: Record<string, unknown>` vs `Record<string, HandlerLike>` — holds as a typing
   choice (`strictFunctionTypes` rejects typed handler signatures under `FunctionLike`); owner may
   accept the widened literal type or ask for a narrowed union in a follow-up.
10. `folderChosenEvent` detail nested under `folder` — holds; spreading would let the folder's
    `name` overwrite the event name.
11. Read branch label without `for` — holds; no input exists in the read branch.
12. `src/assets/core.css` refreshed by `npm run build:prod` — holds (R07-R10 precedent); it is the
    only generated file in the diff.

## Frontend and parity review

- Theme constants (`selectTheme`, `multiSelectTheme`, `multiInputTheme`, `datePickerTheme`,
  `timePickerTheme`, `fileInputTheme`, `folderInputTheme`, `SELECT_SEARCH_THRESHOLD`,
  `FOLDER_INPUT_ICON_SIZE`) deep-equal the reference via the parity spec; all theme modules are
  type-only.
- Pattern: function components with React 19 `ref` handle for select/multi-select, no `forwardRef`,
  no `dangerouslySetInnerHTML`, kit composition (`DecafLabel`, `DecafFieldError`, `DecafInputField`,
  `DecafButton`, `DecafIcon`, `DecafImage`), `theme` override, `onListenEvent` forwarding, seven
  registered tags, barrels and root exports, README/story/spec beside each component, no legacy
  alias.
- Visual check recorded in `REPORT.md` and independently rerun in light and dark at 375/1280 px
  with zero overflow and the interaction smoke passing (`review-head-gates.md`).

## Commands run (all at the head)

- `git diff --stat 8caaf02..HEAD`, `git status --porcelain`, `git diff 0e6f3c7..HEAD -- plan.md checks.md`.
- Every `Run ...` proof group of `checks.md` (contract, parity, select, multiselect, multiinput,
  datepicker, timepicker, fileinput, folder, paths, guard, s2): all passed.
- `npm run lint`, `npx tsc --noEmit -p tsconfig.json`, `npm run test:all`,
  `npm run build:prod`, `npm run test:lib`, `npm run test:circular`, `check-program.mjs`,
  `npm run build-storybook`: all exit 0.
- Storybook static visual/interaction check on own port 6011 (server stopped after the run).
- `pr_analyzer.py`, `code_quality_checker.py`, `review_report_generator.py` (supporting evidence).
- Sensitive-data scan of the diff and the spec folder.

## Tokens

- reviewer: not available (harness exposes none)
