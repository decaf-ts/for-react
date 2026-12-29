import {
  ComparisonValidationKeys,
  DEFAULT_PATTERNS,
  PathProxy,
  PathProxyEngine,
  Primitives,
  Validation,
  ValidationKeys,
  Validator,
} from "@decaf-ts/decorator-validation";
import {
  FieldProperties,
  HTML5InputTypes,
  RenderingEngine,
  UIFunctionLike,
  UIKeys,
  parseValueByType,
} from "@decaf-ts/ui-decorators";
import { getLogger } from "../for-react-common.js";
import {
  RgxAbstractControl,
  RgxFormArray,
  RgxFormControl,
  RgxFormGroup,
  type RgxValidationErrors,
  type RgxValidatorFn,
} from "./form-controls.js";
import type { ComparisonValidationKey, KeyValue } from "./types.js";

const patternValidators: Record<string, RegExp> = {
  [ValidationKeys.PASSWORD]: DEFAULT_PATTERNS.PASSWORD.CHAR8_ONE_OF_EACH,
  [ValidationKeys.EMAIL]: DEFAULT_PATTERNS.EMAIL,
  [ValidationKeys.URL]: DEFAULT_PATTERNS.URL,
};

function translateToModelType(value: unknown): unknown {
  const translate = RenderingEngine.prototype.translate;
  return translate.call({} as RenderingEngine, value as string, false);
}

/**
 * @description Factory for building control validators from field metadata.
 * @summary Ports the for-angular validator resolution: it maps Decaf validation
 * keys and field types with their configured values, parses typed control values,
 * resolves parent-aware comparison validators through path proxies and formats
 * the resulting error maps. The legacy value predicate helpers stay available
 * as wrappers over the same resolution rules.
 * @class ValidatorFactory
 * @memberOf module:for-react
 * @example
 * ```typescript
 * const validator = ValidatorFactory.spawn({ type: "text", required: true }, "required");
 * const errors = validator(new RgxFormControl(""));
 * ```
 */
export class ValidatorFactory {
  /**
   * @description Extracts and parses the value from a form control.
   * @summary Returns `undefined` for `null` and `undefined`, parses the value
   * by field type otherwise, and treats a blank string rejected by the parser
   * as absent instead of throwing. A blank string the parser accepts keeps its
   * value so length constraints still apply.
   * @param {RgxAbstractControl} control - Control holding the value.
   * @param {string} fieldType - Declared field type.
   * @param {FieldProperties} fieldProps - Field properties used by the parser.
   * @return {unknown} The parsed value, or `undefined` when absent.
   */
  static getFieldValue(
    control: RgxAbstractControl,
    fieldType: string,
    fieldProps: FieldProperties
  ): unknown {
    const value = control.value;
    if (value === undefined || value === null) return undefined;
    try {
      return parseValueByType(
        fieldType,
        value as string | number,
        fieldProps
      );
    } catch (e) {
      if (
        typeof value === Primitives.STRING &&
        (value as string).trim() === ""
      )
        return undefined;
      throw e;
    }
  }

  /**
   * @description Resolves the effective field type from multiple type sources.
   * @summary Prefers `customTypes`, then `subType`, then `type`. Checkbox and
   * array fields resolve to `string` so the generic type validator accepts
   * their string payloads.
   * @param {string} [type] - Primary field type.
   * @param {string | string[]} [customTypes] - Custom type definition.
   * @param {unknown[] | UIFunctionLike} [options] - Available field options.
   * @param {string} [subType] - Secondary type definition.
   * @return {string} The resolved field type.
   */
  static getFieldType(
    type?: string,
    customTypes?: string | string[],
    options?: unknown[] | UIFunctionLike,
    subType?: string
  ): string {
    void options;
    const fieldType = (customTypes || subType || type) as string;
    if (
      fieldType === HTML5InputTypes.CHECKBOX ||
      fieldType === Array.name
    ) {
      return Primitives.STRING;
    }
    return fieldType;
  }

  /**
   * @description Creates a control validator for one validation key.
   * @summary Resolves the concrete validator from the field type and key,
   * parses the control value, builds the validator options with the parent
   * proxy and returns the error map or `null`. An unknown key throws
   * `Unsupported custom validation`; a throwing validator is logged and its
   * failure message returned under the resolved validator key. A string
   * `validationMessage` applies only to a `subType` type validator or the
   * field's own type validator. A raw value (not a control) keeps the legacy
   * value-validator path returning the error string or `undefined`.
   * @param {FieldProperties} fieldProps - Field metadata.
   * @param {string} key - Validation key to spawn.
   * @return {RgxValidatorFn} Control validator named `${key}Validator`.
   * @throws {Error} When the key is not a registered validation key.
   */
  static spawn(fieldProps: FieldProperties, key: string): RgxValidatorFn {
    if (!Validation.keys().includes(key)) {
      throw new Error("Unsupported custom validation");
    }
    const validatorFn = ((
      input: RgxAbstractControl | unknown
    ): RgxValidationErrors | null | string | undefined => {
      if (!(input instanceof RgxAbstractControl)) {
        const legacy = ValidatorFactory.runValidator(
          fieldProps,
          key,
          new RgxFormControl(input)
        );
        return legacy.errs || undefined;
      }
      const { validatorKey, props, errs, thrown } =
        ValidatorFactory.runValidator(fieldProps, key, input);
      if (thrown) return { [validatorKey]: errs };
      return errs
        ? { [validatorKey]: props?.["message"] ? errs : true }
        : null;
    }) as RgxValidatorFn;

    Object.defineProperty(validatorFn, "name", {
      value: `${key}Validator`,
    });

    return validatorFn;
  }

