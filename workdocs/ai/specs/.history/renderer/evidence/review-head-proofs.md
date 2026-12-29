# Review at head - `checks.md` proofs

- Head under review: `e8b41a8` (`DECAF-895: docs(specs): correct the R12 update-read contract read count`).
- Base: `4d823cebedc6d2e678403775993a0521cfd7c6ea`.
- Run from `/home/demerson/development/pdm/decaf/decaf-ts/for-react`, 2026-12-29, one heavy command at a time.

## Run hook

Command: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/hooks/useRgxRenderable.spec.tsx`

Result: `Test Suites: 1 passed, 1 total`, `Tests: 12 passed, 12 total`, `Time: 1.301 s`.
Cases (all 12 `checks.md` proof names present):

- returns an undefined root when no source is supplied
- selects a lone tag as a component source with context props and children
- resolves the operation for model and component sources and defaults form only models to create
- selects the model source applies the explicit tag override and merges context precedence
- shares a parent session for a definition source and destroys only the owned session
- renders a definition without a session as an owned component source request
- loads the record once for read update and delete keyed by model name operation and id
- keeps the loaded record across props changes and reloads on a new refresh key
- surfaces errors.not_found and renders the original model when the read fails
- does not load for create and renders a swapped model instance
- exposes refreshing while the load is pending and clears it after
- routes declared handlers submit outputs and unmatched events to onListen

## Run renderer

Command: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/renderer.spec.tsx`

Result: `Test Suites: 1 passed, 1 total`, `Tests: 14 passed, 14 total`, `Time: 0.695 s`.
Cases: the 13 check-named cases plus `renders nested definitions recursively with the inherited
operation`.

## Run contract, render-hook and update-read

Command: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/renderer-contract.spec.tsx tests/unit/engine/contract/render-hook.spec.tsx tests/unit/engine/contract/renderer-update-read.spec.tsx`

Result: `Test Suites: 3 passed, 3 total`, `Tests: 18 passed, 18 total`, `Time: 1.24 s`.

- `renderer-contract.spec.tsx`: 5 passed (exports/registration, folder README story spec, theme
  type-only and for-angular parity, StrictMode and server render without `window` and no
  `forwardRef`, fixture tags without production selector override).
- `render-hook.spec.tsx`: 12 passed, names match the for-angular `render-hook-contract.spec.ts`
  cases (`it.each` covers CREATE instance and registered name, READ and UPDATE: 12 tests total).
- `renderer-update-read.spec.tsx`: 1 passed (`loads once and skips the UPDATE existence read when
  submit has that record loaded`), asserting `repository.read` 2 times, `repository.update` 1 time
  and hook/host `modelId` becoming 1.

## Run guard

Command: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/surface.spec.ts tests/unit/rendering.spec.tsx tests/unit/engine/core/exports.spec.ts tests/unit/engine/core tests/unit/engine/contract tests/unit/hooks/useRgxModel.spec.tsx tests/unit/hooks/useRgxRepository.spec.tsx tests/unit/components/theme-contract.spec.tsx tests/unit/components/theme-parity.spec.ts`

Result: `Test Suites: 27 passed, 27 total`, `Tests: 284 passed, 284 total`, `Time: 4.9 s`.

## Run s2

Command: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/security-f2-html-sinks.spec.tsx tests/unit/security-f3-url-allowlist.spec.tsx tests/unit/barcode-sink-gate.spec.tsx tests/integration/fa1-empty-state-xss.spec.tsx tests/integration/fa2-svg-sanitizer.spec.tsx`

Result: `Test Suites: 5 passed, 5 total`, `Tests: 44 passed, 44 total`, `Time: 1.267 s`.

## Run full

Command: `npm run test:all`

Result: `Test Suites: 272 passed, 272 total`, `Tests: 3624 passed, 3624 total`, `Time: 84.125 s`.

## Story visual check at head (owner's preview server, not started or stopped)

- `http://127.0.0.1:6006/index.json` served 12 renderer entries (10 stories, docs, and the
  offcanvas renderer-content story); the fresh `npm run build-storybook` produced the same
  `Renderers/Renderer` entries.
- `renderers-renderer--projected-content` at 1280 px, light: host `<div class="">` around the
  `DecafCard`; the projected `<p>` rendered inside the card body; no horizontal overflow
  (`scrollWidth` 1280 / `clientWidth` 1280).
- `renderers-renderer--dark-mode` with `globals=colorScheme:dark` at 1280 px: `html` carried
  `dcf-palette-dark`, the card rendered the dark rendered-card copy; no overflow.
- `renderers-renderer--event-bubbling` at 375 px: the story button rendered `Emit a clickEvent`;
  no horizontal overflow (`scrollWidth` 375 / `clientWidth` 375).
