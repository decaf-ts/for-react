# Surfaces checks

Build: `npm run lint`; `npx tsc --noEmit -p tsconfig.json`; `npm run build:prod`; `npm run test:lib`
Run container: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/container.spec.tsx`
Run card: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/card.spec.tsx`
Run card-title: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/card-title.spec.tsx`
Run card-subtitle: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/card-subtitle.spec.tsx`
Run card-description: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/card-description.spec.tsx`
Run card-meta: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/card-meta.spec.tsx`
Run alert: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/alert.spec.tsx`
Run empty-state: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/empty-state.spec.tsx`
Run image: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/image.spec.tsx`
Run image-grid: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/image-grid.spec.tsx`
Run responsive-image: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/responsive-image.spec.tsx`
Run two-column-image-grid: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/two-column-image-grid.spec.tsx`
Run three-column-image-grid: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/three-column-image-grid.spec.tsx`
Run contract: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/surfaces-contract.spec.tsx`
Run parity: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/surfaces-theme-parity.spec.ts`
Run security: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/security-f2-html-sinks.spec.tsx tests/unit/security-f3-url-allowlist.spec.tsx tests/unit/barcode-sink-gate.spec.tsx tests/integration/fa1-empty-state-xss.spec.tsx`
Run svg-probe: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/integration/fa2-svg-sanitizer.spec.tsx`
Run legacy: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/surface.spec.ts tests/unit/rendering.spec.tsx tests/unit/components.spec.tsx tests/unit/components-behavior.spec.tsx tests/unit/components/theme-contract.spec.tsx tests/unit/engine/core/exports.spec.ts`
Run circular: `npm run test:circular`
Run program: `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`
Run lib: `npm run test:lib`
Run full: `npm run test:all`
Plan: `workdocs/ai/specs/features/surfaces/plan.md`

52 checks in 6 slices · 5 one-way doors · 0 open, of which 0 block

The specs live at `tests/unit/components/{container,card,card-title,card-subtitle,card-description,card-meta,alert,empty-state,image,image-grid,responsive-image,two-column-image-grid,three-column-image-grid}.spec.tsx`,
`tests/unit/components/surfaces-contract.spec.tsx`, `tests/unit/components/surfaces-theme-parity.spec.ts` and the updated
`tests/unit/security-f2-html-sinks.spec.tsx`, `tests/unit/security-f3-url-allowlist.spec.tsx`,
`tests/integration/fa1-empty-state-xss.spec.tsx`, `tests/unit/surface.spec.ts`, `tests/unit/rendering.spec.tsx`,
`tests/unit/components.spec.tsx`, `tests/unit/components/theme-contract.spec.tsx`. Test names in the proofs below are
the names the specs use; the implementer keeps them as written. Table sweeps run inside one `it` with a loop so the
printed line stays stable.

## Checks

### S1 - shared vocabulary, fixed grid assets and DecafContainer

**C1** - `src/lib/shared/types.ts` exports the six R07 shared types with the for-angular shapes and the root re-exports them (AC 1)
Proof: run contract | ✓ exports the R07 shared type vocabulary from src/lib/shared/types.ts

**C2** - `DecafContainer` ships the R07 pattern files and a type-only theme module (AC 2)
Proof: run contract | ✓ gives every R07 component its pattern files and non-empty spec
Proof: run contract | ✓ keeps every R07 theme module free of runtime imports
Proof: run contract | ✓ exports the R07 shared type vocabulary from src/lib/shared/types.ts

**C3** - `DecafContainer` renders one div with the base, size, padding, flex, fullscreen and caller classes (AC 3, AC 6)
Proof: run container | ✓ renders a single container div with the base and default classes
Proof: run container | ✓ drops flex classes when flex is false
Proof: run container | ✓ applies another flex position
Proof: run container | ✓ applies the fullscreen utility when fullscreen is true
Proof: run container | ✓ appends caller-supplied classes
Proof: run container | ✓ projects content inside the container

**C4** - Every `ContainerSizes` size modifier renders from the theme and a size without one keeps the default max-width (AC 4)
Proof: run container | ✓ walks every ContainerSizes size modifier and vertical padding slot from the theme
Proof: run container | ✓ applies the selected size modifier
Proof: run container | ✓ keeps the default max-width for sizes without a dedicated modifier

