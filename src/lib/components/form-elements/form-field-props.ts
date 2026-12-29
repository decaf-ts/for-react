/**
 * @module lib/components/form-elements/form-field-props
 * @description Shared props vocabulary and pure helpers of the R10 form elements.
 * @summary Defines the base prop interfaces consumed by every form element component and the
 * small pure helpers that resolve the accessible described-by id list, compare an incoming
 * value with the value the native control already holds, and apply explicit error/success
 * overrides over the control-derived state. The helpers keep the for-angular rules identical
 * across the eight elements that share them.
 */
import type { ReactNode } from "react";
import type { UIFunctionLike } from "@decaf-ts/ui-decorators";
import type { IRgxNode } from "../../engine/interfaces.js";
import type {
  RgxFormArray,
  RgxFormControl,
  RgxFormGroup,
} from "../../engine/form-controls.js";
import type { FieldUpdateMode } from "../../engine/types.js";
import type {
  IRgxChangeEventDetail,
  IRgxInputEventDetail,
} from "../../engine/form-field-config.js";
import type {
  CheckboxOption,
  SelectCompareFn,
  SelectOption,
} from "../../hooks/useRgxSelectorField.js";

/**
 * @description Base props shared by the R10 form element components.
 * @summary Mirrors the for-angular form-field directive inputs and defaults: layout and
 * validation metadata, the control or group binding, accessible ids, the model value and the
 * callback props that replace the Angular outputs. `error` and `success` are optional explicit
 * overrides; while `undefined` the component uses the state derived by the R3 field hook.
 * @interface IFormFieldBaseProps
 * @memberOf module:lib/components/form-elements/form-field-props
 */
