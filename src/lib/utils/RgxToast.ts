/**
 * @module lib/utils/RgxToast
 * @description Toast notification helper backed by the first-party {@link DecafToast}.
 * @summary Exposes the `RgxToast` singleton and the `getRgxToast()` factory used by the
 * rendering engine to show informational, success, warning and error messages.
 */
import React from "react";
import type {
  DecafToastOptions,
  DecafToastRole,
  IDecafToast,
} from "@decaf-ts/ui-decorators";
import {
  DecafToast,
  type DecafToastHandle,
} from "../components/toast/DecafToast.js";
import { DEFAULT_TOAST_OPTIONS } from "./constants.js";
import { mountOverlay, type OverlayHost } from "./overlay-host.js";
import type { IToastEventDetail, ToastOptions } from "../shared/types.js";

/** @description Toast handle returned by {@link RgxToast.create} after presentation. */
export type RgxToastInstance = DecafToastHandle;

/** @description Cached singleton returned by {@link getRgxToast}. */
let instance: RgxToast | undefined;

/**
 * @description Inert toast handle used when no DOM is available.
 * @summary Resolves every lifecycle call without throwing so server rendering stays safe.
 * @return {RgxToastInstance} The inert handle.
 * @function createInertToastHandle
 * @memberOf module:for-react
 */
function createInertToastHandle(): RgxToastInstance {
  const detail = <T = unknown,>(): Promise<IToastEventDetail<T>> =>
    Promise.resolve({ data: undefined as T | undefined, role: undefined });
  return {
    present: async () => undefined,
    dismiss: async () => false,
    onWillDismiss: detail,
    onDidDismiss: detail,
  };
}

/**
 * @description Toast notification helper backed by {@link DecafToast}.
 * @summary Wraps host-mounted {@link DecafToast} instances with a small API for semantic
 * messages. `error` and `warn` await dismissal and return the role, so callers can react to
 * user interaction.
 * @class RgxToast
 * @param {ToastOptions} [options={}] - Default toast options, merged over {@link DEFAULT_TOAST_OPTIONS}.
 * @implements {IDecafToast}
 * @example
 * ```typescript
 * const toast = getRgxToast();
 * await toast.success("Saved.");
 * if ((await toast.warn("This cannot be undone")) !== "cancel") proceed();
 * ```
 */
export class RgxToast implements IDecafToast {
  /**
   * @description Base configuration reused by every toast operation.
   * @memberOf module:for-react
   */
  options: DecafToastOptions;

  /** @description Toast currently on screen, so it can be dismissed or replaced. */
  private current: RgxToastInstance | null = null;

  /** @description Serialization queue for overlapping presentation requests. */
  private queue: Promise<void> = Promise.resolve();

  /**
   * @description Creates a toast helper with defaults merged under the supplied options.
   * @param {ToastOptions} [options={}] - Overrides for the default toast options.
   * @memberOf module:for-react
   */
  constructor(options: ToastOptions = {}) {
    this.options = { ...DEFAULT_TOAST_OPTIONS, ...options } as DecafToastOptions;
  }

  /**
   * @description Displays an error toast and waits for its dismissal.
   * @param {string} message - The error message to display.
   * @return {Promise<DecafToastRole>} The role that dismissed the toast.
   * @memberOf module:for-react
   */
  async error(message: string): Promise<DecafToastRole> {
    return this.showAndAwaitDismiss(message, "danger");
  }

  /**
   * @description Displays a warning toast and waits for its dismissal.
   * @param {string} message - The warning message to display.
   * @return {Promise<DecafToastRole>} The role that dismissed the toast.
   * @memberOf module:for-react
   */
  async warn(message: string): Promise<DecafToastRole> {
    return this.showAndAwaitDismiss(message, "warning");
  }

  /**
   * @description Displays a success toast and resolves once presented.
   * @param {string} message - The success message to display.
   * @return {Promise<void>} Resolves once the toast is presented.
   * @memberOf module:for-react
   */
  async success(message: string): Promise<void> {
    await this.show(message, { color: "success" });
  }

  /**
   * @description Displays a neutral, informational toast.
   * @param {string} message - The message to display.
   * @param {ToastOptions} [options={}] - Extra configuration, merged over the toast defaults.
   * @return {Promise<void>} Resolves once the toast is presented.
   * @memberOf module:for-react
   */
  async inform(message: string, options: ToastOptions = {}): Promise<void> {
    await this.show(message, {
      ...DEFAULT_TOAST_OPTIONS,
      ...options,
      color: "dark",
    });
  }

