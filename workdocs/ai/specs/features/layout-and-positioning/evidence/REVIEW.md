# REVIEW - R08 layout-and-positioning

**Verdict: CHANGES REQUESTED**

- Head under review: `29223ae483905f01a26a9d705d5892ee6cd39a8a` (`DECAF-895: docs(specs): record the R08 S4 to S6
  completion report`), base `5ef2f108f882b31026f5240ade72dfd73c632f81`.
- Diff reviewed: `git diff 5ef2f108..29223ae` (85 files, +13545/-512) plus the working tree (no tracked changes;
  pre-existing untracked files and `after-*.png` screenshots left untouched).
- Code index: not used - no CodeGraph (`.codegraph/` absent) and no Graphify (`graphify-out/` absent) index exists in
  this checkout; the `First query:` line was `no index - use the paths below`. Callers of the removed symbols
  (`RgxLayout`, `RgxTooltip`, `resolveTooltip`, `layout.component.css`) were checked by `grep -rn` over `src`, `demo`
  and `tests`: no live importer remains; the only hits are negative assertions in `tests/unit/surface.spec.ts` and
  `tests/unit/components/layout-contract.spec.tsx`, and a ported comment in `src/lib/components/layout/layout.css`.
- Gates and proofs: all green at head; see `review-head-gates.md` and `review-head-proofs.md` in this folder.

## Refusing finding

### R1 (Major) - `DecafVisibleWhen` re-invokes an async access rule on every render and leaks an unhandled rejected Promise

- Location: `src/lib/directives/visible-when/DecafVisibleWhen.tsx:94-111` (rule called in render, `pendingRef.current =
  Promise.resolve(result)`), `:113-135` (the effect only observes the Promise from the render where the dependency array
  changed), `:86-89` (render-phase `setAsyncDecision` re-renders with a new `deps` identity).
- Defect: with an async rule, the rule function is called during every render. The first call's Promise is observed by
  the effect; the resolution triggers `setAsyncDecision`, whose re-render calls the rule again and stores a second
  Promise `pendingRef.current` that the effect (unchanged deps `[rules, ruleName, requires, operation, data]`) never
  attaches a `.then(_, onRejected)` to. That second Promise is orphaned: if it rejects, `unhandledRejection` fires.
  Every unrelated parent re-render also fires a fresh async rule call (duplicate permission requests) and each
  dependency change during a pending Promise orphans one more Promise.
- Failure scenario: `<RgxAccessRulesProvider rules={{ default: async () => fetchPermission() }}>` where the async check
  rejects (network/backend failure). The component's own rejection handler renders the `else` branch, but the orphaned
  second call rejects unobserved: the browser raises `unhandledrejection` (`window.onunhandledrejection` fires) and a
  Node process with the default `--unhandled-rejections=throw` (e.g. SSR/test harness) terminates.
- Proof at head: probe against the built head artifact (`npm run build:prod` exit 0, `lib/cjs/index.cjs`, jsdom),
  full command and output in `review-head-proofs.md` ("Refusing finding probe"):
  ```
  calls 2 text "Denied" unhandled [ 'rule backend failed' ]
  ```
  Resolving variant: `calls after resolve 2 text Allowed` (rule executed twice for one resolution).
- Task requires: `plan.md` AC 44/45 and `checks.md` C44/C45 - the rule evaluates the authored inputs/rules once, the
  resolved value drives the branch, and stale results are discarded. No existing test catches this: the async specs
  count `resolvers.length >= 2` (`tests/unit/components/visible-when.spec.tsx:224`) and never assert call count or
  rejection on the second invocation.
- Suggested direction (for the implementer): evaluate the rule once per dependency identity (memoize the pending
  Promise/result on `[rules, ruleName, requires, operation, data]`, e.g. `useMemo` or a state/effect keyed on those
  values with the render-phase synchronous rule retained for SSR), and ensure every created Promise has a rejection
  handler; add a spec asserting a single rule call per input state and no unhandled rejection on a rejecting async rule.

## Notes (not refusing)

1. `src/lib/directives/tooltip/DecafTooltip.tsx:610-632` applies the `className` prop to the host unconditionally, even
   when the sanitized text does not qualify; `plan.md` AC 38 phrases `className` and `dcf-tooltip-parent` together
   "while the text qualifies". Applying `className` always matches the other Decaf components and React conventions;
   behavior note for the implementer/owner. `dcf-tooltip-parent` is correctly gated. README corrected (see DOC FIXED).
