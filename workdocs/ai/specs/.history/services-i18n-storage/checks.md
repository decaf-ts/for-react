# Services, i18n and storage checks

Build: `npm run lint`; `npx tsc --noEmit -p tsconfig.json`; `npm run build:prod`; `npm run test:lib`
Run storage: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/storage`
Run media: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/services/media.spec.ts`
Run menu: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/services/menu.spec.ts`
Run router: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/services/router.spec.ts`
Run i18n: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/i18n`
Run pipes: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/pipes`
Run helpers: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/utils/helpers.spec.ts`
Run hooks: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/hooks`
Run context: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/services/context.spec.tsx tests/unit/services/exports.spec.ts`
Run legacy: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/services.spec.ts tests/unit/utils.spec.tsx tests/unit/components-behavior.spec.tsx tests/unit/surface.spec.ts`
Run security: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/security-f2-html-sinks.spec.tsx tests/unit/security-f3-url-allowlist.spec.tsx tests/unit/barcode-sink-gate.spec.tsx tests/integration/fa1-empty-state-xss.spec.tsx tests/integration/fa2-svg-sanitizer.spec.tsx`
Run circular: `npm run test:circular`
Run program: `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`
Run full: `npm run test:all`
Run catalog: `cmp src/lib/i18n/data/en.json ../for-angular/src/lib/i18n/data/en.json && cmp src/lib/i18n/data/pt.json ../for-angular/src/lib/i18n/data/pt.json && echo "catalogs match"`
Plan: `workdocs/ai/specs/features/services-i18n-storage/plan.md`

118 checks in 6 slices · 7 one-way doors · 0 open, of which 0 block

Specs live beside their layers: `tests/unit/storage/`, `tests/unit/services/` (media, menu, router, context, exports),
`tests/unit/i18n/`, `tests/unit/pipes/`, `tests/unit/utils/helpers.spec.ts` and `tests/unit/hooks/useRgxBase.spec.tsx`.
The existing `tests/unit/services.spec.ts` and `tests/unit/utils.spec.tsx` are rewritten in the same commit only where their
old media/i18n/sanitize assertions no longer describe the contract; their SessionRamAdapter, RgxRepositoryDirective,
spinner/toast, structured-output and helper assertions stay. The five security specs stay byte for byte.

## Checks

### S1 - encrypted storage and key providers

**C1** - The storage module exports RgxStorage, both key providers, the three interfaces and the eight DCF_* constants with the literal values in door 4 (AC 1)
Proof: run storage | ✓ exports the storage api and constants

**C2** - A string and a JSON object round trip with a secret configured, and the driver holds ciphertext that does not contain the plaintext (AC 2)
Proof: run storage | ✓ round trips secret shortcut strings and json with ciphertext stored in the driver

**C3** - Encrypting the same plaintext twice produces different ciphertexts because each encryption uses a fresh IV (AC 8)
Proof: run storage | ✓ uses a fresh iv for each encryption of the same value

**C4** - A value stored as plaintext before encryption is enabled is still returned as stored (AC 4)
Proof: run storage | ✓ keeps legacy plaintext readable when encryption is enabled later

**C5** - Without encryption strings are stored unchanged and get returns null for missing keys and non-string driver values (AC 3)
Proof: run storage | ✓ stores plain strings by default
Proof: run storage | ✓ returns null for missing or non-string values

**C6** - Configuring another passphrase makes get return the raw ciphertext string (AC 5)
Proof: run storage | ✓ returns ciphertext when a different passphrase is configured

**C7** - Re-initializing with the same driver and options keeps the persisted passphrase salt (AC 6)
Proof: run storage | ✓ retains the passphrase salt when initialized again with the same configuration

**C8** - An explicit key provider wins over a secret (AC 9)
Proof: run storage | ✓ gives an explicit key provider precedence over the secret

**C9** - Backend read values are normalized and every non-throwing write returns true (AC 9)
Proof: run storage | ✓ normalizes backend read values and counts every non-throwing write as successful

**C10** - Serialization and backend errors are contained, and clear resets the key provider even when the backend clear throws (AC 6, AC 13)
Proof: run storage | ✓ contains serialization and backend errors and resets providers even after clear failure

**C11** - With WebCrypto unavailable storage fails closed and the driver receives no write (AC 7)
Proof: run storage | ✓ fails closed when webcrypto is unavailable

**C12** - With IndexedDB unavailable the explicit key provider fails closed and the driver receives no write (AC 7)
Proof: run storage | ✓ fails closed when indexeddb is unavailable and leaves the driver untouched

**C13** - A string larger than the base64 chunk size round trips (AC 8)
Proof: run storage | ✓ round trips a large string

**C14** - The browser default driver reads, writes, removes and clears lazy localStorage (AC 13)
Proof: run storage | ✓ reads writes removes and clears lazy local storage

**C15** - The browser default driver resolves localStorage again on each call (AC 13)
Proof: run storage | ✓ resolves storage again for each call

**C16** - SSR, denied property access, quota and operation errors are contained as false or null (AC 13)
Proof: run storage | ✓ contains ssr denied property access quota and operation errors

**C17** - RgxIndexedDbKeyProvider creates one non-extractable AES-GCM 256 key and reuses the stored CryptoKey across providers (AC 10)
Proof: run storage | ✓ creates one non-extractable key and reuses the stored cryptokey object across providers

**C18** - Concurrent first getKey calls on one provider memoize into one key creation (AC 10)
Proof: run storage | ✓ memoizes concurrent first calls into one key creation

**C19** - Concurrent providers choose one transaction winner (AC 10)
Proof: run storage | ✓ chooses the transaction winner across concurrent provider instances

**C20** - reset deletes the persisted key material so the next key differs (AC 10)
Proof: run storage | ✓ deletes persisted key material on reset so the next key is new

**C21** - RgxIndexedDbKeyProvider rejects when IndexedDB is unavailable (AC 7)
Proof: run storage | ✓ rejects if indexeddb is unavailable

**C22** - RgxIndexedDbKeyProvider rejects when WebCrypto is unavailable (AC 7)
Proof: run storage | ✓ rejects if webcrypto is unavailable

**C23** - RgxPassphraseKeyProvider persists and reuses its salt across instances under the SHA-256 hex of `__dcfGK` (AC 11)
Proof: run storage | ✓ persists and reuses its salt across provider instances

**C24** - RgxPassphraseKeyProvider memoizes concurrent derivation and reset removes the persisted salt (AC 11)
Proof: run storage | ✓ memoizes concurrent derivation and resets the persisted salt

**C25** - RgxPassphraseKeyProvider rejects when the salt cannot be persisted (AC 12)
Proof: run storage | ✓ rejects when the salt cannot be persisted

### S2 - media service

**C26** - RgxMediaService exposes the door 2 methods, returns a cached snapshot until scheme or size changes, and applyDarkModeClass toggles `dcf-palette-dark` (AC 14)
Proof: run media | ✓ keeps a cached snapshot until a color scheme or resize value changes
Proof: run media | ✓ toggles the dark palette class directly

**C27** - Without allowDarkMode the service resolves light even when the system prefers dark and never subscribes to system changes (AC 15)
Proof: run media | ✓ resolves to light and never follows prefers-color-scheme

**C28** - A stored preference applies without the opt-in gate (AC 16)
Proof: run media | ✓ stored preference still applies
Proof: run media | ✓ resolves the stored color scheme when it is valid

**C29** - initTheme applies an explicit default scheme without the opt-in (AC 16)
Proof: run media | ✓ init theme explicit default still applies without the opt-in

**C30** - toggleDarkMode inverts the light base scheme and persists the scheme (AC 16, AC 18)
Proof: run media | ✓ toggle dark mode works from the light base and persists

**C31** - With allowDarkMode and no stored preference the service follows prefers-color-scheme (AC 17)
Proof: run media | ✓ follows the system preference when nothing is stored

**C32** - A system preference change applies only while no stored preference exists (AC 17)
Proof: run media | ✓ reacts to system preference change only if no storage preference is set

**C33** - toggleDarkMode persists the preference through RgxStorage (AC 18)
Proof: run media | ✓ toggles dark mode and persists preference to storage

**C34** - setColorScheme('system') removes the stored key and resumes the system scheme (AC 18)
Proof: run media | ✓ clears stored preference when setting color scheme to system

**C35** - initTheme applies the default scheme and adds the `has-dark-mode` marker (AC 16)
Proof: run media | ✓ init theme applies the default scheme when provided

**C36** - An explicit theme set while the stored preference read is pending is not overwritten (AC 19)
Proof: run media | ✓ does not overwrite an explicit theme while stored preference is still loading

**C37** - Rapid theme changes are persisted in call order while each choice is applied immediately (AC 18)
Proof: run media | ✓ persists rapid theme changes in order while applying each choice immediately

**C38** - The latest system event wins when preference reads resolve out of order (AC 17, AC 19)
Proof: run media | ✓ keeps the latest system event when preference reads resolve out of order

**C39** - A user setColorScheme changes class and snapshot together inside a view transition with `data-dcf-palette-transition` set (AC 20)
Proof: run media | ✓ changes class and snapshot together inside the transition

**C40** - Without startViewTransition or with reduced motion, setColorScheme changes class and snapshot at once (AC 20)
Proof: run media | ✓ changes at once without the api and with reduced motion

**C41** - initTheme and system preference changes do not fade (AC 20)
Proof: run media | ✓ does not fade on first load or when the system preference changes

**C42** - Quick toggles skip the running transition and the last choice wins (AC 20)
Proof: run media | ✓ survives quick toggles the running transition is skipped and the last choice wins

**C43** - loadSvg keeps only internal `#` href and xlink:href references (AC 21)
Proof: run media | ✓ keeps only internal href and xlink references

