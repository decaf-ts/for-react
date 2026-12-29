# Review - R12 renderer

**Verdict:** APPROVED

**Head under review:** `e8b41a8` (`DECAF-895: docs(specs): correct the R12 update-read contract read count`), base
`4d823cebedc6d2e678403775993a0521cfd7c6ea`, branch `DECAF-895_newForReact`, working tree clean (only the pre-existing
untracked files).

**Code index:** not used - no `graphify-out/` and no `.codegraph/` index exist in this checkout; the callers of the
changed symbols were checked from the prompt's code map and the source (`useRgxModel`, `useRgxRepository`, `useRenderTree`,
`RgxRenderingEngine.renderRequest`/`renderNode`, `RgxRenderSession`/`RgxRenderNode`, `RgxNodeView`,
`RgxTransactionHandler`, barrels and `register-defaults`).

## Refusing findings

None.

## Notes (not refusing)

- **Spec correction after approval (owner confirmation).** Commit `e8b41a8` (planner) rewrote AC28 in `plan.md`,
  criterion C28 in `checks.md` and the matching assumption / "Differences from the source" rows: `repository.read` `1`
  became `2` (renderer load plus the core `Repository.updatePrefix` validation read, `applyUpdateValidation: true` by
  default). The criterion text changed after the `Approved` line was recorded, so the spec-diff rule would normally
  send it back; the task page states this was the agreed resolution of the implementer's BLOCKED report and the refusal
  rule sends a wrong planner decision back to the planner. The planner path was followed and the corrected count is the
  one the head proves (test run below, for-angular contract at `14b1b470` expects the same 2). The owner should confirm
  the reworded criterion; the `Approved` line itself and every other criterion, check, proof, scope row and the
  security/fixture criteria are unchanged since `34ddb84`.
- **C11 for-angular case mapping.** `tests/unit/components/renderer.spec.tsx` has 14 cases against 18 `it` blocks in
  for-angular `renderer.component.spec.ts`. The cases are all covered semantically under merged or renamed cases
  (`inherits operation through every descendant` is covered by `renders nested definitions recursively with the
  inherited operation` at two depths; `destroys only its own tree` is covered by the hook case
  `shares a parent session for a definition source and destroys only the owned session`; the four re-render cases are
  merged into `re-renders when operation props globals and tag change and destroys the prior session`). `REPORT.md`
  does not spell out that mapping per for-angular case name; no React exclusion is missing. No run proof of a defect.
- **W3 timing deviation.** The barrels and `register-defaults.ts` were edited in S2 (`b43d179`), not in the last commit
  of the row, because the S2 contract spec asserts the exports and registration. Flagged by the implementer; the branch
  stayed green and the final commit only adds the guards and report. Sound.
- **Code-reviewer scripts.** `review_report_generator.py` scored 50/100 with a heuristic REQUEST CHANGES driven by
  false positives of a C# rule on TypeScript files and a `console`/`!` heuristic; no critical issue, no secret, no
  injection. Structural heuristics only, not a finding.
- **Sensitive data scan.** Diff `4d823ce..HEAD` and the spec folder (`REPORT.md`, `evidence/`, prompts) scanned: no
  credential, token, key, connection string, infrastructure detail or PII. The `token`-named hits are the refresh
  staleness counter (`tokenRef`) and the `## Tokens` sections. No `secret-allowlist.md` exists in this repository.
- **Visual check.** Confirmed at head against the owner's preview (`http://127.0.0.1:6006`, not started or stopped):
  projected content renders inside the `DecafCard` body, the dark story carries `dcf-palette-dark` at 1280 px with the
  `globals=colorScheme:dark` toolbar global, the event-bubbling story renders at 375 px with no horizontal overflow.
  Screenshots were not committed, as POLICY gates require.

## Verdict on each flagged decision

Planner decisions (`REPORT.md` `## Decision`):

1. **`content?: ReactNode` for projected content vs React `children`** - holds. POLICY E11 asks one named `ReactNode`
   prop per projected region; `children` keeps the for-angular `RenderFieldDefinition[]` input name (C6). Proved by
   the projection case and the browser check.
2. **`onListen` vs `onListenEvent`** - holds. POLICY E8 maps the `listenEvent` output to `on` + name without `Event`;
   the renderer spec and hook spec prove one `onListen` call per bubbled event.
3. **Host `<div id={uid} className=...>` vs a fragment** - holds. The for-angular renderer has a host element and
   `expectThemeOverrideRendered` needs the theme `base` leaf in the DOM; the test walks `uid`, `className` and
   `base`. Default `base` is empty and R01's no-wrapper-per-node rule is untouched.