2. `plan.md` AC 42 and AC 45 name the tooltip spec and the visible-when spec as the place proving `StrictMode`; those
   two specs prove server rendering only, while `StrictMode` is proven for all nine components (including both) in
   `tests/unit/components/layout-contract.spec.tsx:178-207`. The claim is proven, the spec placement differs from the
   criterion wording.
3. `plan.md` AC 47 says `src/lib/components/index.ts` exports the nine components; it exports the seven
   layout/dropdown/tab components, while `DecafTooltip` and `DecafVisibleWhen` are exported from
   `src/lib/directives/index.ts` (same barrel family as the removed `RgxTooltip`, matching Landing door 2 folders) and
   all nine are re-exported from the package root (`public-apis.ts`; proven by `layout-contract.spec.tsx:284-313`).
   Criterion wording against the plan's own folder contract.
4. `DecafTab` is controlled-only: clicking an enabled tab moves focus and calls `onActiveIndexChange`, `onTabChange`,
   `handler`, but the selected state changes only when the parent feeds the new `activeIndex` back (matching Landing
   door 2's `activeIndex` + `onActiveIndexChange` mapping). A consumer that renders `<DecafTab items={...}/>` without
   binding `activeIndex` sees no selection change on click. README does not state the controlled contract; consider
   documenting it.
5. `DecafTab` `selectedIndex` for a negative `activeIndex` falls back to the first enabled item in for-react; for-angular
   (`items[active]?.disabled !== true`) yields `-1` (no selection). Invalid input not covered by the criteria.
6. Flagged decision on the decorator fixture: `ui-decorators` stamps `breakpoint: large` on `@uilayout` definition
   props and `RgxNodeView` forwards every prop, so a bare `@uilayout('ngx-decaf-layout', 2, 2)` in for-react renders
   `@l` widths. The spec pins `{ breakpoint: "medium" }` to match AC 15's `@m` widths (the for-angular spec likewise
   forwards only selected props and omits `breakpoint`). Decision holds; the fixture is not what the bare decorator
   produces in for-react.
7. Flags unsigned: the report's S4-S6 `REPORT.md` does not mention the `useId` prefix format in the tab README; no
   stale doc found beyond item 1.
8. `src/assets/core.css` refresh: `npm run build:prod` at head rewrote the generated files identically (no tracked
   diff after the build), so the committed generated output matches `scripts/build-lib-css.mjs` at head.
9. Visual check: `REPORT.md` records the Storybook light/dark 375/1280 sweep and the 36 untracked `after-*.png`
   screenshots are present (left unstaged per the prompt). Spot-checked `after-layout-dropdown--default-dark-1280.png`
   and `after-layout-tab--default-light-375.png`: both render the expected dark panel / light tab layout.
10. Quality Gate Scoring scripts: false-positive critical (`sql_concatenation` on the minified generated
    `src/assets/core.css`), high/medium C# heuristics on Jest specs; structural quality scores A (90.1-96.2). No
    secret or injection. Sensitive data scan: clean (diff, generated CSS and spec markdown).
11. Test sweeps check out against the criteria: grid gaps iterate `Object.values(LayoutGridGaps)`, flex iterates all
    5/4/4/3 union keys, col iterates `ColBreakPointSuffix`, width.css fractions iterate every fraction up to 6 columns,
    theme overrides use `expectThemeOverrideRendered`, tooltip walks every `tooltipTheme.color` entry, tab walks all
    six position x mode combinations and overrides every function and string slot, parity spec loads the for-angular
    sources at `../for-angular` and deep-equals every constant and tab function output.

## Verdict on each flagged decision (REPORT.md)

Planner `## Decision`:

1. Extend `src/lib/shared/types.ts` in S1 vs defer to S6 - **holds**: every R08 theme/config imports `TooltipColor`/
   `LayoutGridGap`; R07 recorded the same forced early W3 edit.
2. `DecafTooltip`/`DecafVisibleWhen` names vs inventory `RgxTooltip`/`RgxVisibleWhen` - **holds**: AD-015
   `Decaf<Name>`, R06/R07 precedent; old name removed with no alias (W6).
3. `DecafDropdownItem` route through `useRgxBase().router.navigate` vs `useNavigate` - **holds**: R15 owns Router
   integration; R02 `RgxRouterService` established; `useNavigate` throws outside a Router.
4. `DecafVisibleWhen` `boolean | Promise<boolean>` and explicit `requires`/`operation`, `route: undefined` vs
   RxJS/ActivatedRoute - **holds**: no `rxjs` dependency; R15 owns route; matches plan Out of scope.
