/**
 * @module tests/unit/components/multi-select.spec
 * @description Proves the `DecafMultiSelect` contract: chips, multiselectable listbox, toggle and
 * chip removal writing selected/value/control and emitting only selectionChangeEvent, search and
 * selected-row retention, resynchronization, read branch, disabled guard, hint/error described-by,
 * keyboard open/close, stacking and the shared theme override.
 */
import React from "react";
import { fireEvent, render } from "@testing-library/react";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import { RgxFormControl } from "../../../src/lib/engine/form-controls";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafMultiSelect,
  type DecafMultiSelectProps,
} from "../../../src/lib/components/form-elements/multi-select/DecafMultiSelect";
import {
  multiSelectTheme,
  type IMultiSelectTheme,
} from "../../../src/lib/components/form-elements/multi-select/theme";
import en from "../../../src/lib/i18n/data/en.json";
import pt from "../../../src/lib/i18n/data/pt.json";

const originalCache = I18nLoader.cache;

function requiredValidator(control: { value: unknown }) {
  return control.value && (control.value as unknown[]).length
    ? null
    : { required: true };
}

function renderMulti(
  props: DecafMultiSelectProps = {},
  translate = new RgxTranslateService("en", "en")
) {
  const wrap = (next: DecafMultiSelectProps) => (
    <RgxServicesProvider translateService={translate}>
      <DecafMultiSelect {...next} />
    </RgxServicesProvider>
  );
  const result = render(wrap(props));
  const rerender = (next: DecafMultiSelectProps = {}) =>
    result.rerender(wrap(next));
  return { ...result, rerender };
}

const OPTIONS = [
  { value: "a", text: "Alpha" },
  { value: "b", text: "Beta" },
  { value: "c", text: "Gamma" },
];

function manyOptions(count: number) {
  return Array.from({ length: count }, (_, index) => ({
    value: `v${index}`,
    text: `Option ${index}`,
  }));
}

