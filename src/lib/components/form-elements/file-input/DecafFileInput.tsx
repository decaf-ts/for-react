/**
 * @module lib/components/form-elements/file-input
 * @description Standalone file upload input form element component.
 * @summary Exposes {@link DecafFileInput}, a single-file picker bound to the R03 field hook with
 * constraint validation (`resolveAcceptAttribute`/`validateFileConstraints`), base64 or
 * `FileList` serialization, the chosen-file preview row (thumbnail through `DecafImage`, name,
 * Remove), the read-only branch, focus moves on user choice/removal and one polite live region.
 */
import React, { useEffect, useRef, useState } from "react";
import { OperationKeys } from "@decaf-ts/db-decorators";
import { Logging } from "@decaf-ts/logging";
import { useRgxField } from "../../../hooks/useRgxField.js";
import { useTranslate } from "../../../services/RgxContext.js";
import {
  mergeTheme,
  resolveAcceptAttribute,
  validateFileConstraints,
  type ThemeOverride,
} from "../../../utils/helpers.js";
import { InputComponentErrors } from "../../../utils/constants.js";
import { DecafButton } from "../../button/DecafButton.js";
import { DecafIcon } from "../../icon/DecafIcon.js";
import { DecafImage } from "../../image/DecafImage.js";
import { DecafLabel } from "../label/DecafLabel.js";
import { DecafFieldError } from "../error-message/DecafFieldError.js";
import {
  effectiveError,
  resolveDescribedBy,
  type IFormFieldBaseProps,
} from "../form-field-props.js";
import type { IFileInputTheme } from "./theme.js";
import { fileInputTheme } from "./theme.js";

const log = Logging.for("for-react");

const DATA_IMAGE = /^data:image\/[a-z0-9.+-]+;base64,/i;

/**
 * @description Public props accepted by {@link DecafFileInput}.
 * @summary Mirrors the for-angular file-input inputs and defaults: every base field prop plus the
 * accept list, the serialization mode, the maximum file size in megabytes, the preview toggle
 * and the theme override.
 * @interface DecafFileInputProps
 * @memberOf module:for-react
 */
export interface DecafFileInputProps extends IFormFieldBaseProps {
  /** @description Consumer theme override merged one level deep over {@link fileInputTheme}. */
  theme?: ThemeOverride<IFileInputTheme>;
  /** @description Accepted MIME types or extensions; string or array. */
  accept?: string | string[];
  /** @description Serialization mode; `base64` (default) writes a data URL, `files` a `FileList`. */
  valueType?: "base64" | "files";
  /** @description Maximum allowed file size in megabytes; default `1`. */
  maxFileSize?: number;
  /** @description Replaces the native input with the preview row once a file is chosen; default `true`. */
  selectionPreview?: boolean;
}

/**
 * @description Reports whether a value means no file.
 * @summary `null`, `undefined`, `""`, an empty `FileList` and an empty array are empty.
 * @param {unknown} value - The value to inspect.
 * @return {boolean} `true` when the value carries no file.
 * @memberOf module:for-react
 */
function isEmptyFile(value: unknown): boolean {
  if (value === null || value === undefined || value === "") return true;
  const length = (value as { length?: unknown }).length;
  return typeof value === "object" && typeof length === "number" && length === 0;
}

/**
 * @description Decodes a URI segment, falling back to the input on malformed sequences.
 * @param {string} text - The encoded text.
 * @return {string} The decoded text or the original input.
 * @memberOf module:for-react
 */
