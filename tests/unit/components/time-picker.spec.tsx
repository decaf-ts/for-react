/**
 * @module tests/unit/components/time-picker.spec
 * @description Proves the `DecafTimePicker` contract with a mocked Flatpickr engine: lazy
 * time-only initialization and H:i emission, defaultTime read once, clear rules, destruction,
 * label/aria/icon rendering, branches, `onListenEvent` forwarding and the theme override.
 */
import React from "react";
import { act, fireEvent, render, waitFor } from "@testing-library/react";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import { RgxFormControl, RgxFormGroup } from "../../../src/lib/engine/form-controls";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafTimePicker,
  type DecafTimePickerProps,
} from "../../../src/lib/components/form-elements/time-picker/DecafTimePicker";
import {
  timePickerTheme,
  type ITimePickerTheme,
} from "../../../src/lib/components/form-elements/time-picker/theme";
import en from "../../../src/lib/i18n/data/en.json";
import pt from "../../../src/lib/i18n/data/pt.json";

const mockFlatpickrCalls: Array<{
  input: HTMLInputElement;
  config: Record<string, any>;
  instance: Record<string, any>;
}> = [];

jest.mock("flatpickr", () => ({
  __esModule: true,
  default: jest.fn((input: HTMLInputElement, config: Record<string, any>) => {
    const instance: Record<string, any> = {
      input,
      config,
      set: jest.fn((key: string, value: unknown) => {
        instance.config[key] = value;
      }),
      parseDate: jest.fn(),
      clear: jest.fn(() => {
        input.value = "";
      }),
      destroy: jest.fn(),
    };
    mockFlatpickrCalls.push({ input, config, instance });
    return instance;
  }),
}));

const originalCache = I18nLoader.cache;

function renderTimePicker(
  props: DecafTimePickerProps = {},
  translate = new RgxTranslateService("en", "en")
) {
  const wrap = (next: DecafTimePickerProps) => (
    <RgxServicesProvider translateService={translate}>
      <DecafTimePicker {...next} />
    </RgxServicesProvider>
  );
  const result = render(wrap(props));
  const rerender = (next: DecafTimePickerProps = {}) =>
    result.rerender(wrap(next));
  return { ...result, rerender, translate };
}

async function waitForPicker(): Promise<{
  config: Record<string, any>;
  instance: Record<string, any>;
}> {
  await waitFor(() => {
    expect(mockFlatpickrCalls.length).toBe(1);
  });
  return mockFlatpickrCalls[0];
}

function requiredValidator(control: { value: unknown }) {
  return control.value ? null : { required: true };
}

