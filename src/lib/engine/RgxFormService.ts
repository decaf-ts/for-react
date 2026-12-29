import { OperationKeys } from "@decaf-ts/db-decorators";
import { Metadata, type Constructor } from "@decaf-ts/decoration";
import {
  formatDate,
  Model,
  ModelKeys,
  parseDate,
  Primitives,
  Validation,
} from "@decaf-ts/decorator-validation";
import {
  escapeHtml,
  HTML5CheckTypes,
  HTML5InputTypes,
  parseToNumber,
} from "@decaf-ts/ui-decorators";
import type { FieldProperties } from "@decaf-ts/ui-decorators";
import { BaseComponentProps } from "./constants.js";
import type { IFormComponentProperties } from "./interfaces.js";
import {
  RgxAbstractControl,
  RgxFormArray,
  RgxFormControl,
  RgxFormGroup,
} from "./form-controls.js";
import type { RgxFormParent, RgxValidatorFn } from "./form-controls.js";
import {
  asLength,
  cleanSpaces,
  dateFromString,
  isDefinitionVisibilityHidden,
  isValidDate,
} from "../utils/helpers.js";
import {
  ControlFieldProps,
  FieldUpdateMode,
  FieldValidationState,
  FormValidationResult,
  KeyValue,
} from "./types.js";
import { ValidatorFactory } from "./ValidatorFactory.js";

const PARENT_TOKEN = "$parent";

const NON_VALIDATOR_KEYS = ["type", "design:type"];

const TYPE_VALIDATORS = ["email", "url", "password"];

function tokenize(path?: string): string[] {
  return (path || "")
    .split(".")
    .map((part) => part.trim())
    .filter(Boolean);
}

function asRecord(value: unknown): KeyValue {
  return value && typeof value === "object" ? (value as KeyValue) : {};
}

/**
 * @description Runtime form state container for React-rendered decaf fields.
 * @summary Tracks controls, values, validation state and change subscriptions
 * for a form tree and can be composed into nested child forms. The legacy instance
 * registry is kept alongside the session-owned static store helpers until R13.
 * @memberOf module:for-react
 */
export class RgxFormService {
  private static registry = new Map<string, RgxFormService>();
  private static controlProps = new WeakMap<
    RgxAbstractControl,
    FieldProperties
  >();
  private static readonly displayOnly = new WeakSet<RgxAbstractControl>();

  /**
   * @description Tells whether a control belongs to a display element and holds no value.
   * @summary Only `null` and `undefined` count as no value; `''`, `false` and `0` are values.
   * @param {RgxAbstractControl} control - Control to inspect.
   * @return {boolean} `true` when the control is marked as display and has no value.
   * @private
   */
  private static isEmptyDisplay(control: RgxAbstractControl): boolean {
    return this.displayOnly.has(control) && control.value == null;
  }

  /**
   * @description Tells whether a reset must leave a display control value untouched.
   * @summary Enabled display controls outside a collection keep their stored value; disabled
   * controls and collection rows clear to `undefined`.
   * @param {RgxFormControl} control - Control being reset.
   * @return {boolean} `true` for an enabled display control outside a collection.
   * @private
   */
  private static keepsValueOnReset(control: RgxFormControl): boolean {
    if (!this.displayOnly.has(control) || control.disabled) return false;
    for (
      let parent = control.parent as RgxFormParent | null;
      parent;
      parent = parent.parent
    ) {
      if ((parent.componentProps as KeyValue | undefined)?.["isMultiple"])
        return false;
    }
    return true;
  }

  /**
   * @description Marks a control as belonging to a field.
   * @summary Clears the display mark, so its blank key is emitted and it resets to `''`.
   * @param {RgxAbstractControl} control - Control delivered to the component.
   * @return {void}
   */
  static markAsField(control: RgxAbstractControl): void {
    this.displayOnly.delete(control);
  }

  /**
   * @description Tells whether a form group has an active display control with no value.
   * @summary Lets a form keep emitting submit when it holds only display elements.
   * @param {RgxFormGroup} formGroup - Group to inspect.
   * @return {boolean} `true` when at least one active visible display control is empty.
   */
  static hasEmptyDisplay(formGroup: RgxFormGroup): boolean {
    return Object.values(formGroup.controls).some(
      (control) =>
        this.isEmptyDisplay(control) &&
        (control.enabled || formGroup.disabled) &&
        !this.resolvesHidden(this.getPropsFromControl(control))
    );
  }

  /**
   * @description Resolves whether a control must be excluded from form participation.
   * @summary A control marked `visibility.hidden === true` is skipped unless the control or
   * its parent opts in through `includeHidden`.
   * @param {Partial<IFormComponentProperties>} [props] - Field properties.
   * @param {Partial<IFormComponentProperties>} [parentProps] - Parent properties.
   * @return {boolean} `true` when the control must be skipped.
   * @private
   */
  private static resolvesHidden(
    props: Partial<IFormComponentProperties> = {},
    parentProps: Partial<IFormComponentProperties> = {}
  ): boolean {
    if (props?.["includeHidden"] === true || parentProps?.["includeHidden"] === true)
      return false;
    return (
      isDefinitionVisibilityHidden(props as Record<string, unknown>) ||
      isDefinitionVisibilityHidden(parentProps as Record<string, unknown>)
    );
  }

