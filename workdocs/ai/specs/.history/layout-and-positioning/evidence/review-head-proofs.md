# Review - checks.md proofs at head

- Head under review: `29223ae483905f01a26a9d705d5892ee6cd39a8a` (`DECAF-895: docs(specs): record the R08 S4 to S6
  completion report`), branch `DECAF-895_newForReact`, base `5ef2f108f882b31026f5240ade72dfd73c632f81`.
- Working tree at review start: no tracked modifications; only the pre-existing untracked files and the untracked
  `after-*.png` screenshots under this `evidence/` folder (left untouched).
- Every command run from `/home/demerson/development/pdm/decaf/decaf-ts/for-react`, one heavy command at a time,
  2026-12-29. All `Run ...` groups from `checks.md` were run at head; outputs below are verbatim summary lines.

## Run helpers

`NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/components/layout-helpers.spec.ts`
```
PASS tests/unit/components/layout-helpers.spec.ts
Test Suites: 1 passed, 1 total
Tests:       5 passed, 5 total
Time:        0.462 s
EXIT:0
```

## Run grid

`NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/components/grid.spec.tsx`
```
PASS tests/unit/components/grid.spec.tsx
Test Suites: 1 passed, 1 total
Tests:       7 passed, 7 total
Time:        0.514 s
EXIT:0
```

## Run flex

`NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/components/flex.spec.tsx`
```
PASS tests/unit/components/flex.spec.tsx
Test Suites: 1 passed, 1 total
Tests:       5 passed, 5 total
Time:        0.527 s
EXIT:0
```

## Run col

`NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/components/col.spec.tsx`
```
PASS tests/unit/components/col.spec.tsx
Test Suites: 1 passed, 1 total
Tests:       6 passed, 6 total
Time:        0.487 s
EXIT:0
```

## Run layout

`NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/components/layout.spec.tsx`
```
PASS tests/unit/components/layout.spec.tsx
Test Suites: 1 passed, 1 total
Tests:       30 passed, 30 total
Time:        0.766 s
EXIT:0
```

## Run hook-grid

`NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/hooks/use-rgx-grid.spec.tsx`
```
PASS tests/unit/hooks/use-rgx-grid.spec.tsx
Test Suites: 1 passed, 1 total
Tests:       12 passed, 12 total
Time:        0.537 s
EXIT:0
```

## Run hook-overlay

`NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/hooks/use-rgx-overlay-panel.spec.tsx`
```
PASS tests/unit/hooks/use-rgx-overlay-panel.spec.tsx
Test Suites: 1 passed, 1 total
Tests:       14 passed, 14 total
Time:        0.556 s
EXIT:0
```

## Run dropdown

`NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/components/dropdown.spec.tsx`
```
PASS tests/unit/components/dropdown.spec.tsx
Test Suites: 1 passed, 1 total
Tests:       17 passed, 17 total
Time:        0.583 s
EXIT:0
```

## Run dropdown-item

`NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/components/dropdown-item.spec.tsx`
```
PASS tests/unit/components/dropdown-item.spec.tsx
Test Suites: 1 passed, 1 total
Tests:       7 passed, 7 total
Time:        0.544 s
EXIT:0
```

## Run tab

`NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/components/tab.spec.tsx`
```
PASS tests/unit/components/tab.spec.tsx
Test Suites: 1 passed, 1 total
Tests:       17 passed, 17 total
Time:        0.653 s
EXIT:0
```

## Run tooltip

`NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/components/tooltip.spec.tsx`
```
PASS tests/unit/components/tooltip.spec.tsx
Test Suites: 1 passed, 1 total
Tests:       27 passed, 27 total
Time:        0.639 s
EXIT:0
```

## Run visible-when

`NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/components/visible-when.spec.tsx`
```
PASS tests/unit/components/visible-when.spec.tsx
Test Suites: 1 passed, 1 total
Tests:       13 passed, 13 total
Time:        0.705 s
EXIT:0
```

## Run contract

`NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/components/layout-contract.spec.tsx`
```
PASS tests/unit/components/layout-contract.spec.tsx
Test Suites: 1 passed, 1 total
Tests:       8 passed, 8 total
Time:        0.904 s
EXIT:0
```

## Run parity

`NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/components/layout-theme-parity.spec.ts`
```
PASS tests/unit/components/layout-theme-parity.spec.ts
Test Suites: 1 passed, 1 total
Tests:       1 passed, 1 total
Time:        0.734 s
EXIT:0
```

## Run legacy

`NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/surface.spec.ts tests/unit/rendering.spec.tsx tests/unit/components.spec.tsx tests/unit/components-behavior.spec.tsx tests/unit/components/theme-contract.spec.tsx tests/unit/engine/core/exports.spec.ts tests/unit/styling/styles-bundle.spec.ts`
```
PASS tests/unit/components.spec.tsx
PASS tests/unit/components-behavior.spec.tsx
PASS tests/unit/components/theme-contract.spec.tsx
PASS tests/unit/rendering.spec.tsx
PASS tests/unit/styling/styles-bundle.spec.ts
PASS tests/unit/surface.spec.ts
PASS tests/unit/engine/core/exports.spec.ts
Test Suites: 7 passed, 7 total
Tests:       62 passed, 62 total
Time:        2.621 s
EXIT:0
```

## Run full

`npm run test:all` -> exit 0
```
Test Suites: 234 passed, 234 total
Tests:       3188 passed, 3188 total
Snapshots:   0 total
Time:        65.735 s
```

## Demolish check (prompt)

- `grep -rn "RgxLayout\|RgxTooltip\|resolveTooltip\|layout.component.css" src demo tests` -> only the negative assertions in
  `tests/unit/surface.spec.ts:73-76` and `tests/unit/components/layout-contract.spec.tsx:224-248` and the comment in
  `src/lib/components/layout/layout.css:2`; no live import or export.
- `npm run build:demo` -> exit 0 (`✓ built in 21.27s`).

## Refusing finding probe - DecafVisibleWhen async rule re-invocation and unhandled rejection

Built the package at head (`npm run build:prod`, exit 0) and ran the probe against `lib/cjs/index.cjs` with jsdom 26.1.0.
Command (run from the repository root):

```
node - <<'EOF'
const { JSDOM } = require('jsdom');
const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', { url: 'http://localhost/' });
global.window = dom.window;
global.document = dom.window.document;
global.HTMLElement = dom.window.HTMLElement;
global.Element = dom.window.Element;
global.Node = dom.window.Node;
global.MutationObserver = dom.window.MutationObserver;
global.ResizeObserver = class { observe(){} unobserve(){} disconnect(){} };
global.requestAnimationFrame = (cb) => setTimeout(cb, 0);
global.cancelAnimationFrame = (id) => clearTimeout(id);
global.IS_REACT_ACT_ENVIRONMENT = true;
const unhandled = [];
process.on('unhandledRejection', (e) => { unhandled.push(String(e && e.message || e)); });
const React = require('react');
const { createRoot } = require('react-dom/client');
const lib = require('./lib/cjs/index.cjs');
let calls = 0;
const rule = () => {
  calls++;
  return Promise.reject(new Error('rule backend failed'));
};
const { act } = React;
const root = createRoot(document.getElementById('root'));
(async () => {
  await act(async () => {
    root.render(React.createElement(lib.RgxAccessRulesProvider, { rules: { default: rule } },
      React.createElement(lib.DecafVisibleWhen, { requires: 'x', else: React.createElement('span', null, 'Denied') }, React.createElement('span', null, 'Allowed'))));
  });
  await act(async () => { await new Promise(r => setTimeout(r, 30)); });
  console.log('calls', calls, 'text', JSON.stringify(document.getElementById('root').textContent), 'unhandled', unhandled);
})();
EOF
```

Output (ionicons module-load noise on stderr suppressed; no app error):
```
calls 2 text "Denied" unhandled [ 'rule backend failed' ]
```

Resolving variant of the same probe (rule resolves `true` after a tick): `calls after resolve 2 text Allowed` - the rule runs
twice for one resolution, and the second Promise is created on the re-render triggered by the first resolution and never
observed by the component's effect.

Task requires (plan.md AC 44/45, checks.md C44/C45): the rule is evaluated once per input/rules state, the resolved value
drives the branch and a stale Promise is discarded. The second, orphaned Promise has no rejection handler, so a rejecting
async rule raises `unhandledRejection` (`rule backend failed`) and duplicate permission checks run on every render.