**C5** - Vertical padding follows `true`, `false` and every `ContainerSizes` slot (AC 5)
Proof: run container | ✓ walks every ContainerSizes size modifier and vertical padding slot from the theme
Proof: run container | ✓ applies each vertical padding mode

**C6** - The container theme override reaches every leaf (AC 7)
Proof: run container | ✓ overrides every theme slot through the theme prop

**C7** - `container.css` ports the for-angular container utilities without a palette and the story imports it; the six grid assets are copied and shipped (AC 8, AC 9)
Proof: run container | ✓ ships the for-angular container utilities without a palette declaration
Proof: run contract | ✓ copies the six fixed grid images into src/assets/images/grid-image
Proof: `test -f lib/assets/images/grid-image/image-01.svg`

### S2 - DecafCard and its four companions

**C8** - The card folder ships the pattern files of the five components and the copied theme constants (AC 10)
Proof: run contract | ✓ gives every R07 component its pattern files and non-empty spec
Proof: run contract | ✓ keeps every R07 theme module free of runtime imports
Proof: run parity | ✓ matches every R07 theme constant to the for-angular reference

**C9** - `DecafCard` renders the static, button and anchor branches with the for-angular defaults and native type (AC 11, AC 12)
Proof: run card | ✓ renders a static surface by default
Proof: run card | ✓ applies the default neutral surface classes
Proof: run card | ✓ renders an anchor when href is set and forwards target rel and download
Proof: run card | ✓ renders a button element and forwards the native type

**C10** - Disabled cards drop the anchor destination, block the click and never call `onClick`; an enabled click calls it once (AC 13)
Proof: run card | ✓ drops the destination when disabled and blocks the click
Proof: run card | ✓ calls onClick on enabled click and suppresses it when disabled

**C11** - Internal anchor hrefs navigate through the router with the navigation direction state; external and target anchors do not (AC 14)
Proof: run card | ✓ navigates internal hrefs through the router with the configured direction
Proof: run card | ✓ keeps external hrefs as native anchors
Proof: run card | ✓ keeps target anchors away from the router

**C12** - `target="_blank"` merges `noopener noreferrer` without duplicates and an empty rel is omitted (AC 15)
Proof: run card | ✓ adds noopener and noreferrer for target _blank without duplicates

**C13** - The card class list composes base, color surface, border, shadow, layout and interaction; colors, border shades, body sizes and shadows walk the theme (AC 16, AC 21)
Proof: run card | ✓ walks every card color surface and border shade from the theme
Proof: run card | ✓ renders every body size slot
Proof: run card | ✓ renders the card theme slots on the static anchor and button branches
Proof: run card | ✓ switches to a row layout for left and right images

**C14** - The header renders only with a title, translates it by default and follows language changes; `translatable=false` renders it verbatim (AC 17)
Proof: run card | ✓ renders title and description when provided
Proof: run card | ✓ renders a literal non-key title unchanged
Proof: run card | ✓ translates the inherited title key by default and follows language changes
Proof: run card | ✓ renders the key verbatim when translatable is false
Proof: run card | ✓ does not render the header block without a title
Proof: run card | ✓ does not render a divider for projected content without a title

**C15** - Border and divider follow the surface tri-state, explicit `borders`, `divider=false` and `size=blank` (AC 18)
Proof: run card | ✓ applies the color surface classes with no outer border and no divider
Proof: run card | ✓ keeps the neutral divider on the default surface
Proof: run card | ✓ uses dark text and the neutral divider on the light color surface
Proof: run card | ✓ uses contrast text on colored surfaces
Proof: run card | ✓ renders the surfaceless transparent card without an outer border
Proof: run card | ✓ renders the default surface over a translucent dark background
Proof: run card | ✓ follows the surface for the outer border and honors an explicit override
Proof: run card | ✓ drops the body divider when divider is false
Proof: run card | ✓ blank cards force the transparent surface and drop the border and divider unless borders is true

**C16** - Images render at the four placements with the copied slots and an unsafe source is rejected (AC 19)
Proof: run card | ✓ places the image at the top by default and bottom full width
Proof: run card | ✓ switches to a row layout for left and right images
Proof: run card | ✓ rejects unsafe image sources through safeImageSrc

**C17** - The card root carries `dcf-palette-dark` only on a dark scheme with `enableDarkMode` (AC 20)
Proof: run card | ✓ adds the dark palette class on the root and ignores it when enableDarkMode is false

**C18** - The card `theme` override reaches every leaf (AC 21)
Proof: run card | ✓ overrides every theme slot through the theme prop

