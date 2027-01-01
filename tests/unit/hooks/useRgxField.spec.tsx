/**
 * @module tests/unit/hooks/useRgxField.spec
 * @description Form field hook: theme classes, ids, control resolution, value state,
 * error formatting and event emission.
 */
import React from "react";
import { act, renderHook } from "@testing-library/react";
import { HTML5InputTypes } from "@decaf-ts/ui-decorators";
import {
  RgxFormArray,
  RgxFormControl,
  RgxFormGroup,
} from "../../../src/lib/engine/form-controls";
import { formFieldTheme } from "../../../src/lib/engine/form-field-config";
import { RgxCrudFieldHostContext } from "../../../src/lib/engine/form-context";
import type { IRgxNode } from "../../../src/lib/engine/interfaces";
import { ValidatorFactory } from "../../../src/lib/engine/ValidatorFactory";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import {
  useRgxField,
  type IRgxFormFieldOptions,
} from "../../../src/lib/hooks/useRgxField";

function requiredValidator(control: { value: unknown }) {
  return control.value ? null : { required: true };
}

describe("useRgxField", () => {
  beforeEach(() => {
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      en: {
        errors: {
          required: "Required field",
          min: "Minimum {0}",
          equals: "Equals {0}",
        },
      },
      pt: { errors: { required: "Campo obrigatório" } },
    };
  });

  it("composes the element class from the theme base and state classes", () => {
    const control = new RgxFormControl("", {
      validators: [requiredValidator],
    });
    const { result, rerender } = renderHook(
      (options: IRgxFormFieldOptions) => useRgxField(options),
      { initialProps: { formControl: control, className: "extra-class" } }
    );

    for (const token of formFieldTheme.base.split(" "))
      expect(result.current.elementClass).toContain(token);
    for (const token of formFieldTheme.default.split(" "))
      expect(result.current.elementClass).toContain(token);
    expect(result.current.elementClass).toContain("extra-class");

    rerender({ formControl: control, className: "extra-class", disabled: true });
    for (const token of formFieldTheme.disabled.split(" "))
      expect(result.current.elementClass).toContain(token);

    rerender({ formControl: control, className: "extra-class" });
    act(() => control.markAsTouched());
    for (const token of formFieldTheme.error.split(" "))
      expect(result.current.elementClass).toContain(token);

    rerender({
      formControl: control,
      className: "extra-class",
      disabled: true,
    });
    expect(result.current.elementClass).toContain(
      formFieldTheme.disabled.split(" ")[0]
    );
    expect(result.current.elementClass).not.toContain(
      formFieldTheme.error.split(" ")[4]
    );

    act(() => control.setValue("filled"));
    rerender({ formControl: control, className: "extra-class" });
    for (const token of formFieldTheme.success.split(" "))
      expect(result.current.elementClass).toContain(token);
  });

  it("resolves input error and helper ids from for name and uid and the crud field host", () => {
    const { result, rerender } = renderHook(
      (options: IRgxFormFieldOptions) => useRgxField(options),
      { initialProps: { uid: "abc" } as IRgxFormFieldOptions }
    );
    expect(result.current.inputId).toBe("abc-control");
    expect(result.current.fieldDomId).toBe("abc-control");
    expect(result.current.errorDomId).toBe("abc-control-error");
    expect(result.current.helperDomId).toBe("abc-control-helper");
    expect(result.current.inCrudField).toBe(false);

    rerender({ uid: "abc", name: "email" });
    expect(result.current.inputId).toBe("email-abc");
    rerender({ uid: "abc", name: "email", for: "custom-target" });
    expect(result.current.inputId).toBe("custom-target");
    expect(result.current.errorDomId).toBe("custom-target-error");
    expect(result.current.helperDomId).toBe("custom-target-helper");

    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <RgxCrudFieldHostContext.Provider
        value={{ inputId: () => "host-base" }}
      >
        {children}
      </RgxCrudFieldHostContext.Provider>
    );
    const hosted = renderHook(
      () => useRgxField({ uid: "abc", name: "email" }),
      { wrapper }
    );
    expect(hosted.result.current.inCrudField).toBe(true);
    expect(hosted.result.current.fieldDomId).toBe("host-base");
    expect(hosted.result.current.errorDomId).toBe("host-base-error");
    expect(hosted.result.current.helperDomId).toBe("host-base-helper");
  });

  it("resolves the active form group and control for array items", () => {
    const first = new RgxFormGroup({ field: new RgxFormControl("one") });
    const second = new RgxFormGroup({ field: new RgxFormControl("two") });
    const array = new RgxFormArray([first, second]);
    const { result, rerender } = renderHook(
      (options: IRgxFormFieldOptions) => useRgxField(options),
      {
        initialProps: {
          formGroup: array,
          multiple: true,
          path: "field",
          activeFormGroupIndex: 1,
        } as IRgxFormFieldOptions,
      }
    );
    expect(result.current.activeFormGroup).toBe(second);
    expect(result.current.resolvedFormGroup).toBe(second);
    expect(result.current.control?.value).toBe("two");

    rerender({
      formGroup: array,
      arrayItem: true,
      name: "field",
      activeFormGroupIndex: 0,
      multiple: false,
    });
    expect(result.current.activeFormGroup).toBe(first);
    expect(result.current.control?.value).toBe("one");

    const control = new RgxFormControl("value");
    const group = new RgxFormGroup({ field: control });
    const direct = renderHook(() => useRgxField({ formControl: control }));
    expect(direct.result.current.resolvedFormGroup).toBe(group);
    expect(direct.result.current.control).toBe(control);

    const byGroup = renderHook(() =>
      useRgxField({ formGroup: group, path: "field", name: "field" })
    );
    expect(byGroup.result.current.resolvedFormGroup).toBe(group);
    expect(byGroup.result.current.control).toBe(control);
  });

  it("keeps a local value and syncs control value with getValue and setValue", () => {
    const control = new RgxFormControl(false, {
      validators: [requiredValidator],
    });
    const { result } = renderHook(() => useRgxField({ formControl: control }));
    expect(result.current.value).toBe(false);
    expect(result.current.getValue()).toBe(false);

    act(() => {
      result.current.setValue(0);
    });
    expect(control.value).toBe(0);
    expect(result.current.value).toBe(0);
    expect(result.current.getValue()).toBe(0);

    act(() => {
      result.current.setValue("text");
    });
    expect(control.value).toBe("text");
    expect(result.current.value).toBe("text");

    act(() => {
      result.current.setValue("");
    });
    expect(control.value).toBe("");
    expect(control.valid).toBe(false);
    expect(result.current.value).toBe("");

    act(() => {
      control.setValue("external");
    });
    expect(result.current.value).toBe("external");
    let readValue: unknown;
    act(() => {
      readValue = result.current.getValue();
    });
    expect(readValue).toBe("external");
  });

  it("keeps the control value when the value prop is removed", () => {
    const control = new RgxFormControl("basic");
    const { result, rerender } = renderHook(
      (options: IRgxFormFieldOptions) => useRgxField(options),
      { initialProps: { value: "basic" } as IRgxFormFieldOptions }
    );
    rerender({ formControl: control } as IRgxFormFieldOptions);
    expect(control.value).toBe("basic");
    expect(result.current.value).toBe("basic");

    const unbound = renderHook(
      (options: IRgxFormFieldOptions) => useRgxField(options),
      { initialProps: { value: "solo" } as IRgxFormFieldOptions }
    );
    unbound.rerender({} as IRgxFormFieldOptions);
    expect(unbound.result.current.value).toBeUndefined();
  });

  it("clears the value sets null and marks dirty", () => {
    const control = new RgxFormControl("value");
    const { result } = renderHook(() => useRgxField({ formControl: control }));
    const event = {
      stopPropagation: jest.fn(),
      preventDefault: jest.fn(),
    } as unknown as Event;
    act(() => {
      result.current.handleClearValue(event);
    });
    expect(control.value).toBeNull();
    expect(control.dirty).toBe(true);
    expect(result.current.value).toBeUndefined();
    expect((event.stopPropagation as jest.Mock)).toHaveBeenCalled();
    expect((event.preventDefault as jest.Mock)).toHaveBeenCalled();
  });

  it("computes error and success from control state and updateOn", () => {
    const control = new RgxFormControl("", {
      validators: [requiredValidator],
    });
    const { result } = renderHook(() => useRgxField({ formControl: control }));
    expect(result.current.error).toBe(false);
    expect(result.current.success).toBe(false);

    act(() => control.markAsTouched());
    expect(result.current.error).toBe(true);
    expect(result.current.success).toBe(false);

    act(() => control.setValue("filled"));
    expect(result.current.error).toBe(false);
    expect(result.current.success).toBe(true);

    const deferred = new RgxFormControl("filled", {
      validators: [requiredValidator],
      updateOn: "submit",
    });
    const deferredHook = renderHook(() =>
      useRgxField({ formControl: deferred })
    );
    expect(deferredHook.result.current.error).toBe(false);
    act(() => deferred.setValue(""));
    expect(deferredHook.result.current.error).toBe(false);
    expect(deferredHook.result.current.success).toBe(true);
    act(() => deferred.updateValueAndValidity());
    expect(deferredHook.result.current.error).toBe(true);
    expect(deferredHook.result.current.success).toBe(false);
  });

  it("formats error messages with prefix translation args and validationMessage", () => {
    const translate = new RgxTranslateService("en", "en");
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <RgxServicesProvider translateService={translate}>
        {children}
      </RgxServicesProvider>
    );

    const required = new RgxFormControl("", {
      validators: [requiredValidator],
    });
    required.markAsTouched();
    const requiredHook = renderHook(
      (options: IRgxFormFieldOptions) => useRgxField(options),
      {
        wrapper,
        initialProps: { formControl: required } as IRgxFormFieldOptions,
      }
    );
    expect(requiredHook.result.current.getErrors()).toBe("* Required field");
    expect(requiredHook.result.current.errorMessage).toBe("* Required field");

    requiredHook.rerender({ formControl: required, errorPrefix: "→ " });
    expect(requiredHook.result.current.getErrors()).toBe("→ Required field");

    const min = ValidatorFactory.spawn(
      {
        name: "field",
        path: "field",
        type: "number",
        min: 1,
      } as never,
      "min"
    );
    const minControl = new RgxFormControl(0, { validators: [min] });
    minControl.markAsTouched();
    const minHook = renderHook(
      (options: IRgxFormFieldOptions) => useRgxField(options),
      {
        wrapper,
        initialProps: {
          formControl: minControl,
          min: 1,
        } as IRgxFormFieldOptions,
      }
    );
    expect(minHook.result.current.getErrors()).toBe("* Minimum 1");

    const emailValidator = ValidatorFactory.spawn(
      {
        name: "field",
        path: "field",
        type: "text",
        subType: "email",
        validationMessage: "Please enter a valid work email",
      } as never,
      "type"
    );
    const email = new RgxFormControl("not-an-email", {
      validators: [emailValidator],
    });
    email.markAsTouched();
    const emailHook = renderHook(() => useRgxField({ formControl: email }), {
      wrapper,
    });
    expect(emailHook.result.current.getErrors()).toBe(
      "* Please enter a valid work email"
    );
    expect(emailHook.result.current.errorMessage).toBe(
      "* Please enter a valid work email"
    );
  });

  it("emits input change blur and focus through callbacks and node emit", () => {
    const emit = jest.fn();
    const node = { emit } as unknown as IRgxNode;
    const onInput = jest.fn();
    const onChange = jest.fn();
    const onBlur = jest.fn();
    const onFocus = jest.fn();
    const { result } = renderHook(() =>
      useRgxField({ node, onInput, onChange, onBlur, onFocus })
    );

    const inputDetail = { value: "a" };
    const changeDetail = { value: "b" };
    const blurEvent = new Event("blur");
    const focusEvent = new Event("focus");
    result.current.emitInput(inputDetail);
    result.current.emitChange(changeDetail);
    result.current.emitBlur(blurEvent);
    result.current.emitFocus(focusEvent);

    expect(onInput).toHaveBeenCalledWith(inputDetail);
    expect(onChange).toHaveBeenCalledWith(changeDetail);
    expect(onBlur).toHaveBeenCalledWith(blurEvent);
    expect(onFocus).toHaveBeenCalledWith(focusEvent);
    expect(emit).toHaveBeenCalledWith("inputEvent", inputDetail);
    expect(emit).toHaveBeenCalledWith("changeEvent", changeDetail);
    expect(emit).toHaveBeenCalledWith("blurEvent", blurEvent);
    expect(emit).toHaveBeenCalledWith("focusEvent", focusEvent);
  });

  it("exposes readonly HTML5InputTypes and activeFormGroupIndex", () => {
    const { result } = renderHook(() =>
      useRgxField({ readonly: true, activeFormGroupIndex: 2, uid: "u1" })
    );
    expect(result.current.resolvedReadonly).toBe(true);
    expect(result.current.activeFormGroupIndex).toBe(2);
    expect(result.current.inCrudField).toBe(false);
    expect(result.current.HTML5InputTypes).toBe(HTML5InputTypes);
    expect(result.current.HTML5InputTypes.CHECKBOX).toBe("checkbox");
  });
});
