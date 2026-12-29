/**
 * @module tests/unit/components/multi-input.spec
 * @description Proves the `DecafMultiInput` contract: rows, shared ids and aria labels, clean
 * payload commits, blank filtering and number parsing, `maxItems` cap and counter palettes,
 * locale keys, add/remove/reorder (drag and keyboard) invariants, external value resync, read
 * branch, disabled/ordenable affordances and the theme override.
 */
import React from "react";
import { act, fireEvent, render, waitFor } from "@testing-library/react";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import { RgxFormControl } from "../../../src/lib/engine/form-controls";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafMultiInput,
  type DecafMultiInputProps,
} from "../../../src/lib/components/form-elements/multi-input/DecafMultiInput";
import {
  multiInputTheme,
  type IMultiInputTheme,
} from "../../../src/lib/components/form-elements/multi-input/theme";
import en from "../../../src/lib/i18n/data/en.json";
import pt from "../../../src/lib/i18n/data/pt.json";

const originalCache = I18nLoader.cache;

function renderMultiInput(
  props: DecafMultiInputProps = {},
  translate = new RgxTranslateService("en", "en")
) {
  const wrap = (next: DecafMultiInputProps) => (
    <RgxServicesProvider translateService={translate}>
      <DecafMultiInput {...next} />
    </RgxServicesProvider>
  );
  const result = render(wrap(props));
  const rerender = (next: DecafMultiInputProps = {}) =>
    result.rerender(wrap(next));
  return { ...result, rerender };
}

function readProp(element: Element, name: string): unknown {
  const prop = (element as unknown as Record<string, unknown>)[name];
  return prop !== undefined ? prop : element.getAttribute(name);
}

