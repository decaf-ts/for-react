# Math checks

Build: `npm run lint`; `npx tsc --noEmit -p tsconfig.json`
Run math-input: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/math-input.spec.tsx`
Run contract: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/math-contract.spec.tsx`
Run parity: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/math-theme-parity.spec.ts`
Run ssr: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/math-ssr.spec.tsx`
Run packaging: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/integration/math-packaging.spec.ts`
Run guards: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/surface.spec.ts tests/unit/rendering.spec.tsx tests/unit/components/theme-contract.spec.tsx tests/unit/components/layout-contract.spec.tsx tests/integration/for-react-declaration-resolution.spec.ts`
Run s2: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/security-f2-html-sinks.spec.tsx tests/unit/security-f3-url-allowlist.spec.tsx tests/unit/barcode-sink-gate.spec.tsx tests/integration/fa1-empty-state-xss.spec.tsx tests/integration/fa2-svg-sanitizer.spec.tsx`
Run circular: `npm run test:circular`
Run program: `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`
Run lib: `npm run test:lib`
Run full: `npm run test:all`
Run storybook: `npm run build-storybook`
Run demo: `npm run build:demo`
Plan: `workdocs/ai/specs/features/math/plan.md`

17 checks in 3 slices · 5 one-way doors · 0 open, of which 0 block

The new specs live at `tests/unit/components/math-input.spec.tsx`,
`tests/unit/components/math-contract.spec.tsx`, `tests/unit/components/math-theme-parity.spec.ts`, updated
`tests/unit/math-ssr.spec.tsx` and `tests/integration/math-packaging.spec.ts`; `tests/unit/math.spec.tsx` is removed.
Test names in the proofs below are the names the specs must use; the implementer keeps them as written. Test counts:
math-input 14, math-contract 3, math-theme-parity 1, math-ssr 2, math-packaging 8.

## Checks

### S1 - `DecafMathInput` component

**C1** - The math-input folder, type-only parity theme, stories and field registration ship and override every theme slot (AC 1)
Proof: run math-input | ✓ ships its folder theme parity stories registration and overrides every slot
Proof: run contract | ✓ ships the component folder README story stylesheets and type-only theme

**C2** - Props, theme merge, size floors, label, attributes, ARIA, focus classes, dark class and theme override render on the math field (AC 2, AC 6)
Proof: run math-input | ✓ renders the label math-field attributes sizes focus classes and theme override
Proof: run math-input | ✓ follows the dark palette and ignores it when enableDarkMode is false

**C3** - Input, change, blur and focus events emit value callbacks and node events (AC 3)
Proof: run math-input | ✓ emits LaTeX through value input change blur and focus callbacks and node

**C4** - The controlled value takes the forced initial command path, normalizes non-strings and skips no-op writes (AC 4)
Proof: run math-input | ✓ syncs the controlled value with the forced initial command path and skips no-op writes

**C5** - Placeholder translation, read-only sync, manual keyboard policy, accessible name and hint follow language and props (AC 5)
Proof: run math-input | ✓ translates the placeholder accessible name and hint across language changes

**C6** - MathLive loads lazily once per lifetime, stays inert on import failure and server rendering never evaluates it (AC 7)
Proof: run math-input | ✓ loads mathlive lazily once per lifetime and stays inert when the import rejects
Proof: run ssr | ✓ renders an empty inert math-field host without evaluating mathlive
Proof: run ssr | ✓ does not throw or pin attributes during SSR (effects never run)

**C7** - Read-only and error states expose unique described-by ids and the standalone field error without duplicates inside a crud-field (AC 8)
Proof: run math-input | ✓ renders the readonly and error states with described-by ids and standalone field error

### S2 - virtual keyboard

**C8** - Virtual keyboard helpers export the close contract and no-op without browser globals (AC 9)
Proof: run math-input | ✓ guards the virtual keyboard helpers against missing browser globals

**C9** - Keyboard listeners bind once, the translated close button is a body sibling, tracks geometry and returns focus (AC 10, AC 11)
Proof: run math-input | ✓ injects a translated keyboard-accessible close button and returns focus to the field

**C10** - Escape dismisses the visible keyboard with focus return and hidden or non-Escape keys do nothing (AC 12)
Proof: run math-input | ✓ closes the virtual keyboard on Escape and returns focus to the field

**C11** - Unmount hides the keyboard and detaches listeners and a router location change closes the keyboard (AC 10, AC 13)
Proof: run math-input | ✓ closes the virtual keyboard and detaches listeners on unmount
Proof: run math-input | ✓ closes the global virtual keyboard when the router location changes

### S3 - styles, entry surface, migration and gates

**C12** - Math stylesheet custom properties, shadow parts, toggle centering, palette tokens, keyboard sheet and bundled export (AC 14)
Proof: run math-input | ✓ keeps the math stylesheet parts custom properties and palette tokens
Proof: run contract | ✓ ships the component folder README story stylesheets and type-only theme
Proof: run packaging | ✓ declares and bundles the ./math/styles.css entry

**C13** - Public API exports the new names, registration and types without legacy aliases or MathLive types (AC 15)
Proof: run contract | ✓ exports DecafMathInput mathInputTheme and registerMathComponents and drops legacy aliases and callers
Proof: run packaging | ✓ resolves ./math through plain-node ESM and exposes the new exports
Proof: run packaging | ✓ loads ./math through plain-node CJS without evaluating mathlive

**C14** - The math contract holds StrictMode, SSR and idempotent field-tag registration and components are not forwardRef (AC 1, AC 15)
Proof: run contract | ✓ renders under StrictMode and on the server without window and registers the field tag idempotently
Proof: run packaging | ✓ keeps the mathlive require inside the component body, never at top level

**C15** - The demo and legacy tests move to DecafMathInput and the packaging probes keep the SSR/lazy contract (AC 16)
Proof: run contract | ✓ exports DecafMathInput mathInputTheme and registerMathComponents and drops legacy aliases and callers
Proof: run packaging | ✓ declares ./math as a dual ESM+CJS export
Proof: run packaging | ✓ resolves mathlive to the import-only SSR entry for the node condition
Proof: run packaging | ✓ resolves mathlive from CJS via the default/require condition
Proof: run packaging | ✓ server-renders the inert math-field host without evaluating mathlive

**C16** - mathInputTheme deep-equals the for-angular reference at 80bb2db4 (AC 1, AC 16)
Proof: run parity | ✓ matches mathInputTheme to the for-angular reference at 80bb2db4

**C17** - Every row gate exits 0, the five POLICY S2 specs stay green and the Storybook visual check is recorded with no committed screenshots (AC 17)
Proof: run guards | ✓ exports the complete component surface
Proof: run guards | ✓ keeps every theme module free of runtime imports
Proof: run s2 | Test Suites: 5 passed, 5 total
Proof: run circular | no circular dependency was found
Proof: run program | ok: 34 rows
Proof: run lib | test:lib OK
Proof: run full | Test Suites:
Proof: run full | Tests:
Proof: run storybook | Storybook build completed successfully
Proof: run demo | built in
Proof: `npm run lint`
Proof: `npx tsc --noEmit -p tsconfig.json`
Proof: `npm run build:prod && npm run test:lib`

## Coverage

| Set (size) | Member -> proof | Unproven |
| --- | --- | --- |
| one-way doors (5) | door 1 component folder C1 · door 2 props and theme C2 · door 3 lazy load and sync C6 · door 4 virtual keyboard and styles C9 · door 5 registration and exports C13 | - |
| reference component spec cases (23) | creates C1 · renders MathLive element C2 · emits LaTeX on input C3 · empty string on null target C3 · two-way bound value C4 · initial forced render C4 · placeholder and disabled attrs C5 · translated placeholder C5 · math size floors C2 · single focus contract C2 · size theme override C2 · custom properties and toggles C12 · centered toggles C12 · no second focus indicator C12 · theme field classes and className C2 · translated accessible name C2 · component contract props C2 · dark palette class C2 · enableDarkMode false C2 · close button focus return C9 · Escape close C10 · destroy detaches C11 · router close C11 | - |
| theme slots (4) | field C1 · size.small C1 · size.default C1 · size.large C1 | - |
| callback props (5) | onValueChange C3 · onInput C3 · onChange C3 · onBlur C3 · onFocus C3 | - |
| virtual keyboard events (6) | before-toggle C9 · toggle C9 · geometrychange C9 · Escape C10 · unmount C11 · location change C11 | - |
| dependency and fallback cases (3) | import rejects C6 · missing keyboard C8 · SSR without window C6 | - |
| legacy symbols removed (3) | MathInput C13 · MathInputComponent C13 · RgxMathInput C13 | - |
| exported math names (6) | DecafMathInput C13 · DecafMathInputProps C13 · mathInputTheme C13 · IMathInputTheme C13 · IMathfieldElementLike C13 · registerMathComponents C13 | - |
| style sheets (2) | math-input.css C12 · math-keyboard.css C12 | - |
| row specs (5) | math-input C1 · math-contract C14 · math-theme-parity C16 · math-ssr C6 · math-packaging C15 | - |
| POLICY S2 specs (5) | security-f2-html-sinks C17 · security-f3-url-allowlist C17 · barcode-sink-gate C17 · fa1-empty-state-xss C17 · fa2-svg-sanitizer C17 | - |
| row gates (9) | lint C17 · tsc C17 · test:all C17 · build:prod C17 · test:lib C17 · circular C17 · check-program C17 · storybook C17 · build:demo C17 | - |

## Swept

- validation: C2, C5, C7
- failure modes: C6, C8, C10
- idempotency: C4, C9, C14
- authorization: n/a - the math field has no authorization surface; form operation gating is owned by R03/R10 and exercised by the existing field hook suite
- concurrency: n/a - one component instance owns its effects and the singleton keyboard listeners are detached on unmount (C11)
- data lifecycle: C3, C4, C11
- dependency failure: C6, C8
- state transitions: C2, C5, C9, C10, C11
- observability: n/a - no logging or metrics requirement in this component; `REPORT.md` records the Storybook visual check and gate output

## Handoff

- **Settled mid-build:** none; the build has not started
- **Before the build:** baseline gates recorded at `d42839210fd30e6b0f590e90489b445699e421cd` with the R13/R14
  implementation uncommitted in the working tree (`evidence/baseline-gates.md`); reference delta recorded
  (`evidence/reference-delta.md`); proposals written and judged (`evidence/PROPOSALS.md`, `REPORT.md` `## Decision`)
- **Dispatched:** none
- **Boundary:** none closed yet
- **Abandoned:** none
- **Walked:** none yet
