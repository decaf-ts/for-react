# Storyboard checks

Build: `npm run lint`; `npx tsc --noEmit -p tsconfig.json`
Run dom: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/storyboard-dom.spec.ts`
Run completion: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/storyboard-completion.spec.ts`
Run engine: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/storyboard-engine.spec.ts`
Run serialization: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/storyboard-serialization.spec.ts`
Run focus: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/storyboard-focus.spec.ts`
Run message: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/storyboard-message.spec.ts`
Run service: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/storyboard-service.spec.tsx`
Run tutorial: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/storyboard-tutorial.spec.tsx`
Run contract: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/storyboard-contract.spec.tsx`
Run parity: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/storyboard-theme-parity.spec.ts`
Run isolation: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/storyboard-subpath-isolation.spec.ts`
Run packaging: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/integration/storyboard-packaging.spec.ts`
Run storyboard: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/storyboard-dom.spec.ts tests/unit/storyboard-completion.spec.ts tests/unit/storyboard-engine.spec.ts tests/unit/storyboard-serialization.spec.ts tests/unit/storyboard-focus.spec.ts tests/unit/storyboard-message.spec.ts tests/unit/storyboard-service.spec.tsx tests/unit/components/storyboard-tutorial.spec.tsx tests/unit/components/storyboard-contract.spec.tsx tests/unit/components/storyboard-theme-parity.spec.ts tests/unit/storyboard-subpath-isolation.spec.ts tests/integration/storyboard-packaging.spec.ts`
Run full: `npm run test:all`
Run circular: `npm run test:circular`
Run program: `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`
Run lib: `npm run build:prod && npm run test:lib`
Run storybook: `npm run build-storybook`
Plan: `workdocs/ai/specs/features/storyboard/plan.md`

24 checks in 4 slices · 6 one-way doors · 0 open, of which 0 block

Test names in the proofs below are the names the specs must use; the implementer keeps them as written. Test counts:
dom 3, completion 33, engine 35, serialization 15, focus 28, message 11, service 25, tutorial 58, contract 9,
parity 1, isolation 6, packaging 4, Playwright 17 (a11y 3, blocking 2, completion 4, labels-i18n 3, placement 1,
tour 4). The isolation and packaging specs run against the emitted `lib/` bundles: run them after
`npm run build:prod` so they prove the new 59-name surface (the old `lib/` still exposes the old 30 names until the
build).

## Checks

### S1 - entry shape, theme, DOM, completion, engine, surface and registration

**C1** - The entry ships the reference folder layout and deletes the old files (AC 1)
Proof: run contract | ✓ ships the folder pattern files type-only theme README and stories
Proof: `test ! -e src/storyboard/StoryboardTutorial.tsx && test ! -e src/storyboard/storyboard.store.ts && test ! -e src/storyboard/storyboard.engine.ts && test ! -e src/storyboard/storyboard.completion.ts && test ! -e src/storyboard/storyboard.focus.ts && test ! -e src/storyboard/storyboard.message.ts && test ! -e src/storyboard/storyboard.types.ts && test ! -e src/storyboard/storyboard.css`
Proof: `test -f src/storyboard/components/storyboard-tutorial/DecafStoryboardTutorial.tsx && test -f src/storyboard/components/storyboard-tutorial/theme.ts && test -f src/storyboard/components/storyboard-tutorial/README.md && test -f src/storyboard/components/storyboard-tutorial/DecafStoryboardTutorial.stories.tsx && test -f src/storyboard/components/storyboard-tutorial/storyboard-tutorial.types.ts && test -f src/storyboard/components/storyboard-tutorial/storyboard-tutorial.dom.ts && test -f src/storyboard/components/storyboard-tutorial/storyboard-tutorial.completion.ts && test -f src/storyboard/components/storyboard-tutorial/storyboard-tutorial.engine.ts && test -f src/storyboard/components/storyboard-tutorial/storyboard-tutorial.focus.ts && test -f src/storyboard/components/storyboard-tutorial/storyboard-tutorial.message.ts && test -f src/storyboard/components/storyboard-tutorial/storyboard-tutorial.serialization.ts && test -f src/storyboard/components/storyboard-tutorial/storyboard-tutorial.service.ts && test -f src/storyboard/register-storyboard.ts`

**C2** - The reference types, requireAction, step.action, hint labels and serialization limits are exported (AC 2)
Proof: run contract | ✓ exposes the reference type contract and limit constants
Proof: `grep -q "requireAction" src/storyboard/components/storyboard-tutorial/storyboard-tutorial.types.ts && grep -q "action?: TutorialActionDetection" src/storyboard/components/storyboard-tutorial/storyboard-tutorial.types.ts && grep -q "hintPressKey" src/storyboard/components/storyboard-tutorial/storyboard-tutorial.types.ts && grep -q "TUTORIAL_BLUR_LAYER_ATTRIBUTE" src/storyboard/components/storyboard-tutorial/storyboard-tutorial.types.ts && grep -q "TUTORIAL_BLUR_PANEL_ATTRIBUTE" src/storyboard/components/storyboard-tutorial/storyboard-tutorial.types.ts`

**C3** - The theme preserves every reference hook class and adds Tailwind utilities with type-only imports (AC 3)
Proof: run parity | ✓ matches storyboardTutorialTheme hook classes and utilities to the for-angular reference
Proof: run contract | ✓ ships the folder pattern files type-only theme README and stories
Proof: `test "$(grep -c '^import ' src/storyboard/components/storyboard-tutorial/theme.ts)" -eq "$(grep -c '^import type ' src/storyboard/components/storyboard-tutorial/theme.ts)"`
Proof: `grep -q "storyboardTutorialTheme" src/storyboard/components/storyboard-tutorial/theme.ts && grep -q "IStoryboardTutorialTheme" src/storyboard/components/storyboard-tutorial/theme.ts && grep -q "storyboardTutorialLabelsKey" src/storyboard/components/storyboard-tutorial/theme.ts`

**C4** - The old stylesheet is deleted the entry is sourced into core CSS and the styles export is removed (AC 4)
Proof: `grep -q '@source "./storyboard/\*\*/\*.{ts,tsx}"' src/tailwind.lib.css`
Proof: `grep -q "dcf-storyboard-tutorial" src/assets/core.css`
Proof: `! grep -q "storyboard/styles.css" package.json`
Proof: `! grep -q '"src", "storyboard"' scripts/bundle-styles.mjs`
Proof: `! grep -q "storyboard.css" demo/main.tsx README.md src/storyboard/README.md`

**C5** - The entry exports exactly the 59 runtime names plus types without old names or aliases (AC 5)
Proof: run contract | ✓ exports the reference runtime names plus the React service hooks and registration without old aliases
Proof: run isolation | ✓ loads the storyboard modules through ./storyboard (CJS)
Proof: run isolation | ✓ loads the storyboard modules through ./storyboard (ESM)
Proof: `! grep -rq "export.*StoryboardTutorialComponent\|export.*StoryboardTutorialStore\|export.*storyboardTutorialStore\|export.*createStoryboardTutorialStore" src/storyboard/public-api.ts`
Proof: `grep -q 'export \* from "./public-api.js"' src/storyboard/index.ts`

**C6** - registerStoryboardComponents registers the tag as display idempotently without an import side effect (AC 6)
Proof: run contract | ✓ registers ngx-decaf-storyboard-tutorial as display idempotently without an import side effect

**C7** - Safe DOM helpers degrade to empty values without throwing (AC 7)
Proof: run dom | ✓ returns empty/null/false for malformed selectors without throwing
Proof: run dom | ✓ resolves valid selectors and closest matches
Proof: run dom | ✓ probes CSS selector syntax and universal selectors safely

**C8** - Completion resolution merges policies resolves step.action and enforces requireAction (AC 8)
Proof: run completion | ✓ returns undefined when neither the scenario nor the step configures completion
Proof: run completion | ✓ inherits the scenario default and merges per-step overrides field by field
Proof: run completion | ✓ lets a step override the scenario action
Proof: run completion | ✓ disables the scenario default with a step-level false
Proof: run completion | ✓ uses a top-level step action when the step has no completion action
Proof: run completion | ✓ merges requireAction from the scenario and lets a step override it
Proof: run completion | ✓ accepts requireAction when the action comes from the top-level step alias
Proof: run completion | ✓ rejects requireAction without a resolved action
Proof: run completion | ✓ does not reject requireAction when a step disables completion
Proof: run completion | ✓ resolves a step that declares only the top-level action via resolveTutorialCompletion
Proof: run completion | ✓ detects the completion.action rather than the top-level alias when both are set
Proof: run completion | ✓ returns undefined when no step or scenario action is declared
Proof: run completion | ✓ resolves the completion.action first
Proof: run completion | ✓ resolves the top-level step.action when the completion has none
Proof: run completion | ✓ falls back to the scenario default when the step declares neither action
Proof: run completion | ✓ honours a step-level completion:false by disabling its top-level action

**C9** - The action detector matches click input keys and drag within safe selectors and disarms cleanly (AC 8)
Proof: run completion | ✓ completes on a click that matches the selector
Proof: run completion | ✓ ignores a click outside the selector
Proof: run completion | ✓ ignores clicks from a non-primary button when a button is configured
Proof: run completion | ✓ completes on typed input that reaches the minimum length
Proof: run completion | ✓ uses the default minimum input length when none is configured
Proof: run completion | ✓ completes on a configured key press
Proof: run completion | ✓ completes on any key when no keys are configured
Proof: run completion | ✓ completes on a drag that passes the distance threshold
Proof: run completion | ✓ uses the default drag threshold when none is configured
Proof: run completion | ✓ matches any non-host target when no selector is configured
Proof: run completion | ✓ falls back to the step whitelist when the action has no selector
Proof: run completion | ✓ falls back to the step target when there is no whitelist
Proof: run completion | ✓ ignores interactions without throwing when the selector is malformed
Proof: run completion | ✓ removes listeners on disarm so later interactions do not complete
Proof: run completion | ✓ does not duplicate listeners when armed repeatedly
Proof: run completion | ✓ re-arms after disarm and completes again
Proof: run completion | ✓ rejects an unsupported action type

**C10** - The engine keeps chaining history timers requireAction gating and currentScenario (AC 9)
Proof: run engine | ✓ passes the scenario initial context to step 1 and the whole remaining state to each step
Proof: run engine | ✓ hands the previous step
Proof: run engine | ✓ invokes scenario onStart once with the running controls
Proof: run engine | ✓ inserts a step when a step returns a rewritten steps array
Proof: run engine | ✓ skips later steps when a step returns a sliced steps array
Proof: run engine | ✓ updates the context for the next step through a partial result
Proof: run engine | ✓ advances by one when a step returns void
Proof: run engine | ✓ rejects a full state that keeps the executed step active
Proof: run engine | ✓ aborts and rethrows when a step throws
Proof: run engine | ✓ restores the prior state with previous()
Proof: run engine | ✓ returns the current state from previous() when there is no history
Proof: run engine | ✓ jumps to a step with goTo(id) and reports unknown ids
Proof: run engine | ✓ emits aborted and clears the state on abort()
Proof: run engine | ✓ emits completed and clears the state on end()
Proof: run engine | ✓ ends automatically when the last step is consumed
Proof: run engine | ✓ restores a persisted snapshot from completed ids and the registered scenario
Proof: run engine | ✓ starts a previously registered scenario by id
Proof: run engine | ✓ requires an id to register a scenario and rejects starting an unknown id
Proof: run engine | ✓ auto-advances a step after its timeout
Proof: run engine | ✓ honours the minimum time when a manual close arrives early
Proof: run engine | ✓ advances immediately on an imperative trigger when there is no minimum time
Proof: run engine | ✓ does not double-advance while a completion is pending
Proof: run engine | ✓ clears a pending timeout when a completion fires first
Proof: run engine | ✓ cancels a pending timeout on abort
Proof: run engine | ✓ cancels a pending timeout when the step changes
Proof: run engine | ✓ lets a step override the scenario completion default
Proof: run engine | ✓ ignores completion once the tutorial is no longer running
Proof: run engine | ✓ schedules the timeout at max(timeout, minTime)
Proof: run engine | ✓ does not auto-advance a step that opts out with completion:false
Proof: run engine | ✓ blocks timeout bypassing completions and next() while requireAction is pending
Proof: run engine | ✓ respects minTime before a required action advances the step
Proof: run engine | ✓ keeps previous abort and end working on a requireAction step
Proof: run engine | ✓ preserves the combined timeout and manual behavior when requireAction is not set
Proof: run engine | ✓ rejects a requireAction policy without a resolved action
Proof: run engine | ✓ exposes currentScenario for the active run

**C24** - No component is excluded and no dependency or i18n catalog edit is made (AC 24)
Proof: run contract | ✓ ships no new dependency and leaves the storyboard catalogs unchanged
Proof: `! grep -qE '"(driver\.js|shepherd\.js|intro\.js|@angular/[^"]+|@ngx-translate/[^"]+|@decaf-ts/for-angular|@ionic/angular[^"]*|@zxing/ngx-scanner|@worktile/gantt)"' package.json`
Proof: `! grep -rq "@angular\|@ionic\|@ngx-translate\|@decaf-ts/for-angular" src/storyboard`
Proof: `! grep -rq "DcfStoryboardTutorialComponent\|DcfStoryboardDemoComponent" src/storyboard`

### S2 - serialization, service, focus and message strategies

**C11** - Serialization validation and deserialization enforce the reference shape and limits (AC 11)
Proof: run serialization | ✓ serializes built-in strategy instances to names and strips functions
Proof: run serialization | ✓ rejects custom strategies and RegExp routes during serialization
Proof: run serialization | ✓ deserializes a JSON string into a runnable scenario with built-in strategies
Proof: run serialization | ✓ accepts a plain serialized object and resolves the fade default focus name
Proof: run serialization | ✓ round-trips through validateStoryboardTutorial
Proof: run serialization | ✓ rejects invalid JSON with a Decaf BadRequestError
Proof: run serialization | ✓ rejects missing or empty steps
Proof: run serialization | ✓ rejects unknown focus or message strategies
Proof: run serialization | ✓ rejects malformed ids duplicate step ids and invalid action shapes
Proof: run serialization | ✓ rejects requireAction without a resolved action unless the step disables completion
Proof: run serialization | ✓ rejects non-JSON values in context and data
Proof: run serialization | ✓ rejects empty and syntactically invalid selectors
Proof: run serialization | ✓ rejects universal selectors and overlong or excessive whitelists
Proof: run serialization | ✓ bounds context data JSON depth node count and payload size
Proof: run serialization | ✓ bounds completion timings and mouse button range

**C12** - The service exposes lifecycle persistence trigger hooks and runningScenario (AC 10)
Proof: run service | ✓ starts idle with no state or active step
Proof: run service | ✓ starts the scenario when bind is called with autoStart
Proof: run service | ✓ only registers the scenario when bind is called without autoStart
Proof: run service | ✓ returns the running state when bind is called again
Proof: run service | ✓ rejects a scenario without an id on bind
Proof: run service | ✓ starts a registered scenario by id
Proof: run service | ✓ exposes navigation and terminal transitions through the service
Proof: run service | ✓ exposes the engine controls for imperative completion
Proof: run service | ✓ notifies subscribers and emits a new snapshot on every transition
Proof: run service | ✓ writes a snapshot while running and clears it once stopped
Proof: run service | ✓ restores a run on a fresh service
Proof: run service | ✓ ignores a snapshot belonging to a different scenario
Proof: run service | ✓ does not persist when persistence is disabled
Proof: run service | ✓ lets the scenario persistence flag win over the bind option
Proof: run service | ✓ survives malformed storage without blocking the run
Proof: run service | ✓ does not re-enable persistence when clearPersisted runs under persist:false
Proof: run service | ✓ purges a stale snapshot left by a prior persist:true session
Proof: run service | ✓ tracks the service through start next and end
Proof: run service | ✓ reflects an abort
Proof: run service | ✓ reacts to a restore performed by bind
Proof: run service | ✓ triggers a serialized JSON string resolves strategies and applies context overrides
Proof: run service | ✓ accepts a plain serialized object and defaults focus to fade when omitted
Proof: run service | ✓ aborts and replaces any active run on trigger
Proof: run service | ✓ throws BadRequestError on invalid payloads without disturbing the active run
Proof: run service | ✓ exposes runningScenario for the active run and null when idle

**C13** - Focus strategies paint panel-based blur draw the spotlight and map action hints (AC 12)
Proof: run focus | ✓ maps click to Click here
Proof: run focus | ✓ maps input to Type here
Proof: run focus | ✓ maps a single key to Press Enter
Proof: run focus | ✓ joins multiple keys with a plus
Proof: run focus | ✓ falls back to Press a key
Proof: run focus | ✓ maps drag to Drag here
Proof: run focus | ✓ defaults to Click here
Proof: run focus | ✓ exposes the spotlight strategy name
Proof: run focus | ✓ adds the spotlight overlay class and marks every target
Proof: run focus | ✓ appends one hidden fixed layer to the root
Proof: run focus | ✓ draws an outline badge arrow and hint per visible target
Proof: run focus | ✓ positions the outline and hint from the target rectangle
Proof: run focus | ✓ numbers every callout with the one-based step position
Proof: run focus | ✓ prefers a step-provided hint label over the action mapping
Proof: run focus | ✓ still marks zero-size targets but skips their callout
Proof: run focus | ✓ points the arrow down for targets below the top edge
Proof: run focus | ✓ flips the arrow above the target when it sits near the top edge
Proof: run focus | ✓ clear removes the overlay class target styling and layer
Proof: run focus | ✓ does not leak layers when apply is called repeatedly
Proof: run focus | ✓ removes any orphaned spotlight layers left on the root during clear
Proof: run focus | ✓ paints blur panels around the target without ever covering it
Proof: run focus | ✓ also excludes the message anchor from the blur panels
Proof: run focus | ✓ resolves a step target selector as an exclusion even when the anchor is not supplied
Proof: run focus | ✓ recomputes the blur panels on scroll after the scheduled animation frame
Proof: run focus | ✓ coalesces rapid scroll resize repaints into one frame and cancels a pending frame on clear
Proof: run focus | ✓ ignores a malformed step target selector when resolving blur exclusions
Proof: run focus | ✓ removes the blur layer and target styling on clear
Proof: run focus | ✓ does not accumulate blur layers when applied repeatedly

**C14** - Bubble and callout message strategies keep accessibility requireAction controls and hints (AC 13)
Proof: run message | ✓ exposes the callout strategy name
Proof: run message | ✓ extends the bubble strategy
Proof: run message | ✓ renders the bubble with the step title and content
Proof: run message | ✓ prepends a numbered action header to the bubble
Proof: run message | ✓ reads the interaction hint from a step-level completion action
Proof: run message | ✓ prefers a step-provided hint label
Proof: run message | ✓ keeps the header before the title so the action reads first
Proof: run message | ✓ clear removes the bubble and its callout header
Proof: run message | ✓ re-rendering replaces the previous bubble instead of stacking them
Proof: run message | ✓ disables the bypassing Next Finish and close controls while an action is required
Proof: run message | ✓ keeps the Next Finish and close controls enabled by default

### S3 - host component, stories and docs

**C15** - The host is a function component with reference props theme merge ref handle and StrictMode/SSR safety (AC 15)
Proof: run tutorial | ✓ exposes the reference props and merges the caller className and theme root
Proof: run tutorial | ✓ merges the theme override into every slot with undefined restoring the defaults
Proof: run tutorial | ✓ renders under StrictMode and on the server without window
Proof: run tutorial | ✓ exposes instance methods through an imperative ref and no forwardRef
Proof: run contract | ✓ renders the component under StrictMode and on the server without window and never uses forwardRef
Proof: run contract | ✓ merges the theme override into every slot with undefined restoring the defaults

**C16** - The host portals escapes containment blocks interaction and tears down safely (AC 16)
Proof: run tutorial | ✓ escapes contained ancestors and restores its location on stop
Proof: run tutorial | ✓ keeps bottom and top bubbles aligned with viewport target coordinates
Proof: run tutorial | ✓ marks whitelisted targets and cuts overlay holes while a step is active
Proof: run tutorial | ✓ leaves every element unmarked when a step has no whitelist
Proof: run tutorial | ✓ keeps a fade target outside every backdrop blur panel
Proof: run tutorial | ✓ realigns overlay clip-path holes after a document scroll
Proof: run tutorial | ✓ clears the whitelist attribute and overlay clip-path on end
Proof: run tutorial | ✓ clears the whitelist attribute and overlay clip-path on abort
Proof: run tutorial | ✓ renders a runtime step with malformed selectors safely without stranding the UI
Proof: run tutorial | ✓ tears down markup active class and overlay when rendering throws
Proof: run tutorial | ✓ prevents keydown on non-whitelisted page elements while a step is active
Proof: run tutorial | ✓ allows keydown on a whitelisted target while a step is active
Proof: run tutorial | ✓ allows keydown inside the tutorial host while a step is active
Proof: run tutorial | ✓ does not block keydown when no tutorial is running

**C17** - The host traps focus restores the opener resolves catalog labels and follows dark mode (AC 17)
Proof: run tutorial | ✓ resolves the label defaults from the storyboard_tutorial catalog and follows language changes
Proof: run tutorial | ✓ resolves the hint text from the catalog
Proof: run tutorial | ✓ falls back to the English hint when the catalog has no value
Proof: run tutorial | ✓ focuses the bubble traps Tab aborts on Escape and restores prior focus
Proof: run tutorial | ✓ wraps Tab from the last button to the first
Proof: run tutorial | ✓ wraps Shift+Tab from the first button to the last
Proof: run tutorial | ✓ keeps Shift+Tab from the bubble itself inside the dialog
Proof: run tutorial | ✓ keeps focus on the bubble when no button is enabled
Proof: run tutorial | ✓ moves focus to the first button when Tab is pressed from outside the bubble
Proof: run tutorial | ✓ aborts on Escape and emits aborted
Proof: run tutorial | ✓ restores prior focus on finish
Proof: run tutorial | ✓ restores prior focus on abort
Proof: run tutorial | ✓ restores prior focus on destroy
Proof: run tutorial | ✓ does not focus a disconnected opener
Proof: run tutorial | ✓ toggles the dark palette class through the media service and ignores it when disabled

**C18** - The host handles completion actions outputs trigger restore and unmount resume (AC 18)
Proof: run tutorial | ✓ advances the active step when the bubble Next control is clicked
Proof: run tutorial | ✓ returns to the previous step when the bubble Previous control is clicked
Proof: run tutorial | ✓ emits finished(aborted) when the bubble Skip control is clicked
Proof: run tutorial | ✓ shows Finish on a final step and reports the progress text
Proof: run tutorial | ✓ shows Finish on the last step
Proof: run tutorial | ✓ completes from the scenario-level action when the step does not define one
Proof: run tutorial | ✓ lets a step action override the scenario action
Proof: run tutorial | ✓ detects actions only within the step whitelist when no action selector is set
Proof: run tutorial | ✓ advances when the bubble close control is clicked
Proof: run tutorial | ✓ advances when the app calls the exposed complete API
Proof: run tutorial | ✓ gates bubble controls complete() and next() until the required action fires
Proof: run tutorial | ✓ tears the action detection down on destroy
Proof: run tutorial | ✓ lets a step-level focus and message override the scenario defaults
Proof: run tutorial | ✓ uses the scenario-level strategy when the step does not define one
Proof: run tutorial | ✓ uses the component-level strategy when neither step nor scenario defines one
Proof: run tutorial | ✓ falls back to the fade focus and bubble message strategies
Proof: run tutorial | ✓ applies the highlight classes when a step overrides with a highlight strategy
Proof: run tutorial | ✓ emits started stepped and finished(completed) across a run
Proof: run tutorial | ✓ emits finished(aborted) on abort
Proof: run tutorial | ✓ emits started exactly once for the initial autoStart
Proof: run tutorial | ✓ emits output events through node.emit with the reference output names
Proof: run tutorial | ✓ survives a host unmount and recreate against the same service
Proof: run tutorial | ✓ restores a run from the sessionStorage snapshot on a fresh service
Proof: run tutorial | ✓ ignores malformed snapshots and keeps the normal auto-start behavior
Proof: run tutorial | ✓ renders a service-triggered serialized run with scenario defaults when the scenario input is unset

**C19** - The stories and READMEs document the contract and cover every reference story (AC 19)
Proof: run contract | ✓ covers every placement and completion trigger with stories and a closing DarkMode entry
Proof: run contract | ✓ documents the entry and component contracts in the READMEs
Proof: `grep -q "Placements" src/storyboard/components/storyboard-tutorial/DecafStoryboardTutorial.stories.tsx && grep -q "RequireAction" src/storyboard/components/storyboard-tutorial/DecafStoryboardTutorial.stories.tsx && grep -q "ComplexWalkthrough" src/storyboard/components/storyboard-tutorial/DecafStoryboardTutorial.stories.tsx && grep -q "DarkMode" src/storyboard/components/storyboard-tutorial/DecafStoryboardTutorial.stories.tsx`
Proof: `grep -q "DecafStoryboardTutorial" src/storyboard/components/storyboard-tutorial/README.md && grep -q "StoryboardTutorialService" src/storyboard/README.md`

### S4 - callers, specs, shared files and row gates

**C20** - The demo and READMEs use the new names and no old name or stylesheet reference remains (AC 20)
Proof: `grep -q "DecafStoryboardTutorial" demo/pages/StoryboardPage.tsx && grep -q "storyboardTutorialService" demo/pages/StoryboardPage.tsx`
Proof: `! grep -q "storyboard.css" demo/main.tsx`
Proof: `! grep -q "storyboard/styles.css" README.md src/storyboard/README.md`
Proof: `! grep -rq "StoryboardTutorialStore\|StoryboardTutorialComponent\|createStoryboardTutorialStore\|storyboardTutorialStore" src/storyboard demo/pages/StoryboardPage.tsx tests/unit/storyboard* tests/unit/components/storyboard* tests/integration/storyboard-packaging.spec.ts tests/playwright/storyboard-*`
Proof: `! grep -rqE "(^|[^A-Za-z])(StoryboardTutorial)([^A-Za-z]|$)" src/storyboard demo/pages/StoryboardPage.tsx`

**C21** - The new specs exist with the fixed counts the old specs are deleted and the unit suites run (AC 21)
Proof: `test -f tests/unit/storyboard-dom.spec.ts && test -f tests/unit/storyboard-completion.spec.ts && test -f tests/unit/storyboard-engine.spec.ts && test -f tests/unit/storyboard-serialization.spec.ts && test -f tests/unit/storyboard-focus.spec.ts && test -f tests/unit/storyboard-message.spec.ts && test -f tests/unit/storyboard-service.spec.tsx && test -f tests/unit/components/storyboard-tutorial.spec.tsx && test -f tests/unit/components/storyboard-contract.spec.tsx && test -f tests/unit/components/storyboard-theme-parity.spec.ts`
Proof: `test ! -e tests/unit/storyboard-component.spec.tsx && test ! -e tests/unit/storyboard-store.spec.tsx`
Proof: run storyboard | Tests:
Proof: run dom | Tests:
Proof: run completion | Tests:
Proof: run engine | Tests:
Proof: run serialization | Tests:
Proof: run focus | Tests:
Proof: run message | Tests:
Proof: run service | Tests:
Proof: run tutorial | Tests:
Proof: run contract | Tests:
Proof: run parity | Tests:

**C22** - The isolation packaging and Playwright specs prove the 59-name surface and the new DOM (AC 22)
Proof: run isolation | ✓ maps the ./storyboard subpath to the emitted ESM and CJS entrypoints
Proof: run isolation | ✓ does not load storyboard modules from the CJS package root
Proof: run isolation | ✓ does not load storyboard modules from the ESM package root
Proof: run isolation | ✓ keeps the storyboard surface out of the package root export
Proof: run packaging | ✓ declares ./storyboard as a dual ESM+CJS export
Proof: run packaging | ✓ does not export the removed ./storyboard/styles.css subpath
Proof: run packaging | ✓ resolves ./storyboard through plain-node ESM and exposes the reference exports
Proof: run packaging | ✓ loads ./storyboard through plain-node CJS and exposes the reference exports
Proof: `test "$(grep -cE '^\s*(it|test)\(' tests/playwright/storyboard-a11y.spec.ts)" -eq 3 && test "$(grep -cE '^\s*(it|test)\(' tests/playwright/storyboard-blocking.spec.ts)" -eq 2 && test "$(grep -cE '^\s*(it|test)\(' tests/playwright/storyboard-completion.spec.ts)" -eq 4 && test "$(grep -cE '^\s*(it|test)\(' tests/playwright/storyboard-labels-i18n.spec.ts)" -eq 3 && test "$(grep -cE '^\s*(it|test)\(' tests/playwright/storyboard-placement.spec.ts)" -eq 1 && test "$(grep -cE '^\s*(it|test)\(' tests/playwright/storyboard-tour.spec.ts)" -eq 4`

**C23** - Every row gate is green the Storybook stories are visually checked and concurrent work is preserved (AC 23)
Proof: `npm run lint`
Proof: `npx tsc --noEmit -p tsconfig.json`
Proof: run full | Tests:
Proof: run lib | test:lib OK
Proof: run circular | no circular dependency was found
Proof: run program | ok: 34 rows
Proof: run storybook | Storybook build completed successfully
Proof: `grep -q "Storybook visual check" workdocs/ai/specs/features/storyboard/REPORT.md`

## Coverage

| Set (size) | Member -> proof | Unproven |
| --- | --- | --- |
| one-way doors (6) | styling C4 · entry surface C1/C5 · core/service/serialization C2/C8-C12/C24 · strategies C13/C14 · host C15-C19 · caller migration C20 | - |
| components (1) | DecafStoryboardTutorial C15 | - |
| services (1) | StoryboardTutorialService C12 | - |
| public runtime exports (59) | DEFAULT_TUTORIAL_FOCUS C5 · DEFAULT_TUTORIAL_MESSAGE C5 · TUTORIAL_WHITELIST_ATTRIBUTE C5 · TUTORIAL_BLUR_LAYER_ATTRIBUTE C5 · TUTORIAL_BLUR_PANEL_ATTRIBUTE C5 · TUTORIAL_STORAGE_KEY C5 · DEFAULT_TUTORIAL_DRAG_THRESHOLD C5 · DEFAULT_TUTORIAL_INPUT_LENGTH C5 · storyboardTutorialTheme C3/C5 · TUTORIAL_ACTIVE_CLASS C3/C5 · TUTORIAL_FADE_CLASS C3/C5 · TUTORIAL_FADE_TARGET_CLASS C3/C5 · TUTORIAL_HIGHLIGHT_CLASS C3/C5 · TUTORIAL_HIGHLIGHT_TARGET_CLASS C3/C5 · TUTORIAL_BUBBLE_CLASS C3/C5 · TUTORIAL_SPOTLIGHT_CLASS C3/C5 · TUTORIAL_SPOTLIGHT_TARGET_CLASS C3/C5 · TUTORIAL_SPOTLIGHT_LAYER_CLASS C3/C5 · TUTORIAL_SPOTLIGHT_OUTLINE_CLASS C3/C5 · TUTORIAL_SPOTLIGHT_BADGE_CLASS C3/C5 · TUTORIAL_SPOTLIGHT_HINT_CLASS C3/C5 · TUTORIAL_SPOTLIGHT_ARROW_CLASS C3/C5 · TUTORIAL_CALLOUT_HEAD_CLASS C3/C5 · TUTORIAL_CALLOUT_BADGE_CLASS C3/C5 · TUTORIAL_CALLOUT_HINT_CLASS C3/C5 · storyboardTutorialLabelsKey C3/C5 · FadeFocusStrategy C13/C5 · HighlightFocusStrategy C13/C5 · SpotlightFocusStrategy C13/C5 · TutorialBlurExclusion C13/C5 · tutorialActionHint C13/C5 · BubbleMessageStrategy C14/C5 · DEFAULT_LABELS C14/C5 · GuideCalloutMessageStrategy C14/C5 · resolveTutorialCompletion C8/C5 · resolveTutorialAction C8/C5 · StoryboardTutorialActionDetector C9/C5 · MAX_TUTORIAL_SELECTOR_LENGTH C11/C5 · MAX_TUTORIAL_WHITELIST_ENTRIES C11/C5 · MAX_TUTORIAL_JSON_DEPTH C11/C5 · MAX_TUTORIAL_JSON_NODES C11/C5 · MAX_TUTORIAL_PAYLOAD_CHARS C11/C5 · MAX_TUTORIAL_DURATION_MS C11/C5 · MAX_TUTORIAL_MOUSE_BUTTON C11/C5 · validateStoryboardTutorial C11/C5 · serializeStoryboardTutorial C11/C5 · deserializeStoryboardTutorial C11/C5 · StoryboardTutorialEngine C10/C5 · defaultStoryboardTutorialClock C10/C5 · StoryboardTutorialService C12/C5 · storyboardTutorialService C12/C5 · createStoryboardTutorialService C12/C5 · useStoryboardTutorial C12/C5 · useStoryboardTutorialState C12/C5 · useStoryboardTutorialStatus C12/C5 · useStoryboardTutorialActive C12/C5 · useStoryboardTutorialRunning C12/C5 · DecafStoryboardTutorial C15/C5 · registerStoryboardComponents C6/C5 | - |
| registered tags (1) | ngx-decaf-storyboard-tutorial C6 | - |
| host props (15) | scenario C18 · autoStart C18 · persist C18 · focusStrategy C18 · messageStrategy C18 · className C15 · locale C17 · uid C15 · refreshing C15 · enableDarkMode C17 · theme C15 · node C18 · service C18 · ref handle C15 · theme override C15 | - |
| host callbacks (3) | onStarted C18 · onStepped C18 · onFinished C18 | - |
| theme slots (30) | root C3/C15 · active C3 · overlay C3 · overlayFade C3/C13 · overlayHighlight C3/C13 · overlaySpotlight C3/C13 · targetFocused C3/C13 · targetHighlighted C3/C13 · targetSpotlight C3/C13 · spotlightLayer C3/C13 · spotlightOutline C3/C13 · spotlightBadge C3/C13 · spotlightArrow C3/C13 · spotlightHint C3/C13 · calloutHead C3/C14 · calloutBadge C3/C14 · calloutHint C3/C14 · messageHost C3 · bubble C3/C14 · bubbleTitle C3/C14 · bubbleContent C3/C14 · bubbleFooter C3/C14 · bubbleProgress C3/C14 · bubbleActions C3/C14 · bubbleButton C3/C14 · bubbleClose C3/C14 · bubblePrimary C3/C14 · bubbleAbort C3/C14 · blurLayer C3/C13 · blurPanel C3/C13 | - |
| stories (20) | Placements C19 · TimeoutCompletion C19 · ClickAction C19 · InputAction C19 · KeysAction C19 · DragAction C19 · MinTimeFloor C19 · CombinedCompletion C19 · RequireAction C19 · AutoStart C19 · ManualStart C19 · PersistEnabled C19 · PersistDisabled C19 · CustomFocusStrategy C19 · CustomMessageStrategy C19 · CustomLabels C19 · OutputsLifecycle C19 · ComplexWalkthrough C19 · AbortFlow C19 · DarkMode C19 | - |
| focus strategies (3) | fade C13 · highlight C13/C18 · spotlight C13 | - |
| message strategies (2) | bubble C14 · callout C14 | - |
| completion reasons (5) | timeout C10 · action C8/C18 · close C18 · next C18 · external C18 | - |
| action types (4) | click C9 · drag C9 · input C9 · keys C9 | - |
| serialization limits (7) | selector C11 · whitelist C11 · depth C11 · nodes C11 · payload C11 · duration C11 · mouse button C11 | - |
| row gates (8) | lint C23 · tsc C23 · test:all C23 · build:prod C23 · test:lib C23 · circular C23 · check-program C23 · storybook C23 | - |
| acceptance criteria (24) | AC1 C1 · AC2 C2 · AC3 C3 · AC4 C4 · AC5 C5 · AC6 C6 · AC7 C7 · AC8 C8/C9 · AC9 C10 · AC10 C12 · AC11 C11 · AC12 C13 · AC13 C14 · AC14 C13/C14 · AC15 C15 · AC16 C16 · AC17 C17 · AC18 C18 · AC19 C19 · AC20 C20 · AC21 C21 · AC22 C22 · AC23 C23 · AC24 C24 | - |

## Swept

- validation: C2, C8, C9, C11, C16, C24
- failure modes: C7, C9, C11, C12, C16
- idempotency: C6, C9, C12, C13, C14
- authorization: n/a - no access policy; the tutorial renders caller-supplied scenarios and declares no authorization rules
- concurrency: C10, C12, C18 - controlled state transitions, trigger replacement and event blocking/focus restoration
- data lifecycle: C11, C12 - bounded serialized payloads and sessionStorage snapshot lifecycle
- dependency failure: C7, C11, C12, C13, C14 - malformed selectors/storage degrade safely; persistence is best-effort
- state transitions: C10, C12, C18
- observability: C17 - accessible dialog roles, labels/hints and progress text; no logging pipeline is added

## Handoff

- **Settled mid-build:** none; the build has not started
- **Before the build:** baseline recorded as not measured in this isolated worktree (`evidence/baseline-gates.md`);
  reference delta recorded (`evidence/reference-delta.md`); shape proposals written and judged
  (`evidence/PROPOSALS.md`, `REPORT.md` `## Decision`); S1 type/theme contract frozen before S2/S3 start
- **Dispatched:** none
- **Boundary:** none closed yet
- **Abandoned:** none
- **Walked:** none yet
