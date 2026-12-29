# Review at head - proof runs

- Head under review: `2fb42c6` (`DECAF-895_newForReact`), base `96f1ca3b7c012d833036daf6d7c3f6941dd94979`.
- Working tree: only the pre-existing untracked files (`workdocs/ai/reports/for-react-r01-review2.md`,
  `workdocs/ai/sessions/`, archived prompt files under `workdocs/ai/specs/.history/`). No uncommitted code.
- Run from `/home/demerson/development/pdm/decaf/decaf-ts/for-react`, 2026-12-29, one command at a time.
- Code index: not used - no Graphify (`graphify-out/` absent) and no CodeGraph (`.codegraph/` absent) index in
  this checkout (`codegraph_explore` answered "not indexed"); callers verified against the `REVIEWER-PROMPT.md`
  code map paths with grep.

Every `Run ...` group in `checks.md` was executed at head with its exact command.

| Proof group | Command | Result |
| --- | --- | --- |
| Run container | `NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/components/container.spec.tsx` | exit 0, `Test Suites: 1 passed, 1 total`, `Tests: 12 passed, 12 total` |
| Run card | `NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/components/card.spec.tsx` | exit 0, `Test Suites: 1 passed, 1 total`, `Tests: 36 passed, 36 total` |
| Run card-title | `NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/components/card-title.spec.tsx` | exit 0, `Tests: 5 passed, 5 total` |
| Run card-subtitle | `NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/components/card-subtitle.spec.tsx` | exit 0, `Tests: 2 passed, 2 total` |
| Run card-description | `NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/components/card-description.spec.tsx` | exit 0, `Tests: 12 passed, 12 total` |
| Run card-meta | `NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/components/card-meta.spec.tsx` | exit 0, `Tests: 2 passed, 2 total` |
| Run alert | `NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/components/alert.spec.tsx` | exit 0, `Tests: 31 passed, 31 total` |
| Run empty-state | `NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/components/empty-state.spec.tsx` | exit 0, `Tests: 18 passed, 18 total` |
| Run image | `NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/components/image.spec.tsx` | exit 0, `Tests: 7 passed, 7 total` |
| Run image-grid | `NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/components/image-grid.spec.tsx` | exit 0, `Tests: 10 passed, 10 total` |
| Run responsive-image | `NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/components/responsive-image.spec.tsx` | exit 0, `Tests: 2 passed, 2 total` |
| Run two-column-image-grid | `NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/components/two-column-image-grid.spec.tsx` | exit 0, `Tests: 2 passed, 2 total` |
| Run three-column-image-grid | `NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/components/three-column-image-grid.spec.tsx` | exit 0, `Tests: 2 passed, 2 total` |
| Run contract | `NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/components/surfaces-contract.spec.tsx` | exit 0, `Tests: 8 passed, 8 total` |
| Run parity | `NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/components/surfaces-theme-parity.spec.ts` | exit 0, `Tests: 1 passed, 1 total` |
| Run security | `NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/security-f2-html-sinks.spec.tsx tests/unit/security-f3-url-allowlist.spec.tsx tests/unit/barcode-sink-gate.spec.tsx tests/integration/fa1-empty-state-xss.spec.tsx` | exit 0, `Test Suites: 4 passed, 4 total`, `Tests: 35 passed, 35 total` |
| Run svg-probe | `NODE_ENV=test npx jest --watchman=false --runInBand tests/integration/fa2-svg-sanitizer.spec.tsx` | exit 0, `Tests: 9 passed, 9 total` |
| Run legacy | `NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/surface.spec.ts tests/unit/rendering.spec.tsx tests/unit/components.spec.tsx tests/unit/components-behavior.spec.tsx tests/unit/components/theme-contract.spec.tsx tests/unit/engine/core/exports.spec.ts` | exit 0, `Test Suites: 6 passed, 6 total`, `Tests: 67 passed, 67 total` |
| Run circular | `npm run test:circular` | exit 0, `no circular dependency was found in your project.` |
| Run program | `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | exit 0, `ok: 34 rows, 357 for-angular sources, 25 contracts` |
| Run lib | `npm run test:lib` | exit 0, `test:lib OK — 13 esm, 12 cjs and 50 declared targets verified` |
| Run full | `npm run test:all` | exit 0, `Test Suites: 220 passed, 220 total`, `Tests: 3028 passed, 3028 total`, `Time: 63.134 s` |

## Check proof names cross-checked against the spec sources

- 151 unique proof names in `checks.md`; 149 match a literal test name in the spec sources. The remaining two
  are `it.each` templates: `DecafEmptyState keeps %s payload inert` (fa1 spec) and `wraps crud form columns in a
  card` (`tests/unit/components-behavior.spec.tsx`); both suites pass at head.
- Table sweeps iterate the declared sizes and read from the theme constants: card 13 colors
  (`CARD_COLOR_CLASSES`), 13 border shades (`CARD_BORDER_SHADES`), 5 body sizes and 5 shadows (`cardTheme`),
  alert 10 palette colors plus unset, both layouts, 3 content slots, every `alertTheme` string and slot,
  empty-state 3 button sizes (`emptyStateTheme.actionButton`), grid columns 1/2/3 plus unknown, image theme
  slots from `imageTheme` / `imageGridTheme` / the three subfolder themes.

## Story visual record and reviewer spot-check

- `REPORT.md` records the implemented visual check (196 visits over the static Storybook build, 85 light + 85
  dark stories at 1280 px plus 13 default stories at 375 px, screenshots not committed per POLICY gates).
  The rebuilt `storybook-static/index.json` at head holds 98 `Surfaces/*` entries: 85 stories + 13 docs pages
  across the 13 component titles, matching the record.
- The reviewer spot-rechecked the static build served locally on 127.0.0.1 (ports 6101/6102, stopped by PID)
  in light and dark with the Playwright MCP browser: `surfaces-card--colors` light rendered 12 cards with
  `bg-primary-500` ... `bg-white`; `surfaces-card--colors` dark carried `dcf-palette-dark` on all 12 cards;
  `surfaces-empty-state--loading` dark rendered one `ion-spinner` in a `role="status"` region with
  `aria-busy="true"`; `surfaces-empty-state--default` dark rendered the card with `dcf-palette-dark`, two
  `role="heading"` elements and the title/subtitle/button text; `surfaces-image-responsive--default` light
  loaded `/assets/images/grid-image/image-01.svg` (`complete: true`, `naturalWidth: 640`, `alt="Cover"`);
  `surfaces-alert--colors` dark rendered 11 alerts with the two expected `role="alert"` entries (warning and
  danger) and the rest `role="status"`, and `dcf-palette-dark` once the media store hydrated; `surfaces-container--default` rendered the
  `dcf-container dcf-container-expand py-7.5 dcf-flex dcf-flex-center` class list.
