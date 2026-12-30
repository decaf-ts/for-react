# R20 math - independent review

**Reviewer prompt:** ai-memory page `prompts/for-react-r19-r21-review.md`, page_id
`01a2c855-b43d-7272-97d4-c031f4b95311`, `truncated: false`, `total_chars: 1878`.
**Base commit:** d42839210fd30e6b0f590e90489b445699e421cd (working tree uncommitted).
**Scope reviewed:** the uncommitted R20 math work (`src/math/**`, math unit specs,
`tests/unit/math-ssr.spec.tsx`, `tests/integration/math-packaging.spec.ts`,
`demo/pages/MathPage.tsx`, `package.json` `./math/styles.css`, `scripts/bundle-styles.mjs`,
`tests/unit/styling/styles-bundle.spec.ts`) against `plan.md`, `checks.md`, `REVIEWER-PROMPT.md`,
`REPORT.md`, `evidence/R20-IMPLEMENT.md` and `evidence/R19-R21-INTEGRATION.md`. Concurrent rows'
files excluded from fault attribution.

**Code index:** `not used: no CodeGraph index (.codegraph/ absent) and no Graphify index
(graphify-out/ absent); callers checked with grep and diff: src/math is imported only by
demo/pages/MathPage.tsx, tests/unit/math-ssr.spec.tsx, tests/unit/components/{math-input,
math-contract,math-theme-parity}.spec.tsx, tests/integration/math-packaging.spec.ts and
tests/unit/styling/styles-bundle.spec.ts (fixture entry); no stale MathInput /
MathInputComponent / RgxMathInput reference remains outside the removed-symbol assertions.`

## Verdict

APPROVED

## Sensitive data

None found in the R20 diff, `REPORT.md`, `evidence/`, the specs or the new READMEs. Scanned for
credential/token/password/key/connection-string/private-key/PII patterns; the only hits were the
words "token" (design tokens) and "secrets" in the no-secrets rule text. No secret-allowlist entry
needed.

## Gates rerun at head (foreground, one heavy command at a time)

| Gate | Result |
| --- | --- |
| `npm run lint` | exit 0, 7.8 s |
| `npx tsc --noEmit -p tsconfig.json` | exit 0, 6.0 s |
| math unit specs (`math-input`, `math-contract`, `math-theme-parity`, `math-ssr`) | 4 suites / 20 tests passed (14 / 3 / 1 / 2), 2.5 s |
| `tests/integration/math-packaging.spec.ts` (after `build:prod`) | 2 suites / 13 tests passed; math packaging 8/8 |
| guards set (`surface`, `rendering`, `theme-contract`, `layout-contract`, `for-react-declaration-resolution`) | green in `npm run test:all` |
| POLICY S2 specs | green in `npm run test:all` (all 5 suites) |
| `npm run test:circular` | exit 0, `no circular dependency was found` |
| `check-program.mjs` | exit 0, `ok: 34 rows, 357 for-angular sources, 25 contracts` |
| `npm run build:prod` | exit 0, 22.9 s; `[bundle-styles] wrote lib/math/styles.css from 2 stylesheets` |
| `npm run test:lib` | exit 0, `test:lib OK — 16 esm, 15 cjs and 62 declared targets verified` (count grew from the recorded 13/12/50 because the concurrent camera/scanner/terminal rows landed after the row report) |
| `npm run build-storybook` | exit 0, `Storybook build completed successfully`, 17.4 s |
| `npm run build:demo` | exit 0, `built in 19.17s`, 19.3 s (was exit 1 on the concurrent scrum rewrite in the row report; fixed at head) |
| `npm run test:all` | exit 0, 354 suites / 3929 tests passed, 131 s (was 4 failing suites in the concurrent scrum rewrite at the row report; green at head) |

## Landing doors and criteria verification

- **Door 1 (component folder):** `src/math/components/math-input/{DecafMathInput.tsx,theme.ts,
  virtual-keyboard.ts,math-input.css,math-keyboard.css,README.md,DecafMathInput.stories.tsx}`
  exist; `MathInput.tsx` deleted; `MathInput`/`MathInputComponent`/`RgxMathInput` removed;
  tag `ngx-decaf-math-input`; stories Default, Empty, Disabled, Sizes, States, CallerClasses,
  DarkMode, ThemeOverride.
- **Door 2 (props/theme/sync):** `DecafMathInputProps extends IFormFieldBaseProps` with `theme`
  and `size` (default `large`); `resolvedTheme` merges `{...inputFieldTheme, ...mathInputTheme}`
  with the override; `mathInputTheme` deep-equals the reference at `80bb2db4` (parity spec
  passes); lazy `import("mathlive")` once per lifetime with swallowed rejection; forced initial
  command sync (`selectAll` + `insert`/`deleteAll`, then `field.value`) with later no-op writes
  skipped; placeholder (translated when `translatable`), `readOnly = disabled || readonly || operation read/delete`,
  `mathVirtualKeyboardPolicy = "manual"`; `input`/`change`/`blur`/`focus` map to
  `onValueChange`/`onInput`/`onChange`/`onBlur`/`onFocus`, `onListenEvent` and `node.emit`.
- **Door 3 (virtual keyboard):** `virtual-keyboard.ts` exports the documented helpers; body
  sibling close button `.dcf-math-keyboard-close` with `type="button"`, translated
  `aria-label`/`title`, `aria-keyshortcuts="Escape"`, focus return, positioning from
  `boundingRect` over the toolbar slot, Escape capture close, teardown detaching listeners and
  hiding the panel, and route-location close via `useInRouterContext` + `useLocation` child.
  No-op without browser globals.
