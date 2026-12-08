import { OperationKeys } from "@decaf-ts/db-decorators";
import {
  model,
  Model,
  ModelArg,
  required,
} from "@decaf-ts/decorator-validation";
import {
  hideFor,
  hideOn,
  showFor,
  uielement,
  uimodel,
} from "@decaf-ts/ui-decorators";
import { getRgxRenderingEngine } from "../../src/lib/engine/RgxRenderingEngine";
import { RgxFormService } from "../../src/lib/engine/RgxFormService";
import { registerDefaultComponents } from "../../src/lib/components/register-defaults";
import { render, screen } from "@testing-library/react";

@uimodel("ngx-decaf-crud-form")
@model()
class FieldGateModel extends Model {
  constructor(arg?: ModelArg<FieldGateModel>) {
    super(arg);
  }

  @showFor("tenant:alpha")
  @uielement("ngx-decaf-crud-field", { label: "Alpha only", type: "text" })
  alpha = "";

  @hideOn(OperationKeys.CREATE)
  @uielement("ngx-decaf-crud-field", { label: "Hidden on create", type: "text" })
  hiddenOnCreate = "";

  @uielement("ngx-decaf-crud-field", { label: "Always", type: "text" })
  always = "";
}

@uimodel("ngx-decaf-crud-form")
@model()
@showFor("tenant:alpha")
class ClassRenderGateModel extends Model {
  constructor(arg?: ModelArg<ClassRenderGateModel>) {
    super(arg);
  }

  @uielement("ngx-decaf-crud-field", { label: "Class gated", type: "text" })
  name = "";
}

@uimodel("ngx-decaf-crud-form")
@model()
@hideFor("tenant:blocked")
class ClassHideGateModel extends Model {
  constructor(arg?: ModelArg<ClassHideGateModel>) {
    super(arg);
  }

  @uielement("ngx-decaf-crud-field", { label: "Kept hidden", type: "text" })
  name = "";
}

@uimodel("ngx-decaf-crud-form")
@model()
class MandatoryFieldGateModel extends Model {
  constructor(arg?: ModelArg<MandatoryFieldGateModel>) {
    super(arg);
  }

  @required()
  @hideOn(OperationKeys.CREATE)
  @uielement("ngx-decaf-crud-field", {
    label: "Hidden required",
    type: "text",
  })
  hiddenRequired = "";

  @required()
  @showFor("tenant:alpha")
  @uielement("ngx-decaf-crud-field", {
    label: "Alpha required",
    type: "text",
  })
  renderRequired = "";

  @uielement("ngx-decaf-crud-field", { label: "Always", type: "text" })
  always = "";
}

@uimodel("ngx-decaf-crud-form")
@model()
@hideFor("tenant:blocked")
class ClassHideRequiredModel extends Model {
  constructor(arg?: ModelArg<ClassHideRequiredModel>) {
    super(arg);
  }

  @required()
  @uielement("ngx-decaf-crud-field", {
    label: "Class hidden required",
    type: "text",
  })
  name = "";
}

@uimodel("ngx-decaf-crud-form")
@model()
@showFor("tenant:alpha")
class ClassRenderRequiredModel extends Model {
  constructor(arg?: ModelArg<ClassRenderRequiredModel>) {
    super(arg);
  }

  @required()
  @uielement("ngx-decaf-crud-field", {
    label: "Class rendered required",
    type: "text",
  })
  name = "";
}

function wrapperOf(label: RegExp): HTMLElement | null {
  const input = screen.queryByLabelText(label);
  return input ? (input.closest(".dcf-form-field") as HTMLElement | null) : null;
}

