/**
 * @module tests/unit/components/terminal-emulator.spec
 * @description Component contract for the R32 terminal emulator: lazy xterm loader boundary,
 * reference options, keyboard exit, writable gating, input updates, buffered write/reset,
 * destroy, data/resize heuristics, fit clamping, unavailable fallback, handle, dark palette,
 * StrictMode/SSR and theme slots.
 */
import React from "react";
import fs from "node:fs";
import path from "node:path";
import { act, render, waitFor } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { RgxMediaService } from "../../../src/lib/services/RgxMediaService";
import { RgxStorage } from "../../../src/lib/storage/RgxStorage";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import enCatalog from "../../../src/lib/i18n/data/en.json";
import ptCatalog from "../../../src/lib/i18n/data/pt.json";
import {
  DecafTerminalEmulator,
  type DecafTerminalEmulatorHandle,
  type DecafTerminalEmulatorProps,
} from "../../../src/terminal/components/terminal-emulator/DecafTerminalEmulator";
import {
  TERMINAL_FONT_STACK,
  terminalEmulatorTheme,
  type ITerminalEmulatorTheme,
} from "../../../src/terminal/components/terminal-emulator/theme";
import type {
  TerminalEmulatorDataEvent,
  TerminalEmulatorResizeEvent,
} from "../../../src/terminal/types";
import {
  FitAddon,
  Terminal,
  xtermLoaderState,
} from "../terminal/xterm.stub";

jest.mock(
  "../../../src/terminal/components/terminal-emulator/terminal-xterm-loader",
  () => require("../terminal/xterm.stub")
);

const originalCache = I18nLoader.cache;
const originalResizeObserver = (globalThis as { ResizeObserver?: unknown })
  .ResizeObserver;
const en = enCatalog as unknown as {
  agent: { terminal: { emulator: Record<string, string> } };
};

class FakeResizeObserver {
  static instances: FakeResizeObserver[] = [];
  disconnected = false;

  constructor(private readonly callback: ResizeObserverCallback) {
    FakeResizeObserver.instances.push(this);
  }

  observe(): void {
    // jsdom has no layout; the spec triggers fits explicitly
  }

  unobserve(): void {
    // nothing to release
  }

  disconnect(): void {
    this.disconnected = true;
  }

  trigger(): void {
    this.callback([], this as unknown as ResizeObserver);
  }
}

function memoryDriver(entries: Map<string, string>) {
  return {
    get: async (key: string) => entries.get(key) ?? null,
    set: async (key: string, value: string) => {
      entries.set(key, value);
    },
    remove: async (key: string) => {
      entries.delete(key);
    },
    clear: async () => {
      entries.clear();
    },
  };
}

function screenOf(container: HTMLElement): HTMLElement {
  return container.querySelector(
    "[data-terminal-emulator-screen]"
  ) as HTMLElement;
}

function root(container: HTMLElement): HTMLElement {
  return container.querySelector("[data-terminal-emulator]") as HTMLElement;
}

function expectSlotRendered(container: HTMLElement, classes: string): void {
  const tokens = classes.split(/\s+/).filter(Boolean);
  const rendered = Array.from(
    container.querySelectorAll<HTMLElement>("*")
  ).find((candidate) =>
    tokens.every((token) => candidate.classList.contains(token))
  );
  if (!rendered) {
    throw new Error(`theme slot classes not rendered: ${classes}`);
  }
}

function setScreenSize(screen: HTMLElement, width: number, height: number): void {
  Object.defineProperty(screen, "clientWidth", {
    value: width,
    configurable: true,
  });
  Object.defineProperty(screen, "clientHeight", {
    value: height,
    configurable: true,
  });
}

