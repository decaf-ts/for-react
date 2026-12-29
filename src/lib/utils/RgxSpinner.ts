/**
 * @module lib/utils/RgxSpinner
 * @description Loading overlay helper backed by the first-party loading component.
 * @summary Exposes the `RgxSpinner` singleton and the `getRgxSpinner()` factory used by the
 * rendering engine to show, update and dismiss a single shared loading overlay rendered by
 * {@link DecafLoading} through the overlay host.
 */
import React from "react";
import type {
  DecafSpinnerOptions,
  IDecafSpinner,
} from "@decaf-ts/ui-decorators";
import { getLogger } from "../for-react-common.js";
import { DecafLoading, type DecafLoadingHandle } from "../components/loading/DecafLoading.js";
import { DEFAULT_SPINNER_OPTIONS } from "./constants.js";
import { mountOverlay, type OverlayHost } from "./overlay-host.js";

/** @description Cached singleton returned by {@link getRgxSpinner}. */
let instance: RgxSpinner | undefined;

/**
 * @description In-flight presentation promise serializing concurrent show calls.
 * @summary Module-level lock (the helper is a singleton) preventing overlapping overlay creation
 * while allowing later calls to update the message.
 */
let inFlightShow: Promise<void> | undefined;

/**
 * @description Minimal observable store carrying the live loading message.
 * @summary Lets the mounted {@link DecafLoading} element update its `message` prop without
 * remounting the overlay.
 * @interface LoadingMessageStore
 * @memberOf module:for-react
 */
interface LoadingMessageStore {
  getSnapshot: () => string | undefined;
  subscribe: (listener: () => void) => () => void;
  set: (message: string | undefined) => void;
}

/**
 * @description Creates the live message store for one mounted overlay.
 * @param {string | undefined} initial - Initial message.
 * @return {LoadingMessageStore} The observable store.
 * @function createLoadingMessageStore
 * @memberOf module:for-react
 */
function createLoadingMessageStore(
  initial: string | undefined
): LoadingMessageStore {
  let value = initial;
  const listeners = new Set<() => void>();
  return {
    getSnapshot: () => value,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    set: (message) => {
      value = message;
      listeners.forEach((listener) => listener());
    },
  };
}

/**
 * @description Props of the internal {@link LoadingHarness} component.
 * @interface LoadingHarnessProps
 * @memberOf module:for-react
 */
interface LoadingHarnessProps {
  store: LoadingMessageStore;
  loadingProps: Record<string, unknown>;
  handleRef: React.RefObject<DecafLoadingHandle | null>;
}

/**
 * @description Internal wrapper binding the live message store to {@link DecafLoading}.
 * @param {LoadingHarnessProps} props - Store, forwarded loading props and handle ref.
 * @return {React.ReactElement} The rendered loading overlay.
 * @function LoadingHarness
 * @memberOf module:for-react
 */
function LoadingHarness(props: LoadingHarnessProps): React.ReactElement {
  const message = React.useSyncExternalStore(
    props.store.subscribe,
    props.store.getSnapshot,
    props.store.getSnapshot
  );
  return React.createElement(DecafLoading, {
    ...props.loadingProps,
    message,
    ref: props.handleRef,
  });
}

/**
 * @description Tracked overlay state owned by {@link RgxSpinner}.
 * @interface SpinnerOverlay
 * @memberOf module:for-react
 */
interface SpinnerOverlay {
  handleRef: React.RefObject<DecafLoadingHandle | null>;
  store: LoadingMessageStore;
  host: OverlayHost;
  destroyed: boolean;
  destroy: () => void;
}

/**
 * @description Loading overlay manager for first-party UI flows.
 * @summary Keeps a single overlay alive across calls, tracking its message and progress so
 * callers update the existing spinner instead of stacking new ones. The overlay is rendered
 * by {@link DecafLoading} through the overlay host and destroyed 50 ms after `didDismiss`.
 * @class RgxSpinner
 * @param {Partial<DecafSpinnerOptions>} [options={}] - Default loading overlay options.
 * @implements {IDecafSpinner}
 * @example
 * ```typescript
 * const spinner = getRgxSpinner();
 * await spinner.show("Loading data...");
 * await spinner.update("Processing...", 50);
 * await spinner.remove();
 * ```
 */
