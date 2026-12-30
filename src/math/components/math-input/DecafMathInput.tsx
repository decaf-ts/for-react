/**
 * @module math/components/math-input
 * @description Math formula input component.
 * @summary Exposes {@link DecafMathInput}, a function React component wrapping the MathLive
 * `<math-field>` custom element. It composes the shared R03/R10 form-field boundary
 * (`useRgxField`, `useRgxBase`, `DecafLabel`, `DecafFieldError`, `resolveDescribedBy`,
 * `mergeTheme`) and owns only the imperative MathLive lifecycle: lazy load, forced initial
 * command sync, attribute sync, event mapping, the body-level virtual keyboard close button
 * and its Escape/route dismissal.
 */
import React, { createElement, useCallback, useEffect, useRef, useState } from "react";
import { OperationKeys } from "@decaf-ts/db-decorators";
import { useInRouterContext, useLocation } from "react-router-dom";
import { useRgxField } from "../../../lib/hooks/useRgxField.js";
import { useRgxBase } from "../../../lib/hooks/useRgxBase.js";
import { ReactEngineKeys } from "../../../lib/engine/constants.js";
import { formFieldTheme } from "../../../lib/engine/form-field-config.js";
import { useTranslate } from "../../../lib/services/RgxContext.js";
import { mergeTheme, type ThemeOverride } from "../../../lib/utils/helpers.js";
import type { InputFieldSize } from "../../../lib/shared/types.js";
import { DecafLabel } from "../../../lib/components/form-elements/label/DecafLabel.js";
import { DecafFieldError } from "../../../lib/components/form-elements/error-message/DecafFieldError.js";
import {
  effectiveError,
  resolveDescribedBy,
  type IFormFieldBaseProps,
} from "../../../lib/components/form-elements/form-field-props.js";
import { inputFieldTheme, type IInputFieldTheme } from "../../../lib/components/form-elements/input-field/theme.js";
import type { IMathfieldElementLike, IMathInputTheme } from "./theme.js";
import { mathInputTheme } from "./theme.js";
import {
  forgetMathKeyboardFocus,
  getMathVirtualKeyboard,
  hideMathVirtualKeyboard,
  MATH_KEYBOARD_CLOSE_LABEL_KEY,
  rememberMathFieldFocus,
  removeMathKeyboardCloseButton,
  syncMathKeyboardCloseButton,
  type IMathVirtualKeyboard,
} from "./virtual-keyboard.js";

/**
 * @description Public props accepted by {@link DecafMathInput}.
 * @summary Mirrors the for-angular math input inputs and defaults: every base form-field prop
 * plus the math field size (default `large`) and the merged input-field/math-input theme override.
 * @interface DecafMathInputProps
 * @memberOf module:for-react.math
 */
export interface DecafMathInputProps extends IFormFieldBaseProps {
  /** @description Consumer theme override merged one level deep over `{ ...inputFieldTheme, ...mathInputTheme }`. */
  theme?: ThemeOverride<IInputFieldTheme & IMathInputTheme>;
  /** @description Control height floor preset; default `"large"`. */
  size?: InputFieldSize;
}

/** Structural `<math-field>` surface including the optional MathLive command bridge. */
type MathFieldElement = HTMLElement &
  IMathfieldElementLike & {
    executeCommand?: (command: string | [string, ...string[]]) => unknown;
  };

/** Base utilities of the input field `elementClass` shared by the math field. */
const FIELD_BASE_CLASS =
  "w-full rounded-lg border appearance-none px-4 shadow-theme-xs placeholder:text-gray-500 focus:outline-hidden focus:ring-3 dark:text-white/90 dark:placeholder:text-white/50";

/**
 * @description Writes a value into the math field, optionally forcing the rendered content.
 * @summary Later writes are skipped when the field already holds the value, so the cursor and
 * selection survive. The initial sync is forced through MathLive commands because the custom
 * element may already hold the value while its visual content is still empty. When the command
 * bridge is absent (inert field) it assigns `field.value` directly.
 * @param {MathFieldElement} field - The `<math-field>` element.
 * @param {string} next - Normalized LaTeX string to apply.
 * @param {boolean} [force=false] - Runs the command path even when the value matches.
 * @return {void} Nothing.
 * @function syncMathFieldValue
 * @memberOf module:for-react.math
 */