  /**
   * @description Resolves the parent group and control name for a dotted path.
   * @summary Creates intermediate groups and `RgxFormArray` containers for multiple
   * children, tagging them with the component metadata expected by extraction.
   * @param {RgxFormGroup} formGroup - Root group to traverse.
   * @param {string} path - Dot-separated control path.
   * @param {IFormComponentProperties} componentProps - Leaf component properties.
   * @param {Partial<IFormComponentProperties>} parentProps - Parent properties.
   * @return {[RgxFormParent, string]} Parent container and control name.
   * @private
   */
  private static resolveParentGroup(
    formGroup: RgxFormGroup,
    path: string,
    componentProps: IFormComponentProperties,
    parentProps: Partial<IFormComponentProperties>
  ): [RgxFormParent, string] {
    const isMultiple = parentProps?.multiple || parentProps?.type === Array.name;
    const parts = path.split(".");
    const controlName = parts.pop() as string;
    const { childOf } = componentProps;
    let currentGroup: RgxFormParent = formGroup;
    const setArrayComponentProps = (formGroupArray: RgxFormArray) => {
      const props = formGroupArray.componentProps || {};
      const model = (props.model as KeyValue | undefined) || {};
      if (!model[controlName]) {
        formGroupArray.componentProps = {
          ...props,
          [ModelKeys.MODEL]: {
            ...model,
            [controlName]: { ...componentProps },
          },
        };
      }
    };
    for (const part of parts) {
      if (!currentGroup.get(part)) {
        const partControl =
          isMultiple && (part === childOf || childOf?.endsWith(`${part}`))
            ? new RgxFormArray([new RgxFormGroup({})])
            : new RgxFormGroup({});
        const pk = componentProps?.pk || parentProps?.pk || "";
        partControl.componentProps = {
          childOf: childOf || "",
          isMultiple,
          required: parentProps?.required ?? false,
          name: part,
          pk,
          [ModelKeys.MODEL]: {},
        } as Partial<FieldProperties> & { model?: KeyValue };
        if (currentGroup instanceof RgxFormArray) {
          currentGroup.push(partControl);
        } else {
          currentGroup.addControl(part, partControl);
        }
      }
      if (childOf && currentGroup instanceof RgxFormArray)
        setArrayComponentProps(currentGroup);
      currentGroup = currentGroup.get(part) as RgxFormParent;
    }
    return [currentGroup, controlName];
  }

  /**
   * @description Reads metadata attached to a group or array.
   * @param {RgxFormGroup | RgxFormArray} formGroup - Group or array to inspect.
   * @param {string} [key] - Optional metadata key.
   * @param {string} [groupArrayName] - Optional array path from the root.
   * @return {Partial<FieldProperties>} The metadata, or the selected key.
   * @private
   */
  private static getComponentPropsFromGroupArray(
    formGroup: RgxFormGroup | RgxFormArray,
    key?: string,
    groupArrayName?: string
  ): Partial<FieldProperties> {
    if (
      !(formGroup instanceof RgxFormArray) &&
      typeof groupArrayName === Primitives.STRING
    ) {
      const root = formGroup.root;
      const found =
        root instanceof RgxFormGroup || root instanceof RgxFormArray
          ? root.get(groupArrayName as string)
          : null;
      formGroup = (found as RgxFormArray) || ({} as RgxFormArray);
    }
    const props = formGroup.componentProps || {};
    return (!key ? props : (props as KeyValue)?.[key]) || {};
  }

  /**
   * @description Appends a clone of a row control to a parent form array.
   * @param {RgxFormParent} parentForm - Group or array owning the collection.
   * @param {number} [index] - Row index to clone; defaults to last, or 0 when empty.
   * @return {RgxFormArray} The updated form array.
   */
  static addGroupToParent(
    parentForm: RgxFormParent,
    index?: number
  ): RgxFormArray {
    if (parentForm instanceof RgxFormGroup)
      parentForm = parentForm.parent as RgxFormArray;
    index = index ?? (parentForm.length === 0 ? 0 : parentForm.length - 1);
    parentForm.push(this.cloneFormControl(parentForm.at(index)!));
    return parentForm;
  }

  /**
   * @description Clones a control, keeping validators but resetting values and state.
   * @summary Display controls clone to a marked control holding `undefined`; field controls
   * clone to `''`; nested groups and arrays clone recursively.
   * @param {RgxAbstractControl} control - Control to clone.
   * @return {RgxAbstractControl} A fresh control with the same validators.
   * @throws {Error} When the control type is unsupported.
   * @private
   */
  private static cloneFormControl(control: RgxAbstractControl): RgxAbstractControl {
    if (control instanceof RgxFormControl) {
      const meta = this.controlProps.get(control);
      const display = this.displayOnly.has(control);
      const cloned = new RgxFormControl(display ? undefined : "", {
        validators: [...control.validators],
        updateOn: control.updateOn,
        disabled: false,
      });
      if (display) this.displayOnly.add(cloned);
      if (
        meta &&
        (isDefinitionVisibilityHidden(asRecord(meta)) ||
          asRecord(meta)["includeHidden"] === true)
      ) {
        this.register(cloned, meta);
      }
      return cloned;
    }
    if (control instanceof RgxFormGroup) {
      const groupControls: Record<string, RgxAbstractControl> = {};
      for (const key in control.controls) {
        groupControls[key] = this.cloneFormControl(control.controls[key]);
      }
      const cloned = new RgxFormGroup(groupControls, {
        validators: [...control.validators],
        updateOn: control.updateOn,
      });
      if (control.componentProps) cloned.componentProps = { ...control.componentProps };
      return cloned;
    }
    if (control instanceof RgxFormArray) {
      const arrayControls = control.controls.map((child) =>
        this.cloneFormControl(child)
      );
      const cloned = new RgxFormArray(arrayControls, {
        validators: [...control.validators],
        updateOn: control.updateOn,
      });
      if (control.componentProps) cloned.componentProps = { ...control.componentProps };
      return cloned;
    }
    throw new Error("Unsupported control type");
  }

  /**
   * @description Checks whether a primary key value is unique in its form array.
   * @param {RgxFormGroup} formGroup - Row group to check.
   * @param {OperationKeys} [_operation=OperationKeys.CREATE] - Active operation.
   * @param {number} [index] - Index of the row; defaults to the last row.
   * @return {boolean} `false` when another row already holds the same primary key.
   */
  static isUniqueOnGroup(
    formGroup: RgxFormGroup,
    _operation: OperationKeys = OperationKeys.CREATE,
    index?: number
  ): boolean {
    void _operation;
    const formArray = formGroup.parent as RgxFormArray;
    if (!formArray) return true;
    if (index === undefined || index === null) index = formArray.length - 1;
    const pk = this.getComponentPropsFromGroupArray(
      formArray,
      BaseComponentProps.PK as string
    ) as string;
    const controlName = Object.keys(formGroup.controls)[0];
    if (controlName !== pk || !pk) return true;
    const controlValue = cleanSpaces(`${formGroup.get(pk)?.value}`, true);
    return !formArray.controls.some((group, i) => {
      if (!(group instanceof RgxFormGroup)) return false;
      const value = cleanSpaces(`${group.get(pk)?.value}`, true);
      return i !== index && value === controlValue;
    });
  }