export class RgxSpinner implements IDecafSpinner {
  /**
   * @description Loading overlay currently presented, or `undefined` when none is visible.
   * @summary Tracks the single loading overlay managed by this helper.
   */
  private overlay?: SpinnerOverlay;

  /** @description Latest message shown, reused by progress updates. */
  private message = "";

  /** @description Last progress percentage emitted for the visible overlay. */
  private progress = 0;

  /** @description Overlay defaults merged into every `show()` call. */
  private readonly options: DecafSpinnerOptions;

  /**
   * @description Creates the spinner helper with defaults merged under the supplied options.
   * @param {Partial<DecafSpinnerOptions>} [options={}] - Overlay option overrides.
   * @memberOf module:for-react
   */
  constructor(options: Partial<DecafSpinnerOptions> = {}) {
    this.options = { ...DEFAULT_SPINNER_OPTIONS, ...options };
  }

  /**
   * @description Reports whether an overlay is currently visible.
   * @return {boolean} True when a loading overlay is presented.
   * @memberOf module:for-react
   */
  isVisible(): boolean {
    return !!this.overlay;
  }

  /**
   * @description Presents the loading overlay, or updates it when one is already visible.
   * @summary Serializes presentation, updates an existing overlay and applies effective options
   * to a new overlay. When a show call is already in flight, concurrent calls apply only their
   * message. Mount failures are logged through `getLogger`.
   * @param {string | Record<string, any>} [message] - Message text, or a full options object whose
   * `message` becomes the displayed text.
   * @param {Record<string, any>} [options] - Overlay configuration overrides.
   * @return {Promise<void>} Resolves once the overlay is presented.
   * @memberOf module:for-react
   */
  async show(
    message?: string | Record<string, any>,
    options?: Record<string, any>
  ): Promise<void> {
    if (typeof message === "object" && message !== null) {
      options = message;
      message = options["message"] as string | undefined;
    }
    const visibleMessage =
      typeof message === "string" && message.trim() ? message : undefined;
    this.message = visibleMessage ?? "";
    if (inFlightShow) {
      await inFlightShow;
      return this.update(visibleMessage);
    }
    const presentation = (async () => {
      try {
        if (this.isVisible()) return await this.update(visibleMessage);
        const effective = await this.getOptions(options, visibleMessage);
        const { cssClass, ...loadingOptions } =
          effective as DecafSpinnerOptions & Record<string, any>;
        const optionKeys = [
          "overlayIndex",
          "id",
          "spinner",
          "spinnerColor",
          "message",
          "className",
          "showBackdrop",
          "backdropDismiss",
          "duration",
          "translucent",
          "animated",
          "keyboardClose",
          "htmlAttributes",
        ] as const;
        const props: Record<string, unknown> = {};
        for (const key of optionKeys) {
          if (loadingOptions[key] !== undefined)
            props[key] = loadingOptions[key];
        }
        const className = cssClass ?? props["className"];
        if (className !== undefined) props["className"] = className;
        const store = createLoadingMessageStore(
          typeof effective.message === "string" ? effective.message : undefined
        );
        const handleRef = React.createRef<DecafLoadingHandle>();
        const overlayRef: { current?: SpinnerOverlay } = {};
        const destroy = (): void => {
          const current = overlayRef.current;
          if (!current || current.destroyed) return;
          current.destroyed = true;
          if (this.overlay === current) this.overlay = undefined;
          current.host.unmount();
        };
        props["onDidDismiss"] = () => {
          setTimeout(destroy, 50);
        };
        const mounted = mountOverlay(
          React.createElement(LoadingHarness, { store, loadingProps: props, handleRef })
        );
        if (!mounted) return;
        const overlay: SpinnerOverlay = {
          handleRef,
          store,
          host: mounted,
          destroyed: false,
          destroy,
        };
        overlayRef.current = overlay;
        this.overlay = overlay;
        await handleRef.current?.present();
      } catch (error: unknown) {
        getLogger(RgxSpinner).error(
          (error as Error)?.message || String(error)
        );
      }
    })();
    inFlightShow = presentation;
    try {
      await presentation;
    } finally {
      inFlightShow = undefined;
    }
  }