function syncMathFieldValue(field: MathFieldElement, next: string, force = false): void {
  if (!force && field.value === next) {
    return;
  }
  if (typeof field.executeCommand !== "function") {
    field.value = next;
    return;
  }
  field.executeCommand("selectAll");
  if (next) {
    field.executeCommand(["insert", next]);
  } else {
    field.executeCommand("deleteAll");
  }
  field.value = next;
}

/**
 * @description Closes the global virtual keyboard when the React Router location changes.
 * @summary Rendered only inside a router context; tracks the location signature and invokes the
 * close callback on navigation without running on the initial mount.
 * @param {object} props - Close callback invoked on a location change.
 * @return {null} Renders nothing.
 * @function MathKeyboardRouteClose
 * @memberOf module:for-react.math
 */
function MathKeyboardRouteClose({ onLocationChange }: { onLocationChange: () => void }): null {
  const location = useLocation();
  const signature = `${location.key}:${location.pathname}${location.search}`;
  const previous = useRef(signature);
  useEffect(() => {
    if (previous.current === signature) {
      return;
    }
    previous.current = signature;
    onLocationChange();
  }, [signature, onLocationChange]);
  return null;
}

/**
 * @description LaTeX formula input backed by MathLive.
 * @summary Function component wrapping `<math-field>`. It composes `useRgxField` (control
 * binding, error/success state, ids, events), `useRgxBase` (dark palette and service snapshot),
 * `useTranslate`, `DecafLabel` and `DecafFieldError`, and merges the input-field theme with
 * `mathInputTheme`. MathLive is loaded lazily once per lifetime with a dynamic `import()`
 * started in a mount effect; failures are swallowed so the field stays inert, and server
 * rendering emits only the empty `<math-field>` host. The component owns the MathLive virtual
 * keyboard integration: listeners, the translated body-level close button, Escape dismissal,
 * focus return, teardown hiding and route-change close.
 * @param {DecafMathInputProps} props - Form-field binding, theme, size and event props.
 * @returns {React.ReactElement} The label, group wrapper, `<math-field>` and optional route guard.
 * @function DecafMathInput
 * @example
 * ```tsx
 * import { DecafMathInput } from "@decaf-ts/for-react/math";
 *
 * <DecafMathInput name="formula" label="Formula" value="\\frac{a}{b}" onValueChange={setLatex} />
 * ```
 * @memberOf module:for-react.math
 */