  /**
   * @description Runs one validation against a control.
   * @summary Shared core of the control and legacy validator paths.
   * @param {FieldProperties} fieldProps - Field metadata.
   * @param {string} key - Validation key.
   * @param {RgxAbstractControl} control - Control being validated.
   * @return {{ validatorKey: string; props: KeyValue; errs?: string; thrown: boolean }}
   * Resolved key, options, raw error string and throw flag.
   * @private
   */
  private static runValidator(
    fieldProps: FieldProperties,
    key: string,
    control: RgxAbstractControl
  ): {
    validatorKey: string;
    props: KeyValue;
    errs?: string;
    thrown: boolean;
  } {
    const { type, customTypes, options, subType } = fieldProps || {};
    const declaredType = ValidatorFactory.getFieldType(
      type,
      customTypes,
      options,
      subType
    );
    const fieldType =
      declaredType === Primitives.STRING &&
      type === HTML5InputTypes.CHECKBOX &&
      typeof control.value === "boolean"
        ? Primitives.BOOLEAN
        : declaredType;
    const customValidator = key === UIKeys.TYPE && subType;
    const validationMessage = fieldProps?.validationMessage;
    const ownType =
      key === UIKeys.TYPE &&
      !subType &&
      typeof validationMessage === "string";
    const { validatorKey, props } =
      ValidatorFactory.resolveValidatorKeyProps(
        key,
        fieldType,
        fieldProps,
        customValidator ? (subType as string) : undefined
      );
    const validator = Validation.get(validatorKey) as Validator;
    const value =
      key === ValidationKeys.TYPE && customTypes !== undefined
        ? (control.value ?? undefined)
        : ValidatorFactory.getFieldValue(control, fieldType, fieldProps);
    const proxy = ValidatorFactory.getValidatorProxy(
      control,
      key as ComparisonValidationKey
    );
    let errs: string | undefined;
    try {
      if (validationMessage && (customValidator || ownType)) {
        Object.assign(props, { message: validationMessage });
      }
      errs = validator.hasErrors(value, props, proxy);
    } catch (e: unknown) {
      errs = `${key} validator failed to validate: ${e}`;
      getLogger(ValidatorFactory).error(errs);
      return { validatorKey, props, errs, thrown: true };
    }
    return { validatorKey, props, errs, thrown: false };
  }

  /**
   * @description Retrieves the value used to configure a validator.
   * @summary Uses the resolved checkbox type when a type validation would
   * otherwise read a conflicting field property.
   * @param {string} key - Validation key being resolved.
   * @param {string} type - Field type declared by the component.
   * @param {FieldProperties} fieldProps - Field properties carrying validation values.
   * @return {unknown} Value passed to the validator configuration.
   */
  static getValidatorValue(
    key: string,
    type: string,
    fieldProps: FieldProperties
  ): unknown {
    return key === ValidationKeys.TYPE &&
      HTML5InputTypes.CHECKBOX &&
      fieldProps[key as keyof FieldProperties] !== type
      ? type
      : fieldProps[key as keyof FieldProperties];
  }

  /**
   * @description Determines whether validation resolves from the field type.
   * @summary Selects type-based resolution for custom types and built-in
   * pattern-backed input types.
   * @param {string} key - Validation key to evaluate.
   * @param {string} type - Field type declared by the component.
   * @param {string | undefined} customTypes - Optional custom type definition.
   * @return {boolean} `true` when type-based validation applies.
   */
  static isTypeBasedValidation(
    key: string,
    type: string,
    customTypes: string | undefined
  ): boolean {
    return (
      key === ValidationKeys.TYPE &&
      ((typeof customTypes === Primitives.STRING &&
        HTML5InputTypes.TEXT !== customTypes) ||
        Object.keys(patternValidators).includes(type))
    );
  }

  /**
   * @description Creates the proxy passed to a validator for sibling lookups.
   * @summary Comparison validators proxy the control's parent group or array so
   * dotted sibling paths resolve; every other key gets an empty proxy.
   * @param {RgxAbstractControl} control - Control being validated.
   * @param {ComparisonValidationKey} key - Validation key.
   * @return {PathProxy<unknown>} Proxy over the parent container or an empty one.
   */
  static getValidatorProxy(
    control: RgxAbstractControl | RgxFormGroup,
    key: ComparisonValidationKey
  ): PathProxy<unknown> {
    const empty = ValidatorFactory.createProxy(
      {} as unknown as RgxAbstractControl
    );
    if (Object.values(ComparisonValidationKeys).includes(key)) {
      const target =
        control instanceof RgxFormGroup || control instanceof RgxFormArray
          ? control
          : control.parent;
      return ValidatorFactory.createProxy(target as RgxFormGroup);
    }
    return empty;
  }

