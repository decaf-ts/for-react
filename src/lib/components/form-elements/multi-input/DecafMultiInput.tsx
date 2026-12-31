/**
 * @module lib/components/form-elements/multi-input
 * @description Standalone multiple text input form element component.
 * @summary Exposes {@link DecafMultiInput}, a repeatable single-value input list bound to the R03
 * field hook: each row is one input of the bound `type`, wrapped in an `IonReorderGroup` with
 * add, remove and drag/keyboard reorder affordances, a `maxItems` cap with counter message and a
 * read-only branch. The value contract stays flat: the clean payload (blank rows filtered,
 * numbers parsed when `type` is `number`) is written to value/onValueChange and the bound
 * control on every keystroke and structural mutation, while the internal editing rows keep the
 * trailing row being typed.
 */
import React, { useEffect, useMemo, useState } from "react";
import { OperationKeys } from "@decaf-ts/db-decorators";
import { IonReorder, IonReorderGroup } from "@ionic/react";
import type {
  IonReorderGroupCustomEvent,
  ReorderEndEventDetail,
} from "@ionic/core";
import { useRgxField } from "../../../hooks/useRgxField.js";
import { useTranslate } from "../../../services/RgxContext.js";
import { mergeTheme, type ThemeOverride } from "../../../utils/helpers.js";
import { DecafButton } from "../../button/DecafButton.js";
import { DecafIcon } from "../../icon/DecafIcon.js";
import { DecafLabel } from "../label/DecafLabel.js";
import { DecafFieldError } from "../error-message/DecafFieldError.js";
import {
  effectiveError,
  effectiveSuccess,
  resolveDescribedBy,
  type IFormFieldBaseProps,
} from "../form-field-props.js";
import type { IMultiInputTheme } from "./theme.js";
import { multiInputTheme } from "./theme.js";

/**
 * @description Public props accepted by {@link DecafMultiInput}.
 * @summary Mirrors the for-angular multi-input inputs and defaults: every base field prop plus
 * the row cap, the reorder toggle, the described-by ids and the theme override. `name` defaults
 * to `"MultiInputComponent"`, `locale` to `"component.multi_input"` and `type` to `"text"`.
 * @interface DecafMultiInputProps
 * @memberOf module:for-react
 */
export interface DecafMultiInputProps extends IFormFieldBaseProps {
  /** @description Consumer theme override merged one level deep over {@link multiInputTheme}. */
  theme?: ThemeOverride<IMultiInputTheme>;
  /** @description Maximum number of rows; the add button hides at the limit. */
  maxItems?: number;
  /** @description Whether rows can be reordered; default `true`. */
  ordenable?: boolean;
}

/**
 * @description Drops blank entries from a raw row list.
 * @param {string[]} rows - The raw rows to filter.
 * @return {string[]} The non-blank rows in order.
 * @memberOf module:for-react
 */
function cleanRows(rows: string[]): string[] {
  return rows.filter(
    (row) => row !== null && row !== undefined && String(row).trim() !== ""
  );
}

/**
 * @description Normalizes an external value into the editing surface shape.
 * @param {unknown} value - The external value bound to the field.
 * @return {string[]} The row list mirroring the value.
 * @memberOf module:for-react
 */
function toItems(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.length ? value.map((entry) => String(entry)) : [""];
  }
  if (value !== undefined && value !== null && value !== "") {
    return [String(value)];
  }
  return [""];
}

/**
 * @description Standalone repeatable text input component.
 * @summary Renders the read-only branch for READ/DELETE operations or `readonly`, otherwise the
 * shared label, the `IonReorderGroup` list with one borderless input per row plus remove and
 * drag/keyboard reorder handles, the max-items message, the add button, the shared field error
 * and the translated hint. The clean payload is written to value/onValueChange and the bound
 * control on every keystroke and structural mutation; typing emits `onInput` with the raw row
 * and add/remove/reorder/blur emit `onChange` with the payload. Enter is prevented from
 * submitting an enclosing form.
 * @param {DecafMultiInputProps} props - Field binding, rows cap, layout and event props.
 * @returns {React.ReactElement} The rendered multi-input.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafMultiInput name="tags" label="Tags" maxItems={5} />
 * ```
 */
