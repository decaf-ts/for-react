/**
 * @module app/handlers/CronSelectorHandler
 * @description Handler for the cron selector model route.
 * @summary Ported from `../for-angular/src/app/handlers/CronSelectorHandler.ts`. The React
 * engine calls handler members bound to the node handle (AD-004): the render hook captures the
 * cron builder and the current-cron line, and the builder `changeEvent` mirrors its emitted
 * expression into the line.
 */
import { RgxEventHandler } from "../../src/lib";

/** @description Node handle surface the handler uses. */
interface IRgxNodeHandle {
  readonly name?: string;
  setInput(key: string, value: unknown): void;
}

/** @description Initial cron expression shown by the reference page. */
const DEFAULT_CRON = "0 9 * * *";

/**
 * @description Mirrors cron builder changes into the current-cron line.
 * @class CronSelectorHandler
 * @extends {RgxEventHandler}
 * @memberOf module:app/handlers/CronSelectorHandler
 */
export class CronSelectorHandler extends RgxEventHandler {
  /** @description Current cron builder node captured by its render hook. */
  static builder?: IRgxNodeHandle;
  /** @description Current-cron line node captured by its render hook. */
  static currentLine?: IRgxNodeHandle;
  /** @description Current expression, reset when a new builder node renders. */
  static currentCron = DEFAULT_CRON;

  /**
   * @description Captures the cron builder or the current-cron line.
   * @param {unknown} component - Rendered node handle.
   * @param {unknown} name - Field property name.
   * @return {Promise<void>} Resolves after the capture.
   */
  override async render(
    component: unknown,
    name?: unknown
  ): Promise<void> {
    const node = component as IRgxNodeHandle;
    if (name === "cron") {
      if (CronSelectorHandler.builder !== node) {
        CronSelectorHandler.builder = node;
        CronSelectorHandler.currentLine = undefined;
        CronSelectorHandler.currentCron = DEFAULT_CRON;
      }
      return;
    }
    if (name === "currentCron") {
      CronSelectorHandler.currentLine = node;
      node.setInput("cron", CronSelectorHandler.currentCron);
    }
  }

  /**
   * @description Mirrors the builder `changeEvent` expression into the current-cron line.
   * @param {unknown} _component - Emitting node handle.
   * @param {unknown} [event] - Emitted cron expression (string) or detail object.
   * @return {void}
   */
  changeEvent(_component: unknown, event?: unknown): void {
    void _component;
    const cron =
      typeof event === "string"
        ? event
        : typeof (event as { value?: unknown } | undefined)?.value === "string"
          ? String((event as { value?: unknown }).value)
          : DEFAULT_CRON;
    CronSelectorHandler.currentCron = cron;
    CronSelectorHandler.currentLine?.setInput("cron", cron);
  }
}
