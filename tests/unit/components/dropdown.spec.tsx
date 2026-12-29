/**
 * @module tests/unit/components/dropdown.spec
 * @description Proves the `DecafDropdown` contract: conditional rendering, panel classes, id and
 * accessible name, dark palette class, top-layer positioning through the overlay hook, outside
 * mousedown toggling, focus capture and return, roving tabindex and keyboard navigation, item
 * click handling and the theme override.
 */
import React, { useState } from "react";
import { act, createEvent, fireEvent, render } from "@testing-library/react";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxMediaService } from "../../../src/lib/services/RgxMediaService";
import { RgxStorage } from "../../../src/lib/storage/RgxStorage";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafDropdown,
  type DecafDropdownProps,
} from "../../../src/lib/components/dropdown/DecafDropdown";
import { DecafDropdownItem } from "../../../src/lib/components/dropdown/item/DecafDropdownItem";
import {
  dropdownTheme,
  type IDropdownTheme,
} from "../../../src/lib/components/dropdown/theme";

const prototype = HTMLElement.prototype as unknown as Record<string, unknown>;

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

function items() {
  return (
    <>
      <DecafDropdownItem>First</DecafDropdownItem>
      <DecafDropdownItem disabled>Disabled</DecafDropdownItem>
      <DecafDropdownItem>Last</DecafDropdownItem>
    </>
  );
}

function renderDropdown(props: DecafDropdownProps = {}) {
  const result = render(<DecafDropdown {...props}>{props.children ?? items()}</DecafDropdown>);
  const rerender = (next: DecafDropdownProps = {}) =>
    result.rerender(<DecafDropdown {...next}>{next.children ?? items()}</DecafDropdown>);
  return { ...result, rerender };
}

function menu(root: ParentNode): HTMLElement | null {
  return root.querySelector('[role="menu"]') as HTMLElement | null;
}

function menuItems(root: ParentNode): HTMLButtonElement[] {
  return Array.from(root.querySelectorAll('[role="menuitem"]')) as HTMLButtonElement[];
}

function expectTokens(element: Element, classes: string): void {
  for (const token of classes.split(" ").filter(Boolean)) {
    expect([token, element.classList.contains(token)]).toEqual([token, true]);
  }
}