export interface IFormFieldBaseProps {
  /** @description Node handle of the rendered engine node; optional outside the engine. */
  node?: IRgxNode;
  /** @description Forwarded form control bound to the field. */
  formControl?: RgxFormControl;
  /** @description Form group or form array the field looks its control up in. */
  formGroup?: RgxFormGroup | RgxFormArray;
  /** @description Active item index when `formGroup` is a `RgxFormArray`; default `0`. */
  activeFormGroupIndex?: number;
  /** @description CRUD operation (`create`, `read`, `update`, `delete`); default `create`. */
  operation?: string;
  /** @description Field name used as the control lookup path and id base; default `""`. */
  name?: string;
  /** @description Explicit control lookup path; default `""` (falls back to `name`). */
  path?: string;
  /** @description Explicit control id; default `""` (auto-generated). */
  for?: string;
  /** @description HTML input `type`; default `text`. */
  type?: string;
  /** @description Additional classes appended to the element; default `""`. */
  className?: string;
  /** @description Stable instance identifier used to derive the generated ids. */
  uid?: string;
  /** @description Optional locale identifier. */
  locale?: string;
  /** @description Translation key or literal label rendered above the field. */
  label?: string;
  /** @description Whether label and option strings are translated; default `true`. */
  translatable?: boolean;
  /** @description Whether the component follows the dark palette; default `true`. */
  enableDarkMode?: boolean;
  /** @description Optional model object bound to the field. */
  model?: unknown;
  /** @description Disables the control; default `false`. */
  disabled?: boolean;
  /** @description Renders the read-only view or attribute; default `false`. */
  readonly?: boolean;
  /** @description Marks the field as required (aria-required and required mark). */
  required?: boolean;
  /** @description Whether the field accepts an array of values; default `false`. */
  multiple?: boolean;
  /** @description Whether the field is an item of a form array. */
  arrayItem?: boolean;
  /** @description Checked state for boolean fields; default `false`. */
  checked?: boolean;
  /** @description Placeholder translation key or literal text; default `""`. */
  placeholder?: string;
  /** @description Minimum value constraint. */
  min?: number | string;
  /** @description Maximum value constraint. */
  max?: number | string;
  /** @description Value increment of numeric controls. */
  step?: number;
  /** @description Value format hint. */
  format?: string;
  /** @description Maximum length constraint. */
  maxlength?: number;
  /** @description Minimum length constraint. */
  minlength?: number;
  /** @description Validation pattern. */
  pattern?: string;
  /** @description Value equality constraint. */
  equals?: string;
  /** @description Value difference constraint. */
  different?: string;
  /** @description Upper bound comparison constraint. */
  lessThan?: string;
  /** @description Inclusive upper bound comparison constraint. */
  lessThanOrEqual?: string;
  /** @description Lower bound comparison constraint. */
  greaterThan?: string;
  /** @description Inclusive lower bound comparison constraint. */
  greaterThanOrEqual?: string;
  /** @description Hidden field flag; default `false`. */
  hidden?: boolean;
  /** @description Page index of the field; optional. */
  page?: number;
  /** @description Custom validation message or message list. */
  validationMessage?: string | string[];
  /** @description Field subtype hint. */
  subType?: string;
  /** @description Prefix prepended to validation error messages; default `"* "`. */
  errorPrefix?: string;
  /** @description Maximum content length; default `-1` (unbounded). */
  maxContentLength?: number;
  /** @description Spellcheck attribute of text controls; default `false`. */
  spellcheck?: boolean;
  /** @description Input mode hint; default `text`. */
  inputmode?: string;
  /** @description Autocomplete attribute; default `off`. */
  autocomplete?: string;
  /** @description Focuses the control on mount or when true; default `false`. */
  autofocus?: boolean;
  /** @description Forces the clear button on clearable field types; default `false`. */
  clearInput?: boolean;
  /** @description Never renders the clear button; default `false`. */
  disableClear?: boolean;
  /** @description Starts empty without a value; default `true`. */
  startEmpty?: boolean;
  /** @description Field fill variant; default `outline`. */
  fill?: "outline" | "solid";
  /** @description Label placement; default `stacked`. */
  labelPlacement?: "start" | "end" | "floating" | "stacked" | "fixed";
  /** @description Content alignment; default `start`. */
  alignment?: "start" | "center" | "end";
  /** @description Content justification; default `start`. */
  justify?: "start" | "end" | "space-between";
  /** @description Helper hint text (translation key or literal). */
  hint?: string;
  /** @description Alias of `hint`; default `""`. */
  helperText?: string;
  /** @description Custom input types accepted by the field. */
  customTypes?: string | string[];
  /** @description Validation trigger mode; default `change`. */
  updateOn?: FieldUpdateMode;
  /** @description Model value; `onValueChange` receives the next value. */
  value?: unknown;
  /** @description Explicit error override; `undefined` uses the hook-derived state. */
  error?: boolean;
  /** @description Explicit success override; `undefined` uses the hook-derived state. */
  success?: boolean;
  /** @description Extra ids describing the control; whitespace separated. */
  ariaDescribedBy?: string;
  /** @description Projected content rendered inside the component. */
  children?: ReactNode;
  /** @description Emits the next model value whenever the field value changes. */
  onValueChange?: (value: unknown) => void;
  /** @description Emits on native `input` with `{ value, event }`. */
  onInput?: (detail: IRgxInputEventDetail) => void;
  /** @description Emits on native `change` with `{ value, event }`. */
  onChange?: (detail: IRgxChangeEventDetail) => void;
  /** @description Emits the native blur event. */
  onBlur?: (event: Event) => void;
  /** @description Emits the native focus event. */
  onFocus?: (event: Event) => void;
  /** @description Modal child bridge receiving each output as `{ name, component, ...detail }`. */
  onListenEvent?: (event: unknown) => void;
}

/**
 * @description Props shared by the selector form elements.
 * @summary Extends {@link IFormFieldBaseProps} with the option list, option mapper and custom
 * comparator used by the R3 selector field hook.
 * @interface IFormSelectorFieldBaseProps
 * @memberOf module:lib/components/form-elements/form-field-props
 */
export interface IFormSelectorFieldBaseProps extends IFormFieldBaseProps {
  /** @description Maps model properties to text and value keys; default `{}`. */
  optionMapper?: Record<string, "text" | "value"> | UIFunctionLike;
  /** @description Options rendered by the selector control. */
  options?: (SelectOption | CheckboxOption)[];
  /** @description Comparator function or property name. */
  compareWith?: string | SelectCompareFn | null;
}

/**
 * @description Inputs accepted by {@link resolveDescribedBy}.
 * @summary Carries the caller ids, the error and helper ids, and the flags that decide when
 * the error and helper ids are included.
 * @interface IResolveDescribedByOptions
 * @memberOf module:lib/components/form-elements/form-field-props
 */
export interface IResolveDescribedByOptions {
  /** @description Caller-supplied described-by ids; whitespace separated. */
  callerIds?: string;
  /** @description Id of the field error element. */
  errorId?: string;
  /** @description Id of the field helper/hint element. */
  helperId?: string;
  /** @description Whether the field currently renders an error. */
  error?: boolean;
  /** @description Whether the field is inside a crud-field host. */
  inCrudField?: boolean;
  /** @description Whether a forwarded form control drives the field. */
  hasControl?: boolean;
  /** @description Whether the helper/hint element renders. */
  hasHelper?: boolean;
}