describe("react rendering visibility gates", () => {
  beforeAll(() => {
    registerDefaultComponents();
  });

  it("renders fields when the property render gate allows them", () => {
    const node = getRgxRenderingEngine().render(new FieldGateModel(), {
      operation: OperationKeys.READ,
      namespaces: ["tenant:alpha"],
    });
    render(<div data-testid="host">{node}</div>);
    expect(screen.getByLabelText(/Alpha only/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Always/)).toBeInTheDocument();
  });

  it("removes fields from the DOM when the property render gate denies them", () => {
    const node = getRgxRenderingEngine().render(new FieldGateModel(), {
      operation: OperationKeys.READ,
      namespaces: ["tenant:beta"],
    });
    render(<div data-testid="host">{node}</div>);
    expect(screen.queryByLabelText(/Alpha only/)).not.toBeInTheDocument();
    expect(screen.getByLabelText(/Always/)).toBeInTheDocument();
  });

  it("keeps hide-gated fields in the DOM but marks them hidden", () => {
    const node = getRgxRenderingEngine().render(new FieldGateModel(), {
      operation: OperationKeys.CREATE,
      namespaces: ["tenant:alpha"],
    });
    render(<div data-testid="host">{node}</div>);
    const wrapper = wrapperOf(/Hidden on create/);
    expect(wrapper).not.toBeNull();
    expect(wrapper?.hasAttribute("hidden")).toBe(true);

    const alwaysWrapper = wrapperOf(/Always/);
    expect(alwaysWrapper?.hasAttribute("hidden")).toBe(false);
  });

  it("renders nothing when the whole-class render gate denies", () => {
    const node = getRgxRenderingEngine().render(new ClassRenderGateModel(), {
      namespaces: ["tenant:beta"],
    });
    expect(node).toBeNull();
  });

  it("renders the class when the whole-class render gate allows", () => {
    const node = getRgxRenderingEngine().render(new ClassRenderGateModel(), {
      namespaces: ["tenant:alpha"],
    });
    expect(node).not.toBeNull();
    render(<div data-testid="host">{node}</div>);
    expect(screen.getByLabelText(/Class gated/)).toBeInTheDocument();
  });

  it("keeps a hide-denied class rendered while its fields stay present", () => {
    const node = getRgxRenderingEngine().render(new ClassHideGateModel(), {
      namespaces: ["tenant:blocked"],
    });
    expect(node).not.toBeNull();
    render(<div data-testid="host">{node}</div>);
    expect(screen.getByLabelText(/Kept hidden/)).toBeInTheDocument();
  });

  describe("form validation gates (RgxFormService)", () => {
    let formSeq = 0;

    function renderGated(
      model: Model,
      globals: Record<string, unknown>
    ): {
      def: any;
      node: any;
      form: RgxFormService;
    } {
      const engine = getRgxRenderingEngine();
      const def = (engine as unknown as {
        toFieldDefinition: (m: Model, g: Record<string, unknown>) => any;
      }).toFieldDefinition(model, globals);
      const formId = `visibility-form-${formSeq++}`;
      def.rendererId = formId;
      const node = engine.renderFieldDefinition(def);
      return { def, node, form: RgxFormService.get(formId) };
    }

    it("excludes a hide-denied required control by default: hidden but no control, valid, no payload key", () => {
      const { node, form } = renderGated(new MandatoryFieldGateModel(), {
        operation: OperationKeys.CREATE,
        namespaces: ["tenant:beta"],
      });
      render(<div data-testid="host">{node}</div>);

      const wrapper = wrapperOf(/Hidden required/);
      expect(wrapper).not.toBeNull();
      expect(wrapper?.hasAttribute("hidden")).toBe(true);
      expect(screen.queryByLabelText(/Alpha required/)).not.toBeInTheDocument();

      expect(form.getControl("hiddenRequired")).toBeUndefined();
      expect(form.controls.has("hiddenRequired")).toBe(false);
      expect(form.validateFields().valid).toBe(true);
      const data = form.submit();
      expect(data).not.toBeNull();
      expect(data).not.toHaveProperty("hiddenRequired");
    });

    it("restores a hide-denied required control when includeHidden is set", () => {
      const { node, form } = renderGated(new MandatoryFieldGateModel(), {
        operation: OperationKeys.CREATE,
        namespaces: ["tenant:beta"],
        includeHidden: true,
      });
      render(<div data-testid="host">{node}</div>);

      expect(form.getControl("hiddenRequired")).toBeDefined();
      const result = form.validateFields();
      expect(result.valid).toBe(false);
      expect(result.errors["hiddenRequired"]).toBeDefined();
      expect(form.submit()).toBeNull();

      form.setValue("hiddenRequired", "kept");
      const data = form.submit();
      expect(data).not.toBeNull();
      expect(data?.["hiddenRequired"]).toBe("kept");
    });

    it("removes a render-denied required control: no host, form valid and submittable", () => {
      const { node, form } = renderGated(new MandatoryFieldGateModel(), {
        operation: OperationKeys.READ,
        namespaces: ["tenant:beta"],
      });
      render(<div data-testid="host">{node}</div>);

      expect(screen.queryByLabelText(/Alpha required/)).not.toBeInTheDocument();
      expect(form.getControl("renderRequired")).toBeUndefined();
      expect(form.controls.has("renderRequired")).toBe(false);

      form.setValue("hiddenRequired", "kept");
      expect(form.validateFields().valid).toBe(true);
      const data = form.submit();
      expect(data).not.toBeNull();
      expect(data).not.toHaveProperty("renderRequired");
    });

    it("renders and validates a render-gated required control once allowed", () => {
      const { node, form } = renderGated(new MandatoryFieldGateModel(), {
        operation: OperationKeys.READ,
        namespaces: ["tenant:alpha"],
      });
      render(<div data-testid="host">{node}</div>);

      expect(screen.getByLabelText(/Alpha required/)).toBeInTheDocument();
      const control = form.getControl("renderRequired");
      expect(control).toBeDefined();
      expect(form.validateFields().errors["renderRequired"]).toBeDefined();
    });

    it("excludes the whole subtree of a hide-denied class by default", () => {
      const { node, form } = renderGated(new ClassHideRequiredModel(), {
        namespaces: ["tenant:blocked"],
      });
      expect(node).not.toBeNull();
      render(<div data-testid="host">{node}</div>);

      const input = screen.getByLabelText(/Class hidden required/);
      expect(input.closest("[hidden]")).not.toBeNull();
      expect(form.getControl("name")).toBeUndefined();
      expect(form.controls.has("name")).toBe(false);
      expect(form.validateFields().valid).toBe(true);
      const data = form.submit();
      expect(data).not.toBeNull();
      expect(data).not.toHaveProperty("name");
      expect(form.getParsedData()).not.toHaveProperty("name");
    });

    it("restores a hide-denied class subtree when includeHidden is set", () => {
      const { node, form } = renderGated(new ClassHideRequiredModel(), {
        namespaces: ["tenant:blocked"],
        includeHidden: true,
      });
      expect(node).not.toBeNull();
      render(<div data-testid="host">{node}</div>);

      expect(form.getControl("name")).toBeDefined();
      const result = form.validateFields();
      expect(result.valid).toBe(false);
      expect(result.errors["name"]).toBeDefined();
    });

    it("contributes no controls or host for a render-denied class", () => {
      const { node, form } = renderGated(new ClassRenderRequiredModel(), {
        namespaces: ["tenant:beta"],
      });
      expect(node).toBeNull();
      const { container } = render(<div data-testid="host">{node}</div>);
      expect(container.querySelector("input")).toBeNull();

      expect(form.controls.size).toBe(0);
      expect(form.validateFields().valid).toBe(true);
      expect(form.submit()).toEqual({});
    });
  });
});