  /**
   * @description Enables all group and array controls of a form.
   * @param {RgxFormArray | RgxFormGroup} formGroup - Form to enable.
   * @return {void}
   */
  static enableAllGroupControls(
    formGroup: RgxFormArray | RgxFormGroup
  ): void {
    const enableControl = (control: RgxAbstractControl) => {
      if (control instanceof RgxFormArray) {
        control.enable();
        control.updateValueAndValidity({ emitEvent: true });
        control.controls.forEach((child) => {
          if (child instanceof RgxFormGroup) {
            child.enable();
            child.updateValueAndValidity({ emitEvent: true });
          }
        });
      } else if (control instanceof RgxFormGroup) {
        control.enable();
        control.updateValueAndValidity({ emitEvent: true });
      }
    };
    const controls = Array.isArray(formGroup.controls)
      ? formGroup.controls
      : Object.values(formGroup.controls);
    controls.forEach((control) => enableControl(control));
  }

  /**
   * @description Adds a form control to a group based on component properties.
   * @param {RgxFormParent | RgxFormControl} formGroup - Container to add the control to.
   * @param {IFormComponentProperties} componentProps - Control properties.
   * @param {Partial<IFormComponentProperties>} [parentProps={}] - Parent properties.
   * @param {number} [index=0] - Collection row index.
   * @param {boolean} [displayOnly=false] - Whether the control belongs to a display element.
   * @return {RgxFormParent | RgxFormControl} The parent container receiving the control.
   * @private
   */
  private static addFormControl(
    formGroup: RgxFormParent | RgxFormControl,
    componentProps: IFormComponentProperties,
    parentProps: Partial<IFormComponentProperties> = {},
    index: number = 0,
    displayOnly: boolean = false
  ): RgxFormParent | RgxFormControl {
    if (this.resolvesHidden(componentProps, parentProps)) return formGroup;
    const componentRecord = componentProps as unknown as KeyValue;
    const isIncludedHidden =
      (isDefinitionVisibilityHidden(asRecord(componentProps)) ||
        isDefinitionVisibilityHidden(asRecord(parentProps))) &&
      (componentProps?.["includeHidden"] === true ||
        parentProps?.["includeHidden"] === true);
    const registeredProps: IFormComponentProperties = isIncludedHidden
      ? ({
          ...componentProps,
          visibility: { hidden: true },
          includeHidden: true,
        } as IFormComponentProperties)
      : componentProps;
    const isMultiple =
      parentProps?.["multiple"] || parentProps?.["type"] === Array.name;
    const { name, childOf } = componentProps;
    if (isMultiple)
      componentProps["pk"] =
        componentProps["pk"] || parentProps?.["pk"] || "";
    const fullPath = childOf
      ? isMultiple
        ? `${childOf}.${index}.${name}`
        : `${childOf}.${name}`
      : name;
    const [parentGroup, controlName] = this.resolveParentGroup(
      formGroup as RgxFormGroup,
      fullPath,
      componentProps,
      parentProps
    );
    if (!parentGroup.get(controlName)) {
      const control = this.fromProps(
        registeredProps,
        componentProps.updateMode || "change"
      );
      this.register(control, registeredProps as FieldProperties);
      if (displayOnly) this.displayOnly.add(control);
      if (parentGroup instanceof RgxFormGroup) {
        parentGroup.addControl(controlName, control);
      } else if (parentGroup instanceof RgxFormArray) {
        const pageIndex = (componentRecord?.["page"] as number) - 1;
        const pageGroup = Number.isInteger(pageIndex)
          ? (parentGroup.controls[pageIndex] as RgxFormGroup | undefined)
          : undefined;
        if (pageGroup instanceof RgxFormGroup)
          pageGroup.addControl(controlName, control);
        else parentGroup.push(new RgxFormGroup({ [controlName]: control }));
      }
    }
    let rootGroup: RgxFormParent = parentGroup;
    if (rootGroup instanceof RgxFormArray) {
      const pageIndex = (componentRecord?.["page"] as number) - 1;
      const pageGroup = Number.isInteger(pageIndex)
        ? (rootGroup.controls[pageIndex] as RgxFormParent | undefined)
        : undefined;
      rootGroup = pageGroup ?? rootGroup;
    }
    const isNested =
      componentProps.multiple === true ||
      componentRecord?.["type"] === Array.name ||
      componentRecord?.["isModel"] === true;
    if (isNested) componentRecord["formGroup"] = rootGroup;
    else delete componentRecord["formGroup"];
    componentRecord["formControl"] = parentGroup.get(controlName);
    if (!displayOnly && componentRecord["formControl"])
      this.displayOnly.delete(
        componentRecord["formControl"] as RgxAbstractControl
      );
    return parentGroup;
  }

  /**
   * @description Adds a control from component props at its page, path and childOf position.
   * @summary Handles multi-page forms by placing controls in the page group at `page - 1`.
   * A leaf control passed as the form binds the child by putting that control on
   * `props.formControl` (a leaf has no child map to attach to) and drops `props.formGroup`.
   * @param {RgxFormParent | RgxFormControl} form - Root form, page group or leaf control.
   * @param {IFormComponentProperties} props - Control properties.
   * @param {Partial<IFormComponentProperties>} [parentProps] - Parent properties.
   * @param {boolean} [displayOnly=false] - Whether the control belongs to a display element.
   * @return {RgxFormParent | RgxFormControl} The form or parent receiving the control.
   * @throws {Error} When a nested child under a paged parent omits its page.
   */
  static addControlFromProps(
    form: RgxFormParent | RgxFormControl,
    props: IFormComponentProperties,
    parentProps?: Partial<IFormComponentProperties>,
    displayOnly: boolean = false
  ): RgxFormParent | RgxFormControl {
    if (form instanceof RgxFormControl) {
      if (!this.resolvesHidden(props, parentProps ?? {})) {
        this.register(form, props as FieldProperties);
        if (displayOnly) this.displayOnly.add(form);
        else this.displayOnly.delete(form);
        props.formControl = form;
      } else {
        delete props.formControl;
      }
      delete props.formGroup;
      return form;
    }
    const parentPages = asLength(
      parentProps?.pages as number | unknown[] | undefined
    );
    if (parentPages && parentPages > 0) {
      const childOf = props.childOf || "";
      const parentChildOf = parentProps?.childOf || "";
      const index = props.page || parentProps?.page;
      if (
        (!(typeof index === "number") || index === 0) &&
        childOf.length &&
        childOf !== parentChildOf
      ) {
        throw Error(
          `Property 'page' is required and greather than 0 on ${props.name}`
        );
      }
      const target = (index as number) - 1;
      const array = form as RgxFormArray;
      let group = array.controls[target] as RgxFormGroup | undefined;
      if (!group) {
        group = new RgxFormGroup({});
        while (array.length < target) array.push(new RgxFormGroup({}));
        array.insert(target, group);
      }
      form = group;
    }
    if (props.path || props.name)
      form = this.addFormControl(form, props, parentProps ?? {}, 0, displayOnly);
    return form;
  }

