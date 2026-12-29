/**
 * @module tests/unit/engine/contract/form-display-elements.spec
 * @description Contract: an `@uielement` that cannot receive a form control adds no empty key to the form data.
 * @summary Every real field keeps its control and its key, blank or not. A display element
 * keeps its control, so a model value it shows still round-trips, but its empty value is not emitted.
 */
import React from "react";
import { act, renderHook } from "@testing-library/react";
import { model, Model, type ModelArg } from "@decaf-ts/decorator-validation";
import {
  uielement,
  uimodel,
  uipageprop,
} from "@decaf-ts/ui-decorators";
import { RgxRenderingEngine } from "../../../../src/lib/engine/RgxRenderingEngine";
import { RgxFormService } from "../../../../src/lib/engine/RgxFormService";
import { useRgxForm } from "../../../../src/lib/hooks/useRgxForm";
import {
  RgxFormArray,
  RgxFormControl,
  RgxFormGroup,
} from "../../../../src/lib/engine/form-controls";
import type { RgxComponentKind } from "../../../../src/lib/engine/ComponentRegistry";
import type { IFormComponentProperties } from "../../../../src/lib/engine/interfaces";
import type { IRgxRenderResult } from "../../../../src/lib/engine/interfaces";
import type { ReactFieldDefinition } from "../../../../src/lib/engine/types";

/** @description Form fixture rendering children. */
function ContractForm(props: Record<string, any>): React.ReactElement {
  return (
    <form ref={props.ref as React.Ref<HTMLFormElement>}>
      {props.children}
    </form>
  );
}

/** @description Field fixture rendering markup. */
function ContractField(props: Record<string, any>): React.ReactElement {
  return (
    <div
      data-name={props.name}
      ref={props.ref as React.Ref<HTMLDivElement>}
    >
      {props.children}
    </div>
  );
}

/** @description Display fixture rendering markup. */
function ContractDisplay(props: Record<string, any>): React.ReactElement {
  return (
    <div ref={props.ref as React.Ref<HTMLDivElement>}>
      {props.children}
    </div>
  );
}

/** @description Form mixing every kind of field with display elements. */
@uimodel("ngx-decaf-crud-form", {})
@model()
class DisplayFormFixture extends Model {
  @uielement("ngx-decaf-crud-field", {})
  text!: string;

  @uielement("ngx-decaf-crud-field", {})
  amount!: number;

  @uielement("ngx-decaf-crud-field", { type: "date" })
  day!: Date;

  @uielement("ngx-decaf-crud-field", { type: "checkbox" })
  agree!: boolean;

  @uielement("ngx-decaf-crud-field", {
    type: "select",
    options: [{ text: "a", value: "a" }],
  })
  choice!: string;

  @uielement("ngx-decaf-crud-field", {
    type: "radio",
    options: [{ text: "a", value: "a" }],
  })
  option!: string;

  @uielement("ngx-decaf-crud-field", { type: "file" })
  file!: string;

  @uielement("ngx-decaf-multi-input", {})
  tags!: string[];

  @uielement("ngx-decaf-file-upload", {})
  upload!: string;

  @uielement("ngx-decaf-card-title", { content: "x" })
  heading!: string;

  @uielement("ngx-decaf-badge", { content: "x" })
  badge!: string;

  @uielement("ngx-decaf-badge", { content: "x" })
  flag!: boolean;

  @uielement("ngx-decaf-button", { text: "x" })
  button!: string;

  @uielement("ngx-decaf-button", { text: "x", type: "submit" })
  submitButton!: string;

  @uielement("ngx-decaf-card", { title: "x" })
  card!: string;

  @uielement("ngx-decaf-section", {})
  section!: string;

  @uielement("ngx-decaf-spec-plain-field", {})
  plain!: string;

  constructor(args: ModelArg<DisplayFormFixture> = {}) {
    super(args);
    Model.fromModel(this, args);
  }
}

/** @description Wizard whose first page holds only a display element. */
@uimodel("ngx-decaf-crud-wizard", { pages: 2 })
@model()
class DisplayWizardFixture extends Model {
  @uielement("ngx-decaf-card-title", { content: "x" })
  @uipageprop(1)
  intro!: string;

  @uielement("ngx-decaf-crud-field", {})
  @uipageprop(2)
  name!: string;

  constructor(args: ModelArg<DisplayWizardFixture> = {}) {
    super(args);
  }
}

/** @description Confirmation form with no field at all. */
@uimodel("ngx-decaf-crud-form", {})
@model()
class DisplayOnlyFixture extends Model {
  @uielement("ngx-decaf-badge", { content: "Are you sure?" })
  message!: string;

  constructor(args: ModelArg<DisplayOnlyFixture> = {}) {
    super(args);
  }
}

const FIELDS: Array<[string, unknown, unknown]> = [
  ["text", "abc", "abc"],
  ["amount", "5", 5],
  ["day", "2026-01-02", expect.any(Date)],
  ["agree", true, true],
  ["choice", "a", "a"],
  ["option", "a", "a"],
  ["file", "f", "f"],
  ["tags", ["x"], ["x"]],
  ["upload", "u", "u"],
];
const DISPLAY = [
  "heading",
  "badge",
  "flag",
  "button",
  "submitButton",
  "card",
  "section",
];

