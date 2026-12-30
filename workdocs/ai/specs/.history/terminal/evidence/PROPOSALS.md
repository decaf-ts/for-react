# Proposals - R32 terminal

Three shapes per fork, written before judging: **P1 minimal and local** (smallest change at the point of the symptom/need),
**P2 at the boundary** (port the reference contract where it enters), **P3 structural** (remove the class of problem).
No code.

## Fork A - Angular-exclusive dependency assessment and xterm boundary

- **P1 minimal and local:** port approval/question/surface with no third-party packages and drop the emulator (or replace
  it with a plain textarea) because `@xterm/xterm` and `@xterm/addon-fit` are not in for-react's manifest or
  `node_modules`. Blast radius: entry without emulator. Pros: no new peer declaration. Cons: xterm.js is framework-neutral,
  not Angular-exclusive, so the task's exclusion clause does not cover it; dropping or substituting the emulator breaks
  the reference contract and the owner's "leave out only Angular-exclusive components" instruction; a textarea loses
  cursor/palette/IME/resize behavior.
- **P2 at the boundary:** keep all four components; declare `@xterm/xterm` `^6.0.0` and `@xterm/addon-fit` `^0.11.0`
  as optional peerDependencies + `peerDependenciesMeta` optional + devDependencies (same versions as for-angular); add
  `src/terminal/xterm.d.ts` minimal build-time module shape, put the only two literal dynamic imports in
  `terminal-xterm-loader.ts`, stub that loader in specs, and mark the two peers external in `.storybook/main.ts` until
  the owner installs them; `package-lock.json` is refreshed offline without install. Blast radius: emulator folder, entry
  manifest/lock, Storybook config and specs. Pros: exact reference behavior, POLICY P3 optional peer, all row gates green
  without an install, no substitute renderer. Cons: devDependency entries are declared before installation (flagged for
  the owner install step).
- **P3 structural:** add a shared optional-vendor/lazy-loader abstraction under `src/lib/` reused by every entry vendor
  (xterm, dnd, gantt, etc.). Blast radius: `src/lib/**` ownership and all entries. Pros: theoretical reuse. Cons: touches
  files outside R32 ownership (W2/W3), no second consumer needing it now, and the reference per-entry helper is already
  small.

**Judgement:** P2 wins (framework-neutral optional peer, reference contract preserved, gates green without install).
P1 breaks the reference contract and misapplies the Angular-exclusive exclusion; P3 loses on ownership and speculative
scope. Flagged for review because the xterm peers are absent from the base manifest/node_modules and the owner must
install them for live rendering.

## Fork B - component API, event mapping, imperative handle and folder layout

- **P1 minimal and local:** translate the Angular templates with props named after Angular inputs/outputs (`decideEvent`,
  `cancelEvent`, `answeredEvent`, `selectEvent`, `answerEvent`, `dataEvent`, `resizeEvent`), keep Angular template-ref
  methods on the instance or a module singleton xterm, and use section-level state outside components. Cons: violates E8
  callback naming (`on` + name without `Event`), C9 (no `forwardRef`/random uid), and the reference `write`/`reset` member
  surface; a singleton terminal leaks between instances.
- **P2 at the boundary:** React 19 function components with the reference input names/defaults, callback props
  `onDecide`/`onCancel` (approval), `onAnswered`/`onCancel` (question), `onSelect`/`onAnswer`/`onCancel` (surface),
  `onData`/`onResize` (emulator) plus `node.emit` with the original event names; `node?: IRgxNode`; sanitized `useId` uid
  fallback; React 19 `ref` prop with `useImperativeHandle` exposing `DecafTerminalEmulatorHandle` (`write`, `reset`, live
  `unavailable`) for the emulator; component folders `src/terminal/components/<component>/` with the emulator helpers
  co-located; theme override prop on all four components (including emulator, per C2 although the reference omits a
  public theme input there); host-supplied question option labels pass `translatable={false}`, multi-select row ignores
  checkbox click propagation so one gesture toggles once. Blast radius: four component folders, stories, READMEs, specs.
  Pros: exact reference member/output/keyboard behavior with React 19 conventions, one emulator per instance,
  deterministic uid. Cons: hosts consume the emulator handle through `ref`; the emulator theme prop is an addition to the
  reference (flagged).
