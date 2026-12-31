/**
 * @module tests/unit/components/select.spec
 * @description Proves the `DecafSelect` contract: the native combobox branch and its panel,
 * keyboard model, search threshold and filtering, selection and controlled mode, the clear rule,
 * the read-only branch, the Ionic branch with interface resolution and events, the shared theme
 * override and the `onListenEvent` forwarding.
 */
import React from "react";
import { act, fireEvent, render } from "@testing-library/react";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { RgxMediaService } from "../../../src/lib/services/RgxMediaService";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import { RgxFormControl, RgxFormGroup } from "../../../src/lib/engine/form-controls";
import { RgxCrudFieldHostContext } from "../../../src/lib/engine/form-context";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafSelect,
  resolveSelectInterface,
  type DecafSelectHandle,
  type DecafSelectProps,
} from "../../../src/lib/components/form-elements/select/DecafSelect";
import {
  selectTheme,
  type ISelectTheme,
} from "../../../src/lib/components/form-elements/select/theme";
import en from "../../../src/lib/i18n/data/en.json";
import pt from "../../../src/lib/i18n/data/pt.json";

const originalCache = I18nLoader.cache;

function requiredValidator(control: { value: unknown }) {
  return control.value ? null : { required: true };
}

function renderSelect(
  props: DecafSelectProps = {},
  services: { translate?: RgxTranslateService; media?: RgxMediaService } = {}
) {
  const translate = services.translate ?? new RgxTranslateService("en", "en");
  const wrap = (next: DecafSelectProps) => (
    <RgxServicesProvider
      translateService={translate}
      mediaService={services.media}
    >
      <DecafSelect {...next} />
    </RgxServicesProvider>
  );
  const result = render(wrap(props));
  const rerender = (next: DecafSelectProps = {}) => result.rerender(wrap(next));
  return { ...result, rerender, translate };
}

const OPTIONS = [
  { value: "us", text: "United States" },
  { value: "br", text: "Brazil" },
];

function manyOptions(count: number) {
  return Array.from({ length: count }, (_, index) => ({
    value: `v${index}`,
    text: `Option ${index}`,
  }));
}

function readProp(element: Element, name: string): unknown {
  const prop = (element as unknown as Record<string, unknown>)[name];
  return prop !== undefined ? prop : element.getAttribute(name);
}