const REGISTRY: Array<[string, React.ComponentType<any>, RgxComponentKind]> = [
  ["ngx-decaf-crud-form", ContractForm, "display"],
  ["ngx-decaf-crud-field", ContractField, "field"],
  ["ngx-decaf-badge", ContractDisplay, "display"],
  ["ngx-decaf-button", ContractDisplay, "display"],
  ["ngx-decaf-card", ContractDisplay, "display"],
  ["ngx-decaf-card-title", ContractDisplay, "display"],
  ["ngx-decaf-crud-wizard", ContractForm, "display"],
  ["ngx-decaf-fieldset", ContractForm, "display"],
  ["ngx-decaf-file-upload", ContractField, "field"],
  ["ngx-decaf-multi-input", ContractField, "field"],
  ["ngx-decaf-section", ContractDisplay, "display"],
  ["ngx-decaf-spec-plain-field", ContractField, "field"],
];

describe("display elements in the form data contract", () => {
  const engine = new RgxRenderingEngine();
  let counter = 0;

  beforeAll(() => {
    for (const [tag, component, kind] of REGISTRY) {
      RgxRenderingEngine.registerComponent(tag, component, { kind });
    }
  });

  function render(
    source: Model,
    operation: string = "create"
  ): IRgxRenderResult {
    return engine.renderRequest({
      id: `display-${operation}-${counter++}`,
      source: { kind: "model", model: source },
      operation,
    });
  }

  it.each(FIELDS)(
    "keeps the %s field: control, typed value and blank key",
    (name, typed, emitted) => {
      const form = render(new DisplayFormFixture()).formGroup as RgxFormGroup;
      expect(form.get(name)).toBeInstanceOf(RgxFormControl);
      expect(Object.keys(RgxFormService.getFormData(form))).toContain(name);
      form.get(name)?.setValue(typed);
      expect(RgxFormService.getFormData(form)[name]).toEqual(emitted);
      form.get(name)?.setValue(null);
      expect(Object.keys(RgxFormService.getFormData(form))).toContain(name);
    }
  );

  it.each(DISPLAY)("emits no empty key for the %s display element", (name) => {
    const form = render(new DisplayFormFixture()).formGroup as RgxFormGroup;
    expect(Object.keys(RgxFormService.getFormData(form))).not.toContain(name);
    RgxFormService.reset(form);
    expect(Object.keys(RgxFormService.getFormData(form))).not.toContain(name);
  });

  it("keeps a model value shown by a display element on update", () => {
    const form = render(
      new DisplayFormFixture({ text: "t", badge: "active" }),
      "update"
    ).formGroup as RgxFormGroup;
    expect(RgxFormService.getFormData(form)).toMatchObject({
      text: "t",
      badge: "active",
    });
  });

  it("never drops a typed or cleared value of a field bound through a plain property", () => {
    const form = render(new DisplayFormFixture()).formGroup as RgxFormGroup;
    form.get("plain")?.setValue("typed");
    expect(RgxFormService.getFormData(form)["plain"]).toBe("typed");
    form.get("plain")?.setValue("");
    expect(RgxFormService.getFormData(form)["plain"]).toBe("");
  });

  function renderNested(): RgxFormGroup {
    const form = new RgxFormGroup({});
    const register = (
      childOf: string,
      name: string,
      tag: string,
      multiple: boolean
    ): void => {
      const owner = {
        tag: "ngx-decaf-fieldset",
        props: { childOf, multiple, name: childOf },
      };
      const child = {
        tag,
        props: { name, childOf, path: `${childOf}.${name}`, type: "text" },
      };
      engine.renderRequest({
        id: `nested-${counter++}`,
        source: {
          kind: "component",
          component: "ngx-decaf-fieldset",
          props: owner.props,
          children: [child as unknown as ReactFieldDefinition],
        },
        operation: "update",
        parentForm: form,
      });
    };
    for (const [childOf, multiple] of [
      ["one", false],
      ["rows", true],
    ] as Array<[string, boolean]>) {
      register(childOf, "status", "ngx-decaf-badge", multiple);
      register(childOf, "qty", "ngx-decaf-crud-field", multiple);
    }
    form.enable();
    return form;
  }

  it("keeps nested and collection values, and adds no empty key for a new row", () => {
    const form = renderNested();
    const rows = form.get("rows") as RgxFormArray;
    form.get("one")?.setValue({ status: "open", qty: "1" });
    rows.at(0)?.setValue({ status: "open", qty: "1" });
    RgxFormService.addGroupToParent(rows);
    rows.at(1)?.get("qty")?.setValue("2");

    expect(RgxFormService.getFormData(form)).toEqual({
      one: { status: "open", qty: "1" },
      rows: [{ status: "open", qty: "1" }, { qty: "2" }],
    });
    rows.disable();
    expect(RgxFormService.getFormData(form)["rows"]).toEqual([
      { status: "open", qty: "1" },
      { qty: "2" },
    ]);
  });

  it.each(["added", "added and reset"])(
    "never emits an untouched trailing row (%s)",
    (state) => {
      const form = renderNested();
      const rows = form.get("rows") as RgxFormArray;
      rows.at(0)?.setValue({ status: "open", qty: "1" });
      RgxFormService.addGroupToParent(rows);
      if (state === "added and reset")
        RgxFormService.reset(rows.at(1) as RgxFormGroup);
      expect(RgxFormService.getFormData(form)["rows"]).toEqual([
        { status: "open", qty: "1" },
      ]);
      rows.disable();
      expect(RgxFormService.getFormData(form)["rows"]).toEqual([
        { status: "open", qty: "1" },
      ]);
    }
  );

  describe("form reset", () => {
    it("keeps the stored value of a display element and clears every field, also a plain property one", () => {
      const source = new DisplayFormFixture({
        text: "t",
        badge: "active",
        plain: "p",
      });
      const form = render(source, "update").formGroup as RgxFormGroup;
      RgxFormService.reset(form);
      expect(form.pristine && form.untouched).toBe(true);
      const data = RgxFormService.getFormData(form);
      expect(data).toMatchObject({ text: "", badge: "active", plain: "" });
    });

    it("keeps the display value of a nested model", () => {
      const form = renderNested();
      form.get("one")?.setValue({ status: "open", qty: "1" });
      RgxFormService.reset(form);
      expect(RgxFormService.getFormData(form)["one"]).toEqual({
        status: "open",
        qty: "",
      });
    });

    it("still leaves a cleared disabled nested model out of the form data", () => {
      const form = renderNested();
      form.get("one")?.setValue({ status: "open", qty: "1" });
      form.get("one")?.disable();
      RgxFormService.reset(form);
      expect(RgxFormService.getFormData(form)).not.toHaveProperty("one");
    });

    it.each([false, true])(
      "still drops cleared collection rows (disabled: %s)",
      (disabled) => {
        const form = renderNested();
        const rows = form.get("rows") as RgxFormArray;
        rows.at(0)?.setValue({ status: "open", qty: "1" });
        RgxFormService.addGroupToParent(rows);
        rows.at(1)?.setValue({ status: "closed", qty: "2" });
        if (disabled) rows.disable();
        RgxFormService.reset(form);
        expect(RgxFormService.getFormData(form)).not.toHaveProperty("rows");
      }
    );
  });

  it("keeps wizard page positions when a page has only display elements", () => {
    const pages = render(new DisplayWizardFixture()).formGroup as RgxFormArray;
    expect(pages.length).toBe(2);
    expect(pages.at(1)?.get("name")).toBeInstanceOf(RgxFormControl);
    expect(
      RgxFormService.getFormData(pages as unknown as RgxFormGroup)
    ).toEqual({ "0": {}, "1": { name: undefined } });
  });

  it("still emits submit for a form that has only display elements", async () => {
    const result = render(new DisplayOnlyFixture());
    const onSubmit = jest.fn();
    const { result: hook } = renderHook(() =>
      useRgxForm({
        formGroup: result.formGroup,
        node: result.root,
        onSubmit,
      })
    );
    await act(async () => {
      await hook.current.submit();
    });
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit.mock.calls[0][0]).toMatchObject({ data: {} });
  });

  it.each([
    ["field first", ["ngx-decaf-crud-field", "ngx-decaf-badge"]],
    ["display first", ["ngx-decaf-badge", "ngx-decaf-crud-field"]],
  ])(
    "lets the field win when both share one control (%s)",
    (_label, tags) => {
      const result = engine.renderRequest({
        id: `shared-${counter++}`,
        source: {
          kind: "component",
          component: "ngx-decaf-crud-form",
          children: tags.map(
            (tag) =>
              ({
                tag,
                props: { name: "code", path: "code" },
              }) as unknown as ReactFieldDefinition
          ),
        },
        operation: "create",
      });
      expect(
        Object.keys(
          RgxFormService.getFormData(result.formGroup as RgxFormGroup)
        )
      ).toContain("code");
    }
  );

  it("treats a direct addControlFromProps call as a field and a default registration as display", () => {
    const fieldForm = new RgxFormGroup({});
    RgxFormService.addControlFromProps(fieldForm, {
      name: "direct",
      path: "direct",
      type: "text",
    } as IFormComponentProperties);
    expect(Object.keys(RgxFormService.getFormData(fieldForm))).toContain(
      "direct"
    );

    const displayForm = new RgxFormGroup({});
    RgxFormService.addControlFromProps(
      displayForm,
      {
        name: "shown",
        path: "shown",
        type: "text",
      } as IFormComponentProperties,
      undefined,
      true
    );
    expect(Object.keys(RgxFormService.getFormData(displayForm))).not.toContain(
      "shown"
    );
  });

  it.each(["read", "delete"])("creates no form group on %s", (operation) => {
    expect(render(new DisplayFormFixture(), operation).formGroup).toBeUndefined();
  });
});
