/**
 * @module tests/unit/components/radio.spec
 * @description Proves the `DecafRadio` contract: options radiogroup and single branch,
 * selection and empty-selection guard, disabled rules, the default/checkbox/switcher modes,
 * CREATE auto-select, the read-only matched label, hint/error described-by ids, size/color/
 * placement classes and the theme override helper.
 */
import React from "react";
import { fireEvent, render } from "@testing-library/react";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import { RgxFormControl } from "../../../src/lib/engine/form-controls";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafRadio,
  type DecafRadioProps,
} from "../../../src/lib/components/form-elements/radio/DecafRadio";
import {
  radioTheme,
  type IRadioTheme,
  type RadioMode,
} from "../../../src/lib/components/form-elements/radio/theme";

const originalCache = I18nLoader.cache;

function requiredValidator(control: { value: unknown }) {
  return control.value ? null : { required: true };
}

function renderRadio(props: DecafRadioProps = {}) {
  const translate = new RgxTranslateService("en", "en");
  const wrap = (next: DecafRadioProps) => (
    <RgxServicesProvider translateService={translate}>
      <DecafRadio {...next} />
    </RgxServicesProvider>
  );
  const result = render(wrap(props));
  const rerender = (next: DecafRadioProps = {}) => result.rerender(wrap(next));
  return { ...result, rerender, translate };
}

function elementWithClasses(
  container: HTMLElement,
  classes: string
): HTMLElement | null {
  const tokens = classes.split(" ").filter(Boolean);
  const all = Array.from(container.querySelectorAll("*")) as HTMLElement[];
  return (
    all.find((element) =>
      tokens.every((token) => element.classList.contains(token))
    ) ?? null
  );
}

function expectSlotRendered(container: HTMLElement, classes: string): void {
  expect([
    `slot not rendered: "${classes}"`,
    !!elementWithClasses(container, classes),
  ]).toEqual([`slot not rendered: "${classes}"`, true]);
}

function radioInputs(container: HTMLElement): HTMLInputElement[] {
  return Array.from(
    container.querySelectorAll("input[type='radio']")
  ) as HTMLInputElement[];
}

const options = [
  { text: "opt.a", value: "a" },
  { text: "opt.b", value: "b" },
];