4. **Fixture components under fixture tags vs overriding `ngx-decaf-crud-form`/`ngx-decaf-crud-field`** - holds.
   Those selectors are R13-owned legacy components; the contract proves the renderer against neutral fixtures and the
   contract spec asserts they never replace the production registrations.
5. **Definition without a session as an owned component-source request vs a new `renderDefinition` engine API** -
   holds. Reuses `renderRequest`/`RenderTree`; the hook case proves root, children and owned-session teardown.

Implementer decisions (`## Implementation - S1 and S2`):

6. **`useRenderTree` request-optional overload** - holds. Additive overload keeps the non-optional signature for
   existing callers (guard specs green); the absent request clears the holder and its effect cleanup destroys the prior
   session, which the re-render case proves.
7. **Barrels and registration edited in S2** - holds (see W3 note above).
8. **`locale` forwarded into `globals.locale`** - holds. `locale` is a tree-context key (`GLOBAL_CONTEXT_KEYS`) that
   descendants inherit; it is not an engine prop and does not leak onto a DOM element.
9. **14th ported renderer case** - holds. `renders nested definitions recursively with the inherited operation` matches
   the for-angular nested-definition case and the spec's 14-case count.

Update-read read count (implementer BLOCKED finding, resolved by planner `e8b41a8`): holds. The head run prints
`Tests: 1 passed, 1 total` with `repository.read` 2, `repository.update` 1, hook and host `modelId` 1: the renderer load
plus the core `Repository.updatePrefix` validation read; `RgxTransactionHandler.update` adds no existence read (a third
read would fail the assertion), matching the for-angular contract.

## Documentation fixed by the reviewer

- `DOC FIXED: src/lib/components/renderer/DecafRenderer.tsx:87-95` - the JSDoc example passed projected content as
  React children on `DecafRenderer`, but projection uses the `content` prop and `children` keeps the structural
  `ReactFieldDefinition[]` input. Example now uses `content={<p>Projected content</p>}`.
- `DOC FIXED: src/lib/components/renderer/DecafRenderer.tsx:84` - `@param` named `props` while the parameter is
  `rendererProps`.
- `DOC FIXED: src/lib/components/renderer/README.md:43` - double negative "Neither ... renders no element" corrected to
  "Without `model`, `tag` or `definition` the renderer renders nothing."

Documented symbols touched: `DecafRenderer` JSDoc (`DecafRendererProps` param and example) and the renderer README
selection bullet. `typecheck` and `lint` re-run green after the edit.

## Commands run and results

- `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/hooks/useRgxRenderable.spec.tsx`:
  `Test Suites: 1 passed, 1 total`, `Tests: 12 passed, 12 total`.
- `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/renderer.spec.tsx`:
  `Test Suites: 1 passed, 1 total`, `Tests: 14 passed, 14 total`.
- `NODE_ENV=test npx jest --watchman=false --verbose --runInBand
  tests/unit/components/renderer-contract.spec.tsx tests/unit/engine/contract/render-hook.spec.tsx
  tests/unit/engine/contract/renderer-update-read.spec.tsx`: `Test Suites: 3 passed, 3 total`,
  `Tests: 18 passed, 18 total`.
- `Run guard` (the `checks.md` command): `Test Suites: 27 passed, 27 total`, `Tests: 284 passed, 284 total`.
- `Run s2`: `Test Suites: 5 passed, 5 total`, `Tests: 44 passed, 44 total`.
- `npm run test:all`: `Test Suites: 272 passed, 272 total`, `Tests: 3624 passed, 3624 total`.
- `npm run lint`: exit 0. `npx tsc --noEmit -p tsconfig.json`: exit 0 (`No errors found`).
- `npm run build:prod && npm run test:lib`: exit 0, `test:lib OK — 13 esm, 12 cjs and 50 declared targets verified`.
- `npm run test:circular`: exit 0, no circular dependency.
- `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`: exit 0,
  `ok: 34 rows, 357 for-angular sources, 25 contracts`.
- `npm run build-storybook`: exit 0, `Storybook build completed successfully`.
- Built `lib/esm` exports `DecafRenderer`, `rendererTheme`, `IRendererTheme`, `useRgxRenderable` and registers
  `ngx-decaf-renderer`.
- Playwright check of the owner's preview at `http://127.0.0.1:6006`: projected content inside the card, dark palette
  applied, 375 px no overflow.

Full outputs: `evidence/review-head-proofs.md`, `evidence/review-head-gates.md`.

## Tokens

- reviewer: not available

APPROVED
