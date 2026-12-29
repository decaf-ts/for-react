/**
 * @module tests/unit/components/date-picker.spec
 * @description Proves the `DecafDatePicker` contract with a mocked Flatpickr engine: lazy
 * initialization config and locale alt formats, language re-application, destruction, typed
 * commit on Enter/blur, invalid typed-text retention, clear rules, visible alt-input attributes,
 * branches and icons, read branch, `onListenEvent` forwarding and the theme override.
 */
import React from "react";
import { act, fireEvent, render, waitFor } from "@testing-library/react";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import { RgxFormControl, RgxFormGroup } from "../../../src/lib/engine/form-controls";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafDatePicker,
  type DecafDatePickerProps,
} from "../../../src/lib/components/form-elements/date-picker/DecafDatePicker";
import {
  datePickerTheme,
  type IDatePickerTheme,
} from "../../../src/lib/components/form-elements/date-picker/theme";
import en from "../../../src/lib/i18n/data/en.json";
import pt from "../../../src/lib/i18n/data/pt.json";

const mockFlatpickrCalls: Array<{
  input: HTMLInputElement;
  config: Record<string, any>;
  instance: Record<string, any>;
}> = [];

jest.mock("flatpickr/dist/l10n/pt", () => ({
  __esModule: true,
  Portuguese: { name: "pt" },
  default: { name: "pt" },
}));

jest.mock("flatpickr", () => ({
  __esModule: true,
  default: jest.fn((input: HTMLInputElement, config: Record<string, any>) => {
    input.type = "hidden";
    const altInput = document.createElement("input");
    altInput.type = "text";
    altInput.className = "flatpickr-input form-control input";
    if (input.parentNode) input.parentNode.appendChild(altInput);
    const parse = (value: string, format: string): Date | undefined => {
      const text = value.trim();
      const separator = format.includes("/") ? "/" : "-";
      const parts = text.split(separator).map(Number);
      if (parts.length !== 3 || parts.some(Number.isNaN)) return undefined;
      const [a, b, c] = parts;
      let month: number;
      let day: number;
      let year: number;
      if (format === "m/d/Y") {
        month = a;
        day = b;
        year = c;
      } else if (format === "d/m/Y") {
        month = b;
        day = a;
        year = c;
      } else {
        return undefined;
      }
      if (month < 1 || month > 12 || day < 1 || day > 31) return undefined;
      const date = new Date(Date.UTC(year, month - 1, day));
      if (
        date.getUTCMonth() !== month - 1 ||
        date.getUTCDate() !== day
      ) {
        return undefined;
      }
      return date;
    };
    const formatIso = (date: Date): string =>
      `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(
        2,
        "0"
      )}-${String(date.getUTCDate()).padStart(2, "0")}`;
    const instance: Record<string, any> = {
      input,
      altInput,
      config,
      selectedDates: [] as Date[],
      set: jest.fn((key: string, value: unknown) => {
        instance.config[key] = value;
      }),
      parseDate: jest.fn((value: string, format: string) =>
        parse(value, format)
      ),
      clear: jest.fn(() => {
        instance.selectedDates = [];
        altInput.value = "";
        input.value = "";
      }),
      destroy: jest.fn(() => {
        altInput.remove();
        input.type = "text";
      }),
    };
    const commit = (): void => {
      const date = parse(
        altInput.value,
        String(instance.config.altFormat)
      );

      if (!date) {
        config.onChange?.([], "", instance);
        return;
      }
      const iso = formatIso(date);
      instance.selectedDates = [date];
      input.value = iso;
      config.onChange?.([date], iso, instance);
    };
    altInput.addEventListener("keydown", (event: KeyboardEvent) => {
      if (event.key !== "Enter") return;
      commit();
    });
    altInput.addEventListener("blur", () => commit());
    mockFlatpickrCalls.push({ input, config, instance });
    config.onReady?.([], "", instance);
    return instance;
  }),
}));

const originalCache = I18nLoader.cache;

function renderDatePicker(
  props: DecafDatePickerProps = {},
  translate = new RgxTranslateService("en", "en")
) {
  const wrap = (next: DecafDatePickerProps) => (
    <RgxServicesProvider translateService={translate}>
      <DecafDatePicker {...next} />
    </RgxServicesProvider>
  );
  const result = render(wrap(props));
  const rerender = (next: DecafDatePickerProps = {}) =>
    result.rerender(wrap(next));
  return { ...result, rerender, translate };
}

