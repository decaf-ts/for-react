/**
 * @module tests/unit/components/range.spec
 * @description Proves the `DecafRange` contract: native range input and fallback aria label,
 * label association and required mark, size/focus/disabled slots, bounds reflection, theme
 * override, fill percent, midpoint for absent/non-numeric values, bound control tracking
 * without writes, numeric events, readout with suffix and error/hint described-by ids.
 */
import React from "react";
import { act, fireEvent, render } from "@testing-library/react";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import {
  RgxFormControl,
  RgxFormGroup,
} from "../../../src/lib/engine/form-controls";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafRange,
  type DecafRangeProps,
} from "../../../src/lib/components/form-elements/range/DecafRange";
import {
  rangeTheme,
  type IRangeTheme,
  type RangeSize,
} from "../../../src/lib/components/form-elements/range/theme";
import { labelTheme } from "../../../src/lib/components/form-elements/label/theme";

const originalCache = I18nLoader.cache;

function requiredValidator(control: { value: unknown }) {
  return control.value ? null : { required: true };
}

function renderRange(
  props: DecafRangeProps = {},
  services: { translate?: RgxTranslateService } = {}
) {
  const translate = services.translate ?? new RgxTranslateService("en", "en");
  const wrap = (next: DecafRangeProps) => (
    <RgxServicesProvider translateService={translate}>
      <DecafRange {...next} />
    </RgxServicesProvider>
  );
  const result = render(wrap(props));
  const rerender = (next: DecafRangeProps = {}) => result.rerender(wrap(next));
  return { ...result, rerender, translate };
}

