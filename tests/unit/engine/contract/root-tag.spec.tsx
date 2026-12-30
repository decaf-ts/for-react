/**
 * @module tests/unit/engine/contract/root-tag.spec
 * @description Characterization of which root tag lays children out in columns.
 * @summary Ported from the for-angular contract: a decorated model is rendered by the tag
 * named in its `@uilayout`/`@uimodel`. `ngx-decaf-layout` as root lays the children out
 * directly and `ngx-decaf-crud-form` as root embeds a layout itself, so both render the same
 * columns inside one flex row.
 */
import React from "react";
import { render, waitFor } from "@testing-library/react";
import { model, Model, type ModelArg } from "@decaf-ts/decorator-validation";
import { uielement, uilayout, uilayoutprop } from "@decaf-ts/ui-decorators";
import { registerDefaultComponents } from "../../../../src/lib/components/register-defaults";
import { DecafRenderer } from "../../../../src/lib/components/renderer/DecafRenderer";

/** @description Flex root named crud-form with two single-weight fields on one row. */
@uilayout("ngx-decaf-crud-form", true, 1)
@model()
class RootAsCrudForm extends Model {
  /** @description First column. */
  @uielement("ngx-decaf-crud-field", { label: "a", type: "text" })
  @uilayoutprop(1)
  a!: string;

  /** @description Second column. */
  @uielement("ngx-decaf-crud-field", { label: "b", type: "text" })
  @uilayoutprop(1)
  b!: string;

  constructor(args: ModelArg<RootAsCrudForm> = {}) {
    super(args);
  }
}

/** @description Same fields, root named layout. */
@uilayout("ngx-decaf-layout", true, 1)
@model()
class RootAsLayout extends Model {
  /** @description First column. */
  @uielement("ngx-decaf-crud-field", { label: "a", type: "text" })
  @uilayoutprop(1)
  a!: string;

  /** @description Second column. */
  @uielement("ngx-decaf-crud-field", { label: "b", type: "text" })
  @uilayoutprop(1)
  b!: string;

  constructor(args: ModelArg<RootAsLayout> = {}) {
    super(args);
  }
}

describe("root tag contract — crud-form and layout both lay children out in columns", () => {
  beforeAll(() => {
    registerDefaultComponents();
  });

  it("ngx-decaf-layout as the root renders one flex row with a column per field", async () => {
    const { container } = render(<DecafRenderer model={new RootAsLayout()} />);
    await waitFor(() =>
      expect(container.querySelector('[data-testid="field"]')).toBeTruthy()
    );
    const el = container as HTMLElement;
    expect(el.querySelectorAll(".dcf-grid > div").length).toBe(2);
    expect(el.querySelectorAll(".dcf-flex-mode").length).toBe(1);
  });

  it("ngx-decaf-crud-form as the root embeds the layout and renders the same columns", async () => {
    const { container } = render(<DecafRenderer model={new RootAsCrudForm()} />);
    await waitFor(() =>
      expect(container.querySelector('[data-testid="crud-form"]')).toBeTruthy()
    );
    const el = container as HTMLElement;
    expect(el.querySelector(".dcf-crud-form-component")).toBeTruthy();
    expect(
      el.querySelector(
        '.dcf-crud-form-component [data-testid="crud-form"] .dcf-grid'
      )
    ).toBeTruthy();
    expect(el.querySelectorAll(".dcf-flex-mode").length).toBe(1);
  });
});
