# Review at head - demo build failure (refusing finding F1)

- Head under review: `e7a5360` (`DECAF-895_newForReact`).
- Command: `npx vite build` (the `npm run build` / `npm run build:demo` script), from
  `/home/demerson/development/pdm/decaf/decaf-ts/for-react`, 2026-12-29, exit code 1.
- Cause: S3 (`5a358f5`) deleted `src/lib/components/icon/icon.component.css` (per `plan.md` AC 19) but left
  `demo/main.tsx:13` importing it: `import "../src/lib/components/icon/icon.component.css";`. `index.html`
  loads `/demo/main.tsx`, so `npm run dev` and `npm run build` both fail to resolve the import.
- The file existed at the base commit (`git cat-file -e d6053a3:src/lib/components/icon/icon.component.css` succeeds,
  and `git show d6053a3:demo/main.tsx` shows the same import at line 13), and `demo/main.tsx` is unchanged by the row,
  so the failure is introduced by this delivery.
- `npx tsc --noEmit -p tsconfig.demo.json` does not catch it (the `vite/client` `*.css` wildcard accepts the import).

## Verbatim output

```
vite v7.3.8 building client environment for production...
transforming...
node_modules/react-router/dist/development/index.mjs (11:0): Module level directives cause errors when bundled, "use client" in "node_modules/react-router/dist/development/index.mjs" was ignored.
node_modules/react-router/dist/development/dom-export.mjs (1:0): Error when using sourcemap for reporting an error: Can't resolve original location of error.
node_modules/react-router/dist/development/dom-export.mjs (1:0): Module level directives cause errors when bundled, "use client" in "node_modules/react-router/dist/development/dom-export.mjs" was ignored.
✓ 289 modules transformed.
✗ Build failed in 460ms
error during build:
Could not resolve "../src/lib/components/icon/icon.component.css" from "demo/main.tsx"
file: /home/demerson/development/pdm/decaf/decaf-ts/for-react/demo/main.tsx
    at getRollupError (file:///home/demerson/development/pdm/decaf/decaf-ts/for-react/node_modules/vite/node_modules/rollup/dist/es/shared/parseAst.js:355:41)
    at error (file:///home/demerson/development/pdm/decaf/decaf-ts/for-react/node_modules/vite/node_modules/rollup/dist/es/shared/parseAst.js:351:42)
    at ModuleLoader.handleInvalidResolvedId (file:///home/demerson/development/pdm/decaf/decaf-ts/for-react/node_modules/vite/node_modules/rollup/dist/es/shared/node-entry.js:23613:24)
    at file:///home/demerson/development/pdm/decaf/decaf-ts/for-react/node_modules/vite/node_modules/rollup/dist/es/shared/node-entry.js:23573:26
```

## Required outcome

`npm run build` exits 0: the deleted stylesheet import is removed from `demo/main.tsx` (the icon styling now lives in
the `DecafIcon` theme classes).