  /**
   * @description Extracts submission data from a form group.
   * @summary Emits nested objects and arrays, drops untouched collection rows and empty
   * display keys, omits disabled simple controls while keeping disabled group/array arms,
   * maps blank dates to `undefined` and enables all group controls afterwards.
   * @param {RgxFormGroup} formGroup - Form group to extract.
   * @param {Model} [model] - Model rendered by the form; drives checkbox coercion.
   * @return {Record<string, unknown>} Extracted form data.
   */
  static getFormData(
    formGroup: RgxFormGroup,
    model?: Model
  ): Record<string, unknown> {
    const data: Record<string, unknown> = {};
    const parentProps = this.getPropsFromControl(
      formGroup as unknown as RgxAbstractControl
    );
    const entries = Object.entries(
      formGroup.controls as Record<string, RgxAbstractControl>
    );
    for (const [key, control] of entries) {
      const props = this.getPropsFromControl(control);
      if (this.resolvesHidden(props) || this.isEmptyDisplay(control)) continue;
      if (!(control instanceof RgxFormControl)) {
        if (control.disabled) {
          if (control instanceof RgxFormGroup) {
            const hasValue = this.controlHasValue(control);
            if (!hasValue) continue;
            data[key] = this.getFormData(
              control,
              this.nestedModel(model, key)
            );
            continue;
          }
          if (control instanceof RgxFormArray) {
            const value = this.getFormArrayControlsValue(
              control
            ) as unknown[];
            const isMultiple = (control.componentProps as KeyValue | undefined)?.[
              "isMultiple"
            ];
            if (value.length > 0)
              data[key] = isMultiple ? value : { ...value };
            continue;
          }
          continue;
        }
        const isMultipleArray =
          control instanceof RgxFormArray &&
          (control.componentProps as KeyValue | undefined)?.["isMultiple"];
        if (isMultipleArray) {
          if (parentProps?.multiple && !control.valid) {
            this.reset(control as unknown as RgxFormGroup);
            continue;
          }
          const arrayProps = control.componentProps || {};
          const hasSubmittedItem = (
            item: RgxAbstractControl,
            metadata: KeyValue
          ): boolean => {
            const itemValue = item.getRawValue() as KeyValue;
            const pk = metadata["pk"] as string | undefined;
            const pkValue = pk ? itemValue[pk] : undefined;
            const isPersisted =
              pkValue !== null &&
              pkValue !== undefined &&
              String(pkValue).trim() !== "";
            const itemProps = asRecord(metadata[ModelKeys.MODEL]);
            const hasNonRadioValue = Object.entries(itemValue).some(
              ([field, fieldValue]) => {
                const nested = item.get(field);
                if (nested instanceof RgxFormArray) {
                  const nestedProps = asRecord(nested.componentProps);
                  if (nestedProps["isMultiple"]) {
                    return nested.controls.some((nestedItem) =>
                      hasSubmittedItem(nestedItem, nestedProps)
                    );
                  }
                }
                return (
                  fieldValue !== undefined &&
                  String(fieldValue).trim() !== "" &&
                  asRecord(itemProps[field])["type"] !==
                    HTML5InputTypes.RADIO
                );
              }
            );
            return (
              this.controlHasValue(item) &&
              (item.dirty || isPersisted || hasNonRadioValue)
            );
          };
          const value = control.controls
            .filter((item) =>
              hasSubmittedItem(item, arrayProps as KeyValue)
            )
            .map((item) =>
              this.getFormData(item as RgxFormGroup, undefined)
            );
          if (value.length > 0) data[key] = value;
          continue;
        }
        const value = control.value;
        const isValid = control.valid;
        if (parentProps?.multiple) {
          if (isValid) data[key] = value;
          else this.reset(control as unknown as RgxFormGroup);
          continue;
        }
        if (control instanceof RgxFormGroup) {
          data[key] = this.getFormData(
            control,
            this.nestedModel(model, key)
          );
        } else {
          data[key] = value;
        }
        continue;
      }
      if (control.disabled && !formGroup.disabled) continue;
      let value = control.value;
      if (!HTML5CheckTypes.includes(props["type"] as string)) {
        switch (props["type"]) {
          case HTML5InputTypes.NUMBER:
            value = parseToNumber(value as string | number);
            break;
          case HTML5InputTypes.DATE:
          case HTML5InputTypes.DATETIME_LOCAL:
            if (typeof value === Primitives.STRING)
              value = (value as string).trim()
                ? dateFromString(value as string)
                : undefined;
            break;
          default:
            value = typeof value === "string" ? value.trim() : value;
        }
      } else if (props["type"] === HTML5InputTypes.CHECKBOX) {
        const isCheckboxGroup =
          Array.isArray(props["options"]) ||
          typeof props["options"] === "function";
        if (isCheckboxGroup) {
          value = Array.isArray(value)
            ? value
            : typeof value === Primitives.STRING
              ? [value]
              : [];
        } else if (!Array.isArray(value)) {
          const designType = model
            ? Metadata.type(
                model.constructor as Constructor<Model>,
                key
              )?.name
            : undefined;
          if (designType === "String") value = String(value ?? false);
          else if (designType === "Boolean")
            value = value === true || value === "true";
          else
            value =
              typeof value === Primitives.STRING
                ? value
                : (value ?? false);
        }
      }
      data[key] = value;
    }
    this.enableAllGroupControls(
      formGroup as unknown as RgxFormGroup
    );
    return data;
  }

