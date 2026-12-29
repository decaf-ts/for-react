/**
 * @module lib/utils/constants
 * @description Shared constants used by the React services and helpers.
 * @summary Exposes the runtime CRUD operation roles so consumers can tell CRUD
 * operation keys from other role values such as `confirm` or `close`.
 */
import { OperationKeys } from "@decaf-ts/db-decorators";
import type { CrudOperations } from "@decaf-ts/db-decorators";

/**
 * @description Runtime list of the supported CRUD operation roles.
 * @summary Mirrors the `CrudOperations` union (a type-only construct) so consumers
 * can validate and normalize route operation values.
 * @const CrudOperationRoles
 * @memberOf module:lib/utils/constants
 */
export const CrudOperationRoles = [
  OperationKeys.CREATE,
  OperationKeys.READ,
  OperationKeys.UPDATE,
  OperationKeys.DELETE,
] as CrudOperations[];