  /**
   * @description Wraps a control or group in a path proxy.
   * @summary Exposes leaf values and child controls so Decaf comparison
   * validators resolve dotted paths and parent traversal.
   * @param {RgxAbstractControl | RgxFormGroup} control - Control or group to wrap.
   * @return {PathProxy<unknown>} Path proxy over the control tree.
   */
  static createProxy(
    control: RgxAbstractControl | RgxFormGroup
  ): PathProxy<unknown> {
    return PathProxyEngine.create(control as RgxAbstractControl, {
      getValue(target: RgxAbstractControl, prop: string): unknown {
        if (target instanceof RgxFormControl) return target.value;
        if (target instanceof RgxFormGroup) {
          const child = target.controls[prop];
          return child instanceof RgxFormControl ? child.value : child;
        }
        if (target instanceof RgxFormArray) {
          const child =
            target.controls[Number(prop)] ??
            (target.controls as unknown as KeyValue)[prop];
          return child instanceof RgxFormControl ? child.value : child;
        }
        return (target as unknown as KeyValue)?.[prop];
      },
      getParent(target: RgxAbstractControl) {
        return (target as unknown as { parent?: unknown })?.parent;
      },
      ignoreUndefined: true,
      ignoreNull: true,
    }) as PathProxy<unknown>;
  }

  /**
   * @description Resolves the concrete validator key and its options.
   * @summary Type-based validation selects the field type as validator key;
   * the `customTypes` path passes `customTypes` straight to the TypeValidator
   * with the raw type value and skips engine translation.
   * @param {string} key - Validation key, such as `type` or `required`.
   * @param {string} type - Field type declared by the component.
   * @param {FieldProperties} fieldProps - Field properties carrying values.
   * @param {string} [customTypes] - Optional custom type definition.
   * @return {{ validatorKey: string; props: KeyValue }} Resolved key and options.
   */
  static resolveValidatorKeyProps(
    key: string,
    type: string,
    fieldProps: FieldProperties,
    customTypes: string | undefined = undefined
  ): { validatorKey: string; props: KeyValue } {
    const isTypeBased = ValidatorFactory.isTypeBasedValidation(
      key,
      type,
      customTypes
    );
    const validatorKey = isTypeBased ? type : key;
    const value = ValidatorFactory.getValidatorValue(key, type, fieldProps);
    if (
      key === ValidationKeys.TYPE &&
      fieldProps?.["customTypes"] !== undefined
    ) {
      return {
        validatorKey,
        props: {
          [ValidationKeys.TYPE]: value,
          customTypes: fieldProps["customTypes"],
        },
      };
    }
    const props = ValidatorFactory.getValidatorProps(
      validatorKey,
      type,
      isTypeBased,
      value
    );
    return { validatorKey, props };
  }

  /**
   * @description Builds the options object passed to a validator.
   * @summary Translates generic type expectations and attaches the matching
   * pattern for pattern-backed field types.
   * @param {string} validatorKey - Resolved validator key.
   * @param {string} type - Field type used for pattern lookup.
   * @param {boolean} isTypeBased - Whether validation came from a field type.
   * @param {unknown} value - Configured value.
   * @return {KeyValue} Validator options.
   */
  static getValidatorProps(
    validatorKey: string,
    type: string,
    isTypeBased: boolean,
    value: unknown
  ): KeyValue {
    return {
      [validatorKey]:
        !isTypeBased && validatorKey === ValidationKeys.TYPE
          ? translateToModelType(value)
          : value,
      ...(isTypeBased && {
        [ValidationKeys.PATTERN]: patternValidators[type],
      }),
    };
  }

  /**
   * @description Lists the validation keys supported by the factory.
   * @summary Proxies the keys registered on decaf {@link Validation}.
   * @return {string[]} Supported validation keys.
   */
  static supportedKeys(): string[] {
    return Validation.keys();
  }

  /**
   * @description Builds a legacy value predicate from validation keys.
   * @summary Spawns one validator per key and composes them so the first
   * reported error string is returned, or `undefined` when all pass. Kept for
   * the legacy component and form-service paths until R10/R11/R13.
   * @param {Partial<FieldProperties>} fieldProps - Shared field metadata.
   * @param {string[]} keys - Validation keys to compose.
   * @return {(value: unknown) => string | undefined} Legacy value predicate.
   */
  static validatorsFromProps(
    fieldProps: Partial<FieldProperties>,
    keys: string[]
  ): (value: unknown) => string | undefined {
    const validators = keys.map((key) =>
      ValidatorFactory.spawn(fieldProps as FieldProperties, key)
    );
    return (value: unknown) => {
      for (const validator of validators) {
        const result = (validator as unknown as (v: unknown) => string | undefined)(
          value
        );
        if (result) return result;
      }
      return undefined;
    };
  }
}
