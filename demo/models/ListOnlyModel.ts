/**
 * @module app/models/ListOnlyModel
 * @description Minimal model for observing list-only decoration behavior.
 * @summary Ported from the for-angular demo `ListOnlyModel`: a repository model with list item
 * metadata and a form field element but no form container tag, so the default page renders its
 * list view only.
 */
import { pk } from "@decaf-ts/core";
import { model, type ModelArg, required } from "@decaf-ts/decorator-validation";
import { uielement, uilistmodel, uilistprop } from "@decaf-ts/ui-decorators";
import { AppBaseModel } from "./BaseModel";

/**
 * @description List-only demo model.
 * @class ListOnlyModel
 * @extends {AppBaseModel}
 * @memberOf module:app/models/ListOnlyModel
 */
@uilistmodel("ngx-decaf-list-item")
@model()
export class ListOnlyModel extends AppBaseModel {
  @pk({ type: Number })
  id!: number;

  @required()
  @uilistprop("title")
  @uielement("ngx-decaf-crud-field", { label: "name", type: "text" })
  name!: string;

  constructor(args: ModelArg<ListOnlyModel> = {}) {
    super(args);
  }
}
