/**
 * @module tests/unit/components/dropdown-item.spec
 * @description Proves the `DecafDropdownItem` contract: single button, menuitem and
 * menuitemradio roles, aria-checked, forwarded attributes, disabled clicks, onClick dispatch,
 * route navigation through the shared router service and the theme override.
 */
import React from "react";
import { fireEvent, render } from "@testing-library/react";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxRouterService } from "../../../src/lib/services/RgxRouterService";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafDropdownItem,
  type DecafDropdownItemProps,
} from "../../../src/lib/components/dropdown/item/DecafDropdownItem";
import {
  dropdownItemTheme,
  type IDropdownItemTheme,
} from "../../../src/lib/components/dropdown/item/theme";

function renderItem(
  props: DecafDropdownItemProps = {},
  router?: RgxRouterService
) {
  const wrap = (next: DecafDropdownItemProps) =>
    router ? (
      <RgxServicesProvider routerService={router}>
        <DecafDropdownItem {...next} />
      </RgxServicesProvider>
    ) : (
      <DecafDropdownItem {...next} />
    );
  const result = render(wrap(props));
  const rerender = (next: DecafDropdownItemProps = {}) => result.rerender(wrap(next));
  return { ...result, rerender };
}

describe("DecafDropdownItem", () => {
  it("renders a single button with the base classes and menuitem role", () => {
    const { container } = renderItem({ children: "Profile" });
    const buttons = container.querySelectorAll("button");
    expect(buttons).toHaveLength(1);
    const button = buttons[0];
    expect(button.getAttribute("role")).toBe("menuitem");
    expect(button.getAttribute("type")).toBe("button");
    expect(button.getAttribute("tabindex")).toBe("-1");
    expect(button.textContent).toBe("Profile");
    expect(button.hasAttribute("aria-checked")).toBe(false);
    expect(button.hasAttribute("aria-label")).toBe(false);
    for (const token of dropdownItemTheme.base.split(" ").filter(Boolean)) {
      expect([token, button.classList.contains(token)]).toEqual([token, true]);
    }
  });

  it("renders menuitemradio with aria-checked when checked is set", () => {
    const { container, rerender } = renderItem({ children: "Top left", checked: true });
    const button = () => container.querySelector("button") as HTMLButtonElement;
    expect(button().getAttribute("role")).toBe("menuitemradio");
    expect(button().getAttribute("aria-checked")).toBe("true");
    rerender({ children: "Top left", checked: false });
    expect(button().getAttribute("role")).toBe("menuitemradio");
    expect(button().getAttribute("aria-checked")).toBe("false");
  });

  it("forwards ariaLabel disabled tabindex and caller classes", () => {
    const { container } = renderItem({
      children: "Top left",
      ariaLabel: "Top left (current)",
      disabled: true,
      className: "my-class",
    });
    const button = container.querySelector("button") as HTMLButtonElement;
    expect(button.getAttribute("aria-label")).toBe("Top left (current)");
    expect(button.disabled).toBe(true);
    expect(button.getAttribute("tabindex")).toBe("-1");
    expect(button.classList.contains("my-class")).toBe(true);
  });

  it("prevents the click and does nothing while disabled", () => {
    const onClick = jest.fn();
    const { container } = renderItem({ children: "Disabled", disabled: true, onClick });
    const button = container.querySelector("button") as HTMLButtonElement;
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("calls onClick once with the event when no route is set", () => {
    const onClick = jest.fn();
    const { container } = renderItem({ children: "Action", onClick });
    const button = container.querySelector("button") as HTMLButtonElement;
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
    const event = onClick.mock.calls[0][0] as React.MouseEvent<HTMLButtonElement>;
    expect(event.type).toBe("click");
    expect(event.defaultPrevented).toBe(true);
  });

  it("navigates through the router and emits no click when route is set", () => {
    const router = new RgxRouterService();
    const navigate = jest.spyOn(router, "navigate").mockResolvedValue(true);
    const onClick = jest.fn();
    const { container } = renderItem(
      { children: "Settings", route: "/settings", onClick },
      router
    );
    fireEvent.click(container.querySelector("button") as HTMLButtonElement);
    expect(navigate).toHaveBeenCalledWith("/settings");
    expect(onClick).not.toHaveBeenCalled();
    navigate.mockRestore();
  });

  it("overrides every theme slot through the theme prop", () => {
    const result = render(<DecafDropdownItem>Profile</DecafDropdownItem>);
    const rerender = (theme?: DecafDropdownItemProps["theme"]) => {
      result.rerender(<DecafDropdownItem theme={theme}>Profile</DecafDropdownItem>);
    };
    expectThemeOverrideRendered<IDropdownItemTheme>({
      theme: dropdownItemTheme,
      rerender,
      container: result.container,
    });
  });
});
