/**
 * @module module:for-react.terminal.register-terminal
 * @description Explicit registration of the terminal components in the React registry.
 * @summary Registers the four terminal components under their `ngx-decaf-terminal-*`
 * selectors as `display` components. Importing the `./terminal` entry never registers the
 * tags as a side effect; hosts call {@link registerTerminalComponents} during application
 * boot.
 */
import { RgxRenderingEngine } from "../lib/engine/RgxRenderingEngine.js";
import { DecafTerminalApproval } from "./components/terminal-approval/DecafTerminalApproval.js";
import { DecafTerminalQuestion } from "./components/terminal-question/DecafTerminalQuestion.js";
import { DecafTerminalSurface } from "./components/terminal-surface/DecafTerminalSurface.js";
import { DecafTerminalEmulator } from "./components/terminal-emulator/DecafTerminalEmulator.js";

/**
 * @description Registers the four terminal components under their reference selectors.
 * @summary Idempotent: registering the same component under the same tag is a no-op, so
 * repeated calls are safe. The tags match the for-angular selectors models carry in their
 * decorators and are all declared with kind `display`.
 * @return {void}
 * @function registerTerminalComponents
 * @memberOf module:for-react.terminal
 * @example
 * ```ts
 * import { registerTerminalComponents } from "@decaf-ts/for-react/terminal";
 * registerTerminalComponents();
 * ```
 */
export function registerTerminalComponents(): void {
  RgxRenderingEngine.registerComponent(
    "ngx-decaf-terminal-approval",
    DecafTerminalApproval,
    { kind: "display" }
  );
  RgxRenderingEngine.registerComponent(
    "ngx-decaf-terminal-question",
    DecafTerminalQuestion,
    { kind: "display" }
  );
  RgxRenderingEngine.registerComponent(
    "ngx-decaf-terminal-surface",
    DecafTerminalSurface,
    { kind: "display" }
  );
  RgxRenderingEngine.registerComponent(
    "ngx-decaf-terminal-emulator",
    DecafTerminalEmulator,
    { kind: "display" }
  );
}