  /**
   * @description Updates the overlay message, optionally advancing progress.
   * @summary Opens a new overlay when none is visible. A numeric `isProgressUpdate` sets the
   * percentage (never regressing, capped at 99); `true` treats `message` as the percentage.
   * @param {string} [message] - The new message to display.
   * @param {boolean | number} [isProgressUpdate=false] - Progress percentage or progress-label mode.
   * @return {Promise<void>} Resolves once the overlay is updated.
   * @memberOf module:for-react
   */
  async update(
    message?: string,
    isProgressUpdate: boolean | number = false
  ): Promise<void> {
    const visibleMessage =
      typeof message === "string" && message.trim() ? message : undefined;
    if (!this.overlay)
      return await this.show(visibleMessage, { duration: 5000 });

    if (!isProgressUpdate) {
      this.message = visibleMessage ?? "";
      this.overlay.store.set(visibleMessage);
      return;
    }

    if (typeof isProgressUpdate === "number") {
      if (isProgressUpdate <= this.progress) isProgressUpdate = this.progress + 10;
      this.progress = Math.min(isProgressUpdate, 99);
      this.overlay.store.set(
        visibleMessage
          ? `${visibleMessage} (${this.progress}%)`
          : `Progress (${this.progress}%)`
      );
      return;
    }

    this.overlay.store.set(
      visibleMessage
        ? this.message
          ? `${this.message} (${visibleMessage}%)`
          : `Progress (${visibleMessage}%)`
        : this.message || "Progress"
    );
  }

  /**
   * @description Dismisses the overlay and resets progress.
   * @summary Clears the tracked overlay and progress state, awaiting the overlay dismissal.
   * @return {Promise<void>} Resolves once the overlay is removed.
   * @memberOf module:for-react
   */
  async remove(): Promise<void> {
    const overlay = this.overlay;
    this.overlay = undefined;
    this.progress = 0;
    if (overlay) await overlay.handleRef.current?.dismiss();
  }

  /**
   * @description Merges caller options over the defaults.
   * @param {Record<string, any>} [options={}] - Custom overlay options.
   * @param {string} [message] - Message overriding `options.message`.
   * @return {Promise<DecafSpinnerOptions>} The merged configuration.
   * @memberOf module:for-react
   */
  async getOptions(
    options: Record<string, any> = {},
    message?: string
  ): Promise<DecafSpinnerOptions> {
    const merged = { ...this.options, ...options } as DecafSpinnerOptions;
    const resolvedMessage = message ?? merged["message"];
    merged.message =
      typeof resolvedMessage === "string" && resolvedMessage.trim()
        ? resolvedMessage
        : undefined;
    return merged;
  }

  /**
   * @description Returns the message currently tracked by the spinner.
   * @return {Promise<string>} The current loading message.
   * @memberOf module:for-react
   */
  async getMessage(): Promise<string> {
    return this.message;
  }
}

/**
 * @description Returns the shared spinner helper.
 * @summary Creates the singleton on first call; options passed afterwards are ignored because
 * the instance already exists.
 * @param {Partial<DecafSpinnerOptions>} [options={}] - Configuration applied on first creation only.
 * @return {RgxSpinner} The singleton instance.
 * @memberOf module:for-react
 */
export function getRgxSpinner(
  options: Partial<DecafSpinnerOptions> = {}
): RgxSpinner {
  if (!instance) instance = new RgxSpinner(options);
  return instance;
}
