/**
 * @module app/models/FieldSetModel
 * @description Route model for the fieldset demo route.
 * @summary Ported from the for-angular `FieldSetModel`: a root CRUD form model whose `category`
 * field is a required, bordered-off fieldset of at most two `CategoryModel` rows.
 */
import { Cascade, oneToMany, pk } from "@decaf-ts/core";
import { model, type ModelArg } from "@decaf-ts/decorator-validation";
import { uichild, uilistmodel, uilistprop, uimodel } from "@decaf-ts/ui-decorators";
import { AppBaseModel } from "./BaseModel";
import { CategoryModel } from "./CategoryModel";

/**
 * @description Fieldset demo model.
 * @class FieldSetModel
 * @extends {AppBaseModel}
 * @memberOf module:app/models/FieldSetModel
 */
@uilistmodel("ngx-decaf-list-item", { icon: "ti-cup" })
@uimodel("ngx-decaf-crud-form")
@model()
export class FieldSetModel extends AppBaseModel {
  @pk({ type: Number })
  @uilistprop("title")
  id!: number;

  @oneToMany(
    () => CategoryModel,
    { update: Cascade.CASCADE, delete: Cascade.CASCADE },
    true
  )
  @uichild(
    CategoryModel.name,
    "ngx-decaf-fieldset",
    { max: 2, borders: false, required: true },
    true
  )
  @uilistprop("description")
  category!: CategoryModel[];

  constructor(args: ModelArg<FieldSetModel> = {}) {
    super(args);
  }
}
