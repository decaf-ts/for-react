/**
 * @module tests/unit/terminal-emulator-helpers.spec
 * @description Helper contract for the R32 terminal emulator: `TerminalTheme`,
 * `observeTerminalCursor` and `observeImeCommits` ported from the dsh reference.
 */
import type { Terminal as XtermTerminal } from "@xterm/xterm";
import { observeTerminalCursor } from "../../src/terminal/components/terminal-emulator/terminal-cursor";
import { observeImeCommits } from "../../src/terminal/components/terminal-emulator/terminal-ime";
import { TerminalTheme } from "../../src/terminal/components/terminal-emulator/terminal-theme";
import { Terminal } from "./terminal/xterm.stub";

function asXterm(terminal: Terminal): XtermTerminal {
  return terminal as unknown as XtermTerminal;
}

function compositionKey(): KeyboardEvent {
  const event = new KeyboardEvent("keydown");
  Object.defineProperty(event, "keyCode", { value: 229 });
  return event;
}

describe("terminal emulator helpers", () => {
  it("applies base defaults and layers OSC 4/10/12 overrides without dropping application entries", () => {
    const terminal = new Terminal();
    const palette = new TerminalTheme(asXterm(terminal));
    palette.update("rgb(1, 2, 3)", "rgb(250, 250, 250)");
    expect(terminal.options.theme).toMatchObject({
      background: "rgb(1, 2, 3)",
      foreground: "rgb(250, 250, 250)",
      cursor: "rgb(250, 250, 250)",
      cursorAccent: "rgb(1, 2, 3)",
      selectionBackground: "rgb(250, 250, 250)",
      selectionForeground: "rgb(1, 2, 3)",
      selectionInactiveBackground: "rgb(250, 250, 250)",
    });

    terminal.triggerOsc(4, "1;rgb:ff/00/00;200;#102030");
    terminal.triggerOsc(104, "250");
    expect(terminal.options.theme?.red).toBe("#ff0000");
    expect(terminal.options.theme?.extendedAnsi?.[200 - 16]).toBe("#102030");
    expect(terminal.options.theme?.background).toBe("rgb(1, 2, 3)");

    terminal.triggerOsc(12, "rgb:00/80/ff");
    terminal.triggerOsc(111, "");
    expect(terminal.options.theme?.cursor).toBe("#0080ff");
    expect(palette.cursor).toBe("#0080ff");

    terminal.triggerOsc(104, "");
    expect(terminal.options.theme?.red).toBeUndefined();
    terminal.triggerOsc(112, "");
    expect(palette.cursor).toBe("rgb(250, 250, 250)");
    palette.dispose();
  });

  it("writes contrast-aware cursor custom properties on render and restores the cursor class", () => {
    const terminal = new Terminal();
    const node = document.createElement("div");
    const scrollable = document.createElement("div");
    scrollable.className = "xterm-scrollable-element";
    scrollable.style.backgroundColor = "rgb(0, 0, 0)";
    const cursor = document.createElement("span");
    cursor.className = "xterm-cursor";
    cursor.style.color = "rgb(255, 255, 255)";
    cursor.style.backgroundColor = "rgb(0, 0, 0)";
    node.append(scrollable, cursor);
    document.body.appendChild(node);

    const disposable = observeTerminalCursor(
      asXterm(terminal),
      node,
      () => "rgb(255, 255, 0)"
    );
    terminal.emitRender();
    expect(cursor.classList.contains("xterm-cursor")).toBe(true);
    expect(node.style.getPropertyValue("--terminal-cursor")).toBe(
      "rgb(255, 255, 0)"
    );
    expect(node.style.getPropertyValue("--terminal-cursor-accent")).toBe(
      "#000000"
    );
    expect(
      node.style.getPropertyValue("--terminal-cursor-cell-background")
    ).toBe("rgb(0, 0, 0)");
    expect(
      node.style.getPropertyValue("--terminal-cursor-cell-foreground")
    ).toBe("rgb(255, 255, 255)");

    disposable.dispose();
    node.remove();
  });

  it("forwards an IME commit that the emulator did not send", () => {
    jest.useFakeTimers();
    try {
      const terminal = new Terminal();
      const container = document.createElement("div");
      const disposable = observeImeCommits(asXterm(terminal), container);

      container.dispatchEvent(compositionKey());
      container.dispatchEvent(
        new InputEvent("input", { data: "あ", inputType: "insertText" })
      );
      jest.runAllTimers();

      expect(terminal.inputs).toEqual([
        { text: "あ", wasUserInput: true },
      ]);
      disposable.dispose();
    } finally {
      jest.useRealTimers();
    }
  });

  it("ignores IME commits that do not follow a composition key and does not repeat delivered text", () => {
    jest.useFakeTimers();
    try {
      const ignored = new Terminal();
      const ignoredContainer = document.createElement("div");
      const ignoredDisposable = observeImeCommits(
        asXterm(ignored),
        ignoredContainer
      );

      ignoredContainer.dispatchEvent(
        new KeyboardEvent("keydown", { key: "a" })
      );
      ignoredContainer.dispatchEvent(
        new InputEvent("input", { data: "a", inputType: "insertText" })
      );
      jest.runAllTimers();
      expect(ignored.inputs).toEqual([]);
      ignoredDisposable.dispose();

      const delivered = new Terminal();
      const deliveredContainer = document.createElement("div");
      const deliveredDisposable = observeImeCommits(
        asXterm(delivered),
        deliveredContainer
      );

      deliveredContainer.dispatchEvent(compositionKey());
      deliveredContainer.dispatchEvent(
        new InputEvent("input", { data: "あ", inputType: "insertText" })
      );
      delivered.emitData("あ");
      jest.runAllTimers();

      expect(delivered.inputs).toEqual([]);
      deliveredDisposable.dispose();
    } finally {
      jest.useRealTimers();
    }
  });
});
