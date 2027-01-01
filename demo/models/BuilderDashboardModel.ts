/**
 * @module app/models/BuilderDashboardModel
 * @description Route model for the dashboard-builder screen.
 * @summary React port of the for-angular `BuilderDashboardModel`: a bare root carrying the
 * builder's component tag as `@uimodel`, so the default page's renderer materializes the
 * builder through the normal model pipeline. The route lazy-loads this model with `isCrud:
 * false` and no fixed operation. The side-effect imports load the GridStack stylesheet and fill
 * the `@dashcomponent()` palette catalog the builder reads, and `@uihandlers` wires
 * {@link BuilderDashboardHandler} for render restoration and save/delete persistence.
 */
import "gridstack/dist/gridstack.min.css";
import "../dashboard-palette";
import { model, Model, type ModelArg } from "@decaf-ts/decorator-validation";
import { ComponentEventNames, uihandlers, uimodel } from "@decaf-ts/ui-decorators";
import { BuilderDashboardHandler } from "../handlers/BuilderDashboardHandler";

/**
 * @description Root model for the dashboard-builder route.
 * @summary `@uimodel` tag selects `ngx-decaf-builder-dashboard`; the decoration declares no
 * operation, so the engine defaults the form-only model to `CREATE`. `@uihandlers` maps the
 * builder render and submit events to {@link BuilderDashboardHandler}.
 */
@uimodel("ngx-decaf-builder-dashboard")
@uihandlers({
  [ComponentEventNames.Render]: BuilderDashboardHandler,
  [ComponentEventNames.Submit]: BuilderDashboardHandler,
})
@model()
export class BuilderDashboardModel extends Model {
  constructor(args: ModelArg<BuilderDashboardModel> = {}) {
    super(args);
  }
}
