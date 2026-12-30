# Routes, pages and shell checks

Build: `npm run lint`; `npx tsc --noEmit -p tsconfig.json`
Run decorators: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/contract/ui-route-decorators.spec.tsx`
Run routes: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/routes.spec.tsx`
Run guard: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/guards/RgxGuard.spec.tsx`
Run page-hook: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/hooks/useRgxPage.spec.tsx`
Run page: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/page.spec.tsx`
Run lang-toggle: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/lang-toggle.spec.tsx`
Run theme-toggle: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/theme-toggle.spec.tsx`
Run not-found: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/not-found.spec.tsx`
Run menu-builder: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/menu-builder.spec.ts`
Run menu: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/menu.spec.tsx`
Run imenu: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/imenu.spec.tsx`
Run header: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/header.spec.tsx`
Run shell: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/shell.spec.tsx`
Run shell-contract: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/shell-contract.spec.tsx`
Run parity: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/shell-theme-parity.spec.ts`
Run precedence: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/contract/route-data-precedence.spec.tsx`
Run doc: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/contract/route-access-doc.spec.tsx`
Run crud-route: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/contract/crud-route.spec.tsx`
Run selection: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/contract/page-component-selection.spec.tsx`
Run views-route: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/contract/views-route.spec.tsx`
Run handlers: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/contract/route-handlers.spec.tsx`
Run model-support: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/contract/model-support.spec.tsx`
Run surface: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/surface.spec.ts tests/unit/rendering.spec.tsx tests/unit/components/theme-contract.spec.tsx tests/unit/components/layout-contract.spec.tsx`
Run s2: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/security-f2-html-sinks.spec.tsx tests/unit/security-f3-url-allowlist.spec.tsx tests/unit/barcode-sink-gate.spec.tsx tests/integration/fa1-empty-state-xss.spec.tsx tests/integration/fa2-svg-sanitizer.spec.tsx`
Run circular: `npm run test:circular`
Run program: `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`
Run lib: `npm run test:lib`
Run full: `npm run test:all`
Run storybook: `npm run build-storybook`
Run demo: `npm run build:demo`
Plan: `workdocs/ai/specs/features/routes-page-shell/plan.md`

33 checks in 8 slices · 12 one-way doors · 0 open, of which 0 block

The new specs live at `tests/unit/engine/routes.spec.tsx`, `tests/unit/engine/contract/ui-route-decorators.spec.tsx`,
`tests/unit/guards/RgxGuard.spec.tsx`, `tests/unit/hooks/useRgxPage.spec.tsx`,
`tests/unit/components/{page,header,shell,menu,imenu,lang-toggle,theme-toggle,not-found}.spec.tsx`,
`tests/unit/components/menu-builder.spec.ts`, `tests/unit/components/shell-contract.spec.tsx`,
`tests/unit/components/shell-theme-parity.spec.ts` and `tests/unit/engine/contract/{route-data-precedence,route-access-doc,crud-route,page-component-selection,views-route,route-handlers}.spec.tsx`.
Test names in the proofs below are the names the specs must use; the implementer keeps them as written. Test counts:
decorators 4, routes 13, guard 6, page-hook 5, page 8, lang-toggle 4, theme-toggle 3, not-found 3, menu-builder 5,
menu 11, imenu 8, header 8, shell 10, shell-contract 4, parity 1, precedence 10, doc 2, crud-route 4, selection 3,
views-route 12, handlers 9, model-support 1 added case.

## Checks

### S1 - route decorators and metadata readers

**C1** - The uidecorators folder ships constants decorators interfaces types readers index with the reference keys, uiroutes, uipage, uiguard and slot decorators (AC 1, AC 2)
Proof: run decorators | ✓ records uiroutes name and props and lists uipage fields in declaration order with their reflected type
Proof: run decorators | ✓ records uiguard props and inheritKeys defaulting omitted inheritKeys to true
Proof: run decorators | ✓ accepts a bare function or guard class as canActivate and delegates each slot decorator to uiguard

**C2** - Route readers expose routes, page entries in declaration order with reflected type, guard metadata and slot callbacks (AC 1, AC 3)
Proof: run decorators | ✓ reads guard slot callbacks and page configuration through the route readers

### S2 - toReactRoutes and route shape

