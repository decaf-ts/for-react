# Reference delta - R12 renderer

- Reference checkout: `../for-angular`, branch `DECAF-26_newForAngular`, HEAD
  `14b1b470e5dfbf7aac5ba649f223e140dd3a46f2` (`14b1b470 DECAF-26 feat(graph): add right canvas rail and
  collapsed inspector`).
- The roadmap records `b618a724`; `inventory.md` recorded `720db8f6` through R11. `git -C ../for-angular diff --stat
  720db8f6..14b1b470 -- src/lib/components/renderer src/lib/directives/renderable-component
  src/lib/engine/contract/renderer-update-read-contract.spec.ts src/lib/engine/contract/render-hook-contract.spec.ts
  src/lib/directives/model src/lib/directives/repository src/lib/directives/base src/lib/engine src/lib/shared
  src/lib/handlers src/lib/i18n` printed nothing: no R12 reference path and none of the shared renderer sources
  changed between the two commits. The full delta touches only `src/diagrams/**`, `src/terminal/**` and
  `src/lib/components/tab/tab.component.html`. The inventory snapshot note was updated to `14b1b470` with the
  same finding; the R12 rows did not change.
- R12 reference paths inspected at `14b1b470` (read-only):
  - `src/lib/components/renderer/{renderer.component.ts,renderer.component.html,renderer.component.scss,renderer.component.spec.ts,renderer.stories.ts,theme.ts,README.md,index.ts}`
  - `src/lib/components/renderer/testing/fixture-components.ts`
  - `src/lib/directives/renderable-component/renderable-component.directive.ts` and its spec
  - `src/lib/engine/contract/renderer-update-read-contract.spec.ts`
  - `src/lib/engine/contract/render-hook-contract.spec.ts`
  - supporting behaviour read for adaptation: `src/lib/directives/model/model.directive.ts`,
    `src/lib/directives/repository/repository.directive.ts`, `src/lib/directives/base/base.directive.ts`,
    `src/lib/engine/NgxRenderingEngine.ts`, `src/lib/handlers/NgxTransactionHandler.ts`.
- Reference shape observed for the row:
  - `DcfRendererComponent` (`ngx-decaf-renderer`) is one unified renderer. Sources: a direct component
    (`tag` selector or `ComponentType`, with `props` and `children` definitions), a decorated model
    (instance or registered name), or a prepared `definition` shared through a parent `session`. Selection:
    explicit `[operation]` beats `globals.operation`; a lone tag or a tag with no operation selects the
    component source; a model with an operation selects the model source; the explicit tag overrides the
    selected component while the model remains the repository source. Context precedence: globals siblings,
    wrapped `globals.props`/`globals.item`, `item` key, then `props` last.
  - Record refresh: for a model source under READ/UPDATE/DELETE with `modelId`, the renderer loads through
    `load(modelId)` keyed by `JSON.stringify([modelName, operation, String(modelId)])`; the tree is built
    after the load resolves with the loaded record, and props changes with the same key keep the loaded
    record. CREATE renders the supplied model instance.
  - Session ownership: a root renderer creates and owns the session, installs the session sink and destroys
    the session on replacement/teardown; a nested renderer with a supplied parent `session` and `definition`
    builds through `engine.renderNode(definition, { session: parent })`, installs no second sink and never
    destroys the parent session.
  - Event routing: the sink normalizes each emitted event to `{ component, isModalChild, ...payload, name:
    carriesEventName ? payload.name : event.name }`, where `carriesEventName` is true only when the payload
    has a string `name` and any of `component`, `role`, `handler` or `handlers`; matching handlers run bound
    to the host, `SubmitEvent` routes to the transaction pipeline, and unmatched events reach `listenEvent`.
  - `render-hook-contract.spec.ts` has 12 cases (root handlers, handle fallback, lazy and async
    `@uionrender`, child own handler vs sibling without, CREATE instance/name, READ, UPDATE, swapped CREATE
    instance, loaded record kept on props change, missing READ id clears stale data with `errors.not_found`).
  - `renderer-update-read-contract.spec.ts` has 1 case: the renderer loads once, and an UPDATE submit whose
    id matches the record loaded in the transaction context skips the handler's own upsert read.
  - `renderer.component.spec.ts` has 16 cases covering direct source and projection, caller model prop on
    direct sources, session model injection, dual source operation precedence (three cases), explicit
    operation over globals operation, props over globals, nested definitions with inherited operation, event
    bubbling once, own-tree destroy, operation/props/globals re-render, no forest accumulation, and theme
    override.
  - The for-angular `theme.ts` is `IRendererTheme { base: string }` and `rendererTheme = { base: '' }`; the
    component has no stylesheet (`renderer.component.scss` is empty) and no translated string of its own.
  - for-react already has R01 engine core (`renderRequest`, `renderNode`, `useRenderTree`, `RgxNodeView`,
    `IRgxRenderSession`, `RgxRenderSession`), R04 `useRgxModel`/`RgxTransactionHandler`, and the R06 component
    pattern (`decaf-react-component` skill). No `src/lib/components/renderer/` folder and no
    `src/lib/hooks/useRgxRenderable.ts` exist today.
  - Adaptation found: `RgxTransactionHandler.update` skips its own read when `ctx.current` carries the loaded
    record, and the for-react core `Repository.update` performs no read. The React port of
    `renderer-update-read` therefore expects one `repository.read` (the renderer load) when the handler
    skips its upsert check; a repeated handler check would make it two. The invariant is the same as
    for-angular (no handler read beyond the wrapper); the absolute count differs by stack.
