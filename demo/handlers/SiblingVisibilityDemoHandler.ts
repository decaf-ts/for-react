/**
 * @module app/handlers/SiblingVisibilityDemoHandler
 * @description Handlers for the switch-driven sibling field visibility demo.
 * @summary Ported from `../for-angular/src/app/handlers/SiblingVisibilityDemoHandler.ts`.
 */
import type { RgxFormControl } from "../../src/lib";
import { RgxEventHandler } from "../../src/lib";
import { RenderProbeHandler } from "./RenderProbeHandler";

/** @description Handles the controlling switch change on the emitting field node. */
export class SiblingVisibilityDemoHandler extends RgxEventHandler {
  /** @description Toggles the sibling fields when the controlling switch changes. */
  ChangeEvent(component: unknown, event: { value?: unknown }): void {
    const hidden = String(event?.value) === "true";
    const node = component as {
      findComponent?: (name: string) => unknown;
    };
    for (const name of ["street", "city"]) {
      const sibling = node?.findComponent?.(name) as
        | {
            setInput: (key: string, value: unknown) => void;
            props: Record<string, unknown>;
          }
        | undefined;
      if (!sibling) continue;
      sibling.setInput("visibility", { hidden });
      const control = sibling.props["formControl"] as RgxFormControl | undefined;
      if (control) {
        if (hidden) control.disable();
        else control.enable();
      }
    }
  }
}

/** @description Submit probe for the visibility demo. */
export class SiblingVisibilitySubmitHandler extends RgxEventHandler {
  /** @description Reports the submit payload without persisting. */
  override async handle(
    event?: unknown,
    data?: unknown,
    ...args: unknown[]
  ): Promise<void> {
    void args;
    const payload = (event ?? {}) as Record<string, unknown>;
    RenderProbeHandler.show(
      `Submit payload: ${JSON.stringify(payload["data"] ?? data ?? {})}`
    );
  }
}