**C3** - toReactRoutes keeps plain arrays with Decaf keys in data and rejects wildcards not last, duplicate paths and model instances (AC 4)
Proof: run routes | ✓ keeps a plain route array with Decaf keys moved into data
Proof: run routes | ✓ rejects a wildcard that is not last and duplicate non-empty paths at one level
Proof: run routes | ✓ rejects a model instance on a route configuration

**C4** - Views and list/crud shorthands merge into one data.views key with nested props and legacy keys removed (AC 6)
Proof: run routes | ✓ merges views list and crud shorthands into one data views key with nested props merged
Proof: run precedence | ✓ consumes shorthand-only list and CRUD views into data.views
Proof: run precedence | ✓ keeps views-only entries in data.views
Proof: run precedence | ✓ merges shorthand over views by key, including nested props
Proof: run precedence | ✓ removes legacy generated keys while preserving Angular Route.component passthrough
Proof: run precedence | ✓ passes raw views without replacing route model or modelName

**C5** - Route data resolves caller data under generated keys under page inputs with page.model normalized to modelName and route override (AC 7)
Proof: run precedence | ✓ generated keys beat caller data, and page inputs beat both
Proof: run precedence | ✓ keeps page.props separate from views props
Proof: run precedence | ✓ normalizes page.model to modelName, not the loaded-model input
Proof: run precedence | ✓ does not bind page inputs for a route with a custom loader
Proof: run precedence | ✓ keeps the declared route path default and page.route override

**C6** - Decorated field paths, CRUD child expansion, fixed/form-only singles and lazy model loaders follow the transform contract (AC 5, AC 8)
Proof: run routes | ✓ defaults decorated field paths to the property name unless a matcher is declared
Proof: run routes | ✓ expands a list-only model into index and operation children and keeps fixed-operation and form-only models single
Proof: run routes | ✓ resolves lazy model loaders with a modelName resolver and expands conservative CRUD children

**C7** - Route reserved keys, access keys, menu, elements, renderReactRoutes and the lazy default page follow door 3 (AC 9, AC 10)
Proof: run routes | ✓ passes route reserved keys access keys and menu through to the generated route object
Proof: run routes | ✓ renders React Router Route elements with lazy and direct components and navigate redirects
Proof: run routes | ✓ uses a lazy default page for routable leaves and none for redirects or group parents

### S3 - RgxGuard, guard inheritance and access keys

**C8** - RgxGuard defaults allow, function and class guards convert and instantiate per evaluation, and the guard boundary evaluates canActivate, ancestor canActivateChild, canMatch and canDeactivate (AC 11, AC 12, AC 16)
Proof: run guard | ✓ allows every slot by default
Proof: run guard | ✓ runs a function guard and redirects on a returned route string
Proof: run guard | ✓ detects a guard class by its slot method and instantiates it per evaluation
Proof: run guard | ✓ evaluates canActivate and ancestor canActivateChild before rendering the route element
Proof: run guard | ✓ blocks a location change when canDeactivate denies and restores the previous location
Proof: run guard | ✓ renders nothing when canMatch denies and runs guards before the model loader resolves

**C9** - Reserved uiguard props throw, uiguard props win, inheritKeys modes apply and blockOperations resolves own, model and parent (AC 13, AC 14, AC 15)
Proof: run routes | ✓ throws on reserved uiguard props and applies uiguard props over uipage keys
Proof: run routes | ✓ inherits omitted true arrays accumulate false resets and access keys join the list
Proof: run routes | ✓ resolves blockOperations own model blocked parent and warns for an unregistered model

**C10** - The uidecorators README documents the emitted guard contract, slot decorators, inheritance modes and blockOperations (AC 17)
Proof: run doc | ✓ documents the uiguard declaration contract slot decorators inheritance modes and blockOperations rules in the uidecorators README
Proof: run doc | ✓ keeps the route access guidance aligned when a route access skill exists and records its absence otherwise

### S4 - useRgxPage and DecafPage

**C11** - The page folder ships its files, theme, registration, stories and overrides every slot (AC 18)
Proof: run page | ✓ ships its folder theme parity stories registration and overrides every slot

