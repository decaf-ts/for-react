# Proposals - R20 math

Three shapes per fork, written before judging: **P1 minimal and local** (smallest change at the point of the
symptom), **P2 at the boundary** (adapt where the data/contract enters), **P3 structural** (remove the class of
problem). No code.

## Fork A - component architecture (`DecafMathInput`)

- **P1 minimal and local:** rewrite the legacy `MathInput.tsx` in place, keep the controlled `value`/`onChange`/
  `onValueChange` API, add a `theme.ts` beside it and a `className` map, but render only `<math-field>` plus minimal
  wrapper. Blast radius: one file + theme + tests. Pros: smallest diff. Cons: fails C6 (for-angular inputs, label,
  hint, error, size, form binding), C1 folder/story/README, and engine registration; the inline form field remains
  disconnected from R03/R10.
- **P2 at the boundary:** `DecafMathInput` composes the existing R03/R10 boundary - `useRgxField(props)` for
  value/control/error/ids/events, `useRgxBase` for locale/dark/translation, `DecafLabel` and `DecafFieldError` for
  chrome, `inputFieldTheme` + `mathInputTheme` via `mergeTheme` - and owns only the math-specific `<math-field>`
  lifecycle (`import('mathlive')`, forced command sync, attribute sync, virtual keyboard binding). Blast radius:
  `src/math/**` only; no `src/lib` edits. Pros: one boundary, reference-compatible props/callbacks, accessible ids and
  error/hint for free, Jest-testable helpers. Cons: one extra layer of hooks, but they already exist and are tested.
- **P3 structural:** extract a generic `useMathField` hook or a reusable `DecafCustomElementField` under
  `src/lib/hooks/`/`src/lib/components/` so any custom element form field can reuse the lazy element lifecycle, and
  make `DecafMathInput` a thin wrapper. Blast radius: `src/lib/**` (R01/R10/R16 ownership) and every future field
  entry. Pros: could serve future entries. Cons: speculative abstraction (YAGNI), edits files outside R20 ownership,
  no second consumer today.

**Judgement:** P2 wins (right boundary, matches the reference inheritance semantics, touches only `src/math/**`). P1
loses on contract and accessibility gaps; P3 loses on ownership and speculative abstraction.

## Fork B - virtual keyboard route close

- **P1 minimal and local:** keep the Angular `NavigationStart` semantics out; hide the keyboard only on component
  unmount and `visibilitychange`. Blast radius: component effect only. Pros: no router import. Cons: Ionic React can
  keep routed pages mounted (the reference note about cached pages applies), so the keyboard can stay open after a
  route change; drops one of the 23 reference cases.
- **P2 at the boundary:** read React Router's location context with `useInRouterContext()` and a small child using
  `useLocation()`; its effect hides the keyboard when the location key changes. Outside a router the child is not
  rendered. Blast radius: one small component-only helper, no `src/lib` edit; `react-router-dom` is already a required
  peer. Pros: exact React counterpart of the Angular navigation event, safe outside a router, testable with
  `MemoryRouter`. Cons: the component imports a router package even for standalone hosts (it is already a required
  package peer).
- **P3 structural:** patch `history.pushState`/`replaceState` globally from `virtual-keyboard.ts` to dispatch a custom
  route event, so any runtime (Angular, React Router, plain history) closes the keyboard. Blast radius: global
  monkey-patch visible to every host and consumer. Pros: framework-agnostic. Cons: invasive global mutation, leaks
  wrappers, conflicts with routers that patch history themselves; unacceptable in a library.

**Judgement:** P2 wins (boundary of the router integration, no global monkey-patch). P1 loses one reference case and
leaks the keyboard on cached routes; P3 loses on global side effects.

## Fork C - styling delivery

- **P1 minimal and local:** keep inline `FIELD_STYLE` in the component and add only the class strings that fit
  Tailwind utilities. Blast radius: one file. Pros: no CSS files, no package/script edit. Cons: cannot express
  `::part()` rules, `--dcf-math-*` custom properties, dark part overrides or the body-level close button; MathLive
  typography/toggles stay unstyled; fails C4 and the reference style cases.
- **P2 at the boundary:** port the reference SCSS to two plain CSS files under the component folder
  (`math-input.css`, `math-keyboard.css`), keep palette CSS variables only, bundle them with the existing
  `scripts/bundle-styles.mjs` entry-stylesheet pattern (`kanban`, `cron`, `calendar`) into `lib/math/styles.css` and
  export `./math/styles.css`; stories import the CSS directly; README documents the consumer import. Blast radius:
  `src/math/**` plus two W3 shared edits (`package.json`, `scripts/bundle-styles.mjs`) in the last commit. Pros:
  exact port of the shadow-part and body-level rules, overridable custom properties, deterministic packaging test.
  Cons: two shared-file edits must land last on the branch tip.
- **P3 structural:** move every math rule into `src/tailwind.lib.css` `@layer` blocks and rely on the root
  `styles.css` for all consumers. Blast radius: R05-owned Tailwind entry (`src/tailwind.lib.css`), the root generator
  and every consumer bundle. Pros: one stylesheet. Cons: edits R05-owned files, bloats root CSS for non-math
  consumers, and the math entry no longer owns its styles; the body-level close button still depends on root CSS
  loading.

**Judgement:** P2 wins (entry owns its stylesheet; matches existing entry-stylesheet pattern; two W3 edits are
explicitly allowed in the last commit). P1 loses the shadow-part/custom-property contract; P3 loses ownership and
bundle isolation.

## Fork D - MathLive font stylesheet

- **P1 minimal and local:** require consumers to also `import "mathlive/fonts.css"` and set
  `--ML__static-fonts: true` themselves in their app CSS. Pros: no bare import in shipped CSS. Cons: diverges from the
  reference README ("the component loads MathLive's font stylesheet itself") and adds a second mandatory import
  consumers will miss.
- **P2 at the boundary:** the entry CSS begins with `@import "mathlive/fonts.css"` and sets
  `:root { --ML__static-fonts: true; }`; consumers import exactly one entry stylesheet
  (`@decaf-ts/for-react/math/styles.css`), and `mathlive` stays the optional peer they install for this entry. Pros:
  one import, parity with the reference SCSS, bundler resolves the bare package import from the consumer's installed
  `mathlive`. Cons: a non-bundler host must resolve the `@import` itself (the library already targets bundler-based
  React hosts).
- **P3 structural:** copy the MathLive fonts into the `for-react` package and ship them unconditionally. Cons:
  vendors a third-party font asset, inflates the package for non-math consumers, license/NOTICE overhead.

**Judgement:** P2 wins (one documented entry stylesheet, parity with reference). P1 loses the reference behavior;
P3 loses on package weight and vendoring.
