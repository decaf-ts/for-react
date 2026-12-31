/**
 * @module tests/unit/components/fieldset-wizard.spec
 * @description Regression for a fieldset nested inside a paged wizard.
 * @summary Reproduces the `/steps-form` white screen: the fieldset's active-page layout
 * wrapper dropped its owning node `childOf`/`page`, so the nested model's children reached
 * `RgxFormService.addControlFromProps` without a page and threw
 * `Property 'page' is required and greather than 0 on name`.
 */
import React from "react";
import { render, waitFor } from "@testing-library/react";
import { OperationKeys } from "@decaf-ts/db-decorators";
import { Model, model, required, type ModelArg } from "@decaf-ts/decorator-validation";
import {
  uichild,
  uielement,
  uilayoutprop,
  uipageprop,
  uimodel,
  uisteppedmodel,
} from "@decaf-ts/ui-decorators";
import { registerDefaultComponents } from "../../../src/lib/components/register-defaults";
import { DecafRenderer } from "../../../src/lib/components/renderer/DecafRenderer";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";

/** @description Nested child model rendered inside the fieldset. */
@uimodel("", {})
@model()
class WizardNestedModel extends Model {
  /** @description Nested child name. */
  @required()
  @uielement("ngx-decaf-crud-field", { label: "nested.name.label" })
  name!: string;

  constructor(args: ModelArg<WizardNestedModel> = {}) {
    super(args);
  }
}

/** @description Paged wizard parent holding the nested fieldset on page one. */
@uisteppedmodel(
  "ngx-decaf-crud-wizard",
  [
    { title: "step.one", description: "step.one.description" },
    { title: "step.two", description: "step.two.description" },
  ],
  true,
  { cols: 2, rows: 2 }
)
@uimodel("", {})
@model()
class FieldsetWizardFixture extends Model {
  /** @description Nested model rendered as a fieldset. */
  @uilayoutprop(2, 1)
  @uipageprop(1)
  @uichild(WizardNestedModel.name, "ngx-decaf-fieldset", { borders: true })
  nested!: WizardNestedModel;

  /** @description Plain field on page two. */
  @required()
  @uielement("ngx-decaf-crud-field", { label: "wizard.name.label" })
  @uipageprop(2)
  @uilayoutprop(1)
  name!: string;

  constructor(args: ModelArg<FieldsetWizardFixture> = {}) {
    super(args);
  }
}

describe("DecafFieldset inside a paged wizard", () => {
  beforeAll(() => {
    registerDefaultComponents();
  });

  it("renders nested fieldset children without dropping childOf/page", async () => {
    const translate = new RgxTranslateService("en", "en");
    const { container } = render(
      <RgxServicesProvider translateService={translate}>
        <DecafRenderer
          model={new FieldsetWizardFixture()}
          globals={{ operation: OperationKeys.CREATE }}
        />
      </RgxServicesProvider>
    );
    await waitFor(() => {
      expect(
        container.querySelector('[data-testid="fieldset-form-area"]')
      ).toBeTruthy();
    });
    expect(container.textContent).toContain("nested.name.label");
  });
});