**C12** - useRgxPage derives views, operations, loader cache, titles and navigation (AC 19, AC 20)
Proof: run page-hook | ✓ derives list globals and crud globals from the active view and blocks operations
Proof: run page-hook | ✓ resolves form-only models to create and unknown operations to the list view
Proof: run page-hook | ✓ resolves each view model source once and discards a stale loader completion
Proof: run page-hook | ✓ resolves the locale title keys and ignores a stale translation result
Proof: run page-hook | ✓ navigates to create and back from the page route and clears the record on list state

**C13** - DecafPage renders the themed root, fullscreen card title, renderer forwarding and no nested main landmark (AC 21)
Proof: run page | ✓ renders one renderer inside the themed page root without a nested main landmark
Proof: run page | ✓ switches the container to fullscreen and hides the card title while keeping className
Proof: run page | ✓ passes page inputs and list globals into the renderer
Proof: run page | ✓ passes the model name and active operation for the form renderer branch
Proof: run page | ✓ renders a form-only model without a pinned component and a raw views object
Proof: run page | ✓ renders the resolved title after the async resolution and follows title changes
Proof: run page | ✓ translates the title only while translatable is true and filters blocked operations

**C14** - The page component selection contract closes model support selection, view tag override and supplied model instance (AC 37)
Proof: run selection | ✓ lets model support select the default list container without a route component pin
Proof: run selection | ✓ forwards the optional list tag override and retains model props
Proof: run selection | ✓ renders a supplied model instance through the engine-owned list selection

### S5 - language toggle, theme toggle and not-found

**C15** - The language toggle ships its folder theme, props, language switch, queued persistence and override (AC 22, AC 23)
Proof: run lang-toggle | ✓ renders the icon-only mode by default and the label in full mode
Proof: run lang-toggle | ✓ opens and closes the dropdown and reflects aria-expanded
Proof: run lang-toggle | ✓ switches the active language persists the choice in order and ignores re-selecting it
Proof: run lang-toggle | ✓ applies borders fill and theme overrides and sizes from --dcf-control-height

**C16** - The theme toggle ships its folder theme, icons, aria label, dark mode toggle and override (AC 24)
Proof: run theme-toggle | ✓ renders the configured light and dark icon names for each theme and the translated aria label
Proof: run theme-toggle | ✓ toggles the media service theme when clicked
Proof: run theme-toggle | ✓ applies borders fill and theme overrides and sizes from --dcf-control-height

**C17** - The not-found component ships its folder theme, copy, 404 artwork, home navigation, footer and override (AC 25)
Proof: run not-found | ✓ renders the translated heading danger artwork message and back button
Proof: run not-found | ✓ navigates to the configured home route and hides the footer without an app name
Proof: run not-found | ✓ renders the footer with the app name and year and overrides every theme slot

### S6 - menu, menu list and builder

**C18** - The menu builder labels, URLs, exclusions, separator default, dedupe and filterRoutes follow door 8 (AC 26)
Proof: run menu-builder | ✓ labels items from menu label or route path and promotes children of routes without menu
Proof: run menu-builder | ✓ joins absolute urls across ancestors and drops wildcard redirect and parameterized routes
Proof: run menu-builder | ✓ defaults menu routes with menu children to a separator and respects separator false
Proof: run menu-builder | ✓ copies menu icon color activeWhen and footer and dedupes urls first declared wins
Proof: run menu-builder | ✓ filters denied route subtrees without mutating the input and awaits async filters

**C19** - The menu folder ships its files, 30-slot theme with ab55080e separator sizing, registration, stories and override (AC 27)
Proof: run menu | ✓ ships its folder theme parity stories registration and overrides every slot

**C20** - The menu build pipeline, sequence guards, service registration, collapse cycle, fixedOnly and matchMedia follow door 8 (AC 28)
Proof: run menu | ✓ renders explicit items without building and fills the menu from routes through the builder
Proof: run menu | ✓ applies the filter before the build handler and rebuilds when handlers change
Proof: run menu | ✓ guards async builds against stale results and logs one error keeping previous items
Proof: run menu | ✓ registers in the menu service emits SidebarToggle and applies the three state collapse cycle
Proof: run menu | ✓ runs matchMedia at the breakpoint resets state below it and keeps fixedOnly pinned

