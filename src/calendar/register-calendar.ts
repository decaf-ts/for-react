/**
 * @module module:for-react.calendar.register-calendar
 * @description Explicit registration of the calendar component in the React registry.
 * @summary Registers {@link DecafCalendar} under the `ngx-decaf-calendar` selector as a
 * `display` component. Importing the `./calendar` entry never registers the tag as a side
 * effect; hosts call {@link registerCalendarComponents} during application boot.
 */
import { RgxRenderingEngine } from "../lib/engine/RgxRenderingEngine.js";
import { DecafCalendar } from "./components/calendar/DecafCalendar.js";

/**
 * @description Registers {@link DecafCalendar} under `ngx-decaf-calendar`.
 * @summary Idempotent: registering the same component under the same tag is a no-op, so
 * repeated calls are safe. The tag matches the for-angular selector models carry in their
 * decorators and is declared with kind `display`.
 * @return {void}
 * @function registerCalendarComponents
 * @memberOf module:for-react.calendar
 * @example
 * ```ts
 * import { registerCalendarComponents } from "@decaf-ts/for-react/calendar";
 * registerCalendarComponents();
 * ```
 */
export function registerCalendarComponents(): void {
  RgxRenderingEngine.registerComponent("ngx-decaf-calendar", DecafCalendar, {
    kind: "display",
  });
}
