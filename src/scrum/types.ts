/** @module scrum/types */
/**
 * @description Why an assignment request is refused without changing the host's task.
 * @summary Reported through `SprintAssignmentRejectedEvent.reason`. The rejection ladder runs in
 * the order `disabled`, `readonly`, `loading`, `error`, `unchanged` and `unknown-sprint`.
 * @type {string}
 * @memberOf module:for-react.scrum
 */
export type ScrumAssignmentRejectionReason =
  | "disabled"
  | "error"
  | "loading"
  | "readonly"
  | "unchanged"
  | "unknown-sprint";
