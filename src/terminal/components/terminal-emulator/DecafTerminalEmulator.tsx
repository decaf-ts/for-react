/**
 * @module terminal/components/terminal-emulator
 * @description Interactive terminal emulator rendered with the optional xterm peers.
 * @summary Exposes {@link DecafTerminalEmulator}, a React 19 function component that lazily
 * loads `@xterm/xterm` and `@xterm/addon-fit` through `terminal-xterm-loader.ts`, opens xterm
 * on the `[data-terminal-emulator-screen]` node, buffers `write`/`reset` calls until open,
 * emits typed data and clamped grid sizes through callbacks plus `node.emit`, and shows the
 * translated unavailable status when the optional peers cannot be imported.
 */
import React, {
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import type { FitAddon } from "@xterm/addon-fit";
import type { IDisposable, Terminal } from "@xterm/xterm";
import { useRgxBase } from "../../../lib/hooks/useRgxBase.js";
import { useTranslate } from "../../../lib/services/RgxContext.js";
import { ReactEngineKeys } from "../../../lib/engine/constants.js";
import type { IRgxNode } from "../../../lib/engine/interfaces.js";
import { mergeTheme, type ThemeOverride } from "../../../lib/utils/helpers.js";
import type {
  TerminalEmulatorDataEvent,
  TerminalEmulatorResizeEvent,
  TerminalEmulatorSnapshot,
} from "../../types.js";
import { observeTerminalCursor } from "./terminal-cursor.js";
import { observeImeCommits } from "./terminal-ime.js";
import { TerminalTheme } from "./terminal-theme.js";
import {
  loadTerminalModules,
  type ILoadedTerminalModules,
} from "./terminal-xterm-loader.js";
import {
  DEFAULT_FONT_SIZE,
  FOCUS_REPORTS,
  INPUT_GESTURES,
  TERMINAL_FONT_STACK,
  TERMINAL_LABEL_FALLBACK,
  TERMINAL_LABEL_KEY,
  TYPED_INPUT_WINDOW_MS,
  terminalEmulatorTheme,
} from "./theme.js";
import type {
  ITerminalEmulatorInputState,
  ITerminalEmulatorTheme,
  TerminalEmulatorCall,
} from "./theme.js";

/**
 * @description Imperative handle exposed by {@link DecafTerminalEmulator} through the React 19
 * `ref` prop.
 * @summary Carries the live `unavailable` state plus the `write` and `reset` actions. The
 * `unavailable` getter reads the current component state on access, so a handle captured once
 * stays current.
 * @memberOf module:for-react.terminal
 */
export interface DecafTerminalEmulatorHandle {
  /** @description Whether xterm could not be loaded; the host stays inert. */
  readonly unavailable: boolean;
  /**
   * @description Appends streamed terminal output.
   * @summary Calls before xterm finishes loading are buffered and flushed in call order; calls
   * after destroy or with xterm unavailable are no-ops.
   * @param {string} data - Output data to write into the terminal.
   * @return {void}
   */
  write(data: string): void;
  /**
   * @description Clears the screen and optionally restores a snapshot.
   * @summary Clears the emulator with `reset()` and, when a snapshot is given, resizes to its
   * `cols`/`rows` and writes its `screen`. Calls before xterm is ready are buffered in call
   * order; calls after destroy or with xterm unavailable are no-ops.
   * @param {TerminalEmulatorSnapshot} [snapshot] - Screen, column and row state to restore.
   * @return {void}
   */
  reset(snapshot?: TerminalEmulatorSnapshot): void;
}

/**
 * @description Props accepted by {@link DecafTerminalEmulator}.
 * @summary Keeps the for-angular emulator input names and defaults. The Angular outputs
 * `dataEvent` and `resizeEvent` become {@link onData} and {@link onResize} plus `node.emit`
 * with the original event names; `write` and `reset` are exposed through the React 19 `ref`
 * prop handle {@link DecafTerminalEmulatorHandle}. The React adaptation also accepts the
 * optional `theme` override shared by the sibling terminal components.
 * @memberOf module:for-react.terminal
 */
export interface DecafTerminalEmulatorProps {
  /** @description Consumer theme override merged one level deep over {@link terminalEmulatorTheme}. */
  theme?: ThemeOverride<ITerminalEmulatorTheme>;
  /** @description Optional engine node handle; events are also emitted through `node.emit`. */
  node?: IRgxNode;
  /** @description React 19 ref exposing the imperative {@link DecafTerminalEmulatorHandle}. */
  ref?: React.Ref<DecafTerminalEmulatorHandle>;
  /** @description Whether the user may type; false disables stdin and skips focus. Default `true`. */
  writable?: boolean;
  /** @description Scrollback line limit passed to xterm; clamped to zero when negative. Default `1000`. */
  scrollback?: number;
  /** @description Maximum columns the fitted grid is clamped to; omitted when undefined. */
  maxCols?: number;
  /** @description Maximum rows the fitted grid is clamped to; omitted when undefined. */
  maxRows?: number;
  /** @description Explicit accessible name of the terminal textarea; empty uses the translated fallback. Default `''`. */
  ariaLabel?: string;
  /** @description Explicit monospaced font family; empty uses the screen node's computed font. Default `''`. */
  fontFamily?: string;
  /** @description Explicit font size in pixels; undefined uses the screen node's computed font size. */
  fontSize?: number;
  /** @description Caller-provided classes joined to the root slot. Default `''`. */
  className?: string;
  /** @description Stable instance id written to `data-uid`; defaults to a sanitized `useId` value. */
  uid?: string;
  /** @description Application locale; re-resolves the accessible name fallback. Default `''`. */
  locale?: string;
  /** @description Whether the component is refreshing. Default `false`. */
  refreshing?: boolean;
  /** @description Whether the component follows the dark palette signal. Default `true`. */
  enableDarkMode?: boolean;
  /** @description Invoked with user input data and the typed heuristic flag; also emitted as `dataEvent`. */
  onData?: (event: TerminalEmulatorDataEvent) => void;
  /** @description Invoked with the fitted grid size when it changes; also emitted as `resizeEvent`. */
  onResize?: (event: TerminalEmulatorResizeEvent) => void;
}

/**
 * @description Interactive terminal emulator rendered with the optional xterm peers.
 * @summary Loads xterm lazily once per mount, opens it on the screen node, releases
 * Tab/Shift+Tab to the browser, gates stdin and focus by `writable`, applies font, scrollback
 * and accessible-name inputs, buffers `write`/`reset` calls before load, fits and clamps the
 * grid, emits `dataEvent`/`resizeEvent`, and shows the translated unavailable status when the
 * optional import fails. The component is a plain function component accepting props only, safe
 * under `StrictMode` and on the server.
 * @param {DecafTerminalEmulatorProps} props - Emulator options, theme, ref handle and events.
 * @returns {React.ReactElement} The emulator root, screen node and optional unavailable status.
 * @memberOf module:for-react.terminal
 * @example
 * ```tsx
 * const terminal = useRef<DecafTerminalEmulatorHandle>(null);
 * <DecafTerminalEmulator
 *   ref={terminal}
 *   maxCols={120}
 *   onData={(event) => sendInput(event)}
 *   onResize={(event) => resizePty(event)}
 * />
 * ```
 */
export function DecafTerminalEmulator({
  theme,
  node,
  ref,
  writable = true,
  scrollback = 1000,
  maxCols,
  maxRows,
  ariaLabel = "",
  fontFamily = "",
  fontSize,
  className = "",
  uid,
  locale = "",
  enableDarkMode = true,
  onData,
  onResize,
}: DecafTerminalEmulatorProps): React.ReactElement {
  const translate = useTranslate();
  const { isDarkMode } = useRgxBase({ node, locale, enableDarkMode });
  const resolvedTheme = mergeTheme<ITerminalEmulatorTheme>(
    terminalEmulatorTheme,
    theme
  );
  const generatedUid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const resolvedUid = uid ?? generatedUid;

  const [unavailable, setUnavailableState] = useState(false);
  const unavailableRef = useRef(false);
  const setUnavailable = useCallback((value: boolean): void => {
    unavailableRef.current = value;
    setUnavailableState(value);
  }, []);

  const screenRef = useRef<HTMLDivElement | null>(null);
  const terminalRef = useRef<Terminal | undefined>(undefined);
  const fitRef = useRef<FitAddon | undefined>(undefined);
  const paletteRef = useRef<TerminalTheme | undefined>(undefined);
  const cursorObserverRef = useRef<IDisposable | undefined>(undefined);
  const imeObserverRef = useRef<IDisposable | undefined>(undefined);
  const inputSubscriptionRef = useRef<IDisposable | undefined>(undefined);
  const resizeObserverRef = useRef<ResizeObserver | undefined>(undefined);
  const pendingCallsRef = useRef<TerminalEmulatorCall[]>([]);
  const loadPromiseRef = useRef<Promise<ILoadedTerminalModules | null> | null>(
    null
  );
  const destroyedRef = useRef(false);
  const generationRef = useRef(0);
  const gestureAtRef = useRef(Number.NEGATIVE_INFINITY);
  const lastMaxColsRef = useRef<number | undefined>(undefined);
  const lastMaxRowsRef = useRef<number | undefined>(undefined);

  const writableRef = useRef(writable);
  const scrollbackRef = useRef(scrollback);
  const maxColsRef = useRef(maxCols);
  const maxRowsRef = useRef(maxRows);
  const ariaLabelRef = useRef(ariaLabel);
  const fontFamilyRef = useRef(fontFamily);
  const fontSizeRef = useRef(fontSize);
  const translateRef = useRef(translate);
  const callbacksRef = useRef({ onData, onResize, node });
  writableRef.current = writable;
  scrollbackRef.current = scrollback;
  maxColsRef.current = maxCols;
  maxRowsRef.current = maxRows;
  ariaLabelRef.current = ariaLabel;
  fontFamilyRef.current = fontFamily;
  fontSizeRef.current = fontSize;
  translateRef.current = translate;
  callbacksRef.current = { onData, onResize, node };

  const resolvedLabel = useCallback((explicit?: string): string => {
    const value = explicit ?? ariaLabelRef.current;
    if (value) return value;
    const translated = translateRef.current(TERMINAL_LABEL_KEY);
    return translated && translated !== TERMINAL_LABEL_KEY
      ? translated
      : TERMINAL_LABEL_FALLBACK;
  }, []);

  const handleGesture = useCallback((): void => {
    gestureAtRef.current = performance.now();
  }, []);

  const emitData = useCallback((data: string): void => {
    const typed =
      performance.now() - gestureAtRef.current < TYPED_INPUT_WINDOW_MS &&
      !FOCUS_REPORTS.has(data);
    const payload: TerminalEmulatorDataEvent = { data, typed };
    callbacksRef.current.onData?.(payload);
    callbacksRef.current.node?.emit("dataEvent", payload);
  }, []);

  const fitScreen = useCallback((): void => {
    const terminal = terminalRef.current;
    const fit = fitRef.current;
    const screen = screenRef.current;
    if (!terminal || !fit || !screen) return;
    // Read-only terminals still fit the container and report the grid: `writable` only disables
    // stdin and skips focus, it never freezes the geometry.
    if (screen.clientWidth === 0 || screen.clientHeight === 0) return;
    const dimensions = fit.proposeDimensions();
    if (!dimensions) return;
    const maxColsLimit = normalizeLimit(maxColsRef.current);
    const maxRowsLimit = normalizeLimit(maxRowsRef.current);
    const cols =
      maxColsLimit === undefined
        ? dimensions.cols
        : Math.min(dimensions.cols, maxColsLimit);
    const rows =
      maxRowsLimit === undefined
        ? dimensions.rows
        : Math.min(dimensions.rows, maxRowsLimit);
    if (cols < 2 || rows < 1) return;
    if (terminal.cols === cols && terminal.rows === rows) return;
    terminal.resize(cols, rows);
    const payload: TerminalEmulatorResizeEvent = { cols, rows };
    callbacksRef.current.onResize?.(payload);
    callbacksRef.current.node?.emit("resizeEvent", payload);
  }, []);

  const applyReset = useCallback(
    (terminal: Terminal, snapshot?: TerminalEmulatorSnapshot): void => {
      terminal.reset();
      if (!snapshot) return;
      if (snapshot.cols > 0 && snapshot.rows > 0)
        terminal.resize(
          Math.floor(snapshot.cols),
          Math.floor(snapshot.rows)
        );
      terminal.write(snapshot.screen);
    },
    []
  );

  const flushPendingCalls = useCallback((): void => {
    const terminal = terminalRef.current;
    if (!terminal) return;
    const calls = pendingCallsRef.current.splice(
      0,
      pendingCallsRef.current.length
    );
    for (const call of calls) {
      if (call.kind === "write") terminal.write(call.data);
      else applyReset(terminal, call.snapshot);
    }
  }, [applyReset]);

  const write = useCallback((data: string): void => {
    if (destroyedRef.current || !data) return;
    const terminal = terminalRef.current;
    if (terminal) {
      terminal.write(data);
      return;
    }
    if (!unavailableRef.current)
      pendingCallsRef.current.push({ kind: "write", data });
  }, []);

  const reset = useCallback(
    (snapshot?: TerminalEmulatorSnapshot): void => {
      if (destroyedRef.current) return;
      const terminal = terminalRef.current;
      if (terminal) {
        applyReset(terminal, snapshot);
        return;
      }
      if (!unavailableRef.current)
        pendingCallsRef.current.push({ kind: "reset", snapshot });
    },
    [applyReset]
  );

  const loadXterm = useCallback(async (): Promise<ILoadedTerminalModules | null> => {
    if (!loadPromiseRef.current) {
      loadPromiseRef.current = loadTerminalModules().catch(() => null);
    }
    const loaded = await loadPromiseRef.current;
    if (!loaded) loadPromiseRef.current = null;
    return loaded;
  }, []);

  const applyWritable = useCallback(
    (nextWritable: boolean): void => {
      const terminal = terminalRef.current;
      if (!terminal) return;
      terminal.options.disableStdin = !nextWritable;
      fitScreen();
    },
    [fitScreen]
  );

  const applyInputs = useCallback(
    (
      state: ITerminalEmulatorInputState,
      nextMaxCols: number | undefined,
      nextMaxRows: number | undefined
    ): void => {
      const terminal = terminalRef.current;
      if (!terminal) return;
      const screen = screenRef.current;
      const style = screen ? getComputedStyle(screen) : undefined;
      const family =
        state.fontFamily || style?.fontFamily || TERMINAL_FONT_STACK;
      const size = state.fontSize ?? parseFontSize(style?.fontSize ?? "");
      const scrollbackValue = normalizeScrollback(state.scrollback);
      let remeasure = false;
      if (terminal.options.fontFamily !== family) {
        terminal.options.fontFamily = family;
        remeasure = true;
      }
      if (terminal.options.fontSize !== size) {
        terminal.options.fontSize = size;
        remeasure = true;
      }
      if (terminal.options.scrollback !== scrollbackValue)
        terminal.options.scrollback = scrollbackValue;
      const label = resolvedLabel(state.ariaLabel);
      if (
        terminal.textarea &&
        terminal.textarea.getAttribute("aria-label") !== label
      ) {
        terminal.textarea.setAttribute("aria-label", label);
      }
      const limitsChanged =
        nextMaxCols !== lastMaxColsRef.current ||
        nextMaxRows !== lastMaxRowsRef.current;
      lastMaxColsRef.current = nextMaxCols;
      lastMaxRowsRef.current = nextMaxRows;
      if (remeasure || limitsChanged) fitScreen();
    },
    [fitScreen, resolvedLabel]
  );

  const refreshPalette = useCallback((): void => {
    const palette = paletteRef.current;
    const screen = screenRef.current;
    if (!palette || !screen) return;
    const style = getComputedStyle(screen);
    palette.update(style.backgroundColor, style.color);
  }, []);

  useEffect(() => {
    destroyedRef.current = false;
    const generation = generationRef.current + 1;
    generationRef.current = generation;
    const screen = screenRef.current;
    if (unavailableRef.current) setUnavailable(false);

    const open = async (): Promise<void> => {
      const loaded = await loadXterm();
      if (destroyedRef.current || generation !== generationRef.current)
        return;
      if (!loaded) {
        setUnavailable(true);
        pendingCallsRef.current.length = 0;
        return;
      }
      const screenNode = screenRef.current ?? screen;
      if (!screenNode) return;
      const style = getComputedStyle(screenNode);
      const xterm = new loaded.Terminal({
        minimumContrastRatio: 4.5,
        cursorBlink: true,
        fontSize:
          fontSizeRef.current ?? parseFontSize(style.fontSize),
        fontFamily:
          fontFamilyRef.current || style.fontFamily || TERMINAL_FONT_STACK,
        scrollback: normalizeScrollback(scrollbackRef.current),
      });
      const fit = new loaded.FitAddon();
      xterm.loadAddon(fit);
      xterm.open(screenNode);
      const palette = new TerminalTheme(xterm);
      palette.update(style.backgroundColor, style.color);
      xterm.textarea?.setAttribute("aria-label", resolvedLabel());
      xterm.attachCustomKeyEventHandler((event) => event.key !== "Tab");
      xterm.options.disableStdin = !writableRef.current;
      terminalRef.current = xterm;
      fitRef.current = fit;
      paletteRef.current = palette;
      cursorObserverRef.current = observeTerminalCursor(
        xterm,
        screenNode,
        () => palette.cursor
      );
      for (const type of INPUT_GESTURES)
        screenNode.addEventListener(type, handleGesture, {
          capture: true,
          passive: true,
        });
      inputSubscriptionRef.current = xterm.onData((data) => emitData(data));
      imeObserverRef.current = observeImeCommits(xterm, screenNode);
      flushPendingCalls();
      if (typeof ResizeObserver !== "undefined") {
        resizeObserverRef.current = new ResizeObserver(() => {
          if (!destroyedRef.current) fitScreen();
        });
        resizeObserverRef.current.observe(screenNode);
      }
      fitScreen();
      if (writableRef.current) xterm.focus();
    };
    void open();

    return () => {
      generationRef.current += 1;
      destroyedRef.current = true;
      loadPromiseRef.current = null;
      pendingCallsRef.current.length = 0;
      if (screen) {
        for (const type of INPUT_GESTURES)
          screen.removeEventListener(type, handleGesture, { capture: true });
      }
      resizeObserverRef.current?.disconnect();
      resizeObserverRef.current = undefined;
      imeObserverRef.current?.dispose();
      imeObserverRef.current = undefined;
      inputSubscriptionRef.current?.dispose();
      inputSubscriptionRef.current = undefined;
      cursorObserverRef.current?.dispose();
      cursorObserverRef.current = undefined;
      paletteRef.current?.dispose();
      paletteRef.current = undefined;
      terminalRef.current?.dispose();
      terminalRef.current = undefined;
      fitRef.current = undefined;
    };
  }, [
    emitData,
    fitScreen,
    flushPendingCalls,
    handleGesture,
    loadXterm,
    resolvedLabel,
    setUnavailable,
  ]);

  useEffect(() => {
    applyWritable(writable);
  }, [applyWritable, writable]);

  useEffect(() => {
    applyInputs(
      { fontFamily, fontSize, scrollback, ariaLabel, locale },
      maxCols,
      maxRows
    );
  }, [
    applyInputs,
    ariaLabel,
    fontFamily,
    fontSize,
    locale,
    maxCols,
    maxRows,
    scrollback,
    translate,
  ]);

  useEffect(() => {
    refreshPalette();
  }, [enableDarkMode, isDarkMode, refreshPalette]);

  useImperativeHandle(
    ref,
    () => ({
      get unavailable() {
        return unavailableRef.current;
      },
      write,
      reset,
    }),
    [reset, write]
  );

  const elementClass = [
    resolvedTheme.root,
    className,
    isDarkMode ? ReactEngineKeys.DARK_PALETTE_CLASS : "",
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  return (
    <div
      className={elementClass}
      data-terminal-emulator
      data-uid={resolvedUid}
    >
      <div
        ref={screenRef}
        className={resolvedTheme.screen}
        data-terminal-emulator-screen
      />
      {unavailable ? (
        <p
          className={resolvedTheme.unavailable}
          role="status"
          data-terminal-emulator-unavailable
        >
          {translate("agent.terminal.emulator.unavailable")}
        </p>
      ) : null}
    </div>
  );
}

function normalizeScrollback(value: number): number {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.max(0, Math.floor(value))
    : 0;
}

function normalizeLimit(value: number | undefined): number | undefined {
  return typeof value === "number" && Number.isFinite(value) && value > 0
    ? Math.floor(value)
    : undefined;
}

function parseFontSize(value: string): number {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_FONT_SIZE;
}
