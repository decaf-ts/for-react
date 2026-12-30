import { HTML5InputTypes } from "@decaf-ts/ui-decorators";
import { ValidatorFactory } from "../../src/lib/engine/ValidatorFactory";
import { RgxFormService } from "../../src/lib/engine/RgxFormService";
import { RgxFormControl, RgxFormGroup } from "../../src/lib/engine/form-controls";

describe("form validation", () => {
  it("validates required fields", () => {
    const validator = ValidatorFactory.spawn(
      { name: "name", path: "name", type: HTML5InputTypes.TEXT, required: true },
      "required"
    );
    expect(validator("")).toBeDefined();
    expect(validator("Jane")).toBeUndefined();
  });

  it("validates email fields", () => {
    const validator = ValidatorFactory.spawn(
      { name: "email", path: "email", type: HTML5InputTypes.EMAIL, email: true } as never,
      "email"
    );
    expect(validator("not-an-email")).toBeDefined();
    expect(validator("jane@example.com")).toBeUndefined();
  });

  it("attaches composed validators to controls created from metadata props", () => {
    const form = new RgxFormGroup();
    RgxFormService.addControlFromProps(form, {
      name: "email",
      type: HTML5InputTypes.EMAIL,
      required: true,
      email: true,
    });
    const control = form.get("email") as RgxFormControl;
    expect(control.validators.length).toBeGreaterThan(0);
    control.setValue("");
    expect(control.valid).toBe(false);
    control.setValue("bad");
    expect(control.valid).toBe(false);
    control.setValue("jane@example.com");
    expect(control.valid).toBe(true);
  });

  it("reports the first failing validator", () => {
    const validator = ValidatorFactory.validatorsFromProps(
      { name: "code", path: "code", type: HTML5InputTypes.TEXT, required: true },
      ["required"]
    );
    expect(validator("")).toBeDefined();
    expect(validator("ok")).toBeUndefined();
  });
});
