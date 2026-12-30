# R32 terminal integration evidence

- Base commit: `d42839210fd30e6b0f590e90489b445699e421cd` (`DECAF-895: docs(handoff): hand off the for-react rewrite before R13 run A`), branch `DECAF-895_newForReact`.
- Working folder: `/home/demerson/development/pdm/decaf/decaf-ts/for-react`.
- Run: 2026-12-30. Work done in place; existing uncommitted concurrent work was left untouched (no commit, push, install, worktree or subagent).

## Shared integration changes

- `package.json` - added `exports["./terminal"]` (dual ESM+CJS shape matching `./calendar`: `lib/types/terminal/index.d.mts`, `lib/esm/terminal/index.js`, `lib/types/terminal/index.d.cts`, `lib/cjs/terminal/index.cjs`, default `lib/esm/terminal/index.js`), `exports["./terminal/styles.css"]: "./lib/terminal/styles.css"`, and the optional xterm peers `@xterm/xterm` `^6.0.0` and `@xterm/addon-fit` `^0.11.0` in `peerDependencies`, `peerDependenciesMeta` (`optional: true`) and `devDependencies`. No dependency added to `node_modules`, upgraded or removed.
- `src/tailwind.lib.css` - added `@source "./terminal/**/*.{ts,tsx}";` after the camera source.
- `src/assets/core.css` - regenerated with `npm run build:lib-css`; carries the terminal utilities (`45dvh` present).
- `scripts/bundle-styles.mjs` - added the terminal adapter stylesheet bundle to `lib/terminal/styles.css` with header `@decaf-ts/for-react/terminal adapter styles`.
- `tests/unit/styling/styles-bundle.spec.ts` - added `"terminal"` to `ENTRIES`.
- `tests/integration/for-react-declaration-resolution.spec.ts` - added the `lib/types/terminal/index.d.mts` declaration target, the `DecafTerminalSurface` import from `@decaf-ts/for-react/terminal` and its symbol.
- `.storybook/main.ts` - added `build.rollupOptions.external` for `@xterm/xterm` and `@xterm/addon-fit`.
- `tests/integration/terminal-packaging.spec.ts` - created with the 6 fixed tests mirroring `calendar-packaging.spec.ts`.
- `README.md` - added the `./terminal` subpath bullet and the `### Terminal` section (optional peers, dual ESM+CJS, adapter stylesheet, explicit registration).
- `src/terminal/components/terminal-{approval,question,surface,emulator}/*.tsx` - removed the unused `refreshing = false` destructuring (props type keeps `refreshing?: boolean`), fixing the four `@typescript-eslint/no-unused-vars` lint errors.

Not changed: `package-lock.json` (offline refresh pending; `@xterm/*` absent from `node_modules` and no install was run), `src/scanner/**`, `src/gantt/**`, `src/camera/**`, `src/storyboard/**`, other rows' folders, scanner catalog keys, other rows' `tests/integration` files, catalogs, `src/lib/**`, `demo/**`.

## Pending

- `package-lock.json` offline refresh (`npm install --package-lock-only --offline --ignore-scripts`) is pending: the two `@xterm/*` optional peers are declared in `package.json` only; `node_modules` still lacks them and the lock was not touched by this lane.
- Live xterm rendering requires the owner to install `@xterm/xterm@^6.0.0` and `@xterm/addon-fit@^0.11.0`; without them the emulator renders the translated `agent.terminal.emulator.unavailable` status (verified in Storybook).

## Proofs (run sequentially)

### `npm run lint`

```text
> @decaf-ts/for-react@0.0.1 lint
> eslint .
```

Exit 0 (no output).

### `npx tsc --noEmit -p tsconfig.json`

Exit 0 (no output).

### Terminal unit specs

```text
Test Suites: 7 passed, 7 total
Tests:       73 passed, 73 total
Time:        2.312 s
```

Per-suite counts unchanged: entry 8, parity 5, approval 14, question 15, surface 12, emulator 15, helpers 4.

### Guards (i18n + styles-bundle)

```text
Test Suites: 2 passed, 2 total
Tests:       19 passed, 19 total
```

### POLICY S2 specs

```text
Test Suites: 5 passed, 5 total
Tests:       45 passed, 45 total
```

### `npm run build:prod && npm run test:lib`

```text
[fix-declaration-specifiers] repaired 2844 specifier(s) across 928 of 1312 declaration file(s); all relative specifiers resolve
[bundle-styles] wrote lib/terminal/styles.css from 1 stylesheets
test:lib OK — 15 esm, 14 cjs and 58 declared targets verified
```

Exit 0; `PASS ./terminal cjs require` and `esm and cjs subpath parity`.

### Packaging + declaration-resolution specs

```text
PASS tests/integration/terminal-packaging.spec.ts
  terminal packaging
    ✓ declares ./terminal as a dual ESM+CJS export and ./terminal/styles.css
      ✓ resolves ./terminal through plain-node ESM and exposes the nine exports
      ✓ loads ./terminal through plain-node CJS and exposes the nine exports
      ✓ loads no xterm or Angular packages from the terminal entry
      ✓ keeps the terminal surface out of the CJS package root
      ✓ keeps the terminal surface out of the ESM package root
PASS tests/integration/for-react-declaration-resolution.spec.ts
Test Suites: 2 passed, 2 total
Tests:       12 passed, 12 total
```

### `npm run test:all`

```text
Test Suites: 353 passed, 353 total
Tests:       3917 passed, 3917 total
Time:        133.104 s
```

Exit 0.

### `npm run test:circular`

```text
✅ Congratulations, no circular dependency was found in your project.
```

### `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`

```text
ok: 34 rows, 357 for-angular sources, 25 contracts
```

### `npm run build-storybook`

```text
└  Storybook build completed successfully
```

Exit 0.

### `npm run build:demo`

```text
✓ built in 18.84s
```

Exit 0.

### C19 shell proofs

All true: `grep -q '"./terminal"' package.json`; `grep -q '"./terminal/styles.css"' package.json`; `grep -q '"@xterm/xterm"' package.json`; `grep -q 'source "./terminal' src/tailwind.lib.css`; `grep -q "45dvh" src/assets/core.css`; `grep -q 'terminal adapter styles' scripts/bundle-styles.mjs`; `grep -q 'terminal' tests/unit/styling/styles-bundle.spec.ts`; `grep -q "DecafTerminalSurface" tests/integration/for-react-declaration-resolution.spec.ts`; `grep -q "@xterm/xterm" .storybook/main.ts`; `! test -e demo/pages/TerminalPage.tsx`.

## Storybook visual check

Served `storybook-static` on `http://localhost:6079` and captured the `Default` and `DarkMode` stories of `Entries/Terminal/{Approval,Question,Surface,Emulator}` at 375x900 and 1280x900 (16 screenshots, kept outside the repository, none committed).

- Approval (light and dark, 375 and 1280): command block, numbered rows, Deny selected by default, free-text row, hint and Confirm button render correctly; dark mode uses the dark palette classes.
- Question (light and dark, 375 and 1280): header badge, question text, numbered option rows with full descriptions, free-text row, footer hint and Dismiss/Submit render correctly at both widths.
- Surface (light and dark, 375 and 1280): rail item with `aria-pressed` styling, pending count and delegated question/approval detail render; narrow layout stacks cleanly.
- Emulator (light and dark, 375 and 1280): without the optional xterm peers the story renders the translated unavailable state (`Terminal emulator unavailable.`) inside the screen frame; no substitute renderer.

No secrets or sensitive data captured.

## Token report

not available (harness exposes no token accounting to this delegate).

## Completion

STATUS: DONE
