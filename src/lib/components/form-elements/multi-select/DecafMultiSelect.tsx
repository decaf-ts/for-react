/**
 * @module lib/components/form-elements/multi-select
 * @description Standalone multi-select dropdown form element component.
 * @summary Exposes {@link DecafMultiSelect}, a multi-value selection control built on the shared
 * {@link useRgxCombobox} hook with chips, removable selection, a multiselectable listbox panel
 * and the for-angular value/selection event contracts.
 */
import React, { useEffect, useImperativeHandle, useRef, useState } from "react";
import { OperationKeys } from "@decaf-ts/db-decorators";
import { useRgxSelectorField } from "../../../hooks/useRgxSelectorField.js";
import { useTranslate } from "../../../services/RgxContext.js";
import { mergeTheme, type ThemeOverride } from "../../../utils/helpers.js";
import { DecafIcon } from "../../icon/DecafIcon.js";
import { DecafLabel } from "../label/DecafLabel.js";
import { DecafFieldError } from "../error-message/DecafFieldError.js";
import {
  effectiveError,
  resolveDescribedBy,
  type IFormSelectorFieldBaseProps,
} from "../form-field-props.js";
import { useRgxCombobox } from "../select/select-combobox.js";
import { selectTheme, type ISelectTheme } from "../select/theme.js";
import type { DecafSelectHandle } from "../select/DecafSelect.js";
import type { IMultiSelectTheme } from "./theme.js";
import { multiSelectTheme } from "./theme.js";

/**
 * @description Public props accepted by {@link DecafMultiSelect}.
 * @summary Mirrors the for-angular multi-select inputs: the selector field props plus the
 * two-way selected list, the theme override and the callback props replacing the outputs. The
 * unused inherited select interface props are intentionally not exposed.
 * @interface DecafMultiSelectProps
 * @memberOf module:for-react
 */
export interface DecafMultiSelectProps extends IFormSelectorFieldBaseProps {
  /** @description Consumer theme override merged one level deep over the combined select theme. */
  theme?: ThemeOverride<IMultiSelectTheme>;
  /** @description Selected option values; defaults to the array `value` when omitted. */
  selected?: (string | number)[];
  /** @description Emits the next selected array when the selection changes. */
  onSelectedChange?: (selected: (string | number)[]) => void;
  /** @description Emits the full selection array on toggle or removal. */
  onSelectionChange?: (selected: (string | number)[]) => void;
  /** @description Emits when the panel opens. */
  onOpen?: () => void;
  /** @description Emits when the panel is dismissed. */
  onDismiss?: () => void;
  /** @description React 19 ref exposing the imperative handle. */
  ref?: React.Ref<DecafSelectHandle>;
}

/**
 * @description Standalone multi-select dropdown component.
 * @summary Renders the read-only chip branch for READ/DELETE operations or `readonly`, otherwise
 * the shared label, the combobox trigger with removable chips (or the placeholder), the chevron
 * toggle button, the multiselectable listbox panel, the shared field error and the translated
 * hint. Selection toggles and chip removals write `selected`, `value` and the bound control and
 * emit `onSelectionChange` with the full array, never the single-select change event.
 * @param {DecafMultiSelectProps} props - Field binding, options, selection and event props.
 * @returns {React.ReactElement} The rendered multi-select.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafMultiSelect name="tags" label="Tags" options={tags} />
 * ```
 */
