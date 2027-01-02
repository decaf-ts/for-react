import { OperationKeys, type CrudOperations } from "@decaf-ts/db-decorators";
import type { Model } from "@decaf-ts/decorator-validation";
import {
  ComponentEventNames,
  TransactionHooks,
  type UIFunctionLike,
} from "@decaf-ts/ui-decorators";
import { getLogger } from "../for-react-common.js";
import {
  RgxFormArray,
  RgxFormGroup,
  type RgxFormParent,
} from "../engine/form-controls.js";
import { RgxFormService } from "../engine/RgxFormService.js";
import { ActionRoles } from "../engine/constants.js";
import type { ICrudFormEvent, IRgxNode } from "../engine/interfaces.js";
import type { KeyValue } from "../engine/types.js";
import { useRgxServices } from "../services/RgxContext.js";
import { isFormOperation as checkFormOperation } from "../utils/helpers.js";

/**
 * @description Options accepted by {@link useRgxForm}.
 * @summary Carries the form group, model context, operation, submit and reset
 * configuration, handlers and the submit/cancel callbacks.
 * @interface IRgxFormOptions
 * @memberOf module:for-react
 */
export interface IRgxFormOptions {
  node?: IRgxNode;
  formGroup?: RgxFormParent;
  model?: Model;
  modelId?: string | number;
  operation?: string;
  multiple?: boolean;
  path?: string;
  updateOn?: "change" | "blur" | "submit";
  deepMerge?: boolean;
  allowClear?: boolean;
  action?: string;
  rendererId?: string;
  buttons?: unknown;
  target?: string;
  method?: "get" | "post" | "event" | string;
  handlers?: Record<string, UIFunctionLike>;
  componentName?: string;
  isModalChild?: boolean;
  activeFormGroupIndex?: number;
  onSubmit?: (event: ICrudFormEvent) => void;
  onCancel?: () => void;
}

/**
 * @description Result returned by {@link useRgxForm}.
 * @summary Exposes the form operation flag, active form group resolution,
 * submit validation and payload emission, and reset/cancel navigation.
 * @interface IRgxForm
 * @memberOf module:for-react
 */
export interface IRgxForm {
  formGroup?: RgxFormParent;
  isFormOperation: boolean;
  activeFormGroup?: RgxFormParent;
  activeFormGroupIndex: number;
  getFormArrayIndex(index: number): RgxFormParent | undefined;
  resolveOwnFormGroup(
    parentForm: RgxFormParent | undefined,
    childOf: string | undefined,
    multiple?: boolean
  ): RgxFormParent | undefined;
  submit(
    event?: Event,
    eventName?: string,
    componentName?: string
  ): Promise<boolean | void>;
  handleReset(): void;
}

/**
 * @description Known non-submit event names published by `@decaf-ts/ui-decorators`.
 * @summary Every `ComponentEventNames` and `TransactionHooks` value except the submit event;
 * a single declared key from this set is never used as the submit event name.
 * @memberOf module:for-react
 */
const NON_SUBMIT_EVENT_NAMES: ReadonlySet<string> = new Set<string>(
  [
    ...Object.values(ComponentEventNames),
    ...Object.values(TransactionHooks),
  ].filter((name) => name !== ComponentEventNames.Submit)
);

/**
 * @description Resolves the event name a form submit emits.
 * @summary Prefers the explicit event name, then `action`, then `login` when declared, then a
 * sole declared handler key only when it is not a known non-submit event, and finally
 * {@link ComponentEventNames.Submit}.
 * @param {string} [eventName] - Explicit event name passed to the submit call.
 * @param {string} [action] - Configured action identifier.
 * @param {Record<string, UIFunctionLike>} [handlers] - Declared handler map.
 * @return {string} The resolved submit event name.
 * @memberOf module:for-react
 */
export function resolveSubmitEventName(
  eventName?: string,
  action?: string,
  handlers?: Record<string, UIFunctionLike>
): string {
  if (eventName) return eventName;
  if (action) return action;
  const keys = Object.keys(handlers ?? {});
  if (keys.includes("login")) return "login";
  if (keys.length === 1 && !NON_SUBMIT_EVENT_NAMES.has(keys[0])) return keys[0];
  return ComponentEventNames.Submit;
}

function getFormErrors(formGroup: RgxFormGroup): KeyValue {
  const errors = {} as KeyValue;
  Object.keys(formGroup.controls).forEach((key) => {
    const control = formGroup.get(key);
    if (control && control.errors) {
      errors[key] = control.errors;
    }
  });
  return errors;
}

/**
 * @description React hook replacing the for-angular form directive.
 * @summary Resolves the active form group and its own nested group, validates
 * and extracts form data on submit, builds the CRUD submit payload and delivers
 * it through `node.emit("submitEvent", payload)` and the `onSubmit` callback,
 * and handles reset, modal cancel and back navigation.
 * @param {IRgxFormOptions} [options={}] - Form options and callbacks.
 * @return {IRgxForm} The form hook surface.
 * @memberOf module:for-react
 */
