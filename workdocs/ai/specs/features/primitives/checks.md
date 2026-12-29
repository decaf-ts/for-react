# Primitives checks

Build: `npm run lint`; `npx tsc --noEmit -p tsconfig.json`; `npm run build:prod`; `npm run test:lib`
Run shared: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/hooks/useRgxSvg.spec.tsx`
Run svg-probe: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/integration/fa2-svg-sanitizer.spec.tsx`
Run button: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/button.spec.tsx`
Run icon: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/icon.spec.tsx`
Run badge: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/badge.spec.tsx`
Run spinner: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/spinner.spec.tsx`
Run loading: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/loading.spec.tsx`
Run progress: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/progress.spec.tsx`
Run text: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/text.spec.tsx`
Run link: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/link.spec.tsx`
Run logo: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/logo.spec.tsx`
Run contract: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/theme-contract.spec.tsx`
Run parity: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/theme-parity.spec.ts`
Run security: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/security-f2-html-sinks.spec.tsx tests/unit/security-f3-url-allowlist.spec.tsx tests/unit/barcode-sink-gate.spec.tsx tests/integration/fa1-empty-state-xss.spec.tsx`
Run legacy: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/surface.spec.ts tests/unit/engine/core/exports.spec.ts tests/unit/rendering.spec.tsx tests/unit/components-behavior.spec.tsx`
Run circular: `npm run test:circular`
Run program: `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`
Run lib: `npm run test:lib`
Run full: `npm run test:all`
Plan: `workdocs/ai/specs/features/primitives/plan.md`

55 checks in 6 slices · 6 one-way doors · 0 open, of which 0 block

The specs live at `tests/unit/hooks/useRgxSvg.spec.tsx`, `tests/unit/components/{button,icon,badge,spinner,loading,progress,text,link,logo}.spec.tsx`,
`tests/unit/components/theme-contract.spec.tsx`, `tests/unit/components/theme-parity.spec.ts` and the updated
`tests/integration/fa2-svg-sanitizer.spec.tsx`, `tests/unit/security-f2-html-sinks.spec.tsx`,
`tests/unit/security-f3-url-allowlist.spec.tsx`, `tests/unit/surface.spec.ts`, `tests/unit/engine/core/exports.spec.ts`,
`tests/unit/rendering.spec.tsx` and `tests/unit/components-behavior.spec.tsx`. Test names in the proofs below are the
names the specs use; the implementer keeps them as written. Table sweeps run inside one `it` with a loop so the
printed line stays stable.

## Checks

### S1 - shared contract, useRgxSvg and RgxSvgDirective removal

**C1** - `src/lib/shared/types.ts` exports the six shared component unions with the for-angular members and the root re-exports the module (AC 1)
Proof: run contract | ✓ exports the shared component unions from src/lib/shared/types.ts

**C2** - `useRgxSvg` returns `{ ref, markup }`, is exported from the hooks barrel and the root, and renders on the server without `window` (AC 2)
Proof: run shared | ✓ returns a ref callback and markup and is exported from the package root
Proof: run shared | ✓ renders on the server without window
Proof: run legacy | ✓ exports engine, services, pipes, and utils

**C3** - `useRgxSvg` calls `mediaService.loadSvg(path, element)` once per local `.svg` path, prefers `path` over the element `src` and exposes the sanitized markup (AC 3)
Proof: run shared | ✓ loads a local svg through the media service and exposes the sanitized markup
Proof: run shared | ✓ resolves the element src attribute when no path is given

**C4** - `useRgxSvg` rejects empty, remote, protocol-relative, traversal and backslash paths without calling `loadSvg` (AC 4)
Proof: run shared | ✓ rejects empty remote protocol-relative traversal and backslash paths without loading

**C5** - `useRgxSvg` strips executable markup from fetched SVG, keeps benign same-origin SVG and exposes only sanitized markup (AC 5)
Proof: run shared | ✓ strips executable markup from a fetched svg and exposes only sanitized markup
Proof: run svg-probe | ✓ loadSvg still injects a benign same-origin SVG
Proof: run svg-probe | ✓ useRgxSvg applies the same rejection through loadSvg

**C6** - `useRgxSvg` ignores a load result that resolves after unmount or a path change (AC 6)
Proof: run shared | ✓ ignores a late load result after unmount or a path change

**C7** - `RgxSvgDirective` is absent from the source, the directives barrel and the root, and the old importers no longer reference it (AC 7)
Proof: run contract | ✓ removes RgxSvgDirective and exports useRgxSvg
Proof: run legacy | PASS tests/unit/components-behavior.spec.tsx

### S2 - DecafButton

**C8** - `DecafButton` ships the component pattern files and a type-only theme module matching the for-angular `buttonTheme` (AC 8)
Proof: run contract | ✓ gives every primitive its folder README story spec and theme module
Proof: run contract | ✓ keeps every theme module free of runtime imports
Proof: run parity | ✓ matches every component theme constant to the for-angular reference

**C9** - `DecafButton` renders the native button by default, an anchor when `href` is set, ignores `type` on the anchor and normalizes an unsupported type to `button` (AC 9, AC 10)
Proof: run button | ✓ renders a native button by default
Proof: run button | ✓ renders an anchor when href is set and ignores type on the anchor
Proof: run button | ✓ normalizes an unsupported type to button

**C10** - Disabled buttons suppress `onClick`; a disabled anchor drops `href`, sets `aria-disabled="true"` and `tabindex="-1"` and blocks the click; an enabled click calls `onClick` once (AC 11)
Proof: run button | ✓ emits onClick on enabled click and suppresses it when disabled
Proof: run button | ✓ blocks a disabled anchor dropping href aria-disabled tabindex and the click

**C11** - `target="_blank"` merges `noopener noreferrer` without duplicates and an empty rel is omitted (AC 12)
Proof: run button | ✓ adds noopener and noreferrer for target _blank without duplicating caller tokens

**C12** - The class list composes base, expand, flex, shape, weight, size, color × fill, interaction and `className`; `unstyled` keeps only `className`; a round button ignores `size` (AC 13)
Proof: run button | ✓ applies the default primary solid classes and appends className
Proof: run button | ✓ uses caller classes as the complete presentation when unstyled
Proof: run button | ✓ keeps a round button the default control-height square whatever the size

**C13** - The button spec walks all 52 color × fill pairs and every size, expand, flex, shape, weight and interaction key reading the class strings from `buttonTheme` (AC 14)
Proof: run button | ✓ walks every color and fill pair through buttonTheme
Proof: run button | ✓ renders every size expand flex shape weight and interaction slot from the theme

**C14** - `ariaLabel` and `aria-label` are translated and win over `label`; `label` replaces children and names the control; neither emits no `aria-label`; a language change re-renders (AC 15, AC 16)
Proof: run button | ✓ mirrors aria-label onto the native button and anchor and accepts the kebab alias
Proof: run button | ✓ prefers the explicit aria-label over the translated label and translates both
Proof: run button | ✓ renders the translated label instead of children and omits aria-label when neither is set
Proof: run button | ✓ re-renders the label when the language changes

**C15** - The ARIA state inputs and `tabIndex`/`autofocus` reach the inner control only when defined, both camelCase and kebab forms (AC 16)
Proof: run button | ✓ forwards and clears the ARIA state inputs on the native control
Proof: run button | ✓ accepts the kebab aria-expanded and aria-haspopup aliases

**C16** - `startIcon` and `endIcon` render sanitized markup on both branches and an unsafe `href` scheme never reaches the DOM (AC 17)
Proof: run button | ✓ renders sanitized startIcon and endIcon markup on both branches
Proof: run button | ✓ drops an unsafe href scheme through safeHref

**C17** - The button `theme` override reaches every leaf, restores the defaults and keeps the focus-visible ring classes (AC 18)
Proof: run button | ✓ overrides every theme slot through the theme prop
Proof: run button | ✓ keeps the focus-visible ring classes from the theme base on both branches

### S3 - DecafIcon and DecafBadge

**C18** - `DecafIcon` replaces `RgxIcon` in the tree, the legacy CSS sheet is deleted and the callers and surface spec are updated (AC 19, AC 26)
Proof: run contract | ✓ renames RgxIcon to DecafIcon and removes its legacy CSS sheet
Proof: run legacy | PASS tests/unit/surface.spec.ts
Proof: run security | PASS tests/unit/security-f3-url-allowlist.spec.tsx

**C19** - `DecafIcon` renders the sprite `<use>` by name with the `ti-` prefix stripped, the Tabler classes, the labelled image or decorative contract and `flipRtl`, with no legacy `dcf-*` classes (AC 20, AC 21)
Proof: run icon | ✓ renders a Tabler sprite icon by name and hides it from assistive technology
Proof: run icon | ✓ strips the legacy ti- prefix and sets the tabler classes
Proof: run icon | ✓ marks the icon as an image when labelled
Proof: run icon | ✓ applies flipRtl and the layout utilities without legacy icon classes

**C20** - Sizing lives on the SVG with default 24, `small` 18, `large` 32, numeric values and numeric strings, and `stroke` defaults to 1.5; `color` resolves the CSS variable with the raw fallback (AC 22)
Proof: run icon | ✓ sizes the svg at 24 by default applies the small large numeric and numeric-string sizes and keeps the 1.5 stroke
Proof: run icon | ✓ resolves the palette color through the css variable with the raw value as fallback

**C21** - The fill contract renders all 28 fill × color pairs from `iconTheme`, falls back to `primary`, resolves `borders` as outline with explicit `fill` winning, applies shapes only with a fill and keeps the plain path without a fill (AC 23, AC 24)
Proof: run icon | ✓ walks every fill and color pair from the icon theme
Proof: run icon | ✓ falls back to the primary palette for a non-palette color with a fill
Proof: run icon | ✓ resolves borders as the outline fill and prefers an explicit fill
Proof: run icon | ✓ applies the circled and rounded shapes only with a fill
Proof: run icon | ✓ renders no fill classes when fill is unset and keeps the plain color path

**C22** - Button mode emits `onClick`, suppresses it when disabled, keeps `buttonFocus`, drops the box resets with a fill and suppresses the inline color, and rejects an unsafe `spritePath` (AC 25)
Proof: run icon | ✓ renders a button when button is true and emits onClick
Proof: run icon | ✓ does not emit onClick when the button is disabled
Proof: run icon | ✓ keeps the keyboard focus indicator on every icon button
Proof: run icon | ✓ drops the box resets on a filled button and suppresses the inline color
Proof: run icon | ✓ drops unsafe sprite paths through safeHref

**C23** - The icon `theme` override reaches every theme leaf (AC 24)
Proof: run icon | ✓ overrides every theme slot through the theme prop

**C24** - `DecafBadge` renders one span with the generated classes plus `className`, `aria-live` only when requested, and `content` instead of children (AC 27, AC 28)
Proof: run badge | ✓ renders a span with the light primary default classes and appends className
Proof: run badge | ✓ omits aria-live unless ariaLive is set
Proof: run badge | ✓ renders content instead of children

**C25** - The badge spec walks all 28 fill × color pairs, the 3 sizes, 2 shapes and 4 fills from `badgeTheme`, and the `theme` override reaches every leaf (AC 28)
Proof: run badge | ✓ walks every fill and color pair from the badge theme
Proof: run badge | ✓ renders every size and shape key from the theme
Proof: run badge | ✓ overrides every theme slot through the theme prop

**C26** - Badge icon slots render a Tabler name through `DecafIcon` and inline `<svg` through the sanitizer, stripping hostile markup (AC 29)
Proof: run badge | ✓ renders a Tabler icon name through DecafIcon and inline svg through the sanitizer

### S4 - DecafSpinner, DecafLoading and DecafProgress

**C27** - `DecafSpinner` ships the pattern files, renders a `role="status"` wrapper with the base and color classes and walks all 13 `ElementColor` keys (AC 30, AC 31)
Proof: run contract | ✓ gives every primitive its folder README story spec and theme module
Proof: run spinner | ✓ renders the crescent spinner inside a status wrapper with a hidden svg
Proof: run spinner | ✓ renders every ElementColor from the spinner theme

**C28** - The spinner announces `label` verbatim or the translated `component.spinner.loading` value and follows a language change (AC 34)
Proof: run spinner | ✓ announces the translated catalog loading value by default and the label verbatim when set
Proof: run spinner | ✓ follows a language change in the default announcement

**C29** - Crescent draws the track and the accent arc with the animation on the SVG, dots animate three circles off the SVG, pulse animates its circle and an unknown name falls back to crescent (AC 32)
Proof: run spinner | ✓ renders the crescent animation on the svg and a track circle with the accent arc
Proof: run spinner | ✓ renders the dots animation on all three circles and the pulse animation on its circle
Proof: run spinner | ✓ falls back to crescent for an unknown name

**C30** - Spinner size presets and numeric pixels, stroke geometry and duration/paused styles apply as styles and are absent when unset (AC 31, AC 33)
Proof: run spinner | ✓ applies the size presets and numeric pixel sizes
Proof: run spinner | ✓ applies stroke to the crescent radius stroke width and dot radius
Proof: run spinner | ✓ applies duration and paused styles only on the animated elements

**C31** - The spinner dark palette class follows `enableDarkMode` and the `theme` override reaches every leaf (AC 34)
Proof: run spinner | ✓ adds the dark palette class on the root and ignores it when enableDarkMode is false
Proof: run spinner | ✓ overrides every theme slot through the theme prop

**C32** - Closed `DecafLoading` renders nothing; open it renders the overlay dialog, the optional backdrop, the traps, the status card with the spinner slot, the message id, the reserved-attribute filter and the `sr-only` status text (AC 35, AC 36)
Proof: run loading | ✓ renders nothing while isOpen is false
Proof: run loading | ✓ presents the overlay on isOpen with the spinner message and aria-labelledby
Proof: run loading | ✓ drops the spinner slot and the labelledby reference for spinner null and a blank message
Proof: run loading | ✓ omits the backdrop when showBackdrop is false
Proof: run loading | ✓ applies className and htmlAttributes to the root skipping reserved attributes
Proof: run loading | ✓ exposes status semantics role status aria-busy and the sr-only translated text

**C33** - `DecafLoading` calls the lifecycle callbacks in order, dismisses with the detail, resolves `didDismiss`, writes `isOpen` false, exposes the ref handle and ignores non-presented or concurrent calls (AC 37)
Proof: run loading | ✓ emits the presentation lifecycle in order through the callbacks
Proof: run loading | ✓ dismisses with the detail resolves didDismiss and writes isOpen false
Proof: run loading | ✓ toggles presentation through isOpen and the ref handle
Proof: run loading | ✓ returns false from dismiss when nothing is presented and ignores concurrent calls

**C34** - The loading message updates live, backdrop click, Enter and Space dismiss with role `backdrop` only when `backdropDismiss` is true, and a positive duration dismisses with role `timeout` (AC 38)
Proof: run loading | ✓ updates the message live when the prop changes
Proof: run loading | ✓ dismisses on backdrop click Enter and Space only when backdropDismiss is on
Proof: run loading | ✓ auto-dismisses after the duration with the timeout role

**C35** - `animated=false` omits the transition classes, `translucent` applies its treatment, `keyboardClose` blurs the active element and the `theme` override reaches every leaf (AC 39)
Proof: run loading | ✓ binds the transition classes only when animated and the translucent treatment
Proof: run loading | ✓ blurs the active element on present when keyboardClose is on
Proof: run loading | ✓ overrides every theme slot through the theme prop

**C36** - `DecafProgress` ships the pattern files, renders the progressbar with min, max, now and rounded valuetext, omits them when indeterminate, names the bar from `ariaLabel`/`ariaLabelledBy`/`label` and walks every theme slot (AC 40, AC 41)
Proof: run progress | ✓ exposes the progressbar role with min max now and rounded valuetext when determinate
Proof: run progress | ✓ omits aria-valuenow and aria-valuetext when indeterminate
Proof: run progress | ✓ names the progressbar from ariaLabel or ariaLabelledBy and falls back to the visible label
Proof: run progress | ✓ renders every theme slot and union key from the progress theme

**C37** - The value clamps to `0..max` with invalid value and max fallbacks, `labelPosition` places the percent and never renders it when indeterminate, and the visible label stays above the bar (AC 41, AC 42)
Proof: run progress | ✓ clamps values into the range and resolves invalid value and max
Proof: run progress | ✓ renders the percent at the end and inside the fill by labelPosition and never when indeterminate
Proof: run progress | ✓ keeps the visible label above the bar for every position

**C38** - Every size maps to `progressSizes` with the default fallback, `gradient` renders only when enabled, palette rules compare at their boundary in order, skip invalid rules and empty colours, apply hex inline and class tokens with one colour source and leave indeterminate untouched (AC 42, AC 43)
Proof: run progress | ✓ maps every size to its track height and falls back to default for an unknown size
Proof: run progress | ✓ renders the gradient slot only when enabled
Proof: run progress | ✓ matches every palette operator at its boundary against the rounded percent
Proof: run progress | ✓ lets the first matching palette entry win and skips unparsable rules and empty colors
Proof: run progress | ✓ applies hex colours inline and class colours as tokens with one colour source
Proof: run progress | ✓ leaves indeterminate progress on its own slot

**C39** - The progress dark palette class follows `enableDarkMode` and the `theme` override reaches every leaf (AC 44)
Proof: run progress | ✓ adds the dark palette class on the root and ignores it when enableDarkMode is false
Proof: run progress | ✓ overrides every theme slot through the theme prop

### S5 - DecafText, DecafLink and DecafLogo

**C40** - `DecafText` renders one span with the default classes and the `uid` id, walks all 14 color, size and transform keys from `textTheme`, and renders `content` over children (AC 45)
Proof: run text | ✓ renders a span with the default theme classes and the uid id
Proof: run text | ✓ renders every color size and transform slot from the text theme
Proof: run text | ✓ renders content instead of children

**C41** - The text dark palette class follows `enableDarkMode` and the `theme` override reaches every leaf (AC 45)
Proof: run text | ✓ adds the dark palette class on the root and ignores it when enableDarkMode is false
Proof: run text | ✓ overrides every theme slot through the theme prop

**C42** - `DecafLink` renders text mode, none mode and button mode with the mapped size, walks all 11 color and size keys and 3 modes from `linkTheme` (AC 46, AC 47)
Proof: run link | ✓ renders text mode with the base underline color size state and className
Proof: run link | ✓ renders none mode without visual color or underline classes
Proof: run link | ✓ renders every LinkColor and TextSize slot from the link theme
Proof: run link | ✓ delegates button mode to DecafButton with the mapped size and rel

**C43** - The link rel adds `noopener noreferrer` without duplicates, `href` passes `safeHref`, and the disabled state drops `href`, sets `aria-disabled="true"` and `tabindex="-1"` and prevents click and Enter (AC 48)
Proof: run link | ✓ keeps rel safe for target _blank without duplicates and drops unsafe href schemes
Proof: run link | ✓ keeps disabled and enabled states accessible with href dropped and Enter prevented

**C44** - The link root carries `dcf-palette-dark` on a dark scheme and the `theme` override reaches every leaf (AC 48)
Proof: run link | ✓ adds the dark palette class on the root when the scheme is dark
Proof: run link | ✓ overrides every theme slot through the theme prop

**C45** - `DecafLogo` ships the pattern files, exposes the stage CSS properties with the utility fallbacks, shares one stage per state and applies CSS length and pixel dimensions (AC 49, AC 51)
Proof: run contract | ✓ gives every primitive its folder README story spec and theme module
Proof: run logo | ✓ renders the root stage widths through CSS custom properties with the utility fallbacks
Proof: run logo | ✓ shares one stage sized by the collapsed and expanded slots
Proof: run logo | ✓ applies CSS length and pixel dimensions to the images and custom properties

**C46** - The logo swaps the collapsed icon and expanded full logo, keeps one accessible image per state through visibility, renders title and subtitle only when non-empty and resolves alt with the explicit empty alt preserved (AC 51)
Proof: run logo | ✓ shows the centered icon while collapsed with the group reveal classes
Proof: run logo | ✓ swaps to the full logo and text block when expanded
Proof: run logo | ✓ keeps one accessible image per state through visibility
Proof: run logo | ✓ renders the title and optional subtitle only when non-empty
Proof: run logo | ✓ uses the explicit alt independently from the title and preserves an empty alt
Proof: run logo | ✓ falls back to the title and then Logo for image alt text

**C47** - The logo resolves each image source from input, then `window.ENV.logo` for non-empty strings, then the built-in asset, and rejects unsafe URLs with `safeImageSrc` (AC 50)
Proof: run logo | ✓ prefers each input over the window ENV logo and falls back from srcDark to src
Proof: run logo | ✓ ignores empty strings in the window ENV logo
Proof: run logo | ✓ keeps the built-in paths without a window ENV logo
Proof: run logo | ✓ rejects unsafe image URLs with safeImageSrc and falls back to the built-in asset

**C48** - The logo renders every theme slot and the light/dark image swap, carries `dcf-palette-dark` on a dark scheme and its `theme` override reaches every leaf (AC 51)
Proof: run logo | ✓ renders every logo theme slot and the light and dark image swap
Proof: run logo | ✓ adds the dark palette class on the root when the scheme is dark
Proof: run logo | ✓ overrides every theme slot through the theme prop

### S6 - skill, registration, exports, peers and gates

**C49** - `workdocs/ai/skills/decaf-react-component/SKILL.md` documents the React component pattern from the finished button (AC 52)
Proof: run contract | ✓ ships the decaf-react-component repository skill

**C50** - The components barrel exports the nine `Decaf*` modules, `registerDefaultComponents` registers the nine `ngx-decaf-*` tags, `useRgxSvg` is on the root and the rendering and surface specs stay green (AC 53, AC 56)
Proof: run legacy | ✓ registers every component selector exposed by for-angular
Proof: run legacy | ✓ exports the complete component surface
Proof: run legacy | ✓ exports engine, services, pipes, and utils

**C51** - The contract spec proves the four pattern files and spec per primitive, type-only theme imports, StrictMode and SSR rendering without `window` and no `forwardRef` (AC 54)
Proof: run contract | ✓ gives every primitive its folder README story spec and theme module
Proof: run contract | ✓ keeps every theme module free of runtime imports
Proof: run contract | ✓ renders every primitive under StrictMode and on the server without window
Proof: run contract | ✓ never uses forwardRef in a component source

**C52** - Every one of the 11 theme constants deep-equals its for-angular `theme.ts` entry at `dade7939` (AC 55)
Proof: run parity | ✓ matches every component theme constant to the for-angular reference

**C53** - The React peers are `>=19`, the surface lists the nine `Decaf*` components and `useRgxSvg`, and neither `RgxIcon` nor `RgxSvgDirective` is exported (AC 56)
Proof: run legacy | ✓ requires React 19 as a peer
Proof: run legacy | ✓ exports the complete component surface
Proof: run contract | ✓ removes RgxSvgDirective and exports useRgxSvg

**C54** - The five security specs stay green (AC 57)
Proof: run security | PASS tests/unit/security-f2-html-sinks.spec.tsx
Proof: run security | PASS tests/unit/security-f3-url-allowlist.spec.tsx
Proof: run security | PASS tests/unit/barcode-sink-gate.spec.tsx
Proof: run security | PASS tests/integration/fa1-empty-state-xss.spec.tsx
Proof: run svg-probe | PASS tests/integration/fa2-svg-sanitizer.spec.tsx

**C55** - The row gates lint, tsc, test:all, build:prod with test:lib, test:circular, check-program and build-storybook pass (AC 57)
Proof: run full | Tests: passed,
Proof: run lib | test:lib OK
Proof: run circular | no circular dependency was found
Proof: run program | ok: 34 rows
Proof: `npm run build-storybook`

## Coverage

| Set (size) | Member -> proof | Unproven |
| --- | --- | --- |
| shared component unions (6) | `ElementColor` C1 · `ElementFill` C1 · `ElementShape` C1 · `ElementSize` C1 · `HTMLFormTarget` C1 · `ILoadingEventDetail` C1 | - |
| `ElementColor` members (13) | table-driven over all 13 C1 | - |
| `ElementFill` members (4) | clear C1 · light C1 · outline C1 · solid C1 | - |
| `ElementShape` members (4) | round C1 · circled C1 · rounded-full C1 · rounded-lg C1 | - |
| `useRgxSvg` path outcomes (6) | valid local C3 · empty C4 · scheme C4 · protocol-relative C4 · traversal C4 · backslash C4 | - |
| `useRgxSvg` behaviours (6) | path precedence C3 · src fallback C3 · sanitized markup C5 · hostile rejection C5 · stale result C6 · SSR C2 | - |
| primitives (9) | DecafButton C8 · DecafIcon C18 · DecafBadge C24 · DecafSpinner C27 · DecafLoading C32 · DecafProgress C36 · DecafText C40 · DecafLink C42 · DecafLogo C45 | - |
| pattern files per primitive (36) | table-driven over all 36 C51 | - |
| primitive spec files (9) | table-driven over all 9 C51 | - |
| button branches (2) | native button C9 · anchor C9 | - |
| button disabled branches (2) | button C10 · anchor C10 | - |
| button rel outcomes (3) | merged tokens C11 · deduplicated tokens C11 · omitted rel C11 | - |
| button color × fill (52) | table-driven over all 52 C13 | - |
| button slot keys (16) | table-driven over all 16 C13 | - |
| button aria props (11) | ariaLabel C14 · aria-label C14 · ariaDescribedBy C15 · ariaExpanded C15 · aria-expanded C15 · ariaHasPopup C15 · aria-haspopup C15 · ariaControls C15 · ariaPressed C15 · tabIndex C15 · autofocus C15 | - |
| button security sinks (3) | startIcon C16 · endIcon C16 · href C16 | - |
| icon fill × color (28) | table-driven over all 28 C21 | - |
| icon colors (7) | primary C21 · success C21 · error C21 · warning C21 · info C21 · light C21 · dark C21 | - |
| icon fills (4) | clear C21 · outline C21 · light C21 · solid C21 | - |
| icon shapes (2) | circled C21 · rounded C21 | - |
| icon sizes (5) | small C20 · large C20 · number C20 · numeric string C20 · default 24 C20 | - |
| icon modes (2) | span C19 · button C22 | - |
| badge fill × color (28) | table-driven over all 28 C25 | - |
| badge keys (9) | small C25 · default C25 · large C25 · circled C25 · rounded C25 · clear C25 · outline C25 · light C25 · solid C25 | - |
| badge icon slots (4) | startIcon name C26 · startIcon inline C26 · endIcon name C26 · endIcon inline C26 | - |
| spinner colors (13) | table-driven over all 13 C27 | - |
| spinner variants (4) | crescent C29 · dots C29 · pulse C29 · unknown fallback C29 | - |
| spinner sizes (5) | small C30 · default C30 · large C30 · number C30 · unset preset C30 | - |
| spinner animated styles (2) | duration C30 · paused C30 | - |
| loading callbacks (5) | onWillPresent C33 · onPresent C33 · onWillDismiss C33 · onDidDismiss C33 · onIsOpenChange C33 | - |
| loading dismiss roles (3) | cancel C33 · timeout C34 · backdrop C34 | - |
| loading handle methods (4) | present C33 · dismiss C33 · willDismiss C33 · didDismiss C33 | - |
| loading behaviours (6) | spinner null C32 · blank message C32 · showBackdrop C32 · htmlAttributes C32 · animated and translucent C35 · keyboardClose C35 | - |
| progress label positions (3) | above C37 · outside C37 · inside C37 | - |
| progress sizes (5) | small C38 · default C38 · medium C38 · large C38 · xlarge C38 | - |
| palette operators (4) | `<` C38 · `<=` C38 · `>` C38 · `>=` C38 | - |
| palette rejections (3) | invalid rule C38 · empty colour C38 · no match C38 | - |
| text union keys (14) | table-driven over all 14 C40 | - |
| link modes (3) | text C42 · none C42 · button C42 | - |
| link color and size keys (11) | table-driven over all 11 C42 | - |
| link disabled states (2) | enabled C43 · disabled C43 | - |
| logo image inputs (3) | iconSrc C47 · logoSrc C47 · logoSrcDark C47 | - |
| logo resolution chain (4) | input precedence C47 · env fallback C47 · srcDark to src fallback C47 · built-in fallback C47 | - |
| logo states (2) | collapsed C46 · expanded C46 | - |
| logo dimensions (3) | logoWidth C45 · logoHeight C45 · iconSize C45 | - |
| logo alt outcomes (3) | explicit alt C46 · title fallback C46 · Logo fallback C46 | - |
| theme constants (11) | buttonTheme C52 · iconTheme C52 · badgeTheme C52 · spinnerTheme C52 · spinnerLoadingKey C52 · loadingTheme C52 · progressTheme C52 · progressSizes C52 · textTheme C52 · linkTheme C52 · logoTheme C52 | - |
| registry tags (9) | button C50 · icon C50 · badge C50 · spinner C50 · loading C50 · progress C50 · text C50 · link C50 · logo C50 | - |
| removals and renames (3) | RgxSvgDirective C7 · RgxIcon C18 · icon.component.css C18 | - |
| security specs (5) | security-f2 C54 · security-f3 C54 · barcode-sink-gate C54 · fa1 C54 · fa2 C54 | - |
| compatibility specs (5) | surface C53 · exports C53 · rendering C50 · components-behavior C7 · theme-contract C51 | - |
| gates (8) | lint C55 · tsc C55 · test:all C55 · build:prod C55 · test:lib C55 · test:circular C55 · check-program C55 · build-storybook C55 | - |

## Swept

- validation: C3, C4, C16, C22, C43, C47
- failure modes: C5, C6, C33, C47
- idempotency: C3, C6, C33
- authorization: n/a - no route, role or access policy is added
- concurrency: C6, C33
- data lifecycle: n/a - the components hold no persisted data; props are the only state
- dependency failure: C5, C47
- state transitions: C9, C10, C29, C32, C33, C34, C37
- observability: n/a - no logging or metrics requirement in this row; the a11y status regions are C32 and C36

## Handoff

- **Settled mid-build:** none
- **Dispatched:** none
- **Boundary:** none closed yet
- **Abandoned:** none
