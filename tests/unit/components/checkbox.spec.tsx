/**
 * @module tests/unit/components/checkbox.spec
 * @description Proves the `DecafCheckbox` contract: single box, switch, options group and
 * read-only badge branches, value-derived checked state, indeterminate behavior, layout and
 * color classes, required announcement, auto-select on CREATE, hint/error described-by ids and
 * the theme override helper.
 */
import React from "react";
import { fireEvent, render } from "@testing-library/react";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import { RgxFormControl } from "../../../src/lib/engine/form-controls";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafCheckbox,
  type DecafCheckboxProps,
} from "../../../src/lib/components/form-elements/checkbox/DecafCheckbox";
import {
  checkboxTheme,
  type ICheckboxTheme,
} from "../../../src/lib/components/form-elements/checkbox/theme";

const originalCache = I18nLoader.cache;

function requiredValidator(control: { value: unknown }) {
  return control.value ? null : { required: true };
}

function renderCheckbox(props: DecafCheckboxProps = {}) {
  const translate = new RgxTranslateService("en", "en");
  const wrap = (next: DecafCheckboxProps) => (
    <RgxServicesProvider translateService={translate}>
      <DecafCheckbox {...next} />
    </RgxServicesProvider>
  );
  const result = render(wrap(props));
  const rerender = (next: DecafCheckboxProps = {}) => result.rerender(wrap(next));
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

describe("DecafCheckbox", () => {
  beforeEach(() => {
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      ...originalCache,
      en: {
        ...(originalCache.en ?? {}),
        errors: { required: "Required field" },
        "common.yes": "Yes",
        "common.no": "No",
        "common.enabled": "Enabled",
        "common.disabled": "Disabled",
      },
    };
  });

  afterAll(() => {
    I18nLoader.cache = originalCache;
  });

  it("renders the single box appearance with the label and check icon when checked", () => {
    const { container } = renderCheckbox({
      name: "agree",
      label: "Accept terms",
      checked: true,
      required: true,
    });
    const input = container.querySelector(
      "input[type='checkbox']"
    ) as HTMLInputElement;
    expect(input).toBeTruthy();
    expect(input.checked).toBe(true);
    expect(input.id.startsWith("agree-")).toBe(true);
    expect(container.textContent).toContain("Accept terms");
    expect(container.querySelector("svg path[d='m2.5 6.25 2.1 2.1 4.9-4.9']")).toBeTruthy();
    expectSlotRendered(container, checkboxTheme.group);
    expectSlotRendered(
      container,
      `${checkboxTheme.boxLabel.base} ${checkboxTheme.boxLabel.enabled}`
    );
    expectSlotRendered(container, checkboxTheme.boxWrap);
    expectSlotRendered(container, checkboxTheme.boxInput);
    expectSlotRendered(container, `${checkboxTheme.boxInput} ${checkboxTheme.boxChecked.blue}`);
    expectSlotRendered(container, checkboxTheme.optionText);
    expectSlotRendered(container, checkboxTheme.checkIcon.blue);
    expectSlotRendered(container, checkboxTheme.requiredMark);
  });

  it("renders the indeterminate minus icon and clears it on change", () => {
    const onIndeterminateChange = jest.fn();
    const { container } = renderCheckbox({
      name: "agree",
      label: "Partial",
      checked: true,
      indeterminate: true,
      onIndeterminateChange,
    });
    expect(container.querySelector("svg path[d='M2.5 6h7']")).toBeTruthy();
    expectSlotRendered(container, checkboxTheme.minusIcon.blue);

    fireEvent.click(
      container.querySelector("input[type='checkbox']") as HTMLInputElement
    );
    expect(container.querySelector("svg path[d='M2.5 6h7']")).toBeNull();
    expect(onIndeterminateChange).toHaveBeenCalledWith(false);
  });

  it("applies justify alignment label placement and color classes", () => {
    const { container, rerender } = renderCheckbox({
      name: "agree",
      label: "Terms",
      justify: "end",
      alignment: "end",
      checked: true,
    });
    const label = () => container.querySelector("label") as HTMLElement;
    expect(label().classList.contains("justify-end")).toBe(true);
    expect(label().classList.contains("items-end")).toBe(true);
    expect(label().querySelector(".order-2")).toBeNull();

    rerender({ name: "agree", label: "Terms", labelPlacement: "start" });
    expect(label().querySelector(".order-1")).toBeTruthy();
    expectSlotRendered(container, "order-1 mr-2");

    rerender({ name: "agree", label: "Terms", labelPlacement: "stacked" });
    expect(label().classList.contains("flex-col")).toBe(true);
    expect(label().classList.contains("items-start")).toBe(true);
    expect(label().querySelector(".order-2")).toBeTruthy();

    rerender({
      name: "agree",
      label: "Terms",
      labelPlacement: "fixed",
    });
    expectSlotRendered(container, "order-1 w-40 shrink-0 mr-2");

    rerender({
      name: "agree",
      label: "Terms",
      labelPlacement: "floating",
    });
    expect(label().querySelector(".order-2")).toBeNull();
    expectSlotRendered(container, `${checkboxTheme.optionText} ml-2`);

    rerender({ name: "agree", label: "Terms", alignment: "center" });
    expect(label().classList.contains("items-center")).toBe(true);

    rerender({ name: "agree", label: "Terms", alignment: "start" });
    expect(label().classList.contains("items-start")).toBe(true);

    rerender({ name: "agree", label: "Terms", justify: "start" });
    expect(label().classList.contains("justify-start")).toBe(true);

    rerender({ name: "agree", label: "Terms", justify: "space-between" });
    expect(label().classList.contains("justify-between")).toBe(true);

    rerender({ name: "agree", label: "Terms", color: "gray", checked: true });
    const input = container.querySelector(
      "input[type='checkbox']"
    ) as HTMLElement;
    expect(input.classList.contains("checked:bg-gray-800")).toBe(true);
    expect(input.classList.contains("checked:bg-primary-500")).toBe(false);
  });

  it("renders label and option text as text never as markup", () => {
    const single = renderCheckbox({
      name: "agree",
      label: "<em>Agree</em>",
    });
    expect(single.container.textContent).toContain("<em>Agree</em>");
    expect(single.container.querySelector("em")).toBeNull();

    const group = renderCheckbox({
      name: "channels",
      options: [{ value: "a", text: "<b>Option</b>" }],
    });
    expect(group.container.textContent).toContain("<b>Option</b>");
    expect(group.container.querySelector("b")).toBeNull();
  });

  it("renders the switch appearance with the hidden role switch input and track and knob classes", () => {
    const { container, rerender } = renderCheckbox({
      name: "notify",
      label: "Notifications",
      switcher: true,
    });
    const input = () =>
      container.querySelector("input[type='checkbox']") as HTMLInputElement;
    expect(input().getAttribute("role")).toBe("switch");
    expect(input().classList.contains("sr-only")).toBe(true);
    expect(input().classList.contains("peer")).toBe(true);
    expectSlotRendered(container, checkboxTheme.hiddenInput);
    expectSlotRendered(
      container,
      `${checkboxTheme.switch.trackBase} ${checkboxTheme.switchTrack.blue.off}`
    );
    expectSlotRendered(
      container,
      `${checkboxTheme.switch.knobBase} ${checkboxTheme.switchKnob.off}`
    );
    expectSlotRendered(
      container,
      `${checkboxTheme.switchLabel.base} ${checkboxTheme.switchLabel.enabled}`
    );

    rerender({
      name: "notify",
      label: "Notifications",
      switcher: true,
      checked: true,
    });
    expectSlotRendered(
      container,
      `${checkboxTheme.switch.trackBase} ${checkboxTheme.switchTrack.blue.on}`
    );
    expectSlotRendered(
      container,
      `${checkboxTheme.switch.knobBase} ${checkboxTheme.switchKnob.on}`
    );
  });

  it("toggles the switch and emits changeEvent with the string boolean value", () => {
    const onChange = jest.fn();
    const onCheckedChange = jest.fn();
    const { container } = renderCheckbox({
      name: "notify",
      label: "Notifications",
      switcher: true,
      onChange,
      onCheckedChange,
    });
    const input = container.querySelector(
      "input[type='checkbox']"
    ) as HTMLInputElement;
    fireEvent.click(input);
    expect(onCheckedChange).toHaveBeenCalledWith(true);
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ value: "true" })
    );
    expect(onChange.mock.calls[0][0].event).toBeTruthy();
    expect(input.checked).toBe(true);
  });

  it("ignores clicks when disabled and paints the disabled switch", () => {
    const onChange = jest.fn();
    const { container } = renderCheckbox({
      name: "notify",
      label: "Notifications",
      switcher: true,
      disabled: true,
      onChange,
    });
    const input = container.querySelector(
      "input[type='checkbox']"
    ) as HTMLInputElement;
    expect(input.disabled).toBe(true);
    expectSlotRendered(
      container,
      `${checkboxTheme.switch.trackBase} ${checkboxTheme.switch.trackDisabled}`
    );
    expectSlotRendered(
      container,
      `${checkboxTheme.switchLabel.base} ${checkboxTheme.switchLabel.disabled}`
    );
    fireEvent.click(input);
    expect(onChange).not.toHaveBeenCalled();
    expect(input.checked).toBe(false);
  });

  it("announces required on the single inputs and never on the options group", () => {
    const { container, rerender } = renderCheckbox({
      name: "agree",
      label: "Agree",
      required: true,
    });
    const input = () =>
      container.querySelector("input[type='checkbox']") as HTMLInputElement;
    expect(input().getAttribute("aria-required")).toBe("true");
    expect(input().hasAttribute("required")).toBe(false);

    rerender({ name: "agree", label: "Agree", required: true, switcher: true });
    expect(input().getAttribute("aria-required")).toBe("true");
    expect(input().hasAttribute("required")).toBe(false);

    rerender({
      name: "agree",
      label: "Agree",
      required: true,
      options: [
        { value: "a", text: "A" },
        { value: "b", text: "B" },
      ],
    });
    const group = container.querySelector("[role='group']") as HTMLElement;
    expect(group.hasAttribute("aria-required")).toBe(false);
    for (const option of Array.from(
      container.querySelectorAll("input[type='checkbox']")
    ) as HTMLInputElement[]) {
      expect(option.hasAttribute("aria-required")).toBe(false);
    }
  });

  it("renders the options checkbox group and toggles array values", () => {
    const onChange = jest.fn();
    const { container } = renderCheckbox({
      name: "channels",
      options: [
        { value: "Male", text: "Male" },
        { value: "Female", text: "Female" },
      ],
      value: ["Male"],
      onChange,
    });
    const inputs = () =>
      Array.from(
        container.querySelectorAll("input[type='checkbox']")
      ) as HTMLInputElement[];
    expect(inputs().length).toBe(2);
    expect(inputs()[0].checked).toBe(true);
    expect(inputs()[1].checked).toBe(false);

    fireEvent.click(inputs()[1]);
    expect(inputs()[0].checked).toBe(true);
    expect(inputs()[1].checked).toBe(true);
    expect(onChange.mock.calls[0][0].value).toEqual(["Male", "Female"]);

    fireEvent.click(inputs()[0]);
    expect(inputs()[0].checked).toBe(false);
    expect(inputs()[1].checked).toBe(true);
    expect(onChange.mock.calls[1][0].value).toEqual(["Female"]);
  });

  it("disables single options and labels the group through aria-labelledby", () => {
    const { container } = renderCheckbox({
      name: "channels",
      label: "Pick channels",
      options: [
        { value: "a", text: "Option A" },
        { value: "b", text: "Option B", disabled: true },
      ],
    });
    const group = container.querySelector("[role='group']") as HTMLElement;
    const labelledBy = group.getAttribute("aria-labelledby") as string;
    expect(labelledBy).toBeTruthy();
    const label = container.querySelector(`[id="${labelledBy}"]`) as HTMLElement;
    expect(label).toBeTruthy();
    expect(label.textContent).toContain("Pick channels");
    const inputs = Array.from(
      container.querySelectorAll("input[type='checkbox']")
    ) as HTMLInputElement[];
    expect(inputs[0].disabled).toBe(false);
    expect(inputs[1].disabled).toBe(true);
    const optionLabels = Array.from(
      container.querySelectorAll("label")
    ).filter((entry) => entry.querySelector("input")) as HTMLElement[];
    expect(optionLabels.length).toBe(2);
    expect(optionLabels[0].classList.contains("cursor-not-allowed")).toBe(
      false
    );
    expect(optionLabels[1].classList.contains("cursor-not-allowed")).toBe(true);
  });

  it("auto-selects the first option in a required create options group", () => {
    const control = new RgxFormControl(undefined);
    const { container } = renderCheckbox({
      name: "channels",
      options: [
        { value: "a", text: "Option A" },
        { value: "b", text: "Option B" },
      ],
      required: true,
      operation: "create",
      formControl: control,
    });
    const inputs = Array.from(
      container.querySelectorAll("input[type='checkbox']")
    ) as HTMLInputElement[];
    expect(inputs[0].checked).toBe(true);
    expect(inputs[1].checked).toBe(false);
    expect(control.value).toEqual(["a"]);
  });

  it("re-runs the required CREATE auto-select for a replacement form control", () => {
    const firstControl = new RgxFormControl(undefined);
    const options = [
      { value: "a", text: "Option A" },
      { value: "b", text: "Option B" },
    ];
    const { container, rerender } = renderCheckbox({
      name: "channels",
      options,
      required: true,
      operation: "create",
      formControl: firstControl,
    });
    const inputs = () =>
      Array.from(
        container.querySelectorAll("input[type='checkbox']")
      ) as HTMLInputElement[];
    expect(inputs()[0].checked).toBe(true);
    expect(firstControl.value).toEqual(["a"]);

    // The CREATE form swaps in a fresh empty control; the previous control
    // must not latch the auto-selection off for the new one.
    const replacement = new RgxFormControl(undefined);
    rerender({
      name: "channels",
      options,
      required: true,
      operation: "create",
      formControl: replacement,
    });
    expect(inputs()[0].checked).toBe(true);
    expect(inputs()[1].checked).toBe(false);
    expect(replacement.value).toEqual(["a"]);
  });

  it("derives checked from a non-null value and leaves it untouched when the value is null", () => {
    const { container, rerender } = renderCheckbox({
      name: "agree",
      value: "Male",
    });
    const input = () =>
      container.querySelector("input[type='checkbox']") as HTMLInputElement;
    expect(input().checked).toBe(true);

    rerender({ name: "agree", value: "false" });
    expect(input().checked).toBe(false);

    rerender({ name: "agree", value: null, checked: true });
    expect(input().checked).toBe(true);
  });

  it("renders the readonly badge with yes no or enabled disabled keys per appearance", () => {
    const { container, rerender } = renderCheckbox({
      name: "agree",
      label: "Agree",
      checked: true,
      readonly: true,
    });
    expect(container.textContent).toContain("Yes");
    expectSlotRendered(container, checkboxTheme.badge.on);
    expectSlotRendered(container, checkboxTheme.readonlyGroup);
    expectSlotRendered(container, checkboxTheme.readonlyLabel);
    expectSlotRendered(container, checkboxTheme.readonlyTextWrap);
    expect(container.querySelector("input")).toBeNull();

    rerender({ name: "agree", label: "Agree", checked: false, readonly: true });
    expect(container.textContent).toContain("No");
    expectSlotRendered(container, checkboxTheme.badge.off);

    rerender({
      name: "agree",
      label: "Agree",
      checked: true,
      readonly: true,
      switcher: true,
    });
    expect(container.textContent).toContain("Enabled");
    expect(container.textContent).not.toContain("Yes");

    rerender({
      name: "agree",
      label: "Agree",
      checked: false,
      readonly: true,
      switcher: true,
    });
    expect(container.textContent).toContain("Disabled");
  });

  it("renders the hint per branch and the shared field error with described-by ids", () => {
    const control = new RgxFormControl("", {
      validators: [requiredValidator],
    });
    control.markAsTouched();
    const { container, rerender } = renderCheckbox({
      name: "agree",
      for: "agree-field",
      label: "Agree",
      formControl: control,
      hint: "Some hint",
    });
    const error = container.querySelector(
      "#agree-field-error"
    ) as HTMLElement;
    expect(error).toBeTruthy();
    expect(error.textContent).toContain("Required field");
    const hint = container.querySelector("#agree-field-helper") as HTMLElement;
    expect(hint.textContent).toBe("Some hint");
    expectSlotRendered(container, checkboxTheme.hint.single);
    const input = container.querySelector(
      "input[type='checkbox']"
    ) as HTMLInputElement;
    expect(input.getAttribute("aria-describedby")).toBe(
      "agree-field-error agree-field-helper"
    );

    rerender({
      name: "agree",
      for: "agree-field",
      label: "Agree",
      formControl: control,
      hint: "Some hint",
      switcher: true,
    });
    expectSlotRendered(container, checkboxTheme.hint.switcher);
    expect(container.querySelector("[role='alert']")).toBeTruthy();

    rerender({
      name: "agree",
      for: "agree-field",
      label: "Agree",
      formControl: control,
      hint: "Some hint",
      options: [{ value: "a", text: "A" }],
    });
    expectSlotRendered(container, checkboxTheme.hint.options);
    expect(container.querySelector("[role='alert']")).toBeTruthy();
  });

  it("overrides every theme slot through the theme prop", () => {
    const result = render(
      <RgxServicesProvider>
        <DecafCheckbox
          name="agree"
          label="Agree"
          checked
          required
          hint="Some hint"
        />
      </RgxServicesProvider>
    );
    const rerender = (theme?: Partial<ICheckboxTheme>) => {
      result.rerender(
        <RgxServicesProvider>
          <DecafCheckbox
            name="agree"
            label="Agree"
            checked
            required
            hint="Some hint"
            theme={theme}
          />
        </RgxServicesProvider>
      );
    };
    expectThemeOverrideRendered<ICheckboxTheme>({
      theme: checkboxTheme,
      rerender,
      container: result.container,
    });
  });
});
