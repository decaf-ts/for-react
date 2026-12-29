/**
 * @module tests/unit/components/input-field.spec
 * @description Proves the `DecafInputField` contract: editable and read-only branches, mapped
 * attributes, ARIA contract, described-by joining and crud-field host, state/size classes with
 * the dark palette, clear button rules, the single-writer native text, external value/control
 * sync, emitted events and the theme override helper.
 */
import React from "react";
import { act, fireEvent, render } from "@testing-library/react";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { RgxMediaService } from "../../../src/lib/services/RgxMediaService";
import { RgxStorage } from "../../../src/lib/storage/RgxStorage";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import { RgxCrudFieldHostContext } from "../../../src/lib/engine/form-context";
import { RgxFormControl } from "../../../src/lib/engine/form-controls";
import { formFieldTheme } from "../../../src/lib/engine/form-field-config";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafInputField,
  type DecafInputFieldProps,
} from "../../../src/lib/components/form-elements/input-field/DecafInputField";
import {
  INPUT_FIELD_CLEAR_BUTTON_TYPES,
  inputFieldTheme,
  type IInputFieldTheme,
} from "../../../src/lib/components/form-elements/input-field/theme";

const originalCache = I18nLoader.cache;

function requiredValidator(control: { value: unknown }) {
  return control.value ? null : { required: true };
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

function renderInput(
  props: DecafInputFieldProps = {},
  services: { translate?: RgxTranslateService; media?: RgxMediaService } = {}
) {
  const translate = services.translate ?? new RgxTranslateService("en", "en");
  const wrap = (next: DecafInputFieldProps) => (
    <RgxServicesProvider
      translateService={translate}
      mediaService={services.media}
    >
      <DecafInputField {...next} />
    </RgxServicesProvider>
  );
  const result = render(wrap(props));
  const rerender = (next: DecafInputFieldProps = {}) => result.rerender(wrap(next));
  return { ...result, rerender, translate };
}

describe("DecafInputField", () => {
  beforeEach(() => {
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      ...originalCache,
      en: {
        ...(originalCache.en ?? {}),
        errors: { required: "Required field" },
        "component.input_field.clear": "Clear field",
      },
    };
  });

  afterAll(() => {
    I18nLoader.cache = originalCache;
  });

  it("renders the label and the editable input with the mapped attributes", () => {
    const { container, rerender } = renderInput({
      name: "email",
      for: "email-input",
      type: "email",
      label: "Email",
      placeholder: "you@x.com",
      minlength: 3,
      maxlength: 80,
      pattern: ".+@.+",
      autocomplete: "email",
      inputmode: "email",
    });
    const input = () => container.querySelector("input") as HTMLInputElement;
    expect(input().id).toBe("email-input");
    expect(input().name).toBe("email");
    expect(input().type).toBe("email");
    expect(input().placeholder).toBe("you@x.com");
    expect(input().getAttribute("minlength")).toBe("3");
    expect(input().getAttribute("maxlength")).toBe("80");
    expect(input().getAttribute("pattern")).toBe(".+@.+");
    expect(input().getAttribute("autocomplete")).toBe("email");
    expect(input().getAttribute("inputmode")).toBe("email");
    expect(container.querySelector("label")?.textContent).toContain("Email");

    rerender({ type: "number", min: 2, max: 10, step: 2 });
    expect(input().getAttribute("min")).toBe("2");
    expect(input().getAttribute("max")).toBe("10");
    expect(input().getAttribute("step")).toBe("2");
  });

  it("renders the readonly branch with a masked password value and a dash for empty", () => {
    const masked = renderInput({
      type: "password",
      value: "secret",
      operation: "read",
      label: "Password",
      required: true,
    });
    expect(masked.container.querySelector("input")).toBeNull();
    expect(masked.container.textContent).toContain("••••••••");
    expect(
      masked.container.querySelector("label span[aria-hidden='true']")
    ).toBeNull();

    const plain = renderInput({ value: "Display", operation: "read" });
    expect(plain.container.querySelector("input")).toBeNull();
    expect(plain.container.textContent).toContain("Display");

    const readonly = renderInput({ value: "abc", readonly: true });
    expect(readonly.container.querySelector("input")).toBeNull();
    expect(readonly.container.textContent).toContain("abc");

    const empty = renderInput({ operation: "delete" });
    expect(empty.container.textContent).toBe("-");
  });

  it("announces required with aria-required and never adds the native required attribute", () => {
    const { container, rerender } = renderInput({ name: "email" });
    const input = () => container.querySelector("input") as HTMLInputElement;
    expect(input().hasAttribute("aria-required")).toBe(false);

    rerender({ name: "email", required: true });
    expect(input().getAttribute("aria-required")).toBe("true");
    expect(input().hasAttribute("required")).toBe(false);

    rerender({ name: "email", required: false });
    expect(input().hasAttribute("aria-required")).toBe(false);
  });

  it("combines described-by ids and renders one shared field error keeping the helper", () => {
    const control = new RgxFormControl("", {
      validators: [requiredValidator],
    });
    control.markAsTouched();
    const { container, rerender } = renderInput({
      name: "email",
      for: "email-field",
      formControl: control,
      hint: "Some hint",
      ariaDescribedBy: "help  email-field-helper help",
    });
    const input = () => container.querySelector("input") as HTMLInputElement;
    expect(input().getAttribute("aria-describedby")).toBe(
      "help email-field-error email-field-helper"
    );
    expect(input().getAttribute("aria-invalid")).toBe("true");
    const alerts = container.querySelectorAll("[role='alert']");
    expect(alerts).toHaveLength(1);
    expect(alerts[0].getAttribute("id")).toBe("email-field-error");
    expect(alerts[0].textContent).toContain("Required field");
    expect(container.querySelector("#email-field-helper")?.textContent).toBe(
      "Some hint"
    );

    rerender({
      name: "email",
      for: "email-field",
      formControl: control,
      hint: "Some hint",
      ariaDescribedBy: "help email-field-helper",
      error: false,
    });
    expect(container.querySelector("[role='alert']")).toBeNull();
    expect(input().hasAttribute("aria-invalid")).toBe(false);
    expect(input().getAttribute("aria-describedby")).toBe(
      "help email-field-helper"
    );
  });

  it("renders the helper id last and skips its own error inside a crud-field host", () => {
    const control = new RgxFormControl("", {
      validators: [requiredValidator],
    });
    control.markAsTouched();
    const { container } = render(
      <RgxServicesProvider>
        <RgxCrudFieldHostContext.Provider
          value={{ inputId: () => "host-base" }}
        >
          <DecafInputField
            name="email"
            formControl={control}
            ariaDescribedBy="host-base-helper extra"
          />
        </RgxCrudFieldHostContext.Provider>
      </RgxServicesProvider>
    );
    const input = container.querySelector("input") as HTMLInputElement;
    expect(input.getAttribute("aria-describedby")).toBe(
      "extra host-base-error host-base-helper"
    );
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(container.querySelector("[role='alert']")).toBeNull();
  });

  it("applies disabled error and default classes with the size slot and dark class", async () => {
    await RgxStorage.initialize({ driver: memoryDriver(new Map()) });
    const media = new RgxMediaService();
    await media.initTheme();
    try {
      await act(async () => {
        await media.setColorScheme("dark");
      });
      const { container, rerender } = renderInput(
        { size: "small", className: "extra-class" },
        { media }
      );
      const input = () => container.querySelector("input") as HTMLInputElement;
      for (const token of inputFieldTheme.size.small.split(" ")) {
        expect(input().classList.contains(token)).toBe(true);
      }
      expect(input().classList.contains("extra-class")).toBe(true);
      expect(input().classList.contains("dcf-palette-dark")).toBe(true);
      expect(input().classList.contains("border-gray-300")).toBe(true);
      expect(input().classList.contains("border-error-500")).toBe(false);

      rerender({ size: "small", disabled: true });
      expect(input().disabled).toBe(true);
      for (const token of formFieldTheme.disabled.split(" ")) {
        expect(input().classList.contains(token)).toBe(true);
      }
      expect(input().classList.contains("border-error-500")).toBe(false);

      rerender({ size: "large", error: true });
      expect(input().disabled).toBe(false);
      for (const token of inputFieldTheme.size.large.split(" ")) {
        expect(input().classList.contains(token)).toBe(true);
      }
      expect(input().classList.contains("border-error-500")).toBe(true);

      rerender({ size: "default", success: true });
      for (const token of inputFieldTheme.size.default.split(" ")) {
        expect(input().classList.contains(token)).toBe(true);
      }
      expect(input().classList.contains("border-gray-300")).toBe(true);
      expect(input().classList.contains("border-error-500")).toBe(false);
    } finally {
      await act(async () => {
        await media.setColorScheme("light");
      });
      media.dispose();
    }
  });

  it("disables the native input for the disabled prop and a disabled control", () => {
    const onInput = jest.fn();
    const onValueChange = jest.fn();
    const disabledProp = renderInput({
      name: "email",
      disabled: true,
      onInput,
      onValueChange,
    });
    const propInput = disabledProp.container.querySelector(
      "input"
    ) as HTMLInputElement;
    expect(propInput.disabled).toBe(true);
    fireEvent.input(propInput, { target: { value: "typed" } });
    expect(onInput).not.toHaveBeenCalled();
    expect(onValueChange).not.toHaveBeenCalled();
    disabledProp.unmount();

    const control = new RgxFormControl("initial");
    control.disable();
    const disabledControl = renderInput({
      name: "email",
      formControl: control,
      value: "initial",
      onInput,
      onValueChange,
    });
    const controlInput = disabledControl.container.querySelector(
      "input"
    ) as HTMLInputElement;
    expect(controlInput.disabled).toBe(true);
    expect(controlInput.classList.contains("cursor-not-allowed")).toBe(true);
    fireEvent.input(controlInput, { target: { value: "typed" } });
    expect(onInput).not.toHaveBeenCalled();
    expect(onValueChange).not.toHaveBeenCalled();
    expect(control.value).toBe("initial");
  });

  it("renders the clear button only for clearable types with a value enabled and not disabled", () => {
    for (const type of INPUT_FIELD_CLEAR_BUTTON_TYPES) {
      const { container, unmount } = renderInput({
        type,
        value: "2026-12-29",
        name: "picker",
      });
      const button = container.querySelector(
        "button[type='button']"
      ) as HTMLButtonElement;
      expect([type, !!button]).toEqual([type, true]);
      expect(button.getAttribute("aria-label")).toBe("Clear field");
      for (const token of inputFieldTheme.clearButton.split(" ")) {
        expect(button.classList.contains(token)).toBe(true);
      }
      expect(container.querySelector("button .tabler-icon-x")).toBeTruthy();
      unmount();
    }

    const upper = renderInput({ type: "DATE", value: "2026-12-29" });
    expect(upper.container.querySelector("button")).toBeTruthy();

    const hiddenCases: DecafInputFieldProps[] = [
      { type: "text", value: "x", clearInput: true },
      { type: "date", value: "" },
      { type: "date", value: "2026-12-29", disabled: true },
      { type: "date", value: "2026-12-29", disableClear: true },
      { type: "date", value: "2026-12-29", required: true },
    ];
    for (const props of hiddenCases) {
      const { container, unmount } = renderInput(props);
      expect([JSON.stringify(props), container.querySelector("button")]).toEqual([
        JSON.stringify(props),
        null,
      ]);
      unmount();
    }

    const requiredClear = renderInput({
      type: "date",
      value: "2026-12-29",
      required: true,
      clearInput: true,
    });
    expect(requiredClear.container.querySelector("button")).toBeTruthy();
  });

  it("clears the value and the control when the clear button is clicked", () => {
    const control = new RgxFormControl("2026-12-29");
    const onValueChange = jest.fn();
    const { container } = renderInput({
      type: "date",
      name: "birthday",
      value: "2026-12-29",
      formControl: control,
      onValueChange,
    });
    const input = container.querySelector("input") as HTMLInputElement;
    expect(input.value).toBe("2026-12-29");
    fireEvent.click(container.querySelector("button") as HTMLButtonElement);
    expect(input.value).toBe("");
    expect(control.value).toBeNull();
    expect(control.dirty).toBe(true);
    expect(onValueChange).toHaveBeenCalledWith(undefined);
  });

  it("keeps the typed text as the single writer for partial numbers and leading zeros", () => {
    const { container, unmount } = renderInput({
      type: "number",
      name: "quantity",
    });
    const input = container.querySelector("input") as HTMLInputElement;
    fireEvent.input(input, { target: { value: "1.50" } });
    expect(input.value).toBe("1.50");
    fireEvent.input(input, { target: { value: "1e3" } });
    expect(input.value).toBe("1e3");
    fireEvent.input(input, { target: { value: "01" } });
    expect(input.value).toBe("01");
    unmount();

    const text = renderInput({ type: "text", name: "code" });
    const textInput = text.container.querySelector("input") as HTMLInputElement;
    fireEvent.input(textInput, { target: { value: "007" } });
    expect(textInput.value).toBe("007");
  });

  it("updates the displayed text when value changes from code or the control", () => {
    const { container, rerender } = renderInput({
      type: "number",
      name: "quantity",
      value: 7,
    });
    const input = () => container.querySelector("input") as HTMLInputElement;
    expect(input().value).toBe("7");
    rerender({ type: "number", name: "quantity", value: 42 });
    expect(input().value).toBe("42");
    rerender({ type: "number", name: "quantity", value: null as unknown as number });
    expect(input().value).toBe("");

    const control = new RgxFormControl("7");
    const byControl = renderInput({
      type: "number",
      name: "quantity",
      formControl: control,
    });
    const controlInput = () =>
      byControl.container.querySelector("input") as HTMLInputElement;
    expect(controlInput().value).toBe("7");
    act(() => control.setValue(42));
    expect(controlInput().value).toBe("42");
    controlInput().focus();
    act(() => control.setValue(99));
    expect(controlInput().value).toBe("99");
    act(() => control.setValue(null));
    expect(controlInput().value).toBe("");
  });

  it("emits input change blur and focus events with the raw string value", () => {
    const onInput = jest.fn();
    const onChange = jest.fn();
    const onBlur = jest.fn();
    const onFocus = jest.fn();
    const { container } = renderInput({
      type: "number",
      name: "quantity",
      onInput,
      onChange,
      onBlur,
      onFocus,
    });
    const input = container.querySelector("input") as HTMLInputElement;
    fireEvent.input(input, { target: { value: "1.50" } });
    expect(onInput).toHaveBeenCalledTimes(1);
    expect(onInput.mock.calls[0][0].value).toBe("1.50");
    expect(onInput.mock.calls[0][0].event).toBeTruthy();

    onChange.mockClear();
    fireEvent.change(input, { target: { value: "2.50" } });
    expect(onChange).toHaveBeenCalled();
    expect(onChange.mock.calls[0][0].value).toBe("2.50");
    expect(onChange.mock.calls[0][0].event).toBeTruthy();

    fireEvent.blur(input);
    expect(onBlur).toHaveBeenCalledTimes(1);
    fireEvent.focus(input);
    expect(onFocus).toHaveBeenCalledTimes(1);
  });

  it("overrides every theme slot through the theme prop", () => {
    const result = render(
      <RgxServicesProvider>
        <DecafInputField
          name="picker"
          type="date"
          value="2026-12-29"
          hint="Pick a date"
        />
      </RgxServicesProvider>
    );
    const rerender = (theme?: Partial<IInputFieldTheme>) => {
      result.rerender(
        <RgxServicesProvider>
          <DecafInputField
            name="picker"
            type="date"
            value="2026-12-29"
            hint="Pick a date"
            theme={theme}
          />
        </RgxServicesProvider>
      );
    };
    expectThemeOverrideRendered<IInputFieldTheme>({
      theme: inputFieldTheme,
      rerender,
      container: result.container,
    });
  });
});
