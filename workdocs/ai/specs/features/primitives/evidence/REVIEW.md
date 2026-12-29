# R06 primitives - review

- **Verdict:** CHANGES REQUESTED
- **Head under review:** `e7a5360` (`DECAF-895_newForReact`), base `d6053a362d217362765136c1fd831968c127cc1a`.
- Working tree: only the pre-existing untracked files (`workdocs/ai/reports/for-react-r01-review2.md`,
  `workdocs/ai/sessions/`, archived prompt files under `workdocs/ai/specs/.history/`). No uncommitted code.
- **Code index:** not used - no Graphify (`graphify-out/` absent) and no CodeGraph (`.codegraph/` absent) index in this
  checkout; verified the callers against the `REVIEWER-PROMPT.md` code map paths with grep.
- Evidence: `review-head-proofs.md`, `review-head-gates.md`, `review-head-demo-build.md`.

## Refusing findings

### F1 - The delivery deletes `icon.component.css` and leaves `demo/main.tsx` importing it

- `demo/main.tsx:13` still has `import "../src/lib/components/icon/icon.component.css";`. S3 (`5a358f5`) deleted
  `src/lib/components/icon/icon.component.css` (AC 19) and did not update the demo entry. `index.html` loads
  `/demo/main.tsx`, so `npm run build` / `npm run build:demo` (and `npm run dev`) fail to resolve the import.
- Proof at head: `npx vite build` exits 1 with
  `Could not resolve "../src/lib/components/icon/icon.component.css" from "demo/main.tsx"`
  (full output in `review-head-demo-build.md`). The file existed at base (`d6053a3`), so the failure is introduced by
  this row's deletion. `npx tsc --noEmit -p tsconfig.demo.json` passes, so the gap is not caught by the demo type-check.
- Required output: `npm run build` exits 0; remove the deleted stylesheet import from `demo/main.tsx`.
- `demo/main.tsx` was not in the task's `## Files to change` list; per the common rules the implementer edits it and
  flags it when the task needs it.

No other refusing finding. No sensitive data in the diff, `REPORT.md`, `evidence/` or the spec files (scanned for
credentials, tokens, keys, connection strings, hosts, IPs, PII; none found; local workspace paths in the spec docs match
the existing repo docs pattern).

## Notes (non-refusing)

1. **Parity spec compares the live sibling checkout, not the pinned commit.** `tests/unit/components/theme-parity.spec.ts`
   imports `../../../../for-angular/src/lib/...` directly; it proves parity against whatever `../for-angular` HEAD is, not
   `dade7939`, and fails on a machine without that sibling checkout. The spec matches the plan (AC 55 names
   `../for-angular`), so it is a note: pinning it or copying the reference fixtures would remove the drift risk.
2. **Implementer's `storybook dev` crash was not reproduced.** The implementer's report says `storybook dev` crashed in
   the preview runtime and used the static build instead. At head `npx storybook dev --ci --no-open -p 6007` reached
   `Storybook ready!`, served `HTTP 200`, and a Playwright load of `?path=/story/primitives-button--default` showed the
   `Primitives / Button - Default` page with 0 console errors while loading. The row gate `npm run build-storybook` exits 0.
3. **`ariaPressed` is dropped on the anchor branch.** `DecafButton` forwards `aria-pressed` only to the native `<button>`;
   the for-angular reference template does the same (the README says "native button only"). Parity, not a defect.
4. **`DecafProgress` with `label=""`** (and no `ariaLabel`/`ariaLabelledBy`) renders `aria-label=""` because the fallback
   is `label ?? undefined`; edge case not covered by the criteria. The reference has the same nullish fallback.
5. **Story visual check record.** `REPORT.md` records the S1-S3 rows as `not visually verified` (Storybook not opened
   then) and the S4-S6 report records the check over the static Storybook build (162 visits, 72 non-docs primitive
   stories in light and dark at 1280 px plus the nine default stories at 375 px). `storybook-static/index.json` at head
   holds 81 primitive entries (72 stories + 9 docs pages), matching that count; screenshots are not committed (POLICY).
   No claim of visual correctness without a recorded check.
6. **`DecafIcon` with no `color` and no `fill`** renders an SVG without a `stroke` attribute. The for-angular reference
   binds `stroke` to `null` in the same state (its spec asserts `stroke` is null) and the sprite symbols carry their own
   `stroke="currentColor"`, so both render; parity holds.
7. **`DecafBadge` `className` placement.** The for-angular badge puts caller classes on an outer wrapper `div`; the React
   badge appends them to the single `<span>`. Recorded as a React DOM adaptation in the plan assumptions (AC 28 states
   the span carries `className`); holds.

## Verdict on each flagged decision

Planner decisions (`REPORT.md` `## Decision`):

1. **Shared unions in a new `src/lib/shared/types.ts` vs extending `src/lib/engine/types.ts`** - HOLDS. `src/lib/shared/**`
   is W3-shared, `engine/types.ts` is R01's engine vocabulary, and the module mirrors for-angular
   `src/lib/shared/types.ts`; no duplicate definitions exist (`grep` finds only the new module).
