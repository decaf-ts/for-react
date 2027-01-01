/**
 * @module lib/components/form-elements/select
 * @description Standalone select dropdown form element component.
 * @summary Exposes {@link DecafSelect}, a single-selection dropdown control bound to the R03
 * selector hook with two branches: a custom combobox panel (default `native`) and an Ionic
 * `IonSelect`/`IonSelectOption` branch (`native: false`). It shares the combobox state, keyboard
 * model and overlay wiring with {@link DecafMultiSelect} through {@link useRgxCombobox}, renders
 * the shared label/error elements and exposes open/close/toggle through the React 19 `ref`
 * handle {@link DecafSelectHandle}.
 */
import React, {
  useEffect,
  useImperativeHandle,
  useRef,
} from "react";
import { OperationKeys } from "@decaf-ts/db-decorators";
import { IonSelect, IonSelectOption } from "@ionic/react";
import type { SelectCustomEvent, SelectInterface } from "@ionic/core";
import { useRgxSelectorField } from "../../../hooks/useRgxSelectorField.js";
import { useTranslate } from "../../../services/RgxContext.js";
import { mergeTheme, type ThemeOverride } from "../../../utils/helpers.js";
import { DecafIcon } from "../../icon/DecafIcon.js";
import { DecafLabel } from "../label/DecafLabel.js";
import { DecafFieldError } from "../error-message/DecafFieldError.js";
import {
  effectiveError,
  effectiveSuccess,
  resolveDescribedBy,
  type IFormSelectorFieldBaseProps,
} from "../form-field-props.js";
import { useRgxCombobox } from "./select-combobox.js";
import type { ISelectTheme } from "./theme.js";
import { selectTheme } from "./theme.js";

/**
 * @description Imperative handle exposed by {@link DecafSelect} and {@link DecafMultiSelect}
 * through the React 19 `ref` prop.
 * @summary Mirrors the for-angular template methods `open`, `close` and `toggleDropdown`.
 * @interface DecafSelectHandle
 * @memberOf module:for-react
 */
export interface DecafSelectHandle {
  /** @description Opens the selection overlay or combobox panel. */
  open(event?: UIEvent): Promise<unknown>;
  /** @description Closes the selection overlay or combobox panel, emitting dismiss once. */
  close(): Promise<void>;
  /** @description Toggles the combobox panel. */
  toggleDropdown(): void;
}

/**
 * @description Public props accepted by {@link DecafSelect}.
 * @summary Mirrors the for-angular select inputs and defaults: the selector field props plus the
 * branch toggle, the Ionic interface options and the callback props replacing the outputs.
 * @interface DecafSelectProps
 * @memberOf module:for-react
 */
export interface DecafSelectProps extends IFormSelectorFieldBaseProps {
  /** @description Consumer theme override merged one level deep over {@link selectTheme}. */
  theme?: ThemeOverride<ISelectTheme>;
  /** @description Renders the custom combobox when `true` (default) or `IonSelect` when `false`. */
  native?: boolean;
  /** @description Keeps the host value on user selection instead of writing value/control; default `false`. */
  controlled?: boolean;
  /** @description Requested Ionic overlay interface; default `"popover"`. */
  interface?: SelectInterface;
  /** @description Additional Ionic interface options; default `{}`. */
  interfaceOptions?: unknown;
  /** @description Cancel button label of the Ionic branch; default `"Cancel"`. */
  cancelText?: string;
  /** @description Confirm button label of the Ionic branch; default `"OK"`. */
  okText?: string;
  /** @description Static text displayed instead of the selected option label. */
  selectedText?: string | null;
  /** @description React 19 ref exposing the imperative handle. */
  ref?: React.Ref<DecafSelectHandle>;
  /** @description Emits when an overlay or combobox panel opens. */
  onOpen?: () => void;
  /** @description Emits when a selection overlay is cancelled. */
  onCancel?: () => void;
  /** @description Emits when an overlay or combobox panel is dismissed. */
  onDismiss?: () => void;
}

/**
 * @description Resolves the Ionic interface of the select branch from the option count.
 * @summary Mirrors the upstream crud-field scheme: more than ten options upgrade a `popover`
 * request to `modal`, at most one option forces `popover`, and any other requested interface
 * passes through untouched.
 * @param {SelectInterface} requested - Interface requested by the caller.
 * @param {number} count - Number of resolved options.
 * @return {SelectInterface} The interface bound to `IonSelect`.
 * @function resolveSelectInterface
 * @memberOf module:for-react
 * @example
 * ```typescript
 * resolveSelectInterface("popover", 11); // "modal"
 * resolveSelectInterface("alert", 1); // "popover"
 * ```
 */
