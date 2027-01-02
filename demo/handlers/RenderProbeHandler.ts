/**
 * @module app/handlers/RenderProbeHandler
 * @description Demo handler for model render, click and transaction hooks.
 * @summary Ported from `../for-angular/src/app/handlers/RenderProbeHandler.ts`: presents a
 * toast for each demonstration hook and persists submits through the model host when the
 * engine dispatches a submit event.
 */
import { ComponentEventNames } from "@decaf-ts/ui-decorators";
import { getRgxToast, RgxEventHandler } from "../../src/lib";

/**
 * @description Demo handler that reports model UI and transaction hooks.
 * @class RenderProbeHandler
 * @extends {RgxEventHandler}
 * @memberOf module:app/handlers/RenderProbeHandler
 */
export class RenderProbeHandler extends RgxEventHandler {
  /** @description Presents a toast with the given message. */
  static show(message: string, position: "top" | "bottom" = "top"): void {
    setTimeout(() => {
      void getRgxToast()
        .create({ message, duration: 3000, position })
        .then((toast) => {
          const present = (toast as { present?: () => Promise<void> } | null)?.present;
          if (present) void present.call(toast);
        })
        .catch(() => undefined);
    }, 0);
  }

  /** @description Inline callback used by the `@uionrender` demo. */
  static async showToast(
    _component: unknown,
    name: unknown,
    _value: unknown
  ): Promise<void> {
    void _component;
    void _value;
    RenderProbeHandler.show(`Async hook: ${String(name)}`, "bottom");
  }

  /** @description Shows a toast when the render hook runs. */
  override async render(_component: unknown, name?: unknown): Promise<void> {
    RenderProbeHandler.show(`Render hook fired: ${String(name)}`);
  }

  /** @description Shows a toast for a decorated click event. */
  override async handleClick(
    _component: unknown,
    _event?: unknown,
    prop?: unknown
  ): Promise<void> {
    RenderProbeHandler.show(`Click hook fired: ${String(prop)}`);
  }

  /**
   * @description Handles the SubmitEvent key fallback and persists through the host model.
   * @summary Mirrors the for-angular class: no `SubmitEvent` member exists, so handler
   * resolution falls back to `handle`, which persists the submit with redirect enabled and
   * shows no toast. Other fallback keys only show a toast.
   */
  override async handle(
    event?: unknown,
    data?: unknown,
    instance?: unknown
  ): Promise<void> {
    const payload = (event ?? {}) as Record<string, unknown>;
    if (payload["name"] === ComponentEventNames.Submit) {
      const host = (instance ?? this) as {
        submit?: (
          event: unknown,
          repository?: unknown,
          redirect?: boolean
        ) => Promise<unknown>;
      };
      if (host && typeof host.submit === "function") {
        await host.submit(
          { ...payload, data: payload["data"] ?? data },
          undefined,
          true
        );
        return;
      }
    }
    RenderProbeHandler.show("handle fired (fallback for a key without its own method)");
  }

  /** @description Shows the CREATE pre-hook toast and returns the model unchanged. */
  override async beforeCreate(model: unknown): Promise<unknown> {
    RenderProbeHandler.show("beforeCreate fired");
    return model;
  }

  /** @description Shows the UPDATE pre-hook toast and returns the model unchanged. */
  override async beforeUpdate(model: unknown): Promise<unknown> {
    RenderProbeHandler.show("beforeUpdate fired");
    return model;
  }

  /** @description Shows the CREATE post-hook toast and returns the model unchanged. */
  override async afterCreate(model: unknown): Promise<unknown> {
    RenderProbeHandler.show("afterCreate fired", "bottom");
    return model;
  }

  /** @description Shows the UPDATE post-hook toast and returns the model unchanged. */
  override async afterUpdate(model: unknown): Promise<unknown> {
    RenderProbeHandler.show("afterUpdate fired", "bottom");
    return model;
  }
}
