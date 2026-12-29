# Fix proposals - R02 services-i18n-storage

Three lenses, written before choosing one. No code here.

## P1 - minimal and local

- **Where it changes:** each for-react service file is rewritten in place with the minimum edits from its current
  shape: `RgxMediaService` keeps its callback lists and adds the opt-in gate/persistence methods; `RgxTranslateService`
  keeps its current interpolation/lookup; `RgxRouterService` keeps its history implementation; `safeHtml` is changed
  at the function only; helpers and the missing services are added file by file; `useRgxBase` reads services through
  small context reads without subscribing to snapshots.
- **Blast radius:** small per file, but every component row later reads a different mixture of callbacks, context and
  cached values.
- **Pros:** fewest touched lines per file, fastest first slice.
- **Cons:** conflicts with E7 (`useSyncExternalStore` needs cached immutable snapshots); React components would
  subscribe manually to callback lists; the menu service would still need a route input later; the translation
  service would keep the old merge/interpolation behaviour that the contract replaces, so the same files get touched
  twice.
- **Risk:** medium-high drift from for-angular and duplicated state between services and components.

## P2 - at the boundary

- **Where it changes:** one boundary per concern, matching E13 and E7:
  - `RgxServicesProvider`/`RgxContext` is the service boundary; `RgxMediaService` and `RgxMenuService` become
    `subscribe`/`getSnapshot` stores, `RgxTranslateService` keeps its store shape; `useRgxBase` composes them.
  - `RgxStorage` is the persistence boundary with driver, key provider and `localStorage` default; media, menu and i18n
    persist through it instead of touching storage directly.
  - `I18nLoader` + `RgxTranslateService` own catalog loading/merging/interpolation; `RgxI18nProvider` hydrates
    `dcf-lang` through the storage boundary.
  - `sanitizeHtmlContent` is the HTML boundary; `safeHtml`/`DecafSafeHtml` route through it.
  - `RgxMenuService.setRouteSnapshot` is the route boundary; R15 supplies the route branch later without importing
    Angular Router or React Router now.
- **Blast radius:** six modules in `src/lib`, their specs and the two window helper imports; no component internals change.
- **Pros:** one place per rule, matches the for-angular contract and POLICY E7/E13/S1, testable in Jest without React
  render for most logic, keeps for-angular names where they exist.
- **Cons:** touches the service context (`RgxContext.tsx`) and existing `services.spec.ts`/`utils.spec.tsx`
  assertions in the same commit.
- **Risk:** low; the boundaries are the ones the roadmap already names.

## P3 - structural

- **Where it changes:** introduce a generic reactive store base (`IRgxStore`/`createStore`) for all services, a DI
  container replacing `RgxServicesProvider`, and a pluggable crypto provider registry in `src/lib/storage`.
- **Blast radius:** new abstractions in `src/lib/services` and `src/lib/storage` used by future rows.
- **Pros:** removes repeated `subscribe`/`getSnapshot` boilerplate across services.
- **Cons:** no second consumer proves the generic store yet; a DI container is outside POLICY E13 (context + hooks) and
  would be re-decided by R03-R15; the crypto registry is speculative beyond two providers.
- **Risk:** medium; over-engineering and a second pattern for the component rows to learn.

## Rubric

Right boundary, blast radius, testability, smallest diff. P2 wins: it puts each rule at the boundary the roadmap and
POLICY already name, keeps the diff inside the R02 paths, and stays testable in Jest. P1 loses because it keeps the old
callback/merge/interpolation shapes that E7 and the reference specs replace. P3 loses because it adds abstractions with
no second consumer.