**C19** - The engine-materialized card attaches its root, resolves through the session and translates the title with the verbatim case (AC 22)
Proof: run card | ✓ renders an engine-materialized card node with session lookup and its root element
Proof: run card | ✓ hydrates the inherited translatable input and follows language changes through the engine
Proof: run card | ✓ renders the key verbatim through the engine when translatable is false

**C20** - Meta, subtitle and title companions render the copied slots, heading roles, aria levels and title content translation (AC 23, AC 24)
Proof: run card-meta | ✓ renders a span with the base classes and caller classes
Proof: run card-subtitle | ✓ renders a paragraph role heading at aria level 3 with caller classes
Proof: run card-title | ✓ renders a div role heading with the default aria level and caller classes
Proof: run card-title | ✓ applies the configured aria level
Proof: run card-title | ✓ translates content when translatable and follows language changes
Proof: run card-title | ✓ renders content verbatim when translatable is false and keeps children

**C21** - `DecafCardDescription` renders sanitized content lines or children, parses benign tags, strips XSS/SMIL and translates items (AC 25)
Proof: run card-description | ✓ renders projected content when content is empty
Proof: run card-description | ✓ content wins over projected content
Proof: run card-description | ✓ parses formatting tags
Proof: run card-description | ✓ strips XSS payloads from the DOM and keeps harmless text
Proof: run card-description | ✓ translatable resolves the key and follows language changes
Proof: run card-description | ✓ plain string renders a single line
Proof: run card-description | ✓ array renders one line per item in order
Proof: run card-description | ✓ neutralizes one malicious item and keeps the others
Proof: run card-description | ✓ skips empty items and falls back to projection when none are left
Proof: run card-description | ✓ translatable array translates each key and follows language changes
Proof: run card-description | ✓ translatable false renders the key verbatim

**C22** - Every card companion `theme` override reaches every leaf (AC 26)
Proof: run card-title | ✓ overrides every theme slot through the theme prop
Proof: run card-subtitle | ✓ overrides every theme slot through the theme prop
Proof: run card-description | ✓ overrides every theme slot through the theme prop
Proof: run card-meta | ✓ overrides every theme slot through the theme prop

### S3 - DecafAlert

**C23** - `DecafAlert` ships the R07 pattern files and the copied alert theme constants (AC 27)
Proof: run contract | ✓ gives every R07 component its pattern files and non-empty spec
Proof: run contract | ✓ keeps every R07 theme module free of runtime imports
Proof: run parity | ✓ matches every R07 theme constant to the for-angular reference

**C24** - Alert defaults, visibility, close button path, action buttons and `onClose` details follow the contract (AC 28, AC 29)
Proof: run alert | ✓ has the expected defaults and renders in the host, not in an overlay
Proof: run alert | ✓ renders the message, header and projected content
Proof: run alert | ✓ hides on close button click and emits closeEvent and onVisibleChange
Proof: run alert | ✓ close is a no-op when already hidden
Proof: run alert | ✓ renders nothing when visible is false and renders again when set back
Proof: run alert | ✓ runs a button handler and closes with its role unless it returns false
Proof: run alert | ✓ partitions start and end buttons and normalizes strings
Proof: run alert | ✓ resolves button color fill classes icon and text

**C25** - The close button follows `closable` and carries the translated `component.alert.close` label with the x icon (AC 30)
Proof: run alert | ✓ hides the close button when closable is false
Proof: run alert | ✓ gives the close button a translated accessible name

**C26** - The role is `alert` for danger and warning and `status` for every other color and the unset color (AC 31)
Proof: run alert | ✓ uses the right role for every palette color and the unset color

**C27** - The icon badge renders the theme color classes, falls back to default and maps the contextual icon names (AC 31)
Proof: run alert | ✓ renders the color icon badge from the theme and falls back to default
Proof: run alert | ✓ hides the icon without a status color and uses a custom icon when set
Proof: run alert | ✓ maps the default icon names per color

**C28** - Header and message translate by default, follow language changes, keep literal values and pick the content slot per layout and icon (AC 33)
Proof: run alert | ✓ inherits translatable default true and translates the header and message keys
Proof: run alert | ✓ follows language changes for the translated header and message
Proof: run alert | ✓ renders the keys verbatim when translatable is false
Proof: run alert | ✓ renders literal strings without a matching key unchanged
Proof: run alert | ✓ resolves the content slot divider plain stacked