describe("DecafRange", () => {
  beforeEach(() => {
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      ...originalCache,
      en: {
        ...(originalCache.en ?? {}),
        errors: { required: "Required field" },
        "component.range.aria_label": "Range value",
      },
    };
  });

  afterAll(() => {
    I18nLoader.cache = originalCache;
  });

  it("renders a native range input with the translated fallback aria label", () => {
    const { container } = renderRange({ name: "volume" });
    const input = container.querySelector("input") as HTMLInputElement;
    expect(input).toBeTruthy();
    expect(input.type).toBe("range");
    expect(input.id.startsWith("volume-")).toBe(true);
    expect(input.getAttribute("aria-label")).toBe("Range value");
  });

  it("associates the label and marks required with the label theme slot", () => {
    const { container } = renderRange({
      name: "volume",
      label: "Volume",
      required: true,
    });
    const input = container.querySelector("input") as HTMLInputElement;
    const label = container.querySelector("label") as HTMLLabelElement;
    expect(label).toBeTruthy();
    expect(label.htmlFor).toBe(input.id);
    expect(input.hasAttribute("aria-label")).toBe(false);
    expect(label.textContent).toContain("Volume");
    for (const token of rangeTheme.label.split(" ")) {
      expect(label.classList.contains(token)).toBe(true);
    }
    const mark = label.querySelector("span") as HTMLElement;
    expect(mark.textContent).toBe("*");
    expect(mark.getAttribute("aria-hidden")).toBe("true");
    for (const token of labelTheme.requiredMark.split(" ")) {
      expect(mark.classList.contains(token)).toBe(true);
    }
    expect(container.querySelector(".space-y-1")).toBeTruthy();
  });

  it("renders the size slot for every supported size and the focus and disabled slots", () => {
    const { container, rerender } = renderRange({ name: "volume" });
    const input = () => container.querySelector("input") as HTMLInputElement;
    for (const size of ["small", "default", "large"] as RangeSize[]) {
      rerender({ name: "volume", size });
      for (const token of rangeTheme.size[size].split(" ")) {
        expect(input().classList.contains(token)).toBe(true);
      }
    }
    for (const token of rangeTheme.focus.split(" ")) {
      expect(input().classList.contains(token)).toBe(true);
    }
    expect(input().classList.contains("cursor-pointer")).toBe(true);

    rerender({ name: "volume", disabled: true });
    expect(input().disabled).toBe(true);
    for (const token of rangeTheme.disabled.split(" ")) {
      expect(input().classList.contains(token)).toBe(true);
    }
    expect(input().classList.contains("cursor-pointer")).toBe(false);
  });

  it("disables the native input for a disabled bound control", () => {
    const control = new RgxFormControl(30);
    control.disable();
    const onInput = jest.fn();
    const onValueChange = jest.fn();
    const { container } = renderRange({
      name: "volume",
      formControl: control,
      onInput,
      onValueChange,
    });
    const input = container.querySelector("input") as HTMLInputElement;
    expect(input.disabled).toBe(true);
    for (const token of rangeTheme.disabled.split(" ")) {
      expect(input.classList.contains(token)).toBe(true);
    }
    expect(input.style.getPropertyValue("--dcf-range-fill")).toBe("0%");
    fireEvent.input(input, { target: { value: "64" } });
    expect(onInput).not.toHaveBeenCalled();
    expect(onValueChange).not.toHaveBeenCalled();
    expect(control.value).toBe(30);
  });

  it("reflects value min max and step in the native input", () => {
    const { container } = renderRange({
      name: "volume",
      min: 10,
      max: 90,
      step: 5,
      value: 35,
    });
    const input = container.querySelector("input") as HTMLInputElement;
    expect(input.value).toBe("35");
    expect(input.getAttribute("aria-valuenow")).toBe("35");
    expect(input.min).toBe("10");
    expect(input.max).toBe("90");
    expect(input.step).toBe("5");
  });

  it("overrides every theme slot through the theme prop", () => {
    const result = render(
      <RgxServicesProvider>
        <DecafRange name="volume" label="Volume" showValue value={35} />
      </RgxServicesProvider>
    );
    const rerender = (theme?: Partial<IRangeTheme>) => {
      result.rerender(
        <RgxServicesProvider>
          <DecafRange
            name="volume"
            label="Volume"
            showValue
            value={35}
            theme={theme}
          />
        </RgxServicesProvider>
      );
    };
    expectThemeOverrideRendered<IRangeTheme>({
      theme: rangeTheme,
      rerender,
      container: result.container,
    });
  });

  it("paints the fill percent up to the thumb and drops the fill when disabled", () => {
    const { container, rerender } = renderRange({ name: "volume", value: 35 });
    const input = () => container.querySelector("input") as HTMLInputElement;
    expect(input().style.getPropertyValue("--dcf-range-fill")).toBe("35%");

    rerender({ name: "volume", value: 150 });
    expect(input().style.getPropertyValue("--dcf-range-fill")).toBe("100%");

    rerender({ name: "volume", value: -5 });
    expect(input().style.getPropertyValue("--dcf-range-fill")).toBe("0%");

    rerender({ name: "volume", disabled: true, value: 80 });
    expect(input().style.getPropertyValue("--dcf-range-fill")).toBe("0%");
  });

  it("uses the midpoint fill for an absent or non-numeric value without writing it", () => {
    const absent = renderRange({
      name: "volume",
      value: undefined as unknown as number,
    });
    const absentInput = absent.container.querySelector(
      "input"
    ) as HTMLInputElement;
    expect(absentInput.style.getPropertyValue("--dcf-range-fill")).toBe("50%");
    expect(absentInput.getAttribute("aria-valuenow")).toBe("50");

    const nonNumeric = renderRange({
      name: "volume",
      value: "abc" as unknown as number,
    });
    const nonNumericInput = nonNumeric.container.querySelector(
      "input"
    ) as HTMLInputElement;
    expect(nonNumericInput.style.getPropertyValue("--dcf-range-fill")).toBe(
      "50%"
    );
    expect(nonNumericInput.getAttribute("aria-valuenow")).toBe("50");

    const control = new RgxFormControl(null);
    const bound = renderRange({ name: "volume", formControl: control });
    const boundInput = bound.container.querySelector(
      "input"
    ) as HTMLInputElement;
    expect(boundInput.style.getPropertyValue("--dcf-range-fill")).toBe("50%");
    expect(control.value).toBeNull();
  });

  it("follows a bound control without ever writing a value into it", () => {
    const control = new RgxFormControl(null);
    const { container } = renderRange({
      name: "volume",
      formControl: control,
    });
    const input = () => container.querySelector("input") as HTMLInputElement;
    expect(input().style.getPropertyValue("--dcf-range-fill")).toBe("50%");
    expect(control.value).toBeNull();

    act(() => control.setValue(30));
    expect(input().style.getPropertyValue("--dcf-range-fill")).toBe("30%");
    expect(input().getAttribute("aria-valuenow")).toBe("30");
    expect(control.value).toBe(30);

    const group = new RgxFormGroup({
      volume: new RgxFormControl(null),
    });
    const grouped = renderRange({ name: "volume", formGroup: group });
    const groupInput = () =>
      grouped.container.querySelector("input") as HTMLInputElement;
    expect(groupInput().style.getPropertyValue("--dcf-range-fill")).toBe("50%");
    expect(group.get("volume")?.value).toBeNull();

    act(() => {
      group.get("volume")?.setValue(30);
    });
    expect(groupInput().style.getPropertyValue("--dcf-range-fill")).toBe("30%");
    expect(groupInput().getAttribute("aria-valuenow")).toBe("30");
  });

  it("updates the numeric value and emits input and change events", () => {
    const onValueChange = jest.fn();
    const onInput = jest.fn();
    const onChange = jest.fn();
    const control = new RgxFormControl(0);
    const { container } = renderRange({
      name: "volume",
      formControl: control,
      onValueChange,
      onInput,
      onChange,
    });
    const input = container.querySelector("input") as HTMLInputElement;
    fireEvent.input(input, { target: { value: "64" } });
    expect(onValueChange).toHaveBeenLastCalledWith(64);
    expect(onInput).toHaveBeenCalled();
    expect(onInput.mock.calls[0][0].value).toBe("64");
    expect(onInput.mock.calls[0][0].event).toBeTruthy();
    expect(input.value).toBe("64");
    expect(input.getAttribute("aria-valuenow")).toBe("64");
    expect(control.value).toBe(64);
    expect(control.dirty).toBe(true);

    onChange.mockClear();
    fireEvent.change(input, { target: { value: "70" } });
    expect(onChange).toHaveBeenCalled();
    expect(onChange.mock.calls[0][0].value).toBe("70");
    expect(control.value).toBe(70);
  });

  it("tracks the live readout with suffix when showValue is true", () => {
    const { container } = renderRange({
      name: "volume",
      showValue: true,
      valueSuffix: "×",
      value: 35,
    });
    const readout = () => container.querySelector("[data-testid='range-value']") as HTMLElement;
    expect(readout()).toBeTruthy();
    expect(readout().textContent).toBe("35×");
    expect(readout().getAttribute("aria-hidden")).toBe("true");
    for (const token of rangeTheme.feedback.split(" ")) {
      expect(readout().classList.contains(token)).toBe(true);
    }
    const input = container.querySelector("input") as HTMLInputElement;
    fireEvent.input(input, { target: { value: "64" } });
    expect(readout().textContent).toBe("64×");
  });

  it("renders the error alert and keeps the helper described", () => {
    const control = new RgxFormControl("", {
      validators: [requiredValidator],
    });
    control.markAsTouched();
    const { container, rerender } = renderRange({
      name: "volume",
      for: "volume-input",
      formControl: control,
      hint: "Choose volume",
    });
    const input = () => container.querySelector("input") as HTMLInputElement;
    expect(input().getAttribute("aria-invalid")).toBe("true");
    expect(input().getAttribute("aria-describedby")).toBe(
      "volume-input-error volume-input-helper"
    );
    const alert = container.querySelector("[role='alert']") as HTMLElement;
    expect(alert).toBeTruthy();
    expect(alert.getAttribute("id")).toBe("volume-input-error");
    expect(alert.textContent).toContain("Required field");
    expect(container.querySelector("#volume-input-helper")?.textContent).toBe(
      "Choose volume"
    );

    rerender({
      name: "volume",
      for: "volume-input",
      formControl: control,
      hint: "Choose volume",
      error: false,
    });
    expect(container.querySelector("[role='alert']")).toBeNull();
    expect(input().hasAttribute("aria-invalid")).toBe(false);
    expect(input().getAttribute("aria-describedby")).toBe(
      "volume-input-helper"
    );
  });
});
