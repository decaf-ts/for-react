/**
 * @module tests/unit/components/pin.spec
 * @description Proves the `DecafPin` contract: boxes and per-box labels, type/length/masking
 * attributes, state and theme slots, digit/alphanumeric input, paste, Backspace/Delete,
 * confirm and mismatch stages, external code/value/control normalization, focus rules, the
 * read-only branch, the ref handle and the `onListenEvent` bridge.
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
  DecafPin,
  type DecafPinHandle,
  type DecafPinProps,
} from "../../../src/lib/components/form-elements/pin/DecafPin";
import {
  pinTheme,
  type IPinTheme,
  type PinInputType,
} from "../../../src/lib/components/form-elements/pin/theme";

const originalCache = I18nLoader.cache;

function requiredValidator(control: { value: unknown }) {
  return control.value ? null : { required: true };
}

function renderPin(props: DecafPinProps = {}) {
  const translate = new RgxTranslateService("en", "en");
  const wrap = (next: DecafPinProps) => (
    <RgxServicesProvider translateService={translate}>
      <DecafPin {...next} />
    </RgxServicesProvider>
  );
  const result = render(wrap(props));
  const rerender = (next: DecafPinProps = {}) => result.rerender(wrap(next));
  return { ...result, rerender, translate };
}

function boxesOf(container: HTMLElement): HTMLInputElement[] {
  return Array.from(container.querySelectorAll("input")) as HTMLInputElement[];
}

function typeInto(input: HTMLInputElement, value: string): void {
  fireEvent.input(input, { target: { value } });
}

function typeCode(container: HTMLElement, code: string): void {
  for (const char of code) {
    const boxes = boxesOf(container);
    const index = boxes.findIndex((box) => !box.value);
    const target = boxes[index] ?? boxes[boxes.length - 1];
    typeInto(target, char);
  }
}

async function pressKey(
  input: HTMLInputElement,
  key: string
): Promise<void> {
  await act(async () => {
    fireEvent.keyDown(input, { key });
    await Promise.resolve();
    await Promise.resolve();
  });
}

describe("DecafPin", () => {
  beforeEach(() => {
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      ...originalCache,
      en: {
        ...(originalCache.en ?? {}),
        errors: { required: "Required field" },
        "component.pin.intro": "Enter your PIN",
        "component.pin.confirm": "Confirm your PIN",
        "component.pin.mismatch": "The PINs do not match. Try again.",
        "component.pin.digit": "Digit {0} of {1}",
      },
    };
  });

  afterAll(() => {
    I18nLoader.cache = originalCache;
  });

  it("renders four boxes with sr-only digit labels and numeric attributes", () => {
    const { container } = renderPin({ name: "pin" });
    const inputs = boxesOf(container);
    expect(inputs.length).toBe(4);
    for (const input of inputs) {
      expect(input.getAttribute("maxlength")).toBe("1");
      expect(input.getAttribute("inputmode")).toBe("numeric");
      expect(input.getAttribute("autocomplete")).toBe("one-time-code");
      expect(input.type).toBe("tel");
    }
    const labels = Array.from(
      container.querySelectorAll("label")
    ) as HTMLLabelElement[];
    expect(labels.length).toBe(4);
    expect(labels[0].classList.contains("sr-only")).toBe(true);
    expect(labels[0].textContent?.trim()).toBe("Digit 1 of 4");
    expect(labels[3].textContent?.trim()).toBe("Digit 4 of 4");
  });

  it("renders the box type length and masking attributes", () => {
    for (const type of ["tel", "number", "text", "password"] as PinInputType[]) {
      const { container, unmount } = renderPin({
        name: "pin",
        type,
        length: 6,
        value: "12",
      });
      const inputs = boxesOf(container);
      expect(inputs.length).toBe(6);
      for (const input of inputs) {
        expect(input.type).toBe(type);
      }
      const masked = inputs[0];
      expect(masked.value).toBe("1");
      for (const token of pinTheme.codeHidden.split(" ")) {
        expect(masked.classList.contains(token)).toBe(true);
      }
      for (const token of pinTheme.boxFilled.split(" ")) {
        expect(masked.classList.contains(token)).toBe(true);
      }
      for (const token of pinTheme.fill.outline.split(" ")) {
        expect(masked.classList.contains(token)).toBe(true);
      }
      unmount();
    }
  });

  it("resolves a non-positive or non-finite length to four boxes", () => {
    for (const length of [0, -3, Number.NaN, Number.POSITIVE_INFINITY]) {
      const { container, unmount } = renderPin({ name: "pin", length });
      expect(boxesOf(container).length).toBe(4);
      unmount();
    }
  });

  it("masks filled boxes by default and renders digits plainly when isCodeHidden is false", () => {
    const { container, rerender } = renderPin({ name: "pin", value: "12" });
    const input = () => boxesOf(container)[0];
    expect(input().value).toBe("1");
    expect(input().classList.contains("code-hidden")).toBe(true);
    expect(input().classList.contains("[-webkit-text-security:disc]")).toBe(
      true
    );

    rerender({ name: "pin", value: "12", isCodeHidden: false });
    expect(input().value).toBe("1");
    expect(input().classList.contains("code-hidden")).toBe(false);
    expect(input().classList.contains("[-webkit-text-security:disc]")).toBe(
      false
    );
  });

  it("renders the icon title reason mismatch hint and shared field error with described-by ids", () => {
    const control = new RgxFormControl("", {
      validators: [requiredValidator],
    });
    control.markAsTouched();
    const { container } = renderPin({
      name: "pin",
      for: "pin-field",
      label: "PIN",
      formControl: control,
      showIcon: true,
      reasonText: "We sent a code",
      reasonPosition: "below",
      hint: "Some hint",
      mustConfirmCode: true,
      resetOnMismatch: true,
    });
    expect(container.querySelector("svg.tabler-icon")).toBeTruthy();
    expect(container.textContent).toContain("Enter your PIN");
    expect(container.textContent).toContain("We sent a code");
    expect(container.querySelector(".my-2")?.textContent).toContain(
      "We sent a code"
    );
    const helper = container.querySelector("#pin-field-helper") as HTMLElement;
    expect(helper.textContent).toBe("Some hint");

    typeCode(container, "1234");
    expect(container.textContent).toContain("Confirm your PIN");
    typeCode(container, "9999");
    const alerts = Array.from(container.querySelectorAll("[role='alert']"));
    expect(
      alerts.some((alert) =>
        alert.textContent?.includes("The PINs do not match. Try again.")
      )
    ).toBe(true);
    expect(
      alerts.some((alert) => alert.textContent?.includes("Required field"))
    ).toBe(true);
    expect(
      alerts.some((alert) => alert.getAttribute("id") === "pin-field-error")
    ).toBe(true);
    const input = boxesOf(container)[0];
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.getAttribute("aria-describedby")).toBe(
      "pin-field-error pin-field-helper"
    );
  });

  it("overrides every theme slot through the theme prop", () => {
    const result = render(
      <RgxServicesProvider>
        <DecafPin
          name="pin"
          label="PIN"
          code="12"
          showIcon
          reasonText="Reason"
          hint="Hint"
          error
        />
      </RgxServicesProvider>
    );
    const rerender = (theme?: Partial<IPinTheme>) => {
      result.rerender(
        <RgxServicesProvider>
          <DecafPin
            name="pin"
            label="PIN"
            code="12"
            showIcon
            reasonText="Reason"
            hint="Hint"
            error
            theme={theme}
          />
        </RgxServicesProvider>
      );
    };
    expectThemeOverrideRendered<IPinTheme>({
      theme: pinTheme,
      rerender,
      container: result.container,
    });
  });

  it("accepts digits advances focus and emits partial and complete code events", () => {
    const onInput = jest.fn();
    const onChange = jest.fn();
    const onCodeChange = jest.fn();
    const onCodeComplete = jest.fn();
    const onValueChange = jest.fn();
    const { container } = renderPin({
      name: "pin",
      onInput,
      onChange,
      onCodeChange,
      onCodeComplete,
      onValueChange,
    });
    let inputs = boxesOf(container);
    typeInto(inputs[0], "1");
    inputs = boxesOf(container);
    expect(inputs[0].value).toBe("1");
    expect(document.activeElement).toBe(inputs[1]);
    expect(onInput.mock.calls[0][0].value).toBe("1");
    expect(onChange.mock.calls[0][0].value).toBe("1");
    expect(onCodeChange).toHaveBeenCalledWith("1");
    expect(onCodeComplete).not.toHaveBeenCalled();

    typeInto(inputs[1], "2");
    typeInto(boxesOf(container)[2], "3");
    expect(onCodeChange.mock.calls.map((call) => call[0])).toEqual([
      "1",
      "12",
      "123",
    ]);
    typeInto(boxesOf(container)[3], "4");
    expect(boxesOf(container).map((input) => input.value)).toEqual([
      "1",
      "2",
      "3",
      "4",
    ]);
    expect(onCodeComplete).toHaveBeenCalledWith({
      code: "1234",
      data: "1234",
    });
    expect(onCodeChange.mock.calls.map((call) => call[0])).not.toContain(
      "1234"
    );
    expect(onValueChange).toHaveBeenLastCalledWith("1234");
  });

  it("rejects characters outside onlyNumbers and accepts alphanumerics when false", () => {
    const { container, rerender } = renderPin({ name: "pin" });
    typeInto(boxesOf(container)[0], "a");
    expect(boxesOf(container).map((input) => input.value)).toEqual([
      "",
      "",
      "",
      "",
    ]);

    rerender({ name: "pin", onlyNumbers: false });
    typeInto(boxesOf(container)[0], "a");
    expect(boxesOf(container)[0].value).toBe("a");
    typeInto(boxesOf(container)[1], "1");
    expect(boxesOf(container)[1].value).toBe("1");
  });

  it("filters pasted text from the focused box and blurs after a paste", () => {
    const { container } = renderPin({ name: "pin" });
    const inputs = boxesOf(container);
    inputs[0].focus();
    const pasteEvent = new Event("paste", {
      bubbles: true,
      cancelable: true,
    }) as ClipboardEvent;
    Object.defineProperty(pasteEvent, "clipboardData", {
      value: { getData: () => "12a4" },
    });
    fireEvent(inputs[0], pasteEvent);
    expect(boxesOf(container).map((input) => input.value)).toEqual([
      "1",
      "2",
      "4",
      "",
    ]);
    expect(document.activeElement).not.toBe(inputs[0]);
  });

  it("clears the current box on Backspace and moves back unless isPrevFocusableAfterClearing is false", async () => {
    const first = renderPin({ name: "pin", value: "12" });
    let inputs = boxesOf(first.container);
    expect(inputs[0].value).toBe("1");
    expect(inputs[1].value).toBe("2");
    inputs[1].focus();
    await pressKey(inputs[1], "Backspace");
    expect(boxesOf(first.container)[1].value).toBe("");
    expect(document.activeElement).toBe(boxesOf(first.container)[0]);
    first.unmount();

    const second = renderPin({
      name: "pin",
      value: "12",
      isPrevFocusableAfterClearing: false,
    });
    inputs = boxesOf(second.container);
    inputs[1].focus();
    await pressKey(inputs[1], "Backspace");
    expect(boxesOf(second.container)[1].value).toBe("");
    expect(document.activeElement).toBe(boxesOf(second.container)[1]);
  });

  it("clears in place on Delete without moving focus", async () => {
    const { container } = renderPin({ name: "pin", value: "12" });
    const inputs = boxesOf(container);
    inputs[0].focus();
    await pressKey(inputs[0], "Delete");
    expect(boxesOf(container)[0].value).toBe("");
    expect(document.activeElement).toBe(boxesOf(container)[0]);
  });

  it("runs the confirm step and reports a mismatch inline without completing", () => {
    const onCodeComplete = jest.fn();
    const { container } = renderPin({
      name: "pin",
      mustConfirmCode: true,
      resetOnMismatch: true,
      onCodeComplete,
    });
    typeCode(container, "1234");
    expect(container.textContent).toContain("Confirm your PIN");
    expect(onCodeComplete).not.toHaveBeenCalled();
    expect(boxesOf(container).map((input) => input.value)).toEqual([
      "",
      "",
      "",
      "",
    ]);

    typeCode(container, "9999");
    expect(container.textContent).toContain(
      "The PINs do not match. Try again."
    );
    expect(onCodeComplete).not.toHaveBeenCalled();
    expect(boxesOf(container).map((input) => input.value)).toEqual([
      "",
      "",
      "",
      "",
    ]);
  });

  it("resets on mismatch only when resetOnMismatch is true", () => {
    const kept = renderPin({ name: "pin", mustConfirmCode: true });
    typeCode(kept.container, "1234");
    typeCode(kept.container, "9999");
    expect(kept.container.textContent).toContain(
      "The PINs do not match. Try again."
    );
    expect(boxesOf(kept.container).map((input) => input.value)).toEqual([
      "9",
      "9",
      "9",
      "9",
    ]);
    kept.unmount();

    const reset = renderPin({
      name: "pin",
      mustConfirmCode: true,
      resetOnMismatch: true,
    });
    typeCode(reset.container, "1234");
    typeCode(reset.container, "9999");
    expect(boxesOf(reset.container).map((input) => input.value)).toEqual([
      "",
      "",
      "",
      "",
    ]);
  });

  it("completes after the corrected confirmation entry", () => {
    const onCodeComplete = jest.fn();
    const { container } = renderPin({
      name: "pin",
      mustConfirmCode: true,
      onCodeComplete,
    });
    typeCode(container, "1234");
    typeCode(container, "9999");
    expect(container.textContent).toContain(
      "The PINs do not match. Try again."
    );
    expect(onCodeComplete).not.toHaveBeenCalled();
    const boxes = boxesOf(container);
    for (let index = 0; index < 4; index++) {
      typeInto(boxes[index], "1234"[index]);
    }
    expect(onCodeComplete).toHaveBeenCalledWith({
      code: "1234",
      data: "1234",
    });
    expect(container.textContent).not.toContain(
      "The PINs do not match. Try again."
    );
  });

  it("applies an external code prop and value or control changes normalized", () => {
    const codeCase = renderPin({ name: "pin", code: " 1a2b34" });
    expect(
      boxesOf(codeCase.container).map((input) => input.value)
    ).toEqual(["1", "2", "3", "4"]);
    codeCase.rerender({ name: "pin", value: " 9-8 " });
    expect(
      boxesOf(codeCase.container).map((input) => input.value)
    ).toEqual(["9", "8", "", ""]);
    codeCase.unmount();

    const control = new RgxFormControl("11");
    const group = new RgxFormGroup({ pin: new RgxFormControl("77") });
    const controlCase = renderPin({
      name: "pin",
      formGroup: group,
      formControl: control,
    });
    expect(
      boxesOf(controlCase.container).map((input) => input.value)
    ).toEqual(["1", "1", "", ""]);
    act(() => control.setValue("22"));
    expect(
      boxesOf(controlCase.container).map((input) => input.value)
    ).toEqual(["2", "2", "", ""]);
    controlCase.unmount();

    const precedence = renderPin({
      name: "pin",
      code: "1234",
      value: "99",
      formControl: new RgxFormControl("11"),
    });
    expect(
      boxesOf(precedence.container).map((input) => input.value)
    ).toEqual(["1", "2", "3", "4"]);
  });

  it("focuses the initial field and the last box on click when configured", () => {
    const initial = renderPin({ name: "pin", initialFocusField: 2 });
    expect(document.activeElement).toBe(boxesOf(initial.container)[2]);
    initial.unmount();

    const clickCase = renderPin({
      name: "pin",
      value: "1234",
      isFocusingOnLastByClickIfFilled: true,
    });
    const inputs = boxesOf(clickCase.container);
    fireEvent.click(inputs[0]);
    expect(document.activeElement).toBe(boxesOf(clickCase.container)[3]);
  });

  it("renders the readonly masked display with bullets or plain digits", () => {
    const { container, rerender } = renderPin({
      name: "pin",
      label: "PIN",
      value: "1234",
      readonly: true,
    });
    expect(container.textContent).toContain("••••");
    expect(container.textContent).not.toContain("1234");

    rerender({
      name: "pin",
      label: "PIN",
      value: "1234",
      readonly: true,
      isCodeHidden: false,
    });
    expect(container.textContent).toContain("1234");
    expect(container.textContent).not.toContain("••••");
  });

  it("exposes the ref handle reset and focusOnField with the index bound check", () => {
    const ref = React.createRef<DecafPinHandle>();
    const onCodeChange = jest.fn();
    const { container } = renderPin({
      name: "pin",
      value: "12",
      ref,
      onCodeChange,
    });
    expect(boxesOf(container)[0].value).toBe("1");
    act(() => ref.current!.focusOnField(2));
    expect(document.activeElement).toBe(boxesOf(container)[2]);
    expect(() => ref.current!.focusOnField(4)).toThrow(
      "The index of the focusing input box should be less than the codeLength."
    );
    expect(() => ref.current!.focusOnField(-1)).not.toThrow();

    act(() => ref.current!.reset(true));
    expect(boxesOf(container).map((input) => input.value)).toEqual([
      "",
      "",
      "",
      "",
    ]);
    expect(onCodeChange).toHaveBeenCalledWith("");
    expect(document.activeElement).toBe(boxesOf(container)[0]);
  });

  it("forwards output events through onListenEvent with the output names", () => {
    const onListenEvent = jest.fn();
    const { container } = renderPin({ name: "pin", onListenEvent });
    const inputs = boxesOf(container);
    fireEvent.focus(inputs[0]);
    fireEvent.blur(inputs[0]);
    typeInto(inputs[0], "1");
    typeCode(container, "234");

    const names = onListenEvent.mock.calls.map((call) => call[0].name);
    for (const name of [
      "inputEvent",
      "changeEvent",
      "blurEvent",
      "focusEvent",
      "codeChangeEvent",
      "codeCompleteEvent",
    ]) {
      expect(names).toContain(name);
    }
    for (const call of onListenEvent.mock.calls) {
      expect(call[0].component).toBe("DecafPin");
    }
    expect(onListenEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "codeCompleteEvent",
        component: "DecafPin",
        code: "1234",
        data: "1234",
      })
    );
    const codeChange = onListenEvent.mock.calls.find(
      (call) => call[0].name === "codeChangeEvent"
    )[0];
    expect(codeChange).not.toHaveProperty("data");
  });
});