**C29** - The alert surface composes base, layout, border and caller classes, honors `baseClassName` and `borders` (AC 34)
Proof: run alert | ✓ applies base neutral border and className on the surface and honors a baseClassName override
Proof: run alert | ✓ takes the color border only when borders is true and falls back to default
Proof: run alert | ✓ renders the baseline and stacked layout slots

**C30** - The alert animation classes follow `animated`, remove the alert after leave and the dark class follows the scheme (AC 35)
Proof: run alert | ✓ applies the enter and leave animation classes only while animated and removes the alert after the leave animation
Proof: run alert | ✓ removes the alert immediately when animated is false
Proof: run alert | ✓ adds the dark palette class on the root and ignores it when enableDarkMode is false

**C31** - The alert spec walks every theme slot and string, proves the override and the engine-materialized alert (AC 36)
Proof: run alert | ✓ keeps every alert theme string single-spaced
Proof: run alert | ✓ carries a visible focus ring and dark classes on the close button
Proof: run alert | ✓ overrides every theme slot through the theme prop
Proof: run alert | ✓ renders an engine-materialized alert node with translated header and message

### S4 - DecafEmptyState with the Ionic spinner

**C32** - `DecafEmptyState` ships the R07 pattern files and the copied theme constants (AC 37)
Proof: run contract | ✓ gives every R07 component its pattern files and non-empty spec
Proof: run contract | ✓ keeps every R07 theme module free of runtime imports
Proof: run parity | ✓ matches every R07 theme constant to the for-angular reference

**C33** - Empty-state defaults and ordered icon, title, subtitle and action projection into an empty card (AC 38, AC 40)
Proof: run empty-state | ✓ declares the empty-state prop defaults
Proof: run empty-state | ✓ projects ordered empty-state content into an input-empty card

**C34** - The status region stays mounted with the translated label and the Ionic spinner renders only while refreshing (AC 39)
Proof: run empty-state | ✓ displays the spinner only while refreshing and emits one button action
Proof: run empty-state | ✓ keeps the status region mounted with a translated loading label
Proof: run empty-state | ✓ renders the spinner container slot while refreshing and while the card shows

**C35** - The translated subtitle interpolates the escaped search value and sanitizes the bound HTML (AC 41)
Proof: run empty-state | ✓ interpolates the search term into the translated subtitle and sanitizes the bound HTML
Proof: run empty-state | ✓ search term renders as text: hostile markup is escaped before interpolation

**C36** - The action button visibility, default label, string/function/model-route click paths, `onButton` emission and `safeHref` rejection follow the contract (AC 42, AC 43)
Proof: run empty-state | ✓ navigates via the router on button click with a string buttonLink
Proof: run empty-state | ✓ invokes the registered callback on button click with a function buttonLink
Proof: run empty-state | ✓ navigates to the create route when model route and CREATE permission are present
Proof: run empty-state | ✓ hides the action button without button text link or allowed route
Proof: run empty-state | ✓ renders the default create label when buttonText is empty
Proof: run empty-state | ✓ rejects unsafe buttonLink targets before navigating

**C37** - The empty-state theme slots render for every button size, the card dark class follows the scheme and the override reaches every leaf (AC 44)
Proof: run empty-state | ✓ renders the action button slot for every size so a wrapped label grows the pill
Proof: run empty-state | ✓ adds the dark palette class on the card root and ignores it when enableDarkMode is false
Proof: run empty-state | ✓ overrides every theme slot through the theme prop

### S5 - image family

**C38** - The image folder and its three subfolders ship the pattern files and the copied theme constants (AC 45)
Proof: run contract | ✓ gives every R07 component its pattern files and non-empty spec
Proof: run contract | ✓ keeps every R07 theme module free of runtime imports
Proof: run parity | ✓ matches every R07 theme constant to the for-angular reference

**C39** - `DecafImage` renders the wrapper, image classes, width attribute and caption figure contract (AC 46)
Proof: run image | ✓ renders img with the safe src alt and className
Proof: run image | ✓ renders the wrapper slot and fluid fallback and base rounding without width
Proof: run image | ✓ renders the base rounding when an explicit width is set without the fluid class
Proof: run image | ✓ renders no figure or figcaption without a caption
Proof: run image | ✓ renders the figure and figcaption slots when a caption is set