**C21** - The menu markup, active route, collapsed rail markers, footer split and keyboard focus follow door 8 (AC 29)
Proof: run menu | ✓ renders nav leaves separators and dropdown buttons with translated labels and aria wiring
Proof: run menu | ✓ keeps dropdowns independent and tracks the active leaf by exact url then activeWhen
Proof: run menu | ✓ renders dots markers fallback icons and depth indents in the collapsed rail
Proof: run menu | ✓ splits footer items moves nested ones drops empty groups and honors projected footer and main content
Proof: run menu | ✓ moves focus with arrow home end and escape keys across visible items

### S7 - header, imenu and shell

**C22** - The header ships its folder theme, registration, DOM order, back modes, search breakpoints and no Ionic import (AC 30)
Proof: run header | ✓ ships its folder theme parity stories registration and overrides every slot
Proof: run header | ✓ renders the built in order and hides the menu toggle and back button when switched off
Proof: run header | ✓ delegates the menu toggle to the menu service with the menu id
Proof: run header | ✓ navigates back by function route string and history when backButtonLink is set or unset
Proof: run header | ✓ renders the title between the start and end slots
Proof: run header | ✓ switches the search box visibility classes by breakpoint and enables the shortcut badge
Proof: run header | ✓ toggles the theme and language controls independently
Proof: run header | ✓ imports no Ionic element and passes className to the header root

**C23** - The imenu ships its folder theme constants, IonMenu binding, drawer and desktop rules, borders, hover/focus and hoverable false (AC 31, AC 32)
Proof: run imenu | ✓ ships its folder theme parity stories registration and overrides every slot
Proof: run imenu | ✓ binds the IonMenu shell to content id menu id type side swipe and disabled
Proof: run imenu | ✓ closes the drawer below the breakpoint on leaf navigation only when autoCloseOnNavigate is true
Proof: run imenu | ✓ never closes the desktop pane on a leaf click and opens it in place
Proof: run imenu | ✓ resolves borders all inline to bottom only and keeps an explicit top border
Proof: run imenu | ✓ debounce expands on mouse enter and collapses on mouse leave to another element
Proof: run imenu | ✓ keeps the panel open while focus visible content holds it and collapses after focus leaves
Proof: run imenu | ✓ supports hoverable false two states and restores the saved choice

**C24** - ShellModel exports ShellMenu, ShellHeader, ShellLogo and ShellModel defaults, the uimodel tag and inset round trip (AC 33)
Proof: run shell | ✓ defines ShellModel ShellMenu ShellHeader and ShellLogo defaults and the shell uimodel tag

**C25** - The shell ships its folder theme, registration, split pane layout, model resolution, visibility bridges, header buttons, inset mode and content places (AC 34)
Proof: run shell | ✓ ships its folder theme parity stories registration and overrides every slot
Proof: run shell | ✓ renders split pane with imenu header logo and outlet from ShellModel defaults
Proof: run shell | ✓ re renders hosted inputs when the model changes and forwards menu options
Proof: run shell | ✓ reads model string and repository record by modelId and falls back to defaults
Proof: run shell | ✓ removes imenu when visible false and header when headerVisible false
Proof: run shell | ✓ binds header back and menu buttons to operation and model id
Proof: run shell | ✓ bridges collapsed and fixed state onto split pane and content width classes
Proof: run shell | ✓ marks inset mode on the split pane and keeps inset tokens and contrast
Proof: run shell | ✓ replaces outlet with main prop and forwards menuTop menuMain and footer

### S8 - integration, contracts and row gates

**C26** - Registration, barrels, surface and rendering guards expose the nine tags and new exports (AC 35)
Proof: run shell-contract | ✓ exports the shell surface and registers the nine tags
Proof: run surface | Test Suites: 4 passed, 4 total

**C27** - The shell contract and theme parity prove surface, folders, StrictMode, server rendering, no forwardRef, type-only themes and ab55080e parity (AC 36)
Proof: run shell-contract | ✓ gives every route shell component its folder README story and spec
Proof: run shell-contract | ✓ renders the components under StrictMode and on the server without window and never uses forwardRef
Proof: run shell-contract | ✓ keeps every route shell theme module type only and matches the for-angular reference
Proof: run parity | ✓ matches every route shell theme constant to the for-angular reference

**C28** - The crud-route contract renders the list at the path and the CRUD form under operation with view props override (AC 37)
Proof: run crud-route | ✓ the CRUD route path renders the LIST and no form
Proof: run crud-route | ✓ operation renders the CRUD FORM through the model uimodel tag and no list
Proof: run crud-route | ✓ the page list receives the default list props createButton true and infinite
Proof: run crud-route | ✓ views list props overrides the default createButton value

