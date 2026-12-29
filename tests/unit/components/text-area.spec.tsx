/**
 * @module tests/unit/components/text-area.spec
 * @description Proves the `DecafTextArea` contract: editable and read-only branches, mapped
 * attributes, the declared-only `autoGrow`, autofocus effect, shared field classes with dark
 * palette, input/change/blur/focus events, error/hint described-by ids and theme override.
 */
import React from "react";
import { act, fireEvent, render } from "@testing-library/react";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { RgxMediaService } from "../../../src/lib/services/RgxMediaService";
import { RgxStorage } from "../../../src/lib/storage/RgxStorage";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import { RgxFormControl } from "../../../src/lib/engine/form-controls";
import { formFieldTheme } from "../../../src/lib/engine/form-field-config";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafTextArea,
  type DecafTextAreaProps,
} from "../../../src/lib/components/form-elements/text-area/DecafTextArea";
import {
  textAreaTheme,
  type ITextAreaTheme,
} from "../../../src/lib/components/form-elements/text-area/theme";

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

function renderTextArea(
  props: DecafTextAreaProps = {},
  services: { translate?: RgxTranslateService; media?: RgxMediaService } = {}
) {
  const translate = services.translate ?? new RgxTranslateService("en", "en");
  const wrap = (next: DecafTextAreaProps) => (
    <RgxServicesProvider
      translateService={translate}
      mediaService={services.media}
    >
      <DecafTextArea {...next} />
    </RgxServicesProvider>
  );
  const result = render(wrap(props));
  const rerender = (next: DecafTextAreaProps = {}) => result.rerender(wrap(next));
  return { ...result, rerender, translate };
}

