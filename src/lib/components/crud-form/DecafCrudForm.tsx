/**
 * @module lib/components/crud-form
 * @description Dynamic CRUD form container component.
 * @summary Exposes {@link DecafCrudForm}, which coordinates reactive form group binding,
 * nested layout rendering through {@link DecafLayout}, validation before submission,
 * `submitEvent` emission, the handler-controlled disabled registry and the subscribable
 * field-options store published in the render session globals.
 */
import React, {
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { OperationKeys, type CrudOperations } from "@decaf-ts/db-decorators";
import type { Model } from "@decaf-ts/decorator-validation";
import type { UIFunctionLike } from "@decaf-ts/ui-decorators";
import { useRgxForm } from "../../hooks/useRgxForm.js";
import { ComponentEventNames } from "../../engine/constants.js";
import type { RgxFormParent } from "../../engine/form-controls.js";
import type { ICrudFormEvent, IRgxNode } from "../../engine/interfaces.js";
import type { KeyValue } from "../../engine/types.js";
import type { RgxFormControl } from "../../engine/form-controls.js";
import { useTranslate } from "../../services/RgxContext.js";
import { FORM_LAYOUT_GRID_GAPS } from "../../utils/constants.js";
import {
  mergeTheme,
  resolveFormLayoutGap,
  type FormLayoutGap,
  type ThemeOverride,
} from "../../utils/helpers.js";
import type { ElementColor, ElementFill } from "../../shared/types.js";
import type { ButtonExpand } from "../button/theme.js";
import { DecafButton } from "../button/DecafButton.js";
import type { CardSize } from "../card/theme.js";
import { DecafCard } from "../card/DecafCard.js";
import { DecafContainer } from "../container/DecafContainer.js";
import { DecafIcon } from "../icon/DecafIcon.js";
import { resolveModelProps } from "../crud-form/model-props.js";
import { DecafLayout } from "../layout/DecafLayout.js";
import type { IFormFieldBaseProps } from "../form-elements/form-field-props.js";
import { createRgxFieldOptionsStore } from "./field-options-store.js";
import type {
  CrudFormFieldOptions,
  ICrudFormButtons,
  RgxFieldOptionsStore,
} from "./types.js";
import {
  crudFormTheme,
  CrudFormComponentClass,
  type ICrudFormTheme,
} from "./theme.js";

type CrudFormDisabledAction = "submit" | "secondary";

/**
 * @description Imperative handle exposed by {@link DecafCrudForm} through its React 19 `ref`.
 * @summary Lets a model handler gate the submit/secondary buttons and write or reset
 * per-field options without re-materializing the rendered tree.
 * @interface DecafCrudFormHandle
 * @memberOf module:for-react
 */
export interface DecafCrudFormHandle {
  /** @description Writes or releases (`undefined`) the runtime disabled state of one action. */
  setDisabled(action: CrudFormDisabledAction, disabled: boolean | undefined): void;
  /** @description Releases every runtime disabled action. */
  resetDisabled(): void;
  /** @description Writes the options entry of one field name. */
  setFieldOption(name: string, options: CrudFormFieldOptions): void;
  /** @description Clears every field-options entry. */
  resetFieldOptions(): void;
  /** @description Returns the current runtime disabled state of one action. */
  getDisabled(action: CrudFormDisabledAction): boolean | undefined;
}

/**
 * @description Public props accepted by {@link DecafCrudForm}.
 * @summary Keeps the for-angular crud-form input names, defaults and unions while replacing
 * the Angular outputs with callbacks and `node.emit`, and adds the options-handling and
 * registry props of the React surface.
 * @interface DecafCrudFormProps
 * @memberOf module:for-react
 */
export interface DecafCrudFormProps
  extends Omit<IFormFieldBaseProps, "helperText"> {
  /** @description Consumer theme override merged one level deep over {@link crudFormTheme}. */
  theme?: ThemeOverride<ICrudFormTheme>;
  /** @description Node handle of the rendered engine node. */
  node?: IRgxNode;
  /** @description Parent form group used when no explicit group or session group exists. */
  parentForm?: RgxFormParent | RgxFormControl;
  /** @description Primary key of the record bound to the read/delete branches. */
  modelId?: string | number;
  /** @description Template-mounted content rendered when no engine node is supplied. */
  children?: React.ReactNode;
  /** @description Submit action identifier overriding the submit label and event name. */
  action?: string;
  /** @description Event-name to handler map dispatched in the submit payload. */
  handlers?: Record<string, UIFunctionLike>;
  /** @description Handler-writable field-options registry keyed by field name; published in the render session globals when it changes. */
  fieldOptions?: Record<string, CrudFormFieldOptions>;
  /** @description Configuration of the submit, clear, delete and secondary buttons. */
  buttons?: ICrudFormButtons;
  /** @description Shows the clear/back button on its own; default follows `buttons.clear`. */
  showCancelButton?: boolean;
  /** @description Static helper text or function of the bound model rendered under the form. */
  helperText?: string | ((model?: Model) => string);
  /** @description Layout gap preset; default `medium`. */
  gap?: FormLayoutGap;
  /** @description Flex row mode of the layout; default `false`. */
  flexMode?: boolean;
  /** @description Card size wrapping the form; default `blank`. */
  card?: CardSize;
  /** @description Wraps the card in a fullscreen container; default `false`. */
  fullscreen?: boolean;
  /** @description Native form target; default `_self`. */
  target?: string;
  /** @description Whether the form renders as a child inside a modal dialog. */
  isModalChild?: boolean;
  /** @description Matches layout column heights; default `false`. */
  match?: boolean;
  /** @description Renders layout rows bordered; default `false`. */
  borders?: boolean;
  /** @description Declared layout rows. */
  rows?: number | Array<string | KeyValue>;
  /** @description Declared layout columns. */
  cols?: boolean | number | string[];
  /** @description Layout breakpoint; default `medium`. */
  breakpoint?: string;
  /** @description Renders hidden children visually hidden instead of omitting them. */
  includeHidden?: boolean;
  /** @description React 19 ref exposing {@link DecafCrudFormHandle}. */
  ref?: React.Ref<DecafCrudFormHandle>;
  /** @description Receives the submitted CRUD form event. */
  onSubmit?: (event: ICrudFormEvent) => void;
  /** @description Emits when a submission attempt fails validation. */
  onSubmitInvalid?: () => void;
}

interface IButtonContentOptions {
  icon?: string;
  iconEnd?: boolean;
  text: string;
}

function renderButtonContent({
  icon,
  iconEnd,
  text,
}: IButtonContentOptions): React.ReactNode {
  return (
    <>
      {icon && !iconEnd ? <DecafIcon name={icon} /> : null}
      {text}
      {icon && iconEnd ? <DecafIcon name={icon} /> : null}
    </>
  );
}

/**
 * @description Dynamic CRUD form container component.
 * @summary Renders the CREATE/UPDATE form branch and the READ/DELETE section branch inside
 * one card (wrapped in a fullscreen container when requested), resolves the submit, clear,
 * delete and secondary button labels and defaults, validates and emits submit events through
 * {@link useRgxForm}, enforces the runtime disabled registry, publishes the field-options
 * store in the session globals and forwards layout props to {@link DecafLayout}.
 * @param {DecafCrudFormProps} props - Form binding, layout, buttons, handlers, theme and event props.
 * @returns {React.ReactElement} The rendered CRUD form.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafCrudForm
 *   formGroup={group}
 *   operation="create"
 *   buttons={{ submit: { label: "Save" } }}
 *   onSubmit={(event) => console.log(event.data)}
 * />
 * ```
 */
export function DecafCrudForm(
  props: DecafCrudFormProps
): React.ReactElement {
  const {
    theme,
    className = "",
    uid,
    locale = "component.crud_form",
    formGroup,
    parentForm,
    node,
    model,
    modelId,
    operation = "create",
    multiple = false,
    children,
    action,
    handlers: handlersProp,
    fieldOptions,
    buttons,
    showCancelButton,
    helperText,
    gap,
    flexMode,
    card = "blank",
    fullscreen = false,
    target = "_self",
    isModalChild = false,
    match = false,
    borders = false,
    rows,
    cols,
    breakpoint,
    includeHidden = false,
    ref,
    onSubmit,
    onSubmitInvalid,
  } = props;
  const translate = useTranslate();
  const reactUid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const resolvedUid = uid ?? reactUid;
  const resolvedTheme = mergeTheme<ICrudFormTheme>(crudFormTheme, theme);
  const resolvedFormGroup = (formGroup ??
    parentForm ??
    node?.session?.formGroup) as RgxFormParent | undefined;
  const formHandlers = handlersProp ?? {};

  const registryRef = useRef<Partial<Record<CrudFormDisabledAction, boolean>>>({});
  const [disabledRegistry, setDisabledRegistry] = useState<
    Partial<Record<CrudFormDisabledAction, boolean>>
  >({});
  const updateRegistry = (
    next: Partial<Record<CrudFormDisabledAction, boolean>>
  ): void => {
    registryRef.current = next;
    setDisabledRegistry(next);
  };
  const operationRef = useRef(operation);
  useEffect(() => {
    if (operationRef.current === operation) return;
    operationRef.current = operation;
    updateRegistry({});
  }, [operation]);

  const storeRef = useRef<RgxFieldOptionsStore | null>(null);
  if (!storeRef.current) {
    storeRef.current = createRgxFieldOptionsStore(fieldOptions ?? {});
  }
  const fieldOptionsStore = storeRef.current;
  useEffect(() => {
    const session = node?.session;
    if (!session) return;
    const globals = (session.globals ??= {});
    globals["fieldOptionsRegistry"] = fieldOptionsStore;
  }, [node, fieldOptionsStore]);
  useEffect(() => {
    if (!fieldOptions) return;
    const current = fieldOptionsStore.getSnapshot();
    const keys = Object.keys(fieldOptions);
    if (
      keys.length === Object.keys(current).length &&
      keys.every((key) => current[key] === fieldOptions[key])
    ) {
      return;
    }
    fieldOptionsStore.replace(fieldOptions);
  }, [fieldOptions, fieldOptionsStore]);

  const form = useRgxForm({
    node,
    formGroup: resolvedFormGroup,
    model: model as Model | undefined,
    modelId,
    operation,
    multiple,
    handlers: formHandlers,
    componentName: "DecafCrudFormComponent",
    isModalChild,
    onSubmit,
  });
  const isFormOperation = form.isFormOperation;

  const emitSubmitEvent = (
    data: unknown,
    eventName: string,
    role?: CrudOperations
  ): void => {
    const name = eventName || action || ComponentEventNames.SUBMIT;
    const handler = formHandlers[name] || undefined;
    const resolvedRole = (role || operation || OperationKeys.CREATE) as CrudOperations;
    const payload = {
      data,
      component: "DecafCrudFormComponent",
      name,
      role: resolvedRole,
      handler,
      handlers: formHandlers,
      ...(operation !== OperationKeys.CREATE ? { modelId } : {}),
    } as ICrudFormEvent;
    node?.emit("submitEvent", payload);
    onSubmit?.(payload);
  };

  const submitDisabled = disabledRegistry.submit ?? false;

  const submit = async (
    event?: React.FormEvent<HTMLFormElement>
  ): Promise<boolean | void> => {
    if (event) {
      event.preventDefault();
      (
        event.nativeEvent as Event & { stopImmediatePropagation?: () => void }
      ).stopImmediatePropagation?.();
    }
    if (submitDisabled) return;
    const handlerKeys = Object.keys(formHandlers);
    const resolvedEventName =
      action ||
      (handlerKeys.includes("login")
        ? "login"
        : handlerKeys.length === 1
          ? handlerKeys[0]
          : ComponentEventNames.SUBMIT);
    const result = await form.submit(
      event?.nativeEvent,
      resolvedEventName,
      "DecafCrudFormComponent"
    );
    updateRegistry({});
    if (result === false) {
      onSubmitInvalid?.();
      node?.emit("submitInvalidEvent", undefined);
      return false;
    }
    return result;
  };

  const handleDelete = (): void => {
    emitSubmitEvent(model, ComponentEventNames.SUBMIT, OperationKeys.DELETE);
  };

  const handleSecondary = (): void => {
    emitSubmitEvent(
      model,
      buttons?.secondary?.event || "secondary",
      undefined
    );
  };

  useImperativeHandle(
    ref,
    () => ({
      setDisabled(actionKey, disabled) {
        updateRegistry({ ...registryRef.current, [actionKey]: disabled });
      },
      resetDisabled() {
        updateRegistry({});
      },
      setFieldOption(name, options) {
        fieldOptionsStore.set(name, options);
      },
      resetFieldOptions() {
        fieldOptionsStore.reset();
      },
      getDisabled(actionKey) {
        return registryRef.current[actionKey];
      },
    }),
    [fieldOptionsStore]
  );

  const submitLabel = ((): string => {
    if (action) return action;
    const keys = Object.keys(formHandlers);
    if (keys.includes("login")) return "login";
    if (buttons?.submit?.label) {
      const label = buttons.submit.label;
      if (locale && label.startsWith(`${locale}.`)) {
        return label.slice(locale.length + 1);
      }
      return label;
    }
    return operation ? operation.toLowerCase() : "submit";
  })();
  const submitKey = `${locale}.${submitLabel}`;
  const translatedSubmitLabel = translate(submitKey);
  const submitDisplay =
    action || translatedSubmitLabel === submitKey
      ? submitLabel
      : translatedSubmitLabel;

  const clearSetting = buttons?.clear;
  const showClear =
    showCancelButton || clearSetting
      ? true
      : showCancelButton === undefined && clearSetting === undefined;
  const clearButtonLabel =
    typeof clearSetting === "object" &&
    clearSetting !== null &&
    clearSetting.text
      ? clearSetting.text
      : "common.back";
  const clearIcon =
    typeof clearSetting === "object" && clearSetting !== null
      ? clearSetting.icon
      : undefined;
  const clearIconEnd =
    typeof clearSetting === "object" &&
    clearSetting !== null &&
    clearSetting.iconSlot === "end";
  const clearColor: ElementColor =
    typeof clearSetting === "object" &&
    clearSetting !== null &&
    clearSetting.color
      ? clearSetting.color
      : "default";
  const clearFill: ElementFill =
    typeof clearSetting === "object" &&
    clearSetting !== null &&
    clearSetting.fill
      ? clearSetting.fill
      : "clear";
  const clearExpand: ButtonExpand =
    typeof clearSetting === "object" &&
    clearSetting !== null &&
    clearSetting.expand
      ? clearSetting.expand
      : "default";

  const submitColor: ElementColor = buttons?.submit?.color ?? "primary";
  const submitFill: ElementFill = buttons?.submit?.fill ?? "solid";
  const submitExpand: ButtonExpand =
    buttons?.submit?.expand ?? (action ? "block" : "default");

  const deleteButtonLabel = buttons?.delete?.text ?? "common.delete";
  const deleteIcon = buttons?.delete?.icon ?? "trash";
  const deleteIconEnd = buttons?.delete?.iconSlot === "end";
  const deleteColor: ElementColor = buttons?.delete?.color ?? "danger";
  const deleteFill: ElementFill = buttons?.delete?.fill ?? "solid";
  const deleteExpand: ButtonExpand = buttons?.delete?.expand ?? "default";

  const secondary = buttons?.secondary;
  const showSecondary = Boolean(secondary);
  const secondaryLabel = secondary?.text ?? secondary?.event ?? "secondary";
  const secondaryColor: ElementColor = secondary?.color ?? "primary";
  const secondaryFill: ElementFill = secondary?.fill ?? "solid";
  const secondaryExpand: ButtonExpand = secondary?.expand ?? "default";
  const secondaryIcon = secondary?.icon;
  const secondaryIconEnd = secondary?.iconSlot === "end";
  const secondaryDisabled = ((): boolean => {
    const runtime = disabledRegistry.secondary;
    if (runtime !== undefined) return runtime;
    const configured = secondary?.disabled;
    if (configured === undefined) return false;
    if (typeof configured === "function") {
      return configured({
        model: model as Model | undefined,
        operation: (operation || undefined) as CrudOperations | undefined,
        formGroup: isFormOperation ? resolvedFormGroup : undefined,
      });
    }
    return configured;
  })();

  const modelProps = resolveModelProps(props as unknown as KeyValue);
  const resolvedGap = resolveFormLayoutGap(gap ?? modelProps?.["gap"]);
  const layoutGridGap = FORM_LAYOUT_GRID_GAPS[resolvedGap];
  const layoutRowGap = resolvedTheme.layoutRowGap[resolvedGap];
  const resolvedFlexMode = Boolean(
    flexMode ?? modelProps?.["flexMode"] ?? false
  );
  const resolvedHelperText =
    typeof helperText === "function"
      ? helperText(model as Model | undefined)
      : helperText;

  const renderLayout = () => (
    <DecafLayout
      className={`${resolvedTheme.layoutGrid} ${layoutRowGap}`.trim()}
      node={node}
      gap={layoutGridGap}
      flexMode={Boolean(resolvedFlexMode)}
      match={match}
      borders={borders}
      rows={rows}
      cols={cols}
      breakpoint={breakpoint}
      operation={operation}
      includeHidden={includeHidden}
    >
      {!node ? children : undefined}
    </DecafLayout>
  );

  const clearButton = showClear ? (
    <DecafButton
      color={clearColor}
      fill={clearFill}
      expand={clearExpand}
      type="button"
      onClick={() => form.handleReset()}
    >
      {renderButtonContent({
        icon: clearIcon,
        iconEnd: clearIconEnd,
        text: translate(clearButtonLabel),
      })}
    </DecafButton>
  ) : null;

  const deleteButton =
    operation === OperationKeys.DELETE && Boolean(modelId) ? (
      <DecafButton
        color={deleteColor}
        fill={deleteFill}
        expand={deleteExpand}
        type="button"
        onClick={handleDelete}
      >
        {renderButtonContent({
          icon: deleteIcon,
          iconEnd: deleteIconEnd,
          text: translate(deleteButtonLabel),
        })}
      </DecafButton>
    ) : null;

  const secondaryButton = showSecondary ? (
    <DecafButton
      type="button"
      color={secondaryColor}
      fill={secondaryFill}
      expand={secondaryExpand}
      disabled={secondaryDisabled}
      onClick={handleSecondary}
    >
      {renderButtonContent({
        icon: secondaryIcon,
        iconEnd: secondaryIconEnd,
        text: translate(secondaryLabel),
      })}
    </DecafButton>
  ) : null;

  const submitButton = (
    <DecafButton
      type="submit"
      color={submitColor}
      fill={submitFill}
      expand={submitExpand}
      disabled={submitDisabled}
    >
      {renderButtonContent({
        icon: buttons?.submit?.icon,
        iconEnd: buttons?.submit?.iconSlot === "end",
        text: submitDisplay,
      })}
    </DecafButton>
  );

  const helper =
    resolvedHelperText !== undefined && resolvedHelperText !== "" ? (
      <p className={resolvedTheme.helperText}>
        {translate(resolvedHelperText)}
      </p>
    ) : null;

  const body = isFormOperation ? (
    <form
      data-testid="crud-form"
      className={`dcf-form-grid ${operation || "create"}`.trim()}
      id={`container-${resolvedUid}`}
      onSubmit={submit}
      noValidate
      target={target}
    >
      {renderLayout()}
      {helper}
      <div className={resolvedTheme.buttonsGrid}>
        {showClear ? <div>{clearButton}</div> : null}
        {showSecondary ? <div>{secondaryButton}</div> : null}
        <div>{submitButton}</div>
      </div>
    </form>
  ) : (
    <section
      data-testid="crud-form"
      className={`dcf-form-grid ${operation === OperationKeys.DELETE ? "delete" : "read"}`}
      id={resolvedUid}
    >
      {renderLayout()}
      {helper}
      <div className={resolvedTheme.buttonsGrid}>
        {showClear ? <div>{clearButton}</div> : null}
        {deleteButton ? <div>{deleteButton}</div> : null}
      </div>
    </section>
  );

  const cardContent = (
    <DecafCard size={card}>{body}</DecafCard>
  );
  const wrapped = fullscreen ? (
    <DecafContainer fullscreen>{cardContent}</DecafContainer>
  ) : (
    cardContent
  );

  return (
    <div className={`${CrudFormComponentClass} ${className}`.trim()}>
      {wrapped}
    </div>
  );
}