function safeDecode(text: string): string {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

/**
 * @description Standalone file input component.
 * @summary Renders the read-only branch for READ/DELETE operations or `readonly`, otherwise the
 * shared label, the native file input (or the preview row while chosen with preview on),
 * the shared field error and the translated hint, plus one polite `role="status"` live region.
 * A chosen file is validated against `accept` and `maxFileSize`; failures mark the control dirty
 * first, record the mapped error and leave the previous value untouched. `base64` reads a data
 * URL through `FileReader`; `files` writes the native `FileList` to the control while value and
 * events carry the file name. A bound control is followed through its snapshot (value, disabled,
 * reset).
 * @param {DecafFileInputProps} props - Field binding, constraints, preview and event props.
 * @returns {React.ReactElement} The rendered file input.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafFileInput name="avatar" label="Avatar" accept="image/*" maxFileSize={2} />
 * ```
 */
export function DecafFileInput(
  props: DecafFileInputProps
): React.ReactElement {
  const {
    theme,
    accept,
    valueType = "base64",
    maxFileSize = 1,
    selectionPreview = true,
    className = "",
    label,
    required = false,
    disabled = false,
    readonly = false,
    operation = "create",
    multiple = false,
    name,
    hint,
    helperText,
    error,
    value,
    formControl,
    ariaDescribedBy,
    onValueChange,
    onListenEvent,
  } = props;
  const field = useRgxField(props);
  const translate = useTranslate();
  const resolvedTheme = mergeTheme<IFileInputTheme>(fileInputTheme, theme);
  const isError = effectiveError(error, field.error);
  const isDisabled = disabled || Boolean(field.control?.disabled);
  const readView =
    operation === OperationKeys.READ ||
    operation === OperationKeys.DELETE ||
    readonly;
  const maxFileSizeBytes = (maxFileSize ?? 1) * 1024 * 1024;
  const maxFileSizeMb = maxFileSize ?? 1;

  const externalValue = field.control
    ? field.control.value
    : value !== undefined
      ? value
      : field.value;
  const [current, setCurrent] = useState<unknown>(externalValue);
  const previousExternal = useRef<unknown>(externalValue);
  useEffect(() => {
    if (previousExternal.current !== externalValue) {
      previousExternal.current = externalValue;
      setCurrent(externalValue);
    }
  }, [externalValue]);

  const [picked, setPicked] = useState<
    { value: unknown; name: string } | undefined
  >(undefined);
  const [announcement, setAnnouncement] = useState("");
  const rootRef = useRef<HTMLDivElement | null>(null);
  const announceTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined
  );
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (announceTimer.current) clearTimeout(announceTimer.current);
    };
  }, []);

  const chosen =
    selectionPreview && !multiple && !isEmptyFile(current);
  const readFile =
    !isEmptyFile(current) &&
    (typeof current !== "string" || current.startsWith("data:"));
  const thumbnailSrc =
    typeof current === "string" && DATA_IMAGE.test(current)
      ? current
      : null;
  const previewName = ((): string | null => {
    if (picked && picked.value === current) return picked.name;
    if (typeof current === "string") {
      if (current.startsWith("data:")) return null;
      const last = current
        .split(/[?#]/)[0]
        .split("/")
        .filter(Boolean)
        .pop();
      return last ? safeDecode(last) : null;
    }
    const first =
      (current as ArrayLike<{ name?: string }> | undefined)?.[0] ??
      (current as { name?: string } | undefined);
    return first?.name ?? null;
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

  const acceptAttribute = resolveAcceptAttribute(accept);

  const announce = (
    key: string,
    params: Record<string, string>,
    focus: "remove" | "input"
  ): void => {
    if (announceTimer.current) clearTimeout(announceTimer.current);
    setAnnouncement("");
    announceTimer.current = setTimeout(() => {
      if (mountedRef.current) setAnnouncement(translate(key, params));
    }, 0);
    setTimeout(() => {
      if (!mountedRef.current) return;
      if (focus === "remove") {
        rootRef.current
          ?.querySelector<HTMLElement>("[data-file-input-remove] button")
          ?.focus();
      } else {
        rootRef.current
          ?.querySelector<HTMLInputElement>("input[type='file']")
          ?.focus();
      }
    }, 0);
  };

  const emitChange = (detail: {
    value: unknown;
    event: Event;
  }): void => {
    field.emitChange(detail);
    onListenEvent?.({
      name: "changeEvent",
      component: "DecafFileInput",
      ...detail,
    });
  };

  const clear = (event: Event): void => {
    setPicked(undefined);
    setCurrent(undefined);
    field.setValue(undefined);
    onValueChange?.(undefined);
    const control = field.control;
    control?.markAsDirty();
    control?.setValue(undefined);
    emitChange({ value: undefined, event });
  };

  const readAsDataURL = (file: File): Promise<string | undefined> =>
    new Promise((resolve) => {
      const reader = new FileReader();
      reader.onerror = () => {
        log
          .for(readAsDataURL)
          .error(reader.error?.message || "Failed to read file");
        resolve(undefined);
      };
      reader.onload = () => resolve(String(reader.result || ""));
      reader.readAsDataURL(file);
    });

  const handleChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ): Promise<void> => {
    const nativeEvent = event.nativeEvent;
    const files = event.currentTarget.files;
    const file = files?.[0];
    if (!file) {
      clear(nativeEvent);
      return;
    }
    const validation = validateFileConstraints(
      file,
      accept,
      maxFileSizeBytes
    );
    if (validation !== true) {
      const control = field.control;
      control?.markAsDirty();
      const argument =
        validation === InputComponentErrors.maxSize
          ? maxFileSizeMb
          : file.name.includes(".")
            ? file.name.split(".").pop()
            : file.name;
      control?.setErrors({
        [validation]: `component.file_upload.errors.${validation}|${argument}`,
      });
      return;
    }
    const rawValue =
      valueType === "base64"
        ? await readAsDataURL(file)
        : (files as FileList);
    if (!mountedRef.current) return;
    const emittedValue =
      valueType === "base64" ? (rawValue as string) : file.name;
    const control = field.control;
    const nextCurrent = control ? rawValue : emittedValue;
    setPicked({ value: nextCurrent, name: file.name });
    setCurrent(nextCurrent);
    field.setValue(emittedValue);
    onValueChange?.(emittedValue);
    control?.markAsDirty();
    control?.setValue(rawValue);
    emitChange({ value: emittedValue, event: nativeEvent });
    if (selectionPreview && !multiple) {
      announce(
        "component.file_input.chosen",
        { name: file.name },
        "remove"
      );
    }
  };

  const handleBlur = (event: React.FocusEvent<HTMLInputElement>): void => {
    field.control?.markAsTouched();
    field.emitBlur(event.nativeEvent);
    onListenEvent?.({
      name: "blurEvent",
      component: "DecafFileInput",
      event: event.nativeEvent,
    });
  };

  const removeFile = (
    event: React.MouseEvent<HTMLButtonElement | HTMLAnchorElement>
  ): void => {
    if (isDisabled) return;
    clear(event.nativeEvent);
    announce("component.file_input.removed", {}, "input");
  };

  const renderFileRow = (readOnly: boolean): React.ReactElement => {
    const fileName =
      previewName ?? translate("component.file_input.selected_file");
    return (
      <div
        role="group"
        data-file-input-preview="true"
        className={resolvedTheme.previewRow}
        aria-label={label ? translate(label) : undefined}
        aria-describedby={readOnly ? undefined : describedBy}
      >
        {thumbnailSrc ? (
          <DecafImage
            src={thumbnailSrc}
            alt=""
            className={resolvedTheme.previewThumb}
          />
        ) : (
          <DecafIcon
            name="ti-file-text"
            size={32}
            className={resolvedTheme.previewIcon}
          />
        )}
        <span className={resolvedTheme.previewName}>{fileName}</span>
        {!readOnly ? (
          <span
            data-file-input-remove="true"
            className={resolvedTheme.previewRemove}
          >
            <DecafButton
              fill="outline"
              color="light"
              size="small"
              className={resolvedTheme.previewRemoveButton}
              disabled={isDisabled}
              ariaLabel={translate("component.file_input.remove_named", {
                name: fileName,
              })}
              onClick={removeFile}
            >
              {translate("component.file_upload.buttons.remove")}
            </DecafButton>
          </span>
        ) : null}
      </div>
    );
  };

  if (readView) {
    return (
      <div className={resolvedTheme.readonlyGroup}>
        {label ? (
          <DecafLabel label={label} className={className} />
        ) : null}
        {readFile ? (
          renderFileRow(true)
        ) : (
          <div className={resolvedTheme.readonlyText}>
            <span>{current ? String(current) : "-"}</span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={resolvedTheme.group} ref={rootRef}>
      {label ? (
        <DecafLabel
          for={chosen ? undefined : field.inputId}
          label={label}
          required={required}
          className={className}
        />
      ) : null}
      <div className={resolvedTheme.inputWrap}>
        {chosen ? (
          renderFileRow(false)
        ) : (
          <input
            id={field.inputId}
            name={name}
            type="file"
            accept={acceptAttribute || undefined}
            multiple={multiple}
            disabled={isDisabled}
            aria-required={required ? "true" : undefined}
            aria-invalid={isError ? "true" : undefined}
            aria-describedby={describedBy}
            className={[
              resolvedTheme.input,
              isDisabled
                ? resolvedTheme.inputDisabled
                : resolvedTheme.inputDefault,
              className,
            ]
              .filter(Boolean)
              .join(" ")
              .trim()}
            onChange={handleChange}
            onBlur={handleBlur}
          />
        )}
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
      <div className="sr-only" role="status" aria-live="polite">
        {announcement}
      </div>
    </div>
  );
}