export function DecafMultiInput(
  props: DecafMultiInputProps
): React.ReactElement {
  const {
    theme,
    maxItems,
    ordenable = true,
    className = "",
    label,
    placeholder = "",
    required = false,
    disabled = false,
    readonly = false,
    operation = "create",
    type = "text",
    name = "MultiInputComponent",
    locale = "component.multi_input",
    maxlength,
    pattern,
    autocomplete = "off",
    inputmode = "text",
    spellcheck = false,
    hint,
    helperText,
    error,
    success,
    value,
    formControl,
    ariaDescribedBy,
    onValueChange,
    onListenEvent,
  } = props;
  const field = useRgxField({
    ...props,
    name,
    type,
  });
  const translate = useTranslate();
  const resolvedTheme = mergeTheme<IMultiInputTheme>(multiInputTheme, theme);
  const isError = effectiveError(error, field.error);
  const isSuccess = effectiveSuccess(success, field.success);
  const isDisabled = disabled || Boolean(field.control?.disabled);
  const isReadonlyBranch =
    operation === OperationKeys.READ ||
    operation === OperationKeys.DELETE ||
    readonly;
  const [rows, setRows] = useState<string[]>([""]);

  const incoming = useMemo<unknown>(
    () =>
      field.control
        ? field.control.value
        : value !== undefined
          ? value
          : field.value,
    [field.control, value, field.value]
  );

  useEffect(() => {
    const nextItems = toItems(incoming);
    setRows((current) =>
      JSON.stringify(cleanRows(current)) !==
      JSON.stringify(cleanRows(nextItems))
        ? nextItems
        : current
    );
  }, [incoming]);

  const payload = (): (string | number)[] =>
    cleanRows(rows).map((row) => (type === "number" ? Number(row) : row));

  const readValues: unknown[] = (() => {
    const source = field.control
      ? field.control.value
      : value !== undefined
        ? value
        : field.value;
    if (Array.isArray(source)) return source;
    return source !== undefined && source !== null && source !== ""
      ? [source]
      : [];
  })();

  const describedBy = resolveDescribedBy({
    callerIds: ariaDescribedBy,
    errorId: field.errorDomId,
    helperId: field.helperDomId,
    error: isError,
    inCrudField: field.inCrudField,
    hasControl: Boolean(formControl),
    hasHelper: Boolean(hint || helperText),
  });

  const rowStateClasses = isDisabled
    ? resolvedTheme.rowStates.disabled
    : isError
      ? resolvedTheme.rowStates.error
      : isSuccess
        ? resolvedTheme.rowStates.success
        : resolvedTheme.rowStates.default;

  const canAdd = !isDisabled && (!maxItems || rows.length < maxItems);
  const canRemove = !isDisabled && rows.length > 1;

  const rowAriaLabel = (index: number): string =>
    label
      ? `${translate(label)} ${index + 1}`
      : translate(`${locale}.row_label`, { "0": index + 1 });

  const emitListen = (
    eventName: string,
    detail: Record<string, unknown> = {}
  ): void => {
    onListenEvent?.({
      name: eventName,
      component: "DecafMultiInput",
      ...detail,
    });
  };

  const commitPayload = (nextRows: string[]): (string | number)[] => {
    const nextPayload = cleanRows(nextRows).map((row) =>
      type === "number" ? Number(row) : row
    );
    field.setValue(nextPayload);
    onValueChange?.(nextPayload);
    const control = field.control;
    control?.setValue(nextPayload);
    control?.markAsDirty();
    return nextPayload;
  };

  const emitChange = (nextPayload: (string | number)[]): void => {
    field.emitChange({ value: nextPayload });
    emitListen("changeEvent", { value: nextPayload });
  };

  const handleRowInput = (
    index: number,
    event: React.ChangeEvent<HTMLInputElement>
  ): void => {
    if (isDisabled) return;
    const raw = event.currentTarget.value;
    const next = [...rows];
    next[index] = raw;
    setRows(next);
    commitPayload(next);
    const detail = { value: raw, event: event.nativeEvent };
    field.emitInput(detail);
    emitListen("inputEvent", detail);
  };

  const handleRowBlur = (event: React.FocusEvent<HTMLInputElement>): void => {
    emitChange(payload());
    field.emitBlur(event.nativeEvent);
    emitListen("blurEvent", { event: event.nativeEvent });
  };

  const handleAddRow = (): void => {
    if (!canAdd) return;
    const next = [...rows, ""];
    setRows(next);
    emitChange(commitPayload(next));
  };

  const handleRemoveRow = (index: number): void => {
    if (isDisabled) return;
    const filtered = rows.filter((_, rowIndex) => rowIndex !== index);
    const next = filtered.length ? filtered : [""];
    setRows(next);
    emitChange(commitPayload(next));
  };

  const applyReorder = (from: number, to: number): (string | number)[] => {
    const next = [...rows];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    setRows(next);
    return commitPayload(next);
  };

  const handleReorderRows = (
    event: IonReorderGroupCustomEvent<ReorderEndEventDetail>
  ): void => {
    const { from, to, complete } = event.detail;
    if (from !== to) emitChange(applyReorder(from, to));
    complete(false);
  };

  const handleKeyReorder = (
    event: React.KeyboardEvent<HTMLElement>,
    index: number,
    direction: -1 | 1
  ): void => {
    event.preventDefault();
    const target = index + direction;
    if (target < 0 || target >= rows.length) return;
    const group = (
      event.currentTarget as HTMLElement
    ).closest("ion-reorder-group");
    emitChange(applyReorder(index, target));
    setTimeout(() => {
      const handles = group?.querySelectorAll<HTMLButtonElement>(
        "[data-multi-input-handle] button"
      );
      handles?.[target]?.focus();
    }, 0);
  };

  if (isReadonlyBranch) {
    return (
      <div className={`${resolvedTheme.readonlyGroup} dcf-multi-input-component`.trim()}>
        {label ? (
          <DecafLabel
            for={field.inputId}
            label={label}
            className={className}
          />
        ) : null}
        {readValues.length === 0 ? (
          <div className={resolvedTheme.readonlyText}>
            <span>-</span>
          </div>
        ) : (
          readValues.map((entry, index) => (
            <div key={index} className={resolvedTheme.readonlyText}>
              <span>{String(entry)}</span>
            </div>
          ))
        )}
      </div>
    );
  }

  return (
    <div className={resolvedTheme.component}>
      {label ? (
        <DecafLabel
          for={field.inputId}
          label={label}
          required={required}
          className={className}
        />
      ) : null}
      <div className={resolvedTheme.rowsList}>
        <IonReorderGroup
          className={resolvedTheme.reorderGroup}
          disabled={!ordenable || isDisabled}
          onIonReorderEnd={handleReorderRows}
        >
          {rows.map((row, index) => (
            <div
              key={index}
              className={`${resolvedTheme.row} ${rowStateClasses}`}
            >
              <input
                className={resolvedTheme.rowInput}
                type={type}
                id={index === 0 ? field.inputId : undefined}
                value={row}
                placeholder={placeholder ? translate(placeholder) : ""}
                maxLength={maxlength ?? undefined}
                pattern={pattern ?? ""}
                autoComplete={autocomplete}
                inputMode={
                  inputmode as React.HTMLAttributes<HTMLInputElement>["inputMode"]
                }
                spellCheck={spellcheck}
                disabled={isDisabled}
                aria-label={rowAriaLabel(index)}
                aria-required={
                  index === 0 && required ? "true" : undefined
                }
                aria-invalid={isError ? "true" : undefined}
                aria-describedby={describedBy}
                onChange={(event) => handleRowInput(index, event)}
                onBlur={handleRowBlur}
                onKeyDown={(event) => {
                  if (event.key === "Enter") event.preventDefault();
                }}
              />
              {canRemove ? (
                <DecafIcon
                  name="ti-trash"
                  button
                  size={16}
                  className={resolvedTheme.removeButton}
                  ariaLabel={translate(`${locale}.remove`)}
                  onClick={() => handleRemoveRow(index)}
                />
              ) : null}
              {ordenable && !isDisabled ? (
                <IonReorder className={resolvedTheme.dragHandle}>
                  <span
                    data-multi-input-handle="true"
                    onKeyDown={(event) => {
                      if (event.key === "ArrowUp") {
                        handleKeyReorder(event, index, -1);
                      } else if (event.key === "ArrowDown") {
                        handleKeyReorder(event, index, 1);
                      }
                    }}
                  >
                    <DecafIcon
                      name="switch-vertical"
                      button
                      size={16}
                      disabled={rows.length < 2}
                      className={resolvedTheme.dragHandleButton}
                      ariaLabel={translate(`${locale}.reorder`)}
                    />
                  </span>
                </IonReorder>
              ) : null}
            </div>
          ))}
        </IonReorderGroup>
      </div>
      {maxItems ? (
        <div className={resolvedTheme.maxMessageContainer}>
          <span
            className={[
              resolvedTheme.maxMessageText,
              rows.length !== maxItems
                ? resolvedTheme.maxMessage.pending
                : resolvedTheme.maxMessage.reached,
            ].join(" ")}
          >
            {translate(
              `${locale}.${
                rows.length !== maxItems
                  ? "max_items"
                  : "max_items_reached"
              }`,
              { "0": maxItems }
            )}
          </span>
        </div>
      ) : null}
      {canAdd ? (
        <div className={resolvedTheme.buttonsRow}>
          <DecafButton
            size="small"
            fill="light"
            color="primary"
            className={resolvedTheme.addButton}
            aria-label={translate(`${locale}.add`)}
            onClick={handleAddRow}
          >
            <DecafIcon name="ti-code-plus" />
            {translate(
              readValues.length ? `${locale}.add` : `${locale}.add_first`
            )}
          </DecafButton>
        </div>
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
  );
}
