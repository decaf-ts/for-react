/**
 * @module tests/unit/engine/forms/validator-factory.spec
 * @description Control-based validator factory: resolution, proxies, messages and legacy wrappers.
 */
import {
  DEFAULT_PATTERNS,
  model,
  Model,
  Validation,
  ValidationKeys,
  type ModelArg,
} from "@decaf-ts/decorator-validation";
import {
  HTML5InputTypes,
  type FieldProperties,
} from "@decaf-ts/ui-decorators";
import { ValidatorFactory } from "../../../../src/lib/engine/ValidatorFactory";
import {
  RgxFormControl,
  RgxFormGroup,
} from "../../../../src/lib/engine/form-controls";

function field(properties: Partial<FieldProperties> = {}): FieldProperties {
  return {
    name: "field",
    path: "field",
    value: "",
    ...properties,
    type: (properties.type ?? "text") as FieldProperties["type"],
  } as FieldProperties;
}

function control(value: unknown): RgxFormControl {
  return new RgxFormControl(value);
}

function group(values: Record<string, unknown>): RgxFormGroup {
  const controls: Record<string, RgxFormControl> = {};
  for (const [name, value] of Object.entries(values))
    controls[name] = new RgxFormControl(value);
  return new RgxFormGroup(controls);
}

@model()
class ProbeModel extends Model {
  name?: string;

  constructor(e?: ModelArg<Record<string, unknown>>) {
    super(e);
  }
}