/**
 * @description Builds the `aria-describedby` id list of a form field.
 * @summary Returns the caller ids first (whitespace tokens, deduplicated), then the error id
 * while `error && (inCrudField || hasControl)` after moving the helper id out of its caller
 * position, then the helper id last while the caller contained it or the helper renders.
 * Returns `undefined` when the resulting list is empty so the attribute is omitted.
 * @param {IResolveDescribedByOptions} options - Caller ids, field ids and state flags.
 * @returns {string | undefined} Space-joined unique ids, or `undefined` when empty.
 * @memberOf module:lib/components/form-elements/form-field-props
 * @example
 * ```typescript
 * resolveDescribedBy({ callerIds: "help", errorId: "f-error", helperId: "help", error: true, hasControl: true, hasHelper: true });
 * // "f-error help"
 * ```
 */
export function resolveDescribedBy(
  options: IResolveDescribedByOptions
): string | undefined {
  const {
    callerIds,
    errorId,
    helperId,
    error,
    inCrudField,
    hasControl,
    hasHelper,
  } = options;
  const caller = (callerIds ?? "").trim().split(/\s+/).filter(Boolean);
  const helper = helperId ?? "";
  const callerHasHelper = helper !== "" && caller.includes(helper);
  const ids = caller.filter((id) => id !== helper);
  if (error && (inCrudField || hasControl) && errorId) ids.push(errorId);
  if ((callerHasHelper || hasHelper) && helper) ids.push(helper);
  const unique = Array.from(new Set(ids));
  return unique.length ? unique.join(" ") : undefined;
}

/**
 * @description Compares an incoming value with the value a native control already holds.
 * @summary Returns `true` when both values are empty (`null`/`undefined` normalize to `""`)
 * or when their string forms match; only for `type="number"` with two non-empty numeric
 * values does it also accept numeric equivalence (`"01"` and `"1"`, or `"1."` and `1`). Every
 * other type keeps `"01"` and `"1"` different.
 * @param {unknown} incoming - The next value.
 * @param {unknown} current - The value currently held by the control.
 * @param {string} [type] - The configured input type.
 * @returns {boolean} `true` when the control already represents the incoming value.
 * @memberOf module:lib/components/form-elements/form-field-props
 * @example
 * ```typescript
 * matchesFieldValue("01", "1", "text");   // false
 * matchesFieldValue("01", "1", "number"); // true
 * ```
 */
export function matchesFieldValue(
  incoming: unknown,
  current: unknown,
  type?: string
): boolean {
  const incomingValue =
    incoming === null || incoming === undefined ? "" : incoming;
  const currentValue =
    current === null || current === undefined ? "" : current;
  if (String(incomingValue) === String(currentValue)) return true;
  if (String(type ?? "").toLowerCase() !== "number") return false;
  if (incomingValue === "" || currentValue === "") return false;
  const incomingNumber = Number(incomingValue);
  const currentNumber = Number(currentValue);
  return (
    !Number.isNaN(incomingNumber) &&
    !Number.isNaN(currentNumber) &&
    incomingNumber === currentNumber
  );
}

/**
 * @description Resolves the effective error state of a form field.
 * @summary An explicit boolean override (including `false`) wins over the hook-derived state;
 * `undefined` falls back to the derived value.
 * @param {boolean | undefined} override - The `error` prop value.
 * @param {boolean} derived - The control-derived error state.
 * @returns {boolean} The effective error state.
 * @memberOf module:lib/components/form-elements/form-field-props
 */
export function effectiveError(
  override: boolean | undefined,
  derived: boolean
): boolean {
  return override === undefined ? derived : override;
}

/**
 * @description Resolves the effective success state of a form field.
 * @summary An explicit boolean override (including `false`) wins over the hook-derived state;
 * `undefined` falls back to the derived value.
 * @param {boolean | undefined} override - The `success` prop value.
 * @param {boolean} derived - The control-derived success state.
 * @returns {boolean} The effective success state.
 * @memberOf module:lib/components/form-elements/form-field-props
 */
export function effectiveSuccess(
  override: boolean | undefined,
  derived: boolean
): boolean {
  return override === undefined ? derived : override;
}