  /**
   * @description Resolves the nested model property backing a nested group.
   * @param {Model} [model] - Parent model instance.
   * @param {string} key - Property holding the nested model.
   * @return {Model | undefined} The nested model, or `undefined`.
   * @private
   */
  private static nestedModel(
    model: Model | undefined,
    key: string
  ): Model | undefined {
    const nested = (model as KeyValue | undefined)?.[key];
    return nested instanceof Model ? nested : undefined;
  }

  /**
   * @description Collects values from non-empty controls in a form array.
   * @param {RgxFormArray} formArray - Array to read.
   * @return {unknown[]} Non-empty values.
   * @private
   */
  private static getFormArrayControlsValue(formArray: RgxFormArray): unknown[] {
    return formArray.controls
      .map((control) => {
        if (!this.controlHasValue(control)) return undefined;
        if (!(control instanceof RgxFormGroup)) return control.value;
        return Object.fromEntries(
          Object.entries(control.value).filter(
            ([key]) =>
              !this.isEmptyDisplay(
                control.controls[key] as RgxAbstractControl
              )
          )
        );
      })
      .filter((value) => value !== undefined);
  }

  /**
   * @description Checks whether any property in an object-valued control has a value.
   * @param {RgxAbstractControl} control - Control to inspect.
   * @return {boolean} `true` when any value is defined and not blank.
   * @private
   */
  private static controlHasValue(control: RgxAbstractControl): boolean {
    const value = control.value;
    if (value === null || value === undefined) return false;
    if (typeof value !== "object") return String(value).trim() !== "";
    return Object.values(value as KeyValue).some(
      (part) => part !== undefined && String(part).trim() !== ""
    );
  }

  /**
   * @description Validates every field of a control tree.
   * @summary Marks controls touched and dirty, runs validators, applies the form-array
   * required/disabled rules and skips hidden controls without `includeHidden`.
   * @param {RgxAbstractControl} control - Control to validate.
   * @param {string} [pk] - Optional primary key name kept for the reference signature; unused by this port.
   * @param {string} [path] - Optional path to the control.
   * @return {boolean} `true` when the control is valid or disabled.
   * @throws {Error} When no control is found or the type is unknown.
   */
  static validateFields(
    control: RgxAbstractControl,
    pk?: string,
    path?: string
  ): boolean {
    control = path
      ? (control.get(path) as RgxAbstractControl)
      : control;
    if (!control)
      throw new Error(`No control found at path: ${path || "root"}.`);
    const isAllowed = [RgxFormArray, RgxFormGroup, RgxFormControl].some(
      (type) => control instanceof type
    );
    if (!isAllowed)
      throw new Error(`Unknown control type at: ${path || "root"}`);
    const controlProps = this.getPropsFromControl(control);
    if (this.resolvesHidden(controlProps)) return true;
    control.markAsTouched();
    control.markAsDirty();
    control.updateValueAndValidity({ emitEvent: true });
    if (control instanceof RgxFormGroup) {
      Object.values(control.controls).forEach((childControl) => {
        this.validateFields(childControl);
      });
    }
    if (control instanceof RgxFormArray) {
      const totalGroups = control.length;
      const hasValid = control.controls.some((child) => child.valid);
      const parentProps = (control.componentProps || {}) as KeyValue;
      const childControl = control.at(0);
      if (totalGroups === 1 && childControl) {
        const parent = childControl.parent as RgxAbstractControl;
        if (!parentProps.required) {
          parent.setErrors(null);
          parent.updateValueAndValidity({ emitEvent: true });
          const value = childControl.value as KeyValue;
          const hasValue =
            parentProps.isMultiple &&
            Object.keys(value).some(
              (key) =>
                value[key] !== null &&
                value[key] !== undefined &&
                value[key] !== ""
            );
          if (!hasValue) childControl.disable();
        } else {
          this.validateFields(childControl);
        }
      } else if (totalGroups > 1 && hasValid) {
        for (let i = control.length - 1; i >= 0; i--) {
          const child = control.at(i) as RgxAbstractControl;
          if (!child.valid) {
            const parent = child.parent as RgxAbstractControl;
            parent.setErrors(null);
            parent.updateValueAndValidity({ emitEvent: true });
            child.disable();
          } else {
            this.validateFields(child);
          }
        }
      } else {
        Object.values(control.controls).forEach((child) => {
          this.validateFields(child);
        });
      }
    }
    return control.disabled ? true : control.valid;
  }

  /**
   * @description Builds control validators from field props.
   * @summary Spawns the control-based {@link ValidatorFactory} validator for
   * every supported validation key present with a non-null, non-`false` value.
   * @param {KeyValue} props - Field properties.
   * @return {RgxValidatorFn[]} Control validators.
   * @private
   */
  private static validatorsFromProps(props: KeyValue): RgxValidatorFn[] {
    const supportedValidationKeys = Validation.keys();
    return Object.keys(props)
      .filter((key) => supportedValidationKeys.includes(key))
      .filter((key) => props[key] !== false && props[key] != null)
      .map((key) =>
        ValidatorFactory.spawn(props as unknown as FieldProperties, key)
      );
  }

  /**
   * @description Creates a form control from field properties.
   * @summary Preserves falsy seeds, normalizes date seeds and attaches validators.
   * @param {FieldProperties} props - Field properties.
   * @param {FieldUpdateMode} [updateMode="change"] - Update mode.
   * @return {RgxFormControl} The created control.
   * @private
   */
  private static fromProps(
    props: FieldProperties,
    updateMode: FieldUpdateMode = "change"
  ): RgxFormControl {
    const propsRecord = asRecord(props);
    const validators = this.validatorsFromProps(propsRecord);
    const rawValue: unknown = props.value;
    let value: unknown = undefined;
    if (rawValue !== undefined && rawValue !== null) {
      if (props.type === HTML5InputTypes.CHECKBOX) value = rawValue;
      else if (
        props.type === HTML5InputTypes.DATE ||
        props.type === HTML5InputTypes.DATETIME_LOCAL
      )
        value = this.seedDate(props);
      else value = rawValue;
    }
    const updateOn = (propsRecord["updateMode"] ??
      propsRecord["updateOn"] ??
      updateMode) as FieldUpdateMode;
    return new RgxFormControl(value, {
      validators,
      updateOn,
      disabled: props.disabled,
    });
  }