**C29** - The views-route contract selects list models, CRUD tags, repositories, renderer switching and loader caching (AC 37)
Proof: run views-route | ✓ renders the selected list model repository records for class instance loader and name sources
Proof: run views-route | ✓ binds raw views to the page input and leaves tag and props only list behavior unchanged
Proof: run views-route | ✓ leaves a route without views list model on its existing route model
Proof: run views-route | ✓ keeps CRUD operations on the route model and ignores the list model
Proof: run views-route | ✓ keeps update operations on the route model when the list model is configured
Proof: run views-route | ✓ uses the crud tag override for create read update and delete
Proof: run views-route | ✓ passes crud view props after page defaults
Proof: run views-route | ✓ loads a crud override through its repository for read and update
Proof: run views-route | ✓ resolves crud model from class instance loader and name sources
Proof: run views-route | ✓ switches the same page renderer to the crud repository after list to create input changes
Proof: run views-route | ✓ resolves a list loader once across list rendering
Proof: run views-route | ✓ discards a loader result completed after param only navigation to CRUD mode

**C30** - The route-handlers contract proves route submit override, component tag output bubble, decorator fallback and no handler leak (AC 37)
Proof: run handlers | ✓ a model route without uihandlers sends form submit to the route handler
Proof: run handlers | ✓ route submit overrides only that key and the model render handler remains active
Proof: run handlers | ✓ a component by tag route receives route handlers and bubbles its output through the renderer
Proof: run handlers | ✓ a route without handlers keeps the model decorator handler behavior
Proof: run handlers | ✓ a model without a submit handler persists through the transaction pipeline
Proof: run handlers | ✓ route handlers do not leak when the same model is rendered on another route without handlers

**C31** - The R15 route-handlers obligation pins model uihandlers list handlers, route override and explicit tag exclusion on generated routes (AC 38)
Proof: run handlers | ✓ a generated model route passes model uihandlers list handlers to the list node
Proof: run handlers | ✓ route handlers override matching model uihandlers keys on the generated route list node
Proof: run handlers | ✓ an explicit list view tag on a generated route receives no model handlers

**C32** - The model-support route case expands list-only models and keeps fixed-operation and form-only models single (AC 37)
Proof: run model-support | ✓ expands list-only models to CRUD routes and keeps fixed-operation and form-only models single through toReactRoutes

**C33** - Every row gate exits 0, the five POLICY S2 specs stay green, the visual check and preservation are recorded (AC 39)
Proof: run s2 | Test Suites: 5 passed, 5 total
Proof: run circular | no circular dependency was found
Proof: run program | ok: 34 rows
Proof: run lib | test:lib OK
Proof: run full | Test Suites:
Proof: run full | Tests:
Proof: run storybook | Storybook build completed successfully
Proof: run demo | built in
Proof: `npm run lint`
Proof: `npx tsc --noEmit -p tsconfig.json`
Proof: `npm run build:prod && npm run test:lib`
Proof: `grep -q "Storybook visual check" workdocs/ai/specs/features/routes-page-shell/REPORT.md`
Proof: `grep -q "R13/R14 preserved" workdocs/ai/specs/features/routes-page-shell/REPORT.md`

## Coverage

