/**
 * @module tests/unit/components/password-field.spec
 * @description Proves the `DecafPasswordField` contract: masked default input, the show/hide
 * toggle and its translated labels, the disabled/read-only rules, the absent clear button, the
 * masked read-only branch, hint/error and described-by ids, value and event updates, dark mode
 * and the theme override helper.
 */
import React from "react";
import { fireEvent, render } from "@testing-library/react";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import { RgxFormControl } from "../../../src/lib/engine/form-controls";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafPasswordField,
  type DecafPasswordFieldProps,
} from "../../../src/lib/components/form-elements/password-field/DecafPasswordField";
import {
  passwordFieldTheme,
  type IPasswordFieldTheme,
} from "../../../src/lib/components/form-elements/password-field/theme";
import {
  inputFieldTheme,
  type IInputFieldTheme,
} from "../../../src/lib/components/form-elements/input-field/theme";

const originalCache = I18nLoader.cache;

function requiredValidator(control: { value: unknown }) {
  return control.value ? null : { required: true };
}

function renderPassword(
  props: DecafPasswordFieldProps = {},
  services: { translate?: RgxTranslateService } = {}
) {
  const translate = services.translate ?? new RgxTranslateService("en", "en");
  const wrap = (next: DecafPasswordFieldProps) => (
    <RgxServicesProvider translateService={translate}>
      <DecafPasswordField {...next} />
    </RgxServicesProvider>
  );
  const result = render(wrap(props));
  const rerender = (next: DecafPasswordFieldProps = {}) =>
    result.rerender(wrap(next));
  return { ...result, rerender, translate };
}