  /**
   * @description Normalizes a DATE or DATETIME_LOCAL seed.
   * @param {FieldProperties} props - Field properties carrying type, format and value.
   * @return {unknown} The normalized seed, verbatim unformatted string, or `undefined`.
   * @private
   */
  private static seedDate(props: FieldProperties): unknown {
    const raw: unknown = props.value;
    const pattern =
      props.type === HTML5InputTypes.DATE
        ? "yyyy-MM-dd"
        : "yyyy-MM-ddTHH:mm";
    let date: Date | undefined;
    if (raw instanceof Date) {
      date = raw;
    } else if (typeof props.format === "string" && props.format) {
      try {
        date = parseDate(props.format, raw as string);
      } catch {
        return undefined;
      }
    } else {
      return raw;
    }
    if (
      !date ||
      (date instanceof Date && Number.isNaN(date.getTime())) ||
      !isValidDate(date)
    )
      return undefined;
    return formatDate(date, pattern);
  }

  /**
   * @description Registers a control and its properties.
   * @param {RgxAbstractControl} control - Control to register.
   * @param {FieldProperties} props - Component properties.
   * @return {void}
   */
  static register(
    control: RgxAbstractControl,
    props: FieldProperties
  ): void {
    this.controlProps.set(control, props);
  }

  /**
   * @description Unregisters a control.
   * @param {RgxAbstractControl} control - Control to unregister.
   * @return {boolean} `true` when the control was registered.
   */
  static unregister(control: RgxAbstractControl): boolean {
    return this.controlProps.delete(control);
  }

  /**
   * @description Returns the properties registered for a control.
   * @param {RgxAbstractControl} control - Control to inspect.
   * @return {FieldProperties} Registered properties, or an empty object.
   */
  static getPropsFromControl(
    control: RgxAbstractControl
  ): FieldProperties {
    return this.controlProps.get(control) || ({} as FieldProperties);
  }

  /**
   * @description Resets a form group or control.
   * @summary Keeps enabled display values outside collections, clears disabled and
   * collection display values to `undefined`, clears non-check fields to `''`, and leaves
   * every control pristine and untouched with errors cleared.
   * @param {RgxFormGroup | RgxFormControl} formGroup - Group or control to reset.
   * @return {void}
   */
  static reset(formGroup: RgxFormGroup | RgxFormControl): void {
    if (formGroup instanceof RgxFormControl) {
      const control = formGroup;
      const { type } = this.getPropsFromControl(control);
      if (this.displayOnly.has(control)) {
        if (!this.keepsValueOnReset(control)) control.setValue(undefined);
      } else if (!HTML5CheckTypes.includes(type)) {
        control.setValue("");
      }
      control.markAsPristine();
      control.markAsUntouched();
      control.setErrors(null);
      return;
    }
    Object.values(formGroup.controls).forEach((control) => {
      if (control instanceof RgxFormGroup || control instanceof RgxFormArray) {
        this.reset(control as unknown as RgxFormGroup);
      } else {
        this.reset(control as RgxFormControl);
      }
    });
    formGroup.markAsPristine();
    formGroup.markAsUntouched();
    formGroup.setErrors(null);
  }

  /**
   * @description Resolves whether a control must be excluded from form participation.
   * @summary Option B: a control whose props resolve with boolean `hidden === true`
   * is not registered, validated, or submitted unless the explicit `includeHidden`
   * opt-in is set. Legacy `CrudOperationKeys[]` operation gates are unaffected.
   * @param {Partial<FieldProperties>} [props] - Control properties to inspect.
   * @return {boolean} `true` when the control must be skipped.
   * @private
   */
  private static isHiddenControlProps(
    props: Partial<FieldProperties> | undefined
  ): boolean {
    if (!props) return false;
    if (props.includeHidden === true) return false;
    return props.hidden === true;
  }

  private hiddenControlPaths = new Set<string>();

  /**
   * @description Marks a field path as hidden for this form.
   * @summary The renderer records hidden-but-rendered fields so self-registering
   * field components (which re-add a control on mount) cannot reintroduce a
   * hidden control. Recording is skipped when the `includeHidden` opt-in is on.
   * @param {string} [path] - Field path/name to mark as hidden.
   * @returns {void}
   */
  registerHiddenControl(path?: string): void {
    if (path) this.hiddenControlPaths.add(path);
  }

  /**
   * @description Clears a field's hidden marker for this form.
   * @summary Called when a re-render makes a previously hidden field visible so
   * it can register its control again.
   * @param {string} [path] - Field path/name to clear.
   * @returns {void}
   */
  clearHiddenControl(path?: string): void {
    if (path) this.hiddenControlPaths.delete(path);
  }

  /**
   * @description Returns whether a field path was marked hidden for this form.
   * @param {string} [path] - Field path/name to check.
   * @returns {boolean} `true` when the path must stay out of form participation.
   */
  isHiddenControlPath(path?: string): boolean {
    return !!path && this.hiddenControlPaths.has(path);
  }

  /**
   * @description Retrieves or creates the form service for an identifier.
   * @summary Returns the cached instance for `id` (defaulting to `"root"`),
   * creating and registering a new service when none exists.
   * @param {string} [id] - Form identifier; defaults to `"root"`.
   * @returns {RgxFormService} The matching form service instance.
   */
  static get(id?: string): RgxFormService {
    const formId = id ?? "root";
    let form = this.registry.get(formId);
    if (!form) {
      form = new RgxFormService(formId);
      this.registry.set(formId, form);
    }
    return form;
  }

  /**
   * @description Removes a form service from the registry.
   * @summary Drops the cached instance for `id` so a later
   * {@link RgxFormService.get} creates a fresh service.
   * @param {string} id - Identifier of the form service to remove.
   */
  static remove(id: string): void {
    this.registry.delete(id);
  }

  /**
   * @description Builds a nested renderer identifier.
   * @summary Joins a parent renderer id and an optional child path with a dot,
   * returning the parent id unchanged when no path is supplied.
   * @param {string} renderId - Parent renderer identifier.
   * @param {string} [path] - Optional child path to append.
   * @returns {string} The composed renderer identifier.
   */
  static mountFormIdPath(renderId: string, path?: string): string {
    return path ? `${renderId}.${path}` : renderId;
  }