2. **`DecafLoading` uses `isOpen` + `onIsOpenChange` + callback outputs and a React 19 `ref` prop exposing
   `DecafLoadingHandle`, Tailwind transition classes, immediate unmount** - HOLDS. POLICY C9 forbids `forwardRef`, React
   has no `animate.leave` DOM hold, and door 4 of the plan fixes this shape; the contract and loading specs prove the
   lifecycle, concurrency guard, timeout role and ref handle.
3. **`DecafLogo` resolves brand paths from `window.ENV.logo` through `BrowserEnvKey`** - HOLDS. Uses the same pattern as
   `RgxMenuService.setPageTitle` (`src/lib/services/RgxMenuService.ts:202`); for-react has no `DECAF_ENVIRONMENT` token.
4. **`startIcon`/`endIcon` on button and badge pass `sanitizeHtmlContent`** - HOLDS. POLICY S1 requires every
   `dangerouslySetInnerHTML` string to pass `sanitizeHtmlContent`; button and badge specs prove hostile markup is stripped.
5. **R06 creates `workdocs/ai/skills/decaf-react-component/SKILL.md` although `scopes.json` maps the folder to R00** -
   HOLDS. The roadmap row and AD-013 assign the skill to R06, written from the finished button; the contract spec locks
   its presence.

Implementer decisions (S1-S3 report):

1. **W3 barrels edited in S1** - HOLDS; proof C2 asserts the root `useRgxSvg` export at S1.
2. **`components/index.ts`, `register-defaults.ts`, `surface.spec.ts` edited in S3 for the `RgxIcon` swap** - HOLDS;
   deleting `RgxIcon` without them breaks `tsc` and the surface spec.
3. **`security-f3` receives the `DecafButton` probe in S3, `DecafLink`/`DecafLogo` probes in S5** - HOLDS; the later
   probes need the components that did not exist yet. All three probes are present and green at head.
4. **`DecafIcon` unparsable size string falls back to 24 vs for-angular returning the raw string** - HOLDS; plan AC 22
   fixes 24, and the icon spec asserts it (`size: "huge"` -> 24).
5. **`DecafIcon` renders one `stroke={resolvedColor}` binding (no static `currentColor`)** - HOLDS; JSX rejects duplicate
   attributes and the rendered attribute set matches the Angular template (present with color, absent with fill).

Implementer decisions (S4-S6 report):

1. **`src/assets/core.css` refreshed by `npm run build:prod`** - HOLDS; the build regenerates it and `npm run build:prod`
   at head leaves the tracked tree clean, so the committed file is exactly the build output.
2. **Explicit `.js` relative import specifiers on S2-S5 theme and story files** - HOLDS; needed by the build-scripts CJS
   specifier transformer and consistent with the repo convention; `npm run build:prod` passes.
3. **`DecafLink` button mode passes the dark palette class through `DecafButton` `className`** - HOLDS; AC 48 requires the
   link root to carry `dcf-palette-dark` in every mode; the link spec proves it in text mode and the button branch adds
   the class to the rendered anchor.
4. **`DecafLoading` transition and translucent Tailwind classes live as local constants, not `loadingTheme` slots** -
   HOLDS; C52 deep-equals the 3-slot for-angular `loadingTheme`, and the loading spec proves the classes bind only when
   `animated`/`translucent` are set.

## Other checklist confirmations

- Component pattern (door 2): folder layout, type-only `theme.ts`, `theme` override through `expectThemeOverrideRendered`
  in all nine specs, `className`/`locale`/`uid` props, callback outputs, `children`, no `forwardRef`, function components,
  the nine `ngx-decaf-*` tags registered in `registerDefaultComponents`, README + story beside each component, specs in
  `tests/unit/components/`.
- Security sinks: button/badge inline icons pass `sanitizeHtmlContent`; button/link `href` and icon sprite href pass
  `safeHref`; logo sources pass `safeImageSrc`; the five security specs are green (C54). `RgxIcon` and `RgxSvgDirective`
  are gone and their importers moved.
- Doors 3-6: `useRgxSvg` shape, allowlist, stale-result and SSR proven; `DecafLoading` door 4 proven; React peers
  `>=19` in `package.json:255,257` and in `exports.spec.ts`; the component skill exists and is asserted.
- Theme parity: the parity spec imports the for-angular `theme.ts` files and `toEqual`s all 11 constants, so every leaf is
  compared, not a sample; it passes at head.
- Check proofs map to their claims; the sweeps iterate the declared sizes (52 button color x fill, 28 icon and badge
  fill x color, 13 spinner colors, 14 text keys, 11 link color/size keys, 5 progress sizes, 4 palette operators) reading
  the class strings from the theme constants.

## Commands run and results

See `review-head-proofs.md` (all 15 `Run ...` proof groups green) and `review-head-gates.md` (lint, tsc, demo tsc,
`test:all` 205 suites / 2883 tests, `build:prod`, `test:lib`, `test:circular`, `check-program`, `build-storybook`,
`check:theme-drift` green; `npx vite build` red - F1).

## Tokens

reviewer: not available (harness exposes no token counters)
