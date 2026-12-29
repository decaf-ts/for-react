# REVIEW - R02 services-i18n-storage

Reviewer run, 2026-12-29. Branch `DECAF-895_newForReact`, in place, never pushed.
Base: `462883b67c50b17051768767444ce8b165f1d84a`. Head under review: `b826f1d`
(eleven commits), plus the reviewer's docs-only commit `a4b6237`.

## Verdict

**APPROVED** - no refusing findings. All `checks.md` proof groups and all six gates pass at
head; the five security specs and the four compatibility specs are unchanged and green; the
diff contains no sensitive data; two stale/left-out doc comments were corrected by the reviewer
in `a4b6237` (listed below).

## Refusing findings

None.

Each refusal gate checked against the head:

- Spec proofs: every `Run ...` group and lone proof in `checks.md` passed at head
  (`evidence/review-head-proofs.md`).
- Gates: `npm run lint`, `npx tsc --noEmit -p tsconfig.json`, `npm run test:all` (168 suites,
  2459 tests), `npm run build:prod && npm run test:lib` (13 esm, 12 cjs, 50 targets),
  `npm run test:circular`, `check-program.mjs` all exit 0.
- Regression test (`required`): the five security specs
  (`security-f2-html-sinks`, `security-f3-url-allowlist`, `barcode-sink-gate`,
  `fa1-empty-state-xss`, `fa2-svg-sanitizer`) and the four compatibility specs
  (`services.spec.ts`, `utils.spec.tsx`, `components-behavior.spec.tsx`, `surface.spec.ts`)
  exist, are green at head, and guard the changed behaviour; the five security specs have no
  diff versus base.
- Claims vs proofs: every `C*` claim is backed by a named test that would fail if the claim were
  false (storage crypto/fail-closed paths, media opt-in/persistence/crossfade/SVG allowlist,
  menu route flags and sidebar races, router History API contract, loader merge cases,
  translate lookup/interpolation, sanitizer DOM and regex fallback, helper surface, base hook
  and context hooks). Tests are behavioural, not tautological.
- Sensitive data: no credential present in the diff or the flow folder (see
  `evidence/review-head-proofs.md`).
- Documentation: two doc corrections made by the reviewer, one commit (`a4b6237`):
  - `DOC FIXED: src/lib/utils/helpers.ts:381` - `formatDate` JSDoc still said an invalid input
    returns "the original input as a string"; the change makes an invalid `Date` instance
    return `""` (AC 54). Summary and `@returns` updated.
  - `DOC FIXED: src/lib/utils/helpers.ts:237` - `getLocaleFromClassName` summary now states
    that a string already containing a dot is returned unchanged (AC 54).
  - `DOC FIXED: src/lib/services/RgxContext.tsx:208` - the `RgxI18nProvider` JSDoc block was
    separated from the component by the newly added `const EMPTY_RESOURCES`; the constant now
    sits above the JSDoc so the block documents the provider again.

## Notes (non-refusing)

1. **Code-reviewer scripts.** Combined report prints `BLOCK`, score 20/100, from two critical
   heuristic hits that were verified as false positives: `hardcoded_secrets` on test fixture
   passphrases in `tests/unit/storage/storage.spec.ts` (`"test-secret"`, `"different-secret"`,
   `"ignored"`, `"ionic-secret"`), and `sql_concatenation` on the byte-identical for-angular
   translation catalog `src/lib/i18n/data/en.json` (no SQL text; `cmp` equals `dade7939`).
   The high hits are a C#-only `csharp_blocking_async` heuristic. Structural checker:
   93.6 average, grade `A`. No secret and no injection present.
2. **`I18nLoader.getSuffix` date string.** Uses `getMonth()`/`getDay()` (0-based month,
   day-of-week), so the version for 2026-09-18 is `202685` (C71 asserts that value). Identical
   to the for-angular reference `dade7939`; recorded here because the plan wording says
   `<year><month><day>`. Reference parity holds; later rows should not treat it as a calendar
   date.
3. **`itemMapper` single-segment nullish value.** Returns `''` for a missing single-segment
   property (only the dotted-path branch falls back to the property name). This matches the
   reference `shared/helpers.ts` exactly; AC 48's "fall back to the source property" describes
   the dotted branch.
4. **No `MutationObserver` on `documentElement`.** The reference media service also mirrors
   class changes made directly on the root; for-react does not. Not required by AC 14-22;
   `applyDarkModeClass` is the contract path.
5. **`useTranslate` / `useCurrentLang`.** Pass inline `subscribe`/`getSnapshot` closures to
   `useSyncExternalStore`, so React re-subscribes on each render. No behaviour defect; a
   memoized store accessor would avoid the churn if a later row profiles it.
