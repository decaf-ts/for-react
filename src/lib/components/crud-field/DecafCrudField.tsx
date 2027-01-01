/**
 * @module lib/components/crud-field
 * @description CRUD field adapter component module.
 * @summary Exposes {@link DecafCrudField}, a versatile dynamic field adapter that delegates
 * rendering to the production form elements by `type` and owns control resolution, value
 * synchronisation, the options pipeline, the crud-form field-options registry join and the
 * error/helper rendering.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { OrderDirection } from "@decaf-ts/core";
import type { Model } from "@decaf-ts/decorator-validation";
import {
  useRgxField,
  type IRgxFormFieldOptions,
} from "../../hooks/useRgxField.js";
import type {
  IRgxChangeEventDetail,
  IRgxInputEventDetail,
} from "../../engine/form-field-config.js";
import { RgxFormControl } from "../../engine/form-controls.js";
import { RgxCrudFieldHostContext } from "../../engine/form-context.js";
import { getModelAndRepository } from "../../engine/helpers.js";
import type { InputOption } from "../../engine/interfaces.js";
import type { KeyValue } from "../../engine/types.js";
import { getLocaleContextByKey } from "../../i18n/Loader.js";
import { useTranslate } from "../../services/RgxContext.js";
import { dataMapper, mergeTheme, stripHTML, type ThemeOverride } from "../../utils/helpers.js";
import { DecafFieldError } from "../form-elements/error-message/DecafFieldError.js";
import { DecafInputField } from "../form-elements/input-field/DecafInputField.js";
import { DecafPasswordField } from "../form-elements/password-field/DecafPasswordField.js";
import { DecafPin } from "../form-elements/pin/DecafPin.js";
import type { PinReasonPosition } from "../form-elements/pin/theme.js";
import { DecafRadio } from "../form-elements/radio/DecafRadio.js";
import type { RadioMode } from "../form-elements/radio/theme.js";
import { DecafSelect } from "../form-elements/select/DecafSelect.js";
import { DecafTextArea } from "../form-elements/text-area/DecafTextArea.js";
import { DecafCheckbox } from "../form-elements/checkbox/DecafCheckbox.js";
import { DecafMultiSelect } from "../form-elements/multi-select/DecafMultiSelect.js";
import { DecafFileInput } from "../form-elements/file-input/DecafFileInput.js";
import { DecafFileUpload } from "../file-upload/DecafFileUpload.js";
import { effectiveError, type IFormFieldBaseProps } from "../form-elements/form-field-props.js";
import type { SelectOption } from "../../hooks/useRgxSelectorField.js";
import type {
  CrudFormFieldOptions,
  RgxFieldOptionsStore,
} from "../crud-form/types.js";
import { crudFieldTheme, type ICrudFieldTheme } from "./theme.js";

const EMPTY_REGISTRY: Record<string, CrudFormFieldOptions> = Object.freeze({});
const DEFAULT_OPTIONS_MAPPER: KeyValue = Object.freeze({});

interface IResolvedOptionRow extends InputOption {
  checked: boolean;
  hidden: boolean;
  disabled: boolean;
}

/**
 * @description Public props accepted by {@link DecafCrudField}.
 * @summary Keeps the for-angular crud-field input names and defaults: every base field prop
 * plus the theme override, the options source and mapper, the registry reference, the
 * type-specific props of the dispatched elements and the visibility decision.
 * @interface DecafCrudFieldProps
 * @memberOf module:for-react
 */
export interface DecafCrudFieldProps extends IFormFieldBaseProps {
  /** @description Consumer theme override merged one level deep over {@link crudFieldTheme}. */
  theme?: ThemeOverride<ICrudFieldTheme>;
  /** @description Selectable options source for selector fields. */
  options?: CrudFormFieldOptions;
  /** @description Mapper applied to each option row; default `{}`. */
  optionsMapper?: KeyValue | ((option: KeyValue) => InputOption);
  /** @description Parent form group or control used when no explicit form group is supplied. */
  parentForm?: import("../../engine/form-controls.js").RgxFormParent | RgxFormControl;
  /** @description Registry store or record published by the hosting crud-form. */
  fieldOptionsRegistry?:
    | RgxFieldOptionsStore
    | Readonly<Record<string, CrudFormFieldOptions>>;
  /** @description Resolved visibility decision of the node; only `visibility.hidden` hides the field. */
  visibility?: { hidden?: boolean };
  /** @description Visual mode of the dispatched radio control; default `default`. */
  mode?: RadioMode;
  /** @description Renders the dispatched checkbox as a toggle switch; default `false`. */
  switcher?: boolean;
  /** @description Accepted file MIME types or extensions for file fields. */
  accept?: string | string[];
  /** @description Value format of the file fields; default `base64`. */
  valueType?: "base64" | "files";
  /** @description Maximum file size in megabytes; default `1`. */
  maxFileSize?: number;
  /** @description Number of pin boxes; default `4`. */
  length?: number;
  /** @description Whether filled pin boxes are masked; default `true`. */
  isCodeHidden?: boolean;
  /** @description Whether the pin accepts digits only; default `true`. */
  onlyNumbers?: boolean;
  /** @description Whether the pin enables the confirm flow; default `false`. */
  mustConfirmCode?: boolean;
  /** @description Translation key of the pin reason text. */
  reasonText?: string;
  /** @description Placement of the pin reason text; default `above`. */
  reasonPosition?: PinReasonPosition;
  /** @description Whether the pin shows the optional lock icon; default `false`. */
  showIcon?: boolean;
}