describe("ValidatorFactory", () => {
  it("rejects an unknown validation key", () => {
    expect(() =>
      ValidatorFactory.spawn(field(), "unknown-validator")
    ).toThrow("Unsupported custom validation");
  });

  it("maps required min max minlength maxlength pattern and step metadata", () => {
    const required = ValidatorFactory.spawn(
      field({ required: true }),
      ValidationKeys.REQUIRED
    );
    expect(required(control(""))).toEqual({ [ValidationKeys.REQUIRED]: true });
    expect(required(control("value"))).toBeNull();

    const min = ValidatorFactory.spawn(
      field({ type: HTML5InputTypes.NUMBER, min: 5 } as Partial<FieldProperties>),
      ValidationKeys.MIN
    );
    expect(min(control(4))).toEqual({ [ValidationKeys.MIN]: true });
    expect(min(control(5))).toBeNull();

    const max = ValidatorFactory.spawn(
      field({ type: HTML5InputTypes.NUMBER, max: 100 } as Partial<FieldProperties>),
      ValidationKeys.MAX
    );
    expect(max(control(101))).toEqual({ [ValidationKeys.MAX]: true });
    expect(max(control(100))).toBeNull();

    const minLength = ValidatorFactory.spawn(
      field({ [ValidationKeys.MIN_LENGTH]: 5 } as Partial<FieldProperties>),
      ValidationKeys.MIN_LENGTH
    );
    expect(minLength(control("abcd"))).toEqual({
      [ValidationKeys.MIN_LENGTH]: true,
    });
    expect(minLength(control("abcde"))).toBeNull();

    const maxLength = ValidatorFactory.spawn(
      field({ [ValidationKeys.MAX_LENGTH]: 5 } as Partial<FieldProperties>),
      ValidationKeys.MAX_LENGTH
    );
    expect(maxLength(control("abcdef"))).toEqual({
      [ValidationKeys.MAX_LENGTH]: true,
    });
    expect(maxLength(control("abcde"))).toBeNull();

    const pattern = ValidatorFactory.spawn(
      field({ pattern: "^[A-Z]+$" }),
      ValidationKeys.PATTERN
    );
    expect(pattern(control("lowercase"))).toEqual({
      [ValidationKeys.PATTERN]: true,
    });
    expect(pattern(control("UPPERCASE"))).toBeNull();

    const step = ValidatorFactory.spawn(
      field({ type: HTML5InputTypes.NUMBER, step: 5 } as Partial<FieldProperties>),
      ValidationKeys.STEP
    );
    expect(step(control(12))).toEqual({ [ValidationKeys.STEP]: true });
    expect(step(control(15))).toBeNull();
    expect(step(control(0))).toBeNull();
  });

  it("maps pattern-backed field types email url password to their validators", () => {
    const email = ValidatorFactory.spawn(
      field({ type: HTML5InputTypes.EMAIL }),
      ValidationKeys.TYPE
    );
    expect(email(control("not-an-email"))).toEqual({
      [ValidationKeys.EMAIL]: true,
    });
    expect(email(control("person@example.test"))).toBeNull();

    const url = ValidatorFactory.spawn(
      field({ type: HTML5InputTypes.URL }),
      ValidationKeys.TYPE
    );
    expect(url(control("not-a-url"))).toEqual({ [ValidationKeys.URL]: true });
    expect(url(control("https://example.test"))).toBeNull();

    const password = ValidatorFactory.spawn(
      field({ type: HTML5InputTypes.PASSWORD }),
      ValidationKeys.TYPE
    );
    expect(password(control("weak"))).toEqual({
      [ValidationKeys.PASSWORD]: true,
    });
    expect(password(control("Str0ng!pw"))).toBeNull();
  });

  it("resolves checkbox and array field types to string and boolean checkbox values", () => {
    expect(
      ValidatorFactory.getFieldType(HTML5InputTypes.CHECKBOX)
    ).toBe("string");
    expect(ValidatorFactory.getFieldType(Array.name)).toBe("string");
    expect(
      ValidatorFactory.getFieldType("text", undefined, undefined, "email")
    ).toBe("email");

    const checkbox = ValidatorFactory.spawn(
      field({ type: HTML5InputTypes.CHECKBOX }),
      ValidationKeys.TYPE
    );
    expect(checkbox(control(true))).toBeNull();
    expect(checkbox(control(false))).toBeNull();
    expect(checkbox(control("true"))).toBeNull();
  });

  it("parses values by type and reports blank unparseable values absent", () => {
    expect(
      ValidatorFactory.getFieldValue(
        control(null),
        HTML5InputTypes.DATE,
        field({ type: HTML5InputTypes.DATE })
      )
    ).toBeUndefined();
    expect(
      ValidatorFactory.getFieldValue(
        control(undefined),
        HTML5InputTypes.TEXT,
        field()
      )
    ).toBeUndefined();
    expect(
      ValidatorFactory.getFieldValue(
        control("   "),
        HTML5InputTypes.DATE,
        field({ type: HTML5InputTypes.DATE })
      )
    ).toBeUndefined();
    expect(
      ValidatorFactory.getFieldValue(
        control("5"),
        HTML5InputTypes.NUMBER,
        field({ type: HTML5InputTypes.NUMBER } as Partial<FieldProperties>)
      )
    ).toBe(5);
    expect(
      ValidatorFactory.getFieldValue(
        control("2026-01-02"),
        HTML5InputTypes.DATE,
        field({ type: HTML5InputTypes.DATE })
      )
    ).toBeInstanceOf(Date);
  });

  it("applies validationMessage only to the own type or subtype validator", () => {
    const subtype = ValidatorFactory.spawn(
      field({ subType: "email", validationMessage: "Invalid email" }),
      ValidationKeys.TYPE
    );
    expect(subtype(control("not-an-email"))).toEqual({
      email: "Invalid email",
    });
    expect(subtype(control("person@example.test"))).toBeNull();

    const ownType = ValidatorFactory.spawn(
      field({
        type: HTML5InputTypes.EMAIL,
        validationMessage: "Please enter a valid email address",
      }),
      ValidationKeys.TYPE
    );
    expect(ownType(control("not-an-email"))).toEqual({
      email: "Please enter a valid email address",
    });
    expect(ownType(control("person@example.test"))).toBeNull();

    const required = ValidatorFactory.spawn(
      field({ required: true, validationMessage: "must not leak" }),
      ValidationKeys.REQUIRED
    );
    expect(required(control(""))).toEqual({
      [ValidationKeys.REQUIRED]: true,
    });
    expect(required(control("value"))).toBeNull();

    const nonString = ValidatorFactory.spawn(
      field({
        type: HTML5InputTypes.EMAIL,
        validationMessage: ["first", "second"] as unknown as string,
      }),
      ValidationKeys.TYPE
    );
    expect(nonString(control("not-an-email"))).toEqual({
      [ValidationKeys.EMAIL]: true,
    });
  });

  it("resolves the TypeValidator and customTypes path without translation", () => {
    const numeric = ValidatorFactory.spawn(
      field({ type: "number" } as Partial<FieldProperties>),
      ValidationKeys.TYPE
    );
    expect(numeric(control(5))).toBeNull();
    expect(numeric(control("5"))).toBeNull();
    const text = ValidatorFactory.spawn(
      field({ type: "text" }),
      ValidationKeys.TYPE
    );
    expect(text(control(true))).toEqual({ [ValidationKeys.TYPE]: true });
    expect(text(control("ok"))).toBeNull();

    const { validatorKey, props } = ValidatorFactory.resolveValidatorKeyProps(
      ValidationKeys.TYPE,
      "text",
      {
        type: "text",
        customTypes: [ProbeModel],
      } as unknown as FieldProperties,
      undefined
    );
    expect(validatorKey).toBe(ValidationKeys.TYPE);
    expect(props["customTypes"]).toEqual([ProbeModel]);
    expect(props["type"]).toBe("text");

    const custom = ValidatorFactory.spawn(
      { customTypes: [ProbeModel] } as unknown as FieldProperties,
      ValidationKeys.TYPE
    );
    expect(custom(control(new ProbeModel({ name: "x" })))).toBeNull();
    expect(custom(control({ name: "x" }))).toBeTruthy();
    expect(custom(control("nope"))).toBeTruthy();
    expect(custom(control(undefined))).toBeNull();
    expect(custom(control(null))).toBeNull();
  });

  it("resolves comparison validators through the parent group proxy", () => {
    const form = group({ password: "same", confirmation: "different" });
    const equals = ValidatorFactory.spawn(
      field({ equals: "password" }),
      ValidationKeys.EQUALS
    );
    const confirmation = form.get("confirmation") as RgxFormControl;
    expect(equals(confirmation)).toEqual({ [ValidationKeys.EQUALS]: true });
    confirmation.setValue("same");
    expect(equals(confirmation)).toBeNull();

    const nested = new RgxFormGroup({
      password: new RgxFormControl("Str0ng!pw"),
      user: new RgxFormGroup({ secret: new RgxFormControl("other") }),
    });
    const dotted = ValidatorFactory.spawn(
      field({ equals: "user.secret" }),
      ValidationKeys.EQUALS
    );
    const password = nested.get("password") as RgxFormControl;
    expect(dotted(password)).toEqual({ [ValidationKeys.EQUALS]: true });
    (
      (nested.get("user") as RgxFormGroup).get("secret") as RgxFormControl
    ).setValue("Str0ng!pw");
    expect(dotted(password)).toBeNull();

    const diff = ValidatorFactory.spawn(
      field({ different: "username" }),
      ValidationKeys.DIFF
    );
    const diffForm = group({ username: "x", confirm: "x" });
    expect(diff(diffForm.get("confirm") as RgxFormControl)).toEqual({
      [ValidationKeys.DIFF]: true,
    });
  });

  it("catches a throwing validator and returns its failure message", () => {
    const validator = ValidatorFactory.spawn(
      field({ pattern: "[" }),
      ValidationKeys.PATTERN
    );
    const errors = validator(control("value")) as Record<string, unknown>;
    expect(errors).toBeTruthy();
    expect(String(errors[ValidationKeys.PATTERN])).toContain(
      "pattern validator failed to validate"
    );
  });

  it("exposes validator name and error map for message and boolean results", () => {
    const required = ValidatorFactory.spawn(
      field({ required: true }),
      ValidationKeys.REQUIRED
    );
    expect(required.name).toBe("requiredValidator");
    expect(required(control(""))).toEqual({ required: true });

    const email = ValidatorFactory.spawn(
      field({
        type: HTML5InputTypes.EMAIL,
        validationMessage: "Custom email message",
      }),
      ValidationKeys.TYPE
    );
    expect(email.name).toBe("typeValidator");
    expect(email(control("bad"))).toEqual({ email: "Custom email message" });

    const direct = ValidatorFactory.spawn(
      field({
        [ValidationKeys.EMAIL]: { pattern: DEFAULT_PATTERNS.EMAIL },
      } as Partial<FieldProperties>),
      ValidationKeys.EMAIL
    );
    expect(direct(control("not-an-email"))).toEqual({
      [ValidationKeys.EMAIL]: true,
    });
    expect(direct(control("person@example.test"))).toBeNull();
  });

  it("spawns a validator for every key registered in Validation keys", () => {
    const keys = Validation.keys();
    expect(keys.length).toBeGreaterThan(15);
    for (const key of keys) {
      expect(() => ValidatorFactory.spawn(field({ type: "text" }), key)).not.toThrow();
    }
  });

  it("keeps the legacy value validator for validatorsFromProps and supportedKeys", () => {
    expect(ValidatorFactory.supportedKeys()).toEqual(Validation.keys());

    const props = field({ required: true });
    const legacy = ValidatorFactory.spawn(props, ValidationKeys.REQUIRED);
    expect(
      (legacy as unknown as (value: unknown) => string | undefined)("")
    ).toBeDefined();
    expect(
      (legacy as unknown as (value: unknown) => string | undefined)("John")
    ).toBeUndefined();

    const validator = ValidatorFactory.validatorsFromProps(props, [
      ValidationKeys.REQUIRED,
    ]);
    expect(validator("")).toBeDefined();
    expect(validator("ok")).toBeUndefined();
  });
});
