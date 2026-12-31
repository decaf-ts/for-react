import { email, model, Model, required } from "@decaf-ts/decorator-validation";
import { uielement, uimodel } from "@decaf-ts/ui-decorators";
import { getRgxRenderingEngine } from "../../src/lib/engine/RgxRenderingEngine";
import { RgxComponentRegistry } from "../../src/lib/engine/ComponentRegistry";
import { RgxFormService } from "../../src/lib/engine/RgxFormService";
import { RgxFormGroup } from "../../src/lib/engine/form-controls";
import { registerDefaultComponents } from "../../src/lib/components/register-defaults";
import { DecafRenderer } from "../../src/lib/components/renderer/DecafRenderer";
import { fireEvent, render, screen } from "@testing-library/react";

@uimodel("ngx-decaf-crud-form")
@model()
class TestUser extends Model {
  constructor(arg?: Record<string, unknown>) {
    super(arg as never);
  }

  @required()
  @uielement("ngx-decaf-crud-field", {
    label: "Name",
    placeholder: "Enter your name",
    type: "text",
  })
  name = "";

  @required()
  @email()
  @uielement("ngx-decaf-crud-field", {
    label: "Email",
    type: "email",
  })
  email = "";
}

describe("dynamic model rendering", () => {
  beforeAll(() => {
    registerDefaultComponents();
  });

  it("converts ui-decorators metadata into a field definition", async () => {
    const engine = getRgxRenderingEngine();
    await engine.initialize();
    const def = (engine as any).toFieldDefinition(new TestUser(), {});
    expect(def.tag).toBe("ngx-decaf-crud-form");
    expect(def.children?.length).toBe(2);
    const tags = (def.children || []).map((child: any) => child.tag);
    expect(tags).toContain("ngx-decaf-crud-field");
  });

  it("renders a model through the engine and the component registry", async () => {
    render(<DecafRenderer model={new TestUser()} />);

    const nameInput = screen.getByLabelText(/Name/) as HTMLInputElement;
    const emailInput = screen.getByLabelText(/Email/) as HTMLInputElement;
    expect(nameInput).toBeInTheDocument();
    expect(nameInput).toHaveValue("");
    expect(nameInput).toHaveAttribute("placeholder", "Enter your name");
    expect(nameInput).toHaveAttribute("type", "text");
    expect(emailInput).toBeInTheDocument();
    expect(emailInput).toHaveAttribute("type", "email");
    expect(screen.getByPlaceholderText("Enter your name")).toBe(nameInput);

    fireEvent.change(nameInput, { target: { value: "Jane" } });
    expect(nameInput).toHaveValue("Jane");

    fireEvent.change(emailInput, { target: { value: "jane@example.com" } });
    expect(emailInput).toHaveValue("jane@example.com");

    expect(
      screen.getByRole("button", { name: /create|submit/i })
    ).toBeInTheDocument();
  });

  it("renders a model instance through DecafRenderer", () => {
    render(<DecafRenderer model={new TestUser()} />);
    expect(screen.getByText("Name")).toBeInTheDocument();
    expect(screen.getByText("Email")).toBeInTheDocument();
  });

  it("registers every component selector exposed by for-angular", () => {
    const expected = [
      "ngx-decaf-alert",
      "ngx-decaf-badge",
      "ngx-decaf-button",
      "ngx-decaf-card",
      "ngx-decaf-card-title",
      "ngx-decaf-card-subtitle",
      "ngx-decaf-card-description",
      "ngx-decaf-card-meta",
      "ngx-decaf-add-properties",
      "ngx-decaf-container",
      "ngx-decaf-crud-field",
      "ngx-decaf-crud-form",
      "ngx-decaf-crud-wizard",
      "ngx-decaf-dashboard",
      "ngx-decaf-empty-state",
      "ngx-decaf-fieldset",
      "ngx-decaf-file-upload",
      "ngx-decaf-filter",
      "ngx-decaf-flex",
      "ngx-decaf-grid",
      "ngx-decaf-col",
      "ngx-decaf-label",
      "ngx-decaf-field-error",
      "ngx-decaf-input",
      "ngx-decaf-password-field",
      "ngx-decaf-text-area",
      "ngx-decaf-pin",
      "ngx-decaf-checkbox",
      "ngx-decaf-radio",
      "ngx-decaf-renderer",
      "ngx-decaf-range",
      "ngx-decaf-select",
      "ngx-decaf-multi-select",
      "ngx-decaf-multi-input",
      "ngx-decaf-date-picker",
      "ngx-decaf-time-picker",
      "ngx-decaf-file-input",
      "ngx-decaf-folder-input",
      "ngx-decaf-icon",
      "ngx-decaf-layout",
      "ngx-decaf-link",
      "ngx-decaf-loading",
      "ngx-decaf-logo",
      "ngx-decaf-list",
      "ngx-decaf-list-item",
      "ngx-decaf-modal",
      "ngx-decaf-modal-confirm",
      "ngx-decaf-offcanvas",
      "ngx-decaf-toast",
      "ngx-decaf-model-builder",
      "ngx-decaf-pagination",
      "ngx-decaf-progress",
      "ngx-decaf-searchbar",
      "ngx-decaf-section",
      "ngx-decaf-skeleton",
      "ngx-decaf-dialog",
      "ngx-decaf-dialog-section",
      "ngx-decaf-context-menu",
      "ngx-decaf-spinner",
      "ngx-decaf-tab",
      "ngx-decaf-table",
      "ngx-decaf-editable-table",
      "ngx-decaf-text",
      "ngx-decaf-page",
      "ngx-decaf-header",
      "ngx-decaf-shell",
      "ngx-decaf-menu",
      "ngx-decaf-menu-list",
      "ngx-decaf-imenu",
      "ngx-decaf-lang-toggle-button",
      "ngx-decaf-theme-toggle-button",
      "ngx-decaf-not-found",
    ];
    expected.forEach((tag) => {
      expect(RgxComponentRegistry.get(tag)).toBeDefined();
    });
  });

  it("keeps form state in the shared form service", () => {
    const form = new RgxFormGroup();
    RgxFormService.addControlFromProps(form, {
      name: "name",
      type: "text",
      value: "John",
    });
    form.get("name")!.setValue("Jane");
    expect(RgxFormService.getFormData(form).name).toBe("Jane");
  });
});
