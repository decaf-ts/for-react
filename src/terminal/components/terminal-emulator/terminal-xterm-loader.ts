/**
 * @module terminal/components/terminal-emulator/terminal-xterm-loader
 * @description Single lazy loader boundary for the optional xterm peer packages.
 * @summary Owns the only literal dynamic imports of `@xterm/xterm` and
 * `@xterm/addon-fit`. The emulator calls {@link loadTerminalModules} once per
 * mount attempt; specs replace this module with `tests/unit/terminal/xterm.stub.ts`.
 */

/** Constructors resolved from the optional xterm peer packages. */
export interface ILoadedTerminalModules {
  /** `Terminal` constructor of `@xterm/xterm`. */
  readonly Terminal: typeof import("@xterm/xterm").Terminal;
  /** `FitAddon` constructor of `@xterm/addon-fit`. */
  readonly FitAddon: typeof import("@xterm/addon-fit").FitAddon;
}

/**
 * @description Dynamically imports the two optional xterm peer packages.
 * @summary Keeps both bare dynamic `import()` specifiers in this module only.
 * The promise rejects when either package cannot be resolved, allowing the
 * emulator to show the translated unavailable status instead of throwing.
 * @return {Promise<ILoadedTerminalModules>} The resolved constructors.
 * @function loadTerminalModules
 * @memberOf module:terminal/components/terminal-emulator/terminal-xterm-loader
 */
export async function loadTerminalModules(): Promise<ILoadedTerminalModules> {
  const [xterm, fit] = await Promise.all([
    import("@xterm/xterm"),
    import("@xterm/addon-fit"),
  ]);
  return { Terminal: xterm.Terminal, FitAddon: fit.FitAddon };
}
