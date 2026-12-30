# R19 barcode - independent review

**Reviewer prompt:** ai-memory page `prompts/for-react-r19-r21-review.md`, page_id
`01a2c855-b43d-7272-97d4-c031f4b95311`, `truncated: false`, `total_chars: 1878`.
**Base commit:** d42839210fd30e6b0f590e90489b445699e421cd (working tree uncommitted).
**Scope reviewed:** the uncommitted R19 barcode work (`src/barcode/**`, barcode unit specs,
barcode demo/packaging integration specs, `demo/pages/BarcodePage.tsx`, barcode READMEs)
against `plan.md`, `checks.md`, `REVIEWER-PROMPT.md`, `REPORT.md`, `evidence/R19-IMPLEMENT.md`
and `evidence/R19-R21-INTEGRATION.md`. Concurrent rows' files (`src/calendar`, `src/cron`,
`src/gantt`, `src/kanban`, `src/scrum`, `src/storyboard`, `src/camera`, `src/scanner`,
`src/terminal`, `src/lib/**`, `src/math`, `src/code-editor`) excluded from fault attribution.

**Code index:** `not used: no CodeGraph index (.codegraph/ absent) and no Graphify index
(graphify-out/ absent); callers checked with grep and diff: src/barcode is imported only by
demo/pages/BarcodePage.tsx, tests/unit/{barcode-renderer.spec.ts,barcode.spec.tsx,
barcode-sink-gate.spec.tsx,barcode-theme-parity.spec.ts}, tests/unit/components/barcode.spec.tsx,
tests/integration/{barcode-demo.spec.tsx,barcode-packaging.spec.ts}; no stale
Barcode/BarcodeComponent/renderBarcodeSvg caller remains outside the deleted-file and
removed-alias assertions.`

## Verdict

APPROVED

## Sensitive data

None found in the R19 diff, `REPORT.md`, `evidence/`, the specs or the new READMEs. Scanned for
credential/token/password/key/connection-string/private-key/PII patterns; the only hits were the
words "token" in prose and "secrets" in the no-secrets rule text. No secret-allowlist entry needed.

## Gates rerun at head (foreground, one heavy command at a time)

| Gate | Result |
| --- | --- |
| `npm run lint` | exit 0, 7.8 s |
| `npx tsc --noEmit -p tsconfig.json` | exit 0, 6.0 s |
| barcode unit specs (`barcode-renderer`, `components/barcode`, `barcode`, `barcode-sink-gate`, `barcode-theme-parity`) | 5 suites / 51 tests passed (20 / 16 / 10 / 4 / 1), 3.5 s |
| `tests/integration/barcode-demo.spec.tsx` (with the math/code-editor integration set) | 5 suites / 39 tests passed; barcode demo 6/6 |
| `tests/integration/barcode-packaging.spec.ts` (after `build:prod`) | 2 suites / 13 tests passed; barcode packaging 5/5 |
| POLICY S2 specs | green in `npm run test:all` (all 5 suites) |
| `npm run test:circular` | exit 0, `no circular dependency was found` |
| `check-program.mjs` | exit 0, `ok: 34 rows, 357 for-angular sources, 25 contracts` |
| `npm run build:prod` | exit 0, 22.9 s; `[patch-barcode-exports] marked "./barcode" ESM-only (import condition only)` |
| `npm run test:lib` | exit 0, `test:lib OK — 16 esm, 15 cjs and 62 declared targets verified` (count grew from the recorded 13/12/50 because the concurrent camera/scanner/terminal rows landed after the row report) |
| `npm run build-storybook` | exit 0, `Storybook build completed successfully`, 17.4 s |
| `npm run build:demo` | exit 0, `built in 19.17s`, 19.3 s (was exit 1 on the concurrent scrum rewrite in the row report; fixed at head) |
| `npm run test:all` | exit 0, 354 suites / 3929 tests passed, 131 s (was 4 failing suites in the concurrent scrum rewrite at the row report; green at head) |

## Landing doors and criteria verification

- **Door 1 (renderer folder):** `src/barcode/barcode-renderer/{constants.ts,types.ts,interfaces.ts,barcode-renderer.ts,README.md}`
  exist. `MIN_BARCODE_PADDING = 1`, `readOnlySet` Proxy allowlists, `MAX_BARCODE_TEXT_LENGTH = 4096`,
  `BARCODE_NUMERIC_RANGES` (19 entries, the reference binding; the plan text says 18 and the
  implementer flagged and followed the source), typed `BarcodeOverrides`/`BarcodeRenderOptions`,
  async `renderBarcodeSvg` with the only `@bwip-js/browser` dynamic import, forced
  `backgroundcolor: 'ffffff'` last and `Math.max(1, …)` padding, async `createBarcodeContainer`
  with pre-encoding dimension validation, `ValidationError` on failures.
- **Door 2 (component):** `DecafBarcode.tsx` is a function component (no `forwardRef`), props
  and defaults match the reference (`value ''`, `type` datamatrix, `label ''`, `uid` from `useId`,
  `enableDarkMode true`, `node`, `onRenderError`), theme merge one level deep, `barcodeTheme`
  byte-equal to the reference (parity spec passes), async effect with stale flag, own
  `validateBarcodeSvg` gate, `DOMParser` `text/html`, single SVG-namespace root, `importNode`,
  `viewBox` sizing, `replaceChildren`, translated `component.barcode.error` `role="alert"`,
  translated `component.barcode.empty` `DecafEmptyState`, no `dangerouslySetInnerHTML`/`innerHTML`
  in the component. Old `Barcode.tsx`, `barcode-renderer.ts`, `components/index.ts` deleted; no alias.