function renderEmulator(
  props: DecafTerminalEmulatorProps = {},
  options: { currentLang?: string; media?: RgxMediaService } = {}
) {
  const translate = new RgxTranslateService(options.currentLang ?? "en", "en");
  const ref = React.createRef<DecafTerminalEmulatorHandle>();
  let current: DecafTerminalEmulatorProps = { ...props };
  const wrap = (next: DecafTerminalEmulatorProps) => (
    <RgxServicesProvider
      translateService={translate}
      mediaService={options.media}
    >
      <DecafTerminalEmulator ref={ref} {...next} />
    </RgxServicesProvider>
  );
  const result = render(wrap(current));
  const rerender = (next: DecafTerminalEmulatorProps = {}) => {
    current = { ...current, ...next };
    result.rerender(wrap(current));
  };
  return { ...result, rerender, translate, ref };
}

async function mountReady(
  props: DecafTerminalEmulatorProps = {},
  options: { currentLang?: string; media?: RgxMediaService } = {}
) {
  const view = renderEmulator(props, options);
  await waitFor(() => {
    expect(Terminal.instances.length).toBe(1);
    expect(Terminal.instances[0].openedWith).not.toBeNull();
  });
  return {
    ...view,
    terminal: Terminal.instances[0],
    fit: FitAddon.instances[0],
    screen: screenOf(view.container),
  };
}

