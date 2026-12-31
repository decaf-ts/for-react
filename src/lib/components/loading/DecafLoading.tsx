/**
 * @module lib/components/loading
 * @description Standalone loading overlay component with an `ion-loading`-compatible API.
 * @summary Provides {@link DecafLoading}, a full-viewport dialog overlay (backdrop, focus traps,
 * centered card) hosting the first-party {@link DecafSpinner} and an optional message. Mirrors
 * the `ion-loading` contract — `spinner`, `message`, `duration`, `showBackdrop`,
 * `backdropDismiss`, `translucent`, `animated`, `keyboardClose`, `htmlAttributes`, `isOpen` —
 * with callback props replacing the Angular outputs and a React 19 `ref` prop exposing
 * {@link DecafLoadingHandle}. `animated` binds the keyframe enter and leave classes from
 * `loading.css`; when the Web Animations API is present the overlay holds through the leave
 * animation before unmounting, matching the for-angular `animate.leave` binding.
 */
import React, { useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { useTranslate } from "../../services/RgxContext.js";
import { useRgxBase } from "../../hooks/useRgxBase.js";
import { ReactEngineKeys } from "../../engine/constants.js";
import { mergeTheme, type ThemeOverride } from "../../utils/helpers.js";
import type { ElementColor, ILoadingEventDetail } from "../../shared/types.js";
import { DecafSpinner } from "../spinner/DecafSpinner.js";
import type { SpinnerName } from "../spinner/theme.js";
import type { ILoadingTheme } from "./theme.js";
import { loadingTheme } from "./theme.js";

/** Static backdrop layout and dim classes so Tailwind emits the utility from the theme stack. */
const BACKDROP_BASE = "dcf-loading-backdrop absolute inset-0 bg-gray-900/40";
/** Enter animation class bound to the backdrop while `animated` is true. */
const BACKDROP_ENTER = "dcf-loading-backdrop-enter";
/** Leave animation class bound to the backdrop while `animated` is true. */
const BACKDROP_LEAVE = "dcf-loading-backdrop-leave";
/** Enter animation class bound to the card while `animated` is true. */
const WRAPPER_ENTER = "dcf-loading-wrapper-enter";
/** Leave animation class bound to the card while `animated` is true. */
const WRAPPER_LEAVE = "dcf-loading-wrapper-leave";
/** Fallback leave hold duration in milliseconds, matching the 0.2s keyframes. */
const LEAVE_DURATION_MS = 250;

function supportsAnimations(): boolean {
  return (
    typeof Element !== "undefined" &&
    typeof (Element.prototype as Element & { getAnimations?: unknown })
      .getAnimations === "function"
  );
}

/**
 * @description Imperative handle exposed by {@link DecafLoading} through a React 19 `ref` prop.
 * @summary Mirrors the imperative API of the for-angular loading component: presents and dismisses
 * the overlay and exposes the pending or most recent dismissal detail promises.
 * @interface DecafLoadingHandle
 * @memberOf module:for-react
 */
export interface DecafLoadingHandle {
  /** @description Presents the overlay and runs the presentation lifecycle callbacks. */
  present(): Promise<void>;
  /**
   * @description Dismisses the overlay with an optional detail and role.
   * @param {unknown} [data] - Data carried by the dismissal detail.
   * @param {string} [role] - Dismissal role (e.g. `backdrop`, `timeout`, `cancel`).
   * @return {Promise<boolean>} `true` when this call dismissed the overlay, `false` otherwise.
   */
  dismiss(data?: unknown, role?: string): Promise<boolean>;
  /**
   * @description Resolves at the start of the next dismissal.
   * @template T - Type of the optional dismissal data.
   * @return {Promise<ILoadingEventDetail<T>>} The dismissal detail.
   */
  willDismiss<T = unknown>(): Promise<ILoadingEventDetail<T>>;
  /**
   * @description Resolves after the next dismissal completes.
   * @template T - Type of the optional dismissal data.
   * @return {Promise<ILoadingEventDetail<T>>} The dismissal detail.
   */
  didDismiss<T = unknown>(): Promise<ILoadingEventDetail<T>>;
}

/**
 * @description Public props accepted by {@link DecafLoading}.
 * @summary Keeps the for-angular loading input names, defaults and unions; Angular lifecycle
 * outputs become callback props and the imperative API is exposed through the React 19 `ref` prop.
 * @memberOf module:for-react
 */
export interface DecafLoadingProps {
  /** @description Stacking overlay index used for the labelledby message id; default `0`. */
  overlayIndex?: number;
  /** @description Optional `id` attribute for the overlay element. */
  id?: string;
  /** @description Spinner design; `undefined` renders `crescent`, `null` renders no spinner. */
  spinner?: SpinnerName | null | undefined;
  /** @description Semantic palette color forwarded to the inner spinner; default `primary`. */
  spinnerColor?: ElementColor;
  /** @description Message text displayed beside the spinner. */
  message?: string | undefined;
  /** @description Additional classes appended to the overlay element; default `""`. */
  className?: string;
  /** @description Whether the dimmed backdrop renders; default `true`. */
  showBackdrop?: boolean;
  /** @description Whether tapping the backdrop dismisses the overlay; default `false`. */
  backdropDismiss?: boolean;
  /** @description Milliseconds before automatic dismissal; `0` keeps the overlay open. */
  duration?: number;
  /** @description Whether the card gets the translucent blur treatment; default `false`. */
  translucent?: boolean;
  /** @description Whether the transition classes are bound to the overlay; default `true`. */
  animated?: boolean;
  /** @description Whether the active element is blurred on present; default `true`. */
  keyboardClose?: boolean;
  /** @description Extra attributes applied to the overlay skipping `class`, `id` and `style`. */
  htmlAttributes?: Record<string, unknown>;
  /** @description Controlled open state: true presents and false dismisses; default `false`. */
  isOpen?: boolean;
  /** @description Optional locale identifier. */
  locale?: string;
  /** @description Optional generated unique id. */
  uid?: string;
  /** @description Consumer theme override merged one level deep over {@link loadingTheme}. */
  theme?: ThemeOverride<ILoadingTheme>;
  /** @description Called before the overlay presents. */
  onWillPresent?: () => void;
  /** @description Called after the overlay presents. */
  onPresent?: () => void;
  /** @description Called before the overlay dismisses with the dismissal detail. */
  onWillDismiss?: (detail: ILoadingEventDetail) => void;
  /** @description Called after the overlay dismisses with the dismissal detail. */
  onDidDismiss?: (detail: ILoadingEventDetail) => void;
  /** @description Called whenever presentation writes the open state (true present, false dismiss). */
  onIsOpenChange?: (isOpen: boolean) => void;
  /** @description React 19 ref exposing the imperative {@link DecafLoadingHandle}. */
  ref?: React.Ref<DecafLoadingHandle>;
}

/**
 * @description Pending dismissal detail deferred.
 * @interface LoadingDeferred
 * @memberOf module:for-react
 */
interface LoadingDeferred {
  promise: Promise<ILoadingEventDetail>;
  resolve: (detail: ILoadingEventDetail) => void;
}

/**
 * @description Creates a deferred loading detail promise.
 * @return {LoadingDeferred} The promise and its resolver.
 * @function createDeferred
 * @memberOf module:for-react
 */
function createDeferred(): LoadingDeferred {
  let resolve!: (detail: ILoadingEventDetail) => void;
  const promise = new Promise<ILoadingEventDetail>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

/**
 * @description Custom standalone loading overlay matching the `ion-loading` API and Flowbite styling.
 * @summary Closed renders nothing. Open renders the fixed overlay dialog with a dimmed backdrop
 * (tap-to-dismiss opt-in), two focus traps and a centered status card holding the first-party
 * spinner and the message. Presents through `present()` or `isOpen`, dismisses through
 * `dismiss(data, role)`, awaits `willDismiss()`/`didDismiss()` or toggles `isOpen`. A positive
 * `duration` auto-dismisses with the `timeout` role.
 * @param {DecafLoadingProps} props - Overlay content, lifecycle, styling and accessibility props.
 * @returns {React.ReactElement | null} The rendered overlay or `null` while closed.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafLoading isOpen={loading} message="Loading records..." />
 * <DecafLoading isOpen={loading} spinner="dots" spinnerColor="success" duration={5000} />
 * <DecafLoading isOpen={loading} spinner={null} message="Almost there" />
 * ```
 */
export function DecafLoading(props: DecafLoadingProps): React.ReactElement | null {
  const {
    overlayIndex = 0,
    id,
    spinner,
    spinnerColor = "primary",
    message,
    className = "",
    showBackdrop = true,
    backdropDismiss = false,
    translucent = false,
    animated = true,
    htmlAttributes,
    isOpen = false,
    theme,
    ref,
  } = props;

  const translate = useTranslate();
  const { isDarkMode } = useRgxBase();
  const resolvedTheme = mergeTheme<ILoadingTheme>(loadingTheme, theme);

  const propsRef = useRef<DecafLoadingProps>(props);
  propsRef.current = props;

  const [rendered, setRendered] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const presentedRef = useRef(false);
  const transitioningRef = useRef(false);
  const dismissingRef = useRef(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const willDismissRef = useRef<LoadingDeferred | undefined>(undefined);
  const didDismissRef = useRef<LoadingDeferred | undefined>(undefined);
  const lastDismissDetailRef = useRef<ILoadingEventDetail | undefined>(undefined);
  const dismissRef = useRef<
    ((data?: unknown, role?: string) => Promise<boolean>) | undefined
  >(undefined);
  if (!willDismissRef.current) willDismissRef.current = createDeferred();
  if (!didDismissRef.current) didDismissRef.current = createDeferred();

  const clearDurationTimeout = useCallback((): void => {
    if (timeoutRef.current !== undefined) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = undefined;
    }
  }, []);

  const finishLeave = useCallback((): void => {
    setLeaving(false);
    setRendered(false);
  }, []);

  const present = useCallback(async (): Promise<void> => {
    if (presentedRef.current || transitioningRef.current) return;
    transitioningRef.current = true;
    clearDurationTimeout();
    const current = propsRef.current;

    current.onWillPresent?.();

    presentedRef.current = true;
    setLeaving(false);
    setRendered(true);

    if (
      current.keyboardClose !== false &&
      typeof document !== "undefined" &&
      document.activeElement instanceof HTMLElement
    ) {
      document.activeElement.blur();
    }

    transitioningRef.current = false;
    current.onIsOpenChange?.(true);
    current.onPresent?.();

    const configuredDuration = current.duration ?? 0;
    if (configuredDuration > 0) {
      timeoutRef.current = setTimeout(() => {
        void dismissRef.current?.(undefined, "timeout");
      }, configuredDuration);
    }
  }, [clearDurationTimeout]);

  const dismiss = useCallback(
    async (data?: unknown, role?: string): Promise<boolean> => {
      if (!presentedRef.current || dismissingRef.current) return false;
      dismissingRef.current = true;
      clearDurationTimeout();

      const detail: ILoadingEventDetail = { data, role };
      lastDismissDetailRef.current = detail;

      propsRef.current.onWillDismiss?.(detail);
      willDismissRef.current?.resolve(detail);

      if (propsRef.current.animated !== false && supportsAnimations()) {
        setLeaving(true);
      } else {
        setRendered(false);
      }
      presentedRef.current = false;
      dismissingRef.current = false;
      transitioningRef.current = false;
      propsRef.current.onIsOpenChange?.(false);

      propsRef.current.onDidDismiss?.(detail);
      didDismissRef.current?.resolve(detail);

      willDismissRef.current = createDeferred();
      didDismissRef.current = createDeferred();
      return true;
    },
    [clearDurationTimeout]
  );
  dismissRef.current = dismiss;

  const willDismiss = useCallback(
    <T = unknown,>(): Promise<ILoadingEventDetail<T>> => {
      if (!presentedRef.current && lastDismissDetailRef.current) {
        return Promise.resolve(
          lastDismissDetailRef.current as ILoadingEventDetail<T>
        );
      }
      return willDismissRef.current!.promise as Promise<ILoadingEventDetail<T>>;
    },
    []
  );

  const didDismiss = useCallback(
    <T = unknown,>(): Promise<ILoadingEventDetail<T>> => {
      if (!presentedRef.current && lastDismissDetailRef.current) {
        return Promise.resolve(
          lastDismissDetailRef.current as ILoadingEventDetail<T>
        );
      }
      return didDismissRef.current!.promise as Promise<ILoadingEventDetail<T>>;
    },
    []
  );

  useImperativeHandle(
    ref,
    () => ({ present, dismiss, willDismiss, didDismiss }),
    [present, dismiss, willDismiss, didDismiss]
  );

  useEffect(() => {
    if (isOpen && !presentedRef.current && !transitioningRef.current) {
      void present();
    } else if (!isOpen && presentedRef.current && !transitioningRef.current) {
      void dismiss();
    }
  }, [isOpen, present, dismiss]);

  useEffect(() => () => clearDurationTimeout(), [clearDurationTimeout]);

  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(finishLeave, LEAVE_DURATION_MS);
    return () => clearTimeout(timer);
  }, [leaving, finishLeave]);

  if (!rendered) return null;

  const hasMessage = !!message?.trim();
  const messageId = `loading-${overlayIndex}-msg`;
  const showSpinner = spinner !== null;
  const statusText = translate("component.loading.loading");
  const dismissLabel = translate("component.loading.dismiss");
  const filteredAttributes = Object.fromEntries(
    Object.entries(htmlAttributes ?? {}).filter(
      ([key]) => key !== "class" && key !== "id" && key !== "style"
    )
  );

  const rootClass = [
    "dcf-loading",
    "fixed inset-0 z-[40000] flex items-center justify-center outline-none",
    isDarkMode ? ReactEngineKeys.DARK_PALETTE_CLASS : "",
    translucent ? "dcf-loading-translucent" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  const wrapperClass = [
    "dcf-loading-wrapper",
    resolvedTheme.wrapper,
    animated ? (leaving ? WRAPPER_LEAVE : WRAPPER_ENTER) : "",
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  const handleBackdropTap = (): void => {
    if (!backdropDismiss) return;
    void dismiss(undefined, "backdrop");
  };

  const handleBackdropKeyDown = (
    event: React.KeyboardEvent<HTMLDivElement>
  ): void => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      handleBackdropTap();
    }
  };

  const handleLeaveAnimationEnd = (
    event: React.AnimationEvent<HTMLDivElement>
  ): void => {
    if (event.target !== event.currentTarget) return;
    if (leaving) finishLeave();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      tabIndex={-1}
      id={id}
      aria-labelledby={hasMessage ? messageId : undefined}
      className={rootClass}
      {...filteredAttributes}
    >
      {showBackdrop ? (
        <div
          className={`${BACKDROP_BASE}${
            animated
              ? ` ${leaving ? BACKDROP_LEAVE : BACKDROP_ENTER}`
              : ""
          }`}
          role="button"
          tabIndex={0}
          aria-label={backdropDismiss ? dismissLabel : undefined}
          onClick={handleBackdropTap}
          onKeyDown={handleBackdropKeyDown}
        />
      ) : null}
      <div tabIndex={-1} aria-hidden="true" className="dcf-loading-trap" />
      <div
        className={wrapperClass}
        role="status"
        aria-busy="true"
        onAnimationEnd={handleLeaveAnimationEnd}
      >
        {showSpinner ? (
          <div
            className={`dcf-loading-spinner ${resolvedTheme.spinnerBox}`}
            aria-hidden="true"
          >
            <DecafSpinner name={spinner ?? "crescent"} color={spinnerColor} />
          </div>
        ) : null}
        {hasMessage ? (
          <span
            className={`dcf-loading-content ${resolvedTheme.content}`}
            id={messageId}
          >
            {message}
          </span>
        ) : null}
        <span className="sr-only">{statusText}</span>
      </div>
      <div tabIndex={-1} aria-hidden="true" className="dcf-loading-trap" />
    </div>
  );
}
