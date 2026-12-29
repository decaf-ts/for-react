/**
 * @module tests/unit/engine/forms/form-service.spec
 * @description Form service helpers, placement, validation, reset and seed rules.
 */
import { OperationKeys } from "@decaf-ts/db-decorators";
import {
  model,
  Model,
  required,
  type ModelArg,
} from "@decaf-ts/decorator-validation";
import {
  HTML5InputTypes,
  type FieldProperties,
} from "@decaf-ts/ui-decorators";
import { RgxFormService } from "../../../../src/lib/engine/RgxFormService";
import {
  RgxFormArray,
  RgxFormControl,
  RgxFormGroup,
} from "../../../../src/lib/engine/form-controls";
import type { IFormComponentProperties } from "../../../../src/lib/engine/interfaces";

@model()
class CoercionModel extends Model {
  count!: number;
  name!: string;
  birthday!: Date;
  @required()
  agree!: boolean;
  @required()
  legacy!: string;

  constructor(args: ModelArg<CoercionModel> = {}) {
    super(args);
  }
}

/** Builds a registered field through the public form-construction API. */
function controlFor(props: Record<string, unknown>): RgxFormControl {
  const name = String(props["name"] ?? "field");
  const path = String(props["path"] ?? name);
  const form = RgxFormService.addControlFromProps(new RgxFormGroup({}), {
    ...props,
    name,
    path,
  } as unknown as IFormComponentProperties) as RgxFormGroup;
  return form.get(name) as RgxFormControl;
}