describe("DecafMultiInput", () => {
  beforeEach(() => {
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      ...originalCache,
      en: { ...(originalCache.en ?? {}), ...en },
      pt: { ...(originalCache.pt ?? {}), ...pt },
    };
  });

  afterAll(() => {
    I18nLoader.cache = originalCache;
  });

  it("renders one row per bound value with shared ids and aria labels", () => {
    const { container } = renderMultiInput({
      name: "tags",
      for: "tags-field",
      label: "Tags",
      value: ["alpha", "beta"],
      required: true,
      placeholder: "Tag",
      maxlength: 10,
      pattern: "[a-z]+",
      autocomplete: "off",
      inputmode: "text",
      spellcheck: false,
    });
    const inputs = Array.from(
      container.querySelectorAll("input")
    ) as HTMLInputElement[];
    expect(inputs).toHaveLength(2);
    expect(inputs[0].id).toBe("tags-field");
    expect(inputs[1].hasAttribute("id")).toBe(false);
    expect(inputs.map((input) => input.value)).toEqual(["alpha", "beta"]);
    expect(inputs.map((input) => input.getAttribute("aria-label"))).toEqual([
      "Tags 1",
      "Tags 2",
    ]);
    expect(inputs[0].getAttribute("aria-required")).toBe("true");
    expect(inputs[1].hasAttribute("aria-required")).toBe(false);
    expect(inputs[0].hasAttribute("required")).toBe(false);
    expect(inputs[0].placeholder).toBe("Tag");
    expect(inputs[0].getAttribute("maxlength")).toBe("10");
    expect(inputs[0].getAttribute("pattern")).toBe("[a-z]+");
    expect(inputs[0].getAttribute("autocomplete")).toBe("off");
    expect(inputs[0].getAttribute("inputmode")).toBe("text");
    expect(inputs[0].getAttribute("spellcheck")).toBe("false");
    for (const token of multiInputTheme.rowInput.split(" ")) {
      expect(inputs[0].classList.contains(token)).toBe(true);
    }
    const group = container.querySelector("ion-reorder-group") as HTMLElement;
    expect(group).toBeTruthy();
    for (const token of multiInputTheme.reorderGroup.split(" ")) {
      expect(group.classList.contains(token)).toBe(true);
    }
    const rows = Array.from(group.children) as HTMLElement[];
    expect(rows).toHaveLength(2);
    for (const token of multiInputTheme.row.split(" ")) {
      expect(rows[0].classList.contains(token)).toBe(true);
    }
    for (const token of multiInputTheme.rowStates.default.split(" ")) {
      expect(rows[0].classList.contains(token)).toBe(true);
    }
    const remove = container.querySelector(
      "button.dcf-multi-input-remove"
    ) as HTMLButtonElement;
    expect(remove).toBeTruthy();
    expect(remove.getAttribute("aria-label")).toBe("Remove item");
    for (const token of multiInputTheme.removeButton.split(" ")) {
      expect(remove.classList.contains(token)).toBe(true);
    }
    expect(remove.querySelector(".tabler-icon-trash")).toBeTruthy();
    const handle = container.querySelector(
      "[data-multi-input-handle] button"
    ) as HTMLButtonElement;
    expect(handle).toBeTruthy();
    expect(handle.getAttribute("aria-label")).toBe("Reorder item");
    for (const token of multiInputTheme.dragHandleButton.split(" ")) {
      expect(handle.classList.contains(token)).toBe(true);
    }
    expect(handle.querySelector(".tabler-icon-switch-vertical")).toBeTruthy();
    expect(container.querySelector(".dcf-drag-handle")).toBeTruthy();
    expect(container.querySelector(".dcf-multi-input-component")).toBeTruthy();
  });

  it("commits the clean payload on keystroke and emits inputEvent raw row", () => {
    const control = new RgxFormControl(["alpha", "beta"]);
    const onValueChange = jest.fn();
    const onInput = jest.fn();
    const onListenEvent = jest.fn();
    const { container } = renderMultiInput({
      name: "tags",
      label: "Tags",
      formControl: control,
      onValueChange,
      onInput,
      onListenEvent,
    });
    const inputs = container.querySelectorAll(
      "input"
    ) as unknown as HTMLInputElement[];
    expect(inputs).toHaveLength(2);
    fireEvent.change(inputs[0], { target: { value: "gamma" } });
    expect(control.value).toEqual(["gamma", "beta"]);
    expect(control.dirty).toBe(true);
    expect(onValueChange).toHaveBeenLastCalledWith(["gamma", "beta"]);
    expect(onInput).toHaveBeenCalledTimes(1);
    expect(onInput.mock.calls[0][0].value).toBe("gamma");
    expect(onInput.mock.calls[0][0].event).toBeTruthy();
    expect(onListenEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "inputEvent",
        component: "DecafMultiInput",
        value: "gamma",
      })
    );
  });

  it("filters blank rows and parses numbers when type is number", () => {
    const onValueChange = jest.fn();
    const { container } = renderMultiInput({
      name: "nums",
      type: "number",
      value: [1, " ", 2, ""],
      onValueChange,
    });
    const inputs = Array.from(
      container.querySelectorAll("input")
    ) as HTMLInputElement[];
    expect(inputs).toHaveLength(4);
    expect(inputs[0].type).toBe("number");
    fireEvent.change(inputs[1], { target: { value: "5" } });
    expect(onValueChange).toHaveBeenLastCalledWith([1, 5, 2]);
    fireEvent.change(inputs[0], { target: { value: "   " } });
    expect(onValueChange).toHaveBeenLastCalledWith([5, 2]);
  });

  it("adds a row and hides the add button at maxItems with the counter palettes", () => {
    const onChange = jest.fn();
    const onValueChange = jest.fn();
    const onListenEvent = jest.fn();
    const { container } = renderMultiInput({
      name: "tags",
      value: ["a"],
      maxItems: 3,
      onChange,
      onValueChange,
      onListenEvent,
    });
    const addButton = () =>
      container.querySelector("button.dcf-button-add") as HTMLButtonElement | null;
    expect(addButton()).toBeTruthy();
    expect(addButton()!.textContent).toContain("Add another");
    expect(addButton()!.getAttribute("aria-label")).toBe("Add another");
    expect(addButton()!.querySelector(".tabler-icon-code-plus")).toBeTruthy();
    for (const token of multiInputTheme.addButton.split(" ")) {
      expect(addButton()!.classList.contains(token)).toBe(true);
    }
    expect(container.querySelector(".dcf-buttons-container")).toBeTruthy();

    const counter = () =>
      container.querySelector(".dcf-max-message-container span") as HTMLElement;
    expect(counter().textContent).toBe("You can create up to 3 items.");
    for (const token of multiInputTheme.maxMessage.pending.split(" ")) {
      expect(counter().classList.contains(token)).toBe(true);
    }
    for (const token of multiInputTheme.maxMessageText.split(" ")) {
      expect(counter().classList.contains(token)).toBe(true);
    }
    for (const token of multiInputTheme.maxMessageContainer.split(" ")) {
      expect(
        container
          .querySelector(".dcf-max-message-container")!
          .classList.contains(token)
      ).toBe(true);
    }

    fireEvent.click(addButton()!);
    expect(container.querySelectorAll("input")).toHaveLength(2);
    expect(onChange).toHaveBeenLastCalledWith({ value: ["a"] });
    expect(onValueChange).toHaveBeenLastCalledWith(["a"]);
    expect(onListenEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "changeEvent",
        component: "DecafMultiInput",
        value: ["a"],
      })
    );
    fireEvent.click(addButton()!);
    expect(container.querySelectorAll("input")).toHaveLength(3);
    expect(addButton()).toBeNull();
    expect(counter().textContent).toBe("Maximum of 3 items reached.");
    for (const token of multiInputTheme.maxMessage.reached.split(" ")) {
      expect(counter().classList.contains(token)).toBe(true);
    }
  });

  it("renders a single row without an add button at maxItems 1", () => {
    const { container } = renderMultiInput({
      name: "tags",
      maxItems: 1,
    });
    expect(container.querySelectorAll("input")).toHaveLength(1);
    expect(container.querySelector("button.dcf-button-add")).toBeNull();
    expect(
      container.querySelector(".dcf-max-message-container span")?.textContent
    ).toBe("Maximum of 1 items reached.");
  });

  it("uses the component.multi_input locale keys for add_first add remove reorder and counter", () => {
    const { container } = renderMultiInput({
      name: "tags",
      locale: "component.multi_input",
      maxItems: 2,
    });
    const input = container.querySelector("input") as HTMLInputElement;
    expect(input.getAttribute("aria-label")).toBe("Value 1");
    expect(
      container.querySelector("button.dcf-button-add")?.textContent
    ).toContain("Add first item");
    expect(
      container.querySelector("button.dcf-button-add")?.getAttribute("aria-label")
    ).toBe("Add another");
    expect(container.querySelector("button.dcf-multi-input-remove")).toBeNull();
    const handle = container.querySelector(
      "[data-multi-input-handle] button"
    ) as HTMLButtonElement;
    expect(handle.disabled).toBe(true);
    expect(handle.getAttribute("aria-label")).toBe("Reorder item");
    expect(
      container.querySelector(".dcf-max-message-container span")?.textContent
    ).toBe("You can create up to 2 items.");

    fireEvent.click(container.querySelector("button.dcf-button-add")!);
    const inputs = container.querySelectorAll(
      "input"
    ) as unknown as HTMLInputElement[];
    expect(inputs[1].getAttribute("aria-label")).toBe("Value 2");
    expect(
      container.querySelector("button.dcf-multi-input-remove")?.getAttribute(
        "aria-label"
      )
    ).toBe("Remove item");
    const handles = container.querySelectorAll(
      "[data-multi-input-handle] button"
    ) as unknown as HTMLButtonElement[];
    expect(handles[0].disabled).toBe(false);
  });

  it("removes a row and keeps the last row invariant", () => {
    const onChange = jest.fn();
    const onValueChange = jest.fn();
    const { container } = renderMultiInput({
      name: "tags",
      value: ["a", "b", "c"],
      onChange,
      onValueChange,
    });
    const values = () =>
      Array.from(container.querySelectorAll("input")).map(
        (input) => (input as HTMLInputElement).value
      );
    const removes = () =>
      Array.from(
        container.querySelectorAll("button.dcf-multi-input-remove")
      ) as HTMLButtonElement[];
    expect(values()).toEqual(["a", "b", "c"]);
    fireEvent.click(removes()[1]);
    expect(values()).toEqual(["a", "c"]);
    expect(onChange).toHaveBeenLastCalledWith({ value: ["a", "c"] });
    expect(onValueChange).toHaveBeenLastCalledWith(["a", "c"]);
    fireEvent.click(removes()[0]);
    expect(values()).toEqual(["c"]);
    expect(removes()).toHaveLength(0);
    expect(onChange).toHaveBeenLastCalledWith({ value: ["c"] });
  });

  it("reorders rows through ionReorderEnd and commits the order completing false", () => {
    const onChange = jest.fn();
    const onValueChange = jest.fn();
    const { container } = renderMultiInput({
      name: "tags",
      value: ["a", "b", "c"],
      onChange,
      onValueChange,
    });
    const group = container.querySelector("ion-reorder-group") as HTMLElement;
    const complete = jest.fn();
    fireEvent(
      group,
      new CustomEvent("ionReorderEnd", {
        detail: { from: 0, to: 2, complete },
        bubbles: true,
      })
    );
    const values = () =>
      Array.from(container.querySelectorAll("input")).map(
        (input) => (input as HTMLInputElement).value
      );
    expect(values()).toEqual(["b", "c", "a"]);
    expect(complete).toHaveBeenCalledWith(false);
    expect(onChange).toHaveBeenLastCalledWith({ value: ["b", "c", "a"] });
    expect(onValueChange).toHaveBeenLastCalledWith(["b", "c", "a"]);

    onChange.mockClear();
    fireEvent(
      group,
      new CustomEvent("ionReorderEnd", {
        detail: { from: 1, to: 1, complete },
        bubbles: true,
      })
    );
    expect(complete).toHaveBeenCalledTimes(2);
    expect(complete).toHaveBeenLastCalledWith(false);
    expect(onChange).not.toHaveBeenCalled();
    expect(values()).toEqual(["b", "c", "a"]);
  });

  it("moves a row through keyboard reorder and focuses the landed handle", async () => {
    const onChange = jest.fn();
    const { container } = renderMultiInput({
      name: "tags",
      value: ["a", "b", "c"],
      onChange,
    });
    const handles = () =>
      Array.from(
        container.querySelectorAll("[data-multi-input-handle] button")
      ) as HTMLButtonElement[];
    await act(async () => {
      fireEvent.keyDown(handles()[0], { key: "ArrowDown" });
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    const values = Array.from(container.querySelectorAll("input")).map(
      (input) => (input as HTMLInputElement).value
    );
    expect(values).toEqual(["b", "a", "c"]);
    expect(onChange).toHaveBeenLastCalledWith({ value: ["b", "a", "c"] });
    await waitFor(() => {
      expect(document.activeElement).toBe(handles()[1]);
    });

    onChange.mockClear();
    await act(async () => {
      fireEvent.keyDown(handles()[0], { key: "ArrowUp" });
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(onChange).not.toHaveBeenCalled();
    expect(
      Array.from(container.querySelectorAll("input")).map(
        (input) => (input as HTMLInputElement).value
      )
    ).toEqual(["b", "a", "c"]);
  });

  it("hides add remove and reorder affordances when disabled and handles not ordenable", () => {
    const disabled = renderMultiInput({
      name: "tags",
      value: ["a", "b"],
      disabled: true,
      maxItems: 5,
    });
    const inputs = disabled.container.querySelectorAll(
      "input"
    ) as unknown as HTMLInputElement[];
    for (const input of Array.from(inputs)) {
      expect(input.disabled).toBe(true);
    }
    expect(
      disabled.container.querySelector("button.dcf-multi-input-remove")
    ).toBeNull();
    expect(disabled.container.querySelector("ion-reorder")).toBeNull();
    expect(
      disabled.container.querySelector("button.dcf-button-add")
    ).toBeNull();
    expect(
      readProp(
        disabled.container.querySelector("ion-reorder-group")!,
        "disabled"
      )
    ).toBe(true);
    disabled.unmount();

    const notOrdenable = renderMultiInput({
      name: "tags",
      value: ["a", "b"],
      ordenable: false,
    });
    expect(
      notOrdenable.container.querySelector(
        "button.dcf-multi-input-remove"
      )
    ).toBeTruthy();
    expect(notOrdenable.container.querySelector("ion-reorder")).toBeNull();
    expect(
      readProp(
        notOrdenable.container.querySelector("ion-reorder-group")!,
        "disabled"
      )
    ).toBe(true);
  });

  it("preserves a trailing typed row when external value writes match the clean payload", () => {
    const { container, rerender } = renderMultiInput({
      name: "tags",
      value: ["a"],
    });
    fireEvent.click(container.querySelector("button.dcf-button-add")!);
    const inputs = () =>
      Array.from(container.querySelectorAll("input")) as HTMLInputElement[];
    expect(inputs()).toHaveLength(2);
    fireEvent.change(inputs()[0], { target: { value: "b" } });
    expect(inputs().map((input) => input.value)).toEqual(["b", ""]);
    rerender({ name: "tags", value: ["b"] });
    expect(inputs()).toHaveLength(2);
    expect(inputs().map((input) => input.value)).toEqual(["b", ""]);
    rerender({ name: "tags", value: ["x", "y"] });
    expect(inputs().map((input) => input.value)).toEqual(["x", "y"]);
  });

  it("renders the read branch per value or dash and readonly input", () => {
    const { container, rerender } = renderMultiInput({
      name: "tags",
      label: "Tags",
      value: ["alpha", "beta"],
      operation: "read",
    });
    expect(container.querySelectorAll("input")).toHaveLength(0);
    expect(container.querySelector("ion-reorder-group")).toBeNull();
    const lines = () =>
      Array.from(container.querySelectorAll(".space-y-1 > div span")).map(
        (span) => span.textContent
      );
    expect(lines()).toEqual(["alpha", "beta"]);
    for (const token of multiInputTheme.readonlyGroup.split(" ")) {
      expect(container.firstElementChild!.classList.contains(token)).toBe(true);
    }
    rerender({
      name: "tags",
      label: "Tags",
      value: "solo",
      readonly: true,
    });
    expect(lines()).toEqual(["solo"]);
    rerender({
      name: "tags",
      label: "Tags",
      operation: "delete",
    });
    expect(lines()).toEqual(["-"]);
  });

  it("overrides every theme slot through the theme prop", () => {
    const result = render(
      <RgxServicesProvider>
        <DecafMultiInput
          name="tags"
          label="Tags"
          value={["a", "b"]}
          maxItems={5}
          hint="Hint"
        />
      </RgxServicesProvider>
    );
    const rerender = (theme?: Partial<IMultiInputTheme>) => {
      result.rerender(
        <RgxServicesProvider>
          <DecafMultiInput
            name="tags"
            label="Tags"
            value={["a", "b"]}
            maxItems={5}
            hint="Hint"
            theme={theme}
          />
        </RgxServicesProvider>
      );
    };
    expectThemeOverrideRendered<IMultiInputTheme>({
      theme: multiInputTheme,
      rerender,
      container: result.container,
    });
  });
});