describe("DecafTimePicker", () => {
  beforeEach(() => {
    mockFlatpickrCalls.length = 0;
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

  it("initializes flatpickr in time-only mode and emits H:i values", async () => {
    expect(mockFlatpickrCalls.length).toBe(0);
    const control = new RgxFormControl();
    const onValueChange = jest.fn();
    const onChange = jest.fn();
    const onTimeChange = jest.fn();
    const { container } = renderTimePicker({
      name: "start",
      formControl: control,
      onValueChange,
      onChange,
      onTimeChange,
    });
    const { config, instance } = await waitForPicker();
    expect(config.enableTime).toBe(true);
    expect(config.noCalendar).toBe(true);
    expect(config.dateFormat).toBe("H:i");
    expect(config.time_24hr).toBe(false);
    expect(config.minuteIncrement).toBe(1);
    expect(config.defaultDate).toBeUndefined();
    expect(instance.input).toBe(
      container.querySelector("input") as HTMLInputElement
    );
    act(() => {
      config.onChange([], "14:30");
    });
    expect(control.value).toBe("14:30");
    expect(control.dirty).toBe(true);
    expect(onValueChange).toHaveBeenCalledWith("14:30");
    expect(onChange.mock.calls[0][0].value).toBe("14:30");
    expect(onTimeChange).toHaveBeenCalledWith("14:30");
  });

  it("reads defaultTime only at initialization", async () => {
    const { rerender } = renderTimePicker({
      name: "start",
      defaultTime: "09:00",
      value: "10:30",
    });
    const { config } = await waitForPicker();
    expect(config.defaultDate).toBe("09:00");
    rerender({
      name: "start",
      defaultTime: "16:45",
      value: "10:30",
    });
    await new Promise((resolve) => setTimeout(resolve, 5));
    expect(mockFlatpickrCalls.length).toBe(1);
    expect(config.defaultDate).toBe("09:00");
  });

  it("renders the clear button per the clear rule and clears flatpickr", async () => {
    const control = new RgxFormControl("09:00");
    const onValueChange = jest.fn();
    const { container } = renderTimePicker({
      name: "start",
      formControl: control,
      onValueChange,
    });
    const { instance } = await waitForPicker();
    const clear = () =>
      container.querySelector(
        "button[type='button']"
      ) as HTMLButtonElement | null;
    expect(clear()).toBeTruthy();
    expect(clear()!.getAttribute("aria-label")).toBe("Clear time");
    for (const token of timePickerTheme.clearButton.split(" ")) {
      expect(clear()!.classList.contains(token)).toBe(true);
    }
    const input = container.querySelector("input") as HTMLInputElement;
    expect(
      input.classList.contains(timePickerTheme.controlClearable)
    ).toBe(true);
    fireEvent.click(clear()!);
    expect(control.value).toBeNull();
    expect(control.dirty).toBe(true);
    expect(onValueChange).toHaveBeenCalledWith(undefined);
    expect(instance.clear).toHaveBeenCalledTimes(1);
    expect(input.value).toBe("");

    const hiddenCases: DecafTimePickerProps[] = [
      { name: "t", value: "09:00", required: true },
      { name: "t", value: "09:00", disableClear: true },
      { name: "t", value: "09:00", disabled: true },
      { name: "t" },
    ];
    for (const props of hiddenCases) {
      mockFlatpickrCalls.length = 0;
      const rendered = renderTimePicker(props);
      expect([
        JSON.stringify(props),
        rendered.container.querySelector("button"),
      ]).toEqual([JSON.stringify(props), null]);
      rendered.unmount();
    }
    mockFlatpickrCalls.length = 0;
    const requiredClear = renderTimePicker({
      name: "t",
      value: "09:00",
      required: true,
      clearInput: true,
    });
    expect(requiredClear.container.querySelector("button")).toBeTruthy();
  });

  it("destroys the flatpickr instance on unmount", async () => {
    const { unmount } = renderTimePicker({ name: "start" });
    const { instance } = await waitForPicker();
    unmount();
    expect(instance.destroy).toHaveBeenCalledTimes(1);
    expect(mockFlatpickrCalls.length).toBe(1);
  });

  it("renders label required aria described-by and the clock icon", async () => {
    const control = new RgxFormControl("", {
      validators: [requiredValidator],
    });
    control.markAsTouched();
    const { container } = renderTimePicker({
      name: "start",
      for: "time-field",
      label: "Start time",
      formControl: control,
      required: true,
      placeholder: "Pick a time",
      hint: "Some hint",
      ariaDescribedBy: "help time-field-helper help",
    });
    await waitForPicker();
    const input = container.querySelector("input") as HTMLInputElement;
    expect(input.id).toBe("time-field");
    expect(input.placeholder).toBe("Pick a time");
    expect(input.readOnly).toBe(false);
    expect(input.disabled).toBe(false);
    expect(input.getAttribute("aria-required")).toBe("true");
    expect(input.hasAttribute("required")).toBe(false);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.getAttribute("aria-describedby")).toBe(
      "help time-field-error time-field-helper"
    );
    for (const token of timePickerTheme.control.split(" ")) {
      expect(input.classList.contains(token)).toBe(true);
    }
    expect(container.querySelector(".tabler-icon-clock")).toBeTruthy();
    const label = container.querySelector("label") as HTMLElement;
    expect(label.textContent).toContain("Start time");
    expect(label.getAttribute("for")).toBe("time-field");
    expect(label.querySelector("span[aria-hidden='true']")?.textContent).toBe(
      "*"
    );
    expect(container.querySelectorAll("[role='alert']")).toHaveLength(1);
    expect(container.querySelector("#time-field-helper")?.textContent).toBe(
      "Some hint"
    );
  });

  it("renders the readonly branch and the form and standalone branches", async () => {
    const read = renderTimePicker({
      name: "start",
      label: "Start time",
      value: "09:30",
      operation: "read",
      required: true,
    });
    expect(read.container.querySelector("input")).toBeNull();
    expect(mockFlatpickrCalls.length).toBe(0);
    expect(read.container.textContent).toContain("Start time");
    expect(read.container.textContent).toContain("09:30");
    expect(
      read.container.querySelector("label span[aria-hidden='true']")
    ).toBeNull();
    expect(
      read.container
        .firstElementChild!.classList.contains("space-y-1")
    ).toBe(true);
    read.unmount();

    const empty = renderTimePicker({
      name: "start",
      operation: "delete",
    });
    expect(empty.container.textContent).toBe("-");
    empty.unmount();

    mockFlatpickrCalls.length = 0;
    const standalone = renderTimePicker({
      name: "start",
      label: "Start time",
      value: "09:30",
      hint: "Pick a time",
    });
    await waitForPicker();
    const findWith = (classes: string): HTMLElement | null =>
      Array.from(standalone.container.querySelectorAll("*")).find(
        (element) =>
          classes
            .split(" ")
            .filter(Boolean)
            .every((token) => element.classList.contains(token))
      ) as HTMLElement | null;
    expect(findWith(timePickerTheme.group.standalone)).toBeTruthy();
    expect(findWith(timePickerTheme.inputWrap)).toBeTruthy();
    expect(findWith(timePickerTheme.clearButton)).toBeTruthy();
    expect(findWith(timePickerTheme.iconWrap)).toBeTruthy();
    expect(findWith(timePickerTheme.icon)).toBeTruthy();
    expect(findWith(timePickerTheme.hint)).toBeTruthy();
    expect(standalone.container.querySelector("[role='alert']")).toBeNull();
    standalone.unmount();

    mockFlatpickrCalls.length = 0;
    const group = new RgxFormGroup({ start: new RgxFormControl("") });
    const form = renderTimePicker({
      name: "start",
      formGroup: group,
      value: "09:30",
    });
    await waitForPicker();
    const groupElement = Array.from(
      form.container.querySelectorAll("*")
    ).find((element) =>
      timePickerTheme.group.form
        .split(" ")
        .every((token) => element.classList.contains(token))
    );
    expect(groupElement).toBeTruthy();
    expect(form.container.querySelector("input")).toBeTruthy();
  });

  it("forwards change and timeChange through onListenEvent", async () => {
    const onListenEvent = jest.fn();
    renderTimePicker({
      name: "start",
      onListenEvent,
    });
    const { config } = await waitForPicker();
    act(() => {
      config.onChange([], "14:30");
    });
    expect(onListenEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "changeEvent",
        component: "DecafTimePicker",
        value: "14:30",
      })
    );
    expect(onListenEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "timeChangeEvent",
        component: "DecafTimePicker",
        value: "14:30",
      })
    );
  });

  it("overrides every theme slot through the theme prop", async () => {
    const result = render(
      <RgxServicesProvider>
        <DecafTimePicker
          name="start"
          label="Start time"
          value="09:30"
          placeholder="Pick a time"
          hint="Hint"
        />
      </RgxServicesProvider>
    );
    await waitFor(() => {
      expect(mockFlatpickrCalls.length).toBe(1);
    });
    const rerender = (theme?: Partial<ITimePickerTheme>) => {
      result.rerender(
        <RgxServicesProvider>
          <DecafTimePicker
            name="start"
            label="Start time"
            value="09:30"
            placeholder="Pick a time"
            hint="Hint"
            theme={theme}
          />
        </RgxServicesProvider>
      );
    };
    expectThemeOverrideRendered<ITimePickerTheme>({
      theme: timePickerTheme,
      rerender,
      container: result.container,
    });
  });
});
