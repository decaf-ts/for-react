import { minlength, model, Model, password, required } from "@decaf-ts/decorator-validation";
import type { ModelArg } from "@decaf-ts/decorator-validation";
import { uielement, uihandlers, uimodel } from "@decaf-ts/ui-decorators";
import type { NavigateFunction } from "react-router-dom";
import { defaultRouterService, RgxEventHandler } from "../../src/lib";
import { handleLogin } from "../handlers/LoginHandler";

/**
 * @description Login form submit handler bound to the `login` action.
 * @summary Mirrors the for-angular `LoginHandler` class: delegates the submitted credentials
 * to {@link handleLogin} and navigates through the shared router service.
 * @class LoginFormHandler
 * @extends {RgxEventHandler}
 */
export class LoginFormHandler extends RgxEventHandler {
  /** @description Handles the login submit event. */
  override async handle(event?: unknown): Promise<void> {
    const navigate = ((to: unknown, options?: { replace?: boolean }) => {
      void defaultRouterService.navigate(String(to), undefined, options);
    }) as NavigateFunction;
    await handleLogin(event, navigate);
  }
}

@uimodel("ngx-decaf-crud-form", { buttons: { clear: false } })
@uihandlers({
  login: LoginFormHandler,
})
@model()
export class LoginForm extends Model {
  @required()
  @minlength(4)
  @uielement("ngx-decaf-crud-field", {
    label: "login.username.label",
    placeholder: "login.username.placeholder",
  })
  username!: string;

  @uielement("ngx-decaf-crud-field", {
    label: "login.password.label",
    placeholder: "login.password.placeholder",
  })
  @password()
  @required()
  password!: string;

  constructor(args: ModelArg<LoginForm> = {}) {
    super(args);
  }
}