describe("RgxFormService", () => {
  it("creates nested groups and a form array for multiple children", () => {
    const form = new RgxFormGroup({});
    RgxFormService.addControlFromProps(form, {
      name: "street",
      path: "address.street",
      childOf: "address",
      type: "text",
    } as IFormComponentProperties);
    expect(form.get("address")).toBeInstanceOf(RgxFormGroup);
    expect(form.get("address.street")).toBeInstanceOf(RgxFormControl);

    RgxFormService.addControlFromProps(
      form,
      {
        name: "qty",
        path: "rows.qty",
        childOf: "rows",
        type: "text",
      } as IFormComponentProperties,
      { multiple: true } as IFormComponentProperties
    );
    const rows = form.get("rows");
    expect(rows).toBeInstanceOf(RgxFormArray);
    expect((rows as RgxFormArray).at(0)?.get("qty")).toBeInstanceOf(
      RgxFormControl
    );
  });

  it("seeds display control values and omits empty keys for display elements", () => {
    const form = new RgxFormGroup({});
    RgxFormService.addControlFromProps(
      form,
      {
        name: "badge",
        path: "badge",
        type: "text",
        value: "active",
      } as IFormComponentProperties,
      undefined,
      true
    );
    RgxFormService.addControlFromProps(
      form,
      {
        name: "empty",
        path: "empty",
        type: "text",
      } as IFormComponentProperties,
      undefined,
      true
    );
    RgxFormService.addControlFromProps(
      form,
      {
        name: "zero",
        path: "zero",
        type: "number",
        value: 0,
      } as IFormComponentProperties,
      undefined,
      true
    );
    RgxFormService.addControlFromProps(
      form,
      {
        name: "flag",
        path: "flag",
        type: "checkbox",
        value: false,
      } as IFormComponentProperties,
      undefined,
      true
    );
    RgxFormService.addControlFromProps(
      form,
      {
        name: "blank",
        path: "blank",
        type: "text",
        value: "",
      } as IFormComponentProperties,
      undefined,
      true
    );

    expect(form.get("badge")).toBeInstanceOf(RgxFormControl);
    const data = RgxFormService.getFormData(form);
    expect(Object.keys(data)).not.toContain("empty");
    expect(data).toMatchObject({
      badge: "active",
      zero: 0,
      flag: false,
      blank: "",
    });
  });

  it("reports hasEmptyDisplay and markAsField and field precedence", () => {
    const form = new RgxFormGroup({});
    RgxFormService.addControlFromProps(
      form,
      {
        name: "badge",
        path: "badge",
        type: "text",
      } as IFormComponentProperties,
      undefined,
      true
    );
    const display = form.get("badge") as RgxFormControl;
    expect(RgxFormService.hasEmptyDisplay(form)).toBe(true);
    display.setValue("active");
    expect(RgxFormService.hasEmptyDisplay(form)).toBe(false);
    display.setValue(undefined);
    RgxFormService.markAsField(display);
    expect(RgxFormService.hasEmptyDisplay(form)).toBe(false);

    const displayFirst = new RgxFormGroup({});
    RgxFormService.addControlFromProps(
      displayFirst,
      { name: "code", path: "code", type: "text" } as IFormComponentProperties,
      undefined,
      true
    );
    RgxFormService.addControlFromProps(
      displayFirst,
      { name: "code", path: "code", type: "text" } as IFormComponentProperties,
      undefined,
      false
    );
    expect(Object.keys(RgxFormService.getFormData(displayFirst))).toContain(
      "code"
    );

    const fieldFirst = new RgxFormGroup({});
    RgxFormService.addControlFromProps(
      fieldFirst,
      { name: "code", path: "code", type: "text" } as IFormComponentProperties,
      undefined,
      false
    );
    RgxFormService.addControlFromProps(
      fieldFirst,
      { name: "code", path: "code", type: "text" } as IFormComponentProperties,
      undefined,
      true
    );
    expect(Object.keys(RgxFormService.getFormData(fieldFirst))).toContain(
      "code"
    );
  });

  it("registers and unregisters control props", () => {
    const control = new RgxFormControl("value");
    const props = {
      name: "value",
      path: "value",
      type: "text",
    } as FieldProperties;
    RgxFormService.register(control, props);
    expect(RgxFormService.getPropsFromControl(control)).toBe(props);
    expect(RgxFormService.unregister(control)).toBe(true);
    expect(RgxFormService.unregister(control)).toBe(false);
    expect(RgxFormService.getPropsFromControl(control)).toEqual({});
  });

  it("resets fields clears disabled and collection display values and keeps display outside collections", () => {
    const form = new RgxFormGroup({});
    RgxFormService.addControlFromProps(
      form,
      {
        name: "kept",
        path: "kept",
        type: "text",
        value: "stay",
      } as IFormComponentProperties,
      undefined,
      true
    );
    RgxFormService.addControlFromProps(
      form,
      {
        name: "dropped",
        path: "dropped",
        type: "text",
        value: "drop",
        disabled: true,
      } as IFormComponentProperties,
      undefined,
      true
    );
    RgxFormService.addControlFromProps(form, {
      name: "text",
      path: "text",
      type: "text",
      value: "hello",
    } as IFormComponentProperties);
    RgxFormService.addControlFromProps(
      form,
      {
        name: "status",
        path: "rows.status",
        childOf: "rows",
        type: "text",
        value: "open",
      } as IFormComponentProperties,
      { multiple: true } as IFormComponentProperties,
      true
    );
    const rows = form.get("rows") as RgxFormArray;
    const text = form.get("text") as RgxFormControl;
    text.markAsTouched();
    text.markAsDirty();
    text.setErrors({ manual: true });
    RgxFormService.reset(form);
    expect((form.get("kept") as RgxFormControl).value).toBe("stay");
    expect((form.get("dropped") as RgxFormControl).value).toBeUndefined();
    expect(text.value).toBe("");
    expect(text.pristine).toBe(true);
    expect(text.untouched).toBe(true);
    expect(text.errors).toBeNull();
    expect(
      (rows.at(0)?.get("status") as RgxFormControl).value
    ).toBeUndefined();
  });

  it("extracts nested and collection form data and drops untouched rows", () => {
    const form = new RgxFormGroup({});
    RgxFormService.addControlFromProps(form, {
      name: "street",
      path: "address.street",
      childOf: "address",
      type: "text",
      value: "Main",
    } as IFormComponentProperties);
    RgxFormService.addControlFromProps(
      form,
      {
        name: "tag",
        path: "tags.tag",
        childOf: "tags",
        type: "text",
        value: "alpha",
      } as IFormComponentProperties,
      { multiple: true } as IFormComponentProperties
    );
    const tags = form.get("tags") as RgxFormArray;
    RgxFormService.addGroupToParent(tags);
    expect(RgxFormService.getFormData(form)).toEqual({
      address: { street: "Main" },
      tags: [{ tag: "alpha" }],
    });
  });

  it("emits arrays or index objects for disabled arrays and omits empty groups", () => {
    const form = new RgxFormGroup({
      address: new RgxFormGroup({
        street: new RgxFormControl("Main"),
      }),
      items: new RgxFormArray([
        new RgxFormGroup({ name: new RgxFormControl("A") }),
        new RgxFormGroup({ name: new RgxFormControl("B") }),
      ]),
      empty: new RgxFormGroup({ value: new RgxFormControl("") }),
    });
    form.get("address")?.disable();
    form.get("items")?.disable();
    form.get("empty")?.disable();
    const data = RgxFormService.getFormData(form);
    expect(data).toEqual({
      address: { street: "Main" },
      items: { "0": { name: "A" }, "1": { name: "B" } },
    });
  });

  it("coerces number date checkbox and string values in form data", () => {
    const form = new RgxFormGroup({});
    RgxFormService.addControlFromProps(form, {
      name: "count",
      path: "count",
      type: HTML5InputTypes.NUMBER,
      value: "42",
    } as IFormComponentProperties);
    RgxFormService.addControlFromProps(form, {
      name: "name",
      path: "name",
      type: HTML5InputTypes.TEXT,
      value: "  Ada <b>L</b>  ",
    } as IFormComponentProperties);
    RgxFormService.addControlFromProps(form, {
      name: "birthday",
      path: "birthday",
      type: HTML5InputTypes.DATE,
      format: "yyyy-MM-dd",
      value: "2026-01-15",
    } as IFormComponentProperties);
    RgxFormService.addControlFromProps(form, {
      name: "agree",
      path: "agree",
      type: HTML5InputTypes.CHECKBOX,
      value: true,
    } as IFormComponentProperties);
    RgxFormService.addControlFromProps(form, {
      name: "legacy",
      path: "legacy",
      type: HTML5InputTypes.CHECKBOX,
      value: false,
    } as IFormComponentProperties);
    const data = RgxFormService.getFormData(form, new CoercionModel());
    expect(data).toEqual({
      count: 42,
      name: "Ada <b>L</b>",
      birthday: new Date("2026-01-15T00:00:00"),
      agree: true,
      legacy: "false",
    });
    expect(typeof data["count"]).toBe("number");
    expect(data["birthday"]).toBeInstanceOf(Date);
    expect(typeof data["legacy"]).toBe("string");
  });

  it("omits disabled simple controls and keeps disabled group and array arms", () => {
    const form = new RgxFormGroup({
      street: new RgxFormControl("Main St"),
      city: new RgxFormControl("Lisbon"),
    });
    form.get("city")?.disable();
    expect(RgxFormService.getFormData(form)).toEqual({ street: "Main St" });

    const nested = new RgxFormGroup({
      address: new RgxFormGroup({
        street: new RgxFormControl("Main St"),
      }),
      items: new RgxFormArray([
        new RgxFormGroup({ name: new RgxFormControl("A") }),
      ]),
      empty: new RgxFormGroup({ value: new RgxFormControl("") }),
    });
    nested.get("address")?.disable();
    nested.get("items")?.disable();
    nested.get("empty")?.disable();
    expect(RgxFormService.getFormData(nested)).toEqual({
      address: { street: "Main St" },
      items: { "0": { name: "A" } },
    });
  });

  it("places page controls in the page group and rejects a missing page", () => {
    const pages = new RgxFormArray([]);
    const parentProps = { pages: 2 } as IFormComponentProperties;
    RgxFormService.addControlFromProps(
      pages,
      {
        name: "first",
        path: "first",
        type: "text",
        page: 1,
      } as IFormComponentProperties,
      parentProps
    );
    RgxFormService.addControlFromProps(
      pages,
      {
        name: "second",
        path: "second",
        type: "text",
        page: 2,
      } as IFormComponentProperties,
      parentProps
    );
    expect(pages.length).toBe(2);
    expect((pages.at(0) as RgxFormGroup).get("first")).toBeInstanceOf(
      RgxFormControl
    );
    expect((pages.at(1) as RgxFormGroup).get("second")).toBeInstanceOf(
      RgxFormControl
    );
    expect(() =>
      RgxFormService.addControlFromProps(
        pages,
        {
          name: "orphan",
          path: "orphan",
          childOf: "other",
          type: "text",
        } as IFormComponentProperties,
        parentProps
      )
    ).toThrow("Property 'page' is required and greather than 0 on orphan");
  });

  it("validates fields marks touched and applies form array required rules", () => {
    const form = new RgxFormGroup({});
    RgxFormService.addControlFromProps(form, {
      name: "name",
      path: "name",
      type: "text",
      required: true,
    } as IFormComponentProperties);
    const name = form.get("name") as RgxFormControl;
    expect(name.valid).toBe(false);
    expect(RgxFormService.validateFields(form)).toBe(false);
    expect(name.touched).toBe(true);
    expect(name.dirty).toBe(true);
    expect(name.errors).not.toBeNull();
    name.setValue("Ada");
    expect(RgxFormService.validateFields(form)).toBe(true);

    const hidden = new RgxFormControl("");
    RgxFormService.register(hidden, {
      name: "hidden",
      path: "hidden",
      type: "text",
      visibility: { hidden: true },
    } as unknown as FieldProperties);
    expect(RgxFormService.validateFields(hidden)).toBe(true);
    expect(hidden.touched).toBe(false);

    const required = (control: RgxFormControl) =>
      control.value ? null : { required: true };
    const disabled = new RgxFormControl("", { validators: [required] });
    disabled.disable();
    expect(RgxFormService.validateFields(disabled)).toBe(true);

    const optionalField = new RgxFormControl("", { validators: [required] });
    const optionalRows = new RgxFormArray([
      new RgxFormGroup({ name: optionalField }),
    ]);
    optionalRows.componentProps = {
      isMultiple: true,
      required: false,
    } as unknown as RgxFormArray["componentProps"];
    expect(RgxFormService.validateFields(optionalRows)).toBe(true);
    expect(optionalRows.at(0)?.disabled).toBe(true);

    const requiredField = new RgxFormControl("", { validators: [required] });
    const requiredRows = new RgxFormArray([
      new RgxFormGroup({ name: requiredField }),
    ]);
    requiredRows.componentProps = {
      isMultiple: true,
      required: true,
    } as unknown as RgxFormArray["componentProps"];
    expect(RgxFormService.validateFields(requiredRows)).toBe(false);
    expect(requiredRows.at(0)?.disabled).toBe(false);
    expect(requiredField.touched).toBe(true);
  });

  it("omits an untouched trailing row and clones controls in addGroupToParent", () => {
    const form = new RgxFormGroup({});
    const parentProps = { multiple: true } as IFormComponentProperties;
    RgxFormService.addControlFromProps(
      form,
      {
        name: "qty",
        path: "rows.qty",
        childOf: "rows",
        type: "number",
        required: true,
        value: "5",
      } as IFormComponentProperties,
      parentProps
    );
    RgxFormService.addControlFromProps(
      form,
      {
        name: "status",
        path: "rows.status",
        childOf: "rows",
        type: "text",
        value: "open",
      } as IFormComponentProperties,
      parentProps,
      true
    );
    const rows = form.get("rows") as RgxFormArray;
    const original = rows.at(0) as RgxFormGroup;
    RgxFormService.addGroupToParent(rows);
    expect(rows.length).toBe(2);
    const cloned = rows.at(1) as RgxFormGroup;
    const clonedQty = cloned.get("qty") as RgxFormControl;
    const clonedStatus = cloned.get("status") as RgxFormControl;
    expect(clonedQty.value).toBe("");
    expect(clonedQty.validators.length).toBe(
      (original.get("qty") as RgxFormControl).validators.length
    );
    expect(clonedQty.validators.length).toBeGreaterThan(0);
    expect(clonedStatus.value).toBeUndefined();
    expect(RgxFormService.getFormData(form)["rows"]).toEqual([
      { qty: 5, status: "open" },
    ]);
  });

  it("rejects a duplicated primary key in a form array group", () => {
    const form = new RgxFormGroup({});
    const parentProps = {
      multiple: true,
      pk: "id",
    } as IFormComponentProperties;
    RgxFormService.addControlFromProps(
      form,
      {
        name: "id",
        path: "rows.id",
        childOf: "rows",
        type: "text",
        value: "dup",
      } as IFormComponentProperties,
      parentProps
    );
    const rows = form.get("rows") as RgxFormArray;
    RgxFormService.addGroupToParent(rows);
    (rows.at(1)?.get("id") as RgxFormControl).setValue("dup");
    expect(
      RgxFormService.isUniqueOnGroup(
        rows.at(1) as RgxFormGroup,
        OperationKeys.CREATE,
        1
      )
    ).toBe(false);
    (rows.at(1)?.get("id") as RgxFormControl).setValue("other");
    expect(
      RgxFormService.isUniqueOnGroup(
        rows.at(1) as RgxFormGroup,
        OperationKeys.CREATE,
        1
      )
    ).toBe(true);
  });

  it("omits hidden controls unless includeHidden and keeps zero and false seeds", () => {
    const form = new RgxFormGroup({});
    RgxFormService.addControlFromProps(form, {
      name: "visibleReq",
      path: "visibleReq",
      type: "text",
      required: true,
      value: "ok",
    } as IFormComponentProperties);
    RgxFormService.addControlFromProps(form, {
      name: "hiddenReq",
      path: "hiddenReq",
      type: "text",
      required: true,
      visibility: { hidden: true },
    } as unknown as IFormComponentProperties);
    RgxFormService.addControlFromProps(form, {
      name: "ignoredLegacyHidden",
      path: "ignoredLegacyHidden",
      type: "text",
      hidden: true,
      visibility: { hidden: false },
      value: "still-visible",
    } as unknown as IFormComponentProperties);
    RgxFormService.addControlFromProps(
      form,
      {
        name: "inheritedHidden",
        path: "inheritedHidden",
        type: "text",
        required: true,
      } as IFormComponentProperties,
      { visibility: { hidden: true } } as unknown as IFormComponentProperties
    );
    expect(form.get("hiddenReq")).toBeNull();
    expect(form.get("inheritedHidden")).toBeNull();
    expect(form.get("ignoredLegacyHidden")).toBeTruthy();
    expect(RgxFormService.validateFields(form)).toBe(true);
    expect(RgxFormService.getFormData(form)).toEqual({
      visibleReq: "ok",
      ignoredLegacyHidden: "still-visible",
    });

    const manualHidden = new RgxFormControl("");
    manualHidden.setErrors({ required: true });
    RgxFormService.register(manualHidden, {
      name: "manualHidden",
      path: "manualHidden",
      type: "text",
      visibility: { hidden: true },
    } as unknown as FieldProperties);
    expect(RgxFormService.validateFields(manualHidden)).toBe(true);
    expect(manualHidden.touched).toBe(false);
    const hiddenGroup = new RgxFormGroup({
      kept: new RgxFormControl("v"),
      manualHidden,
    });
    RgxFormService.register(hiddenGroup.get("kept")!, {
      name: "kept",
      path: "kept",
      type: "text",
    } as FieldProperties);
    expect(RgxFormService.getFormData(hiddenGroup)).toEqual({ kept: "v" });

    RgxFormService.addControlFromProps(
      form,
      {
        name: "optedIn",
        path: "optedIn",
        type: "text",
        required: true,
        visibility: { hidden: true },
      } as unknown as IFormComponentProperties,
      { includeHidden: true } as IFormComponentProperties
    );
    expect(form.get("optedIn")).toBeTruthy();
    expect(RgxFormService.validateFields(form)).toBe(false);
    form.get("optedIn")?.setValue("kept");
    expect(RgxFormService.validateFields(form)).toBe(true);
    expect(RgxFormService.getFormData(form)).toEqual({
      visibleReq: "ok",
      ignoredLegacyHidden: "still-visible",
      optedIn: "kept",
    });

    const seeds = new RgxFormGroup({});
    RgxFormService.addControlFromProps(seeds, {
      name: "visibleZero",
      path: "visibleZero",
      type: "number",
      value: 0,
    } as unknown as IFormComponentProperties);
    RgxFormService.addControlFromProps(seeds, {
      name: "visibleFalse",
      path: "visibleFalse",
      type: "checkbox",
      value: false,
    } as unknown as IFormComponentProperties);
    RgxFormService.addControlFromProps(seeds, {
      name: "hiddenZero",
      path: "hiddenZero",
      type: "number",
      visibility: { hidden: true },
      includeHidden: true,
      value: 0,
    } as unknown as IFormComponentProperties);
    RgxFormService.addControlFromProps(
      seeds,
      {
        name: "hiddenFalse",
        path: "hiddenFalse",
        type: "checkbox",
        visibility: { hidden: true },
        value: false,
      } as unknown as IFormComponentProperties,
      { includeHidden: true } as IFormComponentProperties
    );
    expect(seeds.get("visibleZero")?.value).toBe(0);
    expect(seeds.get("visibleFalse")?.value).toBe(false);
    expect(seeds.get("hiddenZero")?.value).toBe(0);
    expect(seeds.get("hiddenFalse")?.value).toBe(false);
    const seedData = RgxFormService.getFormData(seeds);
    expect(seedData["hiddenZero"]).toBe(0);
    expect(seedData["hiddenFalse"]).toBe(false);
  });

  it("binds a direct child to a leaf control passed as parent form", () => {
    const leaf = new RgxFormControl("root");
    const props = {
      name: "code",
      path: "user.code",
      childOf: "user",
      type: "text",
    } as IFormComponentProperties;
    expect(RgxFormService.addControlFromProps(leaf, props)).toBe(leaf);
    expect(props.formControl).toBe(leaf);
    expect(props.formGroup).toBeUndefined();
  });

  it("registers a field control from props with validators and seeded value", () => {
    const form = new RgxFormGroup({});
    RgxFormService.addControlFromProps(form, {
      name: "name",
      path: "name",
      type: "text",
      required: true,
      value: "Ada",
    } as IFormComponentProperties);
    const control = form.get("name") as RgxFormControl;
    expect(control).toBeInstanceOf(RgxFormControl);
    expect(control.value).toBe("Ada");
    expect(control.validators.length).toBeGreaterThan(0);
    expect(control.valid).toBe(true);
    control.setValue("");
    expect(control.valid).toBe(false);
    expect(control.errors).not.toBeNull();

    RgxFormService.addControlFromProps(form, {
      name: "later",
      path: "later",
      type: "text",
      updateMode: "blur",
      value: "x",
    } as IFormComponentProperties);
    expect((form.get("later") as RgxFormControl).updateOn).toBe("blur");
  });

  it("keeps explicit required false and falsy seeds from props", () => {
    const form = new RgxFormGroup({});
    RgxFormService.addControlFromProps(form, {
      name: "n",
      path: "n",
      type: "text",
      required: false,
    } as IFormComponentProperties);
    const optional = form.get("n") as RgxFormControl;
    optional.setValue("");
    expect(optional.valid).toBe(true);
    expect(optional.validators.map((validator) => validator.name)).not.toContain(
      "requiredValidator"
    );
    RgxFormService.addControlFromProps(form, {
      name: "nullable",
      path: "nullable",
      type: "text",
      required: null,
    } as unknown as IFormComponentProperties);
    const nullable = form.get("nullable") as RgxFormControl;
    nullable.setValue("");
    expect(nullable.valid).toBe(true);
    expect(nullable.validators.map((validator) => validator.name)).not.toContain(
      "requiredValidator"
    );

    RgxFormService.addControlFromProps(form, {
      name: "agree",
      path: "agree",
      type: "checkbox",
      required: true,
      value: false,
    } as IFormComponentProperties);
    expect((form.get("agree") as RgxFormControl).value).toBe(false);
    expect((form.get("agree") as RgxFormControl).valid).toBe(true);

    RgxFormService.addControlFromProps(form, {
      name: "count",
      path: "count",
      type: "number",
      required: true,
      value: 0,
    } as IFormComponentProperties);
    expect((form.get("count") as RgxFormControl).value).toBe(0);
    expect((form.get("count") as RgxFormControl).valid).toBe(true);

    RgxFormService.addControlFromProps(form, {
      name: "notes",
      path: "notes",
      type: "text",
      value: "",
    } as IFormComponentProperties);
    expect((form.get("notes") as RgxFormControl).value).toBe("");
  });

  it("normalizes date and datetime-local seeds without throwing", () => {
    expect(
      controlFor({
        name: "due",
        type: HTML5InputTypes.DATE,
        value: "2026-12-07",
      }).value
    ).toBe("2026-12-07");
    expect(
      controlFor({
        name: "bad",
        type: HTML5InputTypes.DATE,
        format: "DATE",
        value: "DATE",
      }).value
    ).toBeUndefined();
    expect(
      controlFor({
        name: "day",
        type: HTML5InputTypes.DATE,
        value: new Date(2026, 11, 7, 15, 30),
      }).value
    ).toBe("2026-12-07");
    expect(
      controlFor({
        name: "at",
        type: HTML5InputTypes.DATETIME_LOCAL,
        value: new Date(2026, 11, 7, 9, 5),
      }).value
    ).toBe("2026-12-07T09:05");
    expect(
      controlFor({
        name: "invalid",
        type: HTML5InputTypes.DATE,
        value: new Date("not-a-date"),
      }).value
    ).toBeUndefined();
    expect(
      controlFor({
        name: "match",
        type: HTML5InputTypes.DATE,
        format: "yyyy-MM-dd",
        value: "2026-12-07",
      }).value
    ).toBe("2026-12-07");
  });
});
