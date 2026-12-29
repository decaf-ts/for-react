/**
 * @module lib/components/form-elements/pin
 * @description Standalone pin input form element component.
 * @summary Exposes {@link DecafPin}, a configurable one-digit-per-box pin control bound to
 * the R3 form hook with masking, a confirm step, keyboard and paste handling, a React 19
 * `ref` handle (`DecafPinHandle`) and the `onListenEvent` modal bridge.
 */
import React, {
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { OperationKeys } from "@decaf-ts/db-decorators";
import { useRgxField } from "../../../hooks/useRgxField.js";
import { useRgxBase } from "../../../hooks/useRgxBase.js";
import { ReactEngineKeys } from "../../../engine/constants.js";
import { RgxFormControl } from "../../../engine/form-controls.js";
import { useTranslate } from "../../../services/RgxContext.js";
import { mergeTheme, type ThemeOverride } from "../../../utils/helpers.js";
import { DecafIcon } from "../../icon/DecafIcon.js";
import { DecafLabel } from "../label/DecafLabel.js";
import { DecafFieldError } from "../error-message/DecafFieldError.js";
import {
  effectiveError,
  resolveDescribedBy,
  type IFormFieldBaseProps,
} from "../form-field-props.js";
import type {
  IPinCodeCompleteEvent,
  IPinTheme,
  PinInputType,
  PinReasonPosition,
  PinStage,
} from "./theme.js";
import { pinTheme } from "./theme.js";

/**
 * @description Imperative handle exposed by {@link DecafPin} through the React 19 `ref` prop.
 * @summary Mirrors the for-angular template methods callers need: clearing the code back to
 * the entry stage and focusing a specific box.
 * @interface DecafPinHandle
 * @memberOf module:for-react
 */
export interface DecafPinHandle {
  /** @description Clears the code and returns to the entry stage. */
  reset(isChangesEmitting?: boolean): void;
  /** @description Focuses the box at the given zero-based index. */
  focusOnField(index: number): void;
}

/**
 * @description Public props accepted by {@link DecafPin}.
 * @summary Mirrors the for-angular pin inputs and defaults: every base field prop plus the
 * pin-specific box count, type, masking, confirm stage, focus rules, ref handle and code
 * outputs.
 * @interface DecafPinProps
 * @memberOf module:for-react
 */
export interface DecafPinProps
  extends Omit<IFormFieldBaseProps, "type" | "inputmode"> {
  /** @description Consumer theme override merged one level deep over {@link pinTheme}. */
  theme?: ThemeOverride<IPinTheme>;
  /** @description Number of one-digit boxes; defaults to `4` when non-positive or non-finite. */
  length?: number;
  /** @description Input mode hint for mobile virtual keyboards; default `numeric`. */
  inputMode?: string;
  /** @description When true boxes accept digits only; otherwise lowercase alphanumerics. */
  onlyNumbers?: boolean;
  /** @description When true filled boxes mask their value; default `true`. */
  isCodeHidden?: boolean;
  /** @description Enables the two-step entry/confirm flow; default `false`. */
  mustConfirmCode?: boolean;
  /** @description Clears the confirm entry when the second code mismatches; default `false`. */
  resetOnMismatch?: boolean;
  /** @description Translation key for the optional reason text. */
  reasonText?: string;
  /** @description Placement of the reason text relative to the boxes; default `above`. */
  reasonPosition?: PinReasonPosition;
  /** @description Shows the optional lock icon above the title; default `false`. */
  showIcon?: boolean;
  /** @description Translation key for the entry title; defaults to `component.pin.intro`. */
  introText?: string;
  /** @description Translation key for the confirm title; defaults to `component.pin.confirm`. */
  confirmText?: string;
  /** @description Index of the box focused on mount; default `0`. */
  initialFocusField?: number;
  /** @description Moves focus back on Backspace; default `true`. */
  isPrevFocusableAfterClearing?: boolean;
  /** @description Clicking a filled pin focuses the last box; default `false`. */
  isFocusingOnLastByClickIfFilled?: boolean;
  /** @description Autocapitalize attribute forwarded to the boxes. */
  autocapitalize?: string;
  /** @description Initial or controlled pin code; wins over `value` and the control. */
  code?: string | number;
  /** @description HTML input type of each box; default `tel`. */
  type?: PinInputType;
  /** @description Emits the partial or current code on every user change. */
  onCodeChange?: (code: string) => void;
  /** @description Emits the complete confirmed code. */
  onCodeComplete?: (event: IPinCodeCompleteEvent) => void;
  /** @description React 19 ref handle exposing `reset` and `focusOnField`. */
  ref?: React.Ref<DecafPinHandle>;
}

/**
 * @description Standalone pin input component.
 * @summary Renders `length` one-digit boxes with masking, digit-only input, a two-step confirm
 * flow, keyboard and paste handling, per-box accessible labels, the read-only masked branch and
 * the shared error/hint contract. External `code`, `value` and control changes normalize into
 * the boxes with the `code` prop winning.
 * @param {DecafPinProps} props - Pin binding, masking, confirm, focus and event props.
 * @returns {React.ReactElement} The rendered pin field.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafPin name="pin" label="PIN" length={4} mustConfirmCode onCodeComplete={(event) => save(event.code)} />
 * ```
 */
export function DecafPin(props: DecafPinProps): React.ReactElement {
  const {
    ref,
    theme,
    className = "",
    label,
    required = false,
    disabled = false,
    readonly = false,
    operation = "create",
    name,
    length = 4,
    inputMode = "numeric",
    onlyNumbers = true,
    isCodeHidden = true,
    mustConfirmCode = false,
    resetOnMismatch = false,
    reasonText,
    reasonPosition = "above",
    showIcon = false,
    introText,
    confirmText,
    initialFocusField = 0,
    isPrevFocusableAfterClearing = true,
    isFocusingOnLastByClickIfFilled = false,
    autocapitalize,
    code,
    type = "tel",
    error,
    success,
    value,
    formControl,
    hint,
    helperText,
    ariaDescribedBy,
    enableDarkMode = true,
    fill = "outline",
    onCodeChange,
    onCodeComplete,
    onValueChange,
    onListenEvent,
    onInput,
    onChange,
    onBlur,
    onFocus,
  } = props;
  void success;
  void onInput;
  void onChange;
  void onBlur;
  void onFocus;
  const field = useRgxField(props);
  const translate = useTranslate();
  const { isDarkMode } = useRgxBase({ enableDarkMode });
  const resolvedTheme = mergeTheme<IPinTheme>(pinTheme, theme);
  const darkClass = isDarkMode ? ReactEngineKeys.DARK_PALETTE_CLASS : "";
  const isError = effectiveError(error, field.error);
  const isReadonlyBranch =
    operation === OperationKeys.READ ||
    operation === OperationKeys.DELETE ||
    readonly;
  const rawLength = Number(length);
  const resolvedLength =
    Number.isFinite(rawLength) && rawLength > 0 ? Math.floor(rawLength) : 4;

  const internalControlRef = useRef<RgxFormControl | null>(null);
  if (!internalControlRef.current) {
    internalControlRef.current = new RgxFormControl();
  }
  const internalControl = internalControlRef.current;
  const resolvedControl = field.control ?? internalControl;

  const [boxes, setBoxesState] = useState<string[]>(() =>
    Array.from({ length: resolvedLength }, () => "")
  );
  const boxesRef = useRef(boxes);
  const setBoxes = useCallback((next: string[]): void => {
    boxesRef.current = next;
    setBoxesState(next);
  }, []);

  const [stage, setStageState] = useState<PinStage>("entry");
  const stageRef = useRef<PinStage>(stage);
  const setStage = useCallback((next: PinStage): void => {
    stageRef.current = next;
    setStageState(next);
  }, []);

  const [mismatch, setMismatchState] = useState(false);
  const firstCodeRef = useRef("");
  const resetInputsRef = useRef<WeakSet<HTMLInputElement>>(new WeakSet());
  const boxRefs = useRef<Array<HTMLInputElement | null>>([]);

  const focusOnField = useCallback(
    (index: number): void => {
      if (index >= resolvedLength) {
        throw new Error(
          "The index of the focusing input box should be less than the codeLength."
        );
      }
      if (index < 0) return;
      boxRefs.current[index]?.focus();
    },
    [resolvedLength]
  );

  const canInputValue = useCallback(
    (candidate: string): boolean => {
      if (!candidate || !candidate.length) return false;
      if (onlyNumbers) return /^[0-9]+$/.test(candidate);
      return /^[a-z0-9]+$/.test(candidate);
    },
    [onlyNumbers]
  );

  const normalizeCode = useCallback(
    (raw: string, targetLength: number): string =>
      raw
        .trim()
        .split("")
        .filter((char) => canInputValue(char))
        .slice(0, targetLength)
        .join(""),
    [canInputValue]
  );

  const boxesComplete = useCallback((): boolean => {
    const current = boxesRef.current;
    return (
      current.length === resolvedLength &&
      current.every((entry) => entry.length > 0)
    );
  }, [resolvedLength]);

  const emitCodeChange = useCallback(
    (nextCode: string): void => {
      onCodeChange?.(nextCode);
      onListenEvent?.({
        name: "codeChangeEvent",
        component: "DecafPin",
        code: nextCode,
      });
    },
    [onCodeChange, onListenEvent]
  );

  const emitCodeComplete = useCallback(
    (nextCode: string): void => {
      const payload: IPinCodeCompleteEvent = {
        code: nextCode,
        data: nextCode,
      };
      onCodeComplete?.(payload);
      onListenEvent?.({
        name: "codeCompleteEvent",
        component: "DecafPin",
        ...payload,
      });
    },
    [onCodeComplete, onListenEvent]
  );

  const writeCode = useCallback(
    (nextCode: string, event?: Event): void => {
      field.setValue(nextCode);
      if (resolvedControl) {
        if (resolvedControl.value !== nextCode) {
          resolvedControl.setValue(nextCode, {
            emitEvent: resolvedControl !== internalControl,
          });
        }
        resolvedControl.markAsDirty();
      }
      onValueChange?.(nextCode);
      const detailEvent = event ?? new Event("input");
      const detail = { value: nextCode, event: detailEvent };
      field.emitInput(detail);
      field.emitChange(detail);
      onListenEvent?.({
        name: "inputEvent",
        component: "DecafPin",
        ...detail,
      });
      onListenEvent?.({
        name: "changeEvent",
        component: "DecafPin",
        ...detail,
      });
    },
    [
      field,
      internalControl,
      onListenEvent,
      onValueChange,
      resolvedControl,
    ]
  );

  const applyExternalCode = useCallback(
    (raw: string): void => {
      const normalized = normalizeCode(raw, resolvedLength);
      const next = Array.from(
        { length: resolvedLength },
        (_, index) => normalized[index] ?? ""
      );
      const currentBoxes = boxesRef.current;
      if (
        currentBoxes.length === next.length &&
        currentBoxes.every((entry, index) => entry === next[index])
      ) {
        return;
      }
      setStage("entry");
      firstCodeRef.current = "";
      setMismatchState(false);
      setBoxes(next);
      const currentValue = value;
      if (
        currentValue !== normalized &&
        !(
          normalized === "" &&
          (currentValue === undefined || currentValue === null)
        )
      ) {
        field.setValue(normalized);
      }
      if (resolvedControl && resolvedControl.value !== normalized) {
        resolvedControl.setValue(normalized, { emitEvent: false });
      }
    },
    [
      field,
      normalizeCode,
      resolvedControl,
      resolvedLength,
      setBoxes,
      setStage,
      value,
    ]
  );

  useEffect(() => {
    const current = boxesRef.current;
    if (current.length === resolvedLength) return;
    setBoxes(
      Array.from(
        { length: resolvedLength },
        (_, index) => current[index] ?? ""
      )
    );
  }, [resolvedLength, setBoxes]);

  const codeValue =
    code === undefined || code === null ? undefined : String(code);
  const controlValue = resolvedControl ? resolvedControl.value : undefined;
  const applyExternalCodeRef = useRef(applyExternalCode);
  applyExternalCodeRef.current = applyExternalCode;
  const resolvedControlRef = useRef(resolvedControl);
  resolvedControlRef.current = resolvedControl;
  const lastCodeInputRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (codeValue === undefined) {
      lastCodeInputRef.current = undefined;
      return;
    }
    if (lastCodeInputRef.current === codeValue) return;
    lastCodeInputRef.current = codeValue;
    applyExternalCodeRef.current(codeValue);
  }, [codeValue]);

  useEffect(() => {
    if (codeValue !== undefined) return;
    if (value === undefined || value === null) return;
    if (String(value) === boxesRef.current.join("")) return;
    applyExternalCodeRef.current(String(value));
  }, [value, codeValue]);

  useEffect(() => {
    if (codeValue !== undefined) return;
    const liveControl = resolvedControlRef.current;
    const liveValue = liveControl ? liveControl.value : undefined;
    if (liveValue === undefined || liveValue === null) return;
    if (String(liveValue) === boxesRef.current.join("")) return;
    applyExternalCodeRef.current(String(liveValue));
  }, [controlValue, codeValue, value]);

  useEffect(() => {
    if (resolvedControl !== internalControl) return;
    const currentCode = boxesRef.current.join("");
    if (internalControl.value !== currentCode) {
      internalControl.setValue(currentCode, { emitEvent: false });
    }
    if (disabled) internalControl.disable();
    else internalControl.enable();
  }, [resolvedControl, internalControl, disabled, boxes]);

  useEffect(() => {
    if (
      initialFocusField >= 0 &&
      initialFocusField < resolvedLength &&
      !disabled &&
      !readonly
    ) {
      focusOnField(initialFocusField);
    }
  }, [initialFocusField, resolvedLength, disabled, readonly]);

  const emitUserChange = useCallback(
    (event: Event): void => {
      const nextCode = boxesRef.current.join("");
      setMismatchState(false);
      if (stageRef.current === "confirm") {
        if (boxesComplete()) {
          if (nextCode === firstCodeRef.current) {
            setStage("entry");
            firstCodeRef.current = "";
            writeCode(nextCode, event);
            emitCodeComplete(nextCode);
          } else {
            setMismatchState(true);
            if (resetOnMismatch) {
              setBoxes(Array.from({ length: resolvedLength }, () => ""));
              writeCode("", event);
              emitCodeChange("");
              focusOnField(0);
            } else {
              writeCode(nextCode, event);
              emitCodeChange(nextCode);
            }
          }
          return;
        }
        writeCode(nextCode, event);
        emitCodeChange(nextCode);
        return;
      }
      if (boxesComplete()) {
        if (mustConfirmCode) {
          firstCodeRef.current = nextCode;
          setStage("confirm");
          setBoxes(Array.from({ length: resolvedLength }, () => ""));
          writeCode("", event);
          emitCodeChange("");
          focusOnField(0);
          return;
        }
        writeCode(nextCode, event);
        emitCodeComplete(nextCode);
        return;
      }
      writeCode(nextCode, event);
      emitCodeChange(nextCode);
    },
    [
      boxesComplete,
      emitCodeChange,
      emitCodeComplete,
      focusOnField,
      mustConfirmCode,
      resetOnMismatch,
      resolvedLength,
      setBoxes,
      setStage,
      writeCode,
    ]
  );

  const setBoxValue = (index: number, entry: string): void => {
    const current = [...boxesRef.current];
    current[index] = entry;
    setBoxes(current);
  };

  const handleInput = (
    event: React.FormEvent<HTMLInputElement>,
    index: number
  ): void => {
    const target = event.currentTarget;
    const raw =
      (event.nativeEvent as InputEvent | undefined)?.data ?? target.value;
    if (raw === null || raw === undefined || String(raw).length === 0) return;
    const entry = String(raw);
    if (!canInputValue(entry)) {
      event.preventDefault();
      event.stopPropagation();
      resetInputsRef.current.add(target);
      target.value = "";
      setBoxValue(index, "");
      emitUserChange(event.nativeEvent);
      return;
    }
    const values = entry.trim().split("");
    const current = [...boxesRef.current];
    for (let offset = 0; offset < values.length; offset++) {
      const boxIndex = index + offset;
      if (boxIndex > resolvedLength - 1) break;
      current[boxIndex] = values[offset];
    }
    setBoxes(current);
    target.value = values[0] ?? "";
    emitUserChange(event.nativeEvent);
    const next = index + values.length;
    if (next > resolvedLength - 1) {
      target.blur();
      return;
    }
    focusOnField(next);
  };

  const handlePaste = (
    event: React.ClipboardEvent<HTMLInputElement>,
    index: number
  ): void => {
    event.preventDefault();
    event.stopPropagation();
    const data = event.clipboardData
      ? event.clipboardData.getData("text").trim()
      : "";
    if (!data) return;
    const values = data.split("").filter((char) => canInputValue(char));
    if (!values.length) return;
    const current = [...boxesRef.current];
    let valueIndex = 0;
    for (
      let boxIndex = index;
      boxIndex < resolvedLength && valueIndex < values.length;
      boxIndex++
    ) {
      current[boxIndex] = values[valueIndex];
      valueIndex++;
    }
    setBoxes(current);
    emitUserChange(event.nativeEvent);
    event.currentTarget.blur();
  };

  const isBackspaceKey = (
    event: React.KeyboardEvent<HTMLInputElement>,
    target: HTMLInputElement
  ): Promise<boolean> => {
    const isBackspace = Boolean(
      (event.key && event.key.toLowerCase() === "backspace") ||
        (event.keyCode && event.keyCode === 8)
    );
    if (isBackspace) return Promise.resolve(true);
    if (!event.keyCode || event.keyCode !== 229) return Promise.resolve(false);
    return new Promise<boolean>((resolve) => {
      setTimeout(() => {
        const wasReset = resetInputsRef.current.has(target);
        if (wasReset) resetInputsRef.current.delete(target);
        resolve(!wasReset && target.selectionStart === 0);
      });
    });
  };

  const isDeleteKey = (event: React.KeyboardEvent<HTMLInputElement>): boolean =>
    Boolean(
      (event.key && event.key.toLowerCase() === "delete") ||
        (event.keyCode && event.keyCode === 46)
    );

  const handleKeydown = async (
    event: React.KeyboardEvent<HTMLInputElement>,
    index: number
  ): Promise<void> => {
    const target = event.currentTarget;
    const isTargetEmpty = !target.value;
    const previous = index - 1;
    const isBackspace = await isBackspaceKey(event, target);
    const isDelete = isDeleteKey(event);
    if (!isBackspace && !isDelete) return;
    event.preventDefault();
    if (!isTargetEmpty) {
      const current = [...boxesRef.current];
      current[index] = "";
      setBoxes(current);
      target.value = "";
      emitUserChange(event.nativeEvent);
    }
    if (previous < 0 || isDelete) return;
    if (isTargetEmpty || isPrevFocusableAfterClearing) focusOnField(previous);
  };

  const handleBoxClick = (
    event: React.MouseEvent<HTMLInputElement>,
    index: number
  ): void => {
    if (!isFocusingOnLastByClickIfFilled) return;
    const lastIndex = resolvedLength - 1;
    if (lastIndex < 0) return;
    const last = boxRefs.current[lastIndex];
    if (!last || event.target === last || index === lastIndex) return;
    if (!boxesComplete()) return;
    last.focus();
  };

  const handleBlur = (event: React.FocusEvent<HTMLInputElement>): void => {
    field.emitBlur(event.nativeEvent);
    onListenEvent?.({
      name: "blurEvent",
      component: "DecafPin",
      event: event.nativeEvent,
    });
  };

  const handleFocus = (event: React.FocusEvent<HTMLInputElement>): void => {
    field.emitFocus(event.nativeEvent);
    onListenEvent?.({
      name: "focusEvent",
      component: "DecafPin",
      event: event.nativeEvent,
    });
  };

  const reset = useCallback(
    (isChangesEmitting = false): void => {
      setStage("entry");
      firstCodeRef.current = "";
      setMismatchState(false);
      setBoxes(Array.from({ length: resolvedLength }, () => ""));
      if (isChangesEmitting) {
        const event = new Event("change");
        writeCode("", event);
        emitCodeChange("");
      } else {
        onValueChange?.(undefined);
        field.setValue(undefined);
        if (resolvedControl && resolvedControl.value !== "") {
          resolvedControl.setValue("", { emitEvent: false });
        }
      }
      if (
        initialFocusField >= 0 &&
        initialFocusField < resolvedLength
      ) {
        focusOnField(initialFocusField);
      }
    },
    [
      emitCodeChange,
      field,
      focusOnField,
      initialFocusField,
      onValueChange,
      resolvedControl,
      resolvedLength,
      setBoxes,
      setStage,
      writeCode,
    ]
  );

  useImperativeHandle(
    ref,
    () => ({ reset, focusOnField }),
    [reset, focusOnField]
  );

  const describedBy = resolveDescribedBy({
    callerIds: ariaDescribedBy,
    errorId: field.errorDomId,
    helperId: field.helperDomId,
    error: isError,
    inCrudField: field.inCrudField,
    hasControl: Boolean(formControl),
    hasHelper: Boolean(hint || helperText),
  });

  if (isReadonlyBranch) {
    const raw = value ?? code ?? field.value ?? "";
    const text = raw === null || raw === undefined ? "" : String(raw);
    const readonlyDisplay = !text
      ? "-"
      : isCodeHidden
        ? "•".repeat(text.length)
        : text;
    return (
      <div
        className={[resolvedTheme.readonlyGroup, darkClass]
          .filter(Boolean)
          .join(" ")
          .trim()}
      >
        {label ? (
          <DecafLabel
            for={field.inputId}
            label={label}
            className={className}
          />
        ) : null}
        <div className={resolvedTheme.readonlyText}>
          <span id={field.inputId}>{readonlyDisplay}</span>
        </div>
      </div>
    );
  }

  const boxInputId = (index: number): string => `${field.inputId}-${index}`;
  const boxValue = (index: number): string => boxes[index] ?? "";
  const boxClasses = (index: number): string => {
    const entry = boxValue(index);
    const state = disabled
      ? resolvedTheme.boxDisabled
      : mismatch || isError
        ? resolvedTheme.boxError
        : entry
          ? resolvedTheme.boxFilled
          : resolvedTheme.boxIdle;
    const hidden = isCodeHidden && entry ? resolvedTheme.codeHidden : "";
    return [
      resolvedTheme.box,
      resolvedTheme.fill[fill],
      state,
      hidden,
      darkClass,
    ]
      .filter(Boolean)
      .join(" ");
  };
  const titleKey =
    stage === "confirm"
      ? confirmText || "component.pin.confirm"
      : introText || "component.pin.intro";
  const groupClass = field.resolvedFormGroup
    ? resolvedTheme.group.form
    : resolvedTheme.group.standalone;
  const reasonBlock =
    reasonText ? (
      <div className={resolvedTheme.reasonWrap}>
        <p className={resolvedTheme.reason}>{translate(reasonText)}</p>
      </div>
    ) : null;

  return (
    <>
      {label ? (
        <DecafLabel
          for={boxInputId(0)}
          label={label}
          required={required}
          className={className}
        />
      ) : null}
      <div className={groupClass}>
        <div className="flex flex-col items-center">
          {showIcon ? (
            <div className={resolvedTheme.iconWrap} aria-hidden="true">
              <DecafIcon name="lock" size={20} />
            </div>
          ) : null}
          <p className={resolvedTheme.title}>{translate(titleKey)}</p>
          {reasonText && reasonPosition === "above" ? reasonBlock : null}
          <div className={resolvedTheme.row}>
            {Array.from({ length: resolvedLength }, (_, index) => index).map(
              (index) => (
                <React.Fragment key={index}>
                  <input
                    ref={(node) => {
                      boxRefs.current[index] = node;
                    }}
                    id={boxInputId(index)}
                    type={type}
                    name={name ? `${name}-${index}` : undefined}
                    inputMode={
                      (inputMode || undefined) as
                        | React.HTMLAttributes<HTMLInputElement>["inputMode"]
                        | undefined
                    }
                    autoCapitalize={autocapitalize || undefined}
                    autoComplete="one-time-code"
                    maxLength={1}
                    value={boxValue(index)}
                    disabled={disabled}
                    readOnly={readonly || undefined}
                    aria-required={required ? "true" : undefined}
                    aria-invalid={isError ? true : undefined}
                    aria-describedby={describedBy}
                    className={boxClasses(index)}
                    onInput={(event) => handleInput(event, index)}
                    onChange={() => undefined}
                    onPaste={(event) => handlePaste(event, index)}
                    onKeyDown={(event) => {
                      void handleKeydown(event, index);
                    }}
                    onClick={(event) => handleBoxClick(event, index)}
                    onBlur={handleBlur}
                    onFocus={handleFocus}
                  />
                  <label
                    htmlFor={boxInputId(index)}
                    className={resolvedTheme.srOnly}
                  >
                    {translate("component.pin.digit", {
                      "0": index + 1,
                      "1": resolvedLength,
                    })}
                  </label>
                </React.Fragment>
              )
            )}
          </div>
          {reasonText && reasonPosition === "below" ? reasonBlock : null}
          {mismatch ? (
            <p role="alert" className={resolvedTheme.mismatch}>
              {translate("component.pin.mismatch")}
            </p>
          ) : null}
          {isError && !field.inCrudField ? (
            <DecafFieldError
              error={field.getErrors() || field.errorMessage || ""}
              errorId={field.errorDomId}
            />
          ) : null}
          {hint || helperText ? (
            <p className={resolvedTheme.hint} id={field.helperDomId}>
              {translate(hint || helperText || "")}
            </p>
          ) : null}
        </div>
      </div>
    </>
  );
}