  /**
   * @description Presents a toast, dismissing any toast still on screen.
   * @summary Serializes concurrent requests, replaces the active toast and waits for presentation.
   * @param {string} message - The message to display.
   * @param {ToastOptions} [options] - Toast configuration overrides.
   * @return {Promise<void>} Resolves once the toast is presented.
   * @memberOf module:for-react
   */
  async show(message: string, options?: ToastOptions): Promise<void> {
    await this.present(message, options);
  }

  /**
   * @description Queues a task after every earlier toast lifecycle operation.
   * @template T - Result type of the task.
   * @param {function(): Promise<T>} task - Serialized operation.
   * @return {Promise<T>} The task result.
   * @memberOf module:for-react
   */
  private enqueue<T>(task: () => Promise<T>): Promise<T> {
    const run = this.queue.then(task, task);
    this.queue = run.then(
      () => undefined,
      () => undefined
    );
    return run;
  }

  /**
   * @description Presents a toast after dismissing the current toast.
   * @param {string} message - Message to display.
   * @param {ToastOptions} [options] - Toast configuration overrides.
   * @return {Promise<RgxToastInstance>} The presented toast handle.
   * @memberOf module:for-react
   */
  private present(
    message: string,
    options?: ToastOptions
  ): Promise<RgxToastInstance> {
    return this.enqueue(async () => {
      await this.dismissCurrent();
      return this.create({
        ...this.options,
        ...options,
        message,
      } as ToastOptions);
    });
  }

  /**
   * @description Creates and presents a toast component, then tracks it as the active one.
   * @summary Merges {@link DEFAULT_TOAST_OPTIONS}, maps the legacy `cssClass` option to the
   * component `className` input, forwards only the enumerated keys and mounts the component
   * through the overlay host. The host is destroyed 50 ms after `didDismiss`.
   * @param {ToastOptions} options - Toast configuration.
   * @return {Promise<RgxToastInstance>} The created and presented toast handle.
   * @memberOf module:for-react
   */
  async create(options: ToastOptions): Promise<RgxToastInstance> {
    const { cssClass, ...rest } = options ?? {};
    const resolvedOptions = {
      ...DEFAULT_TOAST_OPTIONS,
      ...rest,
    } as DecafToastOptions & Record<string, unknown>;
    const optionKeys = [
      "message",
      "header",
      "color",
      "duration",
      "position",
      "animated",
      "className",
      "buttons",
      "icon",
      "layout",
      "translucent",
    ] as const;
    const props: Record<string, unknown> = {};
    for (const key of optionKeys) {
      if (resolvedOptions[key] !== undefined)
        props[key] = resolvedOptions[key];
    }
    if (cssClass !== undefined) props["className"] = cssClass;
    const toastRef = React.createRef<DecafToastHandle>();
    const hostRef: { current?: OverlayHost } = {};
    props["ref"] = toastRef;
    props["onDidDismiss"] = () => {
      setTimeout(() => hostRef.current?.unmount(), 50);
    };
    const mounted = mountOverlay(React.createElement(DecafToast, props));
    hostRef.current = mounted;
    const handle = toastRef.current;
    if (!mounted || !handle) return createInertToastHandle();
    this.current = handle;
    await handle.present();
    return handle;
  }

  /**
   * @description Creates a colored toast, presents it and resolves with the dismissal role.
   * @param {string} message - Message to display.
   * @param {string} color - Semantic color passed to the toast component.
   * @return {Promise<DecafToastRole>} Role returned by the dismissal event.
   * @memberOf module:for-react
   */
  private async showAndAwaitDismiss(
    message: string,
    color: string
  ): Promise<DecafToastRole> {
    const toast = await this.present(message, { color });
    const { role }: IToastEventDetail = await toast.onDidDismiss();
    if (this.current === toast) this.current = null;
    return role;
  }

  /**
   * @description Dismisses the toast currently on screen, if any.
   * @return {Promise<void>} Resolves after the active toast is dismissed.
   * @memberOf module:for-react
   */
  private async dismissCurrent(): Promise<void> {
    if (!this.current) return;
    await this.current.dismiss();
    this.current = null;
  }
}

/**
 * @description Returns the shared toast helper.
 * @summary Creates the singleton on first call; options passed afterwards are ignored because
 * the instance already exists.
 * @param {ToastOptions} [options={}] - Configuration applied on first creation only.
 * @return {RgxToast} The singleton instance.
 * @memberOf module:for-react
 */
export function getRgxToast(options: ToastOptions = {}): RgxToast {
  if (!instance) instance = new RgxToast(options);
  return instance;
}