describe("DecafTextArea", () => {
  beforeEach(() => {
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      ...originalCache,
      en: {
        ...(originalCache.en ?? {}),
        errors: { required: "Required field" },
      },
    };
  });

  afterAll(() => {
    I18nLoader.cache = originalCache;
  });

  it("renders the label and a textarea with the mapped rows cols and attributes", () => {
    const { container } = renderTextArea({
      name: "bio",
      for: "bio-input",
      label: "Bio",
      placeholder: "Enter description",
      rows: 4,
      cols: 10,
      minlength: 10,
      maxlength: 200,
      autocomplete: "off",
      inputmode: "text",
      spellcheck: true,
      required: true,
    });
    const textarea = container.querySelector("textarea") as HTMLTextAreaElement;
    expect(textarea).toBeTruthy();
    expect(textarea.id).toBe("bio-input");
    expect(textarea.name).toBe("bio");
    expect(textarea.rows).toBe(4);
    expect(textarea.cols).toBe(10);
    expect(textarea.placeholder).toBe("Enter description");
    expect(textarea.getAttribute("minlength")).toBe("10");
    expect(textarea.getAttribute("maxlength")).toBe("200");
    expect(textarea.getAttribute("autocomplete")).toBe("off");
    expect(textarea.getAttribute("inputmode")).toBe("text");
    expect(textarea.getAttribute("spellcheck")).toBe("true");
    expect(textarea.getAttribute("aria-required")).toBe("true");
    expect(textarea.hasAttribute("required")).toBe(false);
    expect(container.querySelector("label")?.textContent).toContain("Bio");
  });

  it("renders the readonly branch with the whitespace-pre-wrap value or dash", () => {
    const { container, rerender } = renderTextArea({
      name: "bio",
      label: "Bio",
      required: true,
      value: "First line\nSecond line",
      operation: "read",
    });
    expect(container.querySelector("textarea")).toBeNull();
    expect(container.textContent).toContain("First line\nSecond line");
    const readonlyText = container.querySelector(
      ".whitespace-pre-wrap"
    ) as HTMLElement;
    expect(readonlyText).toBeTruthy();
    for (const token of textAreaTheme.readonlyText.split(" ")) {
      expect(readonlyText.classList.contains(token)).toBe(true);
    }
    expect(
      container.querySelector("label span[aria-hidden='true']")
    ).toBeNull();

    rerender({ name: "bio", label: "Bio", operation: "read" });
    expect(container.querySelector("textarea")).toBeNull();
    expect(container.textContent).toContain("-");
  });

  it("applies the shared form field classes with state and dark class", async () => {
    await RgxStorage.initialize({ driver: memoryDriver(new Map()) });
    const media = new RgxMediaService();
    await media.initTheme();
    try {
      await act(async () => {
        await media.setColorScheme("dark");
      });
      const control = new RgxFormControl("", {
        validators: [requiredValidator],
      });
      control.markAsTouched();
      const { container, rerender } = renderTextArea(
        { name: "bio", formControl: control, className: "extra-class" },
        { media }
      );
      const textarea = () => container.querySelector("textarea") as HTMLTextAreaElement;
      for (const token of formFieldTheme.base.split(" ")) {
        expect(textarea().classList.contains(token)).toBe(true);
      }
      for (const token of formFieldTheme.error.split(" ")) {
        expect(textarea().classList.contains(token)).toBe(true);
      }
      expect(textarea().classList.contains("extra-class")).toBe(true);
      expect(textarea().classList.contains("dcf-palette-dark")).toBe(true);

      rerender({
        name: "bio",
        formControl: control,
        className: "extra-class",
        disabled: true,
      });
      expect(textarea().disabled).toBe(true);
      for (const token of formFieldTheme.disabled.split(" ")) {
        expect(textarea().classList.contains(token)).toBe(true);
      }

      act(() => control.setValue("filled"));
      rerender({
        name: "bio",
        formControl: control,
        className: "extra-class",
      });
      expect(textarea().disabled).toBe(false);
      for (const token of formFieldTheme.success.split(" ")) {
        expect(textarea().classList.contains(token)).toBe(true);
      }
    } finally {
      await act(async () => {
        await media.setColorScheme("light");
      });
      media.dispose();
    }
  });

  it("disables the native textarea for the disabled prop and a disabled control", () => {
    const onInput = jest.fn();
    const onValueChange = jest.fn();
    const disabledProp = renderTextArea({
      name: "bio",
      disabled: true,
      onInput,
      onValueChange,
    });
    const propTextarea = disabledProp.container.querySelector(
      "textarea"
    ) as HTMLTextAreaElement;
    expect(propTextarea.disabled).toBe(true);
    fireEvent.input(propTextarea, { target: { value: "typed" } });
    expect(onInput).not.toHaveBeenCalled();
    expect(onValueChange).not.toHaveBeenCalled();
    disabledProp.unmount();

    const control = new RgxFormControl("initial");
    control.disable();
    const disabledControl = renderTextArea({
      name: "bio",
      formControl: control,
      onInput,
      onValueChange,
    });
    const controlTextarea = disabledControl.container.querySelector(
      "textarea"
    ) as HTMLTextAreaElement;
    expect(controlTextarea.disabled).toBe(true);
    fireEvent.input(controlTextarea, { target: { value: "typed" } });
    expect(onInput).not.toHaveBeenCalled();
    expect(onValueChange).not.toHaveBeenCalled();
    expect(control.value).toBe("initial");
  });

  it("declares autoGrow without changing the rendered attributes", () => {
    const { container, rerender } = renderTextArea({
      name: "bio",
      rows: 4,
      autoGrow: true,
    });
    const textarea = () => container.querySelector("textarea") as HTMLTextAreaElement;
    const attributes = () =>
      Array.from(textarea().attributes)
        .map((attribute) => [attribute.name, attribute.value])
        .sort();
    const initial = attributes();
    expect(initial.some(([name]) => /autogrow/i.test(name))).toBe(false);

    rerender({ name: "bio", rows: 4, autoGrow: false });
    expect(attributes()).toEqual(initial);
  });

  it("focuses the textarea when autofocus is true and leaves it unfocused when false", () => {
    const focused = renderTextArea({ name: "bio", autofocus: true });
    const textarea = focused.container.querySelector(
      "textarea"
    ) as HTMLTextAreaElement;
    expect(document.activeElement).toBe(textarea);
    focused.unmount();

    const unfocused = renderTextArea({ name: "bio", autofocus: false });
    expect(document.activeElement).not.toBe(
      unfocused.container.querySelector("textarea")
    );
  });

  it("updates the value and emits input change blur and focus events", () => {
    const onInput = jest.fn();
    const onChange = jest.fn();
    const onBlur = jest.fn();
    const onFocus = jest.fn();
    const { container } = renderTextArea({
      name: "bio",
      onInput,
      onChange,
      onBlur,
      onFocus,
    });
    const textarea = container.querySelector("textarea") as HTMLTextAreaElement;
    fireEvent.input(textarea, { target: { value: "Hello" } });
    expect(textarea.value).toBe("Hello");
    expect(onInput).toHaveBeenCalledTimes(1);
    expect(onInput.mock.calls[0][0].value).toBe("Hello");
    expect(onInput.mock.calls[0][0].event).toBeTruthy();

    onChange.mockClear();
    fireEvent.change(textarea, { target: { value: "Hello world" } });
    expect(textarea.value).toBe("Hello world");
    expect(onChange).toHaveBeenCalled();
    expect(onChange.mock.calls[0][0].value).toBe("Hello world");
    expect(onChange.mock.calls[0][0].event).toBeTruthy();

    fireEvent.blur(textarea);
    expect(onBlur).toHaveBeenCalledTimes(1);
    fireEvent.focus(textarea);
    expect(onFocus).toHaveBeenCalledTimes(1);
  });

  it("renders the hint and the shared field error with described-by ids", () => {
    const control = new RgxFormControl("", {
      validators: [requiredValidator],
    });
    control.markAsTouched();
    const { container } = renderTextArea({
      name: "bio",
      for: "textarea-field",
      formControl: control,
      hint: "Some hint",
    });
    const textarea = container.querySelector("textarea") as HTMLTextAreaElement;
    expect(textarea.getAttribute("aria-invalid")).toBe("true");
    expect(textarea.getAttribute("aria-describedby")).toBe(
      "textarea-field-error textarea-field-helper"
    );
    const alert = container.querySelector("[role='alert']") as HTMLElement;
    expect(alert).toBeTruthy();
    expect(alert.getAttribute("id")).toBe("textarea-field-error");
    expect(alert.textContent).toContain("Required field");
    expect(container.querySelector("#textarea-field-helper")?.textContent).toBe(
      "Some hint"
    );
  });

  it("overrides every theme slot through the theme prop", () => {
    const result = render(
      <RgxServicesProvider>
        <DecafTextArea name="bio" hint="Some hint" />
      </RgxServicesProvider>
    );
    const rerender = (theme?: Partial<ITextAreaTheme>) => {
      result.rerender(
        <RgxServicesProvider>
          <DecafTextArea name="bio" hint="Some hint" theme={theme} />
        </RgxServicesProvider>
      );
    };
    expectThemeOverrideRendered<ITextAreaTheme>({
      theme: textAreaTheme,
      rerender,
      container: result.container,
    });
  });
});