**C44** - loadSvg rejects network-path and backslash paths without fetching while allowing supported paths (AC 21)
Proof: run media | ✓ rejects network-path and backslash paths without fetching while allowing supported paths

**C45** - loadSvg sanitizes direct SVG markup and injects it without fetching (AC 21)
Proof: run media | ✓ sanitizes and returns direct svg markup without http request

**C46** - loadSvg removes hostile SVG members on the raw-markup and fetched branches (AC 21)
Proof: run media | ✓ svg hostile members removed raw-markup and fetched branches table-driven

**C47** - loadSvg removes scheme-obfuscation vectors from href and xlink:href (AC 21)
Proof: run media | ✓ svg scheme obfuscation vectors removed from href and xlink:href

**C48** - loadSvg preserves a benign SVG sprite element for element (AC 21)
Proof: run media | ✓ svg sprite shape preserved element-for-element

**C49** - Unparseable SVG leaves the target empty and does not throw (AC 21)
Proof: run media | ✓ svg unparseable leaves target empty and does not throw

**C50** - Resize updates the snapshot size from window.innerWidth and window.innerHeight, and dispose removes listeners (AC 22)
Proof: run media | ✓ updates the size snapshot on resize and removes listeners on dispose

### S3 - menu and router services

**C51** - toggle with no id toggles the sole registered menu, no-ops with zero or several registrations and no-ops on an unknown id (AC 23)
Proof: run menu | ✓ toggles the sole registered menu when no id is given and no-ops on unknown ids