function visibleInput(container: HTMLElement): HTMLInputElement {
  const input = container.querySelector(
    "input:not([type='hidden'])"
  ) as HTMLInputElement | null;
  expect(input).toBeTruthy();
  return input!;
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

describe("DecafDatePicker", () => {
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

  it("initializes flatpickr with the reference config and alt format per language", async () => {
    expect(mockFlatpickrCalls.length).toBe(0);
    const english = renderDatePicker({
      name: "dob",
      label: "DOB",
      placeholder: "Pick a date",
      mode: "range",
      defaultDate: "2024-06-15",
      hint: "Hint",
    });
    const { config } = await waitForPicker();
    expect(config.mode).toBe("range");
    expect(config.static).toBe(true);
    expect(config.monthSelectorType).toBe("static");
    expect(config.dateFormat).toBe("Y-m-d");
    expect(config.altInput).toBe(true);
    expect(config.altFormat).toBe("m/d/Y");
    expect(config.allowInput).toBe(true);
    expect(config.locale).toBe("default");
    expect(config.defaultDate).toBe("2024-06-15");
    expect(typeof config.onChange).toBe("function");
    expect(typeof config.onReady).toBe("function");
    expect(typeof config.onClose).toBe("function");
    const visible = visibleInput(english.container);
    expect(visible.placeholder).toBe("Pick a date");
    expect(visible.readOnly).toBe(false);
    english.unmount();

    mockFlatpickrCalls.length = 0;
    const portuguese = renderDatePicker(
      { name: "dob", defaultDate: "2024-06-15" },
      new RgxTranslateService("pt", "pt")
    );
    const ptCall = await waitForPicker();
    expect(ptCall.config.altFormat).toBe("d/m/Y");
    expect(ptCall.config.locale).toEqual({ name: "pt" });
    expect(ptCall.config.mode).toBe("single");
    portuguese.unmount();
  });

  it("re-applies locale and alt format when the language changes to pt", async () => {
    const translate = new RgxTranslateService("en", "en");
    const { container } = renderDatePicker({ name: "dob" }, translate);
    const { instance } = await waitForPicker();
    act(() => {
      translate.use("pt");
    });
    await waitFor(() => {
      expect(instance.set).toHaveBeenCalledWith("altFormat", "d/m/Y");
    });
    expect(instance.set).toHaveBeenCalledWith("locale", { name: "pt" });
    expect(instance.config.altFormat).toBe("d/m/Y");
    expect(visibleInput(container)).toBeTruthy();
  });

  it("destroys the flatpickr instance on unmount", async () => {
    const { unmount } = renderDatePicker({ name: "dob" });
    const { instance } = await waitForPicker();
    unmount();
    expect(instance.destroy).toHaveBeenCalledTimes(1);
    expect(mockFlatpickrCalls.length).toBe(1);
  });

  it("commits a typed date on enter and blur as ISO and emits change and dateChange", async () => {
    const control = new RgxFormControl();
    const onValueChange = jest.fn();
    const onChange = jest.fn();
    const onDateChange = jest.fn();
    const { container } = renderDatePicker({
      name: "dob",
      formControl: control,
      onValueChange,
      onChange,
      onDateChange,
    });
    await waitForPicker();
    const visible = visibleInput(container);
    visible.value = "06/15/2024";
    fireEvent.input(visible);
    fireEvent.keyDown(visible, { key: "Enter" });
    expect(control.value).toBe("2024-06-15");
    expect(control.dirty).toBe(true);
    expect(onValueChange).toHaveBeenCalledWith("2024-06-15");
    expect(onChange.mock.calls[0][0].value).toBe("2024-06-15");
    expect(onDateChange).toHaveBeenCalledTimes(1);
    expect(onDateChange.mock.calls[0][0].dateStr).toBe("2024-06-15");
    expect(onDateChange.mock.calls[0][0].selectedDates[0]).toBeInstanceOf(
      Date
    );
    expect(onDateChange.mock.calls[0][0].instance).toBe(
      mockFlatpickrCalls[0].instance
    );

    visible.value = "07/04/2024";
    fireEvent.input(visible);
    fireEvent.blur(visible);
    expect(control.value).toBe("2024-07-04");
    expect(onDateChange).toHaveBeenCalledTimes(2);
    expect(onDateChange.mock.calls[1][0].dateStr).toBe("2024-07-04");
  });

  it("keeps the prior value and invalid typed text when parsing fails", async () => {
    const control = new RgxFormControl();
    const onValueChange = jest.fn();
    const onDateChange = jest.fn();
    const { container } = renderDatePicker({
      name: "dob",
      formControl: control,
      onValueChange,
      onDateChange,
    });
    await waitForPicker();
    const visible = visibleInput(container);
    visible.value = "06/15/2024";
    fireEvent.input(visible);
    fireEvent.keyDown(visible, { key: "Enter" });
    expect(control.value).toBe("2024-06-15");
    onValueChange.mockClear();
    onDateChange.mockClear();

    visible.value = "not a date";
    fireEvent.input(visible);
    fireEvent.keyDown(visible, { key: "Enter" });
    expect(control.value).toBe("2024-06-15");
    expect(onValueChange).not.toHaveBeenCalled();
    expect(onDateChange).not.toHaveBeenCalled();
    expect(visible.value).toBe("not a date");
  });

  it("renders the clear button per the clear rule and clears flatpickr", async () => {
    const control = new RgxFormControl("2024-06-15");
    const onValueChange = jest.fn();
    const { container } = renderDatePicker({
      name: "dob",
      formControl: control,
      onValueChange,
    });
    const { instance } = await waitForPicker();
    const clear = () =>
      container.querySelector(
        "button[type='button']"
      ) as HTMLButtonElement | null;
    expect(clear()).toBeTruthy();
    expect(clear()!.getAttribute("aria-label")).toBe("Clear date");
    for (const token of datePickerTheme.clearButton.split(" ")) {
      expect(clear()!.classList.contains(token)).toBe(true);
    }
    await waitFor(() => {
      expect(
        visibleInput(container).classList.contains(
          datePickerTheme.controlClearable
        )
      ).toBe(true);
    });
    fireEvent.click(clear()!);
    expect(control.value).toBeNull();
    expect(control.dirty).toBe(true);
    expect(onValueChange).toHaveBeenCalledWith(undefined);
    expect(instance.clear).toHaveBeenCalledTimes(1);
    expect(visibleInput(container).value).toBe("");
    const hiddenCases: DecafDatePickerProps[] = [
      { name: "d", value: "2024-06-15", required: true },
      { name: "d", value: "2024-06-15", disableClear: true },
      { name: "d", value: "2024-06-15", disabled: true },
      { name: "d" },
    ];
    for (const props of hiddenCases) {
      mockFlatpickrCalls.length = 0;
      const rendered = renderDatePicker(props);
      expect([
        JSON.stringify(props),
        rendered.container.querySelector("button"),
      ]).toEqual([JSON.stringify(props), null]);
      rendered.unmount();
    }
    mockFlatpickrCalls.length = 0;
    const requiredClear = renderDatePicker({
      name: "d",
      value: "2024-06-15",
      required: true,
      clearInput: true,
    });
    expect(requiredClear.container.querySelector("button")).toBeTruthy();
    requiredClear.unmount();
  });

  it("renders the label required aria and described-by attributes on the visible alt input", async () => {
    const control = new RgxFormControl("", {
      validators: [requiredValidator],
    });
    control.markAsTouched();
    const { container } = renderDatePicker({
      name: "dob",
      for: "dob-field",
      label: "Date of Birth",
      formControl: control,
      required: true,
      placeholder: "Pick a date",
      hint: "Some hint",
      ariaDescribedBy: "help dob-field-helper help",
    });
    await waitForPicker();
    const visible = visibleInput(container);
    expect(visible.id).toBe("dob-field");
    expect(visible.placeholder).toBe("Pick a date");
    expect(visible.readOnly).toBe(false);
    expect(visible.disabled).toBe(false);
    expect(visible.getAttribute("aria-required")).toBe("true");
    expect(visible.hasAttribute("required")).toBe(false);
    expect(visible.getAttribute("aria-invalid")).toBe("true");
    expect(visible.getAttribute("aria-describedby")).toBe(
      "help dob-field-error dob-field-helper"
    );
    for (const token of datePickerTheme.control.split(" ")) {
      expect(visible.classList.contains(token)).toBe(true);
    }
    const label = container.querySelector("label") as HTMLElement;
    expect(label.textContent).toContain("Date of Birth");
    expect(label.getAttribute("for")).toBe("dob-field");
    expect(label.querySelector("span[aria-hidden='true']")?.textContent).toBe(
      "*"
    );
    expect(container.querySelectorAll("[role='alert']")).toHaveLength(1);
    expect(container.querySelector("#dob-field-helper")?.textContent).toBe(
      "Some hint"
    );
  });

  it("renders the standalone and form group theme slots icons and hint", async () => {
    const standalone = renderDatePicker({
      name: "dob",
      label: "DOB",
      value: "2024-06-15",
      hint: "Pick a date",
    });
    await waitForPicker();
    expect(
      standalone.container.querySelector("[role='alert']")
    ).toBeNull();
    const findWith = (classes: string): HTMLElement | null =>
      Array.from(standalone.container.querySelectorAll("*")).find(
        (element) =>
          classes
            .split(" ")
            .filter(Boolean)
            .every((token) => element.classList.contains(token))
      ) as HTMLElement | null;
    expect(findWith(datePickerTheme.group.standalone)).toBeTruthy();
    expect(findWith(datePickerTheme.inputWrap)).toBeTruthy();
    expect(findWith(datePickerTheme.clearButton)).toBeTruthy();
    expect(findWith(datePickerTheme.clearIcon)).toBeTruthy();
    expect(findWith(datePickerTheme.iconWrap)).toBeTruthy();
    expect(findWith(datePickerTheme.icon)).toBeTruthy();
    expect(findWith(datePickerTheme.hint)).toBeTruthy();
    expect(
      standalone.container.querySelector(".tabler-icon-calendar")
    ).toBeTruthy();
    expect(standalone.container.querySelector(".dcf-error-message")).toBeNull();
    standalone.unmount();

    mockFlatpickrCalls.length = 0;
    const group = new RgxFormGroup({ dob: new RgxFormControl("") });
    const form = renderDatePicker({
      name: "dob",
      formGroup: group,
      value: "2024-06-15",
    });
    await waitForPicker();
    const groupElement = Array.from(
      form.container.querySelectorAll("*")
    ).find((element) =>
      datePickerTheme.group.form
        .split(" ")
        .every((token) => element.classList.contains(token))
    );
    expect(groupElement).toBeTruthy();
    expect(visibleInput(form.container)).toBeTruthy();
  });

  it("renders the readonly branch with the value or dash", async () => {
    const read = renderDatePicker({
      name: "dob",
      label: "DOB",
      value: "2024-06-15",
      operation: "read",
      required: true,
    });
    expect(read.container.querySelector("input")).toBeNull();
    expect(mockFlatpickrCalls.length).toBe(0);
    expect(read.container.textContent).toContain("DOB");
    expect(read.container.textContent).toContain("2024-06-15");
    expect(
      read.container.querySelector("label span[aria-hidden='true']")
    ).toBeNull();
    expect(
      read.container
        .firstElementChild!.classList.contains("space-y-1")
    ).toBe(true);
    read.unmount();

    const empty = renderDatePicker({
      name: "dob",
      operation: "delete",
    });
    expect(empty.container.textContent).toBe("-");
    empty.unmount();

    const readonly = renderDatePicker({
      name: "dob",
      value: "2024-06-15",
      readonly: true,
    });
    expect(readonly.container.querySelector("input")).toBeNull();
    expect(readonly.container.textContent).toContain("2024-06-15");
    expect(mockFlatpickrCalls.length).toBe(0);
  });

  it("forwards change and dateChange through onListenEvent", async () => {
    const onListenEvent = jest.fn();
    const { container } = renderDatePicker({
      name: "dob",
      onListenEvent,
    });
    await waitForPicker();
    const visible = visibleInput(container);
    visible.value = "06/15/2024";
    fireEvent.input(visible);
    fireEvent.keyDown(visible, { key: "Enter" });
    expect(onListenEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "changeEvent",
        component: "DecafDatePicker",
        value: "2024-06-15",
      })
    );
    expect(onListenEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "dateChangeEvent",
        component: "DecafDatePicker",
        dateStr: "2024-06-15",
      })
    );
  });

  it("overrides every theme slot through the theme prop", async () => {
    const result = render(
      <RgxServicesProvider>
        <DecafDatePicker
          name="dob"
          label="DOB"
          value="2024-06-15"
          placeholder="Pick a date"
          hint="Hint"
        />
      </RgxServicesProvider>
    );
    await waitFor(() => {
      expect(mockFlatpickrCalls.length).toBe(1);
    });
    const rerender = (theme?: Partial<IDatePickerTheme>) => {
      result.rerender(
        <RgxServicesProvider>
          <DecafDatePicker
            name="dob"
            label="DOB"
            value="2024-06-15"
            placeholder="Pick a date"
            hint="Hint"
            theme={theme}
          />
        </RgxServicesProvider>
      );
    };
    expectThemeOverrideRendered<IDatePickerTheme>({
      theme: datePickerTheme,
      rerender,
      container: result.container,
    });
  });
});