- **Door 4 (styles):** `math-input.css` (shadow parts container/menu-toggle/virtual-keyboard-toggle,
  `--dcf-math-*` properties, palette tokens, `@import "mathlive/fonts.css"`,
  `--ML__static-fonts: true`, dark overrides) and `math-keyboard.css` are bundled by
  `scripts/bundle-styles.mjs` into `lib/math/styles.css`; `package.json` exports
  `"./math/styles.css": "./lib/math/styles.css"`; packaging spec proves the declaration and
  bundle; `tests/unit/styling/styles-bundle.spec.ts` gained the `math` fixture entry.
- **Door 5 (registration/exports):** `registerMathComponents()` registers
  `ngx-decaf-math-input` as `DecafMathInput` with kind `field` idempotently and with no import
  side effect; `public-api.ts` exports `DecafMathInput`, `DecafMathInputProps`, `mathInputTheme`,
  `IMathInputTheme`, `IMathfieldElementLike`, `registerMathComponents`; no MathLive type leaks.

## Live scenario (built Storybook served on loopback, Chromium via Playwright MCP)

`npm run build-storybook` exit 0, served `storybook-static` with a loopback-only
`python3 -m http.server 6173 --bind 127.0.0.1` (stopped by PID afterward). No console errors.

- `libraries-math-math-input--default` (1280 px, 375 px; screenshots
  `review-head-math-default-1280.png`, `review-head-math-default-375.png`, not committed):
  `customElements.get("math-field")` defined, `<math-field>` holds `\frac{1}{2} x^{2}`, label
  `Formula`, height ≈50 px, no horizontal overflow at either width.
- `libraries-math-math-input--dark-mode` (1280 px; `review-head-math-dark-1280.png`):
  `documentElement` carries `dcf-palette-dark`, formula renders, no overflow.
- `libraries-math-math-input--disabled`: disabled state classes applied (`cursor-not-allowed`,
  gray palette), field read-only.

## Findings

### Minor (non-refusing)

1. **`REPORT.md` points to a replaced-case list that does not exist.** The report says
   "Replaced Angular-only reference cases are listed in the component implementer evidence
   (`evidence/R20-IMPLEMENT.md`)", but `evidence/R20-IMPLEMENT.md` has no such section
   (headings: Code index, Library exclusion assessment, Implemented, Documented symbols,
   Reference map, Focused test results, Scope-boundary deferrals, Tokens; zero `TestBed` /
   inapplicable hits across `workdocs/ai/specs/features/math/`). The 23 reference cases are still
   proven one by one in `checks.md` Coverage (`reference component spec cases (23)`) and the
   Angular-only substitution is summarised in `plan.md:241`; the missing item is the per-case
   React-equivalent list the prompt asked to record. Documentation gap only; no criterion or
   proof fails. `REPORT.md`/evidence prose left untouched.

2. **Root `README.md` still describes the removed API.** It documents `<MathInput>` with
   `MathInputComponent`/`RgxMathInput` aliases and `onChange`/`onValueChange` dual callbacks.
   Flagged for review and assigned to R33 (root-docs rebuild); `src/math/README.md` and the
   component README are current. Left unedited because R33 owns that file.

## Flagged decisions spot-check

- R16 parallel: no `src/lib/**` change from R20; the component consumes shipped R02/R05/R10
  modules. Holds.
- Router close hook: `useInRouterContext` guard plus `useLocation` child, no `popstate` patch;
  proven by the location-change spec case. Holds.
- CSS entry delivery: two plain CSS files bundled to `lib/math/styles.css`, exported as
  `./math/styles.css`, W3 files edited only in the final shared commit. Holds.
- `@import "mathlive/fonts.css"` inside `math-input.css` with `--ML__static-fonts: true`; only
  `base: mathlive@^0.111.1` is the optional peer. Holds.
- E8 callback mapping (`onValueChange`, `onInput`, `onChange`, `onBlur`, `onFocus`,
  `onListenEvent`, `node.emit`) replacing legacy `onChange(value: string)`;
  `demo/pages/MathPage.tsx` updated to `onValueChange={setValue}`. Holds.
- Inventory not edited: reference delta empty (`evidence/reference-delta.md`). Holds.
- `tests/unit/styling/styles-bundle.spec.ts` fixture entry added for `math`: required by the
  new bundle call; spec passes (4/4). Holds.

## Documented symbols

No code symbol changed by the reviewer. The row documents `DecafMathInput`, `DecafMathInputProps`,
`syncMathFieldValue`, `MathKeyboardRouteClose`, `IMathInputTheme`, `IMathfieldElementLike`,
`mathInputTheme`, the virtual-keyboard constants/types/helpers (`MATH_KEYBOARD_CLOSE_CLASS`,
`MATH_KEYBOARD_CLOSE_LABEL_KEY`, `IMathVirtualKeyboard`, `getMathVirtualKeyboard`,
`rememberMathFieldFocus`, `forgetMathKeyboardFocus`, `removeMathKeyboardCloseButton`,
`hideMathVirtualKeyboard`, `syncMathKeyboardCloseButton`), `registerMathComponents` and the
module/README docs.

## Tokens

- reviewer: not available (harness exposes no token report for this run)

APPROVED

STATUS: DONE
