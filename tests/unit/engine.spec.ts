import React from "react";
import { RgxComponentRegistry } from "../../src/lib/engine/ComponentRegistry";
import { RgxFormService } from "../../src/lib/engine/RgxFormService";
import { RgxFormControl, RgxFormGroup } from "../../src/lib/engine/form-controls";
import { ValidatorFactory } from "../../src/lib/engine/ValidatorFactory";
import { ControlFieldProps } from "../../src/lib/engine/types";
import { HTML5InputTypes } from "@decaf-ts/ui-decorators";
import { RgxRenderingEngine } from "../../src/lib/engine/RgxRenderingEngine";

describe("RgxComponentRegistry", () => {
  it("registers and retrieves components by tag", () => {
    const Comp = () => null;
    RgxRenderingEngine.registerComponent("test-comp", Comp);
    expect(RgxComponentRegistry.get("test-comp")).toBe(Comp);
  });
});

describe("RgxRenderingEngine", () => {
  it("renders a field definition using the registry", () => {
    const Tag = ({ children }: { children?: React.ReactNode }) =>
      React.createElement("div", { "data-testid": "rendered" }, children);
    RgxRenderingEngine.registerComponent("demo", Tag);
    const engine = new RgxRenderingEngine();
    engine.initialize();

    const { root } = engine.renderRequest({
      id: "engine-spec-demo",
      source: {
        kind: "component",
        component: "demo",
        props: { name: "demoField" },
      } as never,
    });
    expect(root?.tag).toBe("demo");
    expect(root?.props["name"]).toBe("demoField");
  });
});

describe("RgxFormService", () => {
  it("stores and parses control values", () => {
    const form = new RgxFormGroup();
    const control: ControlFieldProps = {
      name: "age",
      type: HTML5InputTypes.NUMBER,
      defaultValue: "42",
    };
    RgxFormService.addControlFromProps(form, control);
    form.get("age")!.setValue("10");

    const parsed = RgxFormService.getFormData(form);
    expect(parsed.age).toBe(10);
  });

  it("supports nested child forms via childOf", () => {
    const root = new RgxFormGroup();
    RgxFormService.addControlFromProps(root, {
      name: "city",
      type: HTML5InputTypes.TEXT,
      value: "Paris",
      childOf: "address",
    });

    const values = RgxFormService.getFormData(root);
    expect((values as any).address.city).toBe("Paris");
  });

  it("attaches validateFn when validation keys are present", () => {
    const form = new RgxFormGroup();
    RgxFormService.addControlFromProps(form, {
      name: "email",
      type: HTML5InputTypes.EMAIL,
      required: true,
    });
    const control = form.get("email") as RgxFormControl;
    expect(control.validators.length).toBeGreaterThan(0);
    control.setValue("john@example.com");
    expect(control.valid).toBe(true);
    control.setValue("");
    expect(control.valid).toBe(false);
  });
});

describe("ValidatorFactory", () => {
  it("returns a validator that reports errors for required fields", () => {
    const props: ControlFieldProps = {
      name: "firstName",
      type: HTML5InputTypes.TEXT,
      required: true,
      // validator factory uses fieldProps to inspect validations
      rendererId: "x",
    };
    const validator = ValidatorFactory.spawn(props, "required");
    expect(validator("John")).toBeUndefined();
    expect(validator("")).toBeDefined();
  });
});
