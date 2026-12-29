# REPORT - R02 services-i18n-storage

**Base commit:** 462883b67c50b17051768767444ce8b165f1d84a

## Playbook

feature

## Throughput

- **Blocking first steps:** the storage module (`src/lib/storage/`) and the utils constants/helpers land first because
  media, menu and i18n consume `RgxStorage`, `DCF_LANG_STORAGE_KEY` and the helper contracts; then services and i18n,
  sanitizer/pipes/helpers, and finally context/hooks and the shared barrels.
- **Independent workstreams:** slices S1 (storage), S2 (media), S3 (menu/router), S4 (i18n/translate), S5 (pipes/helpers)
  and S6 (hooks/context) touch mostly disjoint files, but the task page requires a single thread and no subagents, so the
  implementer runs them in order. Inside this session they are not parallelised.
- **Shared mutable state:** the barrels (`src/lib/services/index.ts`, `src/lib/i18n/index.ts`, `src/lib/pipes/index.ts`,
  `src/lib/utils/index.ts`, `src/lib/hooks/index.ts`, `src/lib/public-apis.ts`) and `tests/unit/services.spec.ts` /
  `tests/unit/utils.spec.tsx` are shared by several slices and run in sequence in the last slice; no concurrent writer.
- **Smallest safe decomposition:** one implementer, six slices (S1 storage, S2 media, S3 menu+router, S4 i18n+translate,
  S5 pipes+helpers, S6 hooks+context+barrels+compatibility); each slice has its own spec files and commits.

## Decision

Chosen lens: **P2 - at the boundary** (`evidence/PROPOSALS.md`). P1 (minimal/local) loses because it keeps the old
callback lists and old loader merge/interpolation shape that POLICY E7 and the reference specs replace, causing a second
pass over the same files. P3 (structural generic store + DI container + crypto registry) loses because no second consumer
exists yet and it introduces a pattern outside POLICY E13. The change admits more than one valid shape, so the proposals
were written before judging.

DECISION FLAGGED FOR REVIEW: `RgxStorage`, `RgxMenuService`, `RgxIndexedDbKeyProvider`, `RgxPassphraseKeyProvider` vs
`NgxStorage`, `NgxMenuService`, `NgxIndexedDbKeyProvider`, `NgxPassphraseKeyProvider` — the row keeps the names existing
for-react services had (`RgxMediaService`, `RgxRouterService`, `RgxTranslateService`), AD-005 uses the `Rgx` prefix for
non-component classes and AD-015 limits `Decaf<Name>` to component classes; the reference `Ngx*` names would clash with
the for-react convention.

DECISION FLAGGED FOR REVIEW: `RgxMenuService.setRouteSnapshot(snapshot)` supplied by the later shell/routes vs importing
Angular Router or React Router into the service now — R02 runs before React Router and Ionic become library peers in R05
and before the shell/route wiring in R15; the snapshot shape keeps the deepest-defined route data and operation/modelId
rules testable in Jest without a routing dependency.

## Complexity
- Score: 9
- Justification: 118 checks in 6 slices and 7 one-way doors across six subsystems (services, i18n, pipes, storage, utils,
  hooks), touching persisted encryption/key formats, sanitizer sinks and many existing consumers (components, demo,
  security specs), with broad regression risk.

## Regression test

required: the five security specs (`security-f2-html-sinks`, `security-f3-url-allowlist`, `barcode-sink-gate`,
`fa1-empty-state-xss`, `fa2-svg-sanitizer`) and the existing compatibility specs (`services.spec.ts`, `utils.spec.tsx`,
`components-behavior.spec.tsx`, `surface.spec.ts`) guard the existing sanitizer, SVG loader, i18n loader, service and
package-surface behaviour this row changes; checks C115 and C116 keep them green, and the new specs in S1-S6 guard the
new/changed for-angular contracts.

## Baseline gates

Recorded in `evidence/baseline-gates.md` at base commit `462883b`: lint exit 0, `npx tsc --noEmit -p tsconfig.json`
exit 0, `npm run test:all` exit 0 (150 suites, 2319 tests, 75.993 s), `npm run build:prod` exit 0, `npm run test:lib`
exit 0 (13 esm, 12 cjs, 50 declared targets), `npm run test:circular` exit 0, `check-program.mjs` exit 0 (`ok: 34 rows,
357 for-angular sources, 25 contracts`). No gate was red before the change.

