import { useCallback, useMemo, useSyncExternalStore } from "react";
import type { UIFunctionLike } from "@decaf-ts/ui-decorators";
import type { StringOrBoolean } from "../engine/types.js";
import { useRgxServices } from "../services/RgxContext.js";
import { useRgxField, type IRgxFormField, type IRgxFormFieldOptions } from "./useRgxField.js";

/** @description i18n key of the generic label of an empty-value option with no label. */
export const NO_SELECTION_KEY = "component.select.no_selection";

/**
 * @description Option rendered by a selector control.
 * @summary Pairs optional display text with the submitted value and an optional
 * disabled flag.
 * @type SelectOption
 * @memberOf module:for-react
 */
export type SelectOption = {
  text?: string;
  value?: unknown;
  disabled?: StringOrBoolean;
  [key: string]: unknown;
};

/**
 * @description Option rendered by a checkbox selector control.
 * @summary Shares the selector option shape.
 * @type CheckboxOption
 * @memberOf module:for-react
 */
export type CheckboxOption = SelectOption;

/**
 * @description Custom comparator of two option values.
 * @summary Returns `true` when the two values match.
 * @type SelectCompareFn
 * @memberOf module:for-react
 */
export type SelectCompareFn = (a: unknown, b: unknown) => boolean;

/**
 * @description Options accepted by {@link useRgxSelectorField}.
 * @summary Extends {@link IRgxFormFieldOptions} with the selector inputs.
 * @interface IRgxSelectorFieldOptions
 * @memberOf module:for-react
 */
export interface IRgxSelectorFieldOptions extends IRgxFormFieldOptions {
  optionMapper?: Record<string, "text" | "value"> | UIFunctionLike;
  options?: (SelectOption | CheckboxOption)[];
  compareWith?: string | SelectCompareFn | null;
}

/**
 * @description Result returned by {@link useRgxSelectorField}.
 * @summary Extends {@link IRgxFormField} with the resolved options, comparison
 * helpers, selection state and selection handler.
 * @interface IRgxSelectorField
 * @memberOf module:for-react
 */
export interface IRgxSelectorField extends IRgxFormField {
  optionMapper?: Record<string, "text" | "value"> | UIFunctionLike;
  options?: (SelectOption | CheckboxOption)[];
  compareWith?: string | SelectCompareFn | null;
  resolvedOptions: (SelectOption | CheckboxOption)[];
  getSelectedOptionLabel(val?: unknown): string;
  hasSelectedOption(val?: unknown): boolean;
  handleSelect(optionValue: unknown): void;
  compareValues(a: unknown, b: unknown): boolean;
  isSelected(optionValue: unknown): boolean;
}

function isBlankEmptyOption(option: { text?: unknown; value?: unknown }): boolean {
  return (option.value == null || option.value === "") && !String(option.text ?? "").trim();
}

/**
 * @description React hook replacing the for-angular form-selector-field directive.
 * @summary Builds on {@link useRgxField} and adds selector helpers: resolves
 * options with a translated blank empty option (recomputing on language
 * change), compares values through a function, a property name or strict
 * equality, selects options unless disabled, and resolves selected labels.
 * @param {IRgxSelectorFieldOptions} [options={}] - Selector field options.
 * @return {IRgxSelectorField} The selector field hook surface.
 * @memberOf module:for-react
 */
export function useRgxSelectorField(
  options: IRgxSelectorFieldOptions = {}
): IRgxSelectorField {
  const { optionMapper, options: selectOptions, compareWith } = options;
  // The selector inherits the same additive session fallback as the field hook.
  const field = useRgxField({
    ...options,
    formGroup: options.formGroup ?? options.node?.session?.formGroup,
  });
  const { translate } = useRgxServices();
  const subscribeTranslate = useCallback(
    (listener: () => void) => translate.subscribe(listener),
    [translate]
  );
  const getTranslateSnapshot = useCallback(
    () => translate.getSnapshot(),
    [translate]
  );
  const langVersion = useSyncExternalStore(
    subscribeTranslate,
    getTranslateSnapshot,
    getTranslateSnapshot
  );

  const resolvedOptions = useMemo<(SelectOption | CheckboxOption)[]>(() => {
    void langVersion;
    const list = selectOptions ?? [];
    if (!list.some((option) => isBlankEmptyOption(option))) return list;
    const label = String(translate.instant(NO_SELECTION_KEY));
    return list.map((option) =>
      isBlankEmptyOption(option) ? { ...option, text: label } : option
    );
  }, [selectOptions, translate, langVersion]);

  const compareValues = (a: unknown, b: unknown): boolean => {
    if (typeof compareWith === "function") {
      return (compareWith as SelectCompareFn)(a, b);
    }
    if (
      typeof compareWith === "string" &&
      a &&
      b &&
      typeof a === "object" &&
      typeof b === "object"
    ) {
      return (
        (a as Record<string, unknown>)[compareWith] ===
        (b as Record<string, unknown>)[compareWith]
      );
    }
    return a === b;
  };

  const getSelectedOptionLabel = (val: unknown = field.value): string => {
    if (val == null || val === "") return "";
    const opts = (selectOptions || []) as SelectOption[];
    const match = opts.find((option) => compareValues(option.value, val));
    return match?.text ?? String(val);
  };

  const hasSelectedOption = (val: unknown = field.value): boolean => {
    if (val == null || val === "") return false;
    const opts = (selectOptions || []) as SelectOption[];
    return opts.some(
      (option) => !!option.text && compareValues(option.value, val)
    );
  };

  const handleSelect = (optionValue: unknown): void => {
    if (options.disabled) return;
    field.setValue(optionValue);
  };

  const isSelected = (optionValue: unknown): boolean => {
    const current = field.value;
    if (Array.isArray(current)) {
      return current.some((value) => compareValues(value, optionValue));
    }
    return compareValues(current, optionValue);
  };

  return {
    ...field,
    optionMapper,
    options: selectOptions,
    compareWith,
    resolvedOptions,
    getSelectedOptionLabel,
    hasSelectedOption,
    handleSelect,
    compareValues,
    isSelected,
  };
}