**C52** - visible defaults to true and the deepest defined showMenu wins (AC 24)
Proof: run menu | ✓ defaults to true when no route data defines showMenu
Proof: run menu | ✓ resolves the deepest defined showMenu on the active branch
Proof: run menu | ✓ inherits a parent-only showMenu value on child routes

**C53** - headerVisible defaults to true and the deepest defined showHeader wins (AC 24)
Proof: run menu | ✓ resolves showHeader with a true default, deepest route precedence and inheritance

**C54** - operation and modelId read params before data, normalize a valid CRUD operation and clear an unknown operation to empty (AC 24)
Proof: run menu | ✓ reads the :operation and :modelId route params and clears them on navigation back
Proof: run menu | ✓ reads a fixed route data operation and modelId and normalizes the operation casing
Proof: run menu | ✓ inherits a parent data operation and clears an unknown operation value
Proof: run menu | ✓ defaults to empty operation and modelId on a route without either

**C55** - The stored collapsed and fixed state is restored after reload without a write (AC 25)
Proof: run menu | ✓ restores the stored collapsed fixed state after reload

**C56** - Missing, invalid, non-boolean or incoherent stored values resolve to defaults false and false (AC 25)
Proof: run menu | ✓ keeps the default state for missing invalid or incoherent stored values

**C57** - Transient setMenuState writes do not persist over the saved choice (AC 25)
Proof: run menu | ✓ does not persist transient menu-state writes over the saved choice

