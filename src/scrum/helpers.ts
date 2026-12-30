/** @module scrum/helpers */
import type { ScrumConfig } from "./interfaces.js";

/**
 * @description Normalizes a task's sprint id.
 * @summary `null`, `undefined` and the empty string identify backlog tasks; non-empty ids are
 * returned without trimming.
 * @template T - Host task type.
 * @param {ScrumConfig<T>} config - Scrum task accessors.
 * @param {T} item - Host task to inspect.
 * @returns {string | null} Sprint id or `null` when the task is in the backlog.
 * @function scrumSprintIdOf
 * @memberOf module:for-react.scrum
 */
export function scrumSprintIdOf<T>(
  config: ScrumConfig<T>,
  item: T
): string | null {
  const value = config.sprint(item);
  return value === null || value === undefined || value === ""
    ? null
    : String(value);
}