describe("DecafMultiSelect", () => {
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

  it("renders chips for the selected prop and omits unknown values", () => {
    const { container, unmount } = renderMulti({
      name: "tags",
      options: OPTIONS,
      selected: ["a", "unknown"],
    });
    const chips = Array.from(container.querySelectorAll("div")).filter(
      (element) =>
        element.classList.contains("rounded-md") &&
        element.classList.contains("bg-primary-50")
    );
    expect(container.textContent).toContain("Alpha");
    expect(container.textContent).not.toContain("unknown");
    expect(chips.length).toBe(1);
    unmount();

    const byValue = renderMulti({
      name: "tags",
      options: OPTIONS,
      value: ["b"],
    });
    expect(byValue.container.textContent).toContain("Beta");
  });

  it("renders the combobox and multiselectable listbox with aria-selected rows and check glyph", () => {
    const { container } = renderMulti({
      name: "tags",
      for: "tags-field",
      label: "Tags",
      options: OPTIONS,
      selected: ["a"],
      required: true,
      className: "extra-class",
    });
    const trigger = container.querySelector(
      "[role='combobox']"
    ) as HTMLElement;
    expect(trigger.id).toBe("tags-field");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(trigger.getAttribute("aria-controls")).toBe("tags-field-listbox");
    expect(trigger.getAttribute("aria-labelledby")).toBe("tags-field-label");
    expect(trigger.getAttribute("aria-required")).toBe("true");
    expect(trigger.getAttribute("aria-activedescendant")).toBeNull();
    expect(container.querySelector("label")?.id).toBe("tags-field-label");
    expect(container.querySelector("label")?.textContent).toContain("Tags");
    for (const token of multiSelectTheme.trigger.base.split(" ")) {
      expect(trigger.classList.contains(token)).toBe(true);
    }
    for (const token of multiSelectTheme.trigger.default.split(" ")) {
      expect(trigger.classList.contains(token)).toBe(true);
    }
    expect(trigger.classList.contains("extra-class")).toBe(true);
    const chevron = container.querySelector(
      "button[aria-label='Toggle options']"
    ) as HTMLButtonElement;
    expect(chevron).toBeTruthy();
    expect(chevron.getAttribute("aria-expanded")).toBe("false");

    fireEvent.click(trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    const listbox = container.querySelector("[role='listbox']") as HTMLElement;
    expect(listbox.id).toBe("tags-field-listbox");
    expect(listbox.getAttribute("aria-multiselectable")).toBe("true");
    const rows = Array.from(container.querySelectorAll("[role='option']"));
    expect(rows.map((row) => row.getAttribute("aria-selected"))).toEqual([
      "true",
      "false",
      "false",
    ]);
    expect(rows[0].classList.contains(multiSelectTheme.optionSelected.split(" ")[0])).toBe(true);
    expect(rows[0].querySelector(".ti-check")).toBeTruthy();
  });

  it("removes a chip through its named remove button and updates value and control", () => {
    for (const mode of ["click", "Enter", " "] as const) {
      const control = new RgxFormControl(["a"]);
      const onChange = jest.fn();
      const onSelectionChange = jest.fn();
      const onSelectedChange = jest.fn();
      const onValueChange = jest.fn();
      const onListenEvent = jest.fn();
      const { container, unmount } = renderMulti({
        name: "tags",
        options: OPTIONS,
        selected: ["a"],
        formControl: control,
        onChange,
        onSelectionChange,
        onSelectedChange,
        onValueChange,
        onListenEvent,
      });
      const remove = container.querySelector(
        "[role='button'][aria-label='Remove option Alpha']"
      ) as HTMLElement;
      expect(remove).toBeTruthy();
      expect(remove.tabIndex).toBe(0);
      expect(remove.classList.contains("dcf-touch-target-hit")).toBe(true);
      if (mode === "click") fireEvent.click(remove);
      else fireEvent.keyDown(remove, { key: mode });
      expect([mode, control.value]).toEqual([mode, []]);
      expect(control.dirty).toBe(true);
      expect(onSelectedChange).toHaveBeenCalledWith([]);
      expect(onValueChange).toHaveBeenCalledWith([]);
      expect(onSelectionChange).toHaveBeenCalledWith([]);
      expect(onChange).not.toHaveBeenCalled();
      expect(onListenEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          name: "selectionChangeEvent",
          component: "DecafMultiSelect",
          value: [],
        })
      );
      expect(onListenEvent).not.toHaveBeenCalledWith(
        expect.objectContaining({ name: "changeEvent" })
      );
      expect(
        container.querySelector("[role='button'][aria-label='Remove option Alpha']")
      ).toBeNull();
      expect(container.textContent).toContain("Select");
      unmount();
    }
  });

  it("toggles options without closing the panel and emits selectionChangeEvent array", () => {
    const control = new RgxFormControl();
    const onChange = jest.fn();
    const onSelectionChange = jest.fn();
    const onListenEvent = jest.fn();
    const { container } = renderMulti({
      name: "tags",
      options: [
        ...OPTIONS,
        { value: "d", text: "Disabled", disabled: true },
      ],
      formControl: control,
      onChange,
      onSelectionChange,
      onListenEvent,
    });
    const trigger = container.querySelector(
      "[role='combobox']"
    ) as HTMLElement;
    fireEvent.click(trigger);
    const rows = () =>
      Array.from(container.querySelectorAll("[role='option']"));
    fireEvent.click(rows()[0]);
    expect(container.querySelectorAll("[role='option']").length).toBe(4);
    expect(control.value).toEqual(["a"]);
    expect(control.dirty).toBe(true);
    expect(onSelectionChange).toHaveBeenLastCalledWith(["a"]);
    expect(rows()[0].getAttribute("aria-selected")).toBe("true");
    fireEvent.click(rows()[1]);
    expect(onSelectionChange).toHaveBeenLastCalledWith(["a", "b"]);
    expect(control.value).toEqual(["a", "b"]);
    fireEvent.click(rows()[0]);
    expect(onSelectionChange).toHaveBeenLastCalledWith(["b"]);
    expect(control.value).toEqual(["b"]);
    fireEvent.click(rows()[3]);
    expect(control.value).toEqual(["b"]);
    expect(onChange).not.toHaveBeenCalled();
    expect(onListenEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "selectionChangeEvent",
        component: "DecafMultiSelect",
        value: ["b"],
      })
    );
  });

  it("resyncs selectedOptions from the selected prop", () => {
    const { container, rerender } = renderMulti({
      name: "tags",
      options: OPTIONS,
      selected: ["a"],
    });
    expect(container.textContent).toContain("Alpha");
    rerender({ name: "tags", options: OPTIONS, selected: ["b"] });
    expect(container.textContent).toContain("Beta");
    expect(container.textContent).not.toContain("Alpha");
    rerender({ name: "tags", options: OPTIONS, value: ["a", "c"] });
    expect(container.textContent).toContain("Alpha");
    expect(container.textContent).toContain("Gamma");
  });

  it("shows the search box above six options and filters while keeping selected rows", () => {
    const options = manyOptions(7);
    const { container } = renderMulti({
      name: "tags",
      options,
      selected: ["v3"],
    });
    const trigger = container.querySelector(
      "[role='combobox']"
    ) as HTMLElement;
    fireEvent.click(trigger);
    const search = container.querySelector(
      "input[type='text']"
    ) as HTMLInputElement;
    expect(search).toBeTruthy();
    expect(search.getAttribute("aria-label")).toBe("Search options");
    fireEvent.change(search, { target: { value: "option" } });
    const rows = Array.from(container.querySelectorAll("[role='option']"));
    expect(rows.length).toBe(7);
    expect(rows[3].getAttribute("aria-selected")).toBe("true");
    expect(rows[3].className).toContain("bg-primary-50");
    fireEvent.change(search, { target: { value: "option 6" } });
    expect(container.querySelectorAll("[role='option']").length).toBe(1);
    fireEvent.change(search, { target: { value: "zzz" } });
    expect(container.querySelectorAll("[role='option']").length).toBe(0);
    expect(container.querySelector("[role='status']")?.textContent).toBe(
      "No results found"
    );
  });

  it("renders the read branch chips or dash and never opens while disabled", () => {
    const read = renderMulti({
      name: "tags",
      options: OPTIONS,
      selected: ["a", "b"],
      operation: "read",
      label: "Tags",
    });
    expect(read.container.querySelector("[role='combobox']")).toBeNull();
    expect(read.container.querySelector("[role='listbox']")).toBeNull();
    const chips = Array.from(read.container.querySelectorAll("span")).filter(
      (span) => span.className.includes("rounded-full")
    );
    expect(chips.map((chip) => chip.textContent)).toEqual(["Alpha", "Beta"]);
    read.unmount();
    const emptyRead = renderMulti({
      name: "tags",
      options: OPTIONS,
      operation: "delete",
    });
    expect(emptyRead.container.textContent).toContain("-");
    emptyRead.unmount();

    const disabled = renderMulti({
      name: "tags",
      options: OPTIONS,
      disabled: true,
    });
    const trigger = disabled.container.querySelector(
      "[role='combobox']"
    ) as HTMLElement;
    expect(trigger.getAttribute("tabindex")).toBe("-1");
    const placeholder = Array.from(disabled.container.querySelectorAll("span")).find(
      (span) => span.className.includes("select-none")
    ) as HTMLElement;
    for (const token of multiSelectTheme.placeholderDisabled.split(" ")) {
      expect(placeholder.classList.contains(token)).toBe(true);
    }
    fireEvent.click(trigger);
    fireEvent.keyDown(trigger, { key: "Enter" });
    fireEvent.keyDown(trigger, { key: " " });
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(disabled.container.querySelector("[role='listbox']")).toBeNull();
  });

  it("renders the hint and shared field error with described-by ids", () => {
    const control = new RgxFormControl([], {
      validators: [requiredValidator],
    });
    control.markAsTouched();
    const { container, rerender } = renderMulti({
      name: "tags",
      for: "tags-field",
      options: OPTIONS,
      formControl: control,
      hint: "Some hint",
      ariaDescribedBy: "help  tags-field-helper help",
    });
    const trigger = container.querySelector(
      "[role='combobox']"
    ) as HTMLElement;
    expect(trigger.getAttribute("aria-describedby")).toBe(
      "help tags-field-error tags-field-helper"
    );
    expect(trigger.getAttribute("aria-invalid")).toBe("true");
    const alerts = container.querySelectorAll("[role='alert']");
    expect(alerts).toHaveLength(1);
    expect(alerts[0].getAttribute("id")).toBe("tags-field-error");
    expect(container.querySelector("#tags-field-helper")?.textContent).toBe(
      "Some hint"
    );

    rerender({
      name: "tags",
      options: OPTIONS,
      formControl: control,
      hint: "Some hint",
      error: false,
    });
    expect(container.querySelector("[role='alert']")).toBeNull();
    expect(
      container.querySelector("[role='combobox']")?.getAttribute("aria-invalid")
    ).toBeNull();
  });

  it("opens on click enter and space and closes on escape and focusout", () => {
    const { container } = renderMulti({
      name: "tags",
      options: OPTIONS,
    });
    const trigger = container.querySelector(
      "[role='combobox']"
    ) as HTMLElement;
    trigger.focus();
    fireEvent.click(trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    fireEvent.keyDown(trigger, { key: "Escape" });
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(trigger);

    fireEvent.keyDown(trigger, { key: "Enter" });
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    fireEvent.keyDown(trigger, { key: " " });
    expect(trigger.getAttribute("aria-expanded")).toBe("false");

    fireEvent.keyDown(trigger, { key: " " });
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    fireEvent.blur(trigger, { relatedTarget: trigger });
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    fireEvent.blur(trigger, { relatedTarget: document.body });
    expect(trigger.getAttribute("aria-expanded")).toBe("false");

    fireEvent.keyDown(trigger, { key: "Enter" });
    const listbox = container.querySelector("[role='listbox']") as HTMLElement;
    fireEvent.keyDown(listbox, { key: "Escape" });
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
  });

  it("raises the dropdown wrapper to z-30 while open", () => {
    const { container } = renderMulti({ name: "tags", options: OPTIONS });
    const trigger = container.querySelector(
      "[role='combobox']"
    ) as HTMLElement;
    const wrapper = trigger.parentElement?.parentElement as HTMLElement;
    expect(wrapper.classList.contains("z-20")).toBe(true);
    expect(wrapper.classList.contains("z-30")).toBe(false);
    fireEvent.click(trigger);
    expect(wrapper.classList.contains("z-30")).toBe(true);
  });

  it("overrides every theme slot through the theme prop", () => {
    const result = render(
      <RgxServicesProvider>
        <DecafMultiSelect
          name="tags"
          label="Tags"
          options={OPTIONS}
          selected={["a"]}
          hint="Pick tags"
        />
      </RgxServicesProvider>
    );
    fireEvent.click(result.container.querySelector("[role='combobox']")!);
    const rerender = (theme?: Partial<IMultiSelectTheme>) => {
      result.rerender(
        <RgxServicesProvider>
          <DecafMultiSelect
            name="tags"
            label="Tags"
            options={OPTIONS}
            selected={["a"]}
            hint="Pick tags"
            theme={theme}
          />
        </RgxServicesProvider>
      );
    };
    expectThemeOverrideRendered<IMultiSelectTheme>({
      theme: multiSelectTheme,
      rerender,
      container: result.container,
    });
  });
});