**C58** - Below the desktop breakpoint applyChosenMenuState returns null and the restore is skipped (AC 26)
Proof: run menu | ✓ skips the restore below the breakpoint reset

**C59** - A user choice made while the storage read is in flight wins and persists (AC 26)
Proof: run menu | ✓ lets a click before the async read ends win over the stored value

**C60** - toggle persists the changed collapsed and fixed state (AC 23)
Proof: run menu | ✓ persists a header-toggle click when toggle changes the shared state

**C61** - A failing storage read and write leave the defaults and a local state change intact (AC 25)
Proof: run menu | ✓ keeps the default state with a failing storage read and write

**C62** - setPageTitle writes "App - Page" from window.ENV.app with page-only, app-only and empty fallbacks (AC 27)
Proof: run menu | ✓ formats the tab title as app name and page from the environment app key
Proof: run menu | ✓ uses the page title alone when the environment has no app name
Proof: run menu | ✓ falls back to the app name when the page title is empty
Proof: run menu | ✓ leaves the tab title empty when app and page are empty

**C63** - Query helpers cover all params, a single string, an explicit list with nulls, hasQueryParam, getQueryParam and getQueryParamValue (AC 28, AC 29)
Proof: run router | ✓ parses every query param when called without arguments
Proof: run router | ✓ wraps a single string param into a one-element list
Proof: run router | ✓ parses an explicit list of params with null for the missing ones
Proof: run router | ✓ hasQueryParam reflects the current url
Proof: run router | ✓ getQueryParam and getQueryParamValue read a single param

**C64** - URL helpers return the last segment, strip the leading slash with pathname fallback, and return undefined before and the previous URL after navigation (AC 29, AC 30)
Proof: run router | ✓ getLastUrlSegment returns the last path segment
Proof: run router | ✓ getCurrentUrl strips the leading slash from the pathname
Proof: run router | ✓ getPreviousUrl returns undefined before any navigation and the previous url after it

**C65** - backToLastPage dispatches BackButtonClickEvent and calls history.back (AC 30)
Proof: run router | ✓ backToLastPage dispatches the back event and calls history back

**C66** - navigate pushes for default and FORWARD, replaces for ROOT, calls history.back for BACK, dispatches popstate, and resolves false without the History API (AC 30)
Proof: run router | ✓ navigate pushes for forward and default and replaces for root
Proof: run router | ✓ navigate calls history back for the back direction
Proof: run router | ✓ navigate resolves false when the history api is unavailable

### S4 - translation, catalogs and i18n provider

**C67** - The en and pt catalogs equal for-angular's files at `dade7939` and define errors.type with matching error key sets (AC 31)
Proof: run catalog | catalogs match
Proof: run i18n | ✓ defines errors.type in en and pt with matching error key sets

**C68** - I18nLoader fetches every configured path before merging results (AC 32, AC 33)
Proof: run i18n | ✓ resolves every configured translation path before merging results

**C69** - Each merged language result is stored in I18nLoader.cache (AC 33)
Proof: run i18n | ✓ stores each merged language result in static cache

**C70** - Disabling I18nLoader excludes the library catalog (AC 34)
Proof: run i18n | ✓ excludes library translations when the loader is disabled

**C71** - versionedSuffix appends `?version=<year><month><day>` to each resource suffix (AC 34)
Proof: run i18n | ✓ appends a date version to configured resource suffixes

**C72** - A resource key overlapping the library catalog deep-merges at that key (AC 33)
Proof: run i18n | ✓ deep-merges a resource key that overlaps library translations

**C73** - App overrides deep-merge into library defaults at any depth (AC 33)
Proof: run i18n | ✓ deep-merges app overrides into library defaults at any depth

**C74** - Multiple app resources deep-merge into each other without clobbering top-level keys (AC 33)
Proof: run i18n | ✓ deep-merges multiple app resources into each other instead of clobbering top-level keys

**C75** - A non-plain app value replaces a library section wholesale (AC 33)
Proof: run i18n | ✓ replaces a library section wholesale when the app value is not a plain object

**C76** - Falsy and array app values stay as values and are not coerced (AC 33)
Proof: run i18n | ✓ keeps falsy and array app values instead of coercing them to objects