export function DecafMultiSelect(
  props: DecafMultiSelectProps
): React.ReactElement {
  const {
    theme,
    selected,
    className = "",
    label,
    placeholder = "",
    required = false,
    disabled = false,
    readonly = false,
    operation = "create",
    hint,
    helperText,
    error,
    value,
    formControl,
    ariaDescribedBy,
    translatable = true,
    onValueChange,
    onSelectedChange,
    onSelectionChange,
    onOpen,
    onDismiss,
    onListenEvent,
    ref,
  } = props;
  const field = useRgxSelectorField(props);
  const translate = useTranslate();
  const resolvedTheme = mergeTheme<ISelectTheme & IMultiSelectTheme>(
    { ...selectTheme, ...multiSelectTheme } as ISelectTheme &
      IMultiSelectTheme,
    theme as ThemeOverride<ISelectTheme & IMultiSelectTheme>
  );
  const isError = effectiveError(error, field.error);
  const isDisabled = disabled || Boolean(field.control?.disabled);
  const isReadonlyBranch =
    operation === OperationKeys.READ ||
    operation === OperationKeys.DELETE ||
    readonly;
  const [selectedOptions, setSelectedOptions] = useState<(string | number)[]>(
    () =>
      selected !== undefined
        ? selected
        : Array.isArray(value)
          ? (value as (string | number)[])
          : []
  );

  useEffect(() => {
    if (selected !== undefined) {
      setSelectedOptions(selected);
    } else if (Array.isArray(value)) {
      setSelectedOptions(value as (string | number)[]);
    }
  }, [selected, value]);

  const optionLabel = (text: unknown): string => {
    const raw = text == null ? "" : String(text);
    return raw && translatable ? translate(raw) : raw;
  };

  const emitListen = (
    eventName: string,
    detail: Record<string, unknown> = {}
  ): void => {
    onListenEvent?.({
      name: eventName,
      component: "DecafMultiSelect",
      ...detail,
    });
  };

  const activeIndexRef = useRef(0);
  const combobox = useRgxCombobox({
    inputId: field.inputId,
    disabled: isDisabled,
    readonly,
    options: field.resolvedOptions,
    labelOf: (option) => optionLabel(option.text),
    compareValues: field.compareValues,
    initialActiveIndex: () => activeIndexRef.current,
    onOpen: () => {
      onOpen?.();
      emitListen("openEvent");
    },
    onDismiss: () => {
      onDismiss?.();
      emitListen("dismissEvent");
    },
  });
  activeIndexRef.current = combobox.activeIndex;

  const describedBy = resolveDescribedBy({
    callerIds: ariaDescribedBy,
    errorId: field.errorDomId,
    helperId: field.helperDomId,
    error: isError,
    inCrudField: field.inCrudField,
    hasControl: Boolean(formControl),
    hasHelper: Boolean(hint || helperText),
  });

  const selectedPairs = selectedOptions
    .map((selectedValue) => {
      const option = field.resolvedOptions.find(
        (candidate) => candidate.value === selectedValue
      );
      const text = optionLabel(option?.text);
      return text ? { value: selectedValue, text } : null;
    })
    .filter(
      (pair): pair is { value: string | number; text: string } => pair !== null
    );
  const selectedValuesText = selectedPairs.map((pair) => pair.text);

  const stateClass = isDisabled
    ? resolvedTheme.trigger.disabled
    : isError
      ? resolvedTheme.trigger.error
      : resolvedTheme.trigger.default;
  const triggerClasses = [
    resolvedTheme.trigger.base,
    stateClass,
    resolvedTheme.triggerWrap,
    className,
  ]
    .filter(Boolean)
    .join(" ")
    .trim();
  const chevronClasses = combobox.isOpen
    ? `${resolvedTheme.chevron} ${resolvedTheme.chevronOpen}`
    : resolvedTheme.chevron;

  const writeSelection = (next: (string | number)[]): void => {
    setSelectedOptions(next);
    onSelectedChange?.(next);
    field.setValue(next);
    onValueChange?.(next);
    const control = field.control;
    control?.setValue(next);
    control?.markAsDirty();
    onSelectionChange?.(next);
    emitListen("selectionChangeEvent", { value: next });
  };

  const handleSelect = (optionValue: unknown): void => {
    if (isDisabled || readonly) return;
    const option = field.resolvedOptions.find(
      (candidate) => candidate.value === optionValue
    );
    if (option?.disabled) return;
    const val = optionValue as string | number;
    const current = selectedOptions;
    const next = current.includes(val)
      ? current.filter((entry) => entry !== val)
      : [...current, val];
    writeSelection(next);
  };

  const removeOption = (value: string | number): void => {
    if (isDisabled || readonly) return;
    const next = selectedOptions.filter((entry) => entry !== value);
    writeSelection(next);
  };

  const handleDismiss = (): void => {
    onDismiss?.();
    emitListen("dismissEvent");
  };

  useImperativeHandle(ref, () => ({
    async open(): Promise<unknown> {
      if (!combobox.isOpen) combobox.toggleDropdown();
      return Promise.resolve();
    },
    async close(): Promise<void> {
      if (combobox.isOpen) combobox.closeDropdown(true);
      else handleDismiss();
    },
    toggleDropdown(): void {
      combobox.toggleDropdown();
    },
  }));

  if (isReadonlyBranch) {
    return (
      <div className={`${resolvedTheme.readonlyGroup} dcf-multi-select-component`.trim()}>
        {label ? (
          <DecafLabel
            for={field.inputId}
            label={label}
            className={className}
          />
        ) : null}
        <div className={resolvedTheme.readonlyChipsRow}>
          {selectedValuesText.length > 0 ? (
            selectedValuesText.map((text, index) => (
              <span key={index} className={resolvedTheme.chipStatic}>
                {text}
              </span>
            ))
          ) : (
            <span className={resolvedTheme.readonlyEmpty}>-</span>
          )}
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
        if (next !== undefined) handleSelect(next);
        break;
      }
      case " ":
      case "Spacebar":
        event.preventDefault();
        combobox.toggleDropdown();
        break;
      case "Escape":
        combobox.handleEscape();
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
        if (next !== undefined) handleSelect(next);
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

  return (
    <div className={`${resolvedTheme.row} dcf-multi-select-component`.trim()}>
      {label ? (
        <DecafLabel
          id={`${field.inputId}-label`}
          label={label}
          required={required}
          className={className}
        />
      ) : null}
      <div
        className={[
          resolvedTheme.dropdownWrap,
          combobox.isOpen ? "z-30" : "",
        ]
          .filter(Boolean)
          .join(" ")}
        onBlur={combobox.handleFocusOut}
      >
        <div className={resolvedTheme.triggerCol}>
          <div
            ref={combobox.comboboxRef as React.RefObject<HTMLDivElement>}
            id={field.inputId}
            role="combobox"
            aria-expanded={combobox.isOpen}
            aria-controls={`${field.inputId}-listbox`}
            aria-labelledby={`${field.inputId}-label`}
            aria-invalid={isError ? "true" : undefined}
            aria-required={required ? "true" : undefined}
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
          >
            <div className={resolvedTheme.chipsWrap}>
              {selectedValuesText.length > 0 ? (
                selectedPairs.map((pair, index) => (
                  <div key={index} className={resolvedTheme.chip}>
                    <span className={resolvedTheme.chipText}>{pair.text}</span>
                    {!isDisabled && !readonly ? (
                      <div className={resolvedTheme.chipRemoveWrap}>
                        <div
                          role="button"
                          tabIndex={0}
                          aria-label={translate(
                            "component.multi_select.remove_option",
                            { option: pair.text }
                          )}
                          className={`${resolvedTheme.chipRemove} dcf-touch-target-hit`}
                          onClick={(event) => {
                            event.stopPropagation();
                            removeOption(pair.value);
                          }}
                          onKeyDown={(event) => {
                            if (event.key === "Enter") {
                              event.stopPropagation();
                              removeOption(pair.value);
                            } else if (event.key === " ") {
                              event.preventDefault();
                              event.stopPropagation();
                              removeOption(pair.value);
                            }
                          }}
                        >
                          <DecafIcon
                            name="x"
                            size={14}
                            className={resolvedTheme.chipRemoveIcon}
                          />
                        </div>
                      </div>
                    ) : null}
                  </div>
                ))
              ) : (
                <span
                  className={[
                    resolvedTheme.placeholder,
                    isDisabled ? resolvedTheme.placeholderDisabled : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                >
                  {placeholder
                    ? translate(placeholder)
                    : translate("common.select")}
                </span>
              )}
            </div>
            <div className={resolvedTheme.chevronWrap}>
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  combobox.toggleDropdown();
                }}
                className={resolvedTheme.chevronButton}
                aria-label={translate(
                  "component.multi_select.toggle_options"
                )}
                aria-expanded={combobox.isOpen}
              >
                <DecafIcon
                  name="chevron-down"
                  size={18}
                  className={chevronClasses}
                />
              </button>
            </div>
          </div>
          {combobox.isOpen ? (
            <div ref={combobox.panelRef} className={resolvedTheme.dropdown}>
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
                aria-multiselectable="true"
                aria-labelledby={`${field.inputId}-label`}
                tabIndex={0}
                onKeyDown={(event) => {
                  if (event.key === "Escape") combobox.handleEscape();
                }}
                className={resolvedTheme.dropdownInner}
              >
                {combobox.visibleOptions.map((option, index) => {
                  const isSelected = selectedOptions.includes(
                    option.value as string | number
                  );
                  return (
                    <div
                      key={`${index}-${String(option.value)}`}
                      role="option"
                      tabIndex={-1}
                      id={`${field.inputId}-option-${index}`}
                      aria-selected={isSelected}
                      onClick={() => handleSelect(option.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          handleSelect(option.value);
                        } else if (event.key === " ") {
                          event.preventDefault();
                          handleSelect(option.value);
                        } else if (event.key === "Escape") {
                          combobox.handleEscape();
                        }
                      }}
                      className={`${resolvedTheme.option} ${
                        isSelected
                          ? resolvedTheme.optionSelected
                          : resolvedTheme.optionUnselected
                      }`}
                    >
                      <span>{optionLabel(option.text)}</span>
                      {isSelected ? (
                        <span
                          className={resolvedTheme.optionCheck}
                          aria-hidden="true"
                        />
                      ) : null}
                    </div>
                  );
                })}
              </div>
              {combobox.visibleOptions.length === 0 ? (
                <div role="status" className={resolvedTheme.empty}>
                  {translate("component.select.no_results")}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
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
  );
}