## Tokens

planner: not available
implementer: not available

## Completion report - slices S1-S3 (partial run, 2026-12-29)

Scope of this run: S1 to S3 only. S4 to S6 remain for a later run.

### What was built

- **S1 - encrypted storage and key providers**: `src/lib/storage/` with the `RgxStorage` async
  static API, `RgxIndexedDbKeyProvider`, `RgxPassphraseKeyProvider`, the three contracts
  (`IDcfStorageBackend`, `IDcfKeyProvider`, `IDcfStorageOptions`), the eight `DCF_*` constants
  and the internal `crypto.ts` helpers. AES-GCM 256 with fresh 12-byte IV,
  `base64(iv12 || ciphertext+tag)`, plaintext passed through when no secret/key provider is
  configured, raw value returned when decryption fails, lazy `localStorage` default driver and
  fail-closed crypto/IndexedDB paths. Passphrase salt is persisted under the SHA-256 hex of
  `__dcfGK` and reused across instances.
- **S2 - media service**: `RgxMediaService` rewritten as a `subscribe`/`getSnapshot` store with
  cached immutable snapshot `{ colorScheme, isDark, size }`, static `allowDarkMode()` opt-in
  gate, persisted `dcf-color-scheme` through `RgxStorage`, `dcf-palette-dark` class lifecycle,
  `has-dark-mode` marker from `initTheme`, view-transition crossfade with
  `data-dcf-palette-transition`, resize listener and allowlist-sanitized `loadSvg` returning
  `Promise<string>`. Old callback methods (`onResize`, `onColorSchemeChange`,
  `toggleDarkPalette`) removed; `tests/unit/services.spec.ts` updated in the same commit.
- **S3 - menu and router services**: new `RgxMenuService` store/registry with
  `dcf-menu-state` persistence, route snapshot resolution, page title formatting and sole-menu
  toggle semantics; `RgxRouterService` aligned with the History API contract (`getPreviousUrl`
  now returns `undefined` before navigation, back event uses
  `ComponentEventNames.BackButtonClickEvent` from `@decaf-ts/ui-decorators`, query/URL helpers
  kept). Added `CrudOperationRoles` in `src/lib/utils/constants.ts` (needed by the menu service;
  the rest of the utils constants land in S5).

### Data shape

- Storage ciphertext: `base64(iv12 || AES-GCM ciphertext+tag)`; salt key: SHA-256 hex of
  `__dcfGK`; persisted keys: `dcf-color-scheme`, `dcf-menu-state`, `dcf-lang` (later S4).
- Menu persisted state: `{ collapsed: boolean, fixed: boolean }`; incoherent
  `collapsed && fixed` or non-boolean/invalid JSON resolves to defaults `false`/`false`.

### Slice commits

| Slice | Commit sha |
| --- | --- |
| S1 storage | `9a91478bc4c35016a3e3140deb9c63838ff826d6` |
| S2 media | `b821e5ba2ccedbc5ed00e659006e8b37ee37f16d` |
| S3 menu/router | `e8ca550e6e8b7d9e63703a6b605854dac3e36f99` |

### Changed / created files

Created:
- `src/lib/storage/constants.ts`
- `src/lib/storage/crypto.ts`
- `src/lib/storage/interfaces.ts`
- `src/lib/storage/RgxStorage.ts`
- `src/lib/storage/RgxIndexedDbKeyProvider.ts`
- `src/lib/storage/RgxPassphraseKeyProvider.ts`
- `src/lib/storage/index.ts`
- `src/lib/services/RgxMenuService.ts`
- `src/lib/utils/constants.ts`
- `tests/unit/storage/storage.spec.ts`
- `tests/unit/storage/indexeddb-key-provider.spec.ts`
- `tests/unit/storage/passphrase-key-provider.spec.ts`
- `tests/unit/services/media.spec.ts`
- `tests/unit/services/menu.spec.ts`
- `tests/unit/services/router.spec.ts`

