# Review at head - demo build failure (refusing finding F1)

- Head under review: `2fb42c6` (`DECAF-895_newForReact`).
- Command: `npm run build:demo` (the `vite build` script; `index.html` loads `/demo/main.tsx`), from
  `/home/demerson/development/pdm/decaf/decaf-ts/for-react`, 2026-12-29, exit code 1.
- Cause: S6 (`9a76386`) deleted `src/lib/components/card/card.component.css` and
  `src/lib/components/empty-state/empty-state.component.css` (plan AC 52) but left
  `demo/main.tsx:8` importing `../src/lib/components/card/card.component.css` and `demo/main.tsx:12` importing
  `../src/lib/components/empty-state/empty-state.component.css`. `npm run dev` and `npm run build` both fail to
  resolve the first import.
- Both files existed at the base commit (`git cat-file -e 96f1ca3:src/lib/components/card/card.component.css`
  and `.../empty-state/empty-state.component.css` succeeded), `git show 96f1ca3:demo/main.tsx` shows the same two
  imports at lines 8 and 12, and `git log 96f1ca3..HEAD -- demo/main.tsx` is empty (the entry is unchanged by the
  row), so the failure is introduced by this delivery's deletion. POLICY W2 requires grepping `demo/` importers
  before a deletion and updating them with the deletion.
- `npx tsc --noEmit -p tsconfig.demo.json` does not catch it (the `vite/client` `*.css` wildcard accepts the
  import and Vite resolves the path only at bundle time).

## Verbatim output

```
> @decaf-ts/for-react@0.0.1 build:demo
> vite build

vite v7.3.8 building client environment for production...
transforming...
node_modules/react-router/dist/development/index.mjs (11:0): Module level directives cause errors when bundled, "use client" in "node_modules/react-router/dist/development/index.mjs" was ignored.
node_modules/react-router/dist/development/dom-export.mjs (1:0): Error when using sourcemap for reporting an error: Can't resolve original location of error.
node_modules/react-router/dist/development/dom-export.mjs (1:0): Module level directives cause errors when bundled, "use client" in "node_modules/react-router/dist/development/dom-export.mjs" was ignored.
✓ 287 modules transformed.
✗ Build failed in 461ms
error during build:
Could not resolve "../src/lib/components/card/card.component.css" from "demo/main.tsx"
file: /home/demerson/development/pdm/decaf/decaf-ts/for-react/demo/main.tsx
    at getRollupError (file:///home/demerson/development/pdm/decaf/decaf-ts/for-react/node_modules/vite/node_modules/rollup/dist/es/shared/parseAst.js:355:41)
    at error (file:///home/demerson/development/pdm/decaf/decaf-ts/for-react/node_modules/vite/node_modules/rollup/dist/es/shared/parseAst.js:351:42)
    at ModuleLoader.handleInvalidResolvedId (file:///home/demerson/development/pdm/decaf/decaf-ts/for-react/node_modules/vite/node_modules/rollup/dist/es/shared/node-entry.js:23613:24)
    at file:///home/demerson/development/pdm/decaf/decaf-ts/for-react/node_modules/vite/node_modules/rollup/dist/es/shared/node-entry.js:23573:26
```

## Required outcome

`npm run build` / `npm run build:demo` exits 0: remove the two imports of the deleted stylesheets from
`demo/main.tsx` (lines 8 and 12; the icons and card styling now come from the `DecafCard`/`DecafEmptyState` theme
classes and the component sheets). `demo/main.tsx` was not in the task's `## Files to change` list; per the common
rules the implementer edits it and flags it when the task needs it.