5. `DecafTab` `useId` default uid prefix vs random - **holds**: C9 forbids `Math.random` during render; SSR stable.
6. `DecafLayout` `wrapItems` `dcf-list-item` wrapper vs `ngx-decaf-list-item [content]` - **holds**: `RgxListItem` has
   no content slot; R14 owns the rewrite; stopgap recorded out of scope.
7. Ported sheets beside components with literal values vs compiling SCSS / `core.css` - **holds**: R05 outputs are
   generated and drift-checked; R07 `container.css`/`alert.css` precedent; bundled into `lib/styles.css`.
8. `DecafTooltip` accepts `theme` merged over `tooltipTheme` vs fixed constant - **holds**: POLICY C2 requires the
   component theme override; AC 37 requires it.

Implementer S1-S3:

9. Decorator fixture passes `{ breakpoint: "medium" }` vs relying on the engine default - **holds** (see note 6).
10. Legacy `operation` forwarded by merging into definition props vs a second argument - **holds**:
    `renderFieldDefinition(def, inheritedHidden)` has no operation parameter and spreads `def.props`; the spec
    observes the forwarded `operation` on the rendered crud form (`layout.spec.tsx:744`).

Implementer S4-S6:

11. `visible-when/config.ts` carries the React context (runtime import) vs C48's literal "config.ts imports only
    types" - **holds**: AC 43 requires `config.ts` to export the React context/provider/hook; the type-only assertion
    covers the seven component `theme.ts` modules and `tooltip/config.ts`. Criterion wording conflict noted.
12. `DecafVisibleWhen` evaluates the rule during render vs effect-only - **holds for synchronous rules** (AC 44/45
    require a server-render decision without `window`, which effect-only cannot give), but see refusing finding R1:
    the render-phase call must be memoized per dependency identity so async rules are not re-invoked on every render
    and orphaned Promises are not left without rejection handlers.
13. Generated `src/assets/core.css` refreshed and committed - **holds**: `scripts/build-lib-css.mjs` states both
    compiled outputs are committed; R05/R07 precedent; the head output reproduces cleanly (see note 8).
14. `DecafDropdown` anchor fallback previous element sibling and `anchor` accepts element or ref object - **holds**:
    Angular host has no React equivalent; topology identical; both paths proven in `dropdown.spec.tsx`.
15. Tooltip truncation via `cloneElement` children replacement vs imperative `innerHTML` - **holds**: plain text
    either way, React reconciliation intact, spec proves the truncated text and the bubble keeps full text.
16. `DecafTab` default uid prefix `decaf-tab-<useId stripped>` vs bare `useId` - **holds**: valid CSS/ARIA token,
    stable per instance; explicit `uid` used verbatim.
17. Component `theme.ts` constants not root-exported; `tooltipTheme`/access-rule surface exported; explicit hook
    exports - **holds**: matches R07 barrel pattern and AC 47; no duplicate ambiguous re-exports.

## Commands run (summary; full outputs in the sibling evidence files)

- `npm run lint` -> exit 0; `npx tsc --noEmit -p tsconfig.json` -> exit 0.
- Every `Run ...` proof group from `checks.md` at head -> all pass (23 spec suites totals: helpers 5, grid 7, flex 5,
  col 6, layout 30, hook-grid 12, hook-overlay 14, dropdown 17, dropdown-item 7, tab 17, tooltip 27, visible-when 13,
  contract 8, parity 1, legacy 62).
- `npm run test:all` -> 234 suites / 3188 tests, exit 0; `npm run build:prod` + `npm run test:lib` -> exit 0,
  `test:lib OK — 13 esm, 12 cjs and 50 declared targets verified`; `npm run test:circular` -> exit 0;
  `check-program.mjs` -> exit 0 (`ok: 34 rows, 357 for-angular sources, 25 contracts`); `npm run build-storybook` ->
  exit 0; `npm run build:demo` -> exit 0; `lib/styles.css` carries `dcf-grid-margin` (43), `dcf-width-1-2\@m` (2),
  `dcf-tooltip` (18).
- Probe R1 -> `calls 2 text "Denied" unhandled [ 'rule backend failed' ]`.
- `grep -rn "RgxLayout\|RgxTooltip\|resolveTooltip\|layout.component.css" src demo tests` -> no live importer.
- code-reviewer scripts: false-positive critical on generated `core.css`; structural scores A (90.1-96.2).

## Documentation fixed by the reviewer

- DOC FIXED: `src/lib/directives/tooltip/README.md:41` - "no bubble, no classes, no semantics" reworded to "no
  bubble, no tooltip classes, no semantics; the host still receives the `className` prop like any other component"
  because the `className` prop is applied unconditionally at render (note 1).

## Tokens

reviewer: not available