describe("DecafTerminalEmulator", () => {
  beforeEach(() => {
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      en: JSON.parse(JSON.stringify(enCatalog)),
      pt: JSON.parse(JSON.stringify(ptCatalog)),
    };
    Terminal.instances = [];
    FitAddon.instances = [];
    FakeResizeObserver.instances = [];
    xtermLoaderState.fail = false;
    xtermLoaderState.calls = 0;
    Object.defineProperty(globalThis, "ResizeObserver", {
      configurable: true,
      writable: true,
      value: FakeResizeObserver,
    });
  });

  afterEach(() => {
    if (originalResizeObserver === undefined) {
      delete (globalThis as { ResizeObserver?: unknown }).ResizeObserver;
    } else {
      Object.defineProperty(globalThis, "ResizeObserver", {
        configurable: true,
        writable: true,
        value: originalResizeObserver,
      });
    }
    I18nLoader.cache = originalCache;
  });

  it("accepts the reference props defaults and emits data and resize plus node events", async () => {
    const node = { emit: jest.fn() };
    const onData = jest.fn();
    const onResize = jest.fn();
    const view = await mountReady({
      node: node as never,
      onData,
      onResize,
    });
    const handle = view.ref.current;
    expect(handle).not.toBeNull();
    expect(handle?.unavailable).toBe(false);
    expect(typeof handle?.write).toBe("function");
    expect(typeof handle?.reset).toBe("function");
    expect(root(view.container).getAttribute("data-uid")).toMatch(
      /^[a-zA-Z0-9_-]+$/
    );
    expect(view.terminal.options.minimumContrastRatio).toBe(4.5);
    expect(view.terminal.options.cursorBlink).toBe(true);
    expect(view.terminal.options.scrollback).toBe(1000);
    expect(view.terminal.options.disableStdin).toBe(false);
    expect(view.terminal.options.fontFamily).toBe(TERMINAL_FONT_STACK);
    expect(view.terminal.focused).toBe(1);
    expect(view.terminal.textarea?.getAttribute("aria-label")).toBe(
      "Terminal"
    );

    view.terminal.emitData("ls\r");
    expect(onData).toHaveBeenLastCalledWith({ data: "ls\r", typed: false });
    expect(node.emit).toHaveBeenCalledWith("dataEvent", {
      data: "ls\r",
      typed: false,
    });

    setScreenSize(view.screen, 800, 400);
    view.fit.dimensions = { cols: 100, rows: 30 };
    act(() => {
      FakeResizeObserver.instances[0].trigger();
    });
    expect(onResize).toHaveBeenCalledWith({ cols: 100, rows: 30 });
    expect(node.emit).toHaveBeenCalledWith("resizeEvent", {
      cols: 100,
      rows: 30,
    });
  });

  it("renders every emulator theme slot and overrides every slot", async () => {
    const ready = await mountReady();
    expectSlotRendered(ready.container, terminalEmulatorTheme.root);
    expectSlotRendered(ready.container, terminalEmulatorTheme.screen);
    expect(["root", "screen", "unavailable"].sort()).toEqual(
      Object.keys(terminalEmulatorTheme).sort()
    );
    expect(root(ready.container)).not.toBeNull();
    expect(screenOf(ready.container)).not.toBeNull();
    expectThemeOverrideRendered<ITerminalEmulatorTheme>({
      theme: terminalEmulatorTheme,
      rerender: (theme) => ready.rerender({ theme }),
      container: ready.container,
    });
    ready.unmount();

    Terminal.instances = [];
    FitAddon.instances = [];
    FakeResizeObserver.instances = [];
    xtermLoaderState.fail = true;
    const failure = renderEmulator();
    await waitFor(() => expect(failure.ref.current?.unavailable).toBe(true));
    expectSlotRendered(failure.container, terminalEmulatorTheme.unavailable);
    expectThemeOverrideRendered<ITerminalEmulatorTheme>({
      theme: terminalEmulatorTheme,
      rerender: (theme) => failure.rerender({ theme }),
      container: failure.container,
    });
  });

  it("loads xterm lazily and opens it on the screen node with the reference options", async () => {
    const { terminal, fit, screen, container } = await mountReady();
    expect(xtermLoaderState.calls).toBe(1);
    expect(terminal.openedWith).toBe(screen);
    expect(terminal.addons).toEqual([fit]);
    expect(terminal.options.minimumContrastRatio).toBe(4.5);
    expect(terminal.options.cursorBlink).toBe(true);
    expect(terminal.options.scrollback).toBe(1000);
    expect(terminal.options.disableStdin).toBe(false);
    expect(terminal.options.fontFamily).toBe(TERMINAL_FONT_STACK);
    expect(terminal.options.fontSize).toBeGreaterThan(0);
    expect(terminal.focused).toBe(1);
    expect(terminal.textarea?.getAttribute("aria-label")).toBe("Terminal");
    expect(root(container)).not.toBeNull();
  });

  it("releases Tab and Shift+Tab to the browser and keeps other keys for xterm", async () => {
    const { terminal } = await mountReady();
    expect(terminal.keyHandler).not.toBeNull();
    expect(
      terminal.keyHandler?.(new KeyboardEvent("keydown", { key: "Tab" }))
    ).toBe(false);
    expect(
      terminal.keyHandler?.(
        new KeyboardEvent("keydown", { key: "Tab", shiftKey: true })
      )
    ).toBe(false);
    expect(
      terminal.keyHandler?.(new KeyboardEvent("keydown", { key: "a" }))
    ).toBe(true);
    expect(
      terminal.keyHandler?.(new KeyboardEvent("keydown", { key: "Escape" }))
    ).toBe(true);
  });

  it("applies font scrollback accessible name and locale inputs and clamps negative scrollback", async () => {
    const { rerender, terminal, translate } = await mountReady({
      fontFamily: "Fira Code",
      fontSize: 15,
      scrollback: -5,
      ariaLabel: "Build shell",
    });
    expect(terminal.options.fontFamily).toBe("Fira Code");
    expect(terminal.options.fontSize).toBe(15);
    expect(terminal.options.scrollback).toBe(0);
    expect(terminal.textarea?.getAttribute("aria-label")).toBe("Build shell");

    rerender({ ariaLabel: "", fontFamily: "" });
    expect(terminal.textarea?.getAttribute("aria-label")).toBe("Terminal");
    expect(terminal.options.fontFamily).toBe(TERMINAL_FONT_STACK);

    rerender({ fontSize: 18, scrollback: 200 });
    expect(terminal.options.fontSize).toBe(18);
    expect(terminal.options.scrollback).toBe(200);

    (
      I18nLoader.cache.pt as unknown as {
        agent: { terminal: { emulator: { label: string } } };
      }
    ).agent.terminal.emulator.label = "Terminal PT";
    act(() => {
      translate.use("pt");
    });
    await waitFor(() =>
      expect(terminal.textarea?.getAttribute("aria-label")).toBe(
        "Terminal PT"
      )
    );

    rerender({ scrollback: -10 });
    expect(terminal.options.scrollback).toBe(0);
    expect(terminal.options.fontSize).toBe(18);
  });

  it("disables stdin and skips focus when writable is false and re-enables it when true", async () => {
    const { rerender, terminal } = await mountReady({ writable: false });
    expect(terminal.options.disableStdin).toBe(true);
    expect(terminal.focused).toBe(0);
    rerender({ writable: true });
    expect(terminal.options.disableStdin).toBe(false);
  });

  it("writes streamed output once open and buffers write and reset calls in call order", async () => {
    const ready = await mountReady();
    ready.ref.current?.write("hello");
    expect(ready.terminal.writes).toEqual(["hello"]);
    ready.unmount();

    Terminal.instances = [];
    FitAddon.instances = [];
    FakeResizeObserver.instances = [];
    const view = renderEmulator();
    expect(Terminal.instances.length).toBe(0);
    const handle = view.ref.current!;

    handle.write("first");
    handle.reset({ screen: "snapshot-screen", cols: 100, rows: 30 });
    handle.write("second");

    await waitFor(() => {
      expect(Terminal.instances.length).toBe(1);
      expect(Terminal.instances[0].openedWith).not.toBeNull();
    });
    expect(Terminal.instances[0].calls).toEqual([
      { type: "write", data: "first" },
      { type: "reset" },
      { type: "resize", cols: 100, rows: 30 },
      { type: "write", data: "snapshot-screen" },
      { type: "write", data: "second" },
    ]);
  });

  it("resets the screen and restores the snapshot size and screen when given", async () => {
    const { ref, terminal } = await mountReady();
    terminal.calls.length = 0;

    ref.current?.reset({ screen: "restored", cols: 90, rows: 25 });
    expect(terminal.calls).toEqual([
      { type: "reset" },
      { type: "resize", cols: 90, rows: 25 },
      { type: "write", data: "restored" },
    ]);

    terminal.calls.length = 0;
    ref.current?.reset();
    expect(terminal.calls).toEqual([{ type: "reset" }]);
  });

  it("disposes on unmount and ignores calls after destroy", async () => {
    const { unmount, ref, terminal } = await mountReady();
    const handle = ref.current!;
    unmount();
    expect(terminal.disposed).toBe(true);
    expect(FakeResizeObserver.instances[0]?.disconnected).toBe(true);
    expect(() => {
      handle.write("late");
      handle.reset({ screen: "late", cols: 80, rows: 24 });
    }).not.toThrow();
    expect(terminal.writes).toEqual([]);
    expect(terminal.calls).toEqual([]);
  });

  it("emits dataEvent with the 250 ms typed heuristic and filters focus reports", async () => {
    const node = { emit: jest.fn() };
    const events: TerminalEmulatorDataEvent[] = [];
    const { terminal, screen } = await mountReady({
      node: node as never,
      onData: (event) => events.push(event),
    });
    const now = jest.spyOn(performance, "now").mockReturnValue(1000);

    terminal.emitData("ls\r");
    expect(events.at(-1)).toEqual({ data: "ls\r", typed: false });

    now.mockReturnValue(1100);
    screen.dispatchEvent(new KeyboardEvent("keydown"));
    now.mockReturnValue(1150);
    terminal.emitData("a");
    expect(events.at(-1)).toEqual({ data: "a", typed: true });

    now.mockReturnValue(1200);
    terminal.emitData("\x1b[I");
    expect(events.at(-1)).toEqual({ data: "\x1b[I", typed: false });

    now.mockReturnValue(1400);
    terminal.emitData("b");
    expect(events.at(-1)).toEqual({ data: "b", typed: false });
    expect(node.emit).toHaveBeenLastCalledWith("dataEvent", {
      data: "b",
      typed: false,
    });
    now.mockRestore();
  });

  it("emits resizeEvent clamped to the limits deduplicated and ignores grids below the minimum", async () => {
    const events: TerminalEmulatorResizeEvent[] = [];
    const { terminal, fit, screen } = await mountReady({
      maxCols: 140,
      maxRows: 40,
      onResize: (event) => events.push(event),
    });
    setScreenSize(screen, 800, 400);

    fit.dimensions = { cols: 160, rows: 50 };
    act(() => FakeResizeObserver.instances[0].trigger());
    expect(events).toEqual([{ cols: 140, rows: 40 }]);
    expect(terminal.calls.at(-1)).toEqual({
      type: "resize",
      cols: 140,
      rows: 40,
    });

    act(() => FakeResizeObserver.instances[0].trigger());
    expect(events).toEqual([{ cols: 140, rows: 40 }]);

    fit.dimensions = { cols: 100, rows: 30 };
    act(() => FakeResizeObserver.instances[0].trigger());
    expect(events).toEqual([
      { cols: 140, rows: 40 },
      { cols: 100, rows: 30 },
    ]);

    fit.dimensions = { cols: 1, rows: 0 };
    act(() => FakeResizeObserver.instances[0].trigger());
    expect(events).toHaveLength(2);
  });

  it("fits the grid and emits resizeEvent in read-only mode", async () => {
    const events: TerminalEmulatorResizeEvent[] = [];
    const { rerender, terminal, fit, screen } = await mountReady({
      writable: false,
      onResize: (event) => events.push(event),
    });
    setScreenSize(screen, 768, 288);

    fit.dimensions = { cols: 120, rows: 32 };
    act(() => FakeResizeObserver.instances[0].trigger());
    expect(terminal.options.disableStdin).toBe(true);
    expect(terminal.focused).toBe(0);
    expect(events).toEqual([{ cols: 120, rows: 32 }]);
    expect(terminal.calls.at(-1)).toEqual({
      type: "resize",
      cols: 120,
      rows: 32,
    });

    rerender({ writable: true });
    fit.dimensions = { cols: 100, rows: 28 };
    act(() => FakeResizeObserver.instances[0].trigger());
    rerender({ writable: false });
    fit.dimensions = { cols: 90, rows: 26 };
    act(() => FakeResizeObserver.instances[0].trigger());
    expect(events).toEqual([
      { cols: 120, rows: 32 },
      { cols: 100, rows: 28 },
      { cols: 90, rows: 26 },
    ]);
  });

  it("stays inert with the translated unavailable status when the xterm import fails", async () => {
    xtermLoaderState.fail = true;
    const view = renderEmulator();
    const handle = view.ref.current!;
    handle.write("buffered then dropped");
    await waitFor(() => expect(handle.unavailable).toBe(true));

    expect(xtermLoaderState.calls).toBe(1);
    const message = view.container.querySelector(
      "[data-terminal-emulator-unavailable]"
    );
    expect(message?.getAttribute("role")).toBe("status");
    expect(message?.textContent).toContain(
      en.agent.terminal.emulator.unavailable
    );
    expect(
      view.container.querySelector(".xterm-helper-textarea")
    ).toBeNull();
    expect(Terminal.instances).toHaveLength(0);
    expectSlotRendered(view.container, terminalEmulatorTheme.unavailable);
    expect(() => {
      handle.write("ignored");
      handle.reset({ screen: "ignored", cols: 80, rows: 24 });
    }).not.toThrow();
  });

  it("exposes the write and reset handle and toggles the dark palette class through the media service", async () => {
    await RgxStorage.initialize({ driver: memoryDriver(new Map()) });
    const media = new RgxMediaService();
    await media.initTheme();
    try {
      const view = renderEmulator({}, { media });
      await waitFor(() => expect(Terminal.instances.length).toBe(1));
      const terminal = Terminal.instances[0];
      const handle = view.ref.current!;
      expect(handle.unavailable).toBe(false);
      handle.write("stream");
      expect(terminal.writes).toEqual(["stream"]);
      terminal.calls.length = 0;
      handle.reset();
      expect(terminal.calls).toEqual([{ type: "reset" }]);

      const screen = screenOf(view.container);
      screen.style.backgroundColor = "rgb(10, 20, 30)";
      screen.style.color = "rgb(250, 250, 250)";
      expect(
        root(view.container).classList.contains("dcf-palette-dark")
      ).toBe(false);

      await act(async () => {
        await media.setColorScheme("dark");
      });
      expect(
        root(view.container).classList.contains("dcf-palette-dark")
      ).toBe(true);
      expect(terminal.options.theme?.background).toBe("rgb(10, 20, 30)");

      view.rerender({ enableDarkMode: false });
      expect(
        root(view.container).classList.contains("dcf-palette-dark")
      ).toBe(false);
    } finally {
      await act(async () => {
        await media.setColorScheme("light");
      });
      media.dispose();
    }
  });

  it("joins the root classes with className sets a stable uid renders under StrictMode and SSR and never uses forwardRef", async () => {
    const source = fs.readFileSync(
      path.resolve(
        __dirname,
        "../../../src/terminal/components/terminal-emulator/DecafTerminalEmulator.tsx"
      ),
      "utf8"
    );
    expect(/\bforwardRef\b/.test(source)).toBe(false);
    expect(source).not.toContain("dangerouslySetInnerHTML");
    expect(source).not.toContain("innerHTML");

    const view = await mountReady({ className: "caller-class" });
    const firstUid = root(view.container).getAttribute("data-uid");
    expect(firstUid).toBeTruthy();
    expect(firstUid).toMatch(/^[a-zA-Z0-9_-]+$/);
    for (const token of terminalEmulatorTheme.root.split(" ")) {
      expect(root(view.container).classList.contains(token)).toBe(true);
    }
    expect(root(view.container).classList.contains("caller-class")).toBe(
      true
    );
    view.rerender({ fontFamily: "Fira Code" });
    expect(root(view.container).getAttribute("data-uid")).toBe(firstUid);
    view.rerender({ uid: "fixed-uid" });
    expect(root(view.container).getAttribute("data-uid")).toBe("fixed-uid");
    view.unmount();

    Terminal.instances = [];
    FitAddon.instances = [];
    FakeResizeObserver.instances = [];
    const strictRef = React.createRef<DecafTerminalEmulatorHandle>();
    const strict = render(
      <React.StrictMode>
        <RgxServicesProvider translateService={new RgxTranslateService("en", "en")}>
          <DecafTerminalEmulator ref={strictRef} uid="strict-uid" />
        </RgxServicesProvider>
      </React.StrictMode>
    );
    await waitFor(() => {
      expect(Terminal.instances.length).toBe(1);
      expect(Terminal.instances[0].openedWith).not.toBeNull();
    });
    expect(root(strict.container).getAttribute("data-uid")).toBe(
      "strict-uid"
    );
    strict.unmount();
    expect(Terminal.instances[0].disposed).toBe(true);

    const win = (globalThis as unknown as { window?: unknown }).window;
    delete (globalThis as unknown as { window?: unknown }).window;
    try {
      const html = renderToStaticMarkup(
        <DecafTerminalEmulator uid="server-uid" className="server-class" />
      );
      expect(html).toContain('data-terminal-emulator="true"');
      expect(html).toContain('data-terminal-emulator-screen="true"');
      expect(html).toContain('data-uid="server-uid"');
      expect(html).toContain("server-class");
      expect(html).not.toContain("xterm-helper-textarea");
    } finally {
      (globalThis as unknown as { window?: unknown }).window = win;
    }
  });
});