describe("DecafDropdown", () => {
  it("renders nothing when isOpen is false", () => {
    const { container } = renderDropdown({ isOpen: false });
    expect(container.innerHTML).toBe("");
  });

  it("renders the menu panel with its classes id and accessible name", () => {
    const { container } = renderDropdown({
      isOpen: true,
      id: "actions-menu",
      ariaLabel: "Actions",
      className: "extra-class",
    });
    const panel = menu(container) as HTMLElement;
    expect(panel).toBeTruthy();
    expect(panel.getAttribute("id")).toBe("actions-menu");
    expect(panel.getAttribute("aria-label")).toBe("Actions");
    expect(panel.hasAttribute("aria-labelledby")).toBe(false);
    expect(panel.getAttribute("tabindex")).toBe("-1");
    expectTokens(panel, dropdownTheme.base);
    expect(panel.classList.contains("extra-class")).toBe(true);
    expect(panel.querySelectorAll('[role="menuitem"]')).toHaveLength(3);
  });

  it("omits aria-label and aria-labelledby when unset", () => {
    const { container } = renderDropdown({ isOpen: true });
    const panel = menu(container) as HTMLElement;
    expect(panel.hasAttribute("aria-label")).toBe(false);
    expect(panel.hasAttribute("aria-labelledby")).toBe(false);
    expect(panel.hasAttribute("id")).toBe(false);
  });

  it("adds the dark palette class on the root and ignores it when enableDarkMode is false", async () => {
    await RgxStorage.initialize({ driver: memoryDriver(new Map()) });
    const media = new RgxMediaService();
    await media.initTheme();
    try {
      const wrap = (props: DecafDropdownProps) => (
        <RgxServicesProvider mediaService={media}>
          <DecafDropdown {...props} />
        </RgxServicesProvider>
      );
      const { container, rerender } = render(wrap({ isOpen: true }));
      expect(menu(container)?.classList.contains("dcf-palette-dark")).toBe(false);

      rerender(wrap({ isOpen: true, enableDarkMode: false }));
      await act(async () => {
        await media.setColorScheme("dark");
      });
      expect(menu(container)?.classList.contains("dcf-palette-dark")).toBe(false);

      rerender(wrap({ isOpen: true, enableDarkMode: true }));
      expect(menu(container)?.classList.contains("dcf-palette-dark")).toBe(true);
    } finally {
      await act(async () => {
        await media.setColorScheme("light");
      });
      media.dispose();
    }
  });

  it("positions the panel through the overlay panel hook against the anchor fallback", () => {
    const showPopover = jest.fn();
    const hidePopover = jest.fn();
    prototype["showPopover"] = showPopover;
    prototype["hidePopover"] = hidePopover;
    const secondAnchor = document.createElement("button");
    document.body.appendChild(secondAnchor);
    const anchorSpy = jest.spyOn(secondAnchor, "getBoundingClientRect");
    try {
      const { container, rerender } = render(
        <>
          <button id="trigger" type="button">
            Open
          </button>
          <DecafDropdown isOpen id="positions-menu">
            {items()}
          </DecafDropdown>
        </>
      );
      const panel = container.querySelector('[role="menu"]') as HTMLElement;
      expect(panel.getAttribute("popover")).toBe("manual");
      expect(showPopover).toHaveBeenCalled();
      expect(anchorSpy).not.toHaveBeenCalled();

      rerender(
        <>
          <button id="trigger" type="button">
            Open
          </button>
          <DecafDropdown isOpen id="positions-menu" anchor={secondAnchor}>
            {items()}
          </DecafDropdown>
        </>
      );
      expect(anchorSpy).toHaveBeenCalled();
    } finally {
      delete prototype["showPopover"];
      delete prototype["hidePopover"];
      anchorSpy.mockRestore();
      secondAnchor.remove();
    }
  });

  it("closes on an outside mousedown once and removes the listener", () => {
    const onClose = jest.fn();
    function Harness(): React.ReactElement {
      const [open, setOpen] = useState(true);
      return (
        <>
          <button id="outside-trigger" type="button">
            Trigger
          </button>
          <DecafDropdown
            isOpen={open}
            onClose={() => {
              onClose();
              setOpen(false);
            }}
          >
            {items()}
          </DecafDropdown>
        </>
      );
    }
    const { container } = render(<Harness />);
    expect(menu(container)).toBeTruthy();
    fireEvent.mouseDown(document.body);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(menu(container)).toBeNull();
    fireEvent.mouseDown(document.body);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("keeps the menu open when the own aria-controls toggle is clicked", () => {
    const onClose = jest.fn();
    function Harness(): React.ReactElement {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button
            id="controls-trigger"
            type="button"
            aria-controls="positions-menu"
            onClick={() => setOpen(true)}
          >
            Open
          </button>
          <DecafDropdown
            id="positions-menu"
            isOpen={open}
            ariaLabel="Position"
            onClose={() => {
              onClose();
              setOpen(false);
            }}
          >
            {items()}
          </DecafDropdown>
        </>
      );
    }
    const { container, getByText } = render(<Harness />);
    const trigger = getByText("Open") as HTMLButtonElement;
    trigger.focus();
    fireEvent.click(trigger);
    expect(menu(container)).toBeTruthy();
    fireEvent.mouseDown(trigger);
    expect(onClose).not.toHaveBeenCalled();
    expect(menu(container)).toBeTruthy();
  });

  it("keeps the menu open when the own dropdown-toggle trigger is clicked", () => {
    const onClose = jest.fn();
    function Harness(): React.ReactElement {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button
            id="toggle-trigger"
            type="button"
            className="dropdown-toggle"
            onClick={() => setOpen(true)}
          >
            Open
          </button>
          <DecafDropdown
            isOpen={open}
            onClose={() => {
              onClose();
              setOpen(false);
            }}
          >
            {items()}
          </DecafDropdown>
        </>
      );
    }
    const { container, getByText } = render(<Harness />);
    const trigger = getByText("Open") as HTMLButtonElement;
    trigger.focus();
    fireEvent.click(trigger);
    expect(menu(container)).toBeTruthy();
    fireEvent.mouseDown(trigger);
    expect(onClose).not.toHaveBeenCalled();
    expect(menu(container)).toBeTruthy();
  });

  it("closes when another dropdown toggle or an outside element is clicked", () => {
    const onClose = jest.fn();
    function Harness(): React.ReactElement {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button
            id="own-trigger"
            type="button"
            className="dropdown-toggle"
            onClick={() => setOpen(true)}
          >
            Own
          </button>
          <DecafDropdown
            isOpen={open}
            onClose={() => {
              onClose();
              setOpen(false);
            }}
          >
            {items()}
          </DecafDropdown>
          <button id="other-trigger" type="button" className="dropdown-toggle">
            Other
          </button>
          <button id="outside" type="button">
            Outside
          </button>
        </>
      );
    }
    const { container, getByText } = render(<Harness />);
    const own = getByText("Own") as HTMLButtonElement;
    own.focus();
    fireEvent.click(own);
    expect(menu(container)).toBeTruthy();
    fireEvent.mouseDown(document.getElementById("other-trigger") as HTMLButtonElement);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(menu(container)).toBeNull();

    own.focus();
    fireEvent.click(own);
    expect(menu(container)).toBeTruthy();
    fireEvent.mouseDown(document.getElementById("outside") as HTMLButtonElement);
    expect(onClose).toHaveBeenCalledTimes(2);
    expect(menu(container)).toBeNull();
  });

  it("focuses the first enabled item on open and skips unavailable items", () => {
    const trigger = document.createElement("button");
    trigger.id = "focus-trigger";
    document.body.appendChild(trigger);
    const { container, rerender } = render(
      <DecafDropdown isOpen={false}>
        <DecafDropdownItem disabled>Unavailable</DecafDropdownItem>
        <DecafDropdownItem>Enabled first</DecafDropdownItem>
        <DecafDropdownItem>Enabled last</DecafDropdownItem>
      </DecafDropdown>
    );
    trigger.focus();
    rerender(
      <DecafDropdown isOpen>
        <DecafDropdownItem disabled>Unavailable</DecafDropdownItem>
        <DecafDropdownItem>Enabled first</DecafDropdownItem>
        <DecafDropdownItem>Enabled last</DecafDropdownItem>
      </DecafDropdown>
    );
    const all = Array.from(container.querySelectorAll("button")) as HTMLButtonElement[];
    expect(document.activeElement).toBe(all[1]);
    expect(all.map((item) => item.getAttribute("tabindex"))).toEqual(["-1", "0", "-1"]);
    trigger.remove();
  });

  async function openMenuHarness() {
    const onClose = jest.fn();
    function Harness(): React.ReactElement {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button id="menu-trigger" type="button" onClick={() => setOpen(true)}>
            Open
          </button>
          <DecafDropdown
            isOpen={open}
            ariaLabel="Actions"
            onClose={() => {
              onClose();
              setOpen(false);
            }}
          >
            <DecafDropdownItem>First</DecafDropdownItem>
            <DecafDropdownItem disabled>Disabled</DecafDropdownItem>
            <DecafDropdownItem>Last</DecafDropdownItem>
          </DecafDropdown>
        </>
      );
    }
    const result = render(<Harness />);
    const trigger = result.getByText("Open") as HTMLButtonElement;
    trigger.focus();
    fireEvent.click(trigger);
    const itemsNow = menuItems(result.container);
    return { ...result, onClose, trigger, items: itemsNow };
  }

  it("wraps arrow navigation and moves focus with roving tabindex", async () => {
    const { container, items: menuItemButtons } = await openMenuHarness();
    const [first, , last] = menuItemButtons;
    expect(document.activeElement).toBe(first);

    fireEvent.keyDown(first, { key: "ArrowDown" });
    expect(document.activeElement).toBe(last);
    expect(menuItemButtons.map((item) => item.getAttribute("tabindex"))).toEqual(["-1", "-1", "0"]);

    fireEvent.keyDown(last, { key: "ArrowDown" });
    expect(document.activeElement).toBe(first);
    expect(menuItemButtons.map((item) => item.getAttribute("tabindex"))).toEqual(["0", "-1", "-1"]);

    fireEvent.keyDown(first, { key: "ArrowUp" });
    expect(document.activeElement).toBe(last);
    expect(menu(container)).toBeTruthy();
  });

  it("jumps to the enabled boundaries with Home and End", async () => {
    const { items: menuItemButtons } = await openMenuHarness();
    const [first, , last] = menuItemButtons;
    fireEvent.keyDown(first, { key: "End" });
    expect(document.activeElement).toBe(last);
    fireEvent.keyDown(last, { key: "Home" });
    expect(document.activeElement).toBe(first);
  });

  it("closes on Escape and returns focus to the previously focused element", async () => {
    const { container, onClose, trigger, items: menuItemButtons } = await openMenuHarness();
    fireEvent.keyDown(menuItemButtons[0], { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(menu(container)).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("closes on Tab without returning focus", async () => {
    const { container, onClose, trigger, items: menuItemButtons } = await openMenuHarness();
    const tab = createEvent.keyDown(menuItemButtons[0], { key: "Tab" });
    fireEvent(menuItemButtons[0], tab);
    expect(tab.defaultPrevented).toBe(false);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(menu(container)).toBeNull();
    expect(document.activeElement).not.toBe(trigger);
  });

  it("closes when an enabled menu item is clicked and returns focus", async () => {
    const { container, onClose, trigger, items: menuItemButtons } = await openMenuHarness();
    fireEvent.click(menuItemButtons[0]);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(menu(container)).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("ignores clicks on disabled items and the panel background", async () => {
    const { container, onClose, items: menuItemButtons } = await openMenuHarness();
    const panel = menu(container) as HTMLElement;
    fireEvent.click(menuItemButtons[1]);
    expect(onClose).not.toHaveBeenCalled();
    expect(menu(container)).toBeTruthy();
    fireEvent.click(panel);
    expect(onClose).not.toHaveBeenCalled();
    expect(menu(container)).toBeTruthy();
  });

  it("overrides every theme slot through the theme prop", () => {
    const result = render(<DecafDropdown isOpen>{items()}</DecafDropdown>);
    const rerender = (theme?: DecafDropdownProps["theme"]) => {
      result.rerender(
        <DecafDropdown isOpen theme={theme}>
          {items()}
        </DecafDropdown>
      );
    };
    expectThemeOverrideRendered<IDropdownTheme>({
      theme: dropdownTheme,
      rerender,
      container: result.container,
    });
  });
});
