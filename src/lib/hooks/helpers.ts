import { CrudOperations, OperationKeys } from "@decaf-ts/db-decorators";

/**
 * @description Determines whether a CRUD operation is permitted for a given state.
 * @summary Holds the rule used by {@link useRgxBase}: the operation must be listed,
 * the component must not be in CREATE, and the operation must differ from the one
 * currently being performed (case-insensitively).
 * @param {string} operation - CRUD operation to check.
 * @param {CrudOperations[] | undefined} operations - Allowed operations.
 * @param {CrudOperations | ''} currentOperation - Operation currently being performed.
 * @return {boolean} Whether the operation is currently allowed.
 * @function isOperationAllowed
 * @memberOf module:for-react
 */
export function isOperationAllowed(
  operation: string,
  operations: CrudOperations[] | undefined,
  currentOperation: CrudOperations | ""
): boolean {
  if (!operations || !Array.isArray(operations)) {
    return false;
  }
  return (
    operations.includes(operation as CrudOperations) &&
    currentOperation !== OperationKeys.CREATE &&
    ((currentOperation || "").toLowerCase() !== operation.toLowerCase() ||
      !currentOperation)
  );
}