export function resolveSelectInterface(
  requested: SelectInterface,
  count: number
): SelectInterface {
  if (count > 10 && requested === "popover") return "modal";
  if (count <= 1) return "popover";
  return requested;
}

/**
 * @description Standalone select dropdown form element component.
 * @summary Renders the read-only branch for READ/DELETE operations or `readonly`, otherwise the
 * shared label, the combobox panel (native) or `IonSelect` branch, the clear strip following the
 * reference clear rule, the shared field error and the translated hint. Every output is forwarded
 * through `onListenEvent` with the output event name and component name.
 * @param {DecafSelectProps} props - Field binding, options, branch and event props.
 * @returns {React.ReactElement} The rendered select.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafSelect name="country" label="Country" options={countries} />
 * ```
 */
export function DecafSelect(props: DecafSelectProps): React.ReactElement {
  const {
    theme,
    native = true,
    controlled = false,
    interface: selectInterface = "popover",
    interfaceOptions = {},
    cancelText = "Cancel",
    okText = "OK",
    selectedText,
    ref,
    className = "",
    label,
    placeholder = "",
    required = false,
    disabled = false,
    readonly = false,
    operation = "create",
    clearInput = false,
    disableClear = false,
    hint,
    helperText,
    error,
    success,
    value,
    formControl,
    ariaDescribedBy,
    enableDarkMode = true,
    translatable = true,
    name,
    onValueChange,
    onOpen,
    onCancel,
    onDismiss,
    onListenEvent,
  } = props;
  const field = useRgxSelectorField(props);
  const translate = useTranslate();
  void enableDarkMode;
  const resolvedTheme = mergeTheme<ISelectTheme>(selectTheme, theme);
  const isError = effectiveError(error, field.error);
  const isSuccess = effectiveSuccess(success, field.success);
  const isDisabled = disabled || Boolean(field.control?.disabled);
  const isReadonlyBranch =
    operation === OperationKeys.READ ||
    operation === OperationKeys.DELETE ||
    readonly;
  const ionRef = useRef<{
    open?: (event?: UIEvent) => Promise<unknown>;
    close?: () => Promise<void>;
    value?: unknown;
  } | null>(null);
  const selectApiRef = useRef<{
    handleSelect: (value: unknown, event?: Event) => void;
  }>({ handleSelect: () => undefined });

  const optionLabel = (text: unknown): string => {
    const raw = text == null ? "" : String(text);
    return raw && translatable ? translate(raw) : raw;
  };

  const boundControl = field.control;
  const shownValue = boundControl
    ? boundControl.value
    : value !== undefined
      ? value
      : field.value;
  const selectedOption =
    shownValue == null
      ? undefined
      : field.resolvedOptions.find((option) =>
          field.compareValues(option.value, shownValue)
        );
  const resolvedInterface = resolveSelectInterface(
    selectInterface,
    field.resolvedOptions.length
  );
  const resolvedInterfaceOptions: Record<string, unknown> = {
    cssClass: "dcf-select-popover",
    ...((interfaceOptions as Record<string, unknown> | undefined) ?? {}),
  };

  const emitListen = (
    eventName: string,
    detail: Record<string, unknown> = {}
  ): void => {
    onListenEvent?.({
      name: eventName,
      component: "DecafSelect",
      ...detail,
    });
  };

  const combobox = useRgxCombobox({
    inputId: field.inputId,
    disabled: isDisabled,
    readonly,
    options: field.resolvedOptions,
    labelOf: (option) => optionLabel(option.text),
    compareValues: field.compareValues,
    initialActiveIndex: () =>
      Math.max(
        0,
        field.resolvedOptions.findIndex((option) =>
          field.compareValues(option.value, shownValue)
        )
      ),
    onOpen: () => {
      onOpen?.();
      emitListen("openEvent");
    },
    onDismiss: () => {
      onDismiss?.();
      emitListen("dismissEvent");
    },
  });

  const showClear = Boolean(
    !disableClear &&
      (clearInput || (!required && shownValue)) &&
      shownValue &&
      !isDisabled &&
      !readonly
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

  const triggerText = selectedOption
    ? optionLabel(selectedOption.text)
    : "";
  const triggerClasses = [
    field.elementClass,
    resolvedTheme.trigger,
    showClear ? resolvedTheme.triggerClearable : "",
  ]
    .filter(Boolean)
    .join(" ")
    .trim();
  const chevronClasses = combobox.isOpen
    ? `${resolvedTheme.chevronIcon} ${resolvedTheme.chevronOpen}`
    : resolvedTheme.chevronIcon;

  const handleSelect = (optionValue: unknown, event?: Event): void => {
    if (isDisabled) return;
    const option = field.resolvedOptions.find(
      (candidate) => candidate.value === optionValue
    );
    if (option?.disabled) return;
    if (!controlled) {
      field.setValue(optionValue);
      onValueChange?.(optionValue);
      const control = field.control;
      control?.setValue(optionValue);
      control?.markAsDirty();
    }
    const detail = { value: optionValue, event: event ?? new Event("change") };
    field.emitChange(detail);
    emitListen("changeEvent", detail);
    combobox.handleEscape();
  };
  selectApiRef.current = { handleSelect };

  useEffect(() => {
    if (!props.node?.expose) return;
    return props.node.expose({
      handleSelect: (value: unknown, event?: Event) =>
        selectApiRef.current.handleSelect(value, event),
    });
  }, [props.node]);

  const handleClear = (event: React.MouseEvent<HTMLButtonElement>): void => {
    if (isDisabled) return;
    field.handleClearValue(event.nativeEvent);
    const control = field.control;
    if (control && control !== formControl) {
      control.setValue(null);
      control.markAsDirty();
    }
    onValueChange?.(undefined);
    if (!native) {
      const detail = { value: "", event: event.nativeEvent };
      field.emitChange(detail);
      emitListen("changeEvent", detail);
    }
  };

  const handleBlur = (event: React.FocusEvent<HTMLElement>): void => {
    field.control?.markAsTouched();
    field.emitBlur(event.nativeEvent);
    emitListen("blurEvent", { event: event.nativeEvent });
  };

  const handleFocus = (event: React.FocusEvent<HTMLElement>): void => {
    field.emitFocus(event.nativeEvent);
    emitListen("focusEvent", { event: event.nativeEvent });
  };

  const handleDismiss = (): void => {
    onDismiss?.();
    emitListen("dismissEvent");
  };

  const handleCancel = (): void => {
    onCancel?.();
    emitListen("cancelEvent");
  };

  const handleIonChange = (event: SelectCustomEvent): void => {
    const val = event.detail?.value;
    if (controlled) {
      const element = ionRef.current;
      if (element) element.value = shownValue ?? null;
    } else {
      field.setValue(val);
      onValueChange?.(val);
      const control = field.control;
      control?.setValue(val);
      control?.markAsDirty();
    }
    const detail = { value: val, event: event as unknown as Event };
    field.emitChange(detail);
    emitListen("changeEvent", detail);
  };

  const handleIonFocus = (event: Event): void => {
    field.emitFocus(event);
    emitListen("focusEvent", { event });
  };

  const handleIonBlur = (event: Event): void => {
    field.control?.markAsTouched();
    field.emitBlur(event);
    emitListen("blurEvent", { event });
  };

  const handleIonDismiss = (): void => {
    combobox.closeDropdown(false);
    handleDismiss();
  };

  useImperativeHandle(ref, () => ({
    async open(event?: UIEvent): Promise<unknown> {
      const element = ionRef.current;
      if (element && typeof element.open === "function") {
        const result = await element.open(event);
        combobox.openDropdown(false);
        return result;
      }
      if (!combobox.isOpen) combobox.toggleDropdown();
      return Promise.resolve();
    },
    async close(): Promise<void> {
      const element = ionRef.current;
      if (element && typeof element.close === "function") {
        await element.close();
        combobox.closeDropdown(false);
        handleDismiss();
      } else if (combobox.isOpen) {
        combobox.closeDropdown(true);
      } else {
        handleDismiss();
      }
    },
    toggleDropdown(): void {
      combobox.toggleDropdown();
    },
  }));

  if (isReadonlyBranch) {
    const readonlyValue =
      value !== undefined ? value : boundControl ? boundControl.value : field.value;
    const rawLabel = field.getSelectedOptionLabel(readonlyValue);
    const display =
      translatable && field.hasSelectedOption(readonlyValue)
        ? translate(rawLabel)
        : rawLabel || readonlyValue || "-";
    return (
      <div
        className={[
          resolvedTheme.readonlyGroup,
          className,
          "dcf-select-component",
        ]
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
          <span>{display as React.ReactNode}</span>
        </div>
      </div>
    );
  }

  const onTriggerKeyDown = (
    event: React.KeyboardEvent<HTMLDivElement>
  ): void => {
    switch (event.key) {
      case "Enter": {
        const next = combobox.handleTriggerEnter(event);
        if (next !== undefined) handleSelect(next, event.nativeEvent);
        break;
      }
      case " ":
      case "Spacebar":
        event.preventDefault();
        combobox.toggleDropdown();
        break;
      case "ArrowDown":
        combobox.handleTriggerArrow(event, 1);
        break;
      case "ArrowUp":
        combobox.handleTriggerArrow(event, -1);
        break;
      case "Home":
        event.preventDefault();
        combobox.setActive(0);
        break;
      case "End":
        event.preventDefault();
        combobox.setActive(combobox.visibleOptions.length - 1);
        break;
      case "Escape":
        combobox.handleEscape();
        break;
      case "Tab":
        combobox.handleTab();
        break;
      default:
        break;
    }
  };

  const onSearchKeyDown = (
    event: React.KeyboardEvent<HTMLInputElement>
  ): void => {
    switch (event.key) {
      case "ArrowDown":
        combobox.handleTriggerArrow(event, 1);
        break;
      case "ArrowUp":
        combobox.handleTriggerArrow(event, -1);
        break;
      case "Enter": {
        const next = combobox.handleTriggerEnter(event);
        if (next !== undefined) handleSelect(next, event.nativeEvent);
        break;
      }
      case "Escape":
        combobox.handleEscape();
        break;
      case "Tab":
        combobox.handleTab();
        break;
      default:
        break;
    }
  };

  const groupClass = [
    field.resolvedFormGroup ? resolvedTheme.formRow : resolvedTheme.row,
    className,
    "dcf-select-component",
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  const clearStrip = showClear ? (
    <button
      type="button"
      onClick={handleClear}
      className={resolvedTheme.clearButton}
      aria-label={translate("component.select.clear")}
    >
      <DecafIcon
        name="x"
        size="small"
        className={resolvedTheme.clearIcon}
      />
    </button>
  ) : null;

  const panel = combobox.isOpen ? (
    <div
      ref={combobox.panelRef}
      className={`${resolvedTheme.dropdown} ${resolvedTheme.dropdownGap}`}
    >
      {combobox.searchable ? (
        <div className={resolvedTheme.search}>
          <input
            ref={combobox.searchRef}
            type="text"
            autoComplete="off"
            className={resolvedTheme.searchInput}
            value={combobox.searchTerm}
            aria-label={translate("component.select.search")}
            aria-controls={combobox.listboxId}
            aria-activedescendant={
              combobox.visibleOptions.length
                ? combobox.activeOptionId
                : undefined
            }
            onChange={combobox.handleSearch}
            onKeyDown={onSearchKeyDown}
          />
        </div>
      ) : null}
      <div
        id={combobox.listboxId}
        role="listbox"
        tabIndex={-1}
        aria-labelledby={label ? `${field.inputId}-label` : undefined}
        aria-label={
          label
            ? undefined
            : placeholder
              ? translate(placeholder)
              : translate("common.select")
        }
        className={resolvedTheme.list}
        onMouseDown={(event) => event.preventDefault()}
      >
        {combobox.visibleOptions.map((option, index) => {
          const isSelected = field.compareValues(option.value, shownValue);
          const rowClasses = [
            resolvedTheme.option,
            isSelected
              ? resolvedTheme.optionSelected
              : resolvedTheme.optionUnselected,
            index === combobox.activeIndex ? resolvedTheme.optionActive : "",
            option.disabled ? resolvedTheme.optionDisabled : "",
          ]
            .filter(Boolean)
            .join(" ");
          return (
            <div
              key={`${index}-${String(option.value)}`}
              role="option"
              tabIndex={-1}
              id={`${field.inputId}-option-${index}`}
              aria-selected={isSelected}
              aria-disabled={option.disabled ? true : undefined}
              className={rowClasses}
              onClick={(event) => handleSelect(option.value, event.nativeEvent)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  handleSelect(option.value, event.nativeEvent);
                } else if (event.key === " ") {
                  event.preventDefault();
                  handleSelect(option.value, event.nativeEvent);
                } else if (event.key === "Escape") {
                  combobox.handleEscape();
                } else if (event.key === "Tab") {
                  combobox.handleTab();
                }
              }}
            >
              <span>{optionLabel(option.text)}</span>
              {isSelected ? (
                <DecafIcon
                  name="check"
                  size="small"
                  className={resolvedTheme.optionCheckIcon}
                />
              ) : null}
            </div>
          );
        })}
      </div>
      {combobox.visibleOptions.length === 0 ? (
        <div
          role="status"
          className={resolvedTheme.empty}
          onMouseDown={(event) => event.preventDefault()}
        >
          {translate("component.select.no_results")}
        </div>
      ) : null}
    </div>
  ) : null;

  const nativeControl = (
    <div
      className={[
        resolvedTheme.combo,
        className,
        combobox.isOpen ? resolvedTheme.comboOpen : "",
      ]
        .filter(Boolean)
        .join(" ")
        .trim()}
      onBlur={combobox.handleFocusOut}
    >
      <div
        ref={combobox.comboboxRef as React.RefObject<HTMLDivElement>}
        id={field.inputId}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={combobox.isOpen}
        aria-controls={combobox.isOpen ? combobox.listboxId : undefined}
        aria-labelledby={label ? `${field.inputId}-label` : undefined}
        aria-label={
          label
            ? undefined
            : placeholder
              ? translate(placeholder)
              : translate("common.select")
        }
        aria-required={required ? "true" : undefined}
        aria-disabled={isDisabled ? "true" : undefined}
        aria-invalid={isError ? "true" : undefined}
        aria-describedby={describedBy}
        aria-activedescendant={
          combobox.isOpen && !combobox.searchable
            ? combobox.activeOptionId
            : undefined
        }
        tabIndex={isDisabled ? -1 : 0}
        className={triggerClasses}
        onClick={combobox.toggleDropdown}
        onKeyDown={onTriggerKeyDown}
        onBlur={handleBlur}
        onFocus={handleFocus}
      >
        {selectedOption ? (
          <span className={resolvedTheme.triggerText}>{triggerText}</span>
        ) : (
          <span className={resolvedTheme.placeholder}>
            {placeholder
              ? translate(placeholder)
              : translate("common.select")}
          </span>
        )}
        <DecafIcon
          name="chevron-down"
          size="small"
          className={chevronClasses}
        />
      </div>
      {clearStrip}
      {panel}
    </div>
  );

  const ionicControl = (
    <div className={resolvedTheme.combo}>
      <IonSelect
        ref={ionRef as React.Ref<never>}
        id={field.inputId}
        className={[
          resolvedTheme.ionicTrigger,
          showClear ? "dcf-select-clearable" : "",
          isError ? "dcf-select-error" : "",
          isSuccess ? "dcf-select-success" : "",
          isDisabled ? "dcf-select-disabled" : "",
        ]
          .filter(Boolean)
          .join(" ")}
        aria-required={required ? "true" : undefined}
        aria-invalid={isError ? "true" : undefined}
        aria-describedby={describedBy}
        interface={resolvedInterface}
        interfaceOptions={resolvedInterfaceOptions}
        value={shownValue ?? null}
        placeholder={placeholder ? translate(placeholder) : ""}
        disabled={isDisabled}
        cancelText={cancelText}
        okText={okText}
        selectedText={selectedText ?? null}
        name={name}
        onIonChange={handleIonChange}
        onIonFocus={handleIonFocus}
        onIonBlur={handleIonBlur}
        onIonCancel={handleCancel}
        onIonDismiss={handleIonDismiss}
      >
        {field.resolvedOptions.map((option, index) => (
          <IonSelectOption
            key={`${index}-${String(option.value)}`}
            value={option.value}
            disabled={Boolean(option.disabled)}
          >
            {optionLabel(option.text)}
          </IonSelectOption>
        ))}
      </IonSelect>
      <DecafIcon
        name="chevron-down"
        size="small"
        className={chevronClasses}
      />
      {clearStrip}
    </div>
  );

  return (
    <>
      {label ? (
        <DecafLabel
          id={`${field.inputId}-label`}
          for={field.inputId}
          label={label}
          required={required}
          className={className}
        />
      ) : null}
      <div className={groupClass}>
        {native ? nativeControl : ionicControl}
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
    </>
  );
}
