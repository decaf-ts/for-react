/**
 * @module lib/components/modal/modal.helpers
 * @description Imperative presentation helpers for the modal components.
 * @summary Mounts {@link DecafModal} in the overlay host through `mountOverlay`, presents it,
 * and returns an `IDecafModal` adapter exposing every interface member. Also exports the
 * confirm and alert builders `presentModalConfirm` and `presentModalAlert`.
 */
import React from "react";
import { OperationKeys } from "@decaf-ts/db-decorators";
import type { IDecafModal } from "@decaf-ts/ui-decorators";
import { ActionRoles } from "../../engine/constants.js";
import type { ActionRole } from "../../shared/types.js";
import type { KeyValue } from "../../engine/types.js";
import { mountOverlay, type OverlayHost } from "../../utils/overlay-host.js";
import { RgxComponentRegistry } from "../../engine/ComponentRegistry.js";
import { RgxRenderingEngine } from "../../engine/RgxRenderingEngine.js";
import {
  DecafModal,
  type DecafModalHandle,
  type DecafModalProps,
} from "./DecafModal.js";
import { DecafModalConfirm } from "./DecafModalConfirm.js";

/**
 * @description Registers the confirm component tag when the host has not registered defaults.
 * @summary Registers `ngx-decaf-modal-confirm` as a display component through
 * `RgxRenderingEngine.registerComponent` so `presentModalConfirm`/`presentModalAlert` and
 * `engine.getModal({ tag: "ngx-decaf-modal-confirm" })` render the confirm body without
 * requiring the host to call `registerDefaultComponents` first.
 * @return {void}
 * @function ensureConfirmTagRegistered
 * @memberOf module:for-react
 */
function ensureConfirmTagRegistered(): void {
  if (!RgxComponentRegistry.get("ngx-decaf-modal-confirm")) {
    RgxRenderingEngine.registerComponent(
      "ngx-decaf-modal-confirm",
      DecafModalConfirm,
      { kind: "display" }
    );
  }
}

/**
 * @description Builds the `IDecafModal` adapter over the mounted modal controller.
 * @summary Read-only members read the live modal snapshot; lifecycle methods delegate to the
 * controller.
 * @param {React.MutableRefObject<DecafModalHandle | null>} controllerRef - Controller ref.
 * @param {DecafModalProps} props - Props the modal was mounted with.
 * @return {IDecafModal} The adapter.
 * @function createModalAdapter
 * @memberOf module:for-react
 */
function createModalAdapter(
  controllerRef: React.MutableRefObject<DecafModalHandle | null>,
  props: DecafModalProps
): IDecafModal {
  const snapshot = () => controllerRef.current?.getSnapshot();
  const adapter = {
    get isOpen(): boolean {
      return snapshot()?.isOpen ?? false;
    },
    set isOpen(value: boolean) {
      if (value) void controllerRef.current?.present();
      else void controllerRef.current?.cancel();
    },
    get title(): string {
      return props.title ?? "";
    },
    get tag(): string | undefined {
      return props.tag;
    },
    get options(): KeyValue {
      return snapshot()?.options ?? {};
    },
    get globals(): KeyValue {
      return snapshot()?.globals ?? (props.globals ?? {});
    },
    get inlineContent(): unknown {
      return snapshot()?.inlineContent ?? props.inlineContent;
    },
    inlineContentPosition: props.inlineContentPosition ?? "bottom",
    fullscreen: props.fullscreen ?? false,
    expandable: props.expandable ?? false,
    borders: props.borders ?? true,
    lightBox: props.lightBox ?? false,
    headerTransparent: props.headerTransparent ?? false,
    headerBackground: props.headerBackground ?? "transparent",
    showHeader: props.showHeader ?? true,
    showCloseButton: props.showCloseButton ?? true,
    get expanded(): boolean {
      return snapshot()?.expanded ?? false;
    },
    get iconColor(): string {
      return snapshot()?.iconColor ?? "dark";
    },
    get modal(): HTMLElement | null {
      return snapshot()?.modal ?? null;
    },
    ngOnInit: async (): Promise<void> => undefined,
    prepare: (options: KeyValue = {}): Promise<void> =>
      controllerRef.current?.prepare(options) ?? Promise.resolve(),
    parseInlineContent: (): void => undefined,
    create: async (inputProps: KeyValue = {}): Promise<unknown> =>
      controllerRef.current?.create(inputProps),
    present: (): Promise<void> =>
      controllerRef.current?.present() ?? Promise.resolve(),
    cancel: (): Promise<void> =>
      controllerRef.current?.cancel() ?? Promise.resolve(),
    confirm: (event?: { data?: unknown }): Promise<void> =>
      controllerRef.current?.confirm(event) ?? Promise.resolve(),
    handleEvent: (event: unknown): Promise<void> =>
      controllerRef.current?.handleEvent(event) ?? Promise.resolve(),
    handleWillDismiss: (event: unknown): Promise<unknown> =>
      controllerRef.current?.handleWillDismiss(event) ??
      Promise.resolve({}),
    handleExpandToggle: (): void => controllerRef.current?.handleExpandToggle(),
    willDismissEvent: {
      emit: (value: unknown): void =>
        controllerRef.current?.emitWillDismiss(value),
    },
  };
  return adapter as unknown as IDecafModal;
}