Changed:
- `src/lib/services/RgxMediaService.ts` (rewritten as store; door 2)
- `src/lib/services/RgxRouterService.ts` (history contract alignment; S3)
- `src/lib/services/index.ts` (exports `RgxMenuService`)
- `tests/unit/services.spec.ts` (old media callback assertions replaced with store/loadSvg contract)
- `workdocs/ai/specs/features/services-i18n-storage/REPORT.md` (this report)

No file outside the prompt `## Files to change` list was touched.

### Deviations / flagged decisions

- DECISION FLAGGED FOR REVIEW: `RgxMenuService.setRouteSnapshot` resolves `modelId` from `params`
  before `data` vs the for-angular reference which reads `data.modelId` before `params.modelId`
  - plan AC 24 and check C54 both require `params` before `data` for operation and modelId, so
  the approved plan wording wins over the reference code.
- Planned slice placement: `src/lib/utils/constants.ts` (`CrudOperationRoles` only) is created in
  S3 because `RgxMenuService` needs it; S5 is expected to complete the constants module
  (`ComponentKeys`, `FormLayoutGaps`, etc.). File is already in the prompt's files list.
- `RgxRouterService.getPreviousUrl()` now returns `string | undefined` (was `string`, empty when
  unknown) per AC 30. `IDecafRouter` still declares `string`; the engine casts with
  `as unknown as IDecafRouter`, so no compile impact.

### Proof results (affected runs and gates)

Run from `/home/demerson/development/pdm/decaf/decaf-ts/for-react`, one heavy command at a time.

- `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/storage`:
  `Test Suites: 3 passed, 3 total` / `Tests: 29 passed, 29 total` - all C1-C25 proof names passed
  (including `exports the storage api and constants`, `round trips secret shortcut strings and
  json with ciphertext stored in the driver`, `fails closed when webcrypto is unavailable`,
  `rejects when the salt cannot be persisted`).
- `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/services/media.spec.ts`:
  `Test Suites: 1 passed, 1 total` / `Tests: 27 passed, 27 total` - all C26-C50 proof names passed.
- `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/services/menu.spec.ts`:
  `Tests: 20 passed, 20 total` - all C51-C62 proof names passed.
- `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/services/router.spec.ts`:
  `Tests: 12 passed, 12 total` - all C63-C66 proof names passed.
- Affected consumers/security:
  `NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/services.spec.ts tests/unit/components-behavior.spec.tsx tests/integration/fa2-svg-sanitizer.spec.tsx tests/unit/security-f2-html-sinks.spec.tsx tests/unit/security-f3-url-allowlist.spec.tsx tests/unit/barcode-sink-gate.spec.tsx tests/integration/fa1-empty-state-xss.spec.tsx`
  -> `Test Suites: 7 passed, 7 total` / `Tests: 91 passed, 91 total`.
- S3 affected: `NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/services tests/unit/services.spec.ts tests/unit/utils.spec.tsx tests/unit/components-behavior.spec.tsx tests/unit/surface.spec.ts`
  -> `Test Suites: 7 passed, 7 total` / `Tests: 132 passed, 132 total`.
- `npx tsc --noEmit -p tsconfig.json`: exit 0, no output.
- `npm run lint`: exit 0, `eslint .` clean.
- `npm run test:all`: `Test Suites: 156 passed, 156 total` / `Tests: 2405 passed, 2405 total`,
  `Time: 79.148 s`.
- `npm run build:prod && npm run test:lib`: `Command - Scripts built successfully.`,
  `test:lib OK — 13 esm, 12 cjs and 50 declared targets verified`.
- `npm run test:circular`: `no circular dependency was found in your project.`
- `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`:
  `ok: 34 rows, 357 for-angular sources, 25 contracts`.

Scenario: no screen added by this row; affected specs and the security probes above cover the
live behaviour in jsdom.

### Documented symbols

