# Primitives

**Approved**: 2026-12-29 - user: "Pronto, segue sem narrar. Só me diz X% de 100% feito, previsão, N horas. Commit puxa cada entrega." (team mode: plan review waived; verification is the team reviewer's)

Row R06 of [the program roadmap](../for-react-new-pattern-program/roadmap.md). Rules: [POLICY.md](../for-react-new-pattern-program/POLICY.md).
Checks: [checks.md](checks.md). Reference: for-angular `dade7939` (`DECAF-26_newForAngular`; moved from `b618a724`; the
R06 reference paths are unchanged between the two commits - `evidence/reference-delta.md`).

## Problem

An application that uses `@decaf-ts/for-react` has no component that follows the current for-angular contract: the
library ships no `DecafButton`, `DecafBadge`, `DecafSpinner`, `DecafLoading`, `DecafProgress`, `DecafText`,
`DecafLink` or `DecafLogo`, no `theme.ts` class map with a `theme` override prop, no component README, no story and no
component spec under `tests/unit/components/`. The only primitive present is `RgxIcon` (`src/lib/components/icon/RgxIcon.tsx`),
a legacy port with its own inline path map, its own `dcf-icon` CSS sheet and an image branch, plus
`RgxSvgDirective` (`src/lib/directives/RgxSvgDirective.ts`), an abstract Angular-shaped class. The shared palette and
size unions (`ElementColor`, `ElementFill`, `ElementShape`, `ElementSize`, `HTMLFormTarget`, `ILoadingEventDetail`)
that every component prop needs do not exist in for-react. `package.json` still pins the React peers at `^19.0.0`
instead of the owner's `>=19` (AD-009), and `workdocs/ai/skills/` holds no component skill, so the later component
rows R07 to R15 would each invent their own folder layout, theme map, props mapping, stories and specs.

The people who pay are application authors and the component rows R07 to R16: without the pattern every row diverges
from for-angular in props, themes, accessibility, translation and security. The evidence is the for-angular
component sources, specs, themes and READMEs at `dade7939` (`src/lib/components/{button,icon,badge,spinner,loading,progress,utils/logo}/`,
`src/lib/text/`, `src/lib/link/`, `src/lib/directives/svg/`), the current for-react icon, directive, barrels and
`package.json:255-257`.

When this ships, an application renders the nine primitives with the for-angular input names and default classes,
proves their theme overrides through the R05 `expectThemeOverrideRendered` helper, gets sanitized HTML/URL sinks and
WCAG 2.2 AA markup, and every later component row copies the finished button and the `decaf-react-component` skill.

## Shape

This reuses the existing `mergeTheme`/`ThemeOverride` helpers (`src/lib/utils/helpers.ts:35,1005`), the R05
`expectThemeOverrideRendered` helper (`src/lib/shared/theme-testing.ts:65`), the sanitizing sinks `safeHtml`,
`safeHref`, `safeImageSrc` and `sanitizeHtmlContent` (`src/lib/pipes/safe-html.tsx:37,152,168,284`), the
`RgxMediaService.loadSvg` sanitizer (`src/lib/services/RgxMediaService.ts:695`), the `useTranslate` and
`useRgxServices` hooks (`src/lib/services/RgxContext.tsx:98,161`), `useRgxBase`
(`src/lib/hooks/useRgxBase.ts:74`), the R05 Tailwind theme and compiled styles, the Storybook foundation
(`.storybook/main.ts:10-16`, `.storybook/preview.ts:12-31`) and the engine registry
(`src/lib/engine/ComponentRegistry.ts:42`, `src/lib/components/register-defaults.ts:34`); it duplicates none of
them. The rules that change an outcome (path allowlist, sanitization, URL allowlists, palette rule parsing, loading
lifecycle) run in the components and in `useRgxSvg`, reachable by Jest without a browser; the class strings live in
type-only `theme.ts` modules.

1. a consumer, story or engine node renders `DecafButton` (door 2, the pattern every primitive copies) with props, `theme` and `children`; the component
   reads `mergeTheme` (exists) for `resolvedTheme`, `useTranslate` (exists) for visible strings and
   `useRgxServices`/`useRgxBase` (exists) for the active language and scheme
2. `DecafButton` (door 2) builds class strings from `buttonTheme` (door 2), routes inline icon markup through
   `safeHtml` (exists), hrefs through `safeHref` (exists) and image sources through `safeImageSrc` (exists), and
   composes `DecafButton`/`DecafIcon`/`DecafSpinner` (door 2) for badge, link and loading
3. `DecafLoading` (door 2) drives its lifecycle through `DecafLoadingHandle` (door 4) and the
   `onWillPresent`/`onPresent`/`onWillDismiss`/`onDidDismiss` callbacks, with the duration timer and backdrop
   dismissal inside the component
4. `useRgxSvg` (door 3) resolves a local `.svg` path or the host `src`, calls `RgxMediaService.loadSvg` (exists)
   and writes the sanitized markup to the host element and to `markup`
5. `registerDefaultComponents` (exists) registers the nine `ngx-decaf-*` tags in `RgxComponentRegistry` (exists)
   and `DecafLogo` reads the brand paths from `window.ENV` (exists pattern in `RgxMenuService`)
6. out: `src/lib/public-apis.ts` (exists) exports the nine `Decaf*` components, `useRgxSvg` and the unions from
   `src/lib/shared/types.ts` (door 1); consumers import `@decaf-ts/for-react/styles.css` and the R05 sprite asset

```mermaid
flowchart TD
    A["consumer, story or engine node"] -->|1| B["DecafButton (door 2)"]
    B -->|1| C["mergeTheme (exists)"]
    B -->|1| D["useTranslate (exists)"]
    B -->|1| E["useRgxServices and useRgxBase (exists)"]
    B -->|2| F["buttonTheme (door 2)"]
    B -->|2| G["safeHtml, safeHref, safeImageSrc (exists)"]
    B -->|2| H["DecafButton, DecafIcon, DecafSpinner (door 2)"]
    H -->|3| I["DecafLoading (door 2)"]
    I -->|3| J["DecafLoadingHandle (door 4)"]
    K["useRgxSvg (door 3)"] -->|4| L["RgxMediaService.loadSvg (exists)"]
    M["registerDefaultComponents (exists)"] -->|5| N["RgxComponentRegistry (exists)"]
    O["window.ENV (exists)"] -->|5| P["DecafLogo (door 2)"]
    B -->|6| Q["src/lib/public-apis.ts (exists)"]
    Q -->|6| R["src/lib/shared/types.ts (door 1)"]
```

**Changes underneath**

| Front | What changes |
| --- | --- |
| domain | `RgxIcon` meant a legacy inline-path/image icon; `DecafIcon` now means the Tabler sprite icon with the `ion-icon`-compatible inputs and themed fill containers; `RgxSvgDirective` meant an abstract Angular-shaped class; `useRgxSvg` now means the hook that inlines a sanitized local SVG; `elementClass` stays the derived class string of each component; the eight remaining components are new names |
| dependencies and peers | `package.json` `peerDependencies.react` and `peerDependencies.react-dom` change from `^19.0.0` to `>=19` (AD-009); no package is added or removed |
| stored data | nothing to migrate - no persisted schema, storage key or repository record changes; `dcf-color-scheme` stays the only scheme key and it is R02's |
| readers | `RgxEmptyState`, `RgxListItem` and `demo/components/ProductItem.tsx` read `DecafIcon`; `registerDefaultComponents`/`RgxComponentRegistry` readers and `tests/unit/rendering.spec.tsx` see the nine `ngx-decaf-*` tags; `tests/unit/surface.spec.ts`, `tests/unit/engine/core/exports.spec.ts`, `tests/unit/security-f3-url-allowlist.spec.tsx`, `tests/unit/components-behavior.spec.tsx` and `tests/integration/fa2-svg-sanitizer.spec.tsx` read the renamed/removed symbols; rows R07-R15 read the nine themes and the `decaf-react-component` skill |

Data: none - the components render props and static SVG assets; no stored entity, schema or browser key is written.

## Surface

None - the components are package exports; their prop contracts are the `Landing` doors and the `Criteria` sections.

## Landing

| One-way door | Literal shape | Alternative rejected |
| --- | --- | --- |
| 1. Shared component unions module | `src/lib/shared/types.ts` exports `ElementColor = 'transparent' \| 'default' \| 'primary' \| 'secondary' \| 'tertiary' \| 'success' \| 'warning' \| 'info' \| 'danger' \| 'light' \| 'medium' \| 'dark' \| 'error'`; `ElementFill = 'clear' \| 'light' \| 'outline' \| 'solid'`; `ElementShape = 'round' \| 'circled' \| 'rounded-full' \| 'rounded-lg' \| ''`; `ElementSize = (typeof ElementSizes)[keyof typeof ElementSizes]` from `@decaf-ts/ui-decorators`; `HTMLFormTarget = '_blank' \| '_self' \| '_parent' \| '_top' \| string`; `ILoadingEventDetail<T = unknown> { data?: T; role?: string }`; `src/lib/public-apis.ts` re-exports the module; component `theme.ts` and props import from `../shared/types` | Extending `src/lib/engine/types.ts` (R01's file, outside this row's allowed surface and engine vocabulary) or a split `shared/contract/*` module tree (six types do not need four files; the program copies the for-angular layout) |
| 2. React component pattern and theme contract | Folder `src/lib/components/<name>/` with `Decaf<Name>.tsx`, `theme.ts`, `README.md`, `Decaf<Name>.stories.tsx`; `src/lib/text/`, `src/lib/link/` and `src/lib/components/utils/logo/` keep those reference directory names; spec at `tests/unit/components/<name>.spec.tsx`. `theme.ts` exports `I<Name>Theme` and `<name>Theme` as `as const satisfies I<Name>Theme` (plus the component unions and `progressSizes`/`spinnerLoadingKey` where the reference has them) and contains only `import type` statements. Each component is a function component with no `forwardRef`; props keep the for-angular input names, defaults and unions; `children` replaces projected content; Angular outputs become callback props `on` + name without `Event` (`clickEvent` -> `onClick`, `willPresentEvent` -> `onWillPresent`, `presentEvent` -> `onPresent`, `willDismissEvent` -> `onWillDismiss`, `didDismissEvent` -> `onDidDismiss`); common optional props `className`, `locale`, `uid`; `theme?: ThemeOverride<I<Name>Theme>` rendered from `mergeTheme(<name>Theme, theme)`; tags stay `ngx-decaf-*` and are registered in `registerDefaultComponents` | Angular-shaped class components with signal-like model objects (`isOpen.set(...)`), or keeping the `Rgx` prefix and the legacy folder layout (breaks C6/C9/E7/E8, Storybook Controls and `expectThemeOverrideRendered`); local per-component theme copies without `mergeTheme` (breaks C2) |
| 3. `useRgxSvg` hook replacing `RgxSvgDirective` | `src/lib/hooks/useRgxSvg.ts` exports `IRgxSvgOptions { path?: string; mediaService?: RgxMediaService }`, `IRgxSvg { ref: (element: HTMLElement \| null) => void; markup: string }` and `useRgxSvg(options?: IRgxSvgOptions): IRgxSvg`; path resolves from `options.path?.trim()` then the attached element's `src` attribute; only paths matching `/^\/?[\w./-]+\.svg(?:\?[\w=&.-]*)?$/i` without a scheme, `//`, `..` or `\` load; load calls `RgxMediaService.loadSvg(path, element)` and exposes the sanitized result in `markup`; a stale result after unmount or change is ignored; `src/lib/directives/RgxSvgDirective.ts` is deleted and `src/lib/directives/index.ts` drops its export | Keeping the abstract directive class beside the hook (W6 forbids an alias and the React tree has no subclass left) or a wrapper component that renders markup (components that need an inline SVG use `DecafIcon`; the hook covers the attribute-directive role, E10) |
| 4. `DecafLoading` lifecycle and handle | `DecafLoading` props keep `spinner` (`undefined` = `crescent`, `null` = no spinner), `spinnerColor='primary'`, `message`, `className`, `showBackdrop=true`, `backdropDismiss=false`, `duration=0`, `translucent=false`, `animated=true`, `keyboardClose=true`, `overlayIndex=0`, `id`, `htmlAttributes`, `isOpen=false`, `locale`, `uid`, `theme`, callbacks `onWillPresent`, `onPresent`, `onWillDismiss`, `onDidDismiss`, `onIsOpenChange`; a React 19 `ref` prop exposes `DecafLoadingHandle { present(): Promise<void>; dismiss(data?: unknown, role?: string): Promise<boolean>; willDismiss<T = unknown>(): Promise<ILoadingEventDetail<T>>; didDismiss<T = unknown>(): Promise<ILoadingEventDetail<T>> }`; message id `loading-<overlayIndex>-msg`; translation keys `component.loading.loading` and `component.loading.dismiss`; status text in an `sr-only` span | A declarative-only overlay with no imperative API (`NgxSpinner` parity needed by R09) or an engine-hosted overlay service now (R09 owns the spinner service and `getSpinner`); Angular `animate.leave` DOM hold (React has no native leave binding; `animated` drives Tailwind transition classes and the overlay unmounts on close) |
| 5. React 19 peer range | `package.json` `"peerDependencies": { "react": ">=19", "react-dom": ">=19", ... }`; `tests/unit/engine/core/exports.spec.ts` asserts `>=19` | Keeping `^19.0.0` (AD-009 records `>=19`) or `>=19 <20` (not the owner's literal decision) |
| 6. Repository component skill | `workdocs/ai/skills/decaf-react-component/SKILL.md`: mode and scope of the skill, folder layout, `theme.ts` contract, props/output mapping, common props, composition, accessibility/i18n/security rules, registration, README/story/spec paths, testing commands and the button evidence it was written from; it is the first repository skill (AD-013) | Deferring the skill to R00 or R16 (the roadmap assigns it to R06, written from the finished button, and later rows load it first) |

- Nothing else in this change is hard to reverse (the components, hook and spec files are plain source; the theme
  constants are data; the peer range is one string).

## Criteria

### S1: shared contract, `useRgxSvg` and `RgxSvgDirective` removal (P1)

The shared component unions exist, `useRgxSvg` replaces the SVG directive with its allowlist and sanitizer intact, and
the directive is removed with its importers moved.

**Acceptance Criteria**

1. The `src/lib/shared/types.ts` module SHALL export `ElementColor`, `ElementFill`, `ElementShape`, `ElementSize`, `HTMLFormTarget` and `ILoadingEventDetail`, with `ElementColor` carrying the 13 for-angular members and `ElementFill` the 4 members, and `src/lib/public-apis.ts` SHALL re-export it.
2. `src/lib/hooks/useRgxSvg.ts` SHALL export `IRgxSvgOptions`, `IRgxSvg` and `useRgxSvg` with the shapes of door 3, the hooks barrel and root SHALL export `useRgxSvg`, and the hook SHALL return an empty `markup` and load nothing on the server without `window`.
3. WHEN `useRgxSvg` attaches an element and `path` (or the element `src` attribute when `path` is absent) is a local `.svg` asset THEN it SHALL call `mediaService.loadSvg(path, element)` once per path and expose the returned sanitized markup in `markup`.
4. IF the resolved path is empty, carries a URL scheme, starts with `//`, contains `..` or `\`, or does not match `/^\/?[\w./-]+\.svg(?:\?[\w=&.-]*)?$/i` THEN `useRgxSvg` SHALL NOT call `loadSvg` and `markup` SHALL stay `""`.
5. WHEN `useRgxSvg` loads an SVG containing `<script>`, `on*` handlers, `foreignObject`, `javascript:` or `data:` hrefs, or `animate`/`set` elements THEN none of it SHALL reach the DOM and benign same-origin SVG markup SHALL be injected.
6. WHEN the element detaches or the path changes before a load resolves THEN `useRgxSvg` SHALL ignore the stale result and SHALL NOT write it into the DOM or `markup`.
7. `RgxSvgDirective` SHALL be absent from `src/lib/directives/RgxSvgDirective.ts`, `src/lib/directives/index.ts` and the package root, and `tests/integration/fa2-svg-sanitizer.spec.tsx` and `tests/unit/components-behavior.spec.tsx` SHALL NOT import it.

### S2: `DecafButton` - the component pattern (P1)

The button exists in the component pattern, composes the sanitized sinks and is the proof every later row copies.

**Acceptance Criteria**

8. `src/lib/components/button/` SHALL contain `DecafButton.tsx`, `theme.ts`, `README.md` and `DecafButton.stories.tsx`, the spec SHALL live at `tests/unit/components/button.spec.tsx`, and `theme.ts` SHALL export `IButtonTheme`, `ButtonExpand`, `ButtonFlex`, `ButtonSize`, `ButtonType`, `ButtonHasPopup`, `ButtonTarget` and `buttonTheme` with only `import type` imports.
9. `DecafButton` SHALL be a function component with no `forwardRef` whose props keep the for-angular names, defaults and unions (`color='primary'`, `fill='solid'`, `size='default'`, `shape=''`, `expand='default'`, `flex='none'`, `strong=false`, `disabled=false`, `autofocus=false`, `type='button'`, `form`, `href`, `target`, `rel`, `download`, `label`, `startIcon`, `endIcon`, `ariaLabel`, `aria-label`, `ariaDescribedBy`, `ariaExpanded`, `aria-expanded`, `ariaHasPopup`, `aria-haspopup`, `ariaControls`, `ariaPressed`, `tabIndex`, `unstyled`, `className`, `locale`, `uid`, `theme`, `children`, `onClick`).
10. WHEN `href` is set THEN `DecafButton` SHALL render one `<a>` carrying the sanitized `href`, `target`, `rel` and `download` and no `<button>`; otherwise it SHALL render one `<button>` carrying `type`, `disabled` and `form`; `type` SHALL render as `button` unless the prop is `button` or `submit`.
11. IF `disabled` is true THEN a button SHALL be natively disabled and an anchor SHALL omit `href`, carry `aria-disabled="true"` and `tabindex="-1"` and prevent the click, and neither branch SHALL call `onClick`; WHEN an enabled control is clicked THEN `onClick` SHALL be called once with the native event.
12. WHEN `target="_blank"` THEN `rel` SHALL contain `noopener` and `noreferrer` merged with caller tokens without duplicates, and WHEN no token remains THEN the control SHALL omit the `rel` attribute.
13. The control class list SHALL contain the tokens of `buttonTheme.base`, `expand[expand]`, `flex[flex]`, `shape[round|default]`, `weight[bold|regular]`, `size[size]` (omitted when `shape='round'`), `color[color][fill]`, `interaction[disabled|enabled]` and `className` in that order, and SHALL equal `className` alone when `unstyled` is true.
14. The button spec SHALL render all 52 `ElementColor × ElementFill` pairs, the 3 sizes, 3 expands, 4 flex values, 2 shapes, 2 weights and 2 interactions through the DOM reading the class strings from `buttonTheme`, and SHALL include every for-angular `button.component.spec.ts` case that applies to React.
15. WHEN `ariaLabel` or `aria-label` is set THEN the inner control SHALL carry the translated `aria-label` and it SHALL win over `label`; WHEN only `label` is set THEN the translated label SHALL replace `children` and name the control; WHEN neither is set THEN no `aria-label` attribute SHALL be emitted; a language change SHALL re-render both.
16. `aria-describedby`, `aria-expanded`, `aria-controls`, `aria-haspopup`, `aria-pressed`, `tabindex` and `autofocus` SHALL reach the inner control only when defined, accepting both the camelCase and kebab props for `aria-label`, `aria-expanded` and `aria-haspopup`.
17. `startIcon` and `endIcon` SHALL render sanitized markup (`sanitizeHtmlContent`) before and after the content on both branches, an injected `<script>` or `onerror` payload SHALL be stripped, and a `javascript:` `href` SHALL NOT reach the DOM because the value passes `safeHref`.
18. The button's spec SHALL prove the `theme` override reaches every theme leaf through `expectThemeOverrideRendered`, restore the defaults, and keep the focus-visible ring classes from `buttonTheme.base` on both branches.

### S3: `DecafIcon` rewrite and `DecafBadge` (P1)

The legacy icon is replaced by the sprite `DecafIcon` with its callers moved, and the badge composes it.

**Acceptance Criteria**

19. `src/lib/components/icon/` SHALL contain `DecafIcon.tsx`, `theme.ts`, `README.md` and `DecafIcon.stories.tsx`; `RgxIcon.tsx` and `icon.component.css` SHALL be deleted; the spec SHALL live at `tests/unit/components/icon.spec.tsx`.
20. `DecafIcon` SHALL accept `name=''`, `spritePath='assets/icons-sprites.svg'`, `color`, `size`, `stroke=1.5`, `flipRtl=false`, `borders=false`, `fill`, `shape`, `ariaLabel=''`, `button=false`, `disabled=false`, `type='button'`, `className`, `locale`, `uid`, `theme` and `onClick`.
21. WHEN `name` starts with `ti-` THEN the prefix SHALL be stripped; the SVG SHALL carry the `tabler-icon ti tabler-icon-<name> ti-<name>` classes and one `<use>` whose `href` is `${spritePath}#tabler-<name>` validated by `safeHref`; WHEN `ariaLabel` is set THEN the SVG SHALL carry `role="img"` and `aria-label`, otherwise `aria-hidden="true"`; the legacy `dcf-icon` and `dcf-icon-button` classes SHALL be absent.
22. Sizing SHALL live on the SVG: default 24, `small` 18, `large` 32, a number equal to its pixel size, a numeric string parsed, an unparsable string 24; `stroke` SHALL default to 1.5; `color` SHALL resolve to `var(--dcf-color-<color>, <color>)` on `stroke` and inline `color` unless a fill is active.
23. WHEN a fill is active (`fill`, else `borders` as `outline`) THEN the wrapper or button SHALL contain `iconTheme.fillBase`, `iconTheme.fill[fill][color]` (non-palette color falls back to `primary`) and the `iconTheme.shape[shape]` class, the inline color SHALL be suppressed, an explicit `fill` SHALL win over `borders`, and `shape` without a fill SHALL render no shape class.
24. The icon spec SHALL render all 28 `ElementFill × IconColor` pairs through the DOM reading `iconTheme.fill`, render the 2 shapes and keep the 4 fills under their keys, and the `theme` override SHALL reach every leaf.
25. WHEN `button` is true THEN `DecafIcon` SHALL render one `<button>` carrying `iconTheme.buttonFocus`, call `onClick` on an enabled click and SHALL NOT call it when disabled, and with a fill SHALL drop the box resets `bg-transparent`, `border-none` and `p-0` while keeping the margin and cursor resets; `flipRtl` SHALL add `flip-rtl`; a `javascript:` `spritePath` SHALL NOT bind to `<use>`.
26. `RgxEmptyState`, `RgxListItem` and `demo/components/ProductItem.tsx` SHALL import and render `DecafIcon` instead of `RgxIcon`, the three `RgxListItem` row-action icons SHALL keep an accessible name through `ariaLabel`, `tests/unit/surface.spec.ts` SHALL list `DecafIcon` and not `RgxIcon`, and `tests/unit/security-f3-url-allowlist.spec.tsx` SHALL NOT import `RgxIcon`.
27. `src/lib/components/badge/` SHALL contain `DecafBadge.tsx`, `theme.ts`, `README.md` and `DecafBadge.stories.tsx`; its props SHALL accept `fill='light'`, `shape='circled'`, `size='default'`, `color='primary'`, `content`, `startIcon`, `endIcon`, `ariaLive`, `className`, `locale`, `uid`, `theme` and `children`.
28. `DecafBadge` SHALL render one `<span>` carrying `badgeTheme.base`, `shape[shape]`, `size[size]`, `color[fill][color]` and `className`; `content` SHALL replace `children`; `aria-live` SHALL appear only when `ariaLive` is set; the spec SHALL walk all 28 fill × color pairs, the 3 sizes, 2 shapes and 4 fills, and the `theme` override SHALL reach every leaf.
29. `DecafBadge` `startIcon` and `endIcon` SHALL render a Tabler icon name through `DecafIcon` with `size="small"` and an inline `<svg` value through `sanitizeHtmlContent`, stripping any `<script>` or `onerror` payload.

### S4: `DecafSpinner`, `DecafLoading` and `DecafProgress` (P1)

The loading indicators and the value-driven progress bar exist with their reference contracts.

**Acceptance Criteria**

30. `src/lib/components/spinner/` SHALL contain `DecafSpinner.tsx`, `theme.ts`, `README.md` and `DecafSpinner.stories.tsx`; its props SHALL accept `name='crescent'`, `color='primary'`, `duration`, `paused=false`, `label`, `size`, `stroke=2`, `enableDarkMode=true`, `className`, `locale`, `uid` and `theme`; `theme.ts` SHALL export `SpinnerName`, `SpinnerSize`, `spinnerLoadingKey`, `ISpinnerTheme` and `spinnerTheme`.
31. `DecafSpinner` SHALL render a `role="status" aria-live="polite"` wrapper containing `spinnerTheme.base`, `spinnerTheme.color[color]`, `className` and the size class (`small` `h-4 w-4`, default `h-6 w-6`, `large` `h-8 w-8`; a numeric size SHALL render inline pixel width and height and no size class), and the spec SHALL render all 13 `ElementColor` keys and 5 size cases.
32. The crescent variant SHALL render a track circle with `crescentTrack` and an accent arc whose radius shrinks with `stroke`, with `variants.crescent` on the SVG; `dots` SHALL apply `variants.dots` to its three circles and not the SVG; `pulse` SHALL apply `variants.pulse` to its circle; an unknown `name` SHALL render `crescent`.
33. `duration` SHALL set `animation-duration` in milliseconds and `paused` SHALL set `animation-play-state` to `paused` or `running` on the animated elements, and both SHALL be absent from the unset state; `stroke` SHALL set the crescent stroke width and the dots radius.
34. The `sr-only` announcement SHALL be `label` verbatim when set, otherwise the translated `component.spinner.loading` value and SHALL follow a language change; WHEN the active scheme is dark and `enableDarkMode` is true THEN the root SHALL carry `dcf-palette-dark`, and NOT when `enableDarkMode` is false; the `theme` override SHALL reach every leaf.
35. `src/lib/components/loading/` SHALL contain `DecafLoading.tsx`, `theme.ts`, `README.md` and `DecafLoading.stories.tsx`; its props and `DecafLoadingHandle` SHALL have the shape of door 4 with the defaults listed there.
36. Closed `DecafLoading` SHALL render nothing; WHEN open THEN it SHALL render the fixed overlay (`role="dialog"`, `aria-modal="true"`, `tabindex="-1"`, `dcf-palette-dark` on a dark scheme) with the optional backdrop, two `tabindex="-1"` `aria-hidden="true"` traps, a `role="status" aria-busy="true"` card carrying `loadingTheme.wrapper`, the spinner slot carrying `loadingTheme.spinnerBox` (`spinner=null` removes it; `undefined` renders `crescent`), the message carrying `loadingTheme.content` with id `loading-<overlayIndex>-msg`, and the `sr-only` translated status text.
37. `present()` SHALL call `onWillPresent` then `onPresent`, open the overlay and start the `duration` timer; a positive `duration` SHALL dismiss with the `timeout` role; `dismiss(data, role)` SHALL call `onWillDismiss` and `onDidDismiss` with `{ data, role }`, write `isOpen` false through `onIsOpenChange`, resolve `didDismiss()` and return `false` when nothing is presented; repeated or concurrent calls SHALL be no-ops.
38. `aria-labelledby` SHALL be present only while a non-blank `message` exists, a blank or changed `message` prop SHALL update the rendered text live, a backdrop click, Enter or Space SHALL dismiss with role `backdrop` only when `backdropDismiss` is true, and `htmlAttributes` SHALL apply to the root skipping `class`, `id` and `style`.
39. `animated=false` SHALL omit the transition classes, `translucent` SHALL apply the translucent treatment, `keyboardClose` SHALL blur the active element on present, and the `theme` override SHALL reach every leaf.
40. `src/lib/components/progress/` SHALL contain `DecafProgress.tsx`, `theme.ts`, `README.md` and `DecafProgress.stories.tsx`; `theme.ts` SHALL export `ProgressLabelPosition`, `ProgressSize`, `IProgressPaletteEntry`, `IProgressTheme`, `progressTheme` and `progressSizes`; its props SHALL accept `value=0`, `max=100`, `indeterminate=false`, `label`, `gradient=false`, `palette=[]`, `labelPosition='above'`, `size='default'`, `ariaLabel`, `ariaLabelledBy`, `className`, `enableDarkMode=true`, `uid`, `locale` and `theme`.
41. `DecafProgress` SHALL clamp a determinate value into `0..resolvedMax` (invalid `max` -> 100, invalid `value` -> 0), render `role="progressbar"` with `aria-valuemin="0"`, `aria-valuemax`, `aria-valuenow` and rounded `aria-valuetext`, omit `aria-valuenow` and `aria-valuetext` when indeterminate, and name it from `ariaLabel`, else `ariaLabelledBy`, else `label`.
42. `labelPosition` SHALL render the percent at the end (`outside`), inside the fill (`inside`) or not at all (`above`), never when indeterminate, and the visible `label` SHALL stay above the bar for every position; every `ProgressSize` (5) SHALL map to `progressSizes` with `default` at `h-2` and an unknown size falling back to `default`, and `gradient` SHALL select the gradient slot only when true.
43. `palette` SHALL compare each rule (`<`, `<=`, `>`, `>=` against the rounded displayed percent) in declaration order, let the first match win, skip an unparsable rule or empty colour, apply a hex colour inline and a class colour as tokens with exactly one colour source, and leave indeterminate progress on its own slot.
44. The progress spec SHALL render every theme slot and union key through the DOM, prove the dark palette class follows `enableDarkMode`, and prove the `theme` override reaches every leaf.

### S5: `DecafText`, `DecafLink` and `DecafLogo` (P1)

The text, link and brand primitives exist with their reference contracts and environment resolution.

**Acceptance Criteria**

45. `src/lib/text/` SHALL contain `DecafText.tsx`, `theme.ts`, `README.md` and `DecafText.stories.tsx`; its props SHALL accept `color='primary'`, `size='none'`, `transform='none'`, `content`, `className`, `uid`, `enableDarkMode=true`, `locale`, `theme` and `children`; it SHALL render one `<span>` carrying `textTheme.base`, `color[color]`, `size[size]`, `transform[transform]`, `className` and `id={uid}` when non-empty; `content` SHALL win over `children`; the spec SHALL walk all 14 union keys, prove the dark class follows `enableDarkMode` and prove the `theme` override reaches every leaf.
46. `src/lib/link/` SHALL contain `DecafLink.tsx`, `theme.ts`, `README.md` and `DecafLink.stories.tsx`; its props SHALL accept `color='primary'`, `size='none'`, `mode='text'`, `href`, `target`, `rel`, `disabled=false`, `className`, `locale`, `uid`, `theme` and `children`.
47. `DecafLink` SHALL render `text` mode as one `<a>` with `linkTheme.base`, `mode.text`, `color[color]`, `size[size]`, state and `className`; `none` mode as one `<a>` with `base`, `mode.none`, state and `className`; `button` mode as `DecafButton` with `color`, the mapped `size` (`small`/`large` kept, `none`/`medium` -> `default`), `href`, `target`, `resolvedRel` and `disabled`; the spec SHALL render all 3 modes and 11 color/size keys from `linkTheme`.
48. `DecafLink` SHALL append `noopener noreferrer` for `target="_blank"` without duplicates, pass `href` through `safeHref` so a `javascript:` value never reaches the DOM, and WHEN disabled SHALL omit `href`, set `aria-disabled="true"` and `tabindex="-1"`, prevent the click and the Enter default; the root SHALL carry `dcf-palette-dark` on a dark scheme and the `theme` override SHALL reach every leaf.
49. `src/lib/components/utils/logo/` SHALL contain `DecafLogo.tsx`, `theme.ts`, `README.md` and `DecafLogo.stories.tsx`; its props SHALL accept `collapsed=false`, `title=''`, `alt`, `subtitle=''`, `iconSrc`, `logoSrc`, `logoSrcDark`, `logoWidth`, `logoHeight`, `iconSize`, `className`, `locale`, `uid` and `theme`.
50. `DecafLogo` SHALL resolve each image source on its own from the input (an explicit `undefined` falls through), then `window.ENV.logo` (`icon`, `src`, `srcDark` then `src`) only for non-empty strings, then the built-ins `assets/images/decaf-logo-icon.svg`, `assets/images/decaf-logo.svg` and `assets/images/decaf-logo-white.svg`; every resolved source SHALL pass `safeImageSrc` and a rejected value SHALL fall back to the built-in asset; `alt` SHALL be `alt ?? (title || 'Logo')`, preserving an explicit empty `alt`.
51. `DecafLogo` SHALL render the root with `logoTheme.root`, `className` and the CSS properties `--dcf-logo-icon-w` and `--dcf-logo-logo-w` (fallbacks `calc(var(--dcf-control-height) * 2 / 3)` and `calc(var(--dcf-control-height) * 7 / 3)`, a number as pixels, a string as given); collapsed SHALL use `iconCollapsed`, `stackCollapsed`, `fullCollapsed`, `textCollapsed` and expanded `iconExpanded`, `stackExpanded`, `fullExpanded`, `textExpanded`; each settled state SHALL expose one accessible image through the theme visibility classes and the light/dark images SHALL use `logoLight`/`logoDark` or the `*Sized` slots when dimensions are explicit; `title` and `subtitle` SHALL render only when non-empty; the spec SHALL render every theme slot, prove the dark class on the root and prove the `theme` override reaches every leaf.

### S6: skill, registration, exports, peers and gates (P1)

The pattern is documented, registered and exported, the peer contract is updated and every gate passes.

**Acceptance Criteria**

52. `workdocs/ai/skills/decaf-react-component/SKILL.md` SHALL document the React component pattern written from the finished button: scope and modes, folder layout, `theme.ts` contract, props and callback mapping, common props, composition, accessibility, i18n and security rules, registration, README/story/spec paths and testing commands.
53. `src/lib/components/index.ts` SHALL export the nine component modules and SHALL NOT export `RgxIcon`; `src/lib/components/register-defaults.ts` SHALL register `ngx-decaf-button`, `ngx-decaf-icon`, `ngx-decaf-badge`, `ngx-decaf-spinner`, `ngx-decaf-loading`, `ngx-decaf-progress`, `ngx-decaf-text`, `ngx-decaf-link` and `ngx-decaf-logo`; `tests/unit/rendering.spec.tsx` SHALL assert those tags.
54. A component contract spec SHALL prove for all nine components: the four pattern files and the spec exist; every `theme.ts` imports only types; every component renders under `StrictMode` and with `renderToString` without `window`; no component source calls `forwardRef`; and it SHALL prove the `decaf-react-component` skill exists.
55. A theme parity spec SHALL prove each of the 11 theme constants (`buttonTheme`, `iconTheme`, `badgeTheme`, `spinnerTheme`, `spinnerLoadingKey`, `loadingTheme`, `progressTheme`, `progressSizes`, `textTheme`, `linkTheme`, `logoTheme`) deep-equals its for-angular `theme.ts` entry at `../for-angular` `dade7939`.
56. `package.json` `peerDependencies.react` and `peerDependencies.react-dom` SHALL be `>=19`, `tests/unit/engine/core/exports.spec.ts` SHALL assert `>=19`, and `tests/unit/surface.spec.ts` SHALL list the nine `Decaf*` components and `useRgxSvg` and neither `RgxIcon` nor `RgxSvgDirective`.
57. The gates `npm run lint`, `npx tsc --noEmit -p tsconfig.json`, `npm run test:all`, `npm run build:prod && npm run test:lib`, `npm run test:circular`, `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` and `npm run build-storybook` SHALL exit 0, and the security specs `security-f2-html-sinks`, `security-f3-url-allowlist`, `barcode-sink-gate`, `fa1-empty-state-xss` and `fa2-svg-sanitizer` SHALL stay green.

## Out of scope

| Excluded | Why |
| --- | --- |
| R09 imperative `NgxSpinner`/`RgxSpinner` service and `getSpinner` engine helper | The roadmap assigns the spinner and toast services to R09; `src/lib/utils/RgxSpinner.ts` stays untouched in this row |
| Ionic elements in any R06 component | POLICY I3 lists no R06 component with an `ion-*` element; C12 adds none |
| Rewriting the legacy components that call `DecafIcon` (`RgxEmptyState`, `RgxListItem`, `demo/components/ProductItem.tsx`) | R07 and R14 own their rewrites; W2 limits R06 to the import and the call |
| `src/diagrams/**` and its `assets/tabler-sprite.svg` | Out of the program (AD-010, W8) |
| Component guide entries in a generated UI-skill catalog | for-react has no `build:ui-skill` pipeline yet; the row delivers the `decaf-react-component` skill only (AD-013) |
| Redocumenting the legacy `Rgx*` components | Each component row updates its own README when it rewrites the component |

## Assumptions

| Assumption | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Shared component unions location | new `src/lib/shared/types.ts` in the W3-shared folder, re-exported from the root | POLICY W3 lists `src/lib/shared/**` as shared; `src/lib/engine/types.ts` belongs to R01 and is engine vocabulary; decision A-P2 in `evidence/PROPOSALS.md` | n |
| Overlay React contract | function component with plain props, callback outputs and a React 19 `ref` prop exposing `DecafLoadingHandle`, `isOpen`/`onIsOpenChange`, Tailwind transition classes, immediate unmount on close | POLICY E7/E8/E9, C6 and C9; React has no `animate.leave` DOM hold and no `forwardRef`; decision B-P2 in `evidence/PROPOSALS.md` | n |
| Logo environment source | `window.ENV.logo` through `BrowserEnvKey` (the pattern `RgxMenuService` uses), only non-empty strings | for-react has no Angular DI `DECAF_ENVIRONMENT` token; R02 established `window.ENV` as the environment source | n |
| Inline icon markup security | `startIcon`/`endIcon` on button and badge go through `sanitizeHtmlContent` (`safeHtml`), not a sanitizer bypass | POLICY S1 puts every `dangerouslySetInnerHTML` string through `sanitizeHtmlContent`, overriding the for-angular `safeHtml` bypass; button and badge inline markup is sanitized on both branches | n |
| URL inputs | `href` on button/link passes `safeHref`; logo `src` values pass `safeImageSrc`; icon sprite href passes `safeHref` | POLICY S1 and S2 require `safeHref`/`safeImageSrc` for URLs; React has no Angular URL sanitizer | n |
| React DOM adaptations | badge renders one `<span>` with `className` appended after the generated classes; button delegates no host click because React renders the native control directly; an unparsable icon size string falls back to 24; engine-managed `handlers`/`events` model props are omitted because the node handle owns them (E4/E8) | React has no Angular host element or signal model; the for-angular spec cases that cannot apply to React are listed with this reason in the row report (C11) | n |
| Storybook stories and visual check | CSF3 `Meta`/`StoryObj` files from `@storybook/react-vite` beside each component, `npm run build-storybook` as a gate, visual check of the stories recorded in `REPORT.md` without committed screenshots | POLICY gates say screenshots are not committed; AD-008 requires one story per component and R05 wired Storybook | n |
| Skill ownership | R06 writes `workdocs/ai/skills/decaf-react-component/SKILL.md` although `scopes.json` maps `workdocs/ai/skills/` to R00 (pending) | The roadmap row R06 and AD-013 assign the skill to R06, written from the finished button; R00's `AGENTS.md` already exists | n |

**Open questions:** none - all decisions are covered by the owner decisions in `workdocs/ai/specs/STATE.md`, the
POLICY rules and the assumptions above.

## Differences from the source

None - the product matches the reference contracts; the two React-specific adaptations (sanitized inline icon markup
and Tailwind overlay transitions) come from POLICY S1 and the React platform and are recorded in `Landing` and
`Assumptions`.

## Sources

- [POLICY.md](../for-react-new-pattern-program/POLICY.md) - E2, E4, E7, E8, E9, E10, E11, E12, E13, C1-C12, I3, S1, S2, W2, W3, W5, W6, W7, gates
- [STATE.md](../../STATE.md) - AD-005, AD-008, AD-009, AD-013, AD-014, AD-015 and the owner approval of remaining rows
- [roadmap.md](../for-react-new-pattern-program/roadmap.md) - row R06 deliverables and removals
- [inventory.md](../for-react-new-pattern-program/inventory.md) - R06 rows and the `dade7939` snapshot note
- for-angular `dade7939`: the R06 component sources, themes, specs, stories and READMEs listed in `evidence/reference-delta.md`; `src/lib/shared/types.ts`, `src/lib/engine/types.ts`, `src/lib/components/theme-contract.spec.ts`, `src/lib/security-probes/fa2-svg-sanitizer.probe.spec.ts`
- `workdocs/ai/specs/.history/styling-foundation/` - R05 plan, checks, REPORT and evidence style
- `workdocs/ai/specs/.history/data-and-transactions/` - R04 plan, checks and evidence style
- `/home/demerson/development/pdm/decaf/decaf-ts/for-angular/workdocs/ai/project/instructions.md` - component, styling and testing rules
- for-angular skills: `decaf-angular-component`, `decaf-angular-styling`, `decaf-angular-testing`, `decaf-angular-storybook`, `decaf-code-smells`
- `/home/demerson/development/saaskit/utils/ai/skills/spec-lean/references/plan.md` and `checks.md` - spec schema

## Skills

Repository-local skills: `workdocs/ai/skills/` holds none before this row; R06 creates
`workdocs/ai/skills/decaf-react-component/SKILL.md` from the finished button (AD-013) and the implementer loads it from
S6 on. Every skill that suits the row, collected from the global catalog and the for-angular reference skills:

- `spec-lean` - plan, checks, proofs and the slice discipline of this row.
- `typescript` - typed props and unions, `import type`, barrel exports and the shared type module.
- `context7-mcp` - current React 19 ref-as-prop, Storybook 10 CSF3 and Tailwind 4 utility facts before writing them.
- for-angular `decaf-angular-component` - component folder layout, `theme.ts` contract, shared-first reuse, README and naming rules (reference; Angular syntax does not apply).
- for-angular `decaf-angular-styling` - token family, dark variant on `dcf-palette-dark`, control-size tokens and no hard-coded values (reference).
- for-angular `decaf-angular-testing` - spec coverage against the reference cases, theme-slot DOM assertions, adapted from Vitest to Jest.
- for-angular `decaf-angular-storybook` - story coverage rule and canonical story set, adapted to React CSF3.
- for-angular `decaf-code-smells` - smells to keep out of the new component code.
- `frontend-design` - craft and self-critique pass; the analog and the kit win over aesthetics.
- `accessibility-audit` - WCAG 2.2 AA names, roles, keyboard paths, focus and contrast for the nine components.
- `security-check` - HTML, SVG and URL sinks (POLICY S1/S2) and the five security specs.
- `playwright-cli`, `playwright-tests` - the Storybook visual check and e2e reference for the UI row.
- `vitest` - reference only; Jest stays the runner.
- `code-reviewer` - the reviewer's review method; not used by the implementer.

## Complexity

- Score: 7
- Justification: nine React components with copied theme contracts and exhaustive union walks, one sanitizing SVG hook
  replacing a directive, shared palette unions, a new repository skill, one peer range change, sanitized HTML/URL
  sinks and WCAG 2.2 AA markup across 70 changed files and 55 checks; wide UI/accessibility/security surface with
  cross-row caller updates, but no data migration or engine rewrite.

## Regression test

required: the existing `tests/unit/surface.spec.ts`, `tests/unit/engine/core/exports.spec.ts`,
`tests/unit/rendering.spec.tsx`, `tests/unit/components-behavior.spec.tsx` and the five security specs
(`security-f2-html-sinks`, `security-f3-url-allowlist`, `barcode-sink-gate`, `fa1-empty-state-xss`,
`fa2-svg-sanitizer`) guard the root surface, the React peer range, the registered default tags, the legacy component
behaviours and the HTML/URL/SVG sanitizers this row modifies; the new `tests/unit/components/` and
`tests/unit/hooks/useRgxSvg.spec.tsx` specs guard the nine new component contracts, the theme parity with for-angular,
the theme overrides, `useRgxSvg` and the loading lifecycle; `npm run build:prod && npm run test:lib` and
`npm run build-storybook` guard the emitted package surface and the stories.