describe("DecafPasswordField", () => {
  beforeEach(() => {
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      ...originalCache,
      en: {
        ...(originalCache.en ?? {}),
        errors: { required: "Required field" },
        "common.show_password": "Show password",
        "common.hide_password": "Hide password",
      },
    };
  });

  afterAll(() => {
    I18nLoader.cache = originalCache;
  });

  it("renders the label and a masked password input with the show toggle", () => {
    const { container } = renderPassword({
      name: "password",
      for: "password-input",
      label: "Password",
      placeholder: "Your password",
      required: true,
    });
    const input = container.querySelector("input") as HTMLInputElement;
    expect(input.type).toBe("password");
    expect(input.id).toBe("password-input");
    expect(input.name).toBe("password");
    expect(input.placeholder).toBe("Your password");
    expect(input.getAttribute("autocomplete")).toBe("current-password");
    expect(input.getAttribute("aria-required")).toBe("true");
    expect(input.hasAttribute("required")).toBe(false);
    expect(container.querySelector("label")?.textContent).toContain("Password");
    const toggle = container.querySelector("button") as HTMLButtonElement;
    expect(toggle).toBeTruthy();
    expect(toggle.getAttribute("aria-label")).toBe("Show password");
    expect(container.querySelector("button .tabler-icon-eye")).toBeTruthy();
  });

  it("renders no clear button even with clearInput and hides the toggle with showToggle false", () => {
    const { container, rerender } = renderPassword({
      name: "password",
      value: "Secret123!",
      clearInput: true,
    });
    const buttons = () => Array.from(container.querySelectorAll("button"));
    expect(buttons()).toHaveLength(1);
    expect(buttons()[0].getAttribute("aria-label")).toBe("Show password");
    expect(container.querySelector("button .tabler-icon-x")).toBeNull();

    rerender({
      name: "password",
      value: "Secret123!",
      clearInput: true,
      showToggle: false,
    });
    expect(buttons()).toHaveLength(0);
  });

  it("overrides every theme slot through the theme prop", () => {
    const baseTheme = {
      ...inputFieldTheme,
      ...passwordFieldTheme,
    } as IInputFieldTheme & IPasswordFieldTheme;
    const result = render(
      <RgxServicesProvider>
        <DecafPasswordField name="password" value="Secret123!" hint="Minimum 8 characters" />
      </RgxServicesProvider>
    );
    const rerender = (theme?: Partial<IInputFieldTheme & IPasswordFieldTheme>) => {
      result.rerender(
        <RgxServicesProvider>
          <DecafPasswordField
            name="password"
            value="Secret123!"
            hint="Minimum 8 characters"
            theme={theme}
          />
        </RgxServicesProvider>
      );
    };
    expectThemeOverrideRendered<IInputFieldTheme & IPasswordFieldTheme>({
      theme: baseTheme,
      rerender,
      container: result.container,
    });
  });

  it("toggles password visibility when the toggle icon is clicked", () => {
    const { container } = renderPassword({ name: "password" });
    const input = () => container.querySelector("input") as HTMLInputElement;
    const toggle = () => container.querySelector("button") as HTMLButtonElement;
    expect(input().type).toBe("password");
    fireEvent.click(toggle());
    expect(input().type).toBe("text");
    expect(toggle().getAttribute("aria-label")).toBe("Hide password");
    expect(container.querySelector("button .tabler-icon-eye-off")).toBeTruthy();
    fireEvent.click(toggle());
    expect(input().type).toBe("password");
    expect(toggle().getAttribute("aria-label")).toBe("Show password");
  });

  it("ignores the toggle when disabled or readonly and disables the icon", () => {
    const { container, rerender } = renderPassword({
      name: "password",
      disabled: true,
    });
    const toggle = () => container.querySelector("button") as HTMLButtonElement;
    expect(toggle().disabled).toBe(true);
    expect((container.querySelector("input") as HTMLInputElement).disabled).toBe(
      true
    );
    fireEvent.click(toggle());
    expect((container.querySelector("input") as HTMLInputElement).type).toBe(
      "password"
    );

    rerender({
      name: "password",
      readonly: true,
      value: "Secret123!",
    });
    expect(container.querySelector("input")).toBeNull();
    expect(container.querySelector("button")).toBeNull();
    expect(container.textContent).toContain("••••••••");
  });

  it("disables the native input for the disabled prop and a disabled control", () => {
    const onInput = jest.fn();
    const onValueChange = jest.fn();
    const disabledProp = renderPassword({
      name: "password",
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
    const disabledControl = renderPassword({
      name: "password",
      formControl: control,
      value: "initial",
      onInput,
      onValueChange,
    });
    const controlInput = disabledControl.container.querySelector(
      "input"
    ) as HTMLInputElement;
    expect(controlInput.disabled).toBe(true);
    expect(
      (disabledControl.container.querySelector("button") as HTMLButtonElement)
        .disabled
    ).toBe(true);
    fireEvent.input(controlInput, { target: { value: "typed" } });
    expect(onInput).not.toHaveBeenCalled();
    expect(onValueChange).not.toHaveBeenCalled();
    expect(control.value).toBe("initial");
  });

  it("labels the toggle with the translated show and hide password keys", () => {
    const translate = new RgxTranslateService("en", "en");
    const { container } = renderPassword({ name: "password" }, { translate });
    const toggle = () => container.querySelector("button") as HTMLButtonElement;
    expect(toggle().getAttribute("aria-label")).toBe("Show password");
    fireEvent.click(toggle());
    expect(toggle().getAttribute("aria-label")).toBe("Hide password");
  });

  it("masks the value in the readonly branch", () => {
    const val = renderPassword({
      name: "password",
      value: "Secret123!",
      readonly: true,
    });
    expect(val.container.textContent).toContain("••••••••");
    expect(val.container.textContent).not.toContain("Secret123!");
    expect(val.container.querySelector("input")).toBeNull();

    const empty = renderPassword({ name: "password", operation: "read" });
    expect(empty.container.textContent).toBe("-");
  });

  it("renders the hint and the shared field error with described-by ids", () => {
    const control = new RgxFormControl("", {
      validators: [requiredValidator],
    });
    control.markAsTouched();
    const { container } = renderPassword({
      name: "password",
      for: "password-field",
      formControl: control,
      hint: "Some hint",
    });
    const input = container.querySelector("input") as HTMLInputElement;
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.getAttribute("aria-describedby")).toBe(
      "password-field-error password-field-helper"
    );
    const alert = container.querySelector("[role='alert']") as HTMLElement;
    expect(alert).toBeTruthy();
    expect(alert.getAttribute("id")).toBe("password-field-error");
    expect(alert.textContent).toContain("Required field");
    expect(container.querySelector("#password-field-helper")?.textContent).toBe(
      "Some hint"
    );
  });

  it("updates the value and emits input change blur and focus events", () => {
    const onInput = jest.fn();
    const onChange = jest.fn();
    const onBlur = jest.fn();
    const onFocus = jest.fn();
    const { container } = renderPassword({
      name: "password",
      onInput,
      onChange,
      onBlur,
      onFocus,
    });
    const input = container.querySelector("input") as HTMLInputElement;
    fireEvent.input(input, { target: { value: "Secret123!" } });
    expect(input.value).toBe("Secret123!");
    expect(onInput).toHaveBeenCalledTimes(1);
    expect(onInput.mock.calls[0][0].value).toBe("Secret123!");
    expect(onInput.mock.calls[0][0].event).toBeTruthy();

    onChange.mockClear();
    fireEvent.change(input, { target: { value: "Another1!" } });
    expect(input.value).toBe("Another1!");
    expect(onChange).toHaveBeenCalled();
    expect(onChange.mock.calls[0][0].value).toBe("Another1!");
    expect(onChange.mock.calls[0][0].event).toBeTruthy();

    fireEvent.blur(input);
    expect(onBlur).toHaveBeenCalledTimes(1);
    fireEvent.focus(input);
    expect(onFocus).toHaveBeenCalledTimes(1);
  });
});