| Set (size) | Member -> proof | Unproven |
| --- | --- | --- |
| one-way doors (12) | folders C11 · decorators C1 · transform C3 · guard C8 · inheritance C9 · page C12 · shell C24 · menu C18 · header C22 · registration C26 · contracts C31 · styling C22 | - |
| components (9) | DecafPage C11 · DecafHeader C22 · DecafShell C25 · DecafMenu C19 · DecafMenuList C21 · DecafIMenu C23 · DecafLangToggleButton C15 · DecafThemeToggleButton C16 · DecafNotFound C17 | - |
| route decorators (4) | uiroutes C1 · uipage C1 · uiguard C1 · slot decorators C1 | - |
| guard slots (4) | canActivate C8 · canActivateChild C8 · canMatch C8 · canDeactivate C8 | - |
| inheritance modes (3) | omitted true C9 · array C9 · false C9 | - |
| route data keys (10) | views C4 · handlers C5 · showMenu C5 · showHeader C5 · title C5 · operation C5 · modelId C5 · modelName C5 · route C5 · blockOperations C9 | - |
| CRUD children (3) | index C6 · :operation C6 · operation/:modelId C6 | - |
| contracts closed (6) | crud-route C28 · page-component-selection C14 · route-data-precedence C4 · route-handlers C30 · views-route C29 · route-access-doc C10 | - |
| R15 route-handlers obligation (3) | model list handlers C31 · route override C31 · explicit list tag C31 | - |
| builder rules (5) | label C18 · url join C18 · exclusions C18 · separator default C18 · dedupe C18 | - |
| collapse states (3) | collapsed rail C20 · expanded unpinned C20 · pinned C20 | - |
| header back modes (3) | function C22 · string C22 · history C22 | - |
| header breakpoints (3) | always C22 · lg C22 · xl C22 | - |
| shell buttons (3) | back on operation C25 · menu hidden on operations C25 · read without id shows both C25 | - |
| inset states (3) | off C25 · pinned C25 · collapsed C25 | - |
| tags registered (9) | ngx-decaf-page C26 · ngx-decaf-header C26 · ngx-decaf-shell C26 · ngx-decaf-menu C26 · ngx-decaf-menu-list C26 · ngx-decaf-imenu C26 · ngx-decaf-lang-toggle-button C26 · ngx-decaf-theme-toggle-button C26 · ngx-decaf-not-found C26 | - |
| theme parity modules (7) | pageTheme C27 · headerTheme C27 · shellTheme C27 · menuTheme C27 · langToggleTheme C27 · themeToggleTheme C27 · notFoundTheme C27 | - |
| row specs (18) | routes C3 · ui-route-decorators C1 · RgxGuard C8 · useRgxPage C12 · page C11 · header C22 · shell C25 · menu C19 · menu-builder C18 · imenu C23 · lang-toggle C15 · theme-toggle C16 · not-found C17 · shell-contract C27 · shell-theme-parity C27 · model-support C32 · crud-route C28 · route-handlers C31 | - |
| POLICY S2 specs (5) | security-f2-html-sinks C33 · security-f3-url-allowlist C33 · barcode-sink-gate C33 · fa1-empty-state-xss C33 · fa2-svg-sanitizer C33 | - |
| row gates (9) | lint C33 · tsc C33 · test:all C33 · build:prod C33 · test:lib C33 · circular C33 · check-program C33 · storybook C33 · build:demo C33 | - |
| acceptance criteria (39) | AC1 C1 · AC2 C1 · AC3 C2 · AC4 C3 · AC5 C6 · AC6 C4 · AC7 C5 · AC8 C6 · AC9 C7 · AC10 C7 · AC11 C8 · AC12 C8 · AC13 C9 · AC14 C9 · AC15 C9 · AC16 C8 · AC17 C10 · AC18 C11 · AC19 C12 · AC20 C12 · AC21 C13 · AC22 C15 · AC23 C15 · AC24 C16 · AC25 C17 · AC26 C18 · AC27 C19 · AC28 C20 · AC29 C21 · AC30 C22 · AC31 C23 · AC32 C23 · AC33 C24 · AC34 C25 · AC35 C26 · AC36 C27 · AC37 C29 · AC38 C31 · AC39 C33 | - |

## Swept

- validation: C3, C9, C10
- failure modes: C6, C20, C33
- idempotency: C12, C18, C20
- authorization: C8, C9, C16, C31
- concurrency: C20, C29
- data lifecycle: C12, C13, C24
- dependency failure: C20, C33
- state transitions: C12, C20, C21, C25
- observability: existing - R04 `getLogger` logs engine and handler failures; C20 covers the menu build error logging once; `REPORT.md` records the gates and the Storybook visual check

## Handoff

- **Settled mid-build:** none; the build has not started
- **Before the build:** baseline gates green at `d42839210fd30e6b0f590e90489b445699e421cd` with the approved R13 and R14 implementations in the working tree (`evidence/baseline-gates.md`); reference delta recorded (`evidence/reference-delta.md`); shape proposals written and judged (`evidence/PROPOSALS.md`, `REPORT.md` `## Decision`)
- **Dispatched:** none
- **Boundary:** none closed yet
- **Abandoned:** none
- **Walked:** none yet
