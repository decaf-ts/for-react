/**
 * @module tests/unit/hooks/useRgxSelectorField.spec
 * @description Selector field hook: comparisons, selection, labels and translated options.
 */
import React from "react";
import { act, renderHook } from "@testing-library/react";
import { RgxFormControl } from "../../../src/lib/engine/form-controls";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import {
  NO_SELECTION_KEY,
  useRgxSelectorField,
  type IRgxSelectorFieldOptions,
} from "../../../src/lib/hooks/useRgxSelectorField";

function selectorOptions(
  overrides: Partial<IRgxSelectorFieldOptions> = {}
): IRgxSelectorFieldOptions {
  const control =
    overrides.formControl ??
    new RgxFormControl(undefined, { validators: [] });
  return { formControl: control, ...overrides };
}

describe("useRgxSelectorField", () => {
  beforeEach(() => {
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      en: { component: { select: { no_selection: "No selection" } } },
      pt: { component: { select: { no_selection: "Nenhum selecionado" } } },
    };
  });

  it("compares values strictly by function and by object property", () => {
    expect(NO_SELECTION_KEY).toBe("component.select.no_selection");
    const { result, rerender } = renderHook(
      (options: IRgxSelectorFieldOptions) => useRgxSelectorField(options),
      { initialProps: selectorOptions() }
    );
    expect(result.current.compareValues("a", "a")).toBe(true);
    expect(result.current.compareValues("a", "b")).toBe(false);

    rerender(
      selectorOptions({
        compareWith: (a: any, b: any) => a?.id === b?.id,
      })
    );
    expect(
      result.current.compareValues({ id: 1, name: "First" }, { id: 1, name: "Other" })
    ).toBe(true);
    expect(result.current.compareValues({ id: 1 }, { id: 2 })).toBe(false);

    rerender(selectorOptions({ compareWith: "code" }));
    expect(
      result.current.compareValues({ code: "US" }, { code: "US", extra: true })
    ).toBe(true);
    expect(result.current.compareValues({ code: "US" }, { code: "BR" })).toBe(
      false
    );
  });

  it("selects an option unless the field is disabled", () => {
    const control = new RgxFormControl(undefined);
    const { result, rerender } = renderHook(
      (options: IRgxSelectorFieldOptions) => useRgxSelectorField(options),
      { initialProps: selectorOptions({ formControl: control }) }
    );
    act(() => {
      result.current.handleSelect("option-1");
    });
    expect(control.value).toBe("option-1");
    expect(result.current.value).toBe("option-1");

    const disabledControl = new RgxFormControl(undefined);
    rerender(
      selectorOptions({ formControl: disabledControl, disabled: true })
    );
    act(() => {
      result.current.handleSelect("option-2");
    });
    expect(disabledControl.value).toBeUndefined();
    expect(result.current.value).toBeUndefined();
  });

  it("reports selected state and selected option labels", () => {
    const rawOption = { value: "raw" };
    const options = [
      { text: "Brazil", value: "br" },
      { text: "United States", value: "us" },
      rawOption,
    ];
    const control = new RgxFormControl("br");
    const { result, rerender } = renderHook(
      (fieldOptions: IRgxSelectorFieldOptions) =>
        useRgxSelectorField(fieldOptions),
      {
        initialProps: selectorOptions({
          formControl: control,
          options,
        }),
      }
    );
    expect(result.current.getSelectedOptionLabel("br")).toBe("Brazil");
    expect(result.current.getSelectedOptionLabel("unknown")).toBe("unknown");
    expect(result.current.getSelectedOptionLabel("")).toBe("");
    expect(result.current.hasSelectedOption("br")).toBe(true);
    expect(result.current.hasSelectedOption("raw")).toBe(false);
    expect(result.current.hasSelectedOption("")).toBe(false);
    expect(result.current.isSelected("br")).toBe(true);
    expect(result.current.isSelected("us")).toBe(false);

    const arrayControl = new RgxFormControl(["br", "us"]);
    rerender(
      selectorOptions({ formControl: arrayControl, options })
    );
    expect(result.current.isSelected("us")).toBe(true);
    expect(result.current.isSelected("missing")).toBe(false);
  });

  it("labels a blank empty option with the translated no selection key and never mutates input", () => {
    const translate = new RgxTranslateService("en", "en");
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <RgxServicesProvider translateService={translate}>
        {children}
      </RgxServicesProvider>
    );
    const options = [
      { text: "", value: "" },
      { text: "Brazil", value: "br" },
    ];
    const { result, rerender } = renderHook(
      (fieldOptions: IRgxSelectorFieldOptions) =>
        useRgxSelectorField(fieldOptions),
      {
        wrapper,
        initialProps: selectorOptions({ options }),
      }
    );
    expect(result.current.resolvedOptions[0].text).toBe("No selection");
    expect(result.current.resolvedOptions[1]).toEqual({
      text: "Brazil",
      value: "br",
    });
    expect(options[0].text).toBe("");
    expect(options).toHaveLength(2);

    const labelled = [{ text: "Any", value: "" }];
    rerender(selectorOptions({ options: labelled }));
    expect(result.current.resolvedOptions[0].text).toBe("Any");

    const plain = [{ text: "Brazil", value: "br" }];
    rerender(selectorOptions({ options: plain }));
    expect(result.current.resolvedOptions).toEqual(plain);
  });

  it("recomputes resolved options when the language changes", () => {
    const translate = new RgxTranslateService("en", "en");
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <RgxServicesProvider translateService={translate}>
        {children}
      </RgxServicesProvider>
    );
    const options = [
      { text: "", value: "" },
      { text: "Brazil", value: "br" },
    ];
    const control = new RgxFormControl(undefined);
    const { result } = renderHook(
      () => useRgxSelectorField({ formControl: control, options }),
      { wrapper }
    );
    expect(result.current.resolvedOptions[0].text).toBe("No selection");
    act(() => {
      translate.use("pt");
    });
    expect(result.current.resolvedOptions[0].text).toBe("Nenhum selecionado");
  });
});
