/**
 * @module tests/unit/engine/core/engine-statics.spec
 * @description Engine statics that answer what a model is and which component it selects.
 */
import { OperationKeys } from "@decaf-ts/db-decorators";
import { model, Model, type ModelArg } from "@decaf-ts/decorator-validation";
import { uilistmodel, uimodel } from "@decaf-ts/ui-decorators";
import { RgxRenderingEngine } from "../../../../src/lib/engine/RgxRenderingEngine";

/** @description Model carrying both `@uimodel` and `@uilistmodel`. */
@uilistmodel("app-row", {})
@uimodel("app-crud", {})
@model()
class BothDecorations extends Model {
  constructor(args: ModelArg<BothDecorations> = {}) {
    super(args);
  }
}

/** @description Model with no ui decoration at all. */
@model()
class NoDecoration extends Model {
  constructor(args: ModelArg<NoDecoration> = {}) {
    super(args);
  }
}

describe("engine statics", () => {
  it("modelNameOf resolves a class, an instance and a string", () => {
    expect(RgxRenderingEngine.modelNameOf(BothDecorations)).toBe(
      "BothDecorations"
    );
    expect(RgxRenderingEngine.modelNameOf(new BothDecorations())).toBe(
      "BothDecorations"
    );
    expect(RgxRenderingEngine.modelNameOf("RegisteredByName")).toBe(
      "RegisteredByName"
    );
  });

  it("selects the uimodel tag for read on a model with both decorations", () => {
    expect(
      RgxRenderingEngine.resolveModelComponent(BothDecorations, {
        operation: OperationKeys.READ,
      })
    ).toBe("app-crud");
    expect(
      RgxRenderingEngine.resolveModelComponent(new BothDecorations(), {
        operation: OperationKeys.READ,
      })
    ).toBe("app-crud");
  });

  it("selects nothing for a model with no decoration", () => {
    expect(RgxRenderingEngine.resolveModelComponent(NoDecoration)).toBeUndefined();
    expect(RgxRenderingEngine.resolveModelComponent(new NoDecoration())).toBeUndefined();
  });

  it("keeps the for-angular container and fallback tags", () => {
    expect(RgxRenderingEngine.LIST_CONTAINER_TAG).toBe("ngx-decaf-list");
    expect(RgxRenderingEngine.FORM_FALLBACK_TAG).toBe("ngx-decaf-crud-form");
  });
});
