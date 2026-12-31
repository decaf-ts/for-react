/**
 * @module tests/unit/components/context-menu.spec
 * @description Contract tests for {@link DecafContextMenu}.
 * @summary Proves the area contract (right click inside vs outside, Shift+F10, ContextMenu key,
 * touch long press and its cancellation, nested areas, disabled, native opt-out), data rows that
 * change while open, submenus by pointer and keyboard, submenu placement under a transformed and
 * scaled ancestor, search, shortcut keys, the projected row template, focus return, window edges,
 * destroy cleanup, two menus on a page, the theme slot contract and override, registration and the
 * i18n keys.
 */
import React, { act, useState } from "react";
import { fireEvent, render, type RenderResult } from "@testing-library/react";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import {
  DecafContextMenu,
  contextMenuPoint,
  type DecafContextMenuProps,
} from "../../../src/lib/components/context-menu/DecafContextMenu";
import type {
  ContextMenuPlacement,
  IContextMenuItem,
  IContextMenuPoint,
  IContextMenuRowState,
} from "../../../src/lib/components/context-menu/theme";
import { contextMenuTheme } from "../../../src/lib/components/context-menu/theme";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import { RgxComponentRegistry } from "../../../src/lib/engine/ComponentRegistry";
import { RgxRenderingEngine } from "../../../src/lib/engine/RgxRenderingEngine";
import { registerDefaultComponents } from "../../../src/lib/components/register-defaults";

const originalCache = I18nLoader.cache;

const contextItems: IContextMenuItem[] = [
  { id: "open", label: "Open", literal: true, icon: "pin", key: "O" },
  {
    id: "with",
    label: "Open with",
    literal: true,
    key: "R",
    children: [
      {
        id: "code",
        label: "Code",
        literal: true,
        key: "C",
        action: { icon: "pin", label: "pin", pressed: false },
      },
      {
        id: "disabled-child",
        label: "Disabled",
        literal: true,
        key: "D",
        disabled: true,
      },
    ],
  },
  {
    id: "pinned",
    label: "Pinned",
    literal: true,
    icon: "pin",
    checked: true,
    key: "P",
  },
  {
    id: "radio",
    label: "Radio choice",
    literal: true,
    radio: true,
    checked: true,
  },
  {
    id: "danger",
    label: "Delete",
    literal: true,
    danger: true,
    separatorBefore: true,
  },
];

function pointerEvent(
  type: string,
  init: {
    pointerType?: string;
    clientX?: number;
    clientY?: number;
    relatedTarget?: EventTarget | null;
  } = {}
): Event {
  const PointerCtor = (
    globalThis as unknown as { PointerEvent?: typeof MouseEvent }
  ).PointerEvent ?? MouseEvent;
  const event = new PointerCtor(type, {
    bubbles: type !== "pointerenter",
    cancelable: true,
    clientX: init.clientX ?? 0,
    clientY: init.clientY ?? 0,
    relatedTarget: init.relatedTarget ?? null,
  });
  if (
    init.pointerType &&
    (event as unknown as { pointerType?: string }).pointerType !==
      init.pointerType
  ) {
    Object.defineProperty(event, "pointerType", {
      value: init.pointerType,
    });
  }
  return event;
}

function pointerOver(
  target: Element,
  pointerType = "mouse",
  relatedTarget: EventTarget | null = null
): void {
  act(() => {
    target.dispatchEvent(
      pointerEvent("pointerover", { pointerType, relatedTarget })
    );
  });
}

function pointerDown(
  target: Element,
  init: { pointerType?: string; clientX?: number; clientY?: number } = {}
): void {
  act(() => {
    target.dispatchEvent(pointerEvent("pointerdown", init));
  });
}

function contextmenu(target: Element, x = 40, y = 50): MouseEvent {
  const event = new MouseEvent("contextmenu", {
    bubbles: true,
    cancelable: true,
    clientX: x,
    clientY: y,
  });
  act(() => {
    target.dispatchEvent(event);
  });
  return event;
}

function keydown(target: Element, init: KeyboardEventInit): KeyboardEvent {
  const event = new KeyboardEvent("keydown", {
    bubbles: true,
    cancelable: true,
    ...init,
  });
  act(() => {
    target.dispatchEvent(event);
  });
  return event;
}

