# DecafTerminalEmulator (`ngx-decaf-terminal-emulator`)

Guide for LLM agents using the terminal emulator. Read this before writing consumer code or
touching the component internals.

## What it is

Interactive terminal emulator rendered with the optional xterm peer packages. The component is
a thin React 19 adapter with a props/callback boundary and a ref handle: output and state
arrive through props and the `write`/`reset` methods; typed data and grid size changes leave
through `onData`/`onResize` plus `node.emit`; the host wires them to its PTY transport. It owns
no backend or HTTP knowledge. Every visual class comes from [`theme.ts`](./theme.ts)
(`terminalEmulatorTheme`) and the host palette follows `useRgxBase` (`dcf-palette-dark`).

## Install

`@xterm/xterm` (`^6.0.0`) and `@xterm/addon-fit` (`^0.11.0`) are required by any consumer
that wants live emulator rendering of the `@decaf-ts/for-react/terminal` entry; at package
level they are optional peers declared with `peerDependenciesMeta` optional and
`devDependencies` so consumers of other entries do not need them. Install them:

```bash
npm install @xterm/xterm@^6.0.0 @xterm/addon-fit@^0.11.0
```

They are loaded lazily on first render through `terminal-xterm-loader.ts` (the only module
with the literal dynamic imports) and never statically imported at runtime. The entry ships
`src/terminal/xterm.d.ts` as the minimal build-time module shape so it type-checks without the
packages installed. When the packages are missing or the runtime import fails, the component
stays mounted, inert and shows the translated `agent.terminal.emulator.unavailable` copy
(`role="status"`). No substitute terminal renderer is introduced.

## Consumer API

Lives in the secondary entry point `@decaf-ts/for-react/terminal`; standalone import works
too.

```ts
import {
  DecafTerminalEmulator,
  type DecafTerminalEmulatorHandle,
} from "@decaf-ts/for-react/terminal";
import type {
  TerminalEmulatorDataEvent,
  TerminalEmulatorResizeEvent,
  TerminalEmulatorSnapshot,
} from "@decaf-ts/for-react/terminal";
```

```tsx
const terminal = useRef<DecafTerminalEmulatorHandle>(null);

<DecafTerminalEmulator
  ref={terminal}
  writable                       // false disables stdin and skips focus; default true
  scrollback={1000}              // xterm scrollback lines, clamped >= 0; default 1000
  maxCols={120}                  // optional fit clamp
  maxRows={40}                   // optional fit clamp
  ariaLabel=""                   // explicit accessible name; default '' -> translated 'Terminal'
  fontFamily=""                  // empty -> computed font of the screen node
  fontSize={undefined}           // undefined -> computed font size of the screen node
  onData={(event) => sendInput(event)}       // TerminalEmulatorDataEvent { data, typed }
  onResize={(event) => resizePty(event)}     // TerminalEmulatorResizeEvent { cols, rows }
/>;
```

Props: `theme` (`ThemeOverride<ITerminalEmulatorTheme>`), `node` (`IRgxNode`), `ref`
(`React.Ref<DecafTerminalEmulatorHandle>`), `writable`, `scrollback`, `maxCols`, `maxRows`,
`ariaLabel`, `fontFamily`, `fontSize`, `className` (caller classes joined to the root slot),
`uid` (stable sanitized `useId` fallback written to `data-uid`), `locale`, `refreshing`,
`enableDarkMode` (default `true`), `onData` and `onResize`. Unlike the for-angular reference
class-map property, the React adaptation accepts the shared optional `theme` override.

Imperative handle (`DecafTerminalEmulatorHandle`) exposed through the React 19 `ref` prop:

- `unavailable: boolean` — live getter for whether xterm could not be loaded.
- `write(data: string): void` — appends streamed output; calls before xterm finishes loading
  are buffered and flushed in call order; calls after destroy or with xterm unavailable are
  no-ops.
- `reset(snapshot?: TerminalEmulatorSnapshot): void` — clears the screen with `reset()` and,
  when a snapshot `{ screen, cols, rows }` is given, resizes to `cols`/`rows` and writes
  `screen`.

## Behavior contracts

