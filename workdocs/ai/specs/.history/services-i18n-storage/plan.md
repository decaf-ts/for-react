# Services, i18n and storage

**Approved**: 2026-12-28 - user: "nao irmao, trabalha direto no branch, ninguem mexendo nisso nao, so vc" (team mode: plan review waived; verification is the team reviewer's)

Row R02 of [the program roadmap](../for-react-new-pattern-program/roadmap.md). Rules: [POLICY.md](../for-react-new-pattern-program/POLICY.md).
Checks: [checks.md](checks.md). Reference: for-angular `dade7939` (`DECAF-26_newForAngular`; moved from `b618a724`; the R02 reference paths are unchanged).

## Problem

An application that uses for-react gets the for-angular pattern only in the engine: the services, catalogs, sanitizer, storage and base-hook layer behind the components is missing or old. `RgxMediaService` has no dark-mode opt-in gate, no persisted `dcf-color-scheme`, no `dcf-palette-dark` lifecycle through the store and no crossfade; it reads `prefers-color-scheme` directly. There is no menu service, so shell and menu rows have no shared state or persistence. `RgxRouterService` and `RgxTranslateService` are older React ports; the translation catalogs hold 419 lines instead of the 3085-line for-angular catalogs, and `I18nLoader` drops falsy and array values and merges differently. There is no encrypted storage or key provider, so `localStorage` values stay in plaintext and no key material can be stored safely. `safeHtml` and the `DecafSafeHtml` component still forward raw strings to `dangerouslySetInnerHTML`, which POLICY S1 forbids. The shared helpers stop at the old port: file constraints, clipboard, `mergeTheme`, `escapeHtml`, the mapper entry contract and the visibility helpers are absent, and `utils/window.ts` still exists. Finally the for-angular base directive has no React equivalent, so every component row would repeat service access, locale, dark mode and permission checks.

The people who pay are application authors and the component rows: they get different theme, language and sanitizer behaviour from for-angular, plaintext persisted preferences, and no stable base hook. The evidence is the reference source at `dade7939`, the for-angular service, loader, pipe and storage specs, and the five security specs in `tests/` that already pin the current sanitizer.

When this ships, an application can configure services once through `RgxServicesProvider`, persist theme, language and sidebar state through encrypted-capable storage, load the whole for-angular catalogs, follow the dark-mode opt-in contract, and render through a sanitizing `safeHtml`; component rows build on `useRgxBase`.

## Shape

This reuses the existing `RgxServicesProvider` context, the existing `RgxTranslateService`, `RgxRouterService`, `RgxMediaService` and `I18nLoader` names (the row keeps the names it had), the existing `sanitizeHtmlContent`/`safeHref`/`safeImageSrc` implementation in `src/lib/pipes/safe-html.tsx`, `@decaf-ts/logging`'s `sf` interpolator, and the for-angular sources as the contract. The rules that change an outcome run in plain TypeScript under `src/lib/storage`, `src/lib/services`, `src/lib/i18n`, `src/lib/pipes`, `src/lib/utils` and `src/lib/hooks`, which Jest reaches without a browser.

1. `RgxServicesProvider` (exists) - supplies `RgxTranslateService`, `RgxRouterService`, `RgxMediaService` (door 2) and `RgxMenuService` (door 3) instances to the tree
2. `RgxMediaService` (door 2) - resolves the color scheme with the opt-in gate, persists `dcf-color-scheme` through `RgxStorage` (door 4), applies `dcf-palette-dark` and serves the sanitized `loadSvg`
3. `RgxMenuService` (door 3) - keeps the menu registry, resolves route flags from `setRouteSnapshot`, and persists `dcf-menu-state` through `RgxStorage` (door 4)
4. `RgxStorage` (door 4) - encrypts with `RgxPassphraseKeyProvider` or `RgxIndexedDbKeyProvider` and reads/writes the configured driver or `localStorage`/IndexedDB
5. `I18nLoader` (exists) - loads the copied catalogs (door 5) and configured resources, merges with `recursiveMerge` (door 5); `RgxTranslateService` (exists) reads the cache; `RgxI18nProvider` (exists) hydrates `dcf-lang` through `RgxStorage` (door 4)
6. `safeHtml` (exists) and `DecafSafeHtml` (exists) - route every string through `sanitizeHtmlContent` (exists) (door 6); `useRgxBase` (door 1) returns the services, locale, permissions and node helpers
7. out: components read the hooks and snapshots; the next load reads the persisted scheme, language, menu state and encryption key material

```mermaid
flowchart TD
    A["RgxServicesProvider (exists)"] -->|1| M["RgxMediaService (door 2)"]
    A -->|1| N["RgxMenuService (door 3)"]
    M -->|2| S["RgxStorage (door 4)"]
    N -->|3| S
    S -->|4| K["RgxPassphraseKeyProvider / RgxIndexedDbKeyProvider (door 4)"]
    A -->|1| L["I18nLoader (exists)"]
    L -->|5| C["copied catalogs (door 5)"]
    L -->|5| T["RgxTranslateService (exists)"]
    L -->|5| RM["recursiveMerge (door 5)"]
    A -->|1| IP["RgxI18nProvider (exists)"]
    IP -->|5| S
    IP -->|5| T
    A -->|1| B["useRgxBase (door 1)"]
    B -->|6| H["safeHtml / DecafSafeHtml (exists)"]
    H -->|6| X["sanitizeHtmlContent (exists)"]
```

**Changes underneath**

| Front | What changes |
| --- | --- |
| domain | "media service" meant resize listeners plus `prefers-color-scheme`; it now means the opt-in scheme store that persists `dcf-color-scheme` and owns `dcf-palette-dark`. Existing component callers of `RgxMediaService.onResize`, `onColorSchemeChange` and `toggleDarkPalette` lose those methods; only `RgxSvgDirective` calls the service today (`loadSvg`) and keeps working |
| domain | `safeHtml` meant raw `__html`; it now means sanitized `__html` (POLICY S1). Existing benign usages and the security specs stay green |
| domain | `truncate`/`sanitizeHtml`: `sanitizeHtml` moves from `src/lib/pipes/truncate.ts` to `src/lib/utils/helpers.ts` with the for-angular contract; `truncate` stays in the pipes module. The existing `utils.spec.tsx` import moves with it |
| stored data | existing plaintext values stay readable: encryption is opt-in and a decrypt failure returns the raw string. New keys follow the for-angular storage names and AES-GCM format |
| readers | `RgxSvgDirective`, `RgxMediaService` consumers, the app components that call `translateKey`, and `for-react-common.ts` / `src/agent/react/useAgentChat.ts` (window helper import) |

```mermaid
erDiagram
    STORAGE_DRIVER ||--o{ STORED_VALUE : "holds"
    KEY_PROVIDER ||--o{ STORED_VALUE : "protects"
    MEDIA_SERVICE ||--o{ STORED_VALUE : "reads dcf-color-scheme"
    MENU_SERVICE ||--o{ STORED_VALUE : "reads dcf-menu-state"
    I18N_PROVIDER ||--o{ STORED_VALUE : "reads dcf-lang"
```

New: `STORED_VALUE` records in the configured driver (`dcf-color-scheme`, `dcf-menu-state`, `dcf-lang`, and app values) and key material in `localStorage`/IndexedDB. One-way constraints: ciphertext format `base64(iv12 || AES-GCM ciphertext+tag)` and key labels are compatibility (door 4).

## Surface

None - no HTTP route. The exported TypeScript surface is in `Landing`.

## Landing

| One-way door | Literal shape | Alternative rejected |
| --- | --- | --- |
| 1. Services context and base hook | `interface RgxServices { translate: RgxTranslateService; router: RgxRouterService; media: RgxMediaService; menu: RgxMenuService }`; `RgxServicesProviderProps` adds `mediaService?: RgxMediaService`, `menuService?: RgxMenuService`; `useRgxMediaService(): RgxMediaService`; `useRgxMenuService(): RgxMenuService`; `useRgxBase(options?: IRgxBaseOptions): IRgxBase`, where `IRgxBaseOptions = { node?: IRgxNode; name?: string; locale?: string; enableDarkMode?: boolean; operation?: string; operations?: CrudOperations[]; blockOperations?: CrudOperations[]; route?: string; modelId?: string }` and `IRgxBase = { node?: IRgxNode; locale: string; translate: RgxTranslateService; router: RgxRouterService; media: RgxMediaService; menu: RgxMenuService; isDarkMode: boolean; colorScheme: WindowColorScheme; translateKey(key: string, params?: TranslateParams): string; isAllowed(operation: string, operations?: CrudOperations[]): boolean; withoutBlocked(operations?: CrudOperations[]): CrudOperations[]; findElement(target: string \| IRgxNode): Element \| undefined; findComponent(name: string): IRgxNode \| undefined; changeOperation(operation: string, id?: string): Promise<boolean> }` | Angular-style injection tokens/hooks per service or a class base directive: React components need one hook and one provider, and the node handle (R01 door 3) already carries node helpers |
| 2. Media service store | `class RgxMediaService { static STORAGE_THEME_KEY = 'dcf-color-scheme'; static allowDarkMode(): void; subscribe(listener: () => void): () => void; getSnapshot(): IRgxMediaSnapshot; getColorScheme(): WindowColorScheme; isDark(): boolean; toggleDarkMode(): WindowColorScheme; async setColorScheme(scheme: WindowColorScheme \| 'system'): Promise<void>; async clearStoredColorScheme(): Promise<void>; async getStoredColorScheme(): Promise<WindowColorScheme \| null>; getSystemColorScheme(): WindowColorScheme; async initTheme(defaultScheme?: WindowColorScheme): Promise<void>; applyDarkModeClass(isDark: boolean): void; loadSvg(source: string, target?: HTMLElement): Promise<string>; dispose(): void }`; `interface IRgxMediaSnapshot { colorScheme: WindowColorScheme; isDark: boolean; size: IWindowResizeEvent }` cached and stable | Keeping the callback lists (`onResize`, `onColorSchemeChange`) or Angular signals: `useSyncExternalStore` requires a cached immutable snapshot (E7) and one source of truth for scheme and size |
| 3. Menu service store | `class RgxMenuService { static STORAGE_MENU_STATE_KEY = 'dcf-menu-state'; subscribe(listener: () => void): () => void; getSnapshot(): IRgxMenuSnapshot; register(id: string, api: DecafMenuApi): void; unregister(id: string): void; toggle(id?: string): void; setRouteSnapshot(snapshot: IRgxMenuRouteSnapshot): void; setPageTitle(page: string): void; setMenuState(patch: Partial<IDcfMenuState>): void; persistMenuState(collapsed: boolean, fixed: boolean): void; applyChosenMenuState(): IDcfMenuState \| null }`; `interface IRgxMenuSnapshot { collapsed: boolean; fixed: boolean; visible: boolean; headerVisible: boolean; operation: CrudOperations \| ''; modelId: string }`; `interface IRgxMenuRouteSnapshot { data?: Record<string, unknown>; params?: Record<string, unknown>; children?: IRgxMenuRouteSnapshot[] }` | Injecting Angular Router and `Title`: React has no router module in R02 (React Router and Ionic arrive in R05/R15), so the route branch is supplied through `setRouteSnapshot` and the tab title is written to `document.title` |
| 4. Storage API and format | `class RgxStorage { static initialize(options?: IDcfStorageOptions): Promise<void>; static get(key: string): Promise<string \| null>; static set(key: string, value: string \| object): Promise<boolean>; static remove(key: string): Promise<void>; static clear(): Promise<void> }`; `class RgxIndexedDbKeyProvider implements IDcfKeyProvider`; `class RgxPassphraseKeyProvider implements IDcfKeyProvider`; `interface IDcfStorageBackend { get; set; remove; clear }`, `interface IDcfKeyProvider { getKey; reset }`, `interface IDcfStorageOptions { driver?; secret?; keyProvider? }`; constants `DCF_SECURE_STORAGE_KEY_LABEL = '__dcfGK'`, `DCF_SECURE_STORAGE_KEY_DB = 'dcf-secure-storage'`, `DCF_SECURE_STORAGE_KEY_STORE = 'dcf-keys'`, `DCF_SECURE_STORAGE_KEY_RECORD = 'dcf-secure-storage-key'`, `DCF_STORAGE_IV_LENGTH = 12`, `DCF_STORAGE_BASE64_CHUNK_SIZE = 0x8000`, `DCF_STORAGE_SALT_LENGTH = 16`, `DCF_STORAGE_PBKDF2_ITERATIONS = 100_000`; ciphertext `base64(iv12 \|\| ciphertext+tag)`, salt under SHA-256 hex of `__dcfGK` | Any other persisted names/format breaks stored values and keys; plaintext or extractable keys breaks the secret/key-provider contract; storing each salt inline rejects the reference contract |
| 5. Translation, loader and catalogs | `I18nLoader` with `enabled`, `cache`, `constructor(resources?: I18nResourceConfig[], versionedSuffix?: boolean)`, `getTranslation(lang: string): Promise<KeyValue>`; `recursiveMerge(target, source): KeyValue`; `getLocaleContext`, `getLocaleContextByKey`; `provideI18nLoader(resources?, versionedSuffix?)`; `RgxTranslateService` with `instant(key, params?)`, `translate(key, params?)`, `phrase(key, params?)`, `get(key, params?)`, `use(lang)`, `setFallbackLang(lang)`, `getCurrentLang()`, `getOnCache(lang?)`, `subscribe(listener)`, `getSnapshot()`; `translateFallback(key, fallback, translate?)`; `RgxI18nProvider` props `{ lang?, fallbackLang?, enabled?, resources?, versionedSuffix?, loader?, service?, children? }`; catalogs `src/lib/i18n/data/en.json` and `pt.json` copied byte for byte from for-angular `dade7939`; `DCF_LANG_STORAGE_KEY = 'dcf-lang'` | Porting `I18nParser`/`TranslateParser`/`HttpClient`: Angular/ngx-translate only; fetch plus `sf` interpolation keeps the contract without a dependency. Keeping the old catalogs/merge drops falsy/array values and disagrees with for-angular |
| 6. Sanitizing pipes and helpers | `safeHtml(value: string): SafeHtmlValue` returns `{ __html: sanitizeHtmlContent(value) }`; `DecafSafeHtml` renders that value on `as` (default `span`) with `className`; `sanitizeHtmlContent`, `safeHref`, `safeImageSrc` retained; `pipes/translate.ts` exports `translate(value, ...args)` and `useTranslated(value, params?)` (delegating to `useTranslate` in `src/lib/services/RgxContext.tsx`); `pipes/truncate.ts` exports `truncate(value, limit = 30, trail = '...')`; `sanitizeHtml` moves to `src/lib/utils/helpers.ts` | Copying for-angular `bypassSecurityTrustHtml` or a raw `safeHtml` violates POLICY S1; keeping `sanitizeHtml` in two modules duplicates the export |
| 7. Shared helpers and constants | `src/lib/utils/helpers.ts` adds `isFormOperation`, `getComponentFinalTitle`, `sanitizeHtml`, `mapperProperty`, `resolveAcceptAttribute`, `validateFileConstraints`, `copyToClipboard`, `escapeHtml`, `isObject`, `getInObject`, `isDefinitionVisibilityHidden`, `IDefinitionVisibility`, `resolveDefinitionVisibility`, `resolveFormLayoutGap`, `ThemeOverride`, `mergeTheme` and defines `getWindow` itself; `src/lib/utils/constants.ts` exports `ComponentKeys`, `CrudOperationRoles`, `FormLayoutGaps`, `FORM_LAYOUT_GAP`, `InputComponentErrors`, `DCF_LANG_STORAGE_KEY`; `src/lib/utils/window.ts` is deleted and its importers use `utils/helpers.ts` | Keeping `window.ts` or scattering constants in services/i18n keeps two sources and blocks R03-R15 from importing one helper module |

- Nothing else in this change is hard to reverse

## Criteria

Test files are named in `checks.md`. All specs are Jest specs under `tests/unit/` unless named in a check.

### S1: encrypted storage and key providers (P1)

The storage module provides plaintext-compatible, opt-in encrypted storage and two key providers.

**Acceptance Criteria**

1. The storage module SHALL export `RgxStorage` with `initialize`, `get`, `set`, `remove`, `clear`, the three storage interfaces and the eight `DCF_*` constants with the literal values in door 4.
2. WHEN `RgxStorage.set` receives a string or a plain object with a secret or key provider configured THEN `RgxStorage.get` SHALL return the same value, and the driver SHALL hold ciphertext that does not contain the plaintext.
   - `"plain needle"` and `{ count: 4 }` round trip; the stored string differs from both.
3. IF no secret and no key provider are configured THEN `RgxStorage` SHALL store and read plain strings unchanged, and `get` SHALL return `null` for absent keys and non-string driver values.
4. WHEN a value was stored as plaintext before encryption was enabled THEN `RgxStorage.get` SHALL return the raw stored string.
5. IF a different passphrase is configured for existing ciphertext THEN `RgxStorage.get` SHALL return the raw ciphertext string instead of throwing.
6. WHEN the same driver and options are initialized twice THEN `RgxStorage.initialize` SHALL keep the persisted salt; WHEN `clear` fails at the backend THEN `clear` SHALL still reset the key provider.
7. IF WebCrypto or IndexedDB is unavailable THEN `RgxStorage` and `RgxIndexedDbKeyProvider` SHALL fail closed: `set` returns `false`, `get` returns `null` or the provider rejects, and the driver receives no write.
8. WHEN the same plaintext is encrypted twice THEN the stored ciphertexts SHALL differ, and a string larger than 32768 bytes SHALL round trip through the chunked base64 conversion.
9. WHEN `initialize` receives both `secret` and `keyProvider` THEN `keyProvider` SHALL win; every backend write that does not throw SHALL make `set` return `true`, even when the backend returns a non-boolean value.
10. WHEN `RgxIndexedDbKeyProvider.getKey` runs concurrently across two providers THEN both SHALL resolve to one non-extractable AES-GCM 256 key stored in IndexedDB, and `reset` SHALL delete it so the next key differs.
11. WHEN `RgxPassphraseKeyProvider` derives a key THEN it SHALL use PBKDF2 SHA-256 with 100000 iterations and a 16-byte salt persisted under the SHA-256 hex of `__dcfGK`, reuse it across instances, and `reset` SHALL remove the salt.
12. IF the salt cannot be persisted THEN `RgxPassphraseKeyProvider.getKey` SHALL reject.
13. WHEN the default driver is used THEN `RgxStorage` SHALL resolve `globalThis.localStorage` on each operation and contain SSR, denied-property, quota and backend errors, returning `false` or `null` without throwing.

### S2: media service (P1)

The media service is a store for color scheme and size, follows the dark-mode opt-in contract, persists the scheme and sanitizes SVG.

**Acceptance Criteria**

14. The media module SHALL export `RgxMediaService` with the methods in door 2, and `getSnapshot` SHALL return the same object until `colorScheme` or `size` changes.
15. IF `RgxMediaService.allowDarkMode()` was not called THEN the service SHALL resolve `light` even when `prefers-color-scheme` matches dark, and SHALL NOT subscribe to system preference changes.
16. WHEN a stored `dcf-color-scheme` value exists OR `initTheme(defaultScheme)` receives a scheme THEN the service SHALL apply that scheme and toggle `dcf-palette-dark` on `document.documentElement` even without the opt-in; `initTheme` SHALL add `has-dark-mode`.
17. WHEN `RgxMediaService.allowDarkMode()` was called and no preference is stored THEN the service SHALL follow `prefers-color-scheme`; a system change SHALL apply only while no stored preference exists.
18. WHEN `setColorScheme` or `toggleDarkMode` runs THEN the service SHALL persist `dcf-color-scheme` through `RgxStorage` in call order, and `setColorScheme('system')` SHALL remove the stored key and resume the system scheme.
19. WHILE a stored preference read is pending, WHEN the user calls `setColorScheme` THEN the explicit choice SHALL win and the late stored value SHALL NOT overwrite it.
20. WHEN a user `setColorScheme` runs with `document.startViewTransition` and motion not reduced THEN the class and snapshot SHALL change together inside the transition while `data-dcf-palette-transition` is set; without the API or with reduced motion they SHALL change at once; `initTheme` and system changes SHALL NOT fade; a second toggle SHALL skip the running transition and keep the last choice.
21. WHEN `loadSvg` receives raw `<svg` markup or fetches a path THEN it SHALL sanitize with the allowlist (drop `script`, `style`, `foreignObject`, SMIL elements, `on*` and non-`#` `href`/`xlink:href`), reject backslash and `//` paths without fetching, preserve benign sprite shapes, and return `""` and leave the target empty for unparseable input.
22. WHEN `subscribe` is used by `useSyncExternalStore` THEN the snapshot SHALL expose `{ colorScheme, isDark, size: { width, height } }` updated from `window.innerWidth`/`innerHeight` on resize, and `dispose` SHALL remove resize and media listeners.

### S3: menu and router services (P1)

The menu and router services replace Angular Router, NavController and Title with the browser surface.

**Acceptance Criteria**

23. The menu service SHALL export `RgxMenuService` with the methods in door 3; `toggle()` without an id SHALL toggle the sole registered menu, no-op with zero or several registrations and no-op on an unknown id.
24. WHEN `setRouteSnapshot` receives a route branch THEN `visible` and `headerVisible` SHALL take the deepest defined boolean `data.showMenu` and `data.showHeader` and default to `true`; `operation` and `modelId` SHALL take `params` first then `data`, lower-case a valid CRUD operation and clear an unknown operation to `''`.
25. WHEN menu state is persisted THEN `dcf-menu-state` SHALL store `{ collapsed, fixed }` through `RgxStorage`; stored values that are missing, invalid JSON, non-boolean or `collapsed && fixed` SHALL resolve to `false`/`false`; `setMenuState` transient writes SHALL NOT persist.
26. WHILE the viewport is below `(min-width: 1200px)` THEN `applyChosenMenuState` SHALL return `null` without changing state; WHEN a user choice races an in-flight storage read THEN the user choice SHALL win; `register` SHALL re-apply a remembered choice after a microtask.
27. WHEN `setPageTitle(page)` runs THEN `document.title` SHALL be `"<app> - <page>"` from `window.ENV.app`, `<page>` when the app name is empty, `<app>` when the page is blank, and `""` when both are blank.
28. The router service SHALL export `RgxRouterService` implementing `parseAllQueryParams`, `hasQueryParam`, `getQueryParam`, `getQueryParamValue`, `getLastUrlSegment`, `getCurrentUrl`, `getPreviousUrl`, `backToLastPage` and `navigate` without Angular imports, reading the current URL from `window.location`.
29. WHEN the query helpers run THEN `parseAllQueryParams()` SHALL return every query key, a string SHALL wrap one entry, a missing explicit key SHALL yield `{ key: null }`, `getQueryParamValue` SHALL map absent to `undefined`, and `getCurrentUrl` SHALL strip one leading `/` with pathname fallback; `getLastUrlSegment` SHALL return the last path segment.
30. WHEN `navigate(page, direction, options)` runs THEN it SHALL push state for default/`FORWARD`, replace state for `ROOT`, call `history.back()` for `BACK`, dispatch `popstate`, resolve `true`, and resolve `false` when no History API exists; `backToLastPage` SHALL dispatch `BackButtonClickEvent` and call `history.back()`; `getPreviousUrl` SHALL return `undefined` before navigation and the previous URL after navigation.

### S4: translation, catalogs and i18n provider (P1)

The translation stack matches the for-angular catalogs and merge/interpolation contract through React stores and fetch.

**Acceptance Criteria**

31. The catalogs `src/lib/i18n/data/en.json` and `src/lib/i18n/data/pt.json` SHALL be byte-for-byte equal to for-angular's catalogs at `dade7939` (3085 lines each) and SHALL define `errors.type` with matching error key sets.
32. The loader module SHALL export `I18nLoader` with `enabled`, `cache`, `getTranslation(lang)`, `recursiveMerge`, `getLocaleContext`, `getLocaleContextByKey` and `provideI18nLoader`; `recursiveMerge` SHALL deep-merge plain objects and replace arrays, falsy values and scalars wholesale.
33. WHEN `I18nLoader.getTranslation(lang)` runs THEN it SHALL fetch every configured resource path, ignore a failing resource as `{}`, merge the library catalog first and resources in order into fresh objects, store the result at `cache[lang]`, and leave the library catalog free of overrides on later loads.
34. WHEN `versionedSuffix` is true THEN the resource URL SHALL end with `?version=<year><month><day>` from the current date; WHEN `I18nLoader.enabled` is false THEN the library catalog SHALL be excluded.
35. The translate service SHALL export `RgxTranslateService` with the methods in door 5, resolve keys through `lang`, then `fallbackLang`, then `en`, return the key for a missing key, normalize a string parameter to `{ "0": value }`, interpolate with `sf`, and strip the literal `undefined`.
36. WHEN `use`, `setFallbackLang` or `setCache` changes state THEN `getSnapshot()` SHALL increase once and each subscriber SHALL be notified once.
37. The `RgxI18nProvider` SHALL read `dcf-lang` through `RgxStorage` before selecting a language, load only the stored language when present and its `lang` prop otherwise, set `I18nLoader.enabled`, fallback language and cache, expose `useI18nLoaded()`, and keep the stored language selected when its catalog load fails.
38. The `translateFallback(key, fallback, translate?)` function SHALL return `translate.instant(key)` when it differs from `key`, return `fallback` for an empty key, a missing translation or no supplied service, and SHALL NOT call the service for an undefined key.
39. The `getComponentFinalTitle(title, locale, translatable, translateService)` function SHALL use `ComponentKeys.title` for an empty title, prefix a bare title with `${locale}.` only when a locale is present and the title has no `.`, return the translated `phrase` or the original title, and skip translation when `translatable` is false.
40. WHEN `getLocaleContext(clazz, suffix)` runs THEN it SHALL resolve through `getLocaleFromClassName`; WHEN `getLocaleContextByKey(locale, phrase)` runs THEN it SHALL return the phrase untouched when empty, without a locale or already containing `${locale}.`, otherwise join words with `.` after `${locale}.`.
41. WHEN `provideI18nLoader(resources, versionedSuffix)` receives a single resource descriptor or a list THEN it SHALL return `{ resources: [...], versionedSuffix }` with the descriptor wrapped in an array.

### S5: sanitizing pipes and shared helpers (P1)

Every HTML sink is sanitized, the pipes keep their signatures, and the shared helper surface reaches for-angular parity.

**Acceptance Criteria**

42. The `safeHtml(value)` function SHALL return `{ __html: sanitizeHtmlContent(value) }`, and `DecafSafeHtml` SHALL render that sanitized value on the element named by `as` (default `span`) with `className`.
43. The `sanitizeHtmlContent(value)` function SHALL remove blocked elements (`script`, `style`, `iframe`, `object`, `embed`, `form`, SMIL elements), namespaced tags, every `on*` attribute, `srcdoc`, `formaction`, unsafe `style` values and unsafe URL attributes while preserving benign markup, and SHALL use its conservative regex fallback when `document` is undefined.
44. The `safeHref(value)` function SHALL accept `http:`, `https:` and scheme-less relative or fragment URLs and reject `javascript:`, `vbscript:`, `data:` and control characters; `safeImageSrc(value)` SHALL additionally accept `data:image/*`.
45. The `translate(value, ...args)` function SHALL return the value for empty input or disabled `I18nLoader` and otherwise translate through the active service; `useTranslate` SHALL re-render on language changes, and `useTranslated` SHALL delegate to it.
46. The `truncate(value, limit, trail)` function SHALL strip HTML tags, trim, truncate to `limit` and append `trail` only when longer, and return `""` for null, undefined or empty input.
47. The helpers module SHALL export `isFormOperation`, `getComponentFinalTitle`, `sanitizeHtml`, `mapperProperty`, `itemMapper`, `dataMapper`, `resolveAcceptAttribute`, `validateFileConstraints`, `copyToClipboard`, `escapeHtml`, `isObject`, `getInObject`, `isDefinitionVisibilityHidden`, `resolveDefinitionVisibility`, `resolveFormLayoutGap`, `mergeTheme` and `getWindow`.
48. WHEN `mapperProperty` or `itemMapper` receives string and object mapper entries THEN object entries SHALL resolve through `property ?? key`, nullish entries SHALL pass through unchanged, dotted paths SHALL be walked, and null or undefined mapped values SHALL fall back to the source property.
49. WHEN `validateFileConstraints(file, accept, maxFileSize)` runs THEN it SHALL accept `*`, `mime/*`, exact mime types and extensions, return `InputComponentErrors.notAllowed` for a mismatch, `InputComponentErrors.maxSize` above `maxFileSize`, and `true` when both pass.
50. WHEN `resolveFormLayoutGap(value)` runs THEN it SHALL keep every `FormLayoutGaps` value, map `LayoutGridGaps.collapse` to `none`, `LayoutGridGaps.none` to `default`, and any unset or unknown value to `medium`.
51. WHEN `mergeTheme(base, override)` runs THEN it SHALL return a new object, merge plain nested objects one level, keep base keys absent or `undefined` in `override`, replace non-plain values, and mutate neither argument.
52. WHEN `escapeHtml(value)` runs THEN it SHALL replace `&`, `<`, `>`, `"` and `'` with `&amp;`, `&lt;`, `&gt;`, `&quot;` and `&#39;`; `isObject` SHALL return `false` for null and primitives; `getInObject` SHALL return a property unchanged for an object and `undefined` for non-objects.
53. WHEN `resolveDefinitionVisibility(definition, context)` runs THEN `shouldSkip` SHALL be `true` for `renderSatisfied: false` or hidden without `includeHidden`, `shouldRenderHidden` SHALL be `true` for hidden with `includeHidden`, and both flags SHALL inherit from the context.
54. WHEN `getWindow` is imported THEN `src/lib/utils/window.ts` SHALL NOT exist, the two legacy importers (`for-react-common.ts`, `src/agent/react/useAgentChat.ts`) SHALL import from `utils/helpers.ts`, `getLocaleFromClassName` SHALL return a dotted name unchanged, and `formatDate` SHALL return `""` for an invalid `Date` instance.
55. WHEN `copyToClipboard(data)` runs with `navigator.clipboard` in a secure context THEN it SHALL call `writeText(data)`; when the API is absent or `writeText` rejects it SHALL fall back to a hidden textarea with `document.execCommand('copy')` and resolve without throwing.

### S6: base hook, services context and compatibility (P1)

`useRgxBase` wraps the services for component rows, and existing applications keep working.

**Acceptance Criteria**

56. The `RgxServicesProvider` SHALL accept optional `translateService`, `routerService`, `mediaService` and `menuService`, default each to its singleton, and `useRgxServices`, `useRgxMediaService`, `useRgxMenuService`, `useRgxTranslateService` and `useRgxRouterService` SHALL return the provided instances.
57. The `useRgxBase(options?)` hook SHALL return the `IRgxBase` shape in door 1, resolve `locale` from explicit `locale` then `getLocaleContext(name)`, reflect the media snapshot in `isDarkMode` and `colorScheme` when `enableDarkMode !== false` (otherwise `false` and `light`), and re-render on media, menu and translation changes.
58. WHEN `useRgxBase` computes `isAllowed` or `withoutBlocked` THEN `isOperationAllowed` rules SHALL apply: the operation is listed, the current operation is not `create`, and the operation differs from the current one case-insensitively; `withoutBlocked` SHALL preserve order and ignore unknown blocked names.
59. WHEN `findElement`, `findComponent` or `changeOperation` are called on the hook result THEN `findElement`/`findComponent` SHALL delegate to `node.findElement`/`node.findComponent` and return `undefined` without a node, and `changeOperation(operation, id?)` SHALL navigate to `/<route>/<operation>/` with the id appended except for `create` and fall back to `modelId` from the options.
60. WHEN `useRgxBase` runs outside `RgxServicesProvider` THEN it SHALL use the default service singletons and SHALL render on the server where `window` and `document` are undefined.
61. The five security specs `tests/unit/security-f2-html-sinks.spec.tsx`, `tests/unit/security-f3-url-allowlist.spec.tsx`, `tests/unit/barcode-sink-gate.spec.tsx`, `tests/integration/fa1-empty-state-xss.spec.tsx` and `tests/integration/fa2-svg-sanitizer.spec.tsx` SHALL pass unchanged.
62. The existing specs `tests/unit/services.spec.ts`, `tests/unit/utils.spec.tsx`, `tests/unit/components-behavior.spec.tsx` and `tests/unit/surface.spec.ts` SHALL pass, and the package root SHALL export `RgxStorage`, `RgxIndexedDbKeyProvider`, `RgxPassphraseKeyProvider`, `RgxMenuService`, `useRgxBase`, `useRgxMediaService`, `useRgxMenuService`, `translateFallback`, `recursiveMerge` and `sanitizeHtmlContent`.
63. The gates `npm run lint`, `npx tsc --noEmit -p tsconfig.json`, `npm run test:all`, `npm run build:prod && npm run test:lib`, `npm run test:circular` and `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` SHALL exit 0.

## Out of scope

| Excluded | Why |
| --- | --- |
| `observePageScroll` on `RgxMediaService` | It reads Ionic's `ion-router-outlet` and `ion-content` scroll element; Ionic arrives in R05 and the shell in R15. Resize is in the snapshot now |
| Wiring `provideDecafDarkMode` to `RgxMediaService.allowDarkMode()` and `provideDecafI18nConfig` provider tokens | Angular DI providers; React equivalents are `RgxI18nProvider` and `RgxServicesProvider`, and `src/lib/engine/providers.tsx` is owned by R04/R05 |
| `resolveEventHandlers` from for-angular `directives/base/helpers.ts` | R01 `callback-registry` is the single handler/event resolver; porting a second resolver duplicates the rule |
| `I18nParser`, `TranslateLoader`, `I18nLoaderFactory` and `@ngx-translate` | Angular-only interfaces; interpolation lives in `RgxTranslateService` with `sf` |
| Menu component, shell, page and route wiring that call `setRouteSnapshot` | R15 (`routes-page-shell`) owns the components and route integration |
| `src/diagrams/**` and existing `Rgx*Directive` classes | Graph editor out of the program (AD-010); old directives are removed in R16 |

## Assumptions

| Assumption | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| React reactive shape for services | `subscribe`/`getSnapshot` stores with cached snapshots consumed by `useSyncExternalStore` | POLICY E7 requires cached immutable snapshots for `useSyncExternalStore`; E13 supplies services through `RgxServicesProvider` | n |
| New class names | `RgxStorage`, `RgxMenuService`, `RgxIndexedDbKeyProvider`, `RgxPassphraseKeyProvider` | Existing service names stay; AD-005 uses the `Rgx` prefix for non-component classes; AD-015 applies to component classes only | n |
| Route data input for the menu service | `setRouteSnapshot(snapshot)` fed by the later shell/routes instead of importing Angular Router or React Router now | React Router is not a library peer until R05 and the shell arrives in R15; keeping the service dependency-free avoids adding a dependency before R05 | n |
| Catalog file format | copy `en.json` and `pt.json` as JSON and import them through `resolveJsonModule` | Same files as for-angular `dade7939`; tsconfig already sets `resolveJsonModule` and Vite/Jest handle JSON | n |
| `safeHtml` name and sanitization | keep `safeHtml`/`DecafSafeHtml` names and sanitize every value | POLICY S1 forbids the for-angular sanitizer bypass; version 0.0.1, no external consumer relies on the bypass | n |
| Storage crypto test setup | tests stub `globalThis.crypto` with Node `webcrypto` and use in-memory drivers/factories like the for-angular specs | Jest runs in jsdom without IndexedDB; no dependency is added or upgraded | n |
| Helper extras not in for-angular | keep `parseToValidDate` and `getInjectablesRegistry` unchanged; keep `isDevelopmentMode` React `process.env` check | Not part of the for-angular helper contract; removing them breaks existing named exports; Angular `isDevMode` is unavailable | n |
| `sanitizeHtml` location | move from `src/lib/pipes/truncate.ts` to `src/lib/utils/helpers.ts` and update its spec import | One public export name; `helpers.ts` is the for-angular home | n |
| Existing media callback methods | remove `onResize`, `onColorSchemeChange` and `toggleDarkPalette`; replace their tests with the store-snapshot contract in the same commit | E7 store replaces callback lists; only `RgxSvgDirective` consumes the service today (`loadSvg`) | n |

**Open questions:** none - the row follows the approved program decisions and the for-angular contract.

## Skills

- Repository-local skills: none exist yet (`workdocs/ai/skills/` does not exist; R06 creates `decaf-react-component`).
- Implementer and reviewer: `spec-lean` (plan, checks, build, verification gates), `typescript` (store snapshots,
  key-provider and public API types), `context7-mcp` (React 19, React Router and WebCrypto/IndexedDB facts),
  `security-check` (HTML, SVG and URL sinks, storage encryption and key material; the row named in POLICY.md),
  for-angular `decaf-angular-renderer` (engine and decorator contract reference), for-angular `decaf-angular-testing`
  (what each ported spec must cover). Reviewer also: `code-reviewer`.
- Reference only: `vitest` (React testing patterns; Jest stays the runner). Not applicable: `frontend-design`,
  `accessibility-audit`, `playwright-cli`, `playwright-tests` and the Angular component/styling skills, because this
  row adds no screen or component; `decaf-code-smells` applies only when reviewing the rewritten helper/service code.

## Sources

- [POLICY.md](../for-react-new-pattern-program/POLICY.md) - program rules, especially E7, E13, E16, S1, S2, W3, W5
- [STATE.md](../../STATE.md) - AD-005 and AD-015 naming and the owner approval of remaining rows
- for-angular `dade7939`: `src/lib/services/**`, `src/lib/i18n/**`, `src/lib/pipes/**`, `src/lib/storage/**`, `src/lib/shared/helpers.ts`, `src/lib/directives/base/{base.directive,helpers}.ts` and their `*.spec.ts` - behaviour contract
- `workdocs/ai/specs/features/react-engine-core/` - R01 plan, checks and implementation style
- `/home/demerson/development/pdm/decaf/decaf-ts/for-angular/workdocs/ai/project/instructions.md` - component, helper and storage decisions