**C40** - `DecafImage` and `DecafImageGrid` reject unsafe image sources through `safeImageSrc` (AC 47)
Proof: run image | ✓ rejects unsafe image sources through safeImageSrc
Proof: run image-grid | ✓ rejects unsafe image sources through safeImageSrc
Proof: run security | ✓ binds allowed DecafCard href and image sources and drops unsafe ones
Proof: run security | ✓ binds allowed DecafImage sources and omits unsafe ones

**C41** - `DecafImageGrid` renders 1/2/3 columns with the fallback, the cell markup, mixed captions and stable `src` keys (AC 48, AC 49)
Proof: run image-grid | ✓ renders all images
Proof: run image-grid | ✓ applies 1 2 and 3 column grid classes and falls back to 2 for an unknown column
Proof: run image-grid | ✓ renders the image slot on every grid image
Proof: run image-grid | ✓ renders the figure and figcaption slots on a captioned cell
Proof: run image-grid | ✓ keeps a captionless cell as the plain div and img
Proof: run image-grid | ✓ wraps a captioned cell as figure with DecafImage and figcaption
Proof: run image-grid | ✓ renders a mixed grid with a figure only for the captioned entry
Proof: run image-grid | ✓ tracks cells by image.src so a caption change keeps the same img element

**C42** - The three fixed grid components render their copied assets and slots without engine registration or a dark reaction (AC 50)
Proof: run responsive-image | ✓ renders the fixed responsive image with its theme slots
Proof: run two-column-image-grid | ✓ renders the two-column grid with two fixed images and theme slots
Proof: run three-column-image-grid | ✓ renders the three-column grid with three fixed images and theme slots
Proof: run contract | ✓ registers the eight R07 engine tags and leaves the image components unregistered

**C43** - Every image component `theme` override reaches every leaf (AC 51)
Proof: run image | ✓ overrides every theme slot through the theme prop
Proof: run image-grid | ✓ overrides every theme slot through the theme prop
Proof: run responsive-image | ✓ overrides every theme slot through the theme prop
Proof: run two-column-image-grid | ✓ overrides every theme slot through the theme prop
Proof: run three-column-image-grid | ✓ overrides every theme slot through the theme prop

### S6 - legacy removal, callers, registration, security and gates

**C44** - The legacy card, container and empty-state files and sheets are removed and their names leave the barrels and root (AC 52)
Proof: run contract | ✓ removes the legacy RgxCard RgxContainer and RgxEmptyState files
Proof: run legacy | ✓ exports the complete component surface
Proof: run legacy | ✓ renames RgxIcon to DecafIcon and removes its legacy CSS sheet

**C45** - Layout, stepped form, list, table and demo callers moved to the new components and the existing specs stay green (AC 53)
Proof: run legacy | ✓ renders cards
Proof: run legacy | ✓ renders containers with flex classes
Proof: run legacy | ✓ renders empty states
Proof: run legacy | ✓ wraps crud form columns in a card
Proof: run legacy | ✓ renders stepped forms and advances pages
Proof: run legacy | PASS tests/unit/components-behavior.spec.tsx

**C46** - The thirteen components are exported, the eight engine tags are registered and the rendering and surface specs assert them (AC 54)
Proof: run contract | ✓ registers the eight R07 engine tags and leaves the image components unregistered
Proof: run legacy | ✓ registers every component selector exposed by for-angular
Proof: run legacy | ✓ exports the complete component surface

**C47** - The R07 contract spec proves the pattern files, type-only themes, StrictMode/SSR without `window`, no `forwardRef`, the shared types, the assets and the removals (AC 55)
Proof: run contract | ✓ gives every R07 component its pattern files and non-empty spec
Proof: run contract | ✓ keeps every R07 theme module free of runtime imports
Proof: run contract | ✓ renders every R07 component under StrictMode and on the server without window
Proof: run contract | ✓ never uses forwardRef in a R07 component source
Proof: run contract | ✓ exports the R07 shared type vocabulary from src/lib/shared/types.ts
Proof: run contract | ✓ copies the six fixed grid images into src/assets/images/grid-image
Proof: run contract | ✓ removes the legacy RgxCard RgxContainer and RgxEmptyState files

**C48** - Every R07 theme constant and the card `bodyWrap` output deep-equal the for-angular reference at `dade7939` (AC 56)
Proof: run parity | ✓ matches every R07 theme constant to the for-angular reference

