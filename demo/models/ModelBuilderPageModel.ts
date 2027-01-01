/**
 * @module app/models/ModelBuilderPageModel
 * @description Route model for the model-builder screen.
 * @summary Ported from the for-angular `ModelBuilderPageModel`: a bare root carrying the
 * builder's component tag and its inputs as `@uimodel` props, so the default page's renderer
 * materializes the builder through the normal model pipeline (no local page, no props plumbing).
 * The route lazy-loads this model with `isCrud: false` and no fixed operation: a model with only
 * `@uimodel` resolves to `CREATE` in the rendering engine. `preview` is the only builder input the
 * demo needs.
 */
import { model, Model, type ModelArg } from "@decaf-ts/decorator-validation";
import { uimodel } from "@decaf-ts/ui-decorators";

/**
 * @description Root model for the model-builder route.
 * @uimodel tag selects `ngx-decaf-model-builder`; `props.preview` reaches the builder as an input.
 */
@uimodel("ngx-decaf-model-builder")
@model()
export class ModelBuilderPageModel extends Model {
  constructor(args: ModelArg<ModelBuilderPageModel> = {}) {
    super(args);
  }
}