- **P3 structural:** a shared `useTerminalInteraction` controller hook in `src/lib/hooks` plus thin view components.
  Blast radius: shared hooks and ownership outside R32. Pros: shared state abstraction. Cons: no second consumer, hides
  the reference behavior behind an unrequested abstraction and edits `src/lib` outside row ownership.

**Judgement:** P2 wins (reference prop/member surface, E4/E8, C1/C2/C6/C9, `decaf-react-component` layout). P1 loses
required naming/cleanup/uid rules; P3 loses on ownership and YAGNI. Flagged for review for the React 19 handle and the
emulator theme override.

## Fork C - catalogs, translation and kit composition

- **P1 minimal and local:** hardcode English fallbacks in the components or copy for-angular `src/assets/i18n` terminal
  strings into the catalogs. Cons: C7 requires translation keys; the for-react catalogs already have all 36 keys
  (`agent.terminal.*`) identical to for-angular `src/lib/i18n/data`, so an edit is redundant and risks overwriting
  concurrent rows' catalog changes; `src/assets/i18n` has older/different copy.
- **P2 at the boundary:** use `useTranslate` with the existing 36 `agent.terminal.*` keys (no catalog edit); map the
  Angular kit to the shipped React kit components (Button, Icon, Dropdown/DropdownItem, InputField, PasswordField,
  Checkbox, Badge, EmptyState) with their props (`unstyled`, `ariaPressed`, `theme`, `onValueChange`, `onCheckedChange`,
  `baseClassName`, `isOpen`, `onClose`, etc.), passing `translatable={false}` for host-supplied option labels and
  translated keys for placeholders. Blast radius: four component folders and tests. Pros: exact reference strings in both
  languages, zero catalog edits, kit reuse per C5, no duplicate controls. Cons: the dropdown/checkbox/input React kit
  adapters must be composed carefully (panel base class, click propagation) — covered by fixed tests.
- **P3 structural:** a new per-entry i18n namespace loader or a shared terminal copy module. Cons: duplicates the
  existing loader/catalogs, adds infrastructure, and violates "catalog keys are shared R02 data".

**Judgement:** P2 wins (C5/C7/C11, existing catalogs, kit reuse). P1 loses translation consistency and touches shared
catalog files unnecessarily; P3 duplicates infrastructure. No exclusion or substitution is needed.

## Fork D - entry layout, public surface and registration

- **P1 minimal and local:** copy the reference public surface of four components + types only, auto-register tags via an
  import side effect or add them to `src/lib/components/register-defaults.ts`, and put helpers at the entry root.
  Cons: violates E2 (explicit per-entry registration, no import side effect), E3 (kind), W3 (`register-defaults.ts` is a
  shared file outside R32 ownership) and the sibling entry pattern; consumers cannot override themes unless the theme
  constants are exported.
- **P2 at the boundary:** `src/terminal/public-api.ts` exports exactly nine runtime names (four components, four theme
  constants, `registerTerminalComponents`) plus the documented types; `src/terminal/register-terminal.ts` exports
  idempotent `registerTerminalComponents()` registering `ngx-decaf-terminal-approval`, `ngx-decaf-terminal-question`,
  `ngx-decaf-terminal-surface` and `ngx-decaf-terminal-emulator` as kind `display` with no import side effect;
  `src/terminal/index.ts` carries the namespace JSDoc and re-exports `public-api.ts`; `src/terminal/README.md` and the
  four component READMEs document contracts; helper modules stay internal under `terminal-emulator/`; the emulator
  adapter stylesheet is `src/terminal/terminal.css` exposed as `./terminal/styles.css`. Blast radius: entry files,
  component folders, READMEs, specs and packaging spec. Pros: E2/E3/W6, reference components plus the mandatory
  register helper and themes, sibling parity (calendar/kanban/barcode), explicit per-entry registration. Cons: three
  extra runtime exports over the reference (four themes + register helper) and one extra entry README.
- **P3 structural:** a shared entry-registration convention in `src/lib/shared` for every entry. Cons: outside R32
  ownership, program-wide scope, no second consumer needing it.

