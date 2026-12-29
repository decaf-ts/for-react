# Shape proposals - R06 primitives

Two shape choices in this row admit more than one valid form: where the shared component unions live, and how the
for-angular component contract becomes a React contract (including the loading overlay lifecycle). Three lenses are
written for each before judging any of them.

## A. Shared component unions (`ElementColor`, `ElementFill`, `ElementShape`, `ElementSize`, `HTMLFormTarget`, `ILoadingEventDetail`)

Today for-react has none of these types: `src/lib/engine/types.ts` (R01) holds engine and decoration types, and the
components are legacy. All nine R06 components and every later component row (R07-R14) need the same union names the
for-angular `src/lib/shared/types.ts` declares.

### A-P1 - minimal and local: extend `src/lib/engine/types.ts`

- **Where it changes:** `src/lib/engine/types.ts` gains six exported types; components import from
  `../engine/types`.
- **Blast radius:** one existing file owned by R01 (`scopes.json` R01 target `src/lib/engine/`), no new file, no barrel
  line; every component row couples to the engine module.
- **Pros:** smallest diff; the inventory line `lib/shared/types.ts` maps to `lib/engine/types.ts` (R01) so no second
  `types.ts` exists.
- **Cons:** `src/lib/engine/types.ts` is not in W3's shared list, so the row edits another row's file and the
  orchestrator's scope check reports it as out of scope; palette and size unions are view vocabulary, not engine
  types; later rows must import engine internals to type a prop.
- **Risk:** low build risk, high ownership friction.

### A-P2 - at the boundary: new `src/lib/shared/types.ts` (W3 shared folder)

- **Where it changes:** a new `src/lib/shared/types.ts` exports the six names with the for-angular unions (values
  copied from `../for-angular/src/lib/shared/types.ts:72-497`); `src/lib/public-apis.ts` re-exports the module;
  component `theme.ts` and props import the types from `../shared/types`.
- **Blast radius:** one new file inside `src/lib/shared/**` (explicitly W3 shared) plus the root barrel; later
  component rows import one stable module; no engine file changes.
- **Pros:** the boundary is the shared component vocabulary; the file sits beside the other W3-shared modules
  (`ionic.ts`, `theme-testing.ts`); the inventory mapping to `engine/types.ts` for the for-angular file is unaffected
  because that file already carries R01's own engine types; testable by a source assertion and by `tsc` over the
  components that use it.
- **Cons:** two `types` modules exist (`engine/types.ts` and `shared/types.ts`); a reviewer must confirm the union
  names collide with nothing in `engine/types.ts`.
- **Risk:** low; a name collision would fail `tsc`.

### A-P3 - structural: one `src/lib/shared/contract/` module tree for every UI contract type, split per family

- **Where it changes:** new `shared/contract/colors.ts`, `sizes.ts`, `forms.ts`, `loading.ts` with a barrel.
- **Blast radius:** four new files and a barrel; a pattern no other row of the program uses; every later row adds a
  file for a prop union.
- **Pros:** clean separation per family.
- **Cons:** over-decomposition for 6 types; creates a convention outside the for-angular layout the program copies
  (POLICY AD-006 spirit); no consumer needs sub-path imports.
- **Risk:** pattern debt and review churn with no measurable gain.

### Judgement

**Chosen: A-P2.** The shared component vocabulary belongs in the W3-shared `src/lib/shared/**` folder; it is the
smallest diff inside the row's allowed shared surface and keeps the engine module out of component props. A-P1 loses
because editing R01's `engine/types.ts` is outside the row's allowed surface for no benefit; A-P3 loses because 6
types do not need a module tree and it invents a layout the program does not have.

## B. React component contract and the loading overlay lifecycle

### B-P1 - minimal and local: class-shaped ports with signal-like model objects

- **Where it changes:** each component is a class or a component with `useState`-backed model-like objects
  (`isOpen` object with `.set()`), mirroring Angular `model()` and `input()` names one-to-one.