JSDoc added or updated on: `src/lib/storage/constants.ts` (`DCF_*` constants),
`src/lib/storage/crypto.ts` (`getSubtle`, `bytesToBase64`, `base64ToBytes`),
`src/lib/storage/interfaces.ts` (`IDcfStorageBackend`, `IDcfKeyProvider`, `IDcfStorageOptions`),
`src/lib/storage/RgxStorage.ts` (`RgxStorage` + methods),
`src/lib/storage/RgxIndexedDbKeyProvider.ts` (`RgxIndexedDbKeyProvider` + methods),
`src/lib/storage/RgxPassphraseKeyProvider.ts` (`RgxPassphraseKeyProvider` + methods),
`src/lib/services/RgxMediaService.ts` (`RgxMediaService` + methods, `IRgxMediaSnapshot`,
`WindowColorScheme`), `src/lib/services/RgxMenuService.ts` (`RgxMenuService` + methods,
`IDcfMenuState`, `DecafMenuApi`, `IRgxMenuSnapshot`, `IRgxMenuRouteSnapshot`),
`src/lib/services/RgxRouterService.ts` (`RgxRouterService` + methods, `RouterNavigateOptions`),
`src/lib/utils/constants.ts` (`CrudOperationRoles`).

### Remaining

S4 (i18n, catalogs and translate service/provider), S5 (pipes, sanitizer and shared helpers) and
S6 (useRgxBase, services context, barrels, compatibility specs) are not started.

## Completion report - slices S4-S6 (2026-12-29)

Scope of this run: S4, S5 and S6. All slices and every proof/gate are green at final HEAD.

### What was built

- **S4 - i18n, catalogs and translate service/provider**: `src/lib/i18n/data/en.json` and
  `pt.json` copied byte for byte from for-angular `dade7939` (3085 lines each); the old `en.ts`
  and `pt.ts` deleted. `I18nLoader` fetches every configured resource with `fetch` (failing
  resources as `{}`), merges the library catalog first then each resource in order into fresh
  objects via `recursiveMerge` (plain objects deep-merged, arrays/falsy/scalars replaced
  wholesale, prototype-polluting keys skipped), caches per language and appends
  `?version=<year><month><day>` (reference `getMonth`/`getDay` behaviour). `RgxTranslateService`
  adds `phrase`, normalises a string parameter to `{ "0": value }`, interpolates with `sf` and
  strips the literal `undefined`, and notifies once per state change. New
  `translateFallback(key, fallback, translate?)` in `src/lib/i18n/agent-translate-fallback.ts`.
  `RgxI18nProvider` reads `dcf-lang` through `RgxStorage` before selecting a language, loads
  only the selected language, sets `I18nLoader.enabled`, fallback and cache, keeps the selected
  language when its catalog fails, and exposes `useI18nLoaded()`. `DCF_LANG_STORAGE_KEY` landed
  in `src/lib/utils/constants.ts`.
- **S5 - sanitizing pipes and shared helpers**: `safeHtml` routes every value through
  `sanitizeHtmlContent` and `DecafSafeHtml` renders that sanitized value; `sanitizeHtml` moved
  from `src/lib/pipes/truncate.ts` to `src/lib/utils/helpers.ts`; `truncate` strips tags and
  trims; `translate(value, ...args)` keeps the disabled/empty short-circuit; `useTranslated`
  delegates to `useTranslate`. `src/lib/utils/helpers.ts` adds `isFormOperation`,
  `getComponentFinalTitle`, `sanitizeHtml`, `mapperProperty`, `resolveAcceptAttribute`,
  `validateFileConstraints`, `copyToClipboard`, `escapeHtml`, `isObject`, `getInObject`,
  `isDefinitionVisibilityHidden`, `IDefinitionVisibility`, `resolveDefinitionVisibility`,
  `resolveFormLayoutGap`, `ThemeOverride`, `mergeTheme` and defines `getWindow` itself;
  `itemMapper` resolves mapper entries through `mapperProperty`; `getLocaleFromClassName`
  returns dotted names unchanged; `formatDate` returns `""` for an invalid `Date` instance.
  `src/lib/utils/constants.ts` adds `ComponentKeys`, `FormLayoutGaps`, `FORM_LAYOUT_GAP`,
  `InputComponentErrors`; `src/lib/utils/index.ts` exports constants; `src/lib/utils/window.ts`
  is deleted and `for-react-common.ts` and `src/agent/react/useAgentChat.ts` import `getWindow`
  from `utils/helpers.ts`.
