import { useCallback, useContext, useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { HTML5InputTypes } from "@decaf-ts/ui-decorators";
import {
  RgxFormArray,
  RgxFormGroup,
  type RgxFormControl,
  type IRgxFormSnapshot,
} from "../engine/form-controls.js";
import type { IRgxNode } from "../engine/interfaces.js";
import type { FieldUpdateMode } from "../engine/types.js";
import {
  formFieldTheme,
  type IRgxChangeEventDetail,
  type IRgxInputEventDetail,
} from "../engine/form-field-config.js";
import { RgxCrudFieldHostContext } from "../engine/form-context.js";
import { useRgxServices } from "../services/RgxContext.js";

const EMPTY_SNAPSHOT: IRgxFormSnapshot = Object.freeze({
  value: undefined,
  errors: null,
  valid: true,
  invalid: false,
  disabled: false,
  enabled: true,
  dirty: false,
  pristine: true,
  touched: false,
  untouched: true,
  status: "VALID",
});

/**
 * @description Options accepted by {@link useRgxField}.
 * @summary Carries the node handle, the bound control or group, layout and
 * validation metadata, and the callback props that replace the Angular outputs.
 * @interface IRgxFormFieldOptions
 * @memberOf module:for-react
 */
export interface IRgxFormFieldOptions {
  node?: IRgxNode;
  formControl?: RgxFormControl;
  formGroup?: RgxFormGroup | RgxFormArray;
  activeFormGroupIndex?: number;
  operation?: string;
  name?: string;
  path?: string;
  for?: string;
  uid?: string;
  type?: string;
  /** @description Incoming value prop; a change performed outside the field (for example `node.setInput("value", ...)`) is applied to the field and its control. */
  value?: unknown;
  className?: string;
  disabled?: boolean;
  readonly?: boolean;
  required?: boolean;
  multiple?: boolean;
  arrayItem?: boolean;
  checked?: boolean;
  placeholder?: string;
  min?: number | string;
  max?: number | string;
  step?: number;
  format?: string;
  maxlength?: number;
  minlength?: number;
  pattern?: string;
  equals?: string;
  different?: string;
  lessThan?: string;
  lessThanOrEqual?: string;
  greaterThan?: string;
  greaterThanOrEqual?: string;
  hidden?: boolean;
  page?: number;
  validationMessage?: string | string[];
  subType?: string;
  errorPrefix?: string;
  maxContentLength?: number;
  spellcheck?: boolean;
  inputmode?: string;
  autocomplete?: string;
  autofocus?: boolean;
  clearInput?: boolean;
  disableClear?: boolean;
  startEmpty?: boolean;
  fill?: "outline" | "solid";
  labelPlacement?: "start" | "end" | "floating" | "stacked" | "fixed";
  alignment?: "start" | "center" | "end";
  justify?: "start" | "end" | "space-between";
  hint?: string;
  helperText?: string;
  customTypes?: string | string[];
  updateOn?: FieldUpdateMode;
  onInput?: (detail: IRgxInputEventDetail) => void;
  onChange?: (detail: IRgxChangeEventDetail) => void;
  onBlur?: (event: Event) => void;
  onFocus?: (event: Event) => void;
}

/**
 * @description Result returned by {@link useRgxField}.
 * @summary Exposes the resolved control and groups, the snapshot-driven value
 * and error state, accessible ids, theme classes, readonly flags and the event
 * emitters backed by callback props plus `node.emit`.
 * @interface IRgxFormField
 * @memberOf module:for-react
 */
export interface IRgxFormField {
  control?: RgxFormControl;
  activeFormGroup?: RgxFormGroup;
  resolvedFormGroup?: RgxFormGroup | null;
  value: unknown;
  getValue(): unknown;
  setValue(value: unknown): void;
  handleClearValue(event?: Event): void;
  error: boolean;
  success: boolean;
  errorMessage?: string;
  getErrors(): string | void;
  inputId: string;
  fieldDomId: string;
  errorDomId: string;
  helperDomId: string;
  elementClass: string;
  resolvedReadonly: boolean;
  activeFormGroupIndex: number;
  inCrudField: boolean;
  HTML5InputTypes: typeof HTML5InputTypes;
  emitInput(detail: IRgxInputEventDetail): void;
  emitChange(detail: IRgxChangeEventDetail): void;
  emitBlur(event: Event): void;
  emitFocus(event: Event): void;
}

/**
 * @description React hook replacing the for-angular form-field directive.
 * @summary Resolves the field control and active group (including array items),
 * subscribes to the control snapshot with `useSyncExternalStore`, synchronises
 * the local value, derives error and success state, builds the accessible ids
 * and theme class, formats translated error messages, and emits
 * input/change/blur/focus events through callback props and `node.emit`.
 * @param {IRgxFormFieldOptions} [options={}] - Field options and callbacks.
 * @return {IRgxFormField} The field hook surface.
 * @memberOf module:for-react
 */
export function useRgxField(
  options: IRgxFormFieldOptions = {}
): IRgxFormField {
  const {
    node,
    formControl,
    formGroup,
    activeFormGroupIndex = 0,
    operation = "create",
    name,
    path,
    for: forId,
    uid,
    type = "text",
    value: incomingValue,
    className,
    disabled = false,
    readonly = false,
    multiple = false,
    arrayItem,
    errorPrefix = "* ",
    validationMessage,
    updateOn,
    onInput,
    onChange,
    onBlur,
    onFocus,
  } = options;
  void operation;
  void type;
  void updateOn;
  void validationMessage;

  // Additive session fallback: engine-built children receive their group through the render
  // session; explicit props still win when supplied.
  const sessionFormGroup = node?.session?.formGroup;
  const resolvedFormGroupInput = formGroup ?? sessionFormGroup;

  const reactId = useId();
  const resolvedUid = uid ?? reactId.replace(/[^a-zA-Z0-9_-]/g, "");
  const inputId = forId || (name ? `${name}-${resolvedUid}` : `${resolvedUid}-control`);
  const crudFieldHost = useContext(RgxCrudFieldHostContext);
  const inCrudField = Boolean(crudFieldHost);
  const fieldDomId = crudFieldHost?.inputId() ?? inputId;
  const errorDomId = `${fieldDomId}-error`;
  const helperDomId = `${fieldDomId}-helper`;

  const resolvedArrayItem = arrayItem ?? multiple;
  let activeFormGroup: RgxFormGroup | undefined;
  if (!resolvedFormGroupInput) {
    activeFormGroup = formControl?.parent as RgxFormGroup | undefined;
  } else if (resolvedArrayItem && resolvedFormGroupInput instanceof RgxFormArray) {
    activeFormGroup = resolvedFormGroupInput.at(activeFormGroupIndex) as
      | RgxFormGroup
      | undefined;
  } else {
    activeFormGroup = resolvedFormGroupInput as RgxFormGroup;
  }
  const resolvedFormGroup: RgxFormGroup | null = resolvedArrayItem
    ? (activeFormGroup ?? null)
    : ((formControl?.parent as RgxFormGroup | undefined) ??
      (resolvedFormGroupInput instanceof RgxFormGroup ? resolvedFormGroupInput : null));

  const lookupPath = path || name || "";
  const groupControl =
    activeFormGroup instanceof RgxFormGroup
      ? ((activeFormGroup.get(lookupPath) as RgxFormControl | null) ?? undefined)
      : undefined;
  const control: RgxFormControl | undefined =
    resolvedArrayItem && resolvedFormGroupInput instanceof RgxFormArray
      ? groupControl
      : (formControl ?? groupControl);

  const subscribe = useCallback(
    (listener: () => void) =>
      control ? control.subscribe(listener) : () => undefined,
    [control]
  );
  const getSnapshot = useCallback(
    () => (control ? control.getSnapshot() : EMPTY_SNAPSHOT),
    [control]
  );
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  const [localValue, setLocalValue] = useState<unknown>(() =>
    control ? control.value : groupControl?.value
  );
  const controlRef = useRef(control);
  useEffect(() => {
    if (controlRef.current === control) return;
    controlRef.current = control;
    setLocalValue(control ? control.value : groupControl?.value);
  }, [control, groupControl]);
  useEffect(() => {
    if (snapshot.value !== undefined && snapshot.value !== null) {
      setLocalValue(snapshot.value);
    }
  }, [control, snapshot.value]);
  const hasIncomingValue = Object.prototype.hasOwnProperty.call(
    options,
    "value"
  );
  const incomingValueRef = useRef(incomingValue);
  useEffect(() => {
    if (Object.is(incomingValueRef.current, incomingValue)) return;
    incomingValueRef.current = incomingValue;
    // Removing the `value` prop is not an external write: keep the control value instead of
    // overwriting it with undefined; an unbound field falls back to the empty local value.
    if (!hasIncomingValue) {
      if (!control) setLocalValue(undefined);
      return;
    }
    setLocalValue(incomingValue);
    if (control && !Object.is(control.value, incomingValue)) {
      control.setValue(incomingValue);
      control.updateValueAndValidity();
    }
  }, [control, incomingValue, hasIncomingValue]);

  const getValue = (): unknown => {
    const value =
      control?.value ??
      (lookupPath && activeFormGroup instanceof RgxFormGroup
        ? activeFormGroup.get(lookupPath)?.value
        : undefined);
    if (value !== undefined && value !== null) {
      setLocalValue(value);
    }
    return value;
  };

  const setValue = (value: unknown): void => {
    if (control) {
      control.setValue(value);
      control.updateValueAndValidity();
    }
    setLocalValue(value);
  };

  const handleClearValue = (event?: Event): void => {
    if (event) {
      event.stopPropagation();
      event.preventDefault();
    }
    setLocalValue(undefined);
    control?.setValue(null);
    control?.markAsDirty();
  };

  const invalid = control
    ? (!control.valid && (control.touched || !control.pristine)) ||
      (!control.valid && control.dirty && control.updateOn === "change")
    : false;
  const error = Boolean(
    control && invalid && Object.keys(control.errors ?? {}).length
  );
  const success = Boolean(control && !invalid && !control.pristine);

  const { translate } = useRgxServices();

  const getErrorMessage = (key: string, value: unknown): string => {
    let message: unknown = typeof value === "boolean" ? key : value;
    let args: string[] = [];
    const raw = (options as Record<string, unknown>)[key];
    const prop = typeof raw === "function" ? (raw as () => unknown)() : raw;
    if (typeof message === "string") {
      if (message.includes("|")) {
        const parts = message.split("|");
        message = parts[0];
        parts.shift();
        parts.forEach((part) => {
          args = [...args, part];
        });
      } else if (prop) {
        args = [String(prop)];
      }
    } else {
      args = Object.values(message as Record<string, unknown>).map(
        (v) => `${v || prop}`
      );
      message = key;
    }
    const text = message as string;
    const translateMessage = (value: string, args: string[]): string =>
      translate.instant(
        !value.includes("errors") ? `errors.${value}` : value,
        Object.fromEntries(args.map((arg, index) => [String(index), arg]))
      );
    return /\s/.test(text) && text !== key
      ? text
      : translateMessage(text, args);
  };

  const computeErrorMessage = (): string | undefined => {
    if (!control || !invalid) return undefined;
    const entries = Object.entries(control.errors ?? {});
    if (!entries.length) return undefined;
    const [key, value] = entries[0];
    return `${errorPrefix}${getErrorMessage(key, value)}`;
  };
  const errorMessage = computeErrorMessage();
  const getErrors = (): string | undefined => computeErrorMessage();

  let classes = `${formFieldTheme.base} ${className ?? ""}`;
  if (disabled) {
    classes += ` ${formFieldTheme.disabled}`;
  } else if (error) {
    classes += ` ${formFieldTheme.error}`;
  } else if (success) {
    classes += ` ${formFieldTheme.success}`;
  } else {
    classes += ` ${formFieldTheme.default}`;
  }

  const emitInput = (detail: IRgxInputEventDetail): void => {
    onInput?.(detail);
    node?.emit("inputEvent", detail);
  };
  const emitChange = (detail: IRgxChangeEventDetail): void => {
    onChange?.(detail);
    node?.emit("changeEvent", detail);
  };
  const emitBlur = (event: Event): void => {
    onBlur?.(event);
    node?.emit("blurEvent", event);
  };
  const emitFocus = (event: Event): void => {
    onFocus?.(event);
    node?.emit("focusEvent", event);
  };

  return {
    control,
    activeFormGroup,
    resolvedFormGroup,
    value: localValue,
    getValue,
    setValue,
    handleClearValue,
    error,
    success,
    errorMessage,
    getErrors,
    inputId,
    fieldDomId,
    errorDomId,
    helperDomId,
    elementClass: classes.trim(),
    resolvedReadonly: Boolean(readonly),
    activeFormGroupIndex,
    inCrudField,
    HTML5InputTypes,
    emitInput,
    emitChange,
    emitBlur,
    emitFocus,
  };
}
