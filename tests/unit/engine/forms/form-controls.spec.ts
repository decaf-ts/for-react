/**
 * @module tests/unit/engine/forms/form-controls.spec
 * @description Snapshot-driven form control model used by the React form store.
 */
import {
  RgxAbstractControl,
  RgxFormArray,
  RgxFormControl,
  RgxFormGroup,
} from "../../../../src/lib/engine/form-controls";

describe("form controls model", () => {
  it("exports the form model classes and snapshot contract", () => {
    const control = new RgxFormControl("value");
    const group = new RgxFormGroup({ field: control });
    const array = new RgxFormArray([new RgxFormControl("item")]);
    expect(control).toBeInstanceOf(RgxAbstractControl);
    expect(group).toBeInstanceOf(RgxAbstractControl);
    expect(array).toBeInstanceOf(RgxAbstractControl);
    expect(group.parent).toBeNull();
    expect(control.root).toBe(group);
    expect(control.updateOn).toBe("change");
    const snapshot = control.getSnapshot();
    expect(snapshot).toEqual({
      value: "value",
      errors: null,
      valid: true,
      invalid: false,
      disabled: false,
      enabled: true,
      dirty: false,
      pristine: true,
      touched: false,
      untouched: true,
      status: "VALID",
    });
    expect(typeof control.getRawValue).toBe("function");
    expect(typeof control.setValue).toBe("function");
    expect(typeof control.reset).toBe("function");
    expect(typeof control.disable).toBe("function");
    expect(typeof control.enable).toBe("function");
    expect(typeof control.markAsDirty).toBe("function");
    expect(typeof control.markAsPristine).toBe("function");
    expect(typeof control.markAsTouched).toBe("function");
    expect(typeof control.markAsUntouched).toBe("function");
    expect(typeof control.setErrors).toBe("function");
    expect(typeof control.updateValueAndValidity).toBe("function");
    expect(typeof control.subscribe).toBe("function");
  });

  it("updates value dirty state snapshot and notifies subscribers once", () => {
    const control = new RgxFormControl("first");
    const initial = control.getSnapshot();
    expect(control.getSnapshot()).toBe(initial);
    const listener = jest.fn();
    const unsubscribe = control.subscribe(listener);
    control.setValue("second");
    expect(control.value).toBe("second");
    expect(control.dirty).toBe(true);
    expect(control.pristine).toBe(false);
    expect(control.errors).toBeNull();
    expect(control.valid).toBe(true);
    expect(listener).toHaveBeenCalledTimes(1);
    const updated = control.getSnapshot();
    expect(updated).not.toBe(initial);
    expect(Object.isFrozen(updated)).toBe(true);
    expect(updated.value).toBe("second");
    expect(control.getSnapshot()).toBe(updated);
    listener.mockClear();
    control.markAsTouched();
    expect(listener).toHaveBeenCalledTimes(1);
    expect(control.getSnapshot().touched).toBe(true);
    control.markAsPristine();
    control.markAsUntouched();
    expect(control.pristine).toBe(true);
    expect(control.untouched).toBe(true);
    listener.mockClear();
    unsubscribe();
    control.setValue("third");
    expect(listener).not.toHaveBeenCalled();
  });

  it("marks disabled controls and descendants with the disabled status", () => {
    const first = new RgxFormControl("a");
    const second = new RgxFormControl("b");
    const group = new RgxFormGroup({ first, second });
    group.disable();
    expect(group.status).toBe("DISABLED");
    expect(group.disabled).toBe(true);
    expect(first.disabled).toBe(true);
    expect(first.status).toBe("DISABLED");
    expect(first.getSnapshot().disabled).toBe(true);
    expect(second.status).toBe("DISABLED");
    group.enable();
    expect(group.status).toBe("VALID");
    expect(first.status).toBe("VALID");
    expect(first.disabled).toBe(false);
    expect(second.disabled).toBe(false);
    const array = new RgxFormArray([new RgxFormControl("x")]);
    array.disable();
    expect(array.at(0)?.disabled).toBe(true);
    expect(array.at(0)?.status).toBe("DISABLED");
    array.enable();
    expect(array.at(0)?.disabled).toBe(false);
    expect(array.at(0)?.status).toBe("VALID");
  });

  it("runs validators on updateValueAndValidity and respects updateOn", () => {
    const validator = jest.fn((control: RgxAbstractControl) =>
      control.value === "" ? { required: true } : null
    );
    const blurred = new RgxFormControl("ok", {
      validators: validator,
      updateOn: "blur",
    });
    validator.mockClear();
    blurred.setValue("");
    expect(validator).not.toHaveBeenCalled();
    expect(blurred.errors).toBeNull();
    blurred.updateValueAndValidity();
    expect(validator).toHaveBeenCalledTimes(1);
    expect(blurred.errors).toEqual({ required: true });
    expect(blurred.invalid).toBe(true);
    const submitted = new RgxFormControl("ok", {
      validators: validator,
      updateOn: "submit",
    });
    validator.mockClear();
    submitted.setValue("");
    expect(validator).not.toHaveBeenCalled();
    submitted.updateValueAndValidity();
    expect(submitted.errors).toEqual({ required: true });
    const changing = new RgxFormControl("ok", {
      validators: validator,
      updateOn: "change",
    });
    validator.mockClear();
    changing.setValue("");
    expect(validator).toHaveBeenCalledTimes(1);
    expect(changing.errors).toEqual({ required: true });
  });

  it("resolves group and array values dot paths and structural operations", () => {
    const array = new RgxFormArray([new RgxFormControl("a")]);
    array.insert(0, new RgxFormControl("z"));
    expect(array.value).toEqual(["z", "a"]);
    expect(array.get("0")?.value).toBe("z");
    expect(array.get("1")?.value).toBe("a");
    array.push(new RgxFormControl("b"));
    expect(array.length).toBe(3);
    array.removeAt(1);
    expect(array.value).toEqual(["z", "b"]);
    const group = new RgxFormGroup({});
    group.addControl("name", new RgxFormControl("Ada"));
    group.addControl("items", array);
    expect(group.value).toEqual({ name: "Ada", items: ["z", "b"] });
    expect(group.get("name")?.value).toBe("Ada");
    expect(group.get("items.1")?.value).toBe("b");
    expect(group.get(["items", 0])?.value).toBe("z");
    expect(group.contains("name")).toBe(true);
    expect(group.contains("missing")).toBe(false);
    group.removeControl("name");
    expect(group.contains("name")).toBe(false);
    expect(group.get("name")).toBeNull();
  });

  it("aggregates validity from enabled children and reaches the root", () => {
    const validator = (control: RgxAbstractControl) =>
      control.value === "bad" ? { invalid: true } : null;
    const good = new RgxFormControl("good", {
      validators: [validator],
    });
    const bad = new RgxFormControl("bad", {
      validators: [validator],
    });
    const inner = new RgxFormGroup({ good, bad });
    const outer = new RgxFormGroup({ inner });
    expect(inner.valid).toBe(false);
    expect(inner.invalid).toBe(true);
    expect(outer.valid).toBe(false);
    expect(bad.root).toBe(outer);
    expect(good.root).toBe(outer);
    bad.disable();
    expect(inner.valid).toBe(true);
    expect(outer.valid).toBe(true);
    bad.enable();
    expect(inner.valid).toBe(false);
  });

  it("notifies group and array subscribers once per setValue and respects emitEvent false", () => {
    const group = new RgxFormGroup({
      a: new RgxFormControl("a"),
      b: new RgxFormControl("b"),
    });
    const listener = jest.fn();
    group.subscribe(listener);
    group.setValue({ a: "x", b: "y" });
    expect(listener).toHaveBeenCalledTimes(1);
    expect(group.value).toEqual({ a: "x", b: "y" });
    listener.mockClear();
    group.setValue({ a: "x", b: "y" }, { emitEvent: false });
    expect(listener).not.toHaveBeenCalled();
    expect(group.value).toEqual({ a: "x", b: "y" });

    const one = new RgxFormGroup({ one: new RgxFormControl("a") });
    const oneListener = jest.fn();
    one.subscribe(oneListener);
    one.setValue({ one: "b" });
    expect(oneListener).toHaveBeenCalledTimes(1);
    oneListener.mockClear();
    one.setValue({ one: "b" }, { emitEvent: false });
    expect(oneListener).not.toHaveBeenCalled();

    const array = new RgxFormArray([
      new RgxFormControl("a"),
      new RgxFormControl("b"),
    ]);
    const arrayListener = jest.fn();
    array.subscribe(arrayListener);
    array.setValue(["x", "y"]);
    expect(arrayListener).toHaveBeenCalledTimes(1);
    expect(array.value).toEqual(["x", "y"]);
    arrayListener.mockClear();
    array.setValue(["z", "w"], { emitEvent: false });
    expect(arrayListener).not.toHaveBeenCalled();
    expect(array.value).toEqual(["z", "w"]);

    const inner = new RgxFormGroup({ c: new RgxFormControl("c") });
    const outer = new RgxFormGroup({ inner });
    const outerListener = jest.fn();
    outer.subscribe(outerListener);
    inner.setValue({ c: "d" });
    expect(outerListener).toHaveBeenCalledTimes(1);
    outerListener.mockClear();
    inner.setValue({ c: "e" }, { emitEvent: false });
    expect(outerListener).not.toHaveBeenCalled();
  });

  it("resets a control to empty value and pristine untouched state", () => {
    const control = new RgxFormControl("", {
      validators: [(candidate) =>
        candidate.value ? null : { required: true }],
    });
    expect(control.invalid).toBe(true);
    control.markAsDirty();
    control.markAsTouched();
    control.setErrors({ manual: true });
    control.reset();
    expect(control.value).toBeNull();
    expect(control.pristine).toBe(true);
    expect(control.untouched).toBe(true);
    expect(control.errors).toBeNull();
    expect(control.valid).toBe(true);
    expect(control.getSnapshot()).toMatchObject({
      value: null,
      errors: null,
      valid: true,
      pristine: true,
      untouched: true,
    });
  });
});