- **S6 - base hook, services context and compatibility**: `RgxServices` gains `media` and
  `menu`; `RgxServicesProvider` accepts `mediaService` and `menuService` and defaults each to
  its singleton (`defaultMediaService`, `defaultMenuService`); new hooks
  `useRgxMediaService` and `useRgxMenuService`. New `src/lib/hooks/useRgxBase.ts` implementing
  `IRgxBaseOptions`/`IRgxBase` (services, locale resolution, media/menu/translation
  subscriptions, operation permission helpers, node lookups, `changeOperation`) plus
  `src/lib/hooks/helpers.ts` (`isOperationAllowed`). `public-apis.ts` exports the storage
  module. No existing compatibility or security spec needed a change in this slice.

### Data shape

- Catalogs: `src/lib/i18n/data/en.json` and `pt.json` (`errors.type`, 47 error keys in both).
- Persisted keys: `dcf-lang` read by `RgxI18nProvider` via `RgxStorage`.
- `RgxServices`: `{ translate, router, media, menu }`.

### Slice commits

| Slice | Commit sha |
| --- | --- |
| S4 i18n/translate | `0f04ba390f850abd5c07d25b670e95ceea036475` |
| S5 pipes/helpers | `75bec1720b3d9c945b73b7312655db8e858bcacd` |
| S6 hooks/context/barrels | `7aae1c633e8549416f6ca86ab88b3acccc52c9f9` |
| Gate fix (json import attributes and cjs catalogs, cycle) | `8616341c6a69ff04249d857d241b13d4e956fa1c` |

### Changed / created files

Created:
- `src/lib/i18n/data/en.json`
- `src/lib/i18n/data/pt.json`
- `src/lib/i18n/agent-translate-fallback.ts`
- `src/lib/hooks/useRgxBase.ts`
- `src/lib/hooks/helpers.ts`
- `scripts/copy-json-assets.mjs`
- `tests/unit/i18n/loader.spec.ts`
- `tests/unit/i18n/translate.spec.ts`
- `tests/unit/i18n/provider.spec.tsx`
- `tests/unit/pipes/safe-html.spec.tsx`
- `tests/unit/pipes/safe-html.fallback.spec.ts`
- `tests/unit/pipes/translate.spec.tsx`
- `tests/unit/pipes/truncate.spec.ts`
- `tests/unit/utils/helpers.spec.ts`
- `tests/unit/hooks/useRgxBase.spec.tsx`
- `tests/unit/hooks/useRgxBase.ssr.spec.tsx`
- `tests/unit/services/context.spec.tsx`
- `tests/unit/services/exports.spec.ts`

Changed:
- `src/lib/i18n/Loader.ts` (JSON catalogs, `recursiveMerge`, fetch/merge contract)
- `src/lib/i18n/index.ts` (exports `agent-translate-fallback`)
- `src/lib/services/RgxTranslateService.ts` (phrase, `sf` interpolation, change-only notify)
- `src/lib/services/RgxContext.tsx` (provider storage hydration, media/menu services and hooks)
- `src/lib/services/RgxMediaService.ts` (default singleton export)
- `src/lib/services/RgxMenuService.ts` (default singleton export)
- `src/lib/pipes/safe-html.tsx` (sanitized `safeHtml`)
- `src/lib/pipes/translate.ts` (`translate(value, ...args)`)
- `src/lib/pipes/truncate.ts` (uses helpers `sanitizeHtml`, trims)
- `src/lib/utils/helpers.ts` (helper surface, mapper, window, date/locale alignment)
- `src/lib/utils/constants.ts` (constants surface, `DCF_LANG_STORAGE_KEY`)
- `src/lib/utils/index.ts` (exports constants)
- `src/lib/hooks/index.ts` (exports `useRgxBase` and helpers)
- `src/lib/public-apis.ts` (exports storage module)
- `src/lib/for-react-common.ts` (`getWindow` import from `utils/helpers.js`)
- `src/agent/react/useAgentChat.ts` (`getWindow` import from `utils/helpers.js`)
- `package.json` (`build:prod` runs `scripts/copy-json-assets.mjs`) - flagged below
- `tests/unit/services.spec.ts` (`recursiveMerge` replaces `mergeTranslations` assertions)
- `tests/unit/utils.spec.tsx` (`sanitizeHtml` import moved to `utils/helpers`)
- `workdocs/ai/specs/features/services-i18n-storage/REPORT.md` (this report)

