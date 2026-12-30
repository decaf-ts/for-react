/** @module scrum/constants */
/**
 * @description Identifier of the synthetic column used to render unassigned backlog tasks.
 * @summary The backlog board always reports this column id from its status accessor and never
 * writes it back to host tasks.
 * @constant
 * @type {string}
 * @default "backlog"
 * @memberOf module:for-react.scrum
 */
export const SCRUM_BACKLOG_COLUMN_ID = "backlog";
