# Surfaces

**Approved**: 2026-12-29 - user: "Pronto, segue sem narrar. Só me diz X% de 100% feito, previsão, N horas. Commit puxa cada entrega." (team mode: plan review waived; verification is the team reviewer's)
**Break the plan:** round 1 - critical: 0 - the break pass found no critical gap; it added the URL/HTML sink policy, the engine `ref` node contract and the asset-shipping coverage to the criteria and doors.

Row R07 of [the program roadmap](../for-react-new-pattern-program/roadmap.md). Rules: [POLICY.md](../for-react-new-pattern-program/POLICY.md).
Checks: [checks.md](checks.md). Reference: for-angular `dade7939` (`DECAF-26_newForAngular`; moved from `b618a724`;
the R07 reference paths are unchanged between the two commits - `evidence/reference-delta.md`).

## Problem

An application that uses `@decaf-ts/for-react` has no surface component that follows the current for-angular contract:
there is no `DecafCard` (nor its title, subtitle, description and meta companions), no `DecafContainer`, no `DecafAlert`,
no `DecafEmptyState` and no `DecafImage`, `DecafImageGrid`, `DecafResponsiveImage`, `DecafTwoColumnImageGrid` or
`DecafThreeColumnImageGrid`. The only legacy code is `RgxCard` (`src/lib/components/card/RgxCard.tsx`),
`RgxContainer` (`src/lib/components/container/RgxContainer.tsx`) and `RgxEmptyState`
(`src/lib/components/empty-state/RgxEmptyState.tsx`), plus their `card.component.css` and `empty-state.component.css`
sheets: none has a `theme.ts`, a README, a story, a component spec, the for-angular input names or the `ngx-decaf-*`
theme tags, and none exposes `theme` override support. The shared surface vocabulary (`ElementBoxShadow`, `FlexPosition`,
`ToastLayout`, `ToastColor`, `IToastButton`, `IToastEventDetail`) is absent from `src/lib/shared/types.ts`, the six fixed
grid image assets used by the for-angular image demo components are absent from `src/assets/`, and the container and
alert utility rules (`.dcf-container` sizing, alert enter/leave keyframes) have no React counterpart.

The people who pay are application authors and the later component rows R09, R13, R14 and R15: R09 builds the modal,
toast and offcanvas over the alert/toast vocabulary, R13 composes card and alert, R14 composes the empty state and R15
composes the card and container inside pages. The evidence is the for-angular sources, themes, specs, stories and
READMEs at `dade7939` (`src/lib/components/{card,container,alert,empty-state,image}/`), the shared types at
`../for-angular/src/lib/shared/types.ts:103,145,152,159,186,385` and the legacy for-react files above.

When this ships, an application renders the thirteen surface components with the for-angular input names, byte-identical
theme class maps, `theme` overrides, translated strings, sanitized HTML/URL sinks, dark-scheme support and the Ionic
spinner in the empty state; the legacy card, container and empty-state markup is gone with its callers moved; and every
spec, story, README and theme parity proof exists beside each component.

## Must never

| Must never | Mechanism | Criterion |
| --- | --- | --- |
| Untrusted HTML from card description content or the empty-state subtitle executes in the page | `sanitizeHtmlContent` at both `dangerouslySetInnerHTML` sinks; hostile markup test cases | 25, 41 |
| A dangerous URL scheme reaches a card `href`, an image `src` or router navigation | `safeHref`/`safeImageSrc` allowlists before rendering or navigating | 12, 19, 43, 47 |
| A disabled card or a closed alert act on a click | disabled gating with `preventDefault`; hidden state renders nothing | 13, 29 |
| Server rendering reads `window` (including the Ionic empty-state spinner) | SSR-safe hooks and a `renderToStaticMarkup` check without `window` | 55 |
| A removed legacy surface stays exported or aliased | the five file deletions plus barrel/surface updates, no alias (W6) | 52, 54 |

## External behavior

None - the components call no third-party service; the only external dependency is the local `@ionic/react`
`IonSpinner` rendered in the empty state (POLICY I3) and the browser History API used by `RgxRouterService`.

States: none - the components are stateless except the alert visibility/leaving toggle covered by criteria 29 and 35.

## Shape

This reuses the R06 component pattern and helpers (`mergeTheme`/`ThemeOverride`, `expectThemeOverrideRendered`),
`useRgxBase`/`useTranslate`/`useRgxServices`, the sanitizing sinks `sanitizeHtmlContent`, `safeHref` and `safeImageSrc`,
the existing `DecafButton`/`DecafIcon`/`DecafSpinner` primitives and the R02 `RgxRouterService`; it duplicates none of
them. The rules that change an outcome (URL allow lists, HTML sanitization, translation interpolation, route navigation,
permission-gated empty-state actions, alert visibility/animation and card branch/class resolution) run inside the
components, reachable by Jest without a browser; every class map lives in a type-only `theme.ts`.

1. a consumer, story or engine node renders one of the thirteen R07 components (door 2) with props, `theme` and
   `children`; each component reads `mergeTheme` (exists) for its resolved theme, `useTranslate` (exists) for visible
   strings and `useRgxBase` (exists) for the active scheme and services
2. `DecafCard` (door 2) resolves its branch (`a`/`button`/`div`), classes and header from `cardTheme` (door 2), passes
   `href` through `safeHref` (exists), image sources through `safeImageSrc` (exists), internal routes through
   `RgxRouterService` (exists) and composes `DecafCardTitle`/`DecafCardSubtitle`/`DecafCardDescription`/`DecafCardMeta`
   (door 2) for its companions
3. `DecafAlert` (door 2) composes `DecafButton` and `DecafIcon` (door 2), renders its surface from `alertTheme`
   (door 2) and `alert.css` (door 3), translates header/message and runs its visible/animation lifecycle (door 4)
4. `DecafEmptyState` (door 2) renders the `IonSpinner` from `@ionic/react` (exists, POLICY I3) while `refreshing` and
   otherwise a `DecafCard` (door 2) with `DecafIcon` and `DecafButton` (door 2), translating the search subtitle through
   `sanitizeHtmlContent` (exists), navigating through `RgxRouterService` (exists) and emitting `onButton`
5. `DecafContainer` (door 2) applies `containerTheme` (door 2) and `container.css` (door 3); the five image components
   (door 2) render from their copied theme modules and the fixed grid assets (door 3)
6. `registerDefaultComponents` (exists) registers the eight engine tags of the R07 components (door 2) and
   `scripts/bundle-styles.mjs` (exists) bundles the new sheets and copies the grid assets to `lib/assets/` (door 3)
7. out: `src/lib/public-apis.ts` (exists) exports the thirteen components and the extended `src/lib/shared/types.ts`
   vocabulary (door 1); the legacy `RgxCard`, `RgxContainer` and `RgxEmptyState` files and sheets leave with their
   callers moved (door 5)

```mermaid
flowchart TD
    A["consumer, story or engine node"] -->|1| B["DecafCard, DecafAlert, DecafEmptyState, DecafContainer, image components (door 2)"]
    B -->|1| C["mergeTheme and useTranslate and useRgxBase (exists)"]
    B -->|2| D["cardTheme and companions (door 2)"]
    B -->|2| E["safeHref, safeImageSrc, sanitizeHtmlContent (exists)"]
    B -->|2| F["RgxRouterService (exists)"]
    B -->|3| G["alertTheme and alert.css (door 2 + door 3)"]
    B -->|4| H["IonSpinner from @ionic/react (exists)"]
    B -->|4| I["DecafButton and DecafIcon (door 2)"]
    J["DecafContainer (door 2)"] -->|5| K["containerTheme and container.css (door 2 + door 3)"]
    L["image components (door 2)"] -->|5| M["image themes and grid assets (door 2 + door 3)"]
    N["registerDefaultComponents (exists)"] -->|6| O["RgxComponentRegistry (exists)"]
    B -->|7| P["src/lib/public-apis.ts and shared/types.ts (exists + door 1)"]
    Q["legacy RgxCard, RgxContainer, RgxEmptyState (door 5)"] -->|7| R["RgxLayout, RgxSteppedForm, RgxList, RgxTable and demo pages (exists)"]
```

**Changes underneath**

| Front | What changes |
| --- | --- |
| domain | `RgxCard` meant a legacy div card with `type`/`body`/`inlineContent`; `DecafCard` now means the for-angular ion-card surface with `size`/`boxShadow`/`borders`/`image`/`button`/`href` branches and the four companions; `RgxContainer` meant a `<section>` around a `dcf-width-*` div; `DecafContainer` now means one `dcf-container` div with size/padding/flex/fullscreen modifiers; `RgxEmptyState` meant a sanitized-HTML card; `DecafEmptyState` now means the card-backed feedback block with `IonSpinner` and translated `{0}` subtitle; `RgxCard`/`RgxEmptyState` callers in `RgxLayout`, `RgxSteppedForm`, `RgxList`, `RgxTable` and the demo pages now render the new components (door 5) |
| shared types | `src/lib/shared/types.ts` gains `ElementBoxShadow`, `FlexPosition`, `ToastLayout`, `ToastColor`, `IToastButton` and `IToastEventDetail` (door 1); existing R06 unions are untouched |
| stored data | nothing to migrate - no persisted schema, storage key or repository record changes; the fixed grid SVGs are static assets |
| readers | `src/lib/components/index.ts`, `register-defaults.ts`, `tests/unit/surface.spec.ts`, `tests/unit/rendering.spec.tsx`, `tests/unit/components.spec.tsx`, `tests/unit/theme-contract.spec.tsx`, `tests/unit/security-f2-html-sinks.spec.tsx`, `tests/unit/security-f3-url-allowlist.spec.tsx`, `tests/integration/fa1-empty-state-xss.spec.tsx`, `scripts/bundle-styles.mjs` and the demo pages read the removed or added symbols |
| shared code | `RgxCard`, `RgxContainer` and `RgxEmptyState` removed - callers (`grep -rn "RgxCard\|RgxContainer\|RgxEmptyState" src tests demo`): `src/lib/components/layout/RgxLayout.tsx`, `src/lib/components/stepped-form/RgxSteppedForm.tsx`, `src/lib/components/list/RgxList.tsx`, `src/lib/components/table/RgxTable.tsx`, `src/lib/components/index.ts`, `src/lib/components/register-defaults.ts`, `demo/pages/{CrudPage,LoginPage,ModelPage,ListModelPage,ModelBuilderPage,ComponentsPage,NotFoundPage}.tsx`, `tests/unit/{surface.spec.ts,rendering.spec.tsx,components.spec.tsx,components/theme-contract.spec.tsx,security-f2-html-sinks.spec.tsx,security-f3-url-allowlist.spec.tsx}`, `tests/integration/fa1-empty-state-xss.spec.tsx` - each caller is updated in criteria 45, 52, 53; `src/lib/shared/types.ts` extended - its importers are the new R07 theme and prop modules (criteria 1, 10, 27, 37, 45) |

Data: none - the components render props and static assets; no stored entity, schema or browser key is written.

## Surface

None - the components are package exports; their prop contracts are the `Landing` doors and the `Criteria` sections.

## Landing

| One-way door | Literal shape | Alternative rejected |
| --- | --- | --- |
| 1. Shared surface vocabulary module | `src/lib/shared/types.ts` adds `export type ElementBoxShadow = 'none' \| 'small' \| 'default' \| 'medium' \| 'large'`; `export type FlexPosition = 'left' \| 'center' \| 'right' \| 'top' \| 'bottom' \| 'stretch' \| 'middle' \| 'around' \| 'between'`; `export type ToastLayout = 'baseline' \| 'stacked'`; `export type ToastColor = ElementColor \| string`; `export interface IToastButton { text?: string; icon?: string; handler?: () => boolean \| void \| Promise<boolean \| void>; side?: 'start' \| 'end'; role?: string; htmlAttributes?: Record<string, unknown>; color?: ElementColor; fill?: ElementFill; className?: string \| string[] }`; `export interface IToastEventDetail<T = unknown> { data?: T; role?: string }`; `src/lib/public-apis.ts` keeps re-exporting the module; card, container and alert `theme.ts`/props import from `../shared/types` | Declaring the types inside each component folder (duplicates the for-angular shared vocabulary and forces R09/R11/R14 to re-import from a sibling component) or extending `src/lib/engine/types.ts` (R01's engine vocabulary, outside the UI contract) |
| 2. Counterpart of the per-component engine base and folder pattern | Folder `src/lib/components/card/` holds `DecafCard.tsx`, `DecafCardTitle.tsx`, `DecafCardSubtitle.tsx`, `DecafCardDescription.tsx`, `DecafCardMeta.tsx`, one `theme.ts` exporting the five card theme constants, one `README.md`, `DecafCard.stories.tsx` plus one `Decaf<Name>.stories.tsx` per companion, and specs `tests/unit/components/{card,card-title,card-subtitle,card-description,card-meta}.spec.tsx`; `src/lib/components/container/` holds `DecafContainer.tsx`, `theme.ts`, `container.css`, `README.md`, `DecafContainer.stories.tsx`; `src/lib/components/alert/` holds `DecafAlert.tsx`, `theme.ts`, `alert.css`, `README.md`, `DecafAlert.stories.tsx`; `src/lib/components/empty-state/` holds `DecafEmptyState.tsx`, `theme.ts`, `README.md`, `DecafEmptyState.stories.tsx`; `src/lib/components/image/` holds `DecafImage.tsx`, `DecafImageGrid.tsx`, one `theme.ts` with `imageTheme` and `imageGridTheme`, `README.md`, `DecafImage.stories.tsx`, `DecafImageGrid.stories.tsx`, and the three fixed-variant subfolders `responsive-image/`, `two-column-image-grid/`, `three-column-image-grid/` each with `Decaf<Name>.tsx`, `theme.ts`, `README.md`, `Decaf<Name>.stories.tsx`; specs live at `tests/unit/components/{image,image-grid,responsive-image,two-column-image-grid,three-column-image-grid}.spec.tsx`. Every `theme.ts` exports `I<Name>Theme` and `<name>Theme` with `as const satisfies` or the for-angular typed constant, contains only `import type` statements and copies for-angular class strings byte for byte. Props keep the for-angular input names, defaults and unions; `children` replaces projected content; Angular outputs become callback props (`clickEvent` -> `onClick`, `closeEvent` -> `onClose`, `buttonEvent` -> `onButton`, two-way `visible` -> `visible` + `onVisibleChange`); common optional props `className`, `locale`, `uid`; `theme?: ThemeOverride<I<Name>Theme>`; function components with no `forwardRef`; `DecafCard`, `DecafAlert`, `DecafEmptyState` and `DecafContainer` accept the React 19 `ref` prop and attach it to their root element so an engine node resolves the host element; `DecafEmptyState` renders `IonSpinner` from `@ionic/react` (POLICY I3); internal navigation goes through `useRgxBase().router` (`RgxRouterService.navigate`), not React Router context | Angular-shaped class components with signal-like model objects or `forwardRef` (breaks C6/C9/E7/E8), one folder per card companion or per image grid (diverges from the for-angular folder layout the inventory maps) or keeping the legacy `Rgx*` names beside the new ones (W6 forbids aliases) |
| 3. Copied utility sheets and fixed grid assets | `src/lib/components/container/container.css` ports the for-angular `container.component.scss` rules with literal `640px`/`992px` media queries (from `src/assets/theme/breakpoints.scss`) and no `:root` palette; `src/lib/components/alert/alert.css` ports the `dcf-alert-in`/`dcf-alert-out` keyframes and `.dcf-alert-enter`/`.dcf-alert-leave` classes with a `prefers-reduced-motion: reduce` guard; each stories file imports its folder sheet; `scripts/bundle-styles.mjs` keeps concatenating `src/lib/**/*.css` into `lib/styles.css` and adds a copy of `src/assets/images/grid-image/` to `lib/assets/images/grid-image/`; the six `image-0N.svg` files are copied byte for byte from for-angular `dade7939` to `src/assets/images/grid-image/` | Expressing `dcf-container*` utilities as Tailwind arbitrary classes (breaks C2 byte-for-byte class strings and the overridable `theme` size/verticalPadding slots) or editing R05's compiled `src/assets/core.css`/`ionic.css`/`tailwind.theme.css` (generated or drift-checked files owned by R05, outside the row's surface) |
| 4. Alert visibility and animation contract | `DecafAlert` keeps `visible` (default `true`), `onVisibleChange`, `onClose(detail: IToastEventDetail)` and `animated` (default `true`); it keeps an internal rendered/leaving state synced from `visible`; closing emits `onVisibleChange(false)` and `onClose({ data: undefined, role })` immediately, applies `alertTheme.animation.enter` while shown and `alertTheme.animation.leave` while leaving when `animated` is true, unmounts on `animationend` or a 200 ms timer, and unmounts immediately with no animation class when `animated` is false | Immediate unmount with no leave class (never renders the `animation.leave` theme slot) or an Angular `animate.leave` DOM hold copied through a new animation framework (React has no native leave binding; a state plus `animationend`/timer is the smallest faithful port) |
| 5. Legacy removal and caller migration | Delete `src/lib/components/card/RgxCard.tsx`, `src/lib/components/card/card.component.css`, `src/lib/components/container/RgxContainer.tsx`, `src/lib/components/empty-state/RgxEmptyState.tsx` and `src/lib/components/empty-state/empty-state.component.css`; no alias; callers map `RgxLayout`/`RgxSteppedForm` `<RgxCard body={cardBody} type={cardType}>` to `<DecafCard size={cardBody} boxShadow={cardType === "shadow" ? "default" : "none"}>`; demo pages map `type="shadow"` to `boxShadow="default"` and `type="clear"` to `boxShadow="none"`; `RgxList`/`RgxTable` render `DecafEmptyState` with `title`/`subtitle` translation keys, `searchValue`, `icon`, `showIcon`, `buttonText`, `buttonLink` and `onButton`; the components barrel, `register-defaults.ts`, `tests/unit/surface.spec.ts` and `tests/unit/rendering.spec.tsx` swap the three removed names for the thirteen new ones | Keeping the legacy components as wrappers or aliases (W6 forbids aliases and the roadmap row removes the old markup) or rewriting `RgxLayout`/`RgxSteppedForm`/`RgxList`/`RgxTable` beyond their call sites (R08, R13 and R14 own those rewrites; W2 allows only the import and call update) |

- Nothing else in this change is hard to reverse (the components, sheets and specs are plain source; theme constants
  are data; the assets are static copies).

## Criteria

### S1: shared vocabulary, fixed grid assets and `DecafContainer` (P1)

The shared surface types, the six copied assets and the container exist with their copied theme and utility sheet.

**Acceptance Criteria**

1. The `src/lib/shared/types.ts` module SHALL export `ElementBoxShadow`, `FlexPosition`, `ToastLayout`, `ToastColor`, `IToastButton` and `IToastEventDetail` with the exact shapes of Landing door 1, and `src/lib/public-apis.ts` SHALL keep re-exporting the module.
2. `src/lib/components/container/` SHALL contain `DecafContainer.tsx`, `theme.ts`, `container.css`, `README.md` and `DecafContainer.stories.tsx`, the spec SHALL live at `tests/unit/components/container.spec.tsx`, and `theme.ts` SHALL export `ContainerVerticalPaddingClass`, `ContainerSizes`, `ContainerVerticalPaddingClasses`, `ContainerSizeClasses`, `IContainerTheme` and `containerTheme` with only `import type` imports.
3. `DecafContainer` SHALL accept `size='expand'`, `flex=true`, `position='center'`, `verticalPadding='small'`, `fullscreen=false`, `className=''`, `locale`, `uid`, `theme`, `ref`, `children`, and SHALL render one `<div>` whose class list equals `` `dcf-container ${sizeClass} ${verticalPaddingClass} ${flexClass} ${fullscreenClass} ${className}`.trim() ``.
4. WHEN `size` is `xsmall`, `small`, `large`, `xlarge` or `expand` THEN the size slot SHALL be the matching `containerTheme.size` class, and WHEN `size` is a size without a dedicated modifier (for example `medium`) THEN `sizeClass` SHALL be empty and the root SHALL keep `dcf-container`.
5. WHEN `verticalPadding` is `true` THEN the root SHALL carry `ContainerVerticalPaddingClass`, WHEN it is `false` THEN no padding slot SHALL render, and WHEN it is a `ContainerSizes` key THEN the root SHALL carry `containerTheme.verticalPadding[verticalPadding]`.
6. WHEN `flex` is `true` THEN the root SHALL carry `dcf-flex dcf-flex-<position>` for the given `position` (including inert positions such as `top`), and WHEN `flex` is `false` THEN both flex classes SHALL be absent; WHEN `fullscreen` is `true` THEN the root SHALL carry `min-h-screen`.
7. The container spec SHALL render the default classes, every `ContainerSizes` size modifier, every `ContainerSizes` vertical padding slot, `flex` true/false, positions, `fullscreen` true/false and `className`, and SHALL prove the `theme` override reaches every leaf through `expectThemeOverrideRendered`.
8. `src/lib/components/container/container.css` SHALL port the for-angular `container.component.scss` rules (`.dcf-container` with `max-width: 1200px` and `box-sizing: content-box`, `.dcf-container:not(.flex):not(.dcf-flex) { display: flow-root }`, the 750px/900px/1400px/1600px/none size modifiers, the 640px and 992px media queries) and SHALL NOT declare a `:root` palette; `DecafContainer.stories.tsx` SHALL import the sheet.
9. The six files `src/assets/images/grid-image/image-0{1..6}.svg` SHALL exist and SHALL be byte-identical to `../for-angular/src/assets/images/grid-image/` at `dade7939`; `scripts/bundle-styles.mjs` SHALL copy `src/assets/images/grid-image/` to `lib/assets/images/grid-image/` on `npm run build:prod`, and `lib/assets/images/grid-image/image-01.svg` SHALL exist after the build.

### S2: `DecafCard` and its four companions (P1)

The card surface and companions exist with the for-angular branches, themes and translation rules.

**Acceptance Criteria**

10. `src/lib/components/card/` SHALL contain `DecafCard.tsx`, `DecafCardTitle.tsx`, `DecafCardSubtitle.tsx`, `DecafCardDescription.tsx`, `DecafCardMeta.tsx`, `theme.ts`, `README.md`, `DecafCard.stories.tsx` and one `Decaf<Name>.stories.tsx` per companion; specs SHALL live at `tests/unit/components/{card,card-title,card-subtitle,card-description,card-meta}.spec.tsx`; `theme.ts` SHALL export `CardRouterDirection`, `CardSize`, `CARD_COLOR_CLASSES`, `CARD_BORDER_SHADES`, `ICardTheme`, `cardTheme`, `ICardMetaTheme`, `cardMetaTheme`, `ICardSubtitleTheme`, `cardSubtitleTheme`, `ICardTitleTheme`, `cardTitleTheme`, `ICardDescriptionTheme` and `cardDescriptionTheme` with only `import type` imports and the for-angular class strings byte for byte.
11. `DecafCard` SHALL accept `theme`, `className=''`, `title=''`, `translatable=true`, `description=''`, `divider=true`, `size='default'`, `image=''`, `imageAlt=''`, `imagePosition='top'`, `button=false`, `color`, `borders` (`boolean | undefined`, default `undefined`), `disabled=false`, `download`, `href`, `rel`, `routerAnimation` (accepted and unused), `routerDirection='forward'`, `target`, `type='button'`, `boxShadow='default'`, `enableDarkMode=true`, `locale`, `uid`, `ref`, `theme`, `children` and `onClick`.
12. WHEN `href` is set THEN `DecafCard` SHALL render one `<a>` carrying `elementClass`, the `safeHref`-validated `href` (omitted when disabled), `target`, `rel`, `download` and `aria-disabled="true"` when disabled; ELSE WHEN `button` is true THEN it SHALL render one `<button>` carrying `elementClass`, `type`, native `disabled`, `aria-disabled="true"` when disabled; ELSE it SHALL render one `<div>` carrying `elementClass`; `type` SHALL render unchanged on the button branch.
13. IF `disabled` is true THEN neither branch SHALL call `onClick` and a click SHALL be prevented; an anchor SHALL drop `href`, carry `aria-disabled="true"` and `tabindex="-1"`; WHEN an enabled root is clicked THEN `onClick` SHALL be called once with the native event.
14. WHEN an enabled anchor has an internal `href` (starting with `/` and not `//`) and no `target` THEN `DecafCard` SHALL prevent the default action and call `useRgxBase().router.navigate(href, undefined, { state: { navigationDirection: routerDirection } })`; WHEN `target` is set or the `href` is external THEN it SHALL NOT call the router.
15. WHEN `target="_blank"` THEN `rel` SHALL contain `noopener` and `noreferrer` merged with caller tokens without duplicates and SHALL be omitted when no token remains.
16. `DecafCard` SHALL compose `elementClass` as `dcf-card overflow-hidden rounded-lg`, `border` when `hasBorder()`, the surface (`size='blank'` -> `CARD_COLOR_CLASSES.transparent`; a color -> `CARD_COLOR_CLASSES[color]`; otherwise `border-gray-100 bg-white dark:border-gray-700 dark:bg-white/[0.03]`), `cardTheme.shadow[blank ? 'none' : boxShadow]`, `flex flex-row items-stretch` when an image sits `left` or `right` and `flex flex-col` otherwise, the interaction classes (`disabled` -> `cursor-not-allowed opacity-50`; interactive -> `cursor-pointer transition hover:shadow-theme-sm`; else empty) and `className`, in that order; `contentClasses` SHALL be `flex flex-col flex-1` for a left/right image and empty otherwise; `titleClasses`, `descriptionClasses` and `dividerClasses` SHALL match the for-angular getters.
17. WHEN `title` is non-empty THEN `DecafCard` SHALL render a header block with an `<h3>` carrying `titleClasses` whose text is the translated `title` when `translatable` is true (default) and the verbatim `title` when false, followed by `<p>` with `descriptionClasses` when `description` is non-empty; a language change SHALL re-render the translated title; WHEN `title` is empty THEN no `<h3>`, header block or divider SHALL render even with a `description` or projected children.
18. `hasBorder` SHALL be `false` when `size='blank'` and `borders` is not true; otherwise `borders` when defined, else true for an unset, `default` or `light` color and false for colored and `transparent` surfaces; `showDivider` SHALL be `divider && hasBorder()`.
19. WHEN `image` is non-empty and `safeImageSrc(image)` accepts it THEN an `<img>` SHALL render with that safe `src`, `alt={imageAlt}` and `imageFull` for `top`/`bottom` or `imageSide` for `left`/`right` at the matching position (top/left before the content column, right/bottom after); IF `safeImageSrc` rejects the value THEN no `<img>` SHALL render and the value SHALL NOT reach the DOM.
20. WHEN the active scheme is dark and `enableDarkMode` is true THEN the root element SHALL carry `dcf-palette-dark`; WHEN the scheme is light or `enableDarkMode` is false THEN the class SHALL be absent.
21. The card spec SHALL render every `CARD_COLOR_CLASSES` color (13), every `CARD_BORDER_SHADES` color (13), every `cardTheme` slot (`imageFull`, `imageSide`, `titleWrap`, `titleDivider`, `bodyContent`, `bodyWrap` for all 5 `CardSize` values, `shadow` for all 5 `ElementBoxShadow` values) through the DOM reading classes from the theme constant, and SHALL prove the `theme` override reaches every leaf through `expectThemeOverrideRendered`.
22. WHEN the engine materializes an `ngx-decaf-card` node from `@uielement('ngx-decaf-card', { title, translatable })` THEN the card SHALL receive its props, attach the node `ref` to its root element, resolve through `node.findComponent(name)` and `node.findElement(name)`, translate the title and follow language changes, and render the key verbatim when `translatable` is false; the card spec SHALL prove these cases.
23. `DecafCardMeta` SHALL render one `<span>` carrying `cardMetaTheme.base + className` and its children; `DecafCardSubtitle` SHALL render one `<p role="heading" aria-level="3">` carrying `cardSubtitleTheme.base + className` and its children.
24. `DecafCardTitle` SHALL accept `ariaLevel='1'`, `content`, `translatable=false`, `className` and `theme`, and SHALL render one `<div role="heading" aria-level={ariaLevel}>` carrying `cardTitleTheme.base + className` with translated `content` when `translatable` is true (following language changes), verbatim `content` when false, followed by its children.
25. `DecafCardDescription` SHALL accept `content` (`string | readonly string[]`, default `''`), `translatable=false`, `className`, `theme` and children; WHEN `content` has non-empty items THEN it SHALL render one `<p>` carrying `cardDescriptionTheme.base + className` with one `<span class="block">` per item whose HTML is `sanitizeHtmlContent(translatable ? translate(item) : item)` in order, skipping blank items; WHEN `content` is empty or all-blank THEN it SHALL render `<p>` with its children; benign tags (`<b>`, `<br>`, safe `<a href>`) SHALL survive and scripts, event handlers, iframes, unsafe styles and SMIL elements SHALL be stripped.
26. Each card companion spec SHALL prove its render contract, its content translation/fallback cases and that the `theme` override reaches every leaf through `expectThemeOverrideRendered`.

### S3: `DecafAlert` (P1)

The alert exists with the copied theme, its buttons/icon/role contract, translation and visibility animation.

**Acceptance Criteria**

27. `src/lib/components/alert/` SHALL contain `DecafAlert.tsx`, `theme.ts`, `alert.css`, `README.md` and `DecafAlert.stories.tsx`, the spec SHALL live at `tests/unit/components/alert.spec.tsx`, and `theme.ts` SHALL export `IAlertTheme`, `ALERT_ASSERTIVE_COLORS` (`['danger', 'warning']`) and `alertTheme` with only `import type` imports and the for-angular class strings byte for byte.
28. `DecafAlert` SHALL accept `theme`, `className=''`, `baseClassName=alertTheme.base`, `borders=false`, `buttons`, `color`, `closable=true`, `animated=true`, `header`, `icon`, `layout='baseline'`, `message`, `visible=true`, `translatable=true`, `enableDarkMode=true`, `locale`, `uid`, `ref`, `theme`, `children`, `onVisibleChange` and `onClose`.
29. WHEN `visible` is false THEN `DecafAlert` SHALL render nothing; WHEN the close button is clicked or an action button handler does not return `false` THEN it SHALL hide with the leave sequence, call `onVisibleChange(false)` once and `onClose({ data: undefined, role })` once with role `cancel` for the close button or the button's `role ?? 'cancel'`; a call on an already hidden alert SHALL be a no-op; `visible` set back to true SHALL show it again.
30. WHEN `closable` is false THEN the close button SHALL be absent; WHEN present THEN it SHALL be a `DecafButton` with the `close[layout]` class, the `component.alert.close` translated `sr-only` label and a `DecafIcon` `x` of size 24.
31. The root SHALL carry `role="alert"` for `danger` and `warning` and `role="status"` otherwise, including no color; WHEN `icon` or a contextual color (`success`, `danger`, `warning`, `primary`, `info`, `secondary`, `tertiary`) is set THEN an `aria-hidden="true"` icon badge SHALL render with `iconBox[layout]` and `icon[color ?? 'default'] ?? icon['default']`, and its `DecafIcon` SHALL use the explicit `icon` else `success` -> `check`, `danger` -> `x`, `warning` -> `alert-triangle`, otherwise `info-circle`.
32. `buttons` SHALL normalize string entries to `{ text }`, render `side === 'start'` entries in `buttonsStart[layout]` and every other entry in `buttonsEnd[layout]`, with `DecafButton` `size="small"`, the computed fill (`btn.fill ?? 'clear'`), color (explicit `btn.color`, else `medium` for `role='cancel'`, else the alert color when it is a palette color, else `primary`), `className` (string, joined array, or `htmlAttributes['class']`) and an optional `DecafIcon` of size 16 before the text.
33. `header` and `message` SHALL render only when non-empty, translated through `useTranslate` when `translatable` is true (default) and verbatim when false, and a language change SHALL re-render them; the content container SHALL use `content.stacked` for `stacked`, `content.divider` for `baseline` with an icon/contextual icon, and `content.plain` otherwise.
34. The surface class list SHALL be `base`, `layout[layout]`, the border slot (`border[color ?? 'default'] ?? border['default']` when `borders` is true, else `border.neutral`) and `className`; a `baseClassName` different from `alertTheme.base` SHALL replace the theme base.
35. WHEN `animated` is true THEN a shown alert SHALL carry `alertTheme.animation.enter`, and a closing alert SHALL carry `alertTheme.animation.leave` until `animationend` or the 200 ms fallback before unmounting; WHEN `animated` is false THEN closing SHALL unmount immediately and neither animation class SHALL render; the root SHALL carry `dcf-palette-dark` when the scheme is dark and `enableDarkMode` is true.
36. The alert spec SHALL walk all 10 palette colors and the unset color for the role, the border and the icon badge, both layouts, the three content slots, every `alertTheme` string (single-spaced, no double spaces or edge spaces), the focus-visible ring and dark classes on the close slot, and SHALL prove the `theme` override reaches every leaf; it SHALL also prove the engine-materialized `ngx-decaf-alert` node attaches its root, resolves through the session and translates header/message with the `translatable=false` verbatim case.

### S4: `DecafEmptyState` with the Ionic spinner (P1)

The card-backed empty state exists with the `IonSpinner` refresh state, translated subtitle and action routing.

**Acceptance Criteria**

37. `src/lib/components/empty-state/` SHALL contain `DecafEmptyState.tsx`, `theme.ts`, `README.md` and `DecafEmptyState.stories.tsx`, the spec SHALL live at `tests/unit/components/empty-state.spec.tsx`, and `theme.ts` SHALL export `IEmptyStateTheme` and `emptyStateTheme` (`spinnerContainer: 'dcf-spinner-container'`, `actionButton` for `small`/`default`/`large`) with only `import type` imports and the for-angular class strings byte for byte.
38. `DecafEmptyState` SHALL accept `title=''`, `subtitle=''`, `icon='folder-open'`, `showIcon=true`, `buttonText=''`, `titleColor=''`, `subtitleColor=''`, `iconSize='large'`, `iconColor='medium'`, `buttonLink`, `fill='solid'`, `color='primary'`, `size='default'`, `searchValue=''`, `refreshing=false`, `translatable=true`, `enableDarkMode=true`, `model`, `route=''`, `operations` (default `[OperationKeys.READ]`), `name='EmptyStateComponent'`, `className=''`, `locale`, `uid`, `theme` and `onButton`.
39. A status wrapper SHALL stay mounted with `resolvedTheme().spinnerContainer`, `flex justify-center empty:min-h-8`, `role="status"`, `aria-busy={refreshing}` and `aria-label` equal to the translated `component.loading.loading` value (fallback `Loading`, following language changes); WHILE `refreshing` is true it SHALL render `<IonSpinner color="primary" name="circular">` from `@ionic/react` and no card; WHEN false it SHALL render no `IonSpinner` and render the `DecafCard`.
40. The `DecafCard` SHALL receive `title=""`, `description=""` and `className` equal to `className` plus `text-center` (trimmed), with `enableDarkMode` forwarded; WHEN `showIcon` is true and `icon` is non-empty THEN a `DecafIcon` with `name={icon}`, `size={iconSize}`, `color={iconColor}`, `ariaLabel=""` and the `mb-4 opacity-75` layout class SHALL render first; WHEN `title` is non-empty THEN a `DecafCardTitle` with `className` ` dcf-color-<titleColor>` when `titleColor` is set and the translated title (when `translatable`, default true) SHALL render; WHEN `subtitle` is non-empty THEN a `DecafCardSubtitle` with `className` `dcf-color-<subtitleColor>` when `subtitleColor` is set SHALL render the subtitle.
41. WHEN `translatable` is true and `subtitle` is non-empty THEN the subtitle SHALL be `sanitizeHtmlContent(translate(subtitle, { '0': escapeHtml(searchValue) }))` bound through `dangerouslySetInnerHTML`; WHEN `translatable` is false THEN the subtitle SHALL render as plain text without HTML parsing; the search value SHALL stay inert text even when hostile and the translated benign markup SHALL survive.
42. An action button SHALL render only when `buttonText` is non-empty, or `buttonLink` is set, or `model` and `route` are set and `useRgxBase().isAllowed('create', operations)` is true; WHEN rendered THEN it SHALL be a `DecafButton` `type="button"` with `fill`, `color`, `size`, `className={emptyStateTheme.actionButton[size]}`, label `translatable ? translate(buttonText) : buttonText` when `buttonText` is non-empty else `translate('component.empty_state.button_create')`.
43. WHEN the action button is clicked THEN a non-empty string `buttonLink` SHALL pass `safeHref` and only an accepted target SHALL call `useRgxBase().router.navigate(link)`; a function `buttonLink` SHALL be invoked and SHALL NOT call the router; with no `buttonLink` and `model` plus `route` set it SHALL call `router.navigate('/<route>/create')`; `onButton` SHALL be called once on every click path.
44. The empty-state spec SHALL prove the default props, the ordered icon/title/subtitle projection into an empty card, the refreshing/idle status contract, the translated `{0}` subtitle with hostile payloads, the three action-button visibility paths, the string/function/model-route click paths and `safeHref` rejection, `onButton` once, the `actionButton` size slots for `small`/`default`/`large` (with `h-auto`, `--dcf-control-height` and no fixed height, BUG-10-12-2026-01), the `theme` override reaching every leaf and the dark palette class on the card root.

### S5: image family (P1)

The image, its grid and the three fixed demo grids exist with their themes, captions and URL sanitization.

**Acceptance Criteria**

45. `src/lib/components/image/` SHALL contain `DecafImage.tsx`, `DecafImageGrid.tsx`, `theme.ts`, `README.md`, `DecafImage.stories.tsx` and `DecafImageGrid.stories.tsx`; the subfolders `responsive-image/`, `two-column-image-grid/` and `three-column-image-grid/` SHALL each contain `Decaf<Name>.tsx`, `theme.ts`, `README.md` and `Decaf<Name>.stories.tsx`; specs SHALL live at `tests/unit/components/{image,image-grid,responsive-image,two-column-image-grid,three-column-image-grid}.spec.tsx`; the theme modules SHALL export `IImageTheme`/`imageTheme`, `IImageGridTheme`/`imageGridTheme`, `IResponsiveImageTheme`/`responsiveImageTheme`, `ITwoColumnImageGridTheme`/`twoColumnImageGridTheme` and `IThreeColumnImageGridTheme`/`threeColumnImageGridTheme` with only `import type` imports and the for-angular class strings byte for byte.
46. `DecafImage` SHALL accept `src` (required), `alt=''`, `className=''`, `width`, `caption=''`, `locale`, `uid` and `theme`; WHEN `caption` is empty THEN it SHALL render `div[imageTheme.wrap] > img`; WHEN `caption` is non-empty THEN it SHALL render `figure[imageTheme.figure] > div[imageTheme.wrap] > img` plus `figcaption[imageTheme.figcaption]` with the literal caption; the `<img>` class list SHALL be `(!width ? imageTheme.imageFluid : '')`, `imageTheme.imageBase` and `className`, and `width` SHALL be set as an attribute only when provided.
47. The `src` of `DecafImage`, `DecafImageGrid` cells and the fixed grid images SHALL pass `safeImageSrc`; IF the value is rejected THEN the `src` attribute SHALL be omitted and the value SHALL NOT reach the DOM; accepted `http`/`https`, relative paths and `data:image/*` SHALL render unchanged.
48. `DecafImageGrid` SHALL accept `images` (`{ src: string; alt?: string; caption?: string }[]`, required), `columns=2` (`1 | 2 | 3`, unknown values fall back to `2`), `className=''`, `locale`, `uid` and `theme`; the grid wrapper SHALL carry `grid gap-5 ${cols[columns]} ${className}` with `grid-cols-1`, `grid-cols-1 sm:grid-cols-2` and `grid-cols-1 sm:grid-cols-2 xl:grid-cols-3`; cells SHALL be keyed by `image.src`.
49. A captionless grid cell SHALL render `div > img` carrying `imageGridTheme.image` and `alt={image.alt ?? ''}`; a captioned cell SHALL render `figure[imageGridTheme.figure] > DecafImage` with `className={imageGridTheme.image}` plus `figcaption[imageGridTheme.figcaption]` with the literal caption; a caption change with the same `src` SHALL keep the same `<img>` element.
50. `DecafResponsiveImage`, `DecafTwoColumnImageGrid` and `DecafThreeColumnImageGrid` SHALL accept only `theme`, `locale` and `uid`, SHALL render the fixed `/assets/images/grid-image/image-01.svg`, `image-02.svg`/`image-03.svg` and `image-04.svg`/`image-05.svg`/`image-06.svg` assets (responsive alt `Cover`, the grids alt `''`), SHALL apply their `wrap`/`frame`/`image` or `grid`/`image` theme slots, SHALL NOT use `useRgxBase` or render a dark class, and SHALL NOT be registered in `registerDefaultComponents` or the rendering tag list.
51. Each image spec SHALL render every theme slot through the DOM reading classes from its theme constant, prove the caption and width contracts, prove unsafe `src` values are rejected, and prove the `theme` override reaches every leaf through `expectThemeOverrideRendered`.

### S6: legacy removal, callers, registration, security and gates (P1)

The old markup leaves with its callers moved, the components are registered and exported, and every gate is green.

**Acceptance Criteria**

52. `src/lib/components/card/RgxCard.tsx`, `src/lib/components/card/card.component.css`, `src/lib/components/container/RgxContainer.tsx`, `src/lib/components/empty-state/RgxEmptyState.tsx` and `src/lib/components/empty-state/empty-state.component.css` SHALL be absent, and `RgxCard`, `RgxContainer` and `RgxEmptyState` SHALL NOT be exported from `src/lib/components/index.ts` or `src/lib/public-apis.ts`.
53. WHEN the engine renders a crud-form column in `RgxLayout` or a stepped-form page in `RgxSteppedForm` THEN the wrapper SHALL be `DecafCard` with `size={cardBody}` and `boxShadow={cardType === 'shadow' ? 'default' : 'none'}`; the demo pages SHALL import and render `DecafCard`/`DecafEmptyState` with the equivalent props; `RgxList` and `RgxTable` SHALL render `DecafEmptyState` passing translation keys for `title`/`subtitle`, `searchValue` on search, `icon`, `showIcon`, `buttonText`, `buttonLink` and `onButton`; the existing component, engine and behavior specs SHALL stay green.
54. `src/lib/components/index.ts` SHALL export the thirteen R07 components (`DecafCard`, `DecafCardTitle`, `DecafCardSubtitle`, `DecafCardDescription`, `DecafCardMeta`, `DecafContainer`, `DecafAlert`, `DecafEmptyState`, `DecafImage`, `DecafImageGrid`, `DecafResponsiveImage`, `DecafTwoColumnImageGrid`, `DecafThreeColumnImageGrid`), `src/lib/components/register-defaults.ts` SHALL register the eight tags `ngx-decaf-card`, `ngx-decaf-card-title`, `ngx-decaf-card-subtitle`, `ngx-decaf-card-description`, `ngx-decaf-card-meta`, `ngx-decaf-container`, `ngx-decaf-alert` and `ngx-decaf-empty-state`, and `tests/unit/rendering.spec.tsx` SHALL assert the added tags; `tests/unit/surface.spec.ts` SHALL list the thirteen new components and neither removed name.
55. A contract spec at `tests/unit/components/surfaces-contract.spec.tsx` SHALL prove for the thirteen R07 components: the folder component, story, README and spec files exist; every R07 `theme.ts` imports only types; every component renders under `StrictMode` and with `renderToStaticMarkup` without `window` (the empty state included with its `IonSpinner`); no component source calls `forwardRef`; the six shared types are exported; the six grid assets exist; and the five removed legacy files are absent.
56. A theme parity spec at `tests/unit/components/surfaces-theme-parity.spec.ts` SHALL prove every R07 theme constant deep-equals its for-angular entry at `../for-angular` `dade7939`: `cardTheme` (with `bodyWrap` compared for all 5 `CardSize` values), `cardMetaTheme`, `cardSubtitleTheme`, `cardTitleTheme`, `cardDescriptionTheme`, `CARD_COLOR_CLASSES`, `CARD_BORDER_SHADES`, `containerTheme`, `ContainerSizeClasses`, `ContainerVerticalPaddingClasses`, `ContainerVerticalPaddingClass`, `alertTheme`, `ALERT_ASSERTIVE_COLORS`, `emptyStateTheme`, `imageTheme`, `imageGridTheme`, `responsiveImageTheme`, `twoColumnImageGridTheme` and `threeColumnImageGridTheme`.
57. The security specs SHALL stay green with the new components: `tests/unit/security-f2-html-sinks.spec.tsx` SHALL probe `DecafCardDescription` content and `DecafEmptyState` subtitle for XSS and SMIL payloads; `tests/unit/security-f3-url-allowlist.spec.tsx` SHALL probe `DecafEmptyState` buttonLink, `DecafCard` href/image and `DecafImage` src allowlists; `tests/integration/fa1-empty-state-xss.spec.tsx` SHALL prove every payload stays inert through `RgxList`, `RgxTable` and `DecafEmptyState` and appears as literal text in the subtitle; `tests/unit/barcode-sink-gate.spec.tsx` and `tests/integration/fa2-svg-sanitizer.spec.tsx` SHALL remain unchanged and green.
58. The gates `npm run lint`, `npx tsc --noEmit -p tsconfig.json`, `npm run test:all`, `npm run build:prod && npm run test:lib`, `npm run test:circular`, `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` and `npm run build-storybook` SHALL exit 0; `lib/assets/images/grid-image/image-01.svg` SHALL exist after `npm run build:prod`; and the stories SHALL be opened in light and dark in Storybook with the check recorded in `REPORT.md` (screenshots not committed, POLICY gates).

## Out of scope

| Excluded | Why |
| --- | --- |
| Rewriting `RgxLayout`, `RgxSteppedForm`, `RgxList`, `RgxTable`, `RgxModal` or the demo pages beyond the import and call update | R08, R13, R14, R33 and the modal row own those rewrites; W2 allows R07 only the caller update its deletion forces |
| `RgxToast`, `RgxSpinner` services and the modal/offcanvas components | R09 owns the overlays; R07 only adds the alert and its shared toast types (`ToastLayout`, `ToastColor`, `IToastButton`, `IToastEventDetail`) |
| The `toast` component story and `Toast` theme | The toast stays legacy until R09; `alertTheme` is the only theme copied here |
| React Router `useNavigate` integration for card internal routes | R15 owns the route integration; R07 uses the R02 `RgxRouterService` through `useRgxBase` |
| Rewriting the legacy `decaf-highlight` search markup of `RgxList`/`RgxTable` | R14 owns the list/table rewrite; R07 only moves their empty-state call to `DecafEmptyState` |
| Additional Ionic elements in R07 components beyond the empty-state spinner | POLICY I3 lists only the spinner for R07; C12 adds none |
| `src/diagrams/**` | Out of the program (AD-010, W8) |

## Assumptions

| Assumption | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Shared types edit timing | `src/lib/shared/types.ts` (W3) is edited in S1, before the last commit | Every R07 `theme.ts` and props type imports the new unions; R06 recorded the same forced early W3 edit | y |
| React DOM ref forwarding | `DecafCard`, `DecafAlert`, `DecafEmptyState` and `DecafContainer` accept the React 19 `ref` prop and attach it to their root DOM element | React 19 allows `ref` as a prop (C9 forbids `forwardRef`) and `RgxNodeView` passes `node.ref`, so engine nodes resolve their host element (`findElement`) | y |
| Internal navigation | Card internal `href` and empty-state string `buttonLink` navigate through `useRgxBase().router` (`RgxRouterService.navigate`), with card state `{ navigationDirection }` and no React Router context requirement | R02 established `RgxRouterService` as the React router service; R15 owns the React Router route integration; history navigation works without a mounted router context | y |
| URL sink policy | Card `href` passes `safeHref` with `noopener noreferrer` hardening on `target="_blank"`; card image, image grid and fixed image `src` pass `safeImageSrc`; description content and empty-state subtitle pass `sanitizeHtmlContent`; empty-state string `buttonLink` passes `safeHref` before navigation | POLICY S1 requires every URL through `safeHref`/`safeImageSrc` and every `dangerouslySetInnerHTML` string through `sanitizeHtmlContent`; for-angular's card does not harden `rel`, the React kit does | y |
| Container and alert stylesheet placement | `src/lib/components/container/container.css` and `src/lib/components/alert/alert.css` are component-owned plain CSS imported by their stories and bundled into `lib/styles.css` | For-angular class strings must stay byte for byte (C2) and R05's compiled assets are generated or drift-checked; component CSS is the existing `src/lib/**/*.css` bundle input | y |
| Fixed grid assets shipping | Copy the six for-angular `grid-image` SVGs to `src/assets/images/grid-image/` and copy that folder in `scripts/bundle-styles.mjs` to `lib/assets/images/grid-image/` | The fixed demo components and their stories reference `/assets/images/grid-image/image-0N.svg`; for-react had no such folder and the `./assets/*` export expects it under `lib/assets/` | y |
| Image components registration | The five image components are not registered in `registerDefaultComponents` and carry no dark-mode reaction, like the for-angular components that lack `@Dynamic()` | The for-angular image components are plain standalone components with only the `theme` input; registering them would invent behaviour | y |
| React adaptations of Angular-only cases | Alert leave uses a local leaving state plus `animationend`/200 ms fallback; card has no `Router` DI requirement; the for-angular base-directive `@uionrender`/form-registry cases map to the React node/session contract (`findComponent`/`findElement`, translated props) | C11 requires listing for-angular cases that cannot apply to React with the reason in the row report; the React engine owns the node contract (R01) | y |
| Empty-state layout classes | The empty state adds Tailwind utilities `text-center` on the card, `mb-4 opacity-75` on the icon, `mt-3` on the action-button wrapper and `flex justify-center empty:min-h-8` on the spinner wrapper, replacing the deleted `empty-state.component.css` host rules; `dcf-color-<color>` tokens are kept verbatim even though the compiled theme defines no such class | C4 requires Tailwind utilities and deletes the old CSS; `dcf-color-*` is a for-angular class contract kept for parity | y |
| Storybook visual check | Stories open in light and dark at phone and desktop widths; the check is recorded in `REPORT.md` without committed screenshots | POLICY gates say screenshots are not committed; AD-008 requires one story per component | y |

**Open questions:** none - all decisions are covered by the owner decisions in `workdocs/ai/specs/STATE.md`,
the POLICY rules and the assumptions above.

## Answers

- Owner's approval of the row (team mode, plan review waived): "Pronto, segue sem narrar. Só me diz X% de 100% feito, previsão, N horas. Commit puxa cada entrega." - the Approved line; the Assumptions rows and criteria below carry the defaults under the team-mode waiver.

## Differences from the source

None - the product matches the reference contracts; the React-specific adaptations (ref prop forwarding,
`RgxRouterService` navigation, safe URL/HTML sinks, component-owned CSS, alert leave state and the `theme` override
contract) come from POLICY S1/S2, C2/C3/C9 and the React platform and are recorded in `Landing` and `Assumptions`.

## Sources

- [POLICY.md](../for-react-new-pattern-program/POLICY.md) - E2, E4, E8, E11, C1-C12, I3, I6, S1, S2, W2, W3, W5, W6, W7, gates
- [STATE.md](../../STATE.md) - AD-005, AD-008, AD-014, AD-015 and the owner approval of remaining rows
- [roadmap.md](../for-react-new-pattern-program/roadmap.md) - row R07 deliverables and removals
- [inventory.md](../for-react-new-pattern-program/inventory.md) - R07 rows and the `dade7939` snapshot note
- for-angular `dade7939`: `src/lib/components/card/{card.component.ts,card.component.html,card.component.scss,card.component.spec.ts,card.stories.ts,theme.ts,README.md,card-base-directive.contract.spec.ts}`, `container/{container.component.ts,container.component.html,container.component.scss,container.component.spec.ts,container.stories.ts,theme.ts,README.md}`, `alert/{alert.component.ts,alert.component.html,alert.component.scss,alert.component.spec.ts,alert.stories.ts,theme.ts,README.md,alert-base-directive.contract.spec.ts}`, `empty-state/{empty-state.component.ts,empty-state.component.html,empty-state.component.scss,empty-state.component.spec.ts,empty-state.stories.ts,theme.ts,README.md}`, `image/{image.component.ts,image.component.html,image.component.spec.ts,image-theme.ts,image-grid.theme.ts,image.stories.ts,README.md,responsive-image/,two-column-image-grid/,three-column-image-grid/}`, `src/lib/shared/types.ts`, `src/lib/security-probes/fa1-empty-state-xss.probe.spec.ts`, `src/assets/images/grid-image/`
- `workdocs/ai/specs/.history/primitives/` - R06 plan, checks, REPORT, evidence and prompt style
- `workdocs/ai/specs/.history/styling-foundation/` - R05 plan, checks and REPORT style
- `/home/demerson/development/pdm/decaf/decaf-ts/for-angular/workdocs/ai/project/instructions.md` - component, styling and testing rules
- for-angular skills: `decaf-angular-component`, `decaf-angular-styling`, `decaf-angular-testing`, `decaf-angular-storybook`, `decaf-code-smells`
- `/home/demerson/development/saaskit/utils/ai/skills/spec-lean/references/plan.md` and `checks.md` - spec schema

## Skills

Repository-local skill first: `workdocs/ai/skills/decaf-react-component/SKILL.md` (R06 pattern: folder layout,
type-only `theme.ts` contract, props/output mapping, composition, accessibility, i18n, security, registration, README,
story and spec rules). Every skill that suits the row, collected from the global catalog and the for-angular reference
skills:

- `decaf-react-component` - the React component pattern every R07 component obeys (repository-local).
- `spec-lean` - plan, checks, proofs and the slice discipline of this row.
- `typescript` - typed props and unions, `import type`, barrels and the shared type module.
- `context7-mcp` - current React 19 `ref`-as-prop, `@ionic/react` 9 `IonSpinner` and Tailwind 4 utility facts before writing them.
- for-angular `decaf-angular-component` - component folder layout, `theme.ts` contract, shared-first reuse, README and naming rules (reference; Angular syntax does not apply).
- for-angular `decaf-angular-styling` - token family, dark variant on `dcf-palette-dark`, control-size tokens and no hard-coded values (reference).
- for-angular `decaf-angular-testing` - spec coverage against the reference cases, theme-slot DOM assertions, adapted from Vitest to Jest.
- for-angular `decaf-angular-storybook` - story coverage rule and canonical story set, adapted to React CSF3.
- for-angular `decaf-code-smells` - smells to keep out of the new component code.
- `frontend-design` - craft and self-critique pass; the analog and the kit win over aesthetics.
- `accessibility-audit` - WCAG 2.2 AA names, roles, keyboard paths, focus and contrast for the thirteen components.
- `security-check` - HTML, SVG and URL sinks (POLICY S1/S2) and the five security specs.
- `playwright-cli`, `playwright-tests` - the Storybook visual check and e2e reference for the UI row.
- `vitest` - reference only; Jest stays the runner.
- `code-reviewer` - the reviewer's review method; not used by the implementer.

## Complexity

- Score: 8
- Justification: thirteen React components with copied theme contracts, three legacy component removals with caller
  migration across shared files, two ported utility sheets, six copied assets, one packaging script edit,
  5 one-way doors, about 60 checks and about 95 changed files; wide UI/accessibility/security surface with
  cross-row caller updates, but no data migration or engine rewrite.

## Regression test

required: the existing `tests/unit/surface.spec.ts`, `tests/unit/rendering.spec.tsx`,
`tests/unit/components.spec.tsx`, `tests/unit/components-behavior.spec.tsx`,
`tests/unit/components/theme-contract.spec.tsx`, `tests/unit/engine/contract/*` and the five security specs
(`security-f2-html-sinks`, `security-f3-url-allowlist`, `barcode-sink-gate`, `fa1-empty-state-xss`,
`fa2-svg-sanitizer`) guard the root surface, the registered tags, the layout/stepped-form/list/table behavior, the R06
component pattern and the HTML/URL/SVG sanitizers this row changes; the new `tests/unit/components/` specs, the
`surfaces-contract.spec.tsx` and `surfaces-theme-parity.spec.ts` guard the thirteen new component contracts, the
theme parity with for-angular, the theme overrides, the shared surface types, the removals and the copied assets;
`npm run build:prod && npm run test:lib` and `npm run build-storybook` guard the emitted package surface, the copied
assets and the stories.
