# Layout and positioning checks

Build: `npm run lint`; `npx tsc --noEmit -p tsconfig.json`; `npm run build:prod`; `npm run test:lib`
Run helpers: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/layout-helpers.spec.ts`
Run grid: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/grid.spec.tsx`
Run flex: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/flex.spec.tsx`
Run col: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/col.spec.tsx`
Run layout: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/layout.spec.tsx`
Run hook-grid: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/hooks/use-rgx-grid.spec.tsx`
Run hook-overlay: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/hooks/use-rgx-overlay-panel.spec.tsx`
Run dropdown: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/dropdown.spec.tsx`
Run dropdown-item: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/dropdown-item.spec.tsx`
Run tab: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/tab.spec.tsx`
Run tooltip: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/tooltip.spec.tsx`
Run visible-when: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/visible-when.spec.tsx`
Run contract: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/layout-contract.spec.tsx`
Run parity: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/layout-theme-parity.spec.ts`
Run legacy: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/surface.spec.ts tests/unit/rendering.spec.tsx tests/unit/components.spec.tsx tests/unit/components-behavior.spec.tsx tests/unit/components/theme-contract.spec.tsx tests/unit/engine/core/exports.spec.ts tests/unit/styling/styles-bundle.spec.ts`
Run circular: `npm run test:circular`
Run program: `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`
Run lib: `npm run test:lib`
Run full: `npm run test:all`
Plan: `workdocs/ai/specs/features/layout-and-positioning/plan.md`

50 checks in 6 slices · 7 one-way doors · 0 open, of which 0 block

The specs live at `tests/unit/components/{grid,flex,col,layout,dropdown,dropdown-item,tab,tooltip,visible-when,layout-contract}.spec.tsx`,
`tests/unit/components/layout-helpers.spec.ts`, `tests/unit/components/layout-theme-parity.spec.ts`,
`tests/unit/hooks/{use-rgx-grid,use-rgx-overlay-panel}.spec.tsx` and the updated `tests/unit/surface.spec.ts`,
`tests/unit/rendering.spec.tsx`, `tests/unit/components-behavior.spec.tsx`. Test names in the proofs below are the
names the specs use; the implementer keeps them as written. Table sweeps run inside one `it` with a loop so the
printed line stays stable.

## Checks

### S1 - shared vocabulary, width helpers and the grid, flex and col primitives

**C1** - The shared vocabulary exports TooltipColor and LayoutGridGap, the root re-exports it and ITooltipConfig takes the for-angular shape (AC 1)
Proof: run contract | ✓ exports the R08 shared type vocabulary from src/lib/shared/types.ts
Proof: run contract | ✓ never uses forwardRef in a R08 component source
Proof: `npx tsc --noEmit -p tsconfig.json`

**C2** - The width resolvers emit raw grid fractions and flex weights exactly like for-angular (AC 2)
Proof: run helpers | ✓ emits raw grid fractions and collapses at the declared count
Proof: run helpers | ✓ passes declared strings through in grid mode (only half/full alias)
Proof: run helpers | ✓ supplies defaults for absent and zero columns
Proof: run helpers | ✓ resolves flex weights against the row total and normalizes 2-4 and 3-6

**C3** - DecafGrid ships the R08 pattern files, the type-only theme and the for-angular theme constant (AC 3)
Proof: run contract | ✓ gives every R08 component its pattern files and non-empty spec
Proof: run contract | ✓ keeps every R08 theme module free of runtime imports
Proof: run parity | ✓ matches every R08 theme constant to the for-angular reference

**C4** - DecafGrid renders the base, gap, modifier and caller classes and attaches the ref (AC 4)
Proof: run grid | ✓ renders a single root with the base and default gap classes
Proof: run grid | ✓ walks every gap value from the grid theme
Proof: run grid | ✓ applies the match divider bordered and childWidth modifiers
Proof: run grid | ✓ drops the gap modifier when gap is empty
Proof: run grid | ✓ appends caller classes and attaches the ref to the root

**C5** - DecafFlex ships the pattern files and renders only the configured flex modifier classes (AC 5)
Proof: run flex | ✓ renders only the base class by default
Proof: run flex | ✓ applies only configured flex modifier classes for every union key
Proof: run flex | ✓ emits the grid gap class for gap and caller classes
Proof: run contract | ✓ gives every R08 component its pattern files and non-empty spec
Proof: run parity | ✓ matches every R08 theme constant to the for-angular reference

**C6** - DecafCol maps width aliases and breakpoints and applies first, hidden and caller classes (AC 6)
Proof: run col | ✓ maps width aliases and named breakpoints from the theme map
Proof: run col | ✓ emits no width class without a width
Proof: run col | ✓ applies first and hidden classes and caller classes
Proof: run col | ✓ attaches the ref to the root
Proof: run parity | ✓ matches every R08 theme constant to the for-angular reference

**C7** - Every grid, flex and col theme override reaches every leaf (AC 7)
Proof: run grid | ✓ overrides every theme slot through the theme prop
Proof: run flex | ✓ overrides every theme slot through the theme prop
Proof: run col | ✓ overrides every theme slot through the theme prop

**C8** - The ported width, grid, flex and visibility sheets carry the for-angular rules with literal values and no palette (AC 8)
Proof: run helpers | ✓ sizes every fraction up to six columns in width.css breakpoint blocks
Proof: run grid | ✓ ships the ported grid utilities without a palette declaration
Proof: run flex | ✓ ships the ported flex utilities without a palette declaration
Proof: run col | ✓ ships the ported visibility utilities without a palette declaration

**C9** - The resolver table and every fraction up to six columns are proven by the layout helpers spec (AC 9)
Proof: run helpers | ✓ emits raw grid fractions and collapses at the declared count
Proof: run helpers | ✓ resolves flex weights against the row total and normalizes 2-4 and 3-6
Proof: run helpers | ✓ sizes every fraction up to six columns in width.css breakpoint blocks

### S2 - DecafLayout over the engine node and legacy definition paths

**C10** - DecafLayout ships the R08 pattern files, the type-only theme and the for-angular theme constant (AC 10)
Proof: run contract | ✓ gives every R08 component its pattern files and non-empty spec
Proof: run contract | ✓ keeps every R08 theme module free of runtime imports
Proof: run parity | ✓ matches every R08 theme constant to the for-angular reference

**C11** - DecafLayout accepts the for-angular props and carries the dark palette class on the root (AC 11)
Proof: run layout | ✓ adds the dark palette class on the root and ignores it when enableDarkMode is false
Proof: run layout | ✓ renders the layout section root and forwards the ref

**C12** - Row normalisation, LAST placement, flex growth, grid clamping and declared cols follow the contract (AC 12)
Proof: run layout | ✓ places a LAST child without a row on the last declared row in grid and flex mode
Proof: run layout | ✓ keeps an explicit row on a LAST child
Proof: run layout | ✓ places an unordered child without a row on row one
Proof: run layout | ✓ groups multiple LAST children without rows on the last row
Proof: run layout | ✓ clamps children whose row exceeds the declared rows into the last row
Proof: run layout | ✓ flex mode grows the declared row from the children row props
Proof: run layout | ✓ omits row containers without children

**C13** - Grid and flex width denominators follow the declared count, the maxColsLength cap and the row weight (AC 13)
Proof: run layout | ✓ derives grid widths from the declared column count
Proof: run layout | ✓ resolves flex weights for mixed columns and single-row full columns
Proof: run layout | ✓ uses full width when a child column is at least the row length
Proof: run layout | ✓ renders rows with the caller className and flex marker on the grid host

**C14** - Rows render through DecafGrid or a plain div and cells through DecafCol with translated titles and first flags (AC 14)
Proof: run layout | ✓ renders translated row titles as the first full-width column
Proof: run layout | ✓ translates the row title and follows language changes
Proof: run layout | ✓ passes breakpoint first and resolved visibility to cols
Proof: run layout | ✓ renders plain row blocks when grid is disabled
Proof: run layout | ✓ keeps the flex-mode marker on a plain row when the grid is disabled

**C15** - The engine node path renders node children through RgxNodeView and reproduces the uilayout decorator contract (AC 15)
Proof: run layout | ✓ renders engine-materialized layout rows from the node children with session lookup
Proof: run layout | ✓ reproduces the uilayout decorator grid contract through the engine
Proof: run layout | ✓ reproduces the uilayout decorator flex contract and row growth through the engine

**C16** - The legacy definitions path filters visibility, forwards operation and formProvider, wraps crud form and keeps frozen inputs (AC 16)
Proof: run layout | ✓ groups children definitions into ordered rows and renderer columns
Proof: run layout | ✓ omits skipped definitions and keeps explicit visibility hidden false
Proof: run layout | ✓ widens children definitions into dcf-hidden columns when includeHidden is set
Proof: run layout | ✓ accepts a deep-frozen children definitions array without mutation
Proof: run layout | ✓ wraps crud form columns in a card and forwards cardBody and cardType

**C17** - wrapItems wraps cells in a dcf-list-item element, no Ionic renders and the theme override reaches every leaf (AC 17)
Proof: run layout | ✓ wraps cell content in a dcf-list-item element when wrapItems is true
Proof: run layout | ✓ renders no Ionic elements
Proof: run layout | ✓ overrides every theme slot through the theme prop

**C18** - layout.css ports the layout rules, the story imports it and the legacy components-behavior block is dropped (AC 18)
Proof: run layout | ✓ ships the ported layout utilities without a palette declaration
Proof: run legacy | PASS tests/unit/components-behavior.spec.tsx

### S3 - useRgxGrid and useRgxOverlayPanel hooks with their helpers

**C19** - The grid constants, interfaces and getRows port the for-angular row grouping (AC 19)
Proof: run hook-grid | ✓ groups visible children into rows with a 1px tolerance
Proof: run hook-grid | ✓ sorts each row left to right and omits invisible children
Proof: run hook-grid | ✓ normalizes offsets through the offsetParent chain when siblings differ
Proof: run hook-grid | ✓ always returns at least one row

**C20** - useRgxGrid adds the base class, observes children and resizes, toggles row classes, keeps the skip guard and cleans up (AC 20)
Proof: run hook-grid | ✓ adds the base class to a host that is not skipped
Proof: run hook-grid | ✓ toggles the margin class on later rows and the first-column class per row
Proof: run hook-grid | ✓ toggles the last child of each row as first when document dir is rtl
Proof: run hook-grid | ✓ skips hosts matching the grid skip selectors
Proof: run hook-grid | ✓ skips missing observer implementations
Proof: run hook-grid | ✓ bails out when the host is disconnected
Proof: run hook-grid | ✓ disconnects observers and cancels the pending frame on unmount
Proof: run hook-grid | ✓ renders on the server without window

**C21** - openOverlayPanel lifts panels into the top layer with flip, clamp, constrain, auto placement and cleanup (AC 21)
Proof: run hook-overlay | ✓ does nothing without the Popover API
Proof: run hook-overlay | ✓ shows the panel below the anchor at its left edge at least as wide
Proof: run hook-overlay | ✓ flips above when there is no room below and more room above
Proof: run hook-overlay | ✓ clamps horizontally inside the viewport
Proof: run hook-overlay | ✓ constrains the height and scrolls when neither side fits
Proof: run hook-overlay | ✓ reads placement alignment and gap from the panel CSS when auto
Proof: run hook-overlay | ✓ omits the inherited colour when inheritColor is false
Proof: run hook-overlay | ✓ reports the used side left and anchor rect through onPlace
Proof: run hook-overlay | ✓ repositions on window resize and on scroll of composed ancestors
Proof: run hook-overlay | ✓ ignores scrolls inside the panel
Proof: run hook-overlay | ✓ cleans up listeners observers and the popover style on close and unmount

**C22** - useRgxOverlayPanel opens with a resolved anchor, closes on changes and stays inert on the server (AC 22)
Proof: run hook-overlay | ✓ leaves the width alone when matchWidth is false
Proof: run hook-overlay | ✓ closes when open becomes false and reopens when it becomes true
Proof: run hook-overlay | ✓ does nothing on the server without window

**C23** - The grid and overlay hook specs prove the for-angular directive cases (AC 23)
Proof: run hook-grid | ✓ toggles the margin class on later rows and the first-column class per row
Proof: run hook-overlay | ✓ shows the panel below the anchor at its left edge at least as wide
Proof: run contract | ✓ exports the R08 components hooks helpers and access rules from the package root

### S4 - DecafDropdown and DecafDropdownItem

**C24** - The dropdown folder and its item folder ship the pattern files and the for-angular theme constants (AC 24)
Proof: run contract | ✓ gives every R08 component its pattern files and non-empty spec
Proof: run contract | ✓ keeps every R08 theme module free of runtime imports
Proof: run parity | ✓ matches every R08 theme constant to the for-angular reference

**C25** - DecafDropdown renders nothing closed and the menu panel with classes, id, name and dark class open (AC 25)
Proof: run dropdown | ✓ renders nothing when isOpen is false
Proof: run dropdown | ✓ renders the menu panel with its classes id and accessible name
Proof: run dropdown | ✓ omits aria-label and aria-labelledby when unset
Proof: run dropdown | ✓ adds the dark palette class on the root and ignores it when enableDarkMode is false

**C26** - The panel positions through the overlay hook against the anchor fallback and closes on outside mousedown with the toggle lookups (AC 26)
Proof: run dropdown | ✓ positions the panel through the overlay panel hook against the anchor fallback
Proof: run dropdown | ✓ closes on an outside mousedown once and removes the listener
Proof: run dropdown | ✓ keeps the menu open when the own aria-controls toggle is clicked
Proof: run dropdown | ✓ keeps the menu open when the own dropdown-toggle trigger is clicked
Proof: run dropdown | ✓ closes when another dropdown toggle or an outside element is clicked

**C27** - Menu focus, roving tabindex, arrow/Home/End navigation, Escape focus return, Tab close and item clicks follow the menu contract (AC 27)
Proof: run dropdown | ✓ focuses the first enabled item on open and skips unavailable items
Proof: run dropdown | ✓ wraps arrow navigation and moves focus with roving tabindex
Proof: run dropdown | ✓ jumps to the enabled boundaries with Home and End
Proof: run dropdown | ✓ closes on Escape and returns focus to the previously focused element
Proof: run dropdown | ✓ closes on Tab without returning focus
Proof: run dropdown | ✓ closes when an enabled menu item is clicked and returns focus
Proof: run dropdown | ✓ ignores clicks on disabled items and the panel background

**C28** - DecafDropdownItem renders the menu roles, disabled contract, click prevention and router navigation (AC 28)
Proof: run dropdown-item | ✓ renders a single button with the base classes and menuitem role
Proof: run dropdown-item | ✓ renders menuitemradio with aria-checked when checked is set
Proof: run dropdown-item | ✓ forwards ariaLabel disabled tabindex and caller classes
Proof: run dropdown-item | ✓ prevents the click and does nothing while disabled
Proof: run dropdown-item | ✓ calls onClick once with the event when no route is set
Proof: run dropdown-item | ✓ navigates through the router and emits no click when route is set

**C29** - The dropdown specs prove the theme overrides and the story covers the menu states (AC 29)
Proof: run dropdown | ✓ overrides every theme slot through the theme prop
Proof: run dropdown-item | ✓ overrides every theme slot through the theme prop
Proof: run contract | ✓ gives every R08 component its pattern files and non-empty spec

### S5 - DecafTab

**C30** - DecafTab ships the pattern files and the tab theme copied byte for byte (AC 30)
Proof: run contract | ✓ gives every R08 component its pattern files and non-empty spec
Proof: run contract | ✓ keeps every R08 theme module free of runtime imports
Proof: run parity | ✓ matches every R08 theme constant to the for-angular reference

**C31** - DecafTab accepts the for-angular props, derives the uid and carries the root classes and dark class (AC 31)
Proof: run tab | ✓ derives the tab and panel ids from uid and a stable default prefix
Proof: run tab | ✓ adds the dark palette class on the root
Proof: run tab | ✓ appends caller classes to the root class

**C32** - The tablist, tabs and panels render the ARIA contract with roving tabindex and the selected-index fallback (AC 32)
Proof: run tab | ✓ renders the ARIA tablist tab and panel contract
Proof: run tab | ✓ selects the first enabled tab when activeIndex targets a disabled item

**C33** - renderPanel renders one panel per item and projected content stays mounted with hidden panel associations (AC 33)
Proof: run tab | ✓ renders a panel per item from renderPanel and hides inactive ones
Proof: run tab | ✓ keeps projected content visible after switching tabs

**C34** - Selection emits onChange and the handler, clicks on selected or disabled tabs are ignored and the keyboard pattern wraps and activates (AC 34)
Proof: run tab | ✓ selects a clicked enabled tab emits tabChange and calls the handler
Proof: run tab | ✓ ignores clicks on the selected tab and on disabled tabs
Proof: run tab | ✓ wraps arrow navigation over enabled tabs and skips disabled ones
Proof: run tab | ✓ moves focus to the enabled boundaries with Home and End
Proof: run tab | ✓ activates the focused tab with Enter and Space
Proof: run tab | ✓ follows the left position with vertical arrows and aria orientation

**C35** - Titles translate and follow language changes, icons are hidden and the spec walks every position, mode and theme override (AC 35)
Proof: run tab | ✓ translates tab title keys and follows language changes
Proof: run tab | ✓ renders an item icon hidden from assistive technology
Proof: run tab | ✓ walks every position and mode through the theme slot functions
Proof: run tab | ✓ overrides every theme function and string slot through the theme prop

### S6 - DecafTooltip, DecafVisibleWhen, removals, callers, registration, contract/parity and gates

**C36** - The tooltip config and stylesheet copy the for-angular theme and surface rules without a palette (AC 36)
Proof: run parity | ✓ matches every R08 theme constant to the for-angular reference
Proof: run tooltip | ✓ ships the ported tooltip stylesheet without a palette declaration

**C37** - DecafTooltip ships the pattern files, accepts the props, clones the child host or spans text and merges the theme (AC 37)
Proof: run contract | ✓ gives every R08 component its pattern files and non-empty spec
Proof: run contract | ✓ keeps every R08 theme module free of runtime imports
Proof: run tooltip | ✓ prefers a cloned child element as the host and appends the bubble inside it
Proof: run tooltip | ✓ overrides every theme slot through the theme prop

**C38** - Option defaults, sanitization, length gating, truncation and host classes follow the contract (AC 38)
Proof: run tooltip | ✓ resolves string and object options with the for-angular defaults
Proof: run tooltip | ✓ strips markup from the tooltip text
Proof: run tooltip | ✓ keeps short or empty tooltips inactive without touching the host
Proof: run tooltip | ✓ renders a bubble only when the text exceeds the limit and limit zero always shows it
Proof: run tooltip | ✓ truncates the host visible content when requested

**C39** - The bubble carries the theme classes, unique id and plain text and is positioned through the overlay helper with cleanup (AC 39)
Proof: run tooltip | ✓ renders the bubble inside the host with its theme color and unique id
Proof: run tooltip | ✓ positions the bubble through the overlay panel helper and updates the side and arrow
Proof: run tooltip | ✓ renders nothing of the bubble at rest and renders on the server without window

**C40** - Hover, keyboard focus, pointer origin, Escape dismissal and leave/re-entry rules control the bubble (AC 40)
Proof: run tooltip | ✓ shows the bubble on pointer hover and hides it on leave
Proof: run tooltip | ✓ shows the bubble on keyboard focus and ignores pointer origin focus
Proof: run tooltip | ✓ dismisses with Escape until pointer and keyboard focus leave
Proof: run tooltip | ✓ clears a pointer-held dismissal on re-entry while keyboard dismissal persists

**C41** - Host naming and aria-describedby follow the for-angular semantics and announce false writes nothing (AC 41)
Proof: run tooltip | ✓ adds and restores aria-describedby on the host
Proof: run tooltip | ✓ names a plain nameless host with role img and aria-label
Proof: run tooltip | ✓ skips naming a host with interactive or custom descendants
Proof: run tooltip | ✓ keeps an authored role or name on the host
Proof: run tooltip | ✓ labels nameless native controls without changing their role
Proof: run tooltip | ✓ labels form controls with labels placeholders and input values
Proof: run tooltip | ✓ gives an icon-only decaf button and a wrapper around an unnamed control role group
Proof: run tooltip | ✓ labels icon-only ion elements without a role change
Proof: run tooltip | ✓ leaves table cells named hosts and explicit roles untouched
Proof: run tooltip | ✓ writes nothing when announce is false
Proof: run tooltip | ✓ cleans up written attributes and the parent class on unmount

**C42** - The tooltip spec walks every color, proves the ported cases, StrictMode and server rendering (AC 42)
Proof: run tooltip | ✓ walks every tooltip color through the DOM from the theme constant
Proof: run tooltip | ✓ renders nothing of the bubble at rest and renders on the server without window
Proof: run contract | ✓ renders every R08 component under StrictMode and on the server without window

**C43** - The access rules types, default rule and provider merge by name (AC 43)
Proof: run visible-when | ✓ merges provider levels by name with the nearest level winning
Proof: run visible-when | ✓ supports the default rule name when rule is omitted
Proof: run contract | ✓ exports the R08 components hooks helpers and access rules from the package root

**C44** - DecafVisibleWhen renders by rule outcome, handles missing rules, passes the context and follows async rules (AC 44)
Proof: run visible-when | ✓ renders children when the rule allows synchronously
Proof: run visible-when | ✓ renders the else branch when the rule denies
Proof: run visible-when | ✓ renders nothing when denied without an else branch
Proof: run visible-when | ✓ renders children when no rules provider exists
Proof: run visible-when | ✓ hides and warns when the named rule is missing
Proof: run visible-when | ✓ renders nothing while an async rule is pending and follows its resolution
Proof: run visible-when | ✓ passes requires operation route and data to the rule

**C45** - The visible-when spec proves re-evaluation, stale result discard, no denied mount, StrictMode and server rendering (AC 45)
Proof: run visible-when | ✓ re-evaluates on input change and discards a stale promise
Proof: run visible-when | ✓ never mounts children while denied
Proof: run visible-when | ✓ stops pending work on unmount
Proof: run visible-when | ✓ renders on the server without window

**C46** - The legacy layout and tooltip files are removed with callers moved and no alias (AC 46)
Proof: run contract | ✓ removes the legacy RgxLayout RgxTooltip and layout stylesheet
Proof: run legacy | ✓ exports the complete component surface
Proof: run legacy | ✓ exports engine, services, pipes, and utils

**C47** - Registration, barrels and surface specs list the five registered tags, the four unregistered components and the new names (AC 47)
Proof: run contract | ✓ registers the five R08 engine tags and leaves the four components unregistered
Proof: run contract | ✓ exports the R08 components hooks helpers and access rules from the package root
Proof: run legacy | ✓ exports the complete component surface
Proof: run legacy | ✓ registers every component selector exposed by for-angular

**C48** - The R08 contract spec proves pattern files, type-only themes, StrictMode/SSR, no forwardRef, shared types, removals and tags (AC 48)
Proof: run contract | ✓ gives every R08 component its pattern files and non-empty spec
Proof: run contract | ✓ keeps every R08 theme module free of runtime imports
Proof: run contract | ✓ renders every R08 component under StrictMode and on the server without window
Proof: run contract | ✓ never uses forwardRef in a R08 component source
Proof: run contract | ✓ exports the R08 shared type vocabulary from src/lib/shared/types.ts
Proof: run contract | ✓ removes the legacy RgxLayout RgxTooltip and layout stylesheet
Proof: run contract | ✓ registers the five R08 engine tags and leaves the four components unregistered

**C49** - Every R08 theme constant and the tab theme function outputs deep-equal the for-angular reference at dade7939 (AC 49)
Proof: run parity | ✓ matches every R08 theme constant to the for-angular reference

**C50** - The row gates pass, the bundled stylesheet carries the ported rules and the stories were checked (AC 50)
Proof: run full | Tests: passed,
Proof: run lib | test:lib OK
Proof: run circular | no circular dependency was found
Proof: run program | ok: 34 rows
Proof: `npm run build-storybook`

## Coverage

| Set (size) | Member -> proof | Unproven |
| --- | --- | --- |
| R08 shared types (2) | `TooltipColor` C1 · `LayoutGridGap` C1 | - |
| ITooltipConfig fields (7) | text C1 · truncate C1 · limit C1 · trail C1 · position C1 · color C1 · announce C1 | - |
| R08 components (9) | DecafLayout C10 · DecafGrid C3 · DecafFlex C5 · DecafCol C6 · DecafDropdown C24 · DecafDropdownItem C24 · DecafTab C30 · DecafTooltip C37 · DecafVisibleWhen C44 | - |
| pattern files per component (9) | table-driven over all 9 C48 | - |
| component specs (9) | table-driven over all 9 C48 | - |
| registered tags (5) | layout C47 · grid C47 · flex C47 · col C47 · tab C47 | - |
| unregistered components (4) | dropdown C47 · dropdown-item C47 · tooltip C47 · visible-when C47 | - |
| removed legacy files (3) | RgxLayout.tsx C46 · layout.component.css C46 · RgxTooltip.tsx C46 | - |
| migrated callers (4) | RgxTable C46 · demo/main.tsx C46 · barrels C47 · register-defaults C47 | - |
| grid gaps (5) | small C4 · medium C4 · large C4 · collapse C4 · empty C4 | - |
| grid modifiers (4) | match C4 · divider C4 · bordered C4 · childWidth C4 | - |
| flex justifications (5) | left C5 · center C5 · right C5 · between C5 · around C5 | - |
| flex aligns (4) | stretch C5 · top C5 · middle C5 · bottom C5 | - |
| flex directions (4) | row C5 · row-reverse C5 · column C5 · column-reverse C5 | - |
| flex wraps (3) | wrap C5 · nowrap C5 · wrap-reverse C5 | - |
| col breakpoints (4) | small C6 · medium C6 · large C6 · xlarge C6 | - |
| col width forms (3) | half C6 · full C6 · raw fraction C6 | - |
| layout row forms (3) | number C12 · array C12 · default C12 | - |
| layout LAST placement (3) | unordered C12 · explicit row C12 · multiple C12 | - |
| layout denominator sources (4) | declared count C13 · raw grid fraction C13 · flex row weight C13 · flex normalization C13 | - |
| layout row containers (3) | grid row C14 · plain row C14 · flex marker C14 | - |
| layout child paths (2) | engine node C15 · legacy definitions C16 | - |
| layout legacy cases (5) | hidden skipped C16 · hidden included C16 · crud-form card C16 · frozen input C16 · wrapItems C17 | - |
| grid row grouping cases (4) | grouping C19 · left-to-right sort C19 · offsetParent chain C19 · empty row C19 | - |
| grid hook behaviours (5) | base class C20 · row toggling C20 · RTL C20 · skip guard C20 · teardown C20 | - |
| overlay options (7) | align C21 · placement C21 · matchWidth C22 · gap C21 · inheritColor C21 · constrain C21 · onPlace C21 | - |
| overlay outcomes (6) | below C21 · flip C21 · clamp C21 · auto CSS C21 · scroll ancestors C21 · cleanup C21 | - |
| dropdown roles (2) | menuitem C28 · menuitemradio C28 | - |
| menu navigation keys (5) | ArrowDown C27 · ArrowUp C27 · Home C27 · End C27 · Escape/Tab C27 | - |
| dropdown toggle lookups (3) | aria-controls C26 · dropdown-toggle class C26 · previous sibling fallback C26 | - |
| tab positions (2) | top C32 · left C34 | - |
| tab modes (3) | default C30 · toggle C30 · button C30 | - |
| tab item states (3) | active C32 · inactive C32 · disabled C32 | - |
| tooltip colors (7) | primary C42 · success C42 · error C42 · warning C42 · info C42 · light C42 · dark C42 | - |
| tooltip position modes (3) | top C38 · bottom C38 · over C38 | - |
| tooltip reveal paths (4) | hover C40 · keyboard focus C40 · pointer origin C40 · Escape C40 | - |
| tooltip host naming cases (9) | plain host C41 · interactive descendant C41 · authored role C41 · native controls C41 · form controls C41 · group wrappers C41 · ion elements C41 · table cells C41 · announce false C41 | - |
| theme constants (11) | layoutTheme C49 · gridTheme C49 · flexTheme C49 · colTheme C49 · ColBreakPointSuffix C49 · dropdownTheme C49 · dropdownItemTheme C49 · tooltipTheme C49 · tabTheme root C49 · tabTheme tabList/tab C49 · tabTheme active/inactive/disabled/panel C49 | - |
| tab theme function outputs (6) | top-default C49 · top-toggle C49 · top-button C49 · left-default C49 · left-toggle C49 · left-button C49 | - |
| access rule outcomes (4) | sync allow C44 · sync deny C44 · promise allow C44 · promise deny C44 | - |
| ported sheets (6) | layout.css C18 · grid.css C8 · flex.css C8 · width.css C8 · visibility.css C8 · tooltip.css C36 | - |
| compatibility specs (4) | surface C46 · rendering C47 · components C46 · components-behavior C18 | - |
| gates (7) | lint C50 · tsc C50 · test:all C50 · build:prod/test:lib C50 · test:circular C50 · check-program C50 · build-storybook C50 | - |

## Swept

- validation: C38, C41, C44
- failure modes: C16, C21, C40, C44
- idempotency: C27, C44
- authorization: C44, C45
- concurrency: C20, C45
- data lifecycle: n/a - the components hold no persisted data; the ported sheets are static CSS
- dependency failure: C44, C45
- state transitions: C27, C32, C34, C40, C44
- observability: C44 (the missing-rule warning), C45 (no logging requirement beyond it)

## Handoff

- **Settled mid-build:** none
- **Dispatched:** none
- **Boundary:** none closed yet
- **Abandoned:** none
- **Walked:** none yet
