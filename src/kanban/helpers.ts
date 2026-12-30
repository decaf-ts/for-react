import type {
  KanbanColumnConfig,
  KanbanConfig,
  KanbanFieldMap,
} from "./interfaces.js";

/**
 * @description Stringifies a mapped task value, converting `null` and `undefined` to `''`.
 * @param {unknown} value - Value read from the task property.
 * @returns {string} The stringified value or `''` when the value is nullish.
 * @function fieldToString
 */
function fieldToString(value: unknown): string {
  return value === null || value === undefined ? "" : String(value);
}

/**
 * @description Builds a board configuration from task property names.
 * @summary The id, title and status accessors stringify the mapped property, turning nullish values
 * into `''`. The optional swimlane accessor returns `undefined` for nullish values.
 * @param {KanbanFieldMap<T>} fields - Property mapping for id, title, status and optional swimlane.
 * @param {ReadonlyArray<KanbanColumnConfig>} columns - Ordered column definitions.
 * @returns {KanbanConfig<T>} Accessors that read and stringify the mapped task values.
 * @typeParam T - Host task type rendered by the board.
 * @function kanbanConfigFromFields
 * @memberOf module:for-react.kanban
 * @example
 * ```ts
 * const config = kanbanConfigFromFields<Task>({ id: "id", title: "title", status: "status" }, columns);
 * ```
 */
export function kanbanConfigFromFields<T extends object>(
  fields: KanbanFieldMap<T>,
  columns: readonly KanbanColumnConfig[]
): KanbanConfig<T> {
  const config: KanbanConfig<T> = {
    id: (item: T) => fieldToString(item[fields.id]),
    title: (item: T) => fieldToString(item[fields.title]),
    status: (item: T) => fieldToString(item[fields.status]),
    columns,
  };
  if (fields.swimlane) {
    const swimlane = fields.swimlane;
    return {
      ...config,
      swimlane: (item: T) => {
        const value = item[swimlane];
        return value === null || value === undefined
          ? undefined
          : String(value);
      },
    };
  }
  return config;
}
