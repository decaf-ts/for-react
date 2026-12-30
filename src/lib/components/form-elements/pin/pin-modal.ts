/**
 * @module lib/components/form-elements/pin/pin-modal
 * @description Modal presentation helper for the pin component.
 * @summary Exposes {@link presentModalPin}, which opens `ngx-decaf-pin` inside `DecafModal`
 * through the R09 `presentModal` helper, mirroring `presentModalConfirm`.
 */
import type { IDecafModal } from "@decaf-ts/ui-decorators";
import { ActionRoles } from "../../../engine/constants.js";
import { RgxComponentRegistry } from "../../../engine/ComponentRegistry.js";
import { RgxRenderingEngine } from "../../../engine/RgxRenderingEngine.js";
import { presentModal } from "../../modal/modal.helpers.js";
import type { DecafModalProps } from "../../modal/DecafModal.js";
import { DecafPin } from "./DecafPin.js";
import type { IPinModalProps } from "./theme.js";

/**
 * @description Extracts the dismiss data string from a modal dismiss detail.
 * @summary Accepts a raw string payload, an object carrying `data`, or a native event-like
 * detail carrying `detail.data`; returns `undefined` for an absent or cancelled dismissal.
 * @param {unknown} detail - Dismiss detail delivered by the modal lifecycle callback.
 * @return {string | undefined} The confirmed code, or `undefined` when absent.
 * @function parseDismissData
 * @memberOf module:lib/components/form-elements/pin/pin-modal
 */
function parseDismissData(detail: unknown): string | undefined {
  if (detail === null || detail === undefined) return undefined;
  if (typeof detail === "string") return detail.length ? detail : undefined;
  if (typeof detail !== "object") return String(detail);
  const record = detail as {
    data?: unknown;
    detail?: { data?: unknown };
  };
  const data = record.data ?? record.detail?.data;
  if (data === null || data === undefined) return undefined;
  return String(data);
}

/**
 * @description Presents the pin component inside the shared modal.
 * @summary Opens `ngx-decaf-pin` in `DecafModal` with transparent header styling and the
 * `dcf-modal-pin` class; the simplified props are forwarded through `globals` with the confirm
 * role. The pin tag is registered as a `field` component through the strict engine API when the
 * host has not registered defaults. With
 * `awaitDismiss` false (default) the helper resolves with the presented `IDecafModal` adapter;
 * with `awaitDismiss` true it awaits the dismissal and resolves the confirmed code (the child
 * `codeCompleteEvent` carries `data`), or `undefined` when the modal is cancelled. Resolves
 * `undefined` without a `document`.
 * @param {IPinModalProps} [props={}] - Simplified pin props forwarded to `ngx-decaf-pin`.
 * @param {boolean} [awaitDismiss=false] - When true, awaits the dismissal and resolves the code.
 * @return {Promise<IDecafModal | string | undefined>} The present
 * `IDecafModal` adapter by default, or the confirmed code / `undefined` with `awaitDismiss`.
 * @memberOf module:lib/components/form-elements/pin/pin-modal
 * @example
 * ```ts
 * const modal = await presentModalPin({ length: 4, mustConfirmCode: true });
 * const code = await presentModalPin({ length: 4, mustConfirmCode: true }, true);
 * ```
 */
export async function presentModalPin(
  props?: IPinModalProps
): Promise<IDecafModal | undefined>;
export async function presentModalPin(
  props: IPinModalProps | undefined,
  awaitDismiss: true
): Promise<string | undefined>;
export async function presentModalPin(
  props: IPinModalProps = {},
  awaitDismiss: boolean = false
): Promise<IDecafModal | string | undefined> {
  if (!RgxComponentRegistry.get("ngx-decaf-pin")) {
    RgxRenderingEngine.registerComponent("ngx-decaf-pin", DecafPin, {
      kind: "field",
    });
  }
  if (typeof document === "undefined") return undefined;
  let resolveDismiss: ((value: string | undefined) => void) | undefined;
  const dismissed = awaitDismiss
    ? new Promise<string | undefined>((resolve) => {
        resolveDismiss = resolve;
      })
    : undefined;
  const modalProps: DecafModalProps = {
    tag: "ngx-decaf-pin",
    headerTransparent: true,
    className: "dcf-modal-pin",
    globals: Object.assign({}, { role: ActionRoles.confirm }, props, {
      alert: false,
    }) as unknown as DecafModalProps["globals"],
  };
  if (awaitDismiss) {
    modalProps.onWillDismiss = (detail: unknown): void => {
      resolveDismiss?.(parseDismissData(detail));
    };
  }
  const modal = await presentModal(modalProps, {});
  if (awaitDismiss) {
    if (!modal) {
      resolveDismiss?.(undefined);
      return dismissed;
    }
    return dismissed;
  }
  return modal;
}