- **Door 3 (entry surface):** seven runtime exports (`BarcodeTypes`, `DEFAULT_BARCODE_OPTIONS`,
  `DecafBarcode`, `createBarcodeContainer`, `registerBarcodeComponents`, `renderBarcodeSvg`,
  `validateBarcodeSvg`) plus types; `registerBarcodeComponents()` registers `ngx-decaf-barcode`
  as `display` idempotently with no import side effect; `package.json` `./barcode` stays the
  ESM-only `import` condition.
- **Door 4 (validation boundary):** renderer allowlists read-only, 4096 cap, option key/type/range
  validation before the encoder, fail closed without `DOMParser`; component gate proven by
  `tests/unit/barcode-sink-gate.spec.tsx` (hostile encoder output rejected before the DOM, zero
  `innerHTML` writes, clean markup bound as an imported SVG node). POLICY S2 specs stay green.
- **Door 5 (caller/specs/READMEs):** `demo/pages/BarcodePage.tsx` renders `<DecafBarcode
  value={payload.trim()} type={symbology} options={{ scale }} className="barcode-page__canvas"
  label={translate("barcode.preview_aria")} />`; `grep -q "DecafBarcode"` and
  `! grep -q "renderBarcodeSvg"` hold; READMEs (`src/barcode/README.md`, renderer, component)
  document the async helpers, lazy load, white background/quiet zone, registration and gotchas.

## Live scenario (built Storybook served on loopback, Chromium via Playwright MCP)

`npm run build-storybook` exit 0, served `storybook-static` with a loopback-only
`python3 -m http.server 6173 --bind 127.0.0.1` (stopped by PID afterward). No console errors.

- `entries-barcode--default` (1280 px, 375 px; screenshots `review-head-barcode-default-1280.png`,
  `review-head-barcode-default-375.png`, not committed): exactly one `[role="img"] svg`
  (160x160, `viewBox="0 0 160 160"`, width/height set), accessible label `Barcode`, root
  `.dcf-barcode` with `data-uid`, no horizontal overflow at either width.
- `entries-barcode--symbologies`: 3 roots and 3 validated SVGs (datamatrix, gs1datamatrix,
  qrcode), no alert.
- `entries-barcode--empty` (375 px; `review-head-barcode-empty-375.png`): translated
  `Enter a value to render a barcode.`, `[role="img"]` hidden, zero SVG, zero alert.
- `entries-barcode--invalid-payload` (4097 chars, 375 px; `review-head-barcode-error-375.png`):
  translated `Unable to render this barcode.` in `role="alert"`, `[role="img"]` hidden, zero SVG.
- `entries-barcode--dark-mode` (375 px; `review-head-barcode-dark-375.png`):
  `documentElement` carries `dcf-palette-dark`, SVG keeps the forced `#ffffff` background from the
  encoder output, no overflow.

## Findings

### Notes (non-refusing)

1. **`barcode-sink-gate.spec.tsx` test count/name vs `checks.md` fixed count.** `checks.md` fixes
   `sink 3` and one proof name `rejects hostile encoder output with an onload handler or inline
   script before it reaches the DOM`; the spec implements that proof with
   `it.each([["an onload handler", …], ["an inline script", …]])`, producing 4 passing tests with
   the two split names. The rerun is therefore 4, not 3, and the proof name is split. It is
   stronger than the written proof (both vectors asserted independently) and the implementer's
   `R19-IMPLEMENT.md` pasted the four actual names; no criterion is weakened. `checks.md` prose
   was left untouched (planning artifact).

2. **`plan.md` says `BARCODE_NUMERIC_RANGES` has 18 entries; the reference binding has 19.** The
   implementer flagged it, followed the source and asserted 19; the criterion is strengthened, not
   failed. Planning prose only.

3. **Root `README.md` still describes the removed API.** It documents `<Barcode>` binding through
   `dangerouslySetInnerHTML` and the synchronous `renderBarcodeSvg`. Flagged for review and
   assigned to R33 (root-docs rebuild); the three `src/barcode/**` READMEs are current. Left
   unedited because R33 owns that file and another lane is editing it.

## Flagged decisions spot-check

- R16 parallel: no `src/lib/**` change from R19; the component consumes shipped hooks/helpers. Holds.
- Component `validateBarcodeSvg` gate: present in `DecafBarcode.tsx` effect and proven by the
  SAA-1915 sink-gate spec. Holds.
- Async lazy API with white background / min padding: `await import('@bwip-js/browser')` only in
  `renderBarcodeSvg`; `backgroundcolor` forced last; `Math.max(1, …)` padding; packaging spec
  proves lazy load on the first call. Holds.
- `DecafBarcode` without aliases, E8 callbacks, `useId` uid, explicit registration: verified in
  `public-api.ts` / `register-barcode.ts` / `DecafBarcode.tsx`. Holds.
- Demo call-site migration minimal: `BarcodePage.tsx` diff is import/call/JSDoc only; controls and
  `barcode-chars` kept. Holds.
- `checks.md` count/name mismatch recorded above as a note.

## Documented symbols

No code symbol changed by the reviewer. The row documents `BarcodeTypes`, `DEFAULT_BARCODE_OPTIONS`,
`MIN_BARCODE_PADDING`, the allowlists/patterns/ranges, `validateBarcodeSvg`, `renderBarcodeSvg`,
`createBarcodeContainer`, `BarcodeType`, `BarcodeRenderOptions`, `IBarcodeTheme`, `barcodeTheme`,
`DecafBarcodeProps`, `DecafBarcode`, `registerBarcodeComponents` and `BarcodePage` JSDoc.

## Tokens

- reviewer: not available (harness exposes no token report for this run)

APPROVED

STATUS: DONE