**C49** - The HTML-sink security spec probes `DecafCardDescription` and `DecafEmptyState` for XSS and SMIL payloads and `barcode-sink-gate` stays green (AC 57)
Proof: run security | ✓ sanitizes a hostile DecafCardDescription content item while preserving benign markup
Proof: run security | ✓ sanitizes the SMIL set payload from DecafCardDescription content
Proof: run security | ✓ sanitizes the legacy animateColor payload from DecafCardDescription content
Proof: run security | ✓ sanitizes a hostile DecafEmptyState subtitle while preserving benign markup
Proof: run security | ✓ strips every SMIL animation element from DecafEmptyState subtitle
Proof: run security | PASS tests/unit/barcode-sink-gate.spec.tsx

**C50** - The URL-allowlist security spec probes `DecafEmptyState` buttonLink, `DecafCard` href/image and `DecafImage` src and `fa2-svg-sanitizer` stays green (AC 57)
Proof: run security | ✓ allows safe DecafEmptyState buttonLink targets and blocks dangerous ones
Proof: run security | ✓ binds allowed DecafCard href and image sources and drops unsafe ones
Proof: run security | ✓ binds allowed DecafImage sources and omits unsafe ones
Proof: run svg-probe | PASS tests/integration/fa2-svg-sanitizer.spec.tsx

**C51** - The FA-1 empty-state XSS spec keeps every payload inert through `RgxList`, `RgxTable` and `DecafEmptyState` and shows the search value as literal text (AC 57)
Proof: run security | ✓ RgxList renders the search value in the empty-state subtitle as inert text
Proof: run security | ✓ RgxTable renders the search value in the empty-state subtitle as inert text
Proof: run security | ✓ DecafEmptyState escapes the search value before the subtitle interpolation
Proof: run security | ✓ DecafEmptyState keeps every listed payload inert

**C52** - The row gates lint, tsc, test:all, build:prod with test:lib, test:circular, check-program and build-storybook pass and the copied asset is emitted (AC 58)
Proof: run full | Tests: passed,
Proof: run lib | test:lib OK
Proof: run circular | no circular dependency was found
Proof: run program | ok: 34 rows
Proof: `npm run build-storybook`
Proof: `test -f lib/assets/images/grid-image/image-01.svg`

## Coverage

