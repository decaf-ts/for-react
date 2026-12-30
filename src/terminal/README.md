# `@decaf-ts/for-react/terminal`

Terminal interaction components for Decaf React screens, exposed as the `./terminal` subpath
export of `@decaf-ts/for-react`. The entry ports the four for-angular terminal components: the
approval card, the question form, the interaction surface and the xterm-backed emulator. All
four are presentation-only: interactions are host-supplied snapshots, and answers, decisions
and cancellations are emitted back to the host. The entry imports no Angular or Ionic runtime
and ships no substitute terminal renderer; only the framework-neutral optional xterm peers are
loaded lazily by the emulator.

For the component APIs see:

- [`components/terminal-approval/README.md`](./components/terminal-approval/README.md)
- [`components/terminal-question/README.md`](./components/terminal-question/README.md)
- [`components/terminal-surface/README.md`](./components/terminal-surface/README.md)
- [`components/terminal-emulator/README.md`](./components/terminal-emulator/README.md)

## Install

```bash
npm install @decaf-ts/for-react react react-dom
```

Live terminal emulator rendering additionally needs the framework-neutral optional peer
packages (declared as optional peers and devDependencies; they are loaded lazily and never
statically imported at runtime):

```bash
npm install @xterm/xterm@^6.0.0 @xterm/addon-fit@^0.11.0
```

Without them the emulator stays mounted and inert and shows the translated
`agent.terminal.emulator.unavailable` status; no substitute renderer is introduced. Styling
uses the shipped Tailwind utilities plus the terminal adapter stylesheet, which carries the
xterm vendor import and the cursor rules scoped by `[data-terminal-emulator]` and
`[data-terminal-emulator-screen]`:

```ts
import "@decaf-ts/for-react/styles.css";
import "@decaf-ts/for-react/terminal/styles.css";
```

## Usage

```tsx
import { useRef, useState } from "react";
import {
  DecafTerminalSurface,
  DecafTerminalEmulator,
  registerTerminalComponents,
  type DecafTerminalEmulatorHandle,
  type TerminalAnswerSubmission,
  type TerminalCancelRequest,
  type TerminalInteractionSnapshot,
} from "@decaf-ts/for-react/terminal";

registerTerminalComponents();

export function AgentTerminal() {
  const terminal = useRef<DecafTerminalEmulatorHandle>(null);
  const [interactions] = useState<TerminalInteractionSnapshot[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);

  return (
    <div className="flex h-96 flex-col gap-3">
      <DecafTerminalSurface
        interactions={interactions}
        activeId={activeId}
        onSelect={setActiveId}
        onAnswer={(submission: TerminalAnswerSubmission) =>
          console.log("answer", submission.id, submission.answer)
        }
        onCancel={(request: TerminalCancelRequest) =>
          console.log("cancel", request.id)
        }
      />
      <DecafTerminalEmulator
        ref={terminal}
        maxCols={120}
        maxRows={40}
        onData={(event) => console.log("input", event.data, event.typed)}
        onResize={(event) => console.log("grid", event.cols, event.rows)}
      />
    </div>
  );
}
```

## Entry exports

The entry exports exactly nine runtime names: `DecafTerminalApproval`, `DecafTerminalQuestion`,
`DecafTerminalSurface`, `DecafTerminalEmulator`, `registerTerminalComponents`,
`terminalApprovalTheme`, `terminalQuestionTheme`, `terminalSurfaceTheme` and
`terminalEmulatorTheme`. The types exported alongside them are `TerminalInteractionKind`,
`TerminalInteractionStatus`, `TerminalQuestionOption`, `TerminalQuestionItem`,
`TerminalQuestionPayload`, `TerminalQuestionAnswer`, `TerminalQuestionResult`,
`TerminalApprovalArguments`, `TerminalApprovalPayload`, `TerminalApprovalChoice`,
`TerminalApprovalTone`, `TerminalApprovalDecision`, `TerminalInteractionSnapshot`,
`TerminalQuestionAnswerSubmission`, `TerminalApprovalAnswerSubmission`,
`TerminalAnswerSubmission`, `TerminalCancelRequest`, `TerminalEmulatorDataEvent`,
`TerminalEmulatorResizeEvent`, `TerminalEmulatorSnapshot`, `TerminalApprovalRow`,
`ITerminalApprovalTheme`, `ITerminalQuestionTheme`, `ITerminalSurfaceTheme`,
`ITerminalEmulatorTheme`, `DecafTerminalApprovalProps`, `DecafTerminalQuestionProps`,
`DecafTerminalSurfaceProps`, `DecafTerminalEmulatorProps` and `DecafTerminalEmulatorHandle`.

`registerTerminalComponents()` registers the four selectors `ngx-decaf-terminal-approval`,
`ngx-decaf-terminal-question`, `ngx-decaf-terminal-surface` and
`ngx-decaf-terminal-emulator` as kind `display` through `RgxRenderingEngine.registerComponent`
and is idempotent. Importing the entry never registers a tag as a side effect; hosts call it
during application boot.

## Themes and catalog

Each component folder carries a type-only `theme.ts` exporting its reference interface and
constant (`terminalApprovalTheme` 23 slots plus the four-entry `tone` map,
`terminalQuestionTheme` 22 slots, `terminalSurfaceTheme` 16 slots, `terminalEmulatorTheme`
3 slots plus the emulator constants). Every theme slot is merged with the optional `theme`
prop through `mergeTheme`; light and dark utilities live in the same slot string and the root
carries the `dcf-palette-dark` class from `useRgxBase`.

The shipped catalogs `src/lib/i18n/data/en.json` and `pt.json` already carry the same 36
`agent.terminal.*` keys in both languages; the entry resolves all copy through `useTranslate`
and edits neither catalog.

## Optional xterm peers and stylesheet

`terminal-xterm-loader.ts` is the only module with literal dynamic imports of `@xterm/xterm`
and `@xterm/addon-fit`; `src/terminal/xterm.d.ts` provides the minimal build-time module shape
so the entry type-checks without the packages installed; `terminal.css` is bundled to
`lib/terminal/styles.css` and exported as `./terminal/styles.css`. A failed import sets the
emulator handle's live `unavailable` flag and renders the translated
`agent.terminal.emulator.unavailable` status. No Angular or Ionic runtime is imported by
`src/terminal`; the components compose the shipped React kit.

## Gotchas (do not regress)

- Never statically import `@xterm/xterm` or `@xterm/addon-fit`; keep both bare dynamic imports
  in `terminal-xterm-loader.ts` only and do not introduce a substitute renderer.
- Never register the four tags at import time; registration is explicit and idempotent.
- Keep the four theme modules type-only (`import type` lines only) and keep their constants
  byte-equal to the for-angular reference at `f359ab49`.
- Do not edit the catalogs; keep resolving keys through `useTranslate`.
- Keep `theme` overrides merged through `mergeTheme` on every component, including the
  emulator (React adaptation), and keep the dark palette class on the root.
- Keep the components StrictMode and SSR safe, with React 19 function components (no class or
  legacy wrapper) and a sanitized `useId` uid fallback.
- Do not add a demo page or Angular/Ionic runtime import in this entry.
