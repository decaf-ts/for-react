/**
 * @module terminal/xterm
 * @description Minimal build-time module shape of the optional xterm peers.
 * @summary Declares only the surface the terminal emulator and its helpers use
 * (`Terminal`, `ITheme`, `IDisposable` from `@xterm/xterm` and `FitAddon` from
 * `@xterm/addon-fit`) so the entry builds and type-checks without the optional
 * peer packages installed. It is not a runtime substitute: the emulator loads
 * the real packages lazily through `terminal-xterm-loader.ts` and shows the
 * translated unavailable status when the import fails. Not re-exported.
 */

declare module "@xterm/xterm" {
  /** Disposable returned by terminal listeners and parser handlers. */
  export interface IDisposable {
    dispose(): void;
  }

  /** Theme bag applied through `terminal.options.theme`. */
  export interface ITheme {
    foreground?: string;
    background?: string;
    cursor?: string;
    cursorAccent?: string;
    selectionBackground?: string;
    selectionForeground?: string;
    selectionInactiveBackground?: string;
    black?: string;
    red?: string;
    green?: string;
    yellow?: string;
    blue?: string;
    magenta?: string;
    cyan?: string;
    white?: string;
    brightBlack?: string;
    brightRed?: string;
    brightGreen?: string;
    brightYellow?: string;
    brightBlue?: string;
    brightMagenta?: string;
    brightCyan?: string;
    brightWhite?: string;
    extendedAnsi?: string[];
    [key: string]: string | string[] | undefined;
  }

  /** Constructor options of {@link Terminal}. */
  export interface ITerminalOptions {
    minimumContrastRatio?: number;
    cursorBlink?: boolean;
    disableStdin?: boolean;
    fontSize?: number;
    fontFamily?: string;
    scrollback?: number;
    theme?: ITheme;
  }

  /** Parser object exposing OSC handler registration. */
  export interface IParser {
    registerOscHandler(
      code: number,
      callback: (data: string) => boolean | Promise<boolean>
    ): IDisposable;
  }

  /** Subset of the xterm.js terminal used by the emulator and its helpers. */
  export class Terminal {
    constructor(options?: ITerminalOptions);
    options: ITerminalOptions;
    cols: number;
    rows: number;
    textarea?: HTMLTextAreaElement;
    parser: IParser;
    loadAddon(addon: unknown): void;
    open(parent: HTMLElement): void;
    write(data: string, callback?: () => void): void;
    reset(): void;
    resize(cols: number, rows: number): void;
    input(data: string, wasUserInput?: boolean): void;
    focus(): void;
    dispose(): void;
    attachCustomKeyEventHandler(
      handler: (event: KeyboardEvent) => boolean
    ): void;
    onData(listener: (data: string) => void): IDisposable;
    onRender(listener: () => void): IDisposable;
  }
}

declare module "@xterm/addon-fit" {
  /** Subset of the xterm.js fit addon used by the emulator. */
  export class FitAddon {
    activate(terminal: unknown): void;
    dispose(): void;
    fit(): void;
    proposeDimensions(): { cols: number; rows: number } | undefined;
  }
}