describe("DecafSelect", () => {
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

  it("renders the label and the combobox trigger without a native select", () => {
    const { container } = renderSelect({
      name: "country",
      for: "country-field",
      label: "Select Country",
      options: OPTIONS,
      placeholder: "Pick one",
      required: true,
      ariaDescribedBy: "help",
    });
    const trigger = container.querySelector(
      "[role='combobox']"
    ) as HTMLElement;
    expect(trigger).toBeTruthy();
    expect(trigger.id).toBe("country-field");
    expect(trigger.getAttribute("aria-haspopup")).toBe("listbox");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(trigger.hasAttribute("aria-controls")).toBe(false);
    expect(trigger.getAttribute("aria-labelledby")).toBe(
      "country-field-label"
    );
    expect(trigger.getAttribute("aria-required")).toBe("true");
    expect(trigger.getAttribute("aria-describedby")).toBe("help");
    expect(trigger.hasAttribute("aria-activedescendant")).toBe(false);
    expect(trigger.textContent).toContain("Pick one");
    const label = container.querySelector("label") as HTMLElement;
    expect(label.textContent).toContain("Select Country");
    expect(label.id).toBe("country-field-label");
    expect(label.getAttribute("for")).toBe("country-field");
    expect(label.querySelector("span[aria-hidden='true']")?.textContent).toBe(
      "*"
    );
    expect(container.querySelector("select")).toBeNull();
    expect(container.querySelector(".tabler-icon-chevron-down")).toBeTruthy();
    for (const token of selectTheme.trigger.split(" ")) {
      expect(trigger.classList.contains(token)).toBe(true);
    }
  });

  it("renders the translated placeholder and applies aria-describedby ids", () => {
    const control = new RgxFormControl("", {
      validators: [requiredValidator],
    });
    control.markAsTouched();
    const { container } = renderSelect({
      name: "country",
      for: "country-field",
      formControl: control,
      options: OPTIONS,
      placeholder: "component.select.no_selection",
      hint: "Some hint",
      ariaDescribedBy: "help  country-field-helper help",
    });
    const trigger = container.querySelector(
      "[role='combobox']"
    ) as HTMLElement;
    expect(trigger.textContent).toContain("No selection");
    expect(trigger.getAttribute("aria-describedby")).toBe(
      "help country-field-error country-field-helper"
    );
    expect(trigger.getAttribute("aria-invalid")).toBe("true");
    expect(
      container.querySelector("#country-field-helper")?.textContent
    ).toBe("Some hint");
  });

  it("preselected value marks its option selected and a blank empty option shows the generic label", () => {
    const { container, unmount } = renderSelect({
      name: "country",
      options: OPTIONS,
      value: "br",
    });
    const trigger = container.querySelector(
      "[role='combobox']"
    ) as HTMLElement;
    expect(trigger.textContent).toContain("Brazil");
    fireEvent.click(trigger);
    const rows = () =>
      Array.from(container.querySelectorAll("[role='option']"));
    expect(rows().map((row) => row.getAttribute("aria-selected"))).toEqual([
      "false",
      "true",
    ]);
    expect(rows()[1].querySelector(".tabler-icon-check")).toBeTruthy();
    unmount();

    const blank = renderSelect({
      name: "blank",
      options: [
        { value: "", text: "" },
        { value: "a", text: "A" },
      ],
      value: "",
    });
    expect(
      blank.container.querySelector("[role='combobox']")?.textContent
    ).toContain("No selection");
  });

  it("opens the panel and renders the option rows only while open", () => {
    const { container } = renderSelect({ name: "country", options: OPTIONS });
    const trigger = container.querySelector(
      "[role='combobox']"
    ) as HTMLElement;
    expect(container.querySelectorAll("[role='option']").length).toBe(0);
    const inputId = trigger.id;
    fireEvent.click(trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(trigger.getAttribute("aria-controls")).toBe(`${inputId}-listbox`);
    const rows = Array.from(container.querySelectorAll("[role='option']"));
    expect(rows.map((row) => row.textContent?.trim())).toEqual([
      "United States",
      "Brazil",
    ]);
    expect(rows.map((row) => row.id)).toEqual([
      `${inputId}-option-0`,
      `${inputId}-option-1`,
    ]);
    expect(container.querySelector(`#${inputId}-listbox`)?.getAttribute("role")).toBe(
      "listbox"
    );
    fireEvent.click(trigger);
    expect(container.querySelectorAll("[role='option']").length).toBe(0);
    expect(trigger.hasAttribute("aria-controls")).toBe(false);
  });

  it("renders the search box only above six options and filters by rendered text with no-results row", () => {
    const small = renderSelect({ name: "country", options: OPTIONS });
    fireEvent.click(small.container.querySelector("[role='combobox']")!);
    expect(small.container.querySelector("input[type='text']")).toBeNull();
    small.unmount();

    const options = [
      { value: "clear", text: "component.select.clear" },
      ...manyOptions(6),
    ];
    const { container } = renderSelect({ name: "country", options });
    const trigger = container.querySelector(
      "[role='combobox']"
    ) as HTMLElement;
    fireEvent.click(trigger);
    const search = container.querySelector(
      "input[type='text']"
    ) as HTMLInputElement;
    expect(search).toBeTruthy();
    expect(search.getAttribute("aria-label")).toBe("Search options");
    expect(search.getAttribute("aria-controls")).toBe(`${trigger.id}-listbox`);
    expect(document.activeElement).toBe(search);
    expect(trigger.hasAttribute("aria-activedescendant")).toBe(false);

    fireEvent.change(search, { target: { value: "field" } });
    const rows = () =>
      Array.from(container.querySelectorAll("[role='option']"));
    expect(rows().map((row) => row.textContent?.trim())).toEqual([
      "Clear field",
    ]);

    fireEvent.change(search, { target: { value: "zzz" } });
    expect(rows().length).toBe(0);
    const empty = container.querySelector("[role='status']");
    expect(empty?.textContent).toBe("No results found");
  });

  it("follows combobox keyboard model with wrap home end enter escape tab and focusout", () => {
    const onValueChange = jest.fn();
    const { container } = renderSelect({
      name: "country",
      options: OPTIONS,
      onValueChange,
    });
    const trigger = container.querySelector(
      "[role='combobox']"
    ) as HTMLElement;
    trigger.focus();
    fireEvent.keyDown(trigger, { key: "Enter" });
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    const id = trigger.id;
    const activeId = (index: number) => `${id}-option-${index}`;
    expect(trigger.getAttribute("aria-activedescendant")).toBe(activeId(0));
    const activeRow = () =>
      container.querySelectorAll("[role='option']")[
        Number(
          (trigger.getAttribute("aria-activedescendant") ?? "").split("-").pop()
        )
      ];
    expect(activeRow().className).toContain(selectTheme.optionActive);

    fireEvent.keyDown(trigger, { key: "ArrowDown" });
    expect(trigger.getAttribute("aria-activedescendant")).toBe(
      activeId(1)
    );
    fireEvent.keyDown(trigger, { key: "ArrowDown" });
    expect(trigger.getAttribute("aria-activedescendant")).toBe(
      activeId(0)
    );
    fireEvent.keyDown(trigger, { key: "ArrowUp" });
    expect(trigger.getAttribute("aria-activedescendant")).toBe(
      activeId(1)
    );
    fireEvent.keyDown(trigger, { key: "Home" });
    expect(trigger.getAttribute("aria-activedescendant")).toBe(
      activeId(0)
    );
    fireEvent.keyDown(trigger, { key: "End" });
    expect(trigger.getAttribute("aria-activedescendant")).toBe(
      activeId(1)
    );

    fireEvent.keyDown(trigger, { key: "Enter" });
    expect(onValueChange).toHaveBeenCalledWith("br");
    expect(container.querySelectorAll("[role='option']").length).toBe(0);
    expect(trigger.textContent).toContain("Brazil");
    expect(document.activeElement).toBe(trigger);

    fireEvent.keyDown(trigger, { key: " " });
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    fireEvent.keyDown(trigger, { key: "Escape" });
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(trigger);

    fireEvent.keyDown(trigger, { key: "Enter" });
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    fireEvent.keyDown(trigger, { key: "Tab" });
    expect(trigger.getAttribute("aria-expanded")).toBe("false");

    fireEvent.keyDown(trigger, { key: "Enter" });
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    fireEvent.blur(trigger, { relatedTarget: trigger });
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    fireEvent.blur(trigger, { relatedTarget: document.body });
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
  });

  it("puts the caller className on the root flex item in the editable and readonly branches", () => {
    const editable = renderSelect({
      options: OPTIONS,
      label: "Country",
      className: "min-w-0 flex-1",
    });
    const root = editable.container.querySelector(
      ".dcf-select-component"
    ) as HTMLElement;
    expect(root.classList.contains("min-w-0")).toBe(true);
    expect(root.classList.contains("flex-1")).toBe(true);

    const readonly = renderSelect({
      options: OPTIONS,
      label: "Country",
      value: "br",
      operation: "read",
      className: "min-w-0 flex-1",
    });
    const readonlyRoot = readonly.container.querySelector(
      ".dcf-select-component"
    ) as HTMLElement;
    expect(readonlyRoot.classList.contains("min-w-0")).toBe(true);
    expect(readonlyRoot.classList.contains("flex-1")).toBe(true);
  });

  it("never opens when disabled or readonly and renders the readonly branch", () => {
    const { container, unmount } = renderSelect({
      name: "country",
      options: OPTIONS,
      disabled: true,
    });
    const trigger = container.querySelector(
      "[role='combobox']"
    ) as HTMLElement;
    expect(trigger.getAttribute("aria-disabled")).toBe("true");
    expect(trigger.getAttribute("tabindex")).toBe("-1");
    fireEvent.click(trigger);
    fireEvent.keyDown(trigger, { key: "Enter" });
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(container.querySelectorAll("[role='option']").length).toBe(0);
    unmount();

    const readonly = renderSelect({
      name: "country",
      options: OPTIONS,
      value: "br",
      operation: "read",
      label: "Country",
      required: true,
    });
    expect(readonly.container.querySelector("[role='combobox']")).toBeNull();
    expect(readonly.container.querySelector("ion-select")).toBeNull();
    expect(readonly.container.textContent).toContain("Country");
    expect(readonly.container.textContent).toContain("Brazil");
    expect(
      readonly.container.querySelector("label span[aria-hidden='true']")
    ).toBeNull();

    readonly.rerender({
      name: "country",
      options: OPTIONS,
      value: "br",
      operation: "delete",
    });
    expect(readonly.container.textContent).toContain("Brazil");
    readonly.rerender({
      name: "country",
      options: OPTIONS,
      operation: "delete",
    });
    expect(readonly.container.textContent).toBe("-");
    readonly.rerender({
      name: "country",
      options: [{ value: "x", text: "component.select.clear" }],
      value: "x",
      readonly: true,
    });
    expect(readonly.container.textContent).toContain("Clear field");
    expect(readonly.container.textContent).not.toContain("component.select.clear");
    readonly.unmount();
  });

  it("ignores disabled options and disabled option rows", () => {
    const onValueChange = jest.fn();
    const onChange = jest.fn();
    const { container } = renderSelect({
      name: "country",
      options: [
        { value: "a", text: "A", disabled: true },
        { value: "b", text: "B" },
      ],
      onValueChange,
      onChange,
    });
    const trigger = container.querySelector(
      "[role='combobox']"
    ) as HTMLElement;
    fireEvent.click(trigger);
    const rows = Array.from(container.querySelectorAll("[role='option']"));
    expect(rows[0].getAttribute("aria-disabled")).toBe("true");
    for (const token of selectTheme.optionDisabled.split(" ")) {
      expect(rows[0].classList.contains(token)).toBe(true);
    }
    fireEvent.click(rows[0]);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(onChange).not.toHaveBeenCalled();
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(rows[1]);
    expect(onValueChange).toHaveBeenCalledWith("b");
  });

  it("selects an option updates value and control emits change and closes", () => {
    const control = new RgxFormControl();
    const onValueChange = jest.fn();
    const onChange = jest.fn();
    const onListenEvent = jest.fn();
    const { container } = renderSelect({
      name: "country",
      for: "country-field",
      options: OPTIONS,
      formControl: control,
      onValueChange,
      onChange,
      onListenEvent,
    });
    const trigger = container.querySelector(
      "[role='combobox']"
    ) as HTMLElement;
    fireEvent.click(trigger);
    fireEvent.click(
      container.querySelectorAll("[role='option']")[1] as HTMLElement
    );
    expect(control.value).toBe("br");
    expect(control.dirty).toBe(true);
    expect(onValueChange).toHaveBeenCalledWith("br");
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0].value).toBe("br");
    expect(onChange.mock.calls[0][0].event).toBeTruthy();
    expect(onListenEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "changeEvent",
        component: "DecafSelect",
        value: "br",
      })
    );
    expect(container.querySelectorAll("[role='option']").length).toBe(0);
    expect(trigger.textContent).toContain("Brazil");
    expect(document.activeElement).toBe(trigger);
  });

  it("keeps non-string option values and emits the original value", () => {
    const onChange = jest.fn();
    const onValueChange = jest.fn();
    const { container } = renderSelect({
      name: "number",
      options: [
        { value: 1, text: "One" },
        { value: 2, text: "Two" },
      ],
      onChange,
      onValueChange,
    });
    fireEvent.click(container.querySelector("[role='combobox']")!);
    fireEvent.click(
      container.querySelectorAll("[role='option']")[1] as HTMLElement
    );
    expect(onValueChange).toHaveBeenCalledWith(2);
    expect(onChange.mock.calls[0][0].value).toBe(2);
  });

  it("controlled mode emits the requested value and keeps the host value", () => {
    const control = new RgxFormControl("br");
    const onChange = jest.fn();
    const onValueChange = jest.fn();
    const onListenEvent = jest.fn();
    const { container } = renderSelect({
      name: "country",
      options: OPTIONS,
      formControl: control,
      controlled: true,
      onChange,
      onValueChange,
      onListenEvent,
    });
    const trigger = container.querySelector(
      "[role='combobox']"
    ) as HTMLElement;
    expect(trigger.textContent).toContain("Brazil");
    fireEvent.click(trigger);
    fireEvent.click(
      container.querySelectorAll("[role='option']")[0] as HTMLElement
    );
    expect(onChange.mock.calls[0][0].value).toBe("us");
    expect(onListenEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "changeEvent",
        component: "DecafSelect",
        value: "us",
      })
    );
    expect(onValueChange).not.toHaveBeenCalled();
    expect(control.value).toBe("br");
    expect(control.dirty).toBe(false);
    expect(trigger.textContent).toContain("Brazil");
  });

  it("renders the clear button only per the clear rule and clears value and control", () => {
    const control = new RgxFormControl("br");
    const onValueChange = jest.fn();
    const { container, unmount } = renderSelect({
      name: "country",
      options: OPTIONS,
      value: "br",
      formControl: control,
      onValueChange,
    });
    const clear = () =>
      container.querySelector("button[type='button']") as HTMLButtonElement | null;
    expect(clear()).toBeTruthy();
    expect(clear()!.getAttribute("aria-label")).toBe("Clear field");
    for (const token of selectTheme.clearButton.split(" ")) {
      expect(clear()!.classList.contains(token)).toBe(true);
    }
    const trigger = container.querySelector(
      "[role='combobox']"
    ) as HTMLElement;
    for (const token of selectTheme.triggerClearable.split(" ")) {
      expect(trigger.classList.contains(token)).toBe(true);
    }
    fireEvent.click(clear()!);
    expect(control.value).toBeNull();
    expect(control.dirty).toBe(true);
    expect(onValueChange).toHaveBeenCalledWith(undefined);
    expect(
      container.querySelector("[role='combobox']")?.textContent
    ).toContain("Select");
    unmount();

    const hiddenCases: DecafSelectProps[] = [
      { name: "c", options: OPTIONS, value: "br", required: true },
      { name: "c", options: OPTIONS, value: "br", disableClear: true },
      { name: "c", options: OPTIONS, value: "br", disabled: true },
      { name: "c", options: OPTIONS },
    ];
    for (const props of hiddenCases) {
      const rendered = renderSelect(props);
      expect([
        JSON.stringify(props),
        rendered.container.querySelector("button"),
      ]).toEqual([JSON.stringify(props), null]);
      rendered.unmount();
    }

    const requiredClear = renderSelect({
      name: "c",
      options: OPTIONS,
      value: "br",
      required: true,
      clearInput: true,
    });
    expect(requiredClear.container.querySelector("button")).toBeTruthy();
    requiredClear.unmount();

    const readonlyControl = renderSelect({
      name: "country",
      options: OPTIONS,
      value: "br",
      formControl: new RgxFormControl("br"),
      readonly: true,
    });
    expect(readonlyControl.container.querySelector("button")).toBeNull();
    readonlyControl.unmount();
  });

  it("raises the panel to the top layer and keeps the absolute fallback", () => {
    const showPopover = jest.fn();
    const hidePopover = jest.fn();
    const proto = HTMLElement.prototype as unknown as Record<string, unknown>;
    const originalShow = proto["showPopover"];
    const originalHide = proto["hidePopover"];
    proto["showPopover"] = showPopover;
    proto["hidePopover"] = hidePopover;
    try {
      const { container } = renderSelect({
        name: "country",
        options: OPTIONS,
      });
      const trigger = container.querySelector(
        "[role='combobox']"
      ) as HTMLElement;
      fireEvent.click(trigger);
      const panel = container.querySelector("[role='listbox']")!
        .parentElement as HTMLElement;
      expect(showPopover).toHaveBeenCalled();
      expect(panel.getAttribute("popover")).toBe("manual");
      expect(panel.style.position).toBe("fixed");
      for (const token of selectTheme.dropdown.split(" ")) {
        expect(panel.classList.contains(token)).toBe(true);
      }
      expect(panel.classList.contains(selectTheme.dropdownGap)).toBe(true);
      expect(panel.classList.contains("absolute")).toBe(true);
      fireEvent.click(trigger);
      expect(hidePopover).toHaveBeenCalled();
      expect(panel.hasAttribute("popover")).toBe(false);
    } finally {
      if (originalShow === undefined) delete proto["showPopover"];
      else proto["showPopover"] = originalShow;
      if (originalHide === undefined) delete proto["hidePopover"];
      else proto["hidePopover"] = originalHide;
    }
  });

  it("tracks the open and dismiss events and the ref handle open close toggle", async () => {
    const onOpen = jest.fn();
    const onDismiss = jest.fn();
    const onListenEvent = jest.fn();
    const ref = React.createRef<DecafSelectHandle>();
    const { container } = renderSelect({
      name: "country",
      options: OPTIONS,
      ref,
      onOpen,
      onDismiss,
      onListenEvent,
    });
    const trigger = container.querySelector(
      "[role='combobox']"
    ) as HTMLElement;
    fireEvent.click(trigger);
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(onListenEvent).toHaveBeenCalledWith(
      expect.objectContaining({ name: "openEvent", component: "DecafSelect" })
    );
    fireEvent.click(trigger);
    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(onListenEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "dismissEvent",
        component: "DecafSelect",
      })
    );

    await act(async () => {
      await ref.current!.open();
    });
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(onOpen).toHaveBeenCalledTimes(2);
    await act(async () => {
      await ref.current!.close();
    });
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(onDismiss).toHaveBeenCalledTimes(2);
    act(() => {
      ref.current!.toggleDropdown();
    });
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    await act(async () => {
      await ref.current!.close();
    });
    expect(onDismiss).toHaveBeenCalledTimes(3);
  });

  it("resolves the ionic interface scheme with ten and one option boundaries", () => {
    expect(resolveSelectInterface("popover", 11)).toBe("modal");
    expect(resolveSelectInterface("popover", 10)).toBe("popover");
    expect(resolveSelectInterface("alert", 11)).toBe("alert");
    expect(resolveSelectInterface("action-sheet", 11)).toBe("action-sheet");
    expect(resolveSelectInterface("popover", 1)).toBe("popover");
    expect(resolveSelectInterface("alert", 1)).toBe("popover");
    expect(resolveSelectInterface("action-sheet", 2)).toBe("action-sheet");
  });

  it("renders IonSelect with options interface options and state classes when native is false", () => {
    const { container, rerender, unmount } = renderSelect({
      name: "country",
      for: "country-field",
      native: false,
      label: "Country",
      options: OPTIONS,
      value: "br",
      required: true,
      clearInput: true,
      interfaceOptions: { other: "value" },
      cancelText: "Cancel",
      okText: "OK",
      selectedText: "Chosen",
      placeholder: "Pick one",
    });
    const select = () =>
      container.querySelector("ion-select") as HTMLElement;
    expect(select()).toBeTruthy();
    expect(container.querySelector("[role='combobox']")).toBeNull();
    expect(select().id).toBe("country-field");
    expect(select().getAttribute("aria-required")).toBe("true");
    expect(readProp(select(), "interface")).toBe("popover");
    expect(readProp(select(), "interfaceOptions")).toEqual({
      cssClass: "dcf-select-popover",
      other: "value",
    });
    expect(readProp(select(), "value")).toBe("br");
    expect(readProp(select(), "cancelText")).toBe("Cancel");
    expect(readProp(select(), "okText")).toBe("OK");
    expect(readProp(select(), "selectedText")).toBe("Chosen");
    expect(readProp(select(), "placeholder")).toBe("Pick one");
    expect(readProp(select(), "name")).toBe("country");
    const options = Array.from(
      container.querySelectorAll("ion-select-option")
    );
    expect(options.map((option) => option.textContent?.trim())).toEqual([
      "United States",
      "Brazil",
    ]);
    expect(options.map((option) => readProp(option, "value"))).toEqual([
      "us",
      "br",
    ]);
    expect(select().classList.contains("dcf-select")).toBe(true);
    expect(select().classList.contains("dcf-select-clearable")).toBe(true);
    expect(container.querySelector("button[aria-label='Clear field']")).toBeTruthy();
    expect(container.querySelector(".tabler-icon-chevron-down")).toBeTruthy();

    rerender({
      name: "country",
      native: false,
      options: OPTIONS,
      error: true,
      ariaDescribedBy: "help",
    });
    expect(select().classList.contains("dcf-select-error")).toBe(true);
    expect(select().getAttribute("aria-invalid")).toBe("true");
    expect(select().getAttribute("aria-describedby")).toBe("help");

    rerender({
      name: "country",
      native: false,
      options: OPTIONS,
      success: true,
    });
    expect(select().classList.contains("dcf-select-success")).toBe(true);
    expect(select().classList.contains("dcf-select-error")).toBe(false);

    rerender({
      name: "country",
      native: false,
      options: OPTIONS,
      disabled: true,
    });
    expect(select().classList.contains("dcf-select-disabled")).toBe(true);
    expect(readProp(select(), "disabled")).toBe(true);
    unmount();

    const eleven = renderSelect({
      name: "many",
      native: false,
      options: manyOptions(11),
    });
    expect(readProp(eleven.container.querySelector("ion-select")!, "interface")).toBe(
      "modal"
    );
    eleven.rerender({
      name: "many",
      native: false,
      options: manyOptions(1),
      interface: "alert",
    });
    expect(readProp(eleven.container.querySelector("ion-select")!, "interface")).toBe(
      "popover"
    );
    eleven.unmount();

    const caller = renderSelect({
      name: "caller",
      native: false,
      options: OPTIONS,
      interfaceOptions: { cssClass: "custom-class" },
    });
    expect(
      readProp(caller.container.querySelector("ion-select")!, "interfaceOptions")
    ).toEqual({ cssClass: "custom-class" });
  });

  it("updates value and emits change from ionChange and forwards ionFocus and ionBlur", () => {
    const control = new RgxFormControl();
    const onValueChange = jest.fn();
    const onChange = jest.fn();
    const onFocus = jest.fn();
    const onBlur = jest.fn();
    const onCancel = jest.fn();
    const onDismiss = jest.fn();
    const onListenEvent = jest.fn();
    const { container } = renderSelect({
      name: "country",
      native: false,
      options: OPTIONS,
      formControl: control,
      onValueChange,
      onChange,
      onFocus,
      onBlur,
      onCancel,
      onDismiss,
      onListenEvent,
    });
    const select = container.querySelector("ion-select") as HTMLElement;
    fireEvent(
      select,
      new CustomEvent("ionChange", {
        detail: { value: "br" },
        bubbles: true,
      })
    );
    expect(control.value).toBe("br");
    expect(control.dirty).toBe(true);
    expect(onValueChange).toHaveBeenCalledWith("br");
    expect(onChange.mock.calls[0][0].value).toBe("br");
    expect(onListenEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "changeEvent",
        component: "DecafSelect",
        value: "br",
      })
    );
    fireEvent(select, new CustomEvent("ionFocus", { bubbles: true }));
    expect(onFocus).toHaveBeenCalledTimes(1);
    expect(onListenEvent).toHaveBeenCalledWith(
      expect.objectContaining({ name: "focusEvent", component: "DecafSelect" })
    );
    fireEvent(select, new CustomEvent("ionBlur", { bubbles: true }));
    expect(control.touched).toBe(true);
    expect(onBlur).toHaveBeenCalledTimes(1);
    expect(onListenEvent).toHaveBeenCalledWith(
      expect.objectContaining({ name: "blurEvent", component: "DecafSelect" })
    );
    fireEvent(select, new CustomEvent("ionCancel", { bubbles: true }));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onListenEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "cancelEvent",
        component: "DecafSelect",
      })
    );
    fireEvent(select, new CustomEvent("ionDismiss", { bubbles: true }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("writes the bound group control when no control is forwarded", () => {
    const group = new RgxFormGroup({ country: new RgxFormControl() });
    const { container } = renderSelect({
      name: "country",
      formGroup: group,
      options: OPTIONS,
    });
    expect(container.querySelector("[role='combobox']")).toBeTruthy();
    fireEvent.click(container.querySelector("[role='combobox']")!);
    fireEvent.click(
      container.querySelectorAll("[role='option']")[0] as HTMLElement
    );
    expect(group.get("country")?.value).toBe("us");
    expect(group.get("country")?.dirty).toBe(true);
  });

  it("keeps the described-by order and crud-field host error rule", () => {
    const control = new RgxFormControl("", {
      validators: [requiredValidator],
    });
    control.markAsTouched();
    const { container } = render(
      <RgxServicesProvider>
        <RgxCrudFieldHostContext.Provider
          value={{ inputId: () => "host-base" }}
        >
          <DecafSelect
            name="country"
            options={OPTIONS}
            formControl={control}
            ariaDescribedBy="host-base-helper extra"
          />
        </RgxCrudFieldHostContext.Provider>
      </RgxServicesProvider>
    );
    const trigger = container.querySelector(
      "[role='combobox']"
    ) as HTMLElement;
    expect(trigger.getAttribute("aria-describedby")).toBe(
      "extra host-base-error host-base-helper"
    );
    expect(container.querySelector("[role='alert']")).toBeNull();
  });

  it("overrides every theme slot through the theme prop", () => {
    const result = render(
      <RgxServicesProvider>
        <DecafSelect
          name="country"
          label="Country"
          options={OPTIONS}
          value="br"
          hint="Pick a country"
        />
      </RgxServicesProvider>
    );
    fireEvent.click(result.container.querySelector("[role='combobox']")!);
    const rerender = (theme?: Partial<ISelectTheme>) => {
      result.rerender(
        <RgxServicesProvider>
          <DecafSelect
            name="country"
            label="Country"
            options={OPTIONS}
            value="br"
            hint="Pick a country"
            theme={theme}
          />
        </RgxServicesProvider>
      );
    };
    expectThemeOverrideRendered<ISelectTheme>({
      theme: selectTheme,
      rerender,
      container: result.container,
    });
  });
});