Deleted:
- `src/lib/i18n/data/en.ts`
- `src/lib/i18n/data/pt.ts`
- `src/lib/utils/window.ts`

### Deviations / flagged decisions

- DECISION FLAGGED FOR REVIEW: `package.json` (build:prod) and new
  `scripts/copy-json-assets.mjs` vs keeping the change inside `src/` only - Node ESM rejects a
  static JSON import without `with { type: "json" }` and `build-scripts` converts only `.js`
  files into `lib/cjs`, so `npm run test:lib` failed on both root ESM (`needs an import
  attribute of "type: json"`) and CJS (`Cannot find module './data/en.json'`). The fix adds the
  import attribute in `Loader.ts` and mirrors `lib/esm/**/*.json` into `lib/cjs` as a build
  step; alternative was duplicating the catalogs as TS literals, rejected because the plan
  requires the JSON files byte-for-byte.
- DECISION FLAGGED FOR REVIEW: `src/lib/utils/helpers.ts` uses `Logging.for('for-react')`
  directly instead of importing `getLogger` from `for-react-common.ts` vs leaving the import -
  AC 54 requires `for-react-common.ts` to import `getWindow` from `utils/helpers.ts`, which
  created the cycle `helpers -> for-react-common -> helpers` (C118 `test:circular` failed);
  alternative was moving `getLogger` to a new lower module, rejected to avoid widening the
  public API.
- DECISION FLAGGED FOR REVIEW: `useRgxBase.changeOperation` builds `/<route>/<operation>/`
  (leading slash) vs the for-angular reference `${route}/${operation}/` without a leading
  slash - AC 59 specifies `/<route>/<operation>/`, so the approved plan wording wins.
- `copyToClipboard` returns after a successful `navigator.clipboard.writeText` instead of the
  reference implementation that still runs the textarea fallback afterwards, per AC 55.
- `recursiveMerge` keeps the for-react prototype-pollution key guard (`__proto__`,
  `constructor`, `prototype`); the reference does not guard and the existing
  `services.spec.ts` safety assertion stays green.
- Open note from the prompt (`IDecafRouter.getPreviousUrl(): string` vs `RgxRouterService`
  returning `string | undefined`): left unchanged. The plan is silent on the interface
  (`IDecafRouter` is imported from `@decaf-ts/ui-decorators`) and the engine cast stays.
- `tests/unit/pipes/safe-html.fallback.spec.ts` and `tests/unit/hooks/useRgxBase.ssr.spec.tsx`
  use `@jest-environment node` so `document`/`window` are genuinely undefined; `document` is
  non-configurable in the jsdom environment used by the other specs.

### Proof results (final HEAD `8616341`, run from `/home/demerson/development/pdm/decaf/decaf-ts/for-react`, one command at a time)

- Catalog (`cmp src/lib/i18n/data/en.json ../for-angular/src/lib/i18n/data/en.json && cmp src/lib/i18n/data/pt.json ../for-angular/src/lib/i18n/data/pt.json && echo "catalogs match"`):
  `catalogs match`
- Storage: `Test Suites: 3 passed, 3 total` / `Tests: 29 passed, 29 total`
- Media: `Test Suites: 1 passed, 1 total` / `Tests: 27 passed, 27 total`
- Menu: `Test Suites: 1 passed, 1 total` / `Tests: 20 passed, 20 total`
- Router: `Test Suites: 1 passed, 1 total` / `Tests: 12 passed, 12 total`
- i18n: `Test Suites: 3 passed, 3 total` / `Tests: 25 passed, 25 total` - all C67-C88 and C91
  proof names passed.
- Pipes: `Test Suites: 4 passed, 4 total` / `Tests: 8 passed, 8 total` - C92-C99 passed.
- Helpers: `Test Suites: 1 passed, 1 total` / `Tests: 15 passed, 15 total` - C89, C90,
  C100-C109 passed.
- Hooks: `Test Suites: 2 passed, 2 total` / `Tests: 4 passed, 4 total` - C111-C114 passed.
- Context/exports: `Test Suites: 2 passed, 2 total` / `Tests: 2 passed, 2 total` - C110 and
  C117 passed.