6. **helpers logger.** `src/lib/utils/helpers.ts` calls `Logging.for('for-react')` directly
   without `for-react-common.ts`'s `console` fallback, to break the new import cycle. The
   package dependency is present, so this is only a robustness difference.
7. **Planner bookkeeping.** Commit `90baf52` (planner) also added `.history` handoff resolution
   metadata and the inventory snapshot update, which the implementer prompt listed among paths
   to leave as they are. They are documentation bookkeeping from the planner's own commit, not
   implementer edits.
8. **REPORT.md scope statement.** The S1-S3 completion section says "No file outside the prompt
   list was touched"; that was true for S1-S3. S4-S6 changed `package.json` and added
   `scripts/copy-json-assets.mjs` (flagged, see decision 3) and two node-environment specs
   (`safe-html.fallback.spec.ts`, `useRgxBase.ssr.spec.tsx`), both listed in the S4-S6 section
   as new files.

## Verdict on each flagged decision

1. **`Rgx*` names vs `Ngx*` (`RgxStorage`, `RgxMenuService`, `RgxIndexedDbKeyProvider`,
   `RgxPassphraseKeyProvider`).** **Holds.** Plan Shape and one-way doors 2-4 name these exact
   classes; existing for-react services already use `Rgx*` (AD-005; AD-015 limits `Decaf*` to
   components). The `Ngx*` names would contradict the row's literal shape.
2. **`RgxMenuService.setRouteSnapshot` vs importing Angular Router / React Router.** **Holds.**
   Door 3 and AC 24 define the snapshot input; React Router and Ionic are not peers until R05,
   and route/shell wiring belongs to R15. Keeps the service dependency-free and testable in
   Jest.
3. **`package.json` `build:prod` + new `scripts/copy-json-assets.mjs`.** **Holds.** The build
   gate failed without it (Node ESM JSON import attribute; `build-scripts` emits only `.js` into
   `lib/cjs`). `package.json` and `scripts/**` are W3 shared files; no dependency was added,
   upgraded or removed. Verified: `build:prod` prints `[copy-json-assets] copied 2 json file(s)
   to lib/cjs` and `test:lib` passes.
4. **`helpers.ts` `Logging.for('for-react')` instead of `getLogger` from `for-react-common.ts`.**
   **Holds.** Importing `getLogger` created a circular dependency
   (`helpers -> for-react-common -> helpers`), which `npm run test:circular` now reports clean.
   Alternative (moving `getLogger` to a new module) was rejected to avoid widening the API. See
   note 6 for the small fallback difference.
5. **`useRgxBase.changeOperation` leading slash `/<route>/<operation>/`.** **Holds.** AC 59
   specifies the leading slash; in React `history.pushState(..., page)` resolves a relative URL
   against the current path, so the reference's `route/operation/` would be wrong here. Covered
   by the hook spec (`/categories/update/42`, `/categories/create/`).
6. **`copyToClipboard` returns after `writeText`.** **Holds.** AC 55 specifies the fallback only
   when the API is absent or `writeText` rejects; the reference runs the textarea fallback even
   after a successful write, which would be a regression here.

Additional decisions recorded in the report (not in the six-item list): `modelId` resolved
`params` before `data` (AC 24 wording vs reference `data` first) - **holds**, the approved plan
literal wins and C54 tests it; `recursiveMerge` keeps the prototype-pollution key guard -
**holds**, existing `services.spec.ts` safety assertion stays green; `getPreviousUrl` returns
`string | undefined` while `IDecafRouter` declares `string` - **holds**, plan is silent, engine
cast unchanged, AC 30 tested.

## Commands run and results

See `evidence/review-head-proofs.md` for the full table. Summary:

- `cmp` catalogs: `catalogs match` (3085 lines each).
- Proof groups: storage 29/29; media 27/27; menu+router 32/32; i18n 25/25; pipes+helpers 23/23;
  hooks+context+exports 6/6; legacy 73/73; security 41/41.
- Gates: lint exit 0; tsc exit 0; test:circular exit 0; check-program exit 0 (`ok: 34 rows, 357
  for-angular sources, 25 contracts`); build:prod exit 0 + test:lib exit 0; test:all exit 0
  (168 suites, 2459 tests, 53.131 s).
- `git diff --name-only <base>..HEAD -- <five security specs>`: empty.
- Reviewer doc fixes: `npm run lint` exit 0, `npx tsc --noEmit -p tsconfig.json` exit 0 after
  `a4b6237`.
- Code-reviewer scripts (`pr_analyzer.py`, `code_quality_checker.py`,
  `review_report_generator.py`): see note 1.

## Tokens

reviewer: not available
