/**
 * @module engine/form-context
 * @description React context for a crud-field host wrapping a field hook.
 * @summary Replaces the for-angular `DCF_CRUD_FIELD_HOST` injection token.
 * @memberOf module:for-react
 */
import { createContext } from "react";

/**
 * @description Contract of the crud-field host context value.
 * @summary Exposes the host's shared accessible id so a hosted field derives its
 * error and helper ids from the wrapper.
 * @interface RgxCrudFieldHost
 * @memberOf module:for-react
 */
export interface RgxCrudFieldHost {
  inputId: () => string;
}

/**
 * @description Context carrying the crud-field host wrapping a field.
 * @summary Absent on standalone usage, where the field derives its ids from its
 * own `inputId`.
 * @const RgxCrudFieldHostContext
 * @memberOf module:for-react
 */
export const RgxCrudFieldHostContext = createContext<RgxCrudFieldHost | null>(
  null
);