export function useRgxForm(options: IRgxFormOptions = {}): IRgxForm {
  const {
    node,
    formGroup,
    model,
    modelId,
    operation = "create",
    multiple = false,
    allowClear = false,
    action,
    handlers,
    componentName,
    isModalChild = false,
    activeFormGroupIndex = 0,
    onSubmit,
    onCancel,
  } = options;
  const { router } = useRgxServices();
  const isFormOperation = checkFormOperation(operation);
  // Additive session fallback: the engine stores the root form group on the session.
  const resolvedFormGroup = formGroup ?? node?.session?.formGroup;
  const effectiveFormGroup = isFormOperation ? resolvedFormGroup : undefined;

  const getFormArrayIndex = (index: number): RgxFormParent | undefined => {
    if (multiple && !(effectiveFormGroup instanceof RgxFormArray))
      return undefined;
    if (!(effectiveFormGroup instanceof RgxFormArray) && effectiveFormGroup) {
      if (effectiveFormGroup.disabled) effectiveFormGroup.enable();
      return effectiveFormGroup;
    }
    if (!effectiveFormGroup) return undefined;
    const group = effectiveFormGroup.at(index) as RgxFormParent | undefined;
    if (group?.disabled) group.enable();
    return group || undefined;
  };

  const resolveOwnFormGroup = (
    parentForm: RgxFormParent | undefined,
    childOf: string | undefined,
    multipleOption: boolean = multiple
  ): RgxFormParent | undefined => {
    if (parentForm instanceof RgxFormArray) return parentForm;
    if (!(parentForm instanceof RgxFormGroup) || !childOf) return undefined;
    const control = parentForm.get(childOf);
    if (multipleOption)
      return control instanceof RgxFormArray ? control : undefined;
    return control instanceof RgxFormGroup || control instanceof RgxFormArray
      ? control
      : undefined;
  };

  const activeFormGroup = getFormArrayIndex(activeFormGroupIndex);

  const submitEventEmit = (
    data: unknown,
    componentNameArg?: string,
    eventName?: string,
    handlersArg?: Record<string, UIFunctionLike>,
    roleArg?: CrudOperations
  ): void => {
    const currentHandlers = handlersArg || handlers || {};
    const name = resolveSubmitEventName(eventName, action, currentHandlers);
    const handler = currentHandlers[name] || undefined;
    const compName = componentNameArg || componentName || node?.tag || "RgxForm";
    const resolvedRole = (roleArg || operation || OperationKeys.CREATE) as
      | ICrudFormEvent["role"]
      | CrudOperations;
    const payload: ICrudFormEvent = {
      data,
      component: compName,
      name,
      role: resolvedRole as CrudOperations,
      handler,
      handlers: currentHandlers,
      ...(operation !== OperationKeys.CREATE ? { modelId } : {}),
    };
    node?.emit("submitEvent", payload);
    onSubmit?.(payload);
  };

  const submit = async (
    event?: Event,
    eventName?: string,
    componentNameArg?: string
  ): Promise<boolean | void> => {
    if (event) {
      event.preventDefault();
      (
        event as Event & { stopImmediatePropagation?: () => void }
      ).stopImmediatePropagation?.();
    }
    const form = effectiveFormGroup;
    if (!form) return;
    const isValid = RgxFormService.validateFields(form);
    if (!isValid) {
      const errors = getFormErrors(form as RgxFormGroup);
      getLogger("useRgxForm").warn(
        `Form is invalid. Please correct the errors and try again. ${JSON.stringify(errors)}`
      );
      RgxFormService.enableAllGroupControls(form);
      return false;
    }
    const data = RgxFormService.getFormData(
      form as RgxFormGroup,
      model
    );
    if (
      Object.keys(data).length > 0 ||
      RgxFormService.hasEmptyDisplay(form as RgxFormGroup)
    ) {
      submitEventEmit(data, componentNameArg, eventName, handlers);
      return undefined;
    }
    return undefined;
  };

  const handleReset = (): void => {
    const compName = componentName || node?.tag || "RgxForm";
    if (isModalChild) {
      submitEventEmit(null, compName, ActionRoles.cancel);
      onCancel?.();
      return;
    }
    if (
      ![OperationKeys.DELETE, OperationKeys.READ].includes(
        operation as OperationKeys
      ) &&
      allowClear
    ) {
      if (effectiveFormGroup instanceof RgxFormGroup) {
        RgxFormService.reset(effectiveFormGroup);
        return;
      }
    }
    router.backToLastPage();
  };

  return {
    formGroup: effectiveFormGroup,
    isFormOperation,
    activeFormGroup,
    activeFormGroupIndex,
    getFormArrayIndex,
    resolveOwnFormGroup,
    submit,
    handleReset,
  };
}
