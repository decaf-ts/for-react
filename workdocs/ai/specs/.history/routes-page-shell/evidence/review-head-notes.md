# R15 review-head visual scenario notes

Date: 2026-12-30
Attempted by the independent reviewer at the working-tree head (base `d428392` + uncommitted R13/R14/R15).

## What was attempted

1. `npm run build-storybook` (foreground): exit 1. The build failed resolving the optional peer
   `@xterm/xterm` imported by `src/terminal/components/terminal-emulator/terminal-xterm-loader.ts`
   (terminal row, files modified 2026-12-30 14:00-14:36, after the R15 delivery closed at 05:50).
   `@xterm/xterm` and `@xterm/addon-fit` are declared in `package.json` but not installed in
   `node_modules/@xterm` (installs are forbidden in this checkout).
2. `npx storybook dev -p 6012 --ci --no-open` (background, PID 2169628 + child 2169652, both stopped by
   PID after the run): the dev server started, but every story iframe failed with
   `TypeError: Cannot read properties of undefined (reading 'env')` raised from the Vite dependency chunk
   of `@decaf-ts/logging` (`globalThis.process.env["NODE_ENV"]` in the browser). A pre-R15 story
   (`components-button--default`) fails identically, so this is a dev-server/pre-bundle environment issue,
   not an R15 change.
3. All 288 Storybook index entries for the R15 titles (`Structure/Page`, `Structure/Header`,
   `Structure/Shell`, `Navigation/Menu`, `Navigation/IMenu`, `Utils/Lang Toggle`,
   `Utils/Theme Toggle`, `Feedback/Not Found`; 72 stories) were enumerated from `/index.json`. The
   captured `review-head-*.png` frames were blank because of (2) and were deleted; no misleading
   screenshots are left in `evidence/`.

## Consequence

The live browser re-check of the new stories in light and dark at 1280 px and 375 px could not be
reproduced at the head in this environment. The R15 Storybook record (72 stories x 2 viewports x
2 themes = 288 captures, 288 ok) comes from the implementer and was not re-verified visually here.
The component contract (`StrictMode`, server render without `window`, no `forwardRef`, theme parity,
nine tag registrations) was re-run through Jest and is green.