**C77** - App overrides do not leak into the shared library catalog across loads (AC 33)
Proof: run i18n | ✓ does not leak app overrides into the shared library catalog across loads

**C78** - A failing resource contributes nothing without failing the rest of the catalog (AC 33)
Proof: run i18n | ✓ ignores a failing translation resource without failing the rest of the catalog

**C79** - recursiveMerge deep-merges only plain objects and replaces arrays, falsy values and scalars wholesale (AC 32)
Proof: run i18n | ✓ merges only plain objects recursively and replaces arrays and scalars

**C80** - RgxTranslateService resolves instant, translate, phrase and get through the loader cache with interpolation and returns the key when missing (AC 35)
Proof: run i18n | ✓ resolves instant translate phrase and get with interpolation and key fallback

**C81** - A string parameter is normalized to `{ "0": value }` and the literal undefined is stripped after interpolation (AC 35)
Proof: run i18n | ✓ normalizes a string parameter and strips the literal undefined

**C82** - use, setFallbackLang and setCache bump getSnapshot once and notify each subscriber once (AC 36)
Proof: run i18n | ✓ bumps the snapshot and notifies each subscriber once per change

**C83** - Lookups fall through lang then fallbackLang then en, and getOnCache returns the active language cache (AC 35)
Proof: run i18n | ✓ resolves a missing key through the fallback language and english and reads the language cache

**C84** - RgxI18nProvider reads dcf-lang and loads only the stored language without selecting the default first (AC 37)
Proof: run i18n | ✓ waits for the stored language before loading without selecting the default first

**C85** - RgxI18nProvider keeps the stored language selected and exposes loaded when its catalog fails (AC 37)
Proof: run i18n | ✓ keeps the stored language selected when its catalog fails

**C86** - RgxI18nProvider uses its configured language when storage is missing or unavailable and exposes the loaded flag (AC 37)
Proof: run i18n | ✓ uses the configured language when storage is missing or unavailable

**C87** - translateFallback returns the translated value when it differs from the key and the fallback when translation is missing or no service is given (AC 38)
Proof: run i18n | ✓ resolves the key through the translate service and falls back when missing

**C88** - translateFallback returns the fallback for an undefined key without calling the service (AC 38)
Proof: run i18n | ✓ returns the fallback for an undefined key without consulting the service

**C89** - getComponentFinalTitle prefixes a bare title with the locale, leaves a dotted key alone, uses ComponentKeys.title for an empty title and skips translation when translatable is false (AC 39, AC 47)
Proof: run helpers | ✓ qualifies a bare title with the locale and keeps a full key
Proof: run helpers | ✓ uses the title component key for an empty title and skips translation when disabled

**C90** - getLocaleContext resolves through getLocaleFromClassName and getLocaleContextByKey preserves empty, locale-less and prefixed phrases (AC 40)
Proof: run helpers | ✓ getLocaleContext delegates and getLocaleContextByKey preserves phrases

**C91** - provideI18nLoader wraps a single descriptor and copies a list with versionedSuffix (AC 41)
Proof: run i18n | ✓ wraps a single resource config into an array and copies the list

### S5 - sanitizing pipes and shared helpers

**C92** - safeHtml sanitizes hostile markup and returns benign markup unchanged inside `{ __html }` (AC 42)
Proof: run pipes | ✓ safeHtml sanitizes hostile markup and keeps benign markup

**C93** - DecafSafeHtml renders the sanitized value on the element named by as with className (AC 42)
Proof: run pipes | ✓ renders sanitized markup on the configured element with className

**C94** - sanitizeHtmlContent removes blocked elements, SMIL elements, namespaced tags, on* attributes, srcdoc, formaction, unsafe style and unsafe URL attributes while keeping benign markup (AC 43)
Proof: run pipes | ✓ strips blocked elements and attributes while keeping benign markup

**C95** - sanitizeHtmlContent falls back to the conservative regex pass when document is undefined (AC 43)
Proof: run pipes | ✓ falls back to the regex pass without document

**C96** - safeHref allows http, https and scheme-less URLs and rejects javascript, vbscript, data and control characters; safeImageSrc also allows data:image (AC 44)
Proof: run pipes | ✓ safeHref and safeImageSrc enforce the url scheme allowlist