export function DecafMathInput(props: DecafMathInputProps): React.ReactElement {
  const {
    theme,
    size = "large",
    className = "",
    label,
    required = false,
    disabled = false,
    readonly = false,
    operation = "create",
    translatable = true,
    placeholder = "",
    hint,
    helperText,
    error,
    value,
    formControl,
    ariaDescribedBy,
    enableDarkMode = true,
    onValueChange,
    onListenEvent,
  } = props;

  const field = useRgxField(props);
  const translate = useTranslate();
  const { isDarkMode } = useRgxBase({ enableDarkMode });
  const resolvedTheme = mergeTheme<IInputFieldTheme & IMathInputTheme>(
    { ...inputFieldTheme, ...mathInputTheme } as IInputFieldTheme & IMathInputTheme,
    theme
  );
  const inRouter = useInRouterContext();

  const isError = effectiveError(error, field.error);
  const isDisabled = disabled || Boolean(field.control?.disabled);
  const isReadOnly =
    isDisabled ||
    readonly ||
    operation === OperationKeys.READ ||
    operation === OperationKeys.DELETE;
  const darkClass = isDarkMode ? ReactEngineKeys.DARK_PALETTE_CLASS : "";
  const incoming = field.control
    ? field.control.value
    : value !== undefined
      ? value
      : field.value;
  const nextValue = typeof incoming === "string" ? incoming : "";
  const resolvedPlaceholder =
    placeholder && translatable ? translate(placeholder) : (placeholder ?? "");
  const closeLabel = translate(MATH_KEYBOARD_CLOSE_LABEL_KEY);
  const describedBy = resolveDescribedBy({
    callerIds: ariaDescribedBy,
    errorId: field.errorDomId,
    helperId: field.helperDomId,
    error: isError,
    inCrudField: field.inCrudField,
    hasControl: Boolean(formControl),
    hasHelper: Boolean(hint || helperText),
  });

  const fieldRef = useRef<MathFieldElement | null>(null);
  const importPromiseRef = useRef<Promise<unknown> | null>(null);
  const initialSyncRef = useRef(false);
  const virtualKeyboardRef = useRef<IMathVirtualKeyboard | undefined>(undefined);
  const [settled, setSettled] = useState(false);

  const fieldHookRef = useRef(field);
  fieldHookRef.current = field;
  const onValueChangeRef = useRef(onValueChange);
  onValueChangeRef.current = onValueChange;
  const onListenEventRef = useRef(onListenEvent);
  onListenEventRef.current = onListenEvent;
  const translateRef = useRef(translate);
  translateRef.current = translate;

  /**
   * @description Loads MathLive once per component lifetime.
   * @summary Starts the dynamic `import("mathlive")` in a mount effect, releases the promise on
   * unmount and swallows rejections so the field stays inert without throwing.
   */
  useEffect(() => {
    let active = true;
    if (!importPromiseRef.current) {
      importPromiseRef.current = import("mathlive");
    }
    importPromiseRef.current
      .catch(() => undefined)
      .then(() => {
        if (active) setSettled(true);
      });
    return () => {
      active = false;
      importPromiseRef.current = null;
    };
  }, []);

  /**
   * @description Writes the incoming value into the field after MathLive settles.
   * @summary The first sync after MathLive settles is forced through the command path; later
   * writes skip no-op assignments when the field already holds the same string.
   */
  useEffect(() => {
    if (!settled) return;
    const fieldElement = fieldRef.current;
    if (!fieldElement) return;
    const force = !initialSyncRef.current;
    initialSyncRef.current = true;
    syncMathFieldValue(fieldElement, nextValue, force);
  }, [settled, nextValue]);

  /**
   * @description Synchronizes placeholder, read-only and keyboard-policy attributes.
   * @summary The virtual keyboard policy is always pinned to `manual`; the placeholder is
   * re-resolved when the language changes and read-only follows `disabled`, `readonly` and the
   * read/delete operations.
   */
  useEffect(() => {
    if (!settled) return;
    const fieldElement = fieldRef.current;
    if (!fieldElement) return;
    fieldElement.placeholder = resolvedPlaceholder;
    fieldElement.readOnly = isReadOnly;
    fieldElement.mathVirtualKeyboardPolicy = "manual";
  }, [settled, resolvedPlaceholder, isReadOnly]);

  /**
   * @description Subscribes the MathLive element to its native events.
   * @summary Maps `input`/`change`/`blur`/`focus` to the R03 event emitters, `onValueChange`,
   * `node.emit` and `onListenEvent`; focus also remembers the field for keyboard focus return.
   */
  useEffect(() => {
    const fieldElement = fieldRef.current;
    if (!fieldElement || typeof fieldElement.addEventListener !== "function") return;

    const handleInput = (event: Event): void => {
      const target = event.target as IMathfieldElementLike | null;
      const nextInput = typeof target?.value === "string" ? target.value : "";
      const hook = fieldHookRef.current;
      hook.setValue(nextInput);
      onValueChangeRef.current?.(nextInput);
      hook.emitInput({ value: nextInput, event });
      onListenEventRef.current?.({
        name: "inputEvent",
        component: "DecafMathInput",
        value: nextInput,
        event,
      });
    };
    const handleChange = (event: Event): void => {
      const target = event.target as IMathfieldElementLike | null;
      const nextChange = typeof target?.value === "string" ? target.value : "";
      const hook = fieldHookRef.current;
      hook.setValue(nextChange);
      onValueChangeRef.current?.(nextChange);
      hook.emitChange({ value: nextChange, event });
      onListenEventRef.current?.({
        name: "changeEvent",
        component: "DecafMathInput",
        value: nextChange,
        event,
      });
    };
    const handleBlur = (event: Event): void => {
      fieldHookRef.current.emitBlur(event);
      onListenEventRef.current?.({
        name: "blurEvent",
        component: "DecafMathInput",
        event,
      });
    };
    const handleFocus = (event: Event): void => {
      rememberMathFieldFocus(event.target);
      fieldHookRef.current.emitFocus(event);
      onListenEventRef.current?.({
        name: "focusEvent",
        component: "DecafMathInput",
        event,
      });
    };

    fieldElement.addEventListener("input", handleInput);
    fieldElement.addEventListener("change", handleChange);
    fieldElement.addEventListener("blur", handleBlur);
    fieldElement.addEventListener("focus", handleFocus);
    return () => {
      fieldElement.removeEventListener("input", handleInput);
      fieldElement.removeEventListener("change", handleChange);
      fieldElement.removeEventListener("blur", handleBlur);
      fieldElement.removeEventListener("focus", handleFocus);
    };
  }, []);

  /**
   * @description Binds the MathLive global virtual keyboard once MathLive settles.
   * @summary Subscribes `before-virtual-keyboard-toggle`, `virtual-keyboard-toggle` and
   * `geometrychange` plus a capture `keydown` listener for Escape. Cleanup detaches every
   * listener, hides the visible keyboard and removes the close button.
   */
  useEffect(() => {
    if (!settled || typeof window === "undefined") return;
    const keyboard = getMathVirtualKeyboard();
    if (!keyboard) return;
    virtualKeyboardRef.current = keyboard;

    const syncButton = (): void => {
      if (!keyboard.visible) return;
      syncMathKeyboardCloseButton(translateRef.current(MATH_KEYBOARD_CLOSE_LABEL_KEY));
    };
    const handleBeforeToggle = (event: Event): void => {
      const detail = (event as CustomEvent<{ visible?: boolean }>).detail;
      if (!detail?.visible) return;
      rememberMathFieldFocus();
      queueMicrotask(syncButton);
    };
    const handleToggle = (): void => {
      if (!keyboard.visible) {
        forgetMathKeyboardFocus();
        removeMathKeyboardCloseButton();
        return;
      }
      rememberMathFieldFocus();
      syncButton();
    };
    const handleGeometryChange = (): void => {
      syncButton();
    };
    const handleKeydown = (event: KeyboardEvent): void => {
      if (event.key !== "Escape" || !keyboard.visible) return;
      event.preventDefault();
      event.stopPropagation();
      hideMathVirtualKeyboard(keyboard, true);
    };

    keyboard.addEventListener("before-virtual-keyboard-toggle", handleBeforeToggle);
    keyboard.addEventListener("virtual-keyboard-toggle", handleToggle);
    keyboard.addEventListener("geometrychange", handleGeometryChange);
    window.addEventListener("keydown", handleKeydown, true);
    return () => {
      keyboard.removeEventListener("before-virtual-keyboard-toggle", handleBeforeToggle);
      keyboard.removeEventListener("virtual-keyboard-toggle", handleToggle);
      keyboard.removeEventListener("geometrychange", handleGeometryChange);
      window.removeEventListener("keydown", handleKeydown, true);
      if (virtualKeyboardRef.current === keyboard) {
        virtualKeyboardRef.current = undefined;
      }
      hideMathVirtualKeyboard(keyboard);
    };
  }, [settled]);

  /**
   * @description Re-labels the open close button when the language changes.
   * @summary Keeps the existing body-level button label and tooltip in sync with the active
   * translation without remounting the keyboard or the component.
   */
  useEffect(() => {
    if (!settled) return;
    const keyboard = virtualKeyboardRef.current;
    if (!keyboard?.visible) return;
    syncMathKeyboardCloseButton(closeLabel);
  }, [settled, closeLabel]);

  /**
   * @description Hides the global virtual keyboard when the router location changes.
   * @summary The component stays mounted on cached routes, so navigation closes the panel and
   * removes its close button without navigating or unmounting anything.
   */
  const handleRouteChange = useCallback((): void => {
    const keyboard = virtualKeyboardRef.current ?? getMathVirtualKeyboard();
    hideMathVirtualKeyboard(keyboard);
  }, []);

  const classState = isDisabled
    ? formFieldTheme.disabled
    : isError
      ? formFieldTheme.error
      : formFieldTheme.default;
  const fieldClasses = [
    resolvedTheme.size[size],
    FIELD_BASE_CLASS,
    classState,
    resolvedTheme.field,
    className,
    darkClass,
  ]
    .filter(Boolean)
    .join(" ")
    .trim();
  const groupClass = field.resolvedFormGroup
    ? resolvedTheme.group.form
    : resolvedTheme.group.standalone;
  const fieldElement = createElement("math-field", {
    ref: fieldRef,
    id: field.inputId,
    "data-size": size,
    className: fieldClasses,
    "aria-label": label ? undefined : translate("component.math_input.field"),
    "aria-invalid": isError ? "true" : undefined,
    "aria-describedby": describedBy,
  } as unknown as React.HTMLAttributes<HTMLElement>);

  return (
    <>
      {label ? (
        <DecafLabel
          for={field.inputId}
          label={label}
          required={required}
          className={className}
        />
      ) : null}
      <div className={groupClass}>
        {fieldElement}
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
      {inRouter ? <MathKeyboardRouteClose onLocationChange={handleRouteChange} /> : null}
    </>
  );
}