/**
 * @description Mounts and presents a {@link DecafModal} imperatively.
 * @summary Defaults `globals.operation` to `OperationKeys.CREATE` when absent, mounts the modal
 * through the overlay host, prepares and presents it and returns the `IDecafModal` adapter.
 * Unmounts the host once dismissed. Returns `undefined` without a `document`.
 * @param {DecafModalProps} [props={}] - Modal props.
 * @param {KeyValue} [options={}] - Options passed to the modal `prepare` step.
 * @return {Promise<IDecafModal | undefined>} The presented adapter, or `undefined` on the server.
 * @function presentModal
 * @memberOf module:for-react
 */
export async function presentModal(
  props: DecafModalProps = {},
  options: KeyValue = {}
): Promise<IDecafModal | undefined> {
  if (typeof document === "undefined") return undefined;
  if (props.tag === "ngx-decaf-modal-confirm") ensureConfirmTagRegistered();
  const incomingGlobals = props.globals ?? {};
  const globals: KeyValue = { ...incomingGlobals };
  if (!globals["operation"]) globals["operation"] = OperationKeys.CREATE;
  const controllerRef: React.MutableRefObject<DecafModalHandle | null> = {
    current: null,
  };
  const mountedRef: { current?: OverlayHost } = {};
  let unmounted = false;
  const unmountOnce = (): void => {
    if (unmounted) return;
    unmounted = true;
    mountedRef.current?.unmount();
  };
  const modalProps: DecafModalProps = {
    ...props,
    globals,
    handleRef: controllerRef,
    onWillDismiss: (detail: unknown) => {
      props.onWillDismiss?.(detail);
      unmountOnce();
    },
    onDidDismiss: (detail: unknown) => {
      props.onDidDismiss?.(detail);
      unmountOnce();
    },
    onIsOpenChange: (open: boolean) => {
      props.onIsOpenChange?.(open);
    },
  };
  const mounted = mountOverlay(React.createElement(DecafModal, modalProps as never));
  mountedRef.current = mounted;
  if (!mounted) return undefined;
  try {
    await controllerRef.current?.create(options);
  } catch (error) {
    unmountOnce();
    throw error;
  }
  return createModalAdapter(controllerRef, {
    ...props,
    globals,
  });
}

/**
 * @description Presents a standard confirmation modal.
 * @summary Opens `DecafModal` with the confirm tag, a transparent header, the confirm classes
 * and `globals` `{ role, ...props, alert: false }`.
 * @param {KeyValue} [props={}] - Confirm modal props merged into `globals`.
 * @param {ActionRole} [role="confirm"] - Dismiss role applied to the modal.
 * @return {Promise<IDecafModal | undefined>} The presented adapter.
 * @function presentModalConfirm
 * @memberOf module:for-react
 */
export async function presentModalConfirm(
  props: KeyValue = {},
  role: ActionRole = ActionRoles.confirm
): Promise<IDecafModal | undefined> {
  return presentModal({
    tag: "ngx-decaf-modal-confirm",
    headerTransparent: true,
    className: `dcf-modal-confirm dcf-${role}`,
    globals: Object.assign({}, { role }, props, { alert: false }),
  } as DecafModalProps);
}

/**
 * @description Presents an alert-style confirmation modal.
 * @summary Opens `DecafModal` with the confirm tag, a transparent header, the alert classes,
 * the close button and `globals` `{ role, ...props, alert: true }`.
 * @param {KeyValue} [props={}] - Alert modal props merged into `globals`.
 * @param {ActionRole} [role="close"] - Dismiss role applied to the modal.
 * @return {Promise<IDecafModal | undefined>} The presented adapter.
 * @function presentModalAlert
 * @memberOf module:for-react
 */
export async function presentModalAlert(
  props: KeyValue = {},
  role: ActionRole = ActionRoles.close
): Promise<IDecafModal | undefined> {
  return presentModal({
    tag: "ngx-decaf-modal-confirm",
    headerTransparent: true,
    className: `dcf-modal-confirm dcf-modal-alert dcf-${role}`,
    showCloseButton: true,
    globals: Object.assign({}, { role }, props, { alert: true }),
  } as DecafModalProps);
}