  /**
   * @description Map of registered controls and nested child forms keyed by name.
   * @summary Entries are either {@link ControlFieldProps} descriptors or nested
   * {@link RgxFormService} instances representing child forms.
   */
  readonly controls = new Map<string, ControlFieldProps | RgxFormService>();
  private values: Record<string, unknown> = {};
  private validation = new Map<string, FieldValidationState>();
  private listeners = new Set<() => void>();
  private revision = 0;

  /**
   * @description Creates a form service for the given identifier.
   * @summary Stores the form id and optional parent link used when resolving
   * `$parent` paths and composing nested forms.
   * @param {string} formId - Identifier for this form service.
   * @param {RgxFormService} [parent] - Optional parent form service.
   */
  constructor(
    private readonly formId: string,
    private readonly parent?: RgxFormService
  ) {}

  /**
   * @description Returns the form identifier wrapped in an object.
   * @summary Convenience accessor for consumers that expect a `formId` payload.
   * @returns {Object} Object containing this form's identifier.
   */
  getFormIdPath() {
    return { formId: this.formId };
  }

  /**
   * @description Returns the parent form service, if any.
   * @summary Exposes the parent link used for `$parent` path resolution.
   * @returns {RgxFormService|undefined} The parent service, or `undefined` for a
   * root form.
   */
  getParent(): RgxFormService | undefined {
    return this.parent;
  }

  /**
   * @description Adds or returns a nested child form.
   * @summary Reuses an existing {@link RgxFormService} stored under `id`, or
   * creates and registers a new child form bound to this service as parent.
   * @param {string} id - Identifier of the child form.
   * @returns {RgxFormService} The existing or newly created child service.
   */
  addChild(id: string): RgxFormService {
    const existing = this.controls.get(id);
    if (existing instanceof RgxFormService) return existing;
    const child = new RgxFormService(id, this);
    this.controls.set(id, child);
    return child;
  }

  /**
   * @description Registers a control and prepares its validation.
   * @summary Normalises the control path and form ids, delegates to child forms
   * when `childOf` points elsewhere, attaches validators derived from supported
   * props and input types, and seeds the control's default value. A control that
   * is hidden and not opted in via `includeHidden`, or whose path was marked
   * hidden by the renderer, is returned without being registered.
   * @param {ControlFieldProps} props - Control descriptor to register.
   * @returns {ControlFieldProps} The normalised control descriptor.
   */
  addFormControl(props: ControlFieldProps): ControlFieldProps {
    const { childOf } = props;
    const tokens = tokenize(props.path ?? props.name ?? "");
    const key = tokens[tokens.length - 1] || props.name || props.path || Math.random().toString(36).slice(2);
    const control: ControlFieldProps = {
      ...props,
      path: props.path || tokens.join("."),
      formId: this.formId,
      rendererId: props.rendererId ?? this.formId,
    };

    // Option B: keep the descriptor for rendering, but do not register it as a
    // control when the field is hidden by a boolean flag (or was marked hidden
    // by the renderer) and not opted in.
    if (
      RgxFormService.isHiddenControlProps(control) ||
      this.isHiddenControlPath(control.path)
    )
      return control;

    // If control belongs to a child form, delegate creation to that form.
    if (childOf && childOf !== this.formId) {
      const childForm = this.addChild(childOf);
      return childForm.addFormControl(control);
    }

    // Attach validators for explicit validation keys and for pattern types
    // (email/url/password) declared through the field `type`.
    const supportedKeys = ValidatorFactory.supportedKeys();
    const validatorKeys = Object.keys(control).filter(
      (k) =>
        supportedKeys.includes(k) &&
        !NON_VALIDATOR_KEYS.includes(k) &&
        control[k] !== undefined &&
        control[k] !== false
    );
    const typeKey = control.type as string | undefined;
    if (
      typeKey &&
      TYPE_VALIDATORS.includes(typeKey) &&
      !validatorKeys.includes(typeKey) &&
      control[typeKey] !== false
    ) {
      validatorKeys.push(typeKey);
    }
    if (validatorKeys.length) {
      const validateFn = ValidatorFactory.validatorsFromProps(
        control as unknown as FieldProperties,
        validatorKeys
      );
      control.validateFn = validateFn;
    }

    this.controls.set(key, control);
    if (typeof control.defaultValue !== "undefined") {
      this.setInternalValue(control.path || key, control.defaultValue);
    }
    return control;
  }

  /**
   * @description Resolves a control by its dotted path.
   * @summary Walks the control tree, following nested form services and the
   * `$parent` token, and returns the matching control or child form.
   * @param {string} path - Dotted control path to resolve.
   * @returns {ControlFieldProps|RgxFormService|undefined} The resolved entry, or
   * `undefined` when not found.
   */
  getControl(path: string): ControlFieldProps | RgxFormService | undefined {
    const tokens = tokenize(path);
    let current: RgxFormService | undefined;
    for (let i = 0; i < tokens.length; i++) {
      const part = tokens[i];
      if (part === PARENT_TOKEN) {
        current = (current ?? this).parent;
        continue;
      }
      const scope = current ?? this;
      const control = scope.controls.get(part);
      if (!control) return undefined;
      if (i === tokens.length - 1) {
        return control;
      }
      if (control instanceof RgxFormService) {
        current = control;
      }
    }
    return undefined;
  }

  /**
   * @description Subscribes to form state changes.
   * @summary Registers a listener invoked whenever values or validation state
   * change.
   * @param {Function} listener - Callback invoked on each change.
   * @returns {Function} Unsubscribe function that removes the listener.
   */
  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /**
   * @description Returns the current revision counter.
   * @summary Monotonically increases on every notification and can be used to
   * detect state changes.
   * @returns {number} The current revision.
   */
  getRevision(): number {
    return this.revision;
  }

  private notify(): void {
    this.revision++;
    this.listeners.forEach((listener) => listener());
  }

  private stateFor(path: string): FieldValidationState {
    let state = this.validation.get(path);
    if (!state) {
      state = { touched: false, dirty: false };
      this.validation.set(path, state);
    }
    return state;
  }

  /**
   * @description Returns validation state for a field path.
   * @summary Reports touched, dirty and error state when the field has been
   * observed; otherwise returns `undefined`.
   * @param {string} path - Field path.
   * @returns {FieldValidationState|undefined} Validation state, or `undefined`
   * when the field is unknown.
   */
  getFieldState(path: string): FieldValidationState | undefined {
    return this.validation.get(path);
  }

