---
name: decaf-react-component
description: Build or review a first-party Decaf React component in @decaf-ts/for-react following the R06 primitive pattern set by DecafButton. Use when adding a new component folder, copying a for-angular component to React, writing its theme.ts, story, README or spec, or registering a ngx-decaf-* tag.
---

# decaf-react-component

Repository skill for every first-party React component row after R06. The reference is the
finished `DecafButton` (`src/lib/components/button/`), which this skill was written from.

## Modes and scope

- **Authoring mode**: create a new component folder, theme, README, story and spec.
- **Review mode**: check a component diff against the contracts below.
- Out of scope: legacy `Rgx*` components (each row rewrites its own; see the roadmap) and
  `src/diagrams/**`.

## Folder layout

For a component exposed as a primitive:

- `src/lib/components/<name>/Decaf<Name>.tsx` - the function component and its props interface.
- `src/lib/components/<name>/theme.ts` - the `<name>Theme` class map and its unions/interfaces.
- `src/lib/components/<name>/README.md` - the consumer guide and gotchas.
- `src/lib/components/<name>/Decaf<Name>.stories.tsx` - CSF3 stories (`@storybook/react-vite`).
- `tests/unit/components/<name>.spec.tsx` - the contract spec.

The reference directory names are kept for `src/lib/text/`, `src/lib/link/` and
`src/lib/components/utils/logo/`.

## theme.ts contract

- Exports `I<Name>Theme` and `export const <name>Theme = { ... } as const satisfies I<Name>Theme`.
- Contains only `import type` statements: class strings are data, never runtime imports.
- Shared unions (`ElementColor`, `ElementFill`, `ElementShape`, `ElementSize`, `HTMLFormTarget`,
  `ILoadingEventDetail`) come from `src/lib/shared/types.ts`, never redeclared.
- Class strings are copied byte for byte from the for-angular reference `theme.ts` at the pinned
  commit; `tests/unit/components/theme-parity.spec.ts` deep-equals every theme constant.
- Dark variants live beside light classes in the same string (`dark:` utilities).
- A new union member is a compile error until every map entry covers it.

## Props and callback mapping

- Keeps the for-angular input names, defaults and unions. `children` replaces projected content.
- Angular outputs become callback props `on` + name without `Event`:
  `clickEvent` -> `onClick`, `willPresentEvent` -> `onWillPresent`, `presentEvent` -> `onPresent`,
  `willDismissEvent` -> `onWillDismiss`, `didDismissEvent` -> `onDidDismiss`,
  model writes -> `on<Prop>Change` (e.g. `onIsOpenChange`).
- Common optional props: `className`, `locale`, `uid`.
- Theme override: `theme?: ThemeOverride<I<Name>Theme>` rendered through
  `mergeTheme(<name>Theme, theme)`.
- Function components only: never call `forwardRef`; expose imperative APIs through a React 19
  `ref` prop and `useImperativeHandle` (see `DecafLoading` / `DecafLoadingHandle`).
- Read the active scheme and translation through `useRgxBase` / `useTranslate`; keep SSR safe
  (`window` guarded when read, e.g. `DecafLogo`'s `window.ENV.logo`).

## Composition

- Compose ready siblings through their props: `DecafBadge` uses `DecafIcon`, `DecafLoading` hosts
  `DecafSpinner`, `DecafLink` delegates `button` mode to `DecafButton`. No inline stand-ins.

## Accessibility, i18n and security

- WCAG 2.2 AA: semantic HTML first, unique accessible names (including the item name), an
  icon-only button has a translated `aria-label`, visible focus, full keyboard operation,
  `prefers-reduced-motion` respected.
- Every user-visible string resolves through `useTranslate`; unknown values fall back safely.
- Inline markup reaching `dangerouslySetInnerHTML` passes `sanitizeHtmlContent` (`safeHtml`);
  URLs pass `safeHref`; image sources pass `safeImageSrc`.
- `DecafLoading` keeps message id `loading-<overlayIndex>-msg`, the `sr-only` status text and the
  reserved-attribute filter for `htmlAttributes` (`class`, `id`, `style`).

## Registration and exports

- Barrel: `src/lib/components/index.ts` exports the component module; `src/lib/hooks/index.ts`
  exports hooks; `src/lib/public-apis.ts` re-exports the barrels and `src/lib/shared/types.ts`.
- `src/lib/components/register-defaults.ts` registers every `ngx-decaf-*` tag through one
  typed table and `RgxRenderingEngine.registerComponent(tag, component, { kind })` with
  `kind: 'field' | 'display'` (`ngx-decaf-button`, `ngx-decaf-icon`, `ngx-decaf-badge`,
  `ngx-decaf-spinner`, `ngx-decaf-loading`, `ngx-decaf-progress`, `ngx-decaf-text`,
  `ngx-decaf-link`, `ngx-decaf-logo`). Re-registering the same component is idempotent.
- Secondary entries expose `register<Entry>Components()` (for example
  `registerChartComponents()`, `registerKanbanComponents()`) for the tags they own.
- `tests/unit/surface.spec.ts` lists the surface; `tests/unit/rendering.spec.tsx` lists the tags.

## Files per component

- Component: `src/lib/components/<name>/Decaf<Name>.tsx`
- Theme: `src/lib/components/<name>/theme.ts`
- Docs: `src/lib/components/<name>/README.md`
- Stories: `src/lib/components/<name>/Decaf<Name>.stories.tsx` (Default, union galleries, States,
  Dark mode, ThemeOverride)
- Spec: `tests/unit/components/<name>.spec.tsx` (behaviour, every union key, theme override via
  `expectThemeOverrideRendered`)

## Testing commands

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/<name>.spec.tsx
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/theme-contract.spec.tsx tests/unit/components/theme-parity.spec.ts
npm run lint
npx tsc --noEmit -p tsconfig.json
npm run test:all
npm run build:prod && npm run test:lib
npm run test:circular
npm run build-storybook
```

## Evidence

Written from the finished button at `src/lib/components/button/` (`DecafButton.tsx`,
`theme.ts`, `README.md`, `DecafButton.stories.tsx`) and `tests/unit/components/button.spec.tsx`,
plus the complete R06 set (`icon`, `badge`, `spinner`, `loading`, `progress`, `text`, `link`,
`logo`). The contract spec (`tests/unit/components/theme-contract.spec.tsx`) enforces this
pattern: four pattern files and a spec per primitive, type-only theme modules, StrictMode and
server rendering without `window`, and no `forwardRef` in a component source.