**C97** - translate returns empty input and disabled-loader values unchanged and delegates other calls with params (AC 45)
Proof: run pipes | ✓ translate returns raw values when empty or disabled and delegates with params

**C98** - useTranslate re-renders on language changes and useTranslated delegates to it (AC 45)
Proof: run pipes | ✓ re-renders on a language change and delegates useTranslated

**C99** - truncate strips tags, truncates only above the limit with the trail, and returns empty for null, undefined and empty input (AC 46)
Proof: run pipes | ✓ strips tags truncates above the limit and returns empty for empty input

**C100** - The helpers module exports every helper named in AC 47 (AC 47)
Proof: run helpers | ✓ exports the complete helper surface

**C101** - isFormOperation treats READ and DELETE as non-form operations, and sanitizeHtml strips tags from strings while returning non-strings unchanged (AC 47)
Proof: run helpers | ✓ classifies READ and DELETE as non-form operations
Proof: run helpers | ✓ sanitizeHtml strips tags and passes non-strings through

**C102** - mapperProperty and itemMapper resolve string and object entries, pass nullish entries through, walk dotted paths and fall back to the source property; dataMapper keeps values (AC 48)
Proof: run helpers | ✓ resolves string and object mapper entries
Proof: run helpers | ✓ maps object entries like their string entries and keeps nullish values

**C103** - validateFileConstraints accepts wildcard, mime wildcard, exact mime and extension entries, and returns notAllowed and maxSize as defined (AC 49)
Proof: run helpers | ✓ accepts matching types and rejects mismatched types and oversized files

**C104** - resolveFormLayoutGap keeps form gaps, maps grid collapse to none and grid none to default, and falls back to medium (AC 50)
Proof: run helpers | ✓ keeps form gaps and maps the grid vocabulary

**C105** - mergeTheme merges plain nested objects one level, keeps absent and undefined override keys and mutates neither argument (AC 51)
Proof: run helpers | ✓ merges one level without mutating either argument

**C106** - escapeHtml replaces the five HTML-significant characters, isObject rejects null and primitives, and getInObject reads object properties unchanged (AC 52)
Proof: run helpers | ✓ escapes markup characters and reads objects safely

**C107** - resolveDefinitionVisibility computes skip and hidden flags with inherited hidden and includeHidden (AC 53)
Proof: run helpers | ✓ resolves visibility with inherited hidden and includeHidden

**C108** - getWindow comes from the helpers module, src/lib/utils/window.ts is absent, both legacy importers point at helpers, getLocaleFromClassName keeps dotted names and formatDate returns an empty string for an invalid Date (AC 54)
Proof: run helpers | ✓ removes the window module and aligns getWindow getLocaleFromClassName and formatDate

**C109** - copyToClipboard calls navigator.clipboard.writeText and falls back to a hidden textarea with execCommand when the API fails or is absent (AC 55)
Proof: run helpers | ✓ copies through the clipboard api and falls back to a hidden textarea

### S6 - base hook, services context and compatibility

**C110** - RgxServicesProvider accepts and defaults translate, router, media and menu services, and the context hooks return the provided instances (AC 56)
Proof: run context | ✓ provides media and menu overrides and falls back to the default singletons

**C111** - useRgxBase returns the IRgxBase shape, resolves locale from options then name, reflects the media snapshot and re-renders on media, menu and translation changes (AC 57)
Proof: run hooks | ✓ returns the base shape resolves locale and tracks media menu and translation changes

**C112** - useRgxBase isAllowed and withoutBlocked apply isOperationAllowed and preserve order while ignoring unknown blocked names (AC 58)
Proof: run hooks | ✓ applies the operation permission rule and ignores unknown blocked operations

**C113** - useRgxBase findElement and findComponent delegate to the node and return undefined without one, and changeOperation builds the route path with the id rule (AC 59)
Proof: run hooks | ✓ delegates findElement and findComponent and builds the changeOperation path

**C114** - useRgxBase runs outside a provider with default singletons and renders on the server without window or document (AC 60)
Proof: run hooks | ✓ uses default services outside a provider and renders on the server

**C115** - The five security specs pass unchanged (AC 61)
Proof: run security | PASS tests/unit/security-f2-html-sinks.spec.tsx
Proof: run security | PASS tests/unit/security-f3-url-allowlist.spec.tsx
Proof: run security | PASS tests/unit/barcode-sink-gate.spec.tsx
Proof: run security | PASS tests/integration/fa1-empty-state-xss.spec.tsx
Proof: run security | PASS tests/integration/fa2-svg-sanitizer.spec.tsx