function isRegistryStore(
  registry: DecafCrudFieldProps["fieldOptionsRegistry"]
): registry is RgxFieldOptionsStore {
  return Boolean(
    registry &&
      typeof (registry as RgxFieldOptionsStore).subscribe === "function" &&
      typeof (registry as RgxFieldOptionsStore).getSnapshot === "function"
  );
}

/**
 * @description Dynamic CRUD form field adapter component.
 * @summary Dispatches by `type` to the R10/R11 form elements (`pin`, `password`, `textarea`,
 * `radio`, `select` / `multi-select`, `checkbox`, `file` / file-upload, else input field),
 * resolves the control from the form group, parent form or node session, runs the options
 * pipeline once per new source, joins the crud-form field-options registry, syncs child
 * events into the value and control and renders the error alongside the translated helper.
 * @param {DecafCrudFieldProps} props - Field binding, dispatch, options, theme and event props.
 * @returns {React.ReactElement} The rendered field wrapper.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafCrudField name="email" type="email" label="Email" formGroup={group} />
 * ```
 */
export function DecafCrudField(props: DecafCrudFieldProps): React.ReactElement {
  const {
    theme,
    name,
    path,
    type = "text",
    label,
    placeholder = "",
    className = "",
    operation = "create",
    disabled = false,
    required = false,
    multiple = false,
    minlength,
    maxlength,
    pattern,
    autocomplete,
    fill,
    helperText,
    error: errorProp,
    ariaDescribedBy,
    translatable = true,
    visibility,
    onInput,
    onChange,
    onBlur,
    onFocus,
    options,
    optionsMapper = DEFAULT_OPTIONS_MAPPER,
    fieldOptionsRegistry,
    mode = "default",
    switcher = false,
    accept,
    valueType = "base64",
    maxFileSize = 1,
    length = 4,
    isCodeHidden = true,
    onlyNumbers = true,
    mustConfirmCode = false,
    reasonText,
    reasonPosition = "above",
    showIcon = false,
    node,
    formGroup,
    formControl,
    startEmpty = true,
    for: forId,
    uid,
    ...rest
  } = props;
  void rest;
  const translate = useTranslate();
  const resolvedTheme = mergeTheme<ICrudFieldTheme>(crudFieldTheme, theme);
  const parentIsControl = props.parentForm instanceof RgxFormControl;
  const parentGroup = parentIsControl
    ? undefined
    : (props.parentForm as import("../../engine/form-controls.js").RgxFormParent | undefined);
  const field = useRgxField({
    ...(props as unknown as IRgxFormFieldOptions),
    formGroup:
      props.formGroup ??
      parentGroup ??
      props.node?.session?.formGroup,
    formControl:
      props.formControl ??
      (parentIsControl ? (props.parentForm as RgxFormControl) : undefined),
  });
  const hidden = visibility?.hidden === true;
  const normalizedType = String(type ?? "").toLowerCase();
  const isPin = normalizedType === "pin";
  const isPassword = normalizedType === "password";
  const isTextarea = normalizedType === "textarea";
  const isRadio = normalizedType === "radio";
  const isSelect = normalizedType === "select";
  const isCheckbox = normalizedType === "checkbox";
  const isFile = normalizedType === "file";

  const sessionRegistry = node?.session?.globals?.[
    "fieldOptionsRegistry"
  ] as DecafCrudFieldProps["fieldOptionsRegistry"];
  const registry = fieldOptionsRegistry ?? sessionRegistry;
  const registryIsStore = isRegistryStore(registry);
  const subscribeRegistry = useCallback(
    (listener: () => void) =>
      registryIsStore ? registry.subscribe(listener) : () => undefined,
    [registry, registryIsStore]
  );
  const getRegistrySnapshot = useCallback(
    () => (registryIsStore ? registry.getSnapshot() : (registry ?? EMPTY_REGISTRY)),
    [registry, registryIsStore]
  );
  const registryRecord = useSyncExternalStore(
    subscribeRegistry,
    getRegistrySnapshot,
    getRegistrySnapshot
  );
  const registryEntry = registryRecord?.[name ?? ""];
  const optionsSource: CrudFormFieldOptions | undefined =
    registryEntry ?? options;

  const sourceRef = useRef(optionsSource);
  sourceRef.current = optionsSource;
  const resolverCacheRef = useRef<{
    source: unknown;
    promise: Promise<{ rows: InputOption[]; repositoryDefault?: KeyValue } | undefined>;
  } | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const [resolvedOptions, setResolvedOptions] = useState<InputOption[] | undefined>(undefined);
  const [singleFileValue, setSingleFileValue] = useState<{ value: unknown } | undefined>(undefined);

  const resolveSourceRows = async (
    resolved: unknown
  ): Promise<{ rows: InputOption[]; repositoryDefault?: KeyValue } | undefined> => {
    let rows = resolved;
    let repositoryDefault: KeyValue | undefined;
    if (typeof rows === "function") {
      const modelName = (rows as { name?: string }).name ?? "";
      const props = modelName ? getModelAndRepository(modelName) : undefined;
      if (!props) return undefined;
      const orderBy =
        "updatedAt" in props.model
          ? "updatedAt"
          : "createdAt" in props.model
            ? "createdAt"
            : props.pk;
      rows = (await props.repository
        .select()
        .orderBy(orderBy as keyof Model, OrderDirection.DSC)
        .execute()) as unknown as InputOption[];
      repositoryDefault = { value: props.pk, text: props.pk };
    }
    if (!Array.isArray(rows)) return undefined;
    return { rows: rows as InputOption[], repositoryDefault };
  };

  const applyOptionsPipeline = (
    rows: InputOption[],
    repositoryDefault?: KeyValue
  ): { options: InputOption[]; clearEmptySelectValue: boolean } => {
    const declared = optionsMapper ?? {};
    const empty =
      declared === undefined ||
      (typeof declared !== "function" &&
        Object.keys(declared as KeyValue).length === 0);
    const mapper = empty && repositoryDefault ? repositoryDefault : declared;
    let mapped = rows;
    if (typeof mapper === "function") {
      mapped = mapped.map((option) =>
        (mapper as (option: KeyValue) => InputOption)(option as unknown as KeyValue)
      );
    } else if (mapper && Object.keys(mapper as KeyValue).length > 0) {
      mapped = dataMapper(
        mapped as unknown as KeyValue[],
        mapper as KeyValue
      ) as unknown as InputOption[];
    }
    const translated: IResolvedOptionRow[] = mapped.map((option) => {
      let text: unknown = option.text;
      if (translatable) {
        text = translate(
          typeof option.text === "string" && option.text.includes("options")
            ? option.text
            : getLocaleContextByKey(
                String(label ?? "")
                  .toLowerCase()
                  .replace("label", "options"),
                String(option.text ?? "")
              )
        );
      }
      const raw = typeof text === "string" ? text : String(text ?? "");
      return {
        value: option.value,
        text: String(stripHTML(raw)),
        checked: Boolean((option as IResolvedOptionRow).checked),
        hidden: Boolean((option as IResolvedOptionRow).hidden),
        disabled: Boolean(option.disabled),
      };
    });
    if (!isSelect) {
      return { options: translated, clearEmptySelectValue: false };
    }
    const clearEmptySelectValue = translated.length === 0 && !required;
    return {
      options:
        !required || (translated.length > 1 && startEmpty)
          ? [
              { value: "", text: "", disabled: required } as IResolvedOptionRow,
              ...translated,
            ]
          : translated,
      clearEmptySelectValue,
    };
  };

  const invokeResolver = (
    source: () => unknown
  ): Promise<{ rows: InputOption[]; repositoryDefault?: KeyValue } | undefined> => {
    const cached = resolverCacheRef.current;
    if (cached && cached.source === source) return cached.promise;
    let promise: Promise<{ rows: InputOption[]; repositoryDefault?: KeyValue } | undefined>;
    try {
      promise = Promise.resolve(source()).then((resolved) =>
        resolveSourceRows(resolved)
      );
    } catch {
      promise = Promise.resolve(undefined);
    }
    resolverCacheRef.current = { source, promise };
    return promise;
  };

  const toggleOptionsContainerHidden = (hide: boolean): void => {
    const container =
      rootRef.current?.closest?.(".dcf-grid-col") as HTMLElement | null;
    if (!container) return;
    container.classList.toggle("dcf-hidden", hide);
  };

  useEffect(() => {
    let cancelled = false;
    const currentSource = optionsSource;
    setResolvedOptions(undefined);
    toggleOptionsContainerHidden(typeof currentSource === "string");
    if (typeof currentSource === "string") {
      setResolvedOptions([]);
      return () => {
        cancelled = true;
      };
    }
    let pending:
      | Promise<
          { options: InputOption[]; clearEmptySelectValue: boolean } | undefined
        >
      | undefined;
    if (Array.isArray(currentSource)) {
      pending = Promise.resolve(applyOptionsPipeline(currentSource));
    } else if (typeof currentSource === "function") {
      pending = invokeResolver(
        currentSource as unknown as () => unknown
      ).then((rows) => {
        if (cancelled || sourceRef.current !== currentSource) return undefined;
        return rows
          ? applyOptionsPipeline(rows.rows, rows.repositoryDefault)
          : undefined;
      });
    }
    if (!pending) {
      return () => {
        cancelled = true;
      };
    }
    void pending
      .then((result) => {
        if (!result || cancelled || sourceRef.current !== currentSource) return;
        if (result.clearEmptySelectValue) {
          field.setValue("");
          const control = field.control;
          if (control && control.value !== "") control.setValue("");
        }
        setResolvedOptions(result.options);
      })
      // a rejected resolver keeps the fallback (static array when declared, otherwise none)
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [
    optionsSource,
    optionsMapper,
    label,
    translatable,
    required,
    startEmpty,
    isSelect,
    translate,
  ]);

  const effectiveOptions: InputOption[] | undefined = useMemo(() => {
    if (resolvedOptions) return resolvedOptions;
    if (Array.isArray(optionsSource)) return optionsSource;
    return Array.isArray(options) ? options : undefined;
  }, [resolvedOptions, optionsSource, options]);

  const displayValue = singleFileValue
    ? singleFileValue.value
    : field.value !== undefined
      ? field.value
      : props.value;

  useEffect(() => {
    if (!isCheckbox || !effectiveOptions?.length || Array.isArray(displayValue))
      return;
    const control = field.control;
    // The checkbox child effect runs first and may have auto-selected the
    // required CREATE option; never overwrite that array with the stale
    // pre-render empty selection.
    if (Array.isArray(control?.value) || Array.isArray(field.value)) return;
    const selected = effectiveOptions
      .filter((option) => (option as unknown as IResolvedOptionRow).checked)
      .map((option) => option.value);
    field.setValue(selected);
    if (control && !Array.isArray(control.value)) control.setValue(selected);
  }, [isCheckbox, effectiveOptions, displayValue, field]);

  const applyValue = (value: unknown): void => {
    setSingleFileValue(undefined);
    const control = field.control;
    if (control) {
      if (control.value !== value) {
        control.setValue(value);
        control.markAsDirty();
      }
    } else {
      field.setValue(value);
    }
  };

  const handleChildInput = (detail: IRgxInputEventDetail): void => {
    applyValue(detail.value);
    onInput?.(detail);
    node?.emit("inputEvent", detail);
  };

  const handleChildChange = (
    detail: IRgxChangeEventDetail | { value: (string | number)[] }
  ): void => {
    if (isFile && !multiple) {
      setSingleFileValue({ value: detail.value });
    } else {
      applyValue(detail.value);
    }
    onChange?.(detail as IRgxChangeEventDetail);
    node?.emit("changeEvent", detail);
  };

  const handleChildSelection = (values: (string | number)[]): void => {
    applyValue(values);
    const detail = { value: values };
    onChange?.(detail);
    node?.emit("changeEvent", detail);
  };

  const handleChildBlur = (event: Event): void => {
    field.control?.markAsTouched();
    onBlur?.(event);
    node?.emit("blurEvent", event);
  };

  const handleChildFocus = (event: Event): void => {
    onFocus?.(event);
    node?.emit("focusEvent", event);
  };

  const describedBy = helperText ? field.helperDomId : undefined;
  const resolvedReadonly = field.resolvedReadonly;
  const resolvedGroup = field.resolvedFormGroup ?? undefined;
  const resolvedControl = field.control;
  const selectorOptions = (effectiveOptions ?? []) as SelectOption[];
  const shared = {
    name,
    formGroup: resolvedGroup,
    formControl: resolvedControl,
    label,
    value: displayValue,
    readonly: resolvedReadonly,
    disabled,
    required: required ?? false,
    className,
    operation,
    ariaDescribedBy: describedBy,
  };
  const childEvents = {
    onInput: handleChildInput,
    onChange: handleChildChange,
    onBlur: handleChildBlur,
    onFocus: handleChildFocus,
  };

  let child: React.ReactElement;
  if (isPin) {
    child = (
      <DecafPin
        {...shared}
        fill={fill}
        length={length}
        isCodeHidden={isCodeHidden}
        onlyNumbers={onlyNumbers}
        mustConfirmCode={mustConfirmCode}
        reasonText={reasonText}
        reasonPosition={reasonPosition}
        showIcon={showIcon}
        {...childEvents}
      />
    );
  } else if (isPassword) {
    child = (
      <DecafPasswordField
        {...shared}
        placeholder={placeholder}
        minlength={minlength}
        maxlength={maxlength}
        {...childEvents}
      />
    );
  } else if (isTextarea) {
    child = (
      <DecafTextArea
        {...shared}
        placeholder={placeholder}
        minlength={minlength}
        maxlength={maxlength}
        {...childEvents}
      />
    );
  } else if (isRadio) {
    child = (
      <DecafRadio
        {...shared}
        options={selectorOptions}
        mode={mode}
        translatable={translatable}
        onChange={handleChildChange}
        onBlur={handleChildBlur}
        onFocus={handleChildFocus}
      />
    );
  } else if (isSelect) {
    child = multiple ? (
      <DecafMultiSelect
        {...shared}
        options={selectorOptions}
        translatable={translatable}
        placeholder={placeholder}
        onSelectionChange={handleChildSelection}
        onBlur={handleChildBlur}
        onFocus={handleChildFocus}
      />
    ) : (
      <DecafSelect
        {...shared}
        options={selectorOptions}
        translatable={translatable}
        placeholder={placeholder}
        onChange={handleChildChange}
        onBlur={handleChildBlur}
        onFocus={handleChildFocus}
      />
    );
  } else if (isFile) {
    child = multiple ? (
      <DecafFileUpload
        {...shared}
        multiple
        accept={accept ?? ["image/*"]}
        valueType={valueType}
        maxFileSize={maxFileSize}
        placeholder={placeholder}
        ariaDescribedBy={undefined}
        {...childEvents}
      />
    ) : (
      <DecafFileInput
        {...shared}
        accept={accept}
        valueType={valueType}
        maxFileSize={maxFileSize}
        placeholder={placeholder}
        {...childEvents}
      />
    );
  } else if (isCheckbox) {
    child = (
      <DecafCheckbox
        {...shared}
        options={selectorOptions}
        switcher={switcher}
        translatable={translatable}
        onChange={handleChildChange}
        onBlur={handleChildBlur}
        onFocus={handleChildFocus}
      />
    );
  } else {
    child = (
      <DecafInputField
        {...shared}
        type={type || "text"}
        placeholder={placeholder}
        minlength={minlength}
        maxlength={maxlength}
        pattern={pattern ?? ""}
        autocomplete={autocomplete}
        {...childEvents}
      />
    );
  }

  const isError = effectiveError(errorProp, field.error);
  const errorMessage = field.getErrors() || field.errorMessage || "";
  const host = useMemo(
    () => ({ inputId: () => field.inputId }),
    [field.inputId]
  );
  void path;
  void ariaDescribedBy;
  void forId;
  void uid;
  void formGroup;
  void formControl;

  return (
    <div
      ref={rootRef}
      className={[resolvedTheme.field, hidden ? "dcf-hidden" : ""]
        .filter(Boolean)
        .join(" ")
        .trim()}
      hidden={hidden || undefined}
      data-testid="field"
      data-name={name}
      data-type={type || "text"}
    >
      <RgxCrudFieldHostContext.Provider value={host}>
        {child}
        {isError ? (
          <DecafFieldError error={errorMessage} errorId={field.errorDomId} />
        ) : null}
        {helperText ? (
          <p className={resolvedTheme.helper} id={field.helperDomId}>
            {translate(helperText)}
          </p>
        ) : null}
      </RgxCrudFieldHostContext.Provider>
    </div>
  );
}