async function settle(): Promise<void> {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

interface IHostControls {
  readonly events: string[];
  setItems: (items: readonly IContextMenuItem[]) => void;
  setOpen: (open: boolean) => void;
  setPoint: (point: IContextMenuPoint | null) => void;
  setAnchor: (anchor: HTMLElement | null) => void;
  setPlacement: (placement: ContextMenuPlacement) => void;
  setBeside: (beside: boolean) => void;
  setSearchable: (searchable: boolean) => void;
  setDisabled: (disabled: boolean) => void;
  setLabel: (label: string) => void;
  setClassName: (className: string) => void;
  setTheme: (theme: DecafContextMenuProps["theme"]) => void;
}

function renderHost(
  initial: Partial<DecafContextMenuProps> = {}
): { view: RenderResult; controls: IHostControls; translate: RgxTranslateService } {
  const translate = new RgxTranslateService("en", "en");
  const events: string[] = [];
  const setters: Record<string, (value: unknown) => void> = {};
  const style = {
    display: "contents",
    minHeight: "200px",
    width: "320px",
    padding: "8px",
    border: "1px dashed #999",
  } as React.CSSProperties;

  function Host() {
    const [items, setItems] = useState<readonly IContextMenuItem[]>(
      initial.items ?? contextItems
    );
    const [open, setOpen] = useState(initial.open ?? false);
    const [point, setPoint] = useState<IContextMenuPoint | null>(
      initial.point ?? null
    );
    const [anchor, setAnchor] = useState<HTMLElement | null>(
      initial.anchor ?? null
    );
    const [placement, setPlacement] = useState<ContextMenuPlacement>(
      initial.placement ?? "bottom"
    );
    const [beside, setBeside] = useState(initial.beside ?? false);
    const [searchable, setSearchable] = useState(
      initial.searchable ?? false
    );
    const [disabled, setDisabled] = useState(initial.disabled ?? false);
    const [label, setLabel] = useState(initial.label ?? "ctx.label");
    const [className, setClassName] = useState(initial.className ?? "");
    const [theme, setTheme] = useState(initial.theme);
    Object.assign(setters, {
      items: setItems,
      open: setOpen,
      point: setPoint,
      anchor: setAnchor,
      placement: setPlacement,
      beside: setBeside,
      searchable: setSearchable,
      disabled: setDisabled,
      label: setLabel,
      className: setClassName,
      theme: setTheme,
    });
    return (
      <RgxServicesProvider translateService={translate}>
        <DecafContextMenu
          items={items}
          open={open}
          point={point}
          anchor={anchor}
          placement={placement}
          beside={beside}
          searchable={searchable}
          disabled={disabled}
          label={label}
          className={className}
          theme={theme}
          onSelect={(item) => events.push(`select:${item.id}`)}
          onAction={(item) => events.push(`action:${item.id}`)}
          onClose={() => {
            events.push("close");
            setOpen(false);
          }}
        >
          <div id="area" style={style}>
            <button id="area-button" type="button">
              Trigger
            </button>
            <span id="area-text">Right click here</span>
            <input id="area-field" type="text" aria-label="Field" />
            <div id="native" data-dcf-native-context-menu>
              native
            </div>
          </div>
        </DecafContextMenu>
      </RgxServicesProvider>
    );
  }

  const view = render(<Host />);
  const call = (key: string) => (value: unknown): void => {
    act(() => setters[key](value));
  };
  const controls: IHostControls = {
    events,
    setItems: call("items") as IHostControls["setItems"],
    setOpen: call("open") as IHostControls["setOpen"],
    setPoint: call("point") as IHostControls["setPoint"],
    setAnchor: call("anchor") as IHostControls["setAnchor"],
    setPlacement: call("placement") as IHostControls["setPlacement"],
    setBeside: call("beside") as IHostControls["setBeside"],
    setSearchable: call("searchable") as IHostControls["setSearchable"],
    setDisabled: call("disabled") as IHostControls["setDisabled"],
    setLabel: call("label") as IHostControls["setLabel"],
    setClassName: call("className") as IHostControls["setClassName"],
    setTheme: call("theme") as IHostControls["setTheme"],
  };
  return { view, controls, translate };
}

const row = (container: HTMLElement, id: string): HTMLElement | null =>
  container.querySelector(`[data-row="${id}"]`);

describe("DecafContextMenu", () => {
  beforeEach(() => {
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      en: {
        "ctx.label": "Menu",
        "ctx.one": "One",
        "ctx.two": "Two",
        "ctx.tree": "Tree",
        "component.context_menu.label": "Options",
        "component.context_menu.search": "Search options",
        "component.context_menu.empty": "No matches",
      },
    };
  });

  afterAll(() => {
    I18nLoader.cache = originalCache;
  });

  it("opens on a right click inside the area and leaves the browser menu outside it", () => {
    const { view } = renderHost();
    const inside = contextmenu(
      view.container.querySelector("#area-text") as Element,
      120,
      80
    );
    expect(inside.defaultPrevented).toBe(true);
    expect(row(view.container, "open")).not.toBeNull();
    expect(row(view.container, "danger")).not.toBeNull();
    expect(view.container.querySelector('[role="menu"]')).toBeTruthy();
    const outside = contextmenu(document.body, 300, 300);
    expect(outside.defaultPrevented).toBe(false);
  });

  it("opens on the right click of a form field and leaves the browser menu on the opt-out element", () => {
    const first = renderHost();
    const fieldEvent = contextmenu(
      first.view.container.querySelector("#area-field") as Element,
      10,
      10
    );
    expect(fieldEvent.defaultPrevented).toBe(true);
    expect(row(first.view.container, "open")).not.toBeNull();

    const second = renderHost();
    const nativeEvent = contextmenu(
      second.view.container.querySelector("#native") as Element,
      10,
      10
    );
    expect(nativeEvent.defaultPrevented).toBe(false);
    expect(row(second.view.container, "open")).toBeNull();
  });

  it("opens on Shift+F10 and the ContextMenu key and gives the focus back on Escape", async () => {
    const { view, controls } = renderHost();
    const button = view.container.querySelector("#area-button") as HTMLElement;
    button.focus();
    const f10 = keydown(button, { key: "F10", shiftKey: true });
    expect(f10.defaultPrevented).toBe(true);
    await settle();
    expect(row(view.container, "open")).not.toBeNull();
    expect(document.activeElement).toBe(row(view.container, "open"));

    await keydown(document.activeElement as HTMLElement, { key: "Escape" });
    await settle();
    expect(row(view.container, "open")).toBeNull();
    expect(controls.events).toEqual(["close"]);
    expect(document.activeElement).toBe(button);

    const menuKey = keydown(button, { key: "ContextMenu" });
    expect(menuKey.defaultPrevented).toBe(true);
    await settle();
    expect(row(view.container, "open")).not.toBeNull();
  });

  it("opens on a touch long press and cancels it when the finger lifts or moves early", () => {
    jest.useFakeTimers();
    try {
      const { view } = renderHost();
      const area = view.container.querySelector("#area-text") as HTMLElement;
      pointerDown(area, { pointerType: "touch", clientX: 30, clientY: 40 });
      act(() => {
        jest.advanceTimersByTime(499);
      });
      expect(row(view.container, "open")).toBeNull();
      act(() => {
        jest.advanceTimersByTime(1);
      });
      expect(row(view.container, "open")).not.toBeNull();
      act(() => {
        jest.advanceTimersByTime(1);
      });
      expect(document.activeElement).toBe(row(view.container, "open"));

      const second = renderHost();
      const secondArea = second.view.container.querySelector(
        "#area-text"
      ) as HTMLElement;
      pointerDown(secondArea, {
        pointerType: "touch",
        clientX: 30,
        clientY: 40,
      });
      act(() => {
        secondArea.dispatchEvent(
          pointerEvent("pointermove", {
            pointerType: "touch",
            clientX: 90,
            clientY: 90,
          })
        );
      });
      act(() => {
        jest.advanceTimersByTime(600);
      });
      expect(row(second.view.container, "open")).toBeNull();

      pointerDown(secondArea, {
        pointerType: "touch",
        clientX: 30,
        clientY: 40,
      });
      act(() => {
        jest.advanceTimersByTime(300);
      });
      act(() => {
        secondArea.dispatchEvent(
          pointerEvent("pointerup", { pointerType: "touch" })
        );
      });
      act(() => {
        jest.advanceTimersByTime(300);
      });
      expect(row(second.view.container, "open")).toBeNull();
    } finally {
      jest.useRealTimers();
    }
  });

  it("lets the innermost nested area win and keeps the browser menu when the inner menu is disabled", () => {
    const translate = new RgxTranslateService("en", "en");
    const picked: string[] = [];
    const outerItems: IContextMenuItem[] = [
      { id: "outer-one", label: "Outer one", literal: true },
    ];
    const innerItems: IContextMenuItem[] = [
      { id: "inner-one", label: "Inner one", literal: true },
    ];
    let setInnerDisabledExternal: (value: boolean) => void = () => undefined;
    function Nested() {
      const [innerDisabled, setInnerDisabled] = useState(false);
      setInnerDisabledExternal = setInnerDisabled;
      return (
        <RgxServicesProvider translateService={translate}>
          <DecafContextMenu
            items={outerItems}
            onSelect={(item) => picked.push(`outer:${item.id}`)}
          >
            <div id="outer-area">
              <span id="outer-text">outer</span>
              <DecafContextMenu
                items={innerItems}
                disabled={innerDisabled}
                onSelect={(item) => picked.push(`inner:${item.id}`)}
              >
                <div id="inner-area">
                  <span id="inner-text">inner</span>
                </div>
              </DecafContextMenu>
            </div>
          </DecafContextMenu>
        </RgxServicesProvider>
      );
    }
    const first = render(<Nested />);
    const inner = contextmenu(
      first.container.querySelector("#inner-text") as Element,
      20,
      30
    );
    expect(inner.defaultPrevented).toBe(true);
    expect(row(first.container, "inner-one")).not.toBeNull();
    expect(row(first.container, "outer-one")).toBeNull();
    first.unmount();

    const second = render(<Nested />);
    act(() => setInnerDisabledExternal(true));
    const event = contextmenu(
      second.container.querySelector("#inner-text") as Element,
      20,
      30
    );
    expect(event.defaultPrevented).toBe(false);
    expect(row(second.container, "inner-one")).toBeNull();
    expect(row(second.container, "outer-one")).toBeNull();
    const outerEvent = contextmenu(
      second.container.querySelector("#outer-text") as Element,
      20,
      30
    );
    expect(outerEvent.defaultPrevented).toBe(true);
    expect(row(second.container, "outer-one")).not.toBeNull();
  });

  it("leaves the browser menu alone when the menu is disabled", () => {
    const { view, controls } = renderHost({ disabled: true });
    const event = contextmenu(
      view.container.querySelector("#area-text") as Element,
      20,
      20
    );
    expect(event.defaultPrevented).toBe(false);
    const f10 = keydown(
      view.container.querySelector("#area-button") as Element,
      { key: "F10", shiftKey: true }
    );
    expect(f10.defaultPrevented).toBe(false);
    expect(controls.events).toEqual([]);
    expect(row(view.container, "open")).toBeNull();
  });

  it("re-renders rows that change while the menu is open", async () => {
    const { view, controls } = renderHost();
    contextmenu(view.container.querySelector("#area-text") as Element, 20, 20);
    await settle();
    expect(row(view.container, "extra")).toBeNull();
    await act(async () => {
      controls.setItems([
        ...contextItems,
        { id: "extra", label: "Extra", literal: true },
      ]);
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(row(view.container, "extra")).not.toBeNull();
    await act(async () => {
      controls.setItems([{ id: "only", label: "Only", literal: true }]);
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(row(view.container, "only")).not.toBeNull();
    expect(row(view.container, "open")).toBeNull();
  });

  it("opens a submenu by pointer and closes it after the hover leave delay, keeping the first box", async () => {
    const { view } = renderHost();
    contextmenu(view.container.querySelector("#area-text") as Element, 20, 20);
    await settle();
    const withRow = row(view.container, "with") as HTMLElement;
    pointerOver(withRow);
    await settle();
    expect(row(view.container, "code")).not.toBeNull();
    expect(row(view.container, "open")).not.toBeNull();
    expect(withRow.getAttribute("aria-expanded")).toBe("true");

    jest.useFakeTimers();
    try {
      pointerOver(row(view.container, "open") as HTMLElement);
      act(() => {
        jest.advanceTimersByTime(249);
      });
      expect(row(view.container, "code")).not.toBeNull();
      act(() => {
        jest.advanceTimersByTime(1);
      });
      expect(row(view.container, "code")).toBeNull();
      expect(row(view.container, "open")).not.toBeNull();
    } finally {
      jest.useRealTimers();
    }
  });

  it("opens a submenu by keyboard and keeps the first box open", async () => {
    const { view } = renderHost();
    contextmenu(view.container.querySelector("#area-text") as Element, 20, 20);
    await settle();
    expect(document.activeElement).toBe(row(view.container, "open"));
    keydown(document.activeElement as HTMLElement, { key: "ArrowDown" });
    expect(document.activeElement).toBe(row(view.container, "with"));
    keydown(document.activeElement as HTMLElement, { key: "ArrowRight" });
    await settle();
    expect(row(view.container, "open")).not.toBeNull();
    expect(row(view.container, "with")?.getAttribute("aria-expanded")).toBe(
      "true"
    );
    expect(document.activeElement).toBe(row(view.container, "code"));
    keydown(document.activeElement as HTMLElement, { key: "ArrowRight" });
    expect(document.activeElement).toBe(
      row(view.container, "code")?.parentElement?.querySelector(
        "[data-context-menu-action]"
      )
    );
    keydown(document.activeElement as HTMLElement, { key: "ArrowLeft" });
    expect(document.activeElement).toBe(row(view.container, "code"));
    keydown(document.activeElement as HTMLElement, { key: "ArrowLeft" });
    await settle();
    expect(row(view.container, "code")).toBeNull();
    expect(document.activeElement).toBe(row(view.container, "with"));
  });

  it("tells the row and the second action, and only a row closes the menu", async () => {
    const { view, controls } = renderHost();
    contextmenu(view.container.querySelector("#area-text") as Element, 20, 20);
    await settle();
    fireEvent.click(row(view.container, "with") as HTMLElement);
    await settle();
    fireEvent.click(
      view.container.querySelector(
        "[data-context-menu-action]"
      ) as HTMLElement
    );
    expect(row(view.container, "code")).not.toBeNull();
    fireEvent.click(row(view.container, "code") as HTMLElement);
    await settle();
    expect(controls.events).toEqual(["action:code", "close", "select:code"]);
    expect(row(view.container, "code")).toBeNull();
  });

  it("filters the same list, chooses by mouse and keys, says when empty and gives the focus back", async () => {
    const anchor = document.createElement("div");
    const trigger = anchor.appendChild(document.createElement("button"));
    document.body.appendChild(anchor);
    try {
      trigger.focus();
      const { view, controls } = renderHost({
        items: [
          { id: "one", label: "ctx.one", checked: true },
          { id: "two", label: "ctx.two" },
          { id: "tree", label: "ctx.tree" },
        ],
        anchor,
        searchable: true,
        open: true,
      });
      await settle();
      const field = (): HTMLInputElement =>
        view.container.querySelector(
          'input[role="combobox"]'
        ) as HTMLInputElement;
      expect(document.activeElement).toBe(field());
      expect(field().getAttribute("placeholder")).toBe("Menu");
      expect(
        view.container.querySelector('[role="dialog"]')
      ).toBeTruthy();

      fireEvent.change(field(), { target: { value: "TWO" } });
      await settle();
      expect(row(view.container, "one")).toBeNull();
      expect(row(view.container, "two")?.getAttribute("role")).toBe("option");
      expect(row(view.container, "two")?.getAttribute("aria-selected")).toBe(
        "false"
      );

      fireEvent.click(row(view.container, "two") as HTMLElement);
      await settle();
      expect(controls.events).toEqual(["close", "select:two"]);
      expect(document.activeElement).toBe(trigger);

      act(() => controls.setOpen(true));
      await settle();
      const current = field();
      fireEvent.change(current, { target: { value: "t" } });
      await settle();
      expect(field().getAttribute("aria-activedescendant")).toBe(
        row(view.container, "two")?.id
      );
      keydown(field(), { key: "ArrowDown" });
      await settle();
      expect(field().getAttribute("aria-activedescendant")).toBe(
        row(view.container, "tree")?.id
      );
      for (const token of contextMenuTheme.active
        .split(/\s+/)
        .filter(Boolean)) {
        expect([token, row(view.container, "tree")?.classList.contains(token)]).toEqual([
          token,
          true,
        ]);
      }
      keydown(field(), { key: "Enter" });
      await settle();
      expect(controls.events).toEqual([
        "close",
        "select:two",
        "close",
        "select:tree",
      ]);
      expect(document.activeElement).toBe(trigger);

      act(() => controls.setOpen(true));
      await settle();
      const empty = field();
      fireEvent.change(empty, { target: { value: "zzz" } });
      await settle();
      expect(
        view.container.querySelector('p[role="status"]')?.textContent
      ).toContain("No matches");
      const escape = keydown(field(), { key: "Escape" });
      expect(escape.defaultPrevented).toBe(true);
      await settle();
      expect(document.activeElement).toBe(trigger);
    } finally {
      anchor.remove();
    }
  });

  it("draws the shortcut key, says it with aria-keyshortcuts and runs the row of its level in small letters", async () => {
    const { view, controls } = renderHost();
    contextmenu(view.container.querySelector("#area-text") as Element, 20, 20);
    await settle();
    const withRow = row(view.container, "with") as HTMLElement;
    expect(withRow.getAttribute("aria-keyshortcuts")).toBe("R");
    const keySpan = Array.from(
      withRow.querySelectorAll(":scope > span")
    ).find((span) => span.textContent?.trim() === "R") as HTMLElement;
    expect(keySpan).toBeTruthy();
    expect(keySpan.getAttribute("aria-hidden")).toBe("true");
    for (const token of contextMenuTheme.key.split(/\s+/).filter(Boolean)) {
      expect([token, keySpan.classList.contains(token)]).toEqual([
        token,
        true,
      ]);
    }
    expect(row(view.container, "pinned")?.getAttribute("role")).toBe(
      "menuitemcheckbox"
    );
    expect(row(view.container, "radio")?.getAttribute("role")).toBe(
      "menuitemradio"
    );
    expect(row(view.container, "radio")?.getAttribute("aria-checked")).toBe(
      "true"
    );

    (row(view.container, "open") as HTMLElement).focus();
    keydown(row(view.container, "open") as HTMLElement, { key: "o" });
    await settle();
    expect(controls.events).toEqual(["close", "select:open"]);

    act(() => controls.setOpen(true));
    contextmenu(view.container.querySelector("#area-text") as Element, 20, 20);
    await settle();
    (row(view.container, "with") as HTMLElement).focus();
    keydown(row(view.container, "with") as HTMLElement, { key: "r" });
    await settle();
    expect(row(view.container, "with")?.getAttribute("aria-expanded")).toBe(
      "true"
    );
    expect(document.activeElement).toBe(row(view.container, "code"));

    keydown(row(view.container, "code") as HTMLElement, { key: "o" });
    expect(controls.events).toEqual(["close", "select:open"]);
    expect(row(view.container, "code")).not.toBeNull();

    keydown(row(view.container, "code") as HTMLElement, { key: "d" });
    expect(controls.events).toEqual(["close", "select:open"]);
    expect(row(view.container, "code")).not.toBeNull();

    keydown(row(view.container, "code") as HTMLElement, { key: "C" });
    await settle();
    expect(controls.events).toEqual([
      "close",
      "select:open",
      "close",
      "select:code",
    ]);
  });

  it("leaves the letter alone with Ctrl, Alt or Meta and in a searchable menu", async () => {
    const { view, controls } = renderHost();
    contextmenu(view.container.querySelector("#area-text") as Element, 20, 20);
    await settle();
    (row(view.container, "open") as HTMLElement).focus();
    for (const modifier of ["ctrlKey", "altKey", "metaKey"]) {
      keydown(row(view.container, "open") as HTMLElement, {
        key: "o",
        [modifier]: true,
      });
    }
    expect(controls.events).toEqual([]);

    const second = renderHost({ searchable: true });
    contextmenu(
      second.view.container.querySelector("#area-text") as Element,
      20,
      20
    );
    await settle();
    const field = second.view.container.querySelector(
      'input[role="combobox"]'
    ) as HTMLInputElement;
    expect(document.activeElement).toBe(field);
    const press = keydown(field, { key: "o" });
    expect(press.defaultPrevented).toBe(false);
    expect(second.controls.events).toEqual([]);
    expect(row(second.view.container, "open")).not.toBeNull();
  });

  it("draws the projected row template and keeps the roles, the shortcuts and the keyboard", async () => {
    const translate = new RgxTranslateService("en", "en");
    const picked: string[] = [];
    function ProjectedRow() {
      return (
        <RgxServicesProvider translateService={translate}>
          <DecafContextMenu
            items={contextItems}
            onSelect={(item) => picked.push(item.id)}
            rowTemplate={(item, state: IContextMenuRowState) => (
              <span
                className="custom-row"
                data-custom-row={item.id}
                data-active={String(state.active)}
                data-disabled={String(state.disabled)}
                data-children={String(state.hasChildren)}
                data-level={state.level}
              >
                {item.label}
              </span>
            )}
          >
            <div id="row-area">
              <span id="row-text">Row area</span>
            </div>
          </DecafContextMenu>
        </RgxServicesProvider>
      );
    }
    const { container } = render(<ProjectedRow />);
    contextmenu(container.querySelector("#row-text") as Element, 20, 20);
    await settle();
    const custom = (id: string): HTMLElement | null =>
      container.querySelector(`[data-custom-row="${id}"]`);
    expect(custom("open")).not.toBeNull();
    expect(row(container, "open")?.getAttribute("role")).toBe("menuitem");
    expect(row(container, "with")?.getAttribute("aria-keyshortcuts")).toBe(
      "R"
    );
    expect(custom("open")?.getAttribute("data-level")).toBe("0");
    expect(custom("with")?.getAttribute("data-children")).toBe("true");
    expect(custom("open")?.getAttribute("data-active")).toBe("false");

    keydown(document.activeElement as HTMLElement, { key: "ArrowDown" });
    expect(document.activeElement).toBe(row(container, "with"));
    keydown(row(container, "with") as HTMLElement, { key: "ArrowRight" });
    await settle();
    expect(document.activeElement).toBe(row(container, "code"));
    expect(custom("code")?.getAttribute("data-level")).toBe("1");
    expect(custom("with")?.getAttribute("data-active")).toBe("true");
    keydown(row(container, "code") as HTMLElement, { key: "C" });
    await settle();
    expect(picked).toEqual(["code"]);
  });

  it("moves the point up near the bottom edge and keeps the box width inside 320px", () => {
    const point = { x: window.innerWidth - 5, y: window.innerHeight - 2 };
    const { view } = renderHost({ point, open: true });
    const marks = Array.from(view.container.querySelectorAll("span")).filter(
      (element) => element.style.top !== "" && element.style.left !== ""
    );
    expect(marks).toHaveLength(1);
    const top = parseFloat(marks[0].style.top);
    expect(top).toBeGreaterThanOrEqual(4);
    expect(top).toBeLessThan(window.innerHeight - 2);
    for (const token of ["w-64", "max-w-[calc(100vw-1rem)]"]) {
      expect(contextMenuTheme.panel.split(/\s+/)).toContain(token);
    }
    expect(contextMenuTheme.label).not.toContain("truncate");
    expect(contextMenuTheme.label).toContain("break-words");
  });

  it("opens under the trigger by default, above with placement top, and a point ignores it", async () => {
    const anchor = document.createElement("div");
    document.body.appendChild(anchor);
    try {
      const { view, controls } = renderHost({ anchor, open: true });
      await settle();
      const box = (): HTMLElement =>
        view.container.querySelector('[role="menu"]') as HTMLElement;
      expect(box().classList.contains("top-full")).toBe(true);
      expect(box().classList.contains("bottom-full")).toBe(false);
      act(() => controls.setPlacement("top"));
      await settle();
      expect(box().classList.contains("bottom-full")).toBe(true);
      expect(box().classList.contains("mb-1")).toBe(true);
      act(() => controls.setPoint({ x: 10, y: 10 }));
      await settle();
      expect(box().classList.contains("top-full")).toBe(true);
      expect(box().classList.contains("bottom-full")).toBe(false);
    } finally {
      anchor.remove();
    }
  });

  it("places the fixed marker on its trigger inside a translated and zoomed ancestor", async () => {
    const anchor = document.createElement("div");
    const original = HTMLElement.prototype.getBoundingClientRect;
    const rect = (
      left: number,
      top: number,
      width = 0,
      height = 0
    ): DOMRect =>
      ({
        left,
        top,
        width,
        height,
        right: left + width,
        bottom: top + height,
        x: left,
        y: top,
        toJSON: () => ({}),
      }) as DOMRect;
    const spy = jest
      .spyOn(HTMLElement.prototype, "getBoundingClientRect")
      .mockImplementation(function (this: HTMLElement) {
        if (
          this.style.position === "fixed" &&
          this.style.left !== "" &&
          this.style.top !== ""
        ) {
          return rect(
            100 + parseFloat(this.style.left) * 0.5,
            50 + parseFloat(this.style.top) * 0.5
          );
        }
        if (this === anchor) return rect(300, 200, 100, 40);
        return original.call(this);
      });
    try {
      const { view, controls } = renderHost({ anchor, open: true });
      await settle();
      const marks = Array.from(view.container.querySelectorAll("span")).filter(
        (element) => element.style.top !== "" && element.style.left !== ""
      );
      expect(marks).toHaveLength(1);
      expect(parseFloat(marks[0].style.left)).toBe(400);
      expect(parseFloat(marks[0].style.top)).toBe(300);
      expect(parseFloat(marks[0].style.width)).toBe(200);
      expect(parseFloat(marks[0].style.height)).toBe(80);
      void controls;
    } finally {
      spy.mockRestore();
    }
  });

  it("places a submenu box beside its row inside a translated and zoomed ancestor", async () => {
    const original = HTMLElement.prototype.getBoundingClientRect;
    const rect = (
      left: number,
      top: number,
      width = 0,
      height = 0
    ): DOMRect =>
      ({
        left,
        top,
        width,
        height,
        right: left + width,
        bottom: top + height,
        x: left,
        y: top,
        toJSON: () => ({}),
      }) as DOMRect;
    const spy = jest
      .spyOn(HTMLElement.prototype, "getBoundingClientRect")
      .mockImplementation(function (this: HTMLElement) {
        if (
          this.style.position === "fixed" &&
          this.style.left !== "" &&
          this.style.top !== ""
        ) {
          if (this.style.right !== "") return rect(100, 50, 400, 300);
          return rect(
            100 + parseFloat(this.style.left) * 0.5,
            50 + parseFloat(this.style.top) * 0.5
          );
        }
        if (
          this.getAttribute("role") === "none" &&
          this.querySelector(':scope > button[data-row="with"]')
        ) {
          return rect(130, 330, 120, 20);
        }
        return original.call(this);
      });
    const widthSpy = jest
      .spyOn(HTMLElement.prototype, "offsetWidth", "get")
      .mockReturnValue(200);
    const heightSpy = jest
      .spyOn(HTMLElement.prototype, "offsetHeight", "get")
      .mockReturnValue(150);
    try {
      const { view } = renderHost();
      contextmenu(
        view.container.querySelector("#area-text") as Element,
        20,
        20
      );
      await settle();
      pointerOver(row(view.container, "with") as HTMLElement);
      await settle();
      const boxes = Array.from(
        view.container.querySelectorAll<HTMLElement>('[role="menu"]')
      ).filter(
        (element) =>
          element.querySelector('[data-row="code"]') !== null &&
          element.querySelector('[data-row="open"]') === null
      );
      expect(boxes).toHaveLength(1);
      expect(parseFloat(boxes[0].style.left)).toBe(308);
      expect(parseFloat(boxes[0].style.top)).toBe(446);
    } finally {
      spy.mockRestore();
      widthSpy.mockRestore();
      heightSpy.mockRestore();
    }
  });

  it("opens its first box beside an anchor, without the focus, and closes on the keys and outside", async () => {
    const anchor = document.createElement("div");
    const trigger = anchor.appendChild(document.createElement("button"));
    document.body.appendChild(anchor);
    try {
      trigger.focus();
      const { view, controls } = renderHost({
        anchor,
        beside: true,
        placement: "top",
        open: true,
      });
      await settle();
      const box = view.container.querySelector('[role="menu"]') as HTMLElement;
      expect(box.getAttribute("popover")).toBe("manual");
      expect(box.classList.contains("top-full")).toBe(false);
      expect(box.classList.contains("bottom-full")).toBe(false);
      expect(document.activeElement).toBe(trigger);

      act(() => {
        box.dispatchEvent(new Event("pointerdown", { bubbles: true }));
      });
      act(() => {
        trigger.dispatchEvent(new Event("pointerdown", { bubbles: true }));
      });
      expect(controls.events).toEqual([]);
      (row(view.container, "open") as HTMLElement).focus();
      keydown(row(view.container, "open") as HTMLElement, {
        key: "ArrowLeft",
      });
      await settle();
      expect(controls.events).toEqual(["close"]);
      expect(document.activeElement).toBe(trigger);
      act(() => controls.setOpen(true));
      await settle();
      act(() => {
        document.body.dispatchEvent(
          new Event("pointerdown", { bubbles: true })
        );
      });
      await settle();
      expect(controls.events).toEqual(["close", "close"]);
    } finally {
      anchor.remove();
    }
  });

  it("returns context menu points from a mouse event and from the menu keys", () => {
    expect(
      contextMenuPoint(new MouseEvent("contextmenu", { clientX: 3, clientY: 4 }))
    ).toEqual({ x: 3, y: 4 });
    expect(contextMenuPoint(new KeyboardEvent("keydown", { key: "a" }))).toBeNull();
    const target = document.createElement("span");
    document.body.appendChild(target);
    const spy = jest.spyOn(target, "getBoundingClientRect").mockReturnValue({
      left: 10,
      top: 20,
      bottom: 44,
      right: 60,
      width: 50,
      height: 24,
      x: 10,
      y: 20,
      toJSON: () => ({}),
    } as DOMRect);
    try {
      const event = new KeyboardEvent("keydown", { key: "F10", shiftKey: true });
      Object.defineProperty(event, "target", { value: target });
      expect(contextMenuPoint(event)).toEqual({ x: 18, y: 44 });
      expect(spy).toHaveBeenCalled();
    } finally {
      spy.mockRestore();
      target.remove();
    }
  });

  it("leaves no timer behind when unmounted while open", async () => {
    const { view } = renderHost();
    contextmenu(view.container.querySelector("#area-text") as Element, 20, 20);
    await settle();
    jest.useFakeTimers();
    try {
      const baselineTimers = jest.getTimerCount();
      pointerOver(row(view.container, "with") as HTMLElement);
      act(() => {
        jest.advanceTimersByTime(1);
      });
      pointerOver(row(view.container, "open") as HTMLElement);
      pointerDown(
        view.container.querySelector("#area-text") as Element,
        { pointerType: "touch", clientX: 10, clientY: 10 }
      );
      view.unmount();
      expect(jest.getTimerCount()).toBe(baselineTimers);
      act(() => {
        jest.advanceTimersByTime(1000);
      });
      expect(jest.getTimerCount()).toBe(baselineTimers);
    } finally {
      jest.useRealTimers();
    }
  });

  it("keeps two menus on the page independent", async () => {
    const translate = new RgxTranslateService("en", "en");
    const items: IContextMenuItem[] = [
      { id: "item", label: "Item", literal: true },
    ];
    function TwoMenus() {
      return (
        <RgxServicesProvider translateService={translate}>
          <div id="clip">
            <DecafContextMenu items={items} className="first-menu">
              <div id="first-area">
                <span id="first-text">first</span>
              </div>
            </DecafContextMenu>
          </div>
          <div>
            <DecafContextMenu items={items} className="second-menu">
              <div id="second-area">
                <span id="second-text">second</span>
              </div>
            </DecafContextMenu>
          </div>
        </RgxServicesProvider>
      );
    }
    const { container } = render(<TwoMenus />);
    contextmenu(container.querySelector("#first-text") as Element, 20, 20);
    await settle();
    expect(row(container, "item")).not.toBeNull();
    const second = contextmenu(
      container.querySelector("#second-text") as Element,
      30,
      30
    );
    expect(second.defaultPrevented).toBe(true);
    await settle();
    expect(container.querySelectorAll('[data-row="item"]').length).toBe(2);
    keydown(document.activeElement as HTMLElement, { key: "Escape" });
    await settle();
    expect(container.querySelectorAll('[data-row="item"]').length).toBe(1);
  });

  it("renders every theme slot and applies the theme override", async () => {
    const themeItems: IContextMenuItem[] = [
      ...contextItems,
      {
        id: "image",
        label: "Image",
        literal: true,
        icon: "/assets/icons/search.svg",
      },
      {
        id: "with-action",
        label: "Row",
        literal: true,
        action: { icon: "pin", label: "ctx.label" },
      },
    ];
    const { view, controls } = renderHost({
      items: themeItems,
      searchable: true,
      open: true,
      point: { x: 20, y: 20 },
    });
    await settle();
    const elementWithClasses = (classes: string): HTMLElement | null => {
      const tokens = classes.split(/\s+/).filter(Boolean);
      return (
        Array.from(
          view.container.querySelectorAll<HTMLElement>("*")
        ).find((element) =>
          tokens.every((token) => element.classList.contains(token))
        ) ?? null
      );
    };
    const expectSlotRendered = (classes: string): void => {
      expect([classes, elementWithClasses(classes) !== null]).toEqual([
        classes,
        true,
      ]);
    };
    for (const slot of [
      contextMenuTheme.mark,
      contextMenuTheme.panel,
      contextMenuTheme.row,
      contextMenuTheme.item,
      contextMenuTheme.text,
      contextMenuTheme.danger,
      contextMenuTheme.idle,
      contextMenuTheme.active,
      contextMenuTheme.icon,
      contextMenuTheme.image,
      contextMenuTheme.label,
      contextMenuTheme.trail,
      contextMenuTheme.key,
      contextMenuTheme.action,
      contextMenuTheme.actionSpace,
      contextMenuTheme.divider,
      contextMenuTheme.searchWrap,
      contextMenuTheme.searchGlyph,
      contextMenuTheme.search,
      contextMenuTheme.list,
    ]) {
      expectSlotRendered(slot);
    }
    const field = view.container.querySelector(
      'input[role="combobox"]'
    ) as HTMLInputElement;
    fireEvent.change(field, { target: { value: "zzz" } });
    await settle();
    expectSlotRendered(contextMenuTheme.empty);

    act(() => {
      controls.setSearchable(false);
      controls.setBeside(true);
    });
    const anchor = document.createElement("div");
    document.body.appendChild(anchor);
    try {
      act(() => controls.setAnchor(anchor));
      await settle();
      expectSlotRendered(contextMenuTheme.submenu);
      expectSlotRendered(contextMenuTheme.side);
      act(() => {
        controls.setBeside(false);
        controls.setPoint(null);
        controls.setAnchor(anchor);
        controls.setPlacement("top");
      });
      await settle();
      expectSlotRendered(contextMenuTheme.panelTop);
      expectThemeOverrideRendered({
        theme: contextMenuTheme,
        rerender: (nextTheme) => act(() => controls.setTheme(nextTheme)),
        container: view.container,
      });
    } finally {
      anchor.remove();
    }
  });

  it("registers ngx-decaf-context-menu and exports the component and helpers", () => {
    RgxComponentRegistry.clear();
    registerDefaultComponents();
    expect(
      RgxRenderingEngine.components("ngx-decaf-context-menu")
    ).toBeDefined();
    expect(
      RgxComponentRegistry.get("ngx-decaf-context-menu")
    ).toBe(DecafContextMenu);
  });
});