describe("DecafRadio", () => {
  beforeEach(() => {
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      ...originalCache,
      en: {
        ...(originalCache.en ?? {}),
        errors: { required: "Required field" },
        "opt.a": "Option A",
        "opt.b": "Option B",
        "plan.basic": "Basic plan",
      },
    };
  });

  afterAll(() => {
    I18nLoader.cache = originalCache;
  });

  it("falls an unknown mode value back to the default appearance", () => {
    const { container } = renderRadio({
      name: "plan",
      label: "Plan",
      options,
      value: "a",
      mode: "bogus" as RadioMode,
    });
    expect(container.querySelector(".radio-control")).toBeTruthy();
    expect(container.querySelector(".radio-dot")).toBeTruthy();
    expect(elementWithClasses(container, radioTheme.modeControl.checkbox)).toBeNull();
    expect(elementWithClasses(container, radioTheme.modeControl.switcher)).toBeNull();
  });

  it("renders the options radiogroup with a shared name and translated labels", () => {
    const { container } = renderRadio({
      name: "plan",
      label: "Choose a plan",
      options,
      value: "b",
    });
    const group = container.querySelector("[role='radiogroup']") as HTMLElement;
    expect(group).toBeTruthy();
    const labelledBy = group.getAttribute("aria-labelledby") as string;
    expect(labelledBy).toBeTruthy();
    const label = container.querySelector(`[id="${labelledBy}"]`) as HTMLElement;
    expect(label).toBeTruthy();
    expect(label.textContent).toContain("Choose a plan");
    const inputs = radioInputs(container);
    expect(inputs.length).toBe(2);
    for (const input of inputs) {
      expect(input.name).toBe("plan");
      expect(input.type).toBe("radio");
    }
    expect(inputs[0].id).toBe(`${inputs[0].id}`);
    expect(inputs[0].id.endsWith("-0")).toBe(true);
    expect(inputs[1].id.endsWith("-1")).toBe(true);
    expect(inputs[1].checked).toBe(true);
    expect(container.textContent).toContain("Option A");
    expect(container.textContent).toContain("Option B");
  });

  it("selects an option updates the value and emits a change event", () => {
    const onChange = jest.fn();
    const onValueChange = jest.fn();
    const control = new RgxFormControl("a");
    const { container } = renderRadio({
      name: "plan",
      label: "Plan",
      options,
      formControl: control,
      onChange,
      onValueChange,
    });
    const inputs = radioInputs(container);
    expect(inputs[0].checked).toBe(true);
    fireEvent.click(inputs[1]);
    expect(onValueChange).toHaveBeenCalledWith("b");
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ value: "b" })
    );
    expect(control.value).toBe("b");
    expect(control.dirty).toBe(true);
    expect(radioInputs(container)[1].checked).toBe(true);
    expect(radioInputs(container)[0].checked).toBe(false);
  });

  it("allows clearing the selection only when allowEmptySelection is true", () => {
    const onChange = jest.fn();
    const onValueChange = jest.fn();
    const control = new RgxFormControl("a");
    const { container, rerender } = renderRadio({
      name: "plan",
      label: "Plan",
      options: [{ text: "opt.a", value: "a" }],
      formControl: control,
      onChange,
      onValueChange,
    });
    fireEvent.click(radioInputs(container)[0]);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(control.value).toBe("a");
    expect(radioInputs(container)[0].checked).toBe(true);

    rerender({
      name: "plan",
      label: "Plan",
      options: [{ text: "opt.a", value: "a" }],
      formControl: control,
      onChange,
      onValueChange,
      allowEmptySelection: true,
    });
    fireEvent.click(radioInputs(container)[0]);
    expect(onValueChange).toHaveBeenLastCalledWith(undefined);
    expect(control.value).toBeNull();
    expect(radioInputs(container)[0].checked).toBe(false);
  });

  it("renders the default checkbox and switcher modes with their control classes", () => {
    const checkbox = renderRadio({
      name: "plan-cb",
      label: "Plan",
      options,
      value: "a",
      mode: "checkbox",
    });
    expectSlotRendered(
      checkbox.container,
      radioTheme.modeControl.checkbox
    );
    expectSlotRendered(
      checkbox.container,
      `${radioTheme.modeInput.checkbox} ${radioTheme.modeChecked.blue}`
    );
    expectSlotRendered(checkbox.container, radioTheme.modeCheckIcon.blue);
    expect(checkbox.container.querySelector(".radio-control")).toBeNull();
    checkbox.unmount();

    const switcher = renderRadio({
      name: "plan-sw",
      label: "Plan",
      options,
      value: "a",
      mode: "switcher",
    });
    expectSlotRendered(switcher.container, radioTheme.modeInput.switcher);
    expectSlotRendered(
      switcher.container,
      `${radioTheme.modeControl.switcher} ${radioTheme.modeSwitchTrack.blue.on}`
    );
    expectSlotRendered(
      switcher.container,
      `${radioTheme.modeSwitchKnobBase} ${radioTheme.modeSwitchKnob.on}`
    );
    expect(
      elementWithClasses(
        switcher.container,
        `${radioTheme.modeControl.switcher} ${radioTheme.modeSwitchTrack.blue.off}`
      )
    ).toBeTruthy();
    expect(
      elementWithClasses(
        switcher.container,
        `${radioTheme.modeSwitchKnobBase} ${radioTheme.modeSwitchKnob.off}`
      )
    ).toBeTruthy();
    expect(switcher.container.querySelector(".radio-control")).toBeNull();
    switcher.unmount();

    const checkerMode = renderRadio({
      name: "plan-cb-single",
      label: "Plan",
      mode: "checkbox",
      checked: true,
    });
    expectSlotRendered(checkerMode.container, radioTheme.modeControl.checkbox);
    expectSlotRendered(checkerMode.container, radioTheme.modeCheckIcon.blue);
    checkerMode.unmount();

    const switcherSingle = renderRadio({
      name: "plan-sw-single",
      label: "Plan",
      mode: "switcher",
      checked: true,
    });
    expectSlotRendered(
      switcherSingle.container,
      `${radioTheme.modeSwitchKnobBase} ${radioTheme.modeSwitchKnob.on}`
    );
    switcherSingle.unmount();
  });

  it("ignores clicks on disabled options and the disabled group", () => {
    const onChange = jest.fn();
    const { container, rerender } = renderRadio({
      name: "plan",
      label: "Plan",
      options: [
        { text: "opt.a", value: "a" },
        { text: "opt.b", value: "b", disabled: true },
      ],
      value: "a",
      onChange,
    });
    const inputs = radioInputs(container);
    expect(inputs[1].disabled).toBe(true);
    fireEvent.click(inputs[1]);
    expect(onChange).not.toHaveBeenCalled();
    expect(inputs[0].checked).toBe(true);

    rerender({
      name: "plan",
      label: "Plan",
      options: [
        { text: "opt.a", value: "a" },
        { text: "opt.b", value: "b" },
      ],
      value: "a",
      disabled: true,
      onChange,
    });
    const disabledInputs = radioInputs(container);
    for (const input of disabledInputs) expect(input.disabled).toBe(true);
    fireEvent.click(disabledInputs[1]);
    expect(onChange).not.toHaveBeenCalled();
    expect(container.textContent).toContain("Option A");
  });

  it("renders label and option text as text never as markup", () => {
    const { container } = renderRadio({
      name: "plan",
      label: "<em>Plan</em>",
      options: [{ text: "<b>Option</b>", value: "a" }],
    });
    expect(container.textContent).toContain("<em>Plan</em>");
    expect(container.textContent).toContain("<b>Option</b>");
    expect(container.querySelector("em")).toBeNull();
    expect(container.querySelector("b")).toBeNull();
  });

  it("renders the single radio branch with checked and change semantics", () => {
    const control = new RgxFormControl("basic");
    const onChange = jest.fn();
    const { container, rerender } = renderRadio({
      name: "plan",
      label: "Plan",
      checked: true,
      required: true,
      value: "basic",
    });
    let input = radioInputs(container)[0];
    expect(input).toBeTruthy();
    expect(input.checked).toBe(true);
    expect(input.getAttribute("aria-required")).toBe("true");
    expect(input.hasAttribute("required")).toBe(false);
    expectSlotRendered(container, radioTheme.requiredMark);

    rerender({
      name: "plan",
      label: "Plan",
      checked: false,
      required: true,
      formControl: control,
      onChange,
    });
    input = radioInputs(container)[0];
    fireEvent.click(input);
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ value: "basic" })
    );
    expect(control.dirty).toBe(true);
  });

  it("auto-selects the first option in a required create group", () => {
    const control = new RgxFormControl(undefined);
    const { container } = renderRadio({
      name: "plan",
      label: "Plan",
      options,
      required: true,
      operation: "create",
      formControl: control,
    });
    const inputs = radioInputs(container);
    expect(inputs[0].checked).toBe(true);
    expect(inputs[1].checked).toBe(false);
    expect(control.value).toBe("a");
  });

  it("re-runs the create auto-select when the bound control is replaced", () => {
    const firstControl = new RgxFormControl(undefined);
    const { container, rerender } = renderRadio({
      name: "plan",
      label: "Plan",
      options,
      required: true,
      operation: "create",
      formControl: firstControl,
    });
    expect(radioInputs(container)[0].checked).toBe(true);
    const replacement = new RgxFormControl(undefined);
    rerender({
      name: "plan",
      label: "Plan",
      options,
      required: true,
      operation: "create",
      formControl: replacement,
    });
    expect(radioInputs(container)[0].checked).toBe(true);
    expect(replacement.value).toBe("a");
  });

  it("renders the readonly branch with the matched translated option label", () => {
    const { container, rerender } = renderRadio({
      name: "plan",
      label: "Plan",
      options: [{ text: "plan.basic", value: "basic" }],
      value: "basic",
      readonly: true,
    });
    expect(container.querySelector("input")).toBeNull();
    expect(container.textContent).toContain("Plan");
    expect(container.textContent).toContain("Basic plan");
    expectSlotRendered(container, radioTheme.readonlyGroup);
    expectSlotRendered(container, radioTheme.readonlyText);

    rerender({
      name: "plan",
      label: "Plan",
      options: [{ text: "plan.basic", value: "basic" }],
      value: "basic",
      readonly: true,
      translatable: false,
    });
    expect(container.textContent).toContain("plan.basic");
    expect(container.textContent).not.toContain("Basic plan");

    rerender({
      name: "plan",
      label: "Plan",
      options: [{ text: "plan.basic", value: "basic" }],
      value: "raw.key",
      readonly: true,
      translatable: true,
    });
    expect(container.textContent).toContain("raw.key");
  });

  it("renders the hint and the shared field error with described-by ids", () => {
    const control = new RgxFormControl("", {
      validators: [requiredValidator],
    });
    control.markAsTouched();
    const { container } = renderRadio({
      name: "plan",
      for: "plan-field",
      label: "Plan",
      options,
      formControl: control,
      hint: "Some hint",
    });
    const error = container.querySelector(
      "#plan-field-error"
    ) as HTMLElement;
    expect(error).toBeTruthy();
    expect(error.textContent).toContain("Required field");
    const hint = container.querySelector("#plan-field-helper") as HTMLElement;
    expect(hint.textContent).toBe("Some hint");
    expectSlotRendered(container, radioTheme.hint.options);
    const input = radioInputs(container)[0];
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.getAttribute("aria-describedby")).toBe(
      "plan-field-error plan-field-helper"
    );
  });

  it("applies size color placement and alignment classes", () => {
    const { container, rerender } = renderRadio({
      name: "plan",
      label: "Plan",
      options,
      value: "a",
      justify: "space-between",
      alignment: "end",
    });
    expectSlotRendered(
      container,
      `${radioTheme.optionsGroup.base} ${radioTheme.optionsGroup.md}`
    );
    expectSlotRendered(container, radioTheme.control.md);
    expectSlotRendered(container, radioTheme.control.checked);
    expectSlotRendered(container, radioTheme.dot.enabled);
    expect(
      elementWithClasses(container, "flex justify-between items-end")
    ).toBeTruthy();

    rerender({
      name: "plan",
      label: "Plan",
      options,
      value: "a",
      justify: "start",
      alignment: "start",
    });
    expect(
      elementWithClasses(container, "flex justify-start items-start")
    ).toBeTruthy();

    rerender({
      name: "plan",
      label: "Plan",
      options,
      value: "a",
      justify: "start",
      alignment: "center",
    });
    expect(
      elementWithClasses(container, "flex justify-start items-center")
    ).toBeTruthy();

    rerender({ name: "plan", label: "Plan", options, value: "a", size: "sm" });
    expectSlotRendered(
      container,
      `${radioTheme.optionsGroup.base} ${radioTheme.optionsGroup.sm}`
    );
    expectSlotRendered(container, radioTheme.control.sm);
    expectSlotRendered(container, radioTheme.dot.sm);
    expect(
      optionLabelContains(container, "text-[length:calc(var(--dcf-control-height)/3)]")
    ).toBe(true);

    rerender({
      name: "plan",
      label: "Plan",
      options,
      value: "a",
      color: "gray",
    });
    expect(
      elementWithClasses(
        container,
        `${radioTheme.control.base} ${radioTheme.control.md} ${radioTheme.controlChecked.gray}`
      )
    ).toBeTruthy();
    expectSlotRendered(container, radioTheme.dotEnabled.gray);

    rerender({
      name: "plan",
      label: "Plan",
      options,
      value: "a",
      labelPlacement: "start",
    });
    expect(container.querySelector(".order-1")).toBeTruthy();
    expect(container.querySelector(".order-2")).toBeTruthy();

    rerender({
      name: "plan",
      label: "Plan",
      options,
      value: "a",
      labelPlacement: "fixed",
    });
    expectSlotRendered(container, "order-1 w-40 shrink-0");

    rerender({
      name: "plan",
      label: "Plan",
      options,
      value: "a",
      labelPlacement: "floating",
    });
    expect(container.querySelector(".order-1")).toBeNull();
    expect(container.querySelector(".order-2")).toBeNull();
    expect(
      elementWithClasses(container, "flex justify-start items-center")
    ).toBeTruthy();

    rerender({
      name: "plan",
      label: "Plan",
      options,
      value: "a",
      labelPlacement: "stacked",
    });
    expect(
      elementWithClasses(container, "flex flex-col items-center justify-start")
    ).toBeTruthy();
  });

  it("overrides every theme slot through the theme prop", () => {
    const result = render(
      <RgxServicesProvider>
        <DecafRadio name="plan" label="Plan" checked required hint="Some hint" />
      </RgxServicesProvider>
    );
    const rerender = (theme?: Partial<IRadioTheme>) => {
      result.rerender(
        <RgxServicesProvider>
          <DecafRadio
            name="plan"
            label="Plan"
            checked
            required
            hint="Some hint"
            theme={theme}
          />
        </RgxServicesProvider>
      );
    };
    expectThemeOverrideRendered<IRadioTheme>({
      theme: radioTheme,
      rerender,
      container: result.container,
    });
  });
});

function optionLabelContains(
  container: HTMLElement,
  token: string
): boolean {
  const label = Array.from(container.querySelectorAll("label")).find(
    (entry) => entry.querySelector("input")
  ) as HTMLElement | undefined;
  return !!label && label.classList.contains(token);
}