- **Lazy load**: the loader promise is memoized, cleared on failure (so a later mount retries)
  and on destroy; only the two dynamic imports in `terminal-xterm-loader.ts` reference the
  optional packages.
- **Data**: input emits `{ data, typed }` through `onData` and `node.emit("dataEvent", payload)`.
  `typed` is `true` when the data follows a DOM gesture (`keydown`, `beforeinput`, `paste`,
  `compositionend`, `drop`, `mousedown`, `touchstart`) within 250 ms and is not a focus report
  (`\x1b[I` / `\x1b[O`).
- **Resize**: a `ResizeObserver` fits the grid with `FitAddon.proposeDimensions()`, clamps to
  `maxCols`/`maxRows` when given, ignores below 2 columns or 1 row, and emits
  `{ cols, rows }` only when the grid actually changes. Fitting runs in every mode —
  read-only (`writable: false`) included — and only skips when the screen has no size.
- **Keyboard exit and accessible name**: `attachCustomKeyEventHandler` returns `false` for Tab
  and Shift+Tab so the browser moves focus out. The hidden xterm textarea receives `aria-label`
  = explicit `ariaLabel` when non-empty, otherwise the translated `agent.terminal.emulator.label`
  ("Terminal"), re-applied when the inputs or locale change. When `writable` is false stdin is
  disabled (`options.disableStdin`) and focus is not forced.
- **Palette**: `TerminalTheme` reads the screen node's computed background/foreground into the
  base xterm `ITheme` and layers OSC 4/104 (indexed palette), 10/11/12 (foreground/background/
  cursor) and 110/111/112 (resets) without replacing application entries; refreshed on the
  dark palette change. `observeTerminalCursor` writes the scoped `--terminal-cursor*` custom
  properties with the 3:1 cursor / 4.5:1 accent contrast rules. `observeImeCommits` forwards
  keyCode 229 composition commits through `terminal.input(text, true)` when the emulator sent
  nothing carrying the text.

## DOM and selector contract

- Root: `[data-terminal-emulator]` with `data-uid`, the merged `root` slot, caller classes and
  the dark palette class.
- Screen: `[data-terminal-emulator-screen]` (xterm opens inside it); xterm's own `.xterm` DOM
  and hidden `.xterm-helper-textarea` live here.
- Unavailable status: `[data-terminal-emulator-unavailable]` (`role="status"`), rendered after
  the screen node and never focusable.
- No project-authored hook or BEM classes; selectors are the data attributes and roles.
- Adapter stylesheet `src/terminal/terminal.css` starts with
  `@import "@xterm/xterm/css/xterm.css";` and scopes the host geometry, `.xterm` height, row
  font inheritance, transparent viewport and cursor custom-property rules by
  `[data-terminal-emulator]` and `[data-terminal-emulator-screen]`.

## Theme override

`theme` is an optional `ThemeOverride<ITerminalEmulatorTheme>` merged over
`terminalEmulatorTheme` with `mergeTheme` (one level). Slots: `root`, `screen`, `unavailable`;
constants `TYPED_INPUT_WINDOW_MS`, `INPUT_GESTURES`, `FOCUS_REPORTS`,
`TERMINAL_FONT_STACK`, `DEFAULT_FONT_SIZE`, `TERMINAL_LABEL_KEY` and
`TERMINAL_LABEL_FALLBACK` live in [`theme.ts`](./theme.ts).

## Gotchas (do not regress)

- Do not statically import `@xterm/xterm` or `@xterm/addon-fit` at runtime: keep both bare
  dynamic imports in `terminal-xterm-loader.ts` and keep the specs swapping that loader.
- Do not remove the Tab/Shift+Tab key handler: it is the keyboard exit.
- Do not hardcode the copy into the component: the `agent.terminal.emulator.*` keys live in
  `src/lib/i18n/data/en.json` and `pt.json`, and the English fallback is `Terminal` /
  `Terminal emulator unavailable.`.
- Do not write to xterm after destroy: late `write`/`reset` calls must stay no-ops.
- Keep the component a React 19 function component with the `ref` prop handle (no class
  wrapper) and keep it `StrictMode` and SSR safe, including the generation guard that prevents
  a superseded lazy load from opening a second terminal.