**C116** - The four existing compatibility specs pass (AC 62)
Proof: run legacy | PASS tests/unit/services.spec.ts
Proof: run legacy | PASS tests/unit/utils.spec.tsx
Proof: run legacy | PASS tests/unit/components-behavior.spec.tsx
Proof: run legacy | PASS tests/unit/surface.spec.ts

**C117** - The package root exports RgxStorage, both key providers, RgxMenuService, useRgxBase, useRgxMediaService, useRgxMenuService, translateFallback, recursiveMerge and sanitizeHtmlContent (AC 62)
Proof: run context | ✓ exports the r02 surface from the package root

**C118** - The gates lint, tsc, test:all, build:prod with test:lib, test:circular and check-program exit 0 (AC 63)
Proof: run circular | no circular dependency was found in your project
Proof: run program | ok: 34 rows, 357 for-angular sources, 25 contracts
Proof: run full | Tests: passed,

## Coverage

| Set (size) | Member -> proof | Unproven |
| --- | --- | --- |
| door 1, services and provider hooks (11) | `translate` C110 · `router` C110 · `media` C110 · `menu` C110 · `mediaService` C110 · `menuService` C110 · `useRgxMediaService` C110 · `useRgxMenuService` C110 · `useRgxBase` C111 · `IRgxBaseOptions` C111 · `IRgxBase` C111 | - |
| door 1, IRgxBase fields (14) | `node` C111 · `locale` C111 · `translate` C111 · `router` C111 · `media` C111 · `menu` C111 · `isDarkMode` C111 · `colorScheme` C111 · `translateKey` C111 · `isAllowed` C112 · `withoutBlocked` C112 · `findElement` C113 · `findComponent` C113 · `changeOperation` C113 | - |
| door 2, media service methods (13) | `subscribe` C26 · `getSnapshot` C26 · `getColorScheme` C27 · `isDark` C27 · `toggleDarkMode` C30 · `setColorScheme` C33 · `clearStoredColorScheme` C34 · `getStoredColorScheme` C28 · `getSystemColorScheme` C31 · `initTheme` C29 · `applyDarkModeClass` C26 · `loadSvg` C45 · `dispose` C50 | - |
| door 3, menu service methods (10) | `register` C51 · `unregister` C51 · `toggle` C51 · `setRouteSnapshot` C54 · `setPageTitle` C62 · `setMenuState` C57 · `persistMenuState` C59 · `applyChosenMenuState` C58 · `getSnapshot` C55 · `subscribe` C55 | - |
| door 4, storage API and format (9) | `RgxStorage` C1 · `IDcfStorageBackend` C1 · `IDcfKeyProvider` C1 · `IDcfStorageOptions` C1 · `RgxIndexedDbKeyProvider` C1 · `RgxPassphraseKeyProvider` C1 · eight DCF_* constants C1 · ciphertext format C2 · salt label hash C23 | - |
| door 5, translation and loader exports (9) | `recursiveMerge` C79 · en and pt catalogs C67 · `I18nLoader` C68 · `RgxTranslateService` C80 · `RgxI18nProvider` C84 · `translateFallback` C87 · `getLocaleContext` C90 · `getLocaleContextByKey` C90 · `provideI18nLoader` C91 | - |
| door 5, RgxTranslateService methods (10) | `instant` C80 · `translate` C80 · `phrase` C80 · `get` C80 · `use` C82 · `setFallbackLang` C82 · `getCurrentLang` C83 · `getOnCache` C83 · `subscribe` C82 · `getSnapshot` C82 | - |
| door 6, pipes and sanitizers (8) | `safeHtml` C92 · `DecafSafeHtml` C93 · `sanitizeHtmlContent` C94 · `safeHref` C96 · `safeImageSrc` C96 · `translate` C97 · `useTranslated` C98 · `truncate` C99 | - |
| door 7, shared helpers (17) | `isFormOperation` C101 · `getComponentFinalTitle` C89 · `sanitizeHtml` C101 · `mapperProperty` C102 · `itemMapper` C102 · `dataMapper` C102 · `resolveAcceptAttribute` C103 · `validateFileConstraints` C103 · `copyToClipboard` C109 · `escapeHtml` C106 · `isObject` C106 · `getInObject` C106 · `isDefinitionVisibilityHidden` C107 · `resolveDefinitionVisibility` C107 · `resolveFormLayoutGap` C104 · `mergeTheme` C105 · `getWindow` C108 | - |
| door 7, utils constants (6) | `ComponentKeys` C89 · `CrudOperationRoles` C54 · `FormLayoutGaps` C104 · `FORM_LAYOUT_GAP` C104 · `InputComponentErrors` C103 · `DCF_LANG_STORAGE_KEY` C84 | - |
| door 7, legacy window importers (2) | `for-react-common.ts` C108 · `src/agent/react/useAgentChat.ts` C108 | - |
| storage encryption paths (6) | round trip C2 · plaintext default C5 · legacy plaintext C4 · wrong passphrase C6 · fresh IV C3 · large string C13 | - |
| storage failure paths (6) | WebCrypto absent C11 · IndexedDB absent C12 · salt persistence failure C25 · serialize/backend errors C10 · browser default errors C16 · clear failure C10 | - |
| media scheme origins (4) | opt-out light C27 · stored preference C28 · explicit default C29 · opt-in system C31 | - |
| media crossfade states (4) | transition C39 · no API or reduced motion C40 · no fade on init/system C41 · quick toggles C42 | - |
| media SVG protection (7) | internal href C43 · network paths C44 · direct markup C45 · hostile members C46 · obfuscation C47 · sprite shape C48 · unparseable C49 | - |
| menu registry operations (3) | sole menu C51 · ambiguous no-op C51 · unknown id no-op C51 | - |
| menu route flags (4) | showMenu C52 · showHeader C53 · operation C54 · modelId C54 | - |
| sidebar storage states (5) | restore C55 · invalid or incoherent C56 · transient C57 · below breakpoint C58 · in-flight race C59 | - |
| router methods (9) | `parseAllQueryParams` C63 · `hasQueryParam` C63 · `getQueryParam` C63 · `getQueryParamValue` C63 · `getLastUrlSegment` C64 · `getCurrentUrl` C64 · `getPreviousUrl` C64 · `backToLastPage` C65 · `navigate` C66 | - |
| navigation directions (3) | forward C66 · root C66 · back C66 | - |
| catalogs (2) | en C67 · pt C67 | - |
| loader merge cases (12) | paths C68 · cache C69 · disabled C70 · version C71 · overlap C72 · depth C73 · multiple resources C74 · non-plain C75 · falsy or array C76 · no leak C77 · failing resource C78 · recursiveMerge C79 | - |
| i18n provider conditions (3) | stored language C84 · failing catalog C85 · missing or unavailable storage C86 | - |
| translate fallback chain (3) | active language C83 · fallback language C83 · english C83 | - |
| file constraint outcomes (3) | accepted types C103 · notAllowed C103 · maxSize C103 | - |
| security specs (5) | `security-f2-html-sinks` C115 · `security-f3-url-allowlist` C115 · `barcode-sink-gate` C115 · `fa1-empty-state-xss` C115 · `fa2-svg-sanitizer` C115 | - |
| existing specs (4) | `services.spec.ts` C116 · `utils.spec.tsx` C116 · `components-behavior.spec.tsx` C116 · `surface.spec.ts` C116 | - |
| gates (6) | lint C118 · tsc C118 · test:all C118 · build:prod with test:lib C118 · test:circular C118 · check-program C118 | - |

## Swept

- validation: C44, C49, C94, C96, C103
- failure modes: C10, C61, C78, C85
- idempotency: C7, C37, C59
- authorization: n/a - this row exposes preference and storage helpers without roles or access policy; route access arrives in R15
- concurrency: C10, C19, C36, C38, C42
- data lifecycle: C4, C55, C56, C84
- dependency failure: C7, C10, C78, C116
- state transitions: C18, C20, C30, C34, C39
- observability: n/a - no logging or metrics requirement in this row; errors are contained as documented by C10, C16 and C61

## Handoff

- **Settled mid-build:** none; the build has not started
- **Dispatched:** none
- **Boundary:** none closed yet
- **Abandoned:** none