- Legacy: `PASS tests/unit/components-behavior.spec.tsx`, `PASS tests/unit/surface.spec.ts`,
  `PASS tests/unit/services.spec.ts`, `PASS tests/unit/utils.spec.tsx` /
  `Test Suites: 4 passed, 4 total` / `Tests: 73 passed, 73 total`.
- Security: `PASS` all five (`barcode-sink-gate`, `security-f2-html-sinks`,
  `security-f3-url-allowlist`, `fa1-empty-state-xss`, `fa2-svg-sanitizer`) /
  `Test Suites: 5 passed, 5 total` / `Tests: 41 passed, 41 total`.
- `npm run lint`: exit 0, `eslint .` clean.
- `npx tsc --noEmit -p tsconfig.json`: exit 0, `TypeScript: No errors found`.
- `npm run test:all`: exit 0, `Test Suites: 168 passed, 168 total`,
  `Tests: 2459 passed, 2459 total`, `Time: 54.356 s`.
- `npm run build:prod && npm run test:lib`: exit 0, `Command - Scripts built successfully.`,
  `[copy-json-assets] copied 2 json file(s) to lib/cjs`,
  `test:lib OK — 13 esm, 12 cjs and 50 declared targets verified`.
  Before the fix the same chain failed with:
  `Module ".../lib/esm/lib/i18n/data/en.json" needs an import attribute of "type: json"` and
  `Cannot find module './data/en.json'` from `lib/cjs/lib/i18n/Loader.cjs`.
- `npm run test:circular`: exit 0, `no circular dependency was found in your project.`
  (before the helpers/for-react-common fix: `1) src/lib/utils/helpers.ts -> src/lib/for-react-common.ts`).
- `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`: exit 0,
  `ok: 34 rows, 357 for-angular sources, 25 contracts`.

Scenario: no screen added by this row; the specs cover the live behaviour in jsdom (SSR base
hook covered in the node-environment spec).

### Documented symbols

JSDoc added or updated on: `src/lib/i18n/Loader.ts` (`I18nLoader`, `recursiveMerge`,
`getLocaleContext`, `getLocaleContextByKey`, `provideI18nLoader`, `I18nResourceConfigType`),
`src/lib/i18n/agent-translate-fallback.ts` (`translateFallback`,
`TranslateFallbackService`), `src/lib/services/RgxTranslateService.ts`
(`RgxTranslateService` + `phrase`, `instant`, `translate`, `use`, `setFallbackLang`,
`setCache`, `TranslateParams`), `src/lib/services/RgxContext.tsx` (`RgxServices`,
`RgxServicesProvider`, `RgxServicesProviderProps`, `useRgxMediaService`,
`useRgxMenuService`, `RgxI18nProvider`), `src/lib/services/RgxMediaService.ts`
(`defaultMediaService`), `src/lib/services/RgxMenuService.ts` (`defaultMenuService`),
`src/lib/pipes/safe-html.tsx` (`safeHtml`, `DecafSafeHtml`), `src/lib/pipes/translate.ts`
(`translate`, `useTranslated`), `src/lib/pipes/truncate.ts` (`truncate`),
`src/lib/utils/helpers.ts` (`getWindow`, `FormLayoutGap`, `ThemeOverride`, `mapperProperty`,
`itemMapper`, `isFormOperation`, `getComponentFinalTitle`, `sanitizeHtml`,
`resolveAcceptAttribute`, `validateFileConstraints`, `copyToClipboard`, `escapeHtml`,
`isObject`, `getInObject`, `isDefinitionVisibilityHidden`, `IDefinitionVisibility`,
`resolveDefinitionVisibility`, `resolveFormLayoutGap`, `mergeTheme`, `getLocaleFromClassName`,
`formatDate`), `src/lib/utils/constants.ts` (`ComponentKeys`, `FormLayoutGaps`,
`FORM_LAYOUT_GAP`, `InputComponentErrors`, `DCF_LANG_STORAGE_KEY`),
`src/lib/hooks/useRgxBase.ts` (`useRgxBase`, `IRgxBaseOptions`, `IRgxBase`),
`src/lib/hooks/helpers.ts` (`isOperationAllowed`).