**Judgement:** P2 wins (E2/E3/W6, sibling pattern, reference surface plus the mandatory register helper). P1 loses
registration/layout rules; P3 loses on ownership and scope. Flagged for review because of the extra register export and
the `display` kind choice.

## Fork E - adapter stylesheet, packaging, shared wiring and Storybook boundary

- **P1 minimal and local:** create `src/terminal/**` and specs only, leave `package.json`, `tailwind.lib.css`,
  `core.css`, `bundle-styles.mjs`, the declaration guard and Storybook untouched, and rely on Tailwind utilities alone
  for the emulator. Cons: `./terminal` is not exported or built, consumers cannot import the terminal adapter CSS that
  xterm DOM needs, the shipped core stylesheet lacks terminal utilities, declarations are unguarded and
  `build-storybook` tries to resolve the absent xterm peers.
- **P2 at the boundary:** add the dual ESM+CJS `exports["./terminal"]` and `exports["./terminal/styles.css"]`, optional
  xterm peers + devDependencies, `@source "./terminal/**/*.{ts,tsx}";` in `tailwind.lib.css`, regenerate `core.css`,
  bundle `src/terminal` to `lib/terminal/styles.css` in `bundle-styles.mjs` and add `"terminal"` to the styles-bundle spec
  `ENTRIES`, add the terminal declaration/import/symbol to the declaration guard, externalize the xterm peers in
  `.storybook/main.ts`, add the packaging spec mirroring `calendar-packaging.spec.ts`; all shared edits land in the final
  shared commit on top of the branch tip preserving concurrent rows' lines; no `demo/**` edit. Blast radius: entry files,
  specs, manifest/lock, Tailwind source/core CSS, bundle script/test, declaration guard, Storybook config. Pros: complete
  consumer-ready entry, zero-setup stylesheet with xterm cursor rules, guarded declarations, deterministic packaging
  proof, Storybook build green without install. Cons: final shared commit must be serialized after concurrent W3 writers.
- **P3 structural:** inline a `<style>` tag in the emulator component with the cursor CSS and rely on the consumers to
  import xterm CSS themselves; or add a new styles pipeline for per-entry CSS. Cons: a `<style>` tag is CSS-in-JS
  infrastructure and violates C4's Tailwind-first contract except for genuine vendor DOM; a new pipeline is unrequested.

**Judgement:** P2 wins (C4/C7/P1/P3, usable dual export, zero-setup styling, guarded declarations). P1 leaves the entry
unusable; P3 loses the styling contract and adds infrastructure. Flagged for review because the shared
manifest/Tailwind/bundle/guards/Storybook edits must merge with concurrent rows.

## Fork F - slicing, ownership and concurrency boundary

- **P1 minimal and local:** one giant slice for all four components, entry, packaging and shared files. Blast radius:
  whole row in one commit. Pros: one commit. Cons: no early checkpoints, hard review, shared files changed before
  concurrent rows finish, and tests cannot be written per contract.
- **P2 at the boundary:** four slices with disjoint file ownership - S1 types/themes/parity, S2 approval+question, S3
  surface+emulator (helpers/loader/CSS), S4 entry/packaging/shared/gates - each ending in its fixed specs, with the
  shared mutable files edited once in the final commit preserving concurrent rows' lines; the four component folders are
  disjoint and could be split across concurrent component rows later. Blast radius: per-slice paths. Pros: clear
  ownership, early type/theme/component proofs, shared serialization only at the end, matches the owner's independent
  component-row authorization. Cons: one implementer executes slices sequentially while separate rows (R30/R31/etc.) run
  in parallel.
- **P3 structural:** split R32 into four separate roadmap rows (one per component) and a separate packaging row. Cons:
  requires roadmap/scopes changes outside this row's allowed spec folder, four approvals and shared entry churn; the
  owner authorized the existing R32 row with internal slices.

**Judgement:** P2 wins (checkable slices, single shared commit, preserved concurrent work). P1 loses checkpoints and
reviewability; P3 exceeds the allowed scope. Flagged for review because R32 is planned concurrently with R16 and the
other component rows despite the roadmap dependency.
