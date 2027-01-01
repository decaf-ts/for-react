/**
 * @module app/handlers/RouteHandlersDemoHandler
 * @description Route-scoped submit handler used by the handlers demonstration.
 * @summary Ported from `../for-angular/src/app/handlers/RouteHandlersDemoHandler.ts`: shows
 * the route override toast and persists through the renderer host.
 */
import type { CrudOperations } from "@decaf-ts/db-decorators";
import type { Model } from "@decaf-ts/decorator-validation";
import { ComponentEventNames } from "@decaf-ts/ui-decorators";
import { RgxEventHandler } from "../../src/lib";
import { RenderProbeHandler } from "./RenderProbeHandler";

/**
 * @description Handler for route-level submit overrides.
 * @class RouteHandlersDemoHandler
 * @extends {RgxEventHandler}
 * @memberOf module:app/handlers/RouteHandlersDemoHandler
 */
export class RouteHandlersDemoHandler extends RgxEventHandler {
  /** @description Shows the route override, then persists the submit through the model host. */
  override async handle(
    event?: unknown,
    data?: unknown,
    instance?: unknown,
    ...args: unknown[]
  ): Promise<void> {
    const payload = (event ?? {}) as Record<string, unknown>;
    RenderProbeHandler.show("Route handler fired: submit");
    if (payload["name"] !== ComponentEventNames.Submit) return;
    const host = instance as
      | {
          submit?: (
            event: unknown,
            repository?: unknown,
            redirect?: boolean
          ) => Promise<unknown>;
        }
      | undefined;
    if (!host || typeof host.submit !== "function") return;
    const submitEvent = {
      ...payload,
      data: payload["data"] ?? data,
      role: payload["role"] ?? (args[0] as CrudOperations | undefined),
    };
    await host.submit(submitEvent as unknown as { data?: Model }, undefined, true);
  }
}