  /**
   * @description Returns the current error message for a field path.
   * @summary Reads the stored validation error without triggering validation.
   * @param {string} path - Field path.
   * @returns {string|undefined} The error message, if any.
   */
  getFieldError(path: string): string | undefined {
    return this.validation.get(path)?.error;
  }

  /**
   * @description Marks a field as touched.
   * @summary Sets the touched flag and notifies subscribers the first time the
   * field transitions to touched.
   * @param {string} path - Field path.
   */
  markAsTouched(path: string): void {
    const state = this.stateFor(path);
    if (!state.touched) {
      state.touched = true;
      this.notify();
    }
  }

  /**
   * @description Marks a field as dirty.
   * @summary Sets the dirty flag and notifies subscribers the first time the
   * field transitions to dirty.
   * @param {string} path - Field path.
   */
  markAsDirty(path: string): void {
    const state = this.stateFor(path);
    if (!state.dirty) {
      state.dirty = true;
      this.notify();
    }
  }

  /**
   * @description Validates a single field.
   * @summary Runs the control's validator against its current value, stores the
   * resulting error, and returns it.
   * @param {string} path - Field path to validate.
   * @returns {string|undefined} Validation error, or `undefined` when valid or
   * when the path does not resolve to a control.
   */
  validateField(path: string): string | undefined {
    const control = this.getControl(path);
    if (!control || control instanceof RgxFormService) return undefined;
    const error =
      typeof control.validateFn === "function"
        ? control.validateFn(this.getValues(control.path || path))
        : undefined;
    this.updateError(control.path || path, error);
    return error;
  }

  /**
   * @description Validates every control in the form tree.
   * @summary Marks controls touched and dirty, runs their validators, and
   * aggregates any errors into a path-to-message map before notifying
   * subscribers. Hidden controls that were not opted in via `includeHidden` are
   * skipped.
   * @returns {FormValidationResult} Overall validity and the collected errors.
   */
  validateFields(): FormValidationResult {
    const errors: Record<string, string> = {};
    this.validateScope("", errors);
    this.notify();
    return { valid: Object.keys(errors).length === 0, errors };
  }

  private validateScope(prefix: string, errors: Record<string, string>): void {
    for (const [key, control] of this.controls) {
      if (control instanceof RgxFormService) {
        control.validateScope(prefix ? `${prefix}.${key}` : key, errors);
        continue;
      }
      if (RgxFormService.isHiddenControlProps(control)) continue;
      const path = control.path || (prefix ? `${prefix}.${key}` : key);
      if (this.isHiddenControlPath(path)) continue;
      const state = this.stateFor(path);
      state.touched = true;
      state.dirty = true;
      const error =
        typeof control.validateFn === "function"
          ? control.validateFn(this.getValues(path))
          : undefined;
      state.error = error;
      if (error) errors[path] = error;
    }
  }

  private updateError(path: string, error: string | undefined): void {
    const state = this.stateFor(path);
    const changed = state.error !== error;
    state.error = error;
    if (changed) this.notify();
  }

  /**
   * @description Submits the form.
   * @summary Validates all controls and returns parsed data when valid, or
   * `null` when any field fails validation.
   * @returns {Record<string, unknown>|null} Parsed form data, or `null` when
   * invalid.
   */
  submit(): Record<string, unknown> | null {
    const { valid } = this.validateFields();
    if (!valid) return null;
    return this.getParsedData();
  }

  /**
   * @description Clears values and validation state.
   * @summary Resets stored values, removes all field validation state, and
   * notifies subscribers.
   */
  reset(): void {
    this.values = {};
    this.validation.clear();
    this.notify();
  }

  /**
   * @description Sets a field value by path.
   * @summary Writes the value into the nested values structure and notifies
   * subscribers.
   * @param {string} path - Dotted path of the field.
   * @param {unknown} value - Value to store.
   */
  setValue(path: string, value: unknown): void {
    this.setInternalValue(path, value);
    this.notify();
  }

  private setInternalValue(path: string, value: unknown): void {
    const steps = tokenize(path);
    let ctx: Record<string, unknown> = this.values;
    steps.forEach((step, idx) => {
      if (idx === steps.length - 1) {
        ctx[step] = value;
        return;
      }
      if (typeof ctx[step] !== "object" || ctx[step] === null) {
        ctx[step] = {};
      }
      ctx = ctx[step] as Record<string, unknown>;
    });
  }

  /**
   * @description Reads values from the form.
   * @summary Returns the full value object when no path is given, or resolves a
   * dotted path to its nested value.
   * @param {string} [path] - Optional dotted path to read.
   * @returns {unknown} The full value object, or the value stored at `path`.
   */
  getValues(path?: string): unknown {
    if (!path) return this.values;
    return tokenize(path).reduce<unknown>((acc, part) => {
      if (acc && typeof acc === "object") {
        return (acc as Record<string, unknown>)[part];
      }
      return undefined;
    }, this.values);
  }

  /**
   * @description Produces parsed form data for submission.
   * @summary Walks registered controls, applying defaults where values are
   * missing and converting numbers, dates and strings according to control
   * type. Nested child forms are included recursively. Hidden controls that were
   * not opted in via `includeHidden`, or marked hidden by the renderer, are
   * omitted.
   * @returns {Record<string, unknown>} Parsed form data keyed by control name.
   */
  getParsedData(): Record<string, unknown> {
    const data: Record<string, unknown> = {};
    for (const [key, control] of this.controls) {
      if (control instanceof RgxFormService) {
        data[key] = control.getParsedData();
        continue;
      }
      if (RgxFormService.isHiddenControlProps(control)) continue;
      if (this.isHiddenControlPath(control.path ?? key)) continue;
      let value = this.getValues(control.path ?? key);
      if (typeof value === "undefined" && typeof control.defaultValue !== "undefined") {
        value = control.defaultValue;
      }
      if (!HTML5CheckTypes.includes(control.type || "")) {
        switch (control.type) {
          case HTML5InputTypes.NUMBER:
            value = parseToNumber(value as string | number);
            break;
          case HTML5InputTypes.DATE:
          case HTML5InputTypes.DATETIME_LOCAL:
            value = value ? new Date(value as string) : value;
            break;
          default:
            value = typeof value === "string" ? escapeHtml(value) : value;
        }
      }
      data[key] = value;
    }
    return data;
  }
}