| Set (size) | Member -> proof | Unproven |
| --- | --- | --- |
| shared surface types (6) | `ElementBoxShadow` C1 · `FlexPosition` C1 · `ToastLayout` C1 · `ToastColor` C1 · `IToastButton` C1 · `IToastEventDetail` C1 | - |
| R07 components (13) | DecafCard C9 · DecafCardTitle C20 · DecafCardSubtitle C20 · DecafCardDescription C21 · DecafCardMeta C20 · DecafContainer C3 · DecafAlert C24 · DecafEmptyState C33 · DecafImage C39 · DecafImageGrid C41 · DecafResponsiveImage C42 · DecafTwoColumnImageGrid C42 · DecafThreeColumnImageGrid C42 | - |
| pattern files per component (13) | table-driven over all 13 C47 | - |
| component specs (13) | table-driven over all 13 C47 | - |
| card branches (3) | static C9 · button C9 · anchor C9 | - |
| card disabled branches (2) | button C10 · anchor C10 | - |
| card image placements (4) | top C16 · bottom C16 · left C16 · right C16 | - |
| card body sizes (5) | blank C13 · small C13 · default C13 · medium C13 · large C13 | - |
| card shadow keys (5) | none C13 · small C13 · default C13 · medium C13 · large C13 | - |
| card color surfaces (13) | table-driven over all 13 C13 | - |
| card border shades (13) | table-driven over all 13 C13 | - |
| card theme slots (15) | imageFull C13 · imageSide C13 · titleWrap C13 · titleDivider C13 · bodyContent C13 · bodyWrap.blank C13 · bodyWrap.small C13 · bodyWrap.default C13 · bodyWrap.medium C13 · bodyWrap.large C13 · shadow.none C13 · shadow.small C13 · shadow.default C13 · shadow.medium C13 · shadow.large C13 | - |
| container sizes (5) | table-driven over all 5 C4 | - |
| container padding slots (7) | xsmall C5 · small C5 · large C5 · xlarge C5 · expand C5 · true C5 · false C5 | - |
| alert palette colors (11) | success C26 · danger C26 · warning C26 · primary C26 · secondary C26 · tertiary C26 · info C26 · light C26 · medium C26 · dark C26 · unset C26 | - |
| alert layouts (2) | baseline C29 · stacked C29 | - |
| alert content slots (3) | divider C28 · plain C28 · stacked C28 | - |
| alert border slots (12) | neutral C29 · success C29 · danger C29 · warning C29 · primary C29 · secondary C29 · tertiary C29 · info C29 · light C29 · medium C29 · dark C29 · default C29 | - |
| alert icon slots (11) | success C27 · danger C27 · warning C27 · primary C27 · secondary C27 · tertiary C27 · info C27 · light C27 · medium C27 · dark C27 · default C27 | - |
| alert role outcomes (2) | alert C26 · status C26 | - |
| alert animation slots (2) | enter C30 · leave C30 | - |
| alert button helpers (6) | normalize C24 · partition C24 · color C24 · fill C24 · classes C24 · icon/text C24 | - |
| empty-state button sizes (3) | small C37 · default C37 · large C37 | - |
| empty-state theme slots (2) | spinnerContainer C34 · actionButton C37 | - |
| empty-state action visibility paths (3) | buttonText C36 · buttonLink C36 · model+route+CREATE C36 | - |
| empty-state click paths (3) | string buttonLink C36 · function buttonLink C36 · model+route create C36 | - |
| image theme slots (5) | wrap C39 · imageFluid C39 · imageBase C39 · figure C39 · figcaption C39 | - |
| image grid columns (4) | 1 C41 · 2 C41 · 3 C41 · unknown C41 | - |
| image grid theme slots (3) | image C41 · figure C41 · figcaption C41 | - |
| responsive image theme slots (3) | wrap C42 · frame C42 · image C42 | - |
| two-column grid theme slots (2) | grid C42 · image C42 | - |
| three-column grid theme slots (2) | grid C42 · image C42 | - |
| theme constants (19) | cardTheme C48 · cardMetaTheme C48 · cardSubtitleTheme C48 · cardTitleTheme C48 · cardDescriptionTheme C48 · CARD_COLOR_CLASSES C48 · CARD_BORDER_SHADES C48 · containerTheme C48 · ContainerSizeClasses C48 · ContainerVerticalPaddingClasses C48 · ContainerVerticalPaddingClass C48 · alertTheme C48 · ALERT_ASSERTIVE_COLORS C48 · emptyStateTheme C48 · imageTheme C48 · imageGridTheme C48 · responsiveImageTheme C48 · twoColumnImageGridTheme C48 · threeColumnImageGridTheme C48 | - |
| registry tags (8) | card C46 · card-title C46 · card-subtitle C46 · card-description C46 · card-meta C46 · container C46 · alert C46 · empty-state C46 | - |
| removed legacy files (5) | RgxCard.tsx C44 · card.component.css C44 · RgxContainer.tsx C44 · RgxEmptyState.tsx C44 · empty-state.component.css C44 | - |
| migrated callers (5) | RgxLayout C45 · RgxSteppedForm C45 · RgxList C45 · RgxTable C45 · demo pages C45 | - |
| fixed grid assets (6) | image-01 C7 · image-02 C7 · image-03 C7 · image-04 C7 · image-05 C7 · image-06 C7 | - |
| security specs (5) | security-f2 C49 · security-f3 C50 · barcode-sink-gate C49 · fa1-empty-state-xss C51 · fa2-svg-sanitizer C50 | - |
| compatibility specs (5) | surface C44 · rendering C46 · components C45 · components-behavior C45 · theme-contract C44 | - |

| gates (7) | lint C52 · tsc C52 · test:all C52 · build:prod/test:lib C52 · test:circular C52 · check-program C52 · build-storybook C52 | - |

## Swept

- validation: C1, C10, C16, C35, C40, C49, C50, C51
- failure modes: C10, C24, C30, C36, C40, C50
- idempotency: C24, C30, C36
- authorization: C11, C36, C51
- concurrency: C24, C30
- data lifecycle: n/a - the components hold no persisted data; the copied assets are static files
- dependency failure: C1, C40, C50
- state transitions: C9, C10, C24, C30, C33, C34, C36
- observability: n/a - no logging or metrics requirement in this row; the a11y status region is C34 and the roles are C26

## Handoff

- **Settled mid-build:** none
- **Dispatched:** none
- **Boundary:** none closed yet
- **Abandoned:** none
- **Walked:** none yet
