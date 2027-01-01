/**
 * @module app/models/DemoModel
 * @description Ported DemoModel definition (upstream `ForAngularModel`).
 * @summary Upstream showcase model exercising every crud-field variant: radio, select, date,
 * email, url, password, checkbox and nested model groups (`category`, `user`). Rendered by the
 * parameterized ModelPage at `model/DemoModel`.
 */
import { oneToOne, pk } from "@decaf-ts/core";
import { OperationKeys } from "@decaf-ts/db-decorators";
import {
  date,
  email,
  list,
  max,
  min,
  minlength,
  Model,
  model,
  password,
  required,
  url,
} from "@decaf-ts/decorator-validation";
import type { ModelArg } from "@decaf-ts/decorator-validation";
import {
  hideOn,
  HTML5InputTypes,
  uichild,
  uielement,
  uilayoutprop,
  uilistmodel,
  uilistprop,
  uimodel,
} from "@decaf-ts/ui-decorators";
import { CategoryModel } from "./CategoryModel";
import { UserModel } from "./UserModel";

/**
 * @class DemoModel
 * @extends Model
 * @description Demo showcase model ported from upstream for-angular.
 * @memberOf module:app/models/DemoModel
 */
@uilistmodel("ngx-decaf-list-item", { icon: "ti-cup" })
@uimodel("ngx-decaf-crud-form", { cols: 2, rows: 1 })
@model()
export class DemoModel extends Model {
  @pk({ type: Number })
  @min(1)
  @max(100)
  @uielement("ngx-decaf-crud-field", {
    label: "demo.id.label",
    placeholder: "demo.id.placeholder",
  })
  @uilayoutprop(1, 1)
  id!: number;

  @required()
  @minlength(5)
  @uielement("ngx-decaf-crud-field", {
    label: "demo.name.label",
    placeholder: "demo.name.placeholder",
  })
  @uilayoutprop(1, 1)
  @uilistprop("title")
  name!: string;

  @required()
  @uielement("ngx-decaf-crud-field", {
    label: "demo.gender.label",
    type: HTML5InputTypes.RADIO,
    options: [
      { value: "Male", text: "demo.gender.options.male" },
      { value: "Female", text: "demo.gender.options.female" },
    ],
  })
  gender!: string;

  @required()
  @uielement("ngx-decaf-crud-field", {
    label: "demo.contact.label",
    type: HTML5InputTypes.SELECT,
    options: [
      { value: "morning", text: "demo.contact.options.morning" },
      { value: "afternoon", text: "demo.contact.options.afternoon" },
      { value: "evening", text: "demo.contact.options.evening" },
      { value: "all", text: "demo.contact.options.all" },
    ],
  })
  contact!: string;

  @oneToOne(CategoryModel)
  @uichild(CategoryModel.name, "ngx-decaf-fieldset", {})
  category!: CategoryModel;

  @required()
  @date("yyyy-MM-dd")
  @uielement("ngx-decaf-crud-field", { label: "demo.birthdate.label" })
  birthdate!: Date;

  @required()
  @email()
  @uielement("ngx-decaf-crud-field", {
    label: "demo.email.label",
    placeholder: "demo.email.placeholder",
  })
  @uilistprop("description")
  email!: string;

  @url()
  @uielement("ngx-decaf-crud-field", {
    label: "demo.website.label",
    placeholder: "demo.website.placeholder",
  })
  @uilistprop("info")
  website!: string;

  @required()
  @password()
  @uielement("ngx-decaf-crud-field", {
    label: "demo.password.label",
    placeholder: "demo.password.placeholder",
    equals: "user.secret",
  })
  password!: string;

  @uielement("ngx-decaf-crud-field", {
    label: "demo.avatar.label",
    placeholder: "demo.avatar.placeholder",
    type: HTML5InputTypes.FILE,
    multiple: true,
  })
  avatar?: string;

  @uielement("ngx-decaf-crud-field", {
    label: "demo.document.label",
    placeholder: "demo.document.placeholder",
    type: HTML5InputTypes.FILE,
  })
  document?: string;

  @uielement("ngx-decaf-crud-field", {
    label: "demo.tags.label",
    type: HTML5InputTypes.SELECT,
    multiple: true,
    options: [
      { value: "urgent", text: "demo.tags.options.urgent" },
      { value: "review", text: "demo.tags.options.review" },
      { value: "archived", text: "demo.tags.options.archived" },
    ],
  })
  @list(String)
  tags?: string[];

  @oneToOne(UserModel)
  @uichild(UserModel.name, "ngx-decaf-fieldset")
  user!: UserModel;

  @required()
  @uielement("ngx-decaf-crud-field", {
    label: "demo.agree.label",
    type: HTML5InputTypes.CHECKBOX,
  })
  @hideOn(OperationKeys.DELETE, OperationKeys.UPDATE, OperationKeys.READ)
  agree!: boolean;

  constructor(arg?: ModelArg<DemoModel>) {
    super(arg);
  }
}

Model.register(DemoModel, "DemoModel");