- **Blast radius:** nine components plus a local model shim; every consumer learns a non-React API.
- **Pros:** literal translation of the Angular class members; `isOpen.set(false)` and `message.set(...)` look like
  the reference.
- **Cons:** breaks C9 (function components, no `forwardRef` is satisfied but the API is not React props), breaks E7
  (derived values in render) and the React theme testing helper's `rerender(theme)` shape; storybook Controls and
  Testing Library cannot drive `.set()` objects.
- **Risk:** high review refusal against POLICY C6/C9/E7.

### B-P2 - at the boundary: function components with plain props, callback outputs, and a React 19 ref handle for the overlay

- **Where it changes:** each component is `Decaf<Name>(props: Decaf<Name>Props)`; Angular outputs become callback
  props (`clickEvent` -> `onClick`; `willPresentEvent`/`presentEvent`/`willDismissEvent`/`didDismissEvent` ->
  `onWillPresent`/`onPresent`/`onWillDismiss`/`onDidDismiss`, E8); projected content is `children`; `theme` is
  `ThemeOverride<I<Name>Theme>` rendered from `mergeTheme`; common optional props `className`, `locale`, `uid`;
  translations and language changes through `useTranslate`; the dark host class through `useRgxBase` where the
  reference toggles it. `DecafLoading` is a controlled/uncontrolled `isOpen` component with
  `onIsOpenChange`, and exposes `present()`, `dismiss(data?, role?)`, `willDismiss()`, `didDismiss()` through a
  React 19 `ref` prop handle (`DecafLoadingHandle`), with no `forwardRef`.
- **Blast radius:** the nine components, `useRgxSvg`, `shared/types.ts`, the barrels and the spec/story files; the
  reference `animate.enter`/`animate.leave` classes become Tailwind transition utilities and the overlay unmounts on
  close instead of holding the DOM until a leave animation ends.
- **Pros:** the React idiom the program asks for (E7/E8/E9, C6/C9); works with Testing Library `rerender`,
  `expectThemeOverrideRendered`, Storybook Controls and the engine props; the overlay keeps its imperative contract
  for R09's spinner service.
- **Cons:** two React-specific adaptations (no leave-animation DOM hold; `ref` prop handle instead of Angular
  methods on the component ref); the implementer must keep for-angular input names and defaults (C6) while dropping
  Angular-only engine members (`handlers`/`events` model registries, owned by the node handle in React).
- **Risk:** medium; every mapping has a check.

### B-P3 - structural: node-handle driven components and an engine-hosted overlay

- **Where it changes:** components receive `node: IRgxNode` (E4) and read props/state from it; `DecafLoading` is
  presented by the rendering engine through a new host service now.
- **Blast radius:** component props, engine session, overlay host and the spinner service R09 owns; later rows
  copy a heavier pattern.
- **Pros:** centralises state in the node; rendering through the engine is uniform.
- **Cons:** duplicates the R09 spinner service the roadmap already assigns; makes standalone JSX
  (`<DecafButton color="primary">Save</DecafButton>`) awkward, contradicting the props contract C6 and the
  Storybook/Controls contract; drags engine work into a UI row.
- **Risk:** high; scope creep into R09 and every later row.

### Judgement

**Chosen: B-P2.** Function components with plain props and callback outputs are the contract POLICY C6/C9/E7/E8 and
the theme-testing helper were built for; the React 19 ref handle keeps the overlay's imperative API without
`forwardRef`. B-P1 loses because model-like objects break React consumers, Storybook Controls and the theme helper;
B-P3 loses because it duplicates R09's service and makes standalone component use heavy for no consumer need.

One obvious shape, skipped as a proposal: `useRgxSvg` follows the existing hook convention (`IRgxSvgOptions` in,
`IRgxSvg` out, `RgxMediaService.loadSvg` for the fetch and sanitize step, as `useRgxBase` and `useRgxRepository`
do).
