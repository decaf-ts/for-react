/**
 * @module lib/components/toast
 * @description Standalone toast component with an Ionic-compatible lifecycle API.
 * @summary Provides {@link DecafToast}, a Flowbite-styled notification surface with enter and
 * exit animations, automatic dismissal, action buttons, semantic color variants, lifecycle
 * callbacks and an imperative {@link DecafToastHandle} exposed through the React 19 `ref` prop.
 */
import React, {
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { useTranslate } from "../../services/RgxContext.js";
import { ReactEngineKeys } from "../../engine/constants.js";
import { useRgxBase } from "../../hooks/useRgxBase.js";
import { mergeTheme, type ThemeOverride } from "../../utils/helpers.js";
import type {
  ElementColor,
  ElementFill,
  IToastButton,
  IToastEventDetail,
  ToastColor,
  ToastLayout,
  ToastPosition,
} from "../../shared/types.js";
import { DecafButton } from "../button/DecafButton.js";
import { DecafIcon } from "../icon/DecafIcon.js";
import type { IToastTheme } from "./theme.js";
import { toastTheme } from "./theme.js";

/** Duration of the enter transition in milliseconds. */
const ENTER_ANIMATION_MS = 200;
/** Duration of the exit transition in milliseconds. */
const EXIT_ANIMATION_MS = 250;

/**
 * @description Imperative handle exposed by {@link DecafToast} through a React 19 `ref` prop.
 * @summary Mirrors the for-angular toast instance API: presents and dismisses the toast and
 * exposes the pending or most recent dismissal detail promises.
 * @interface DecafToastHandle
 * @memberOf module:for-react
 */
export interface DecafToastHandle {
  /** @description Presents the toast and runs the presentation lifecycle. */
  present(): Promise<void>;
  /**
   * @description Dismisses the toast with an optional detail and role.
   * @param {unknown} [data] - Data carried by the dismissal detail.
   * @param {string} [role] - Dismissal role (e.g. `cancel`, `timeout`).
   * @return {Promise<boolean>} `true` when this call dismissed the toast, `false` otherwise.
   */
  dismiss(data?: unknown, role?: string): Promise<boolean>;
  /**
   * @description Resolves at the start of the next dismissal.
   * @template T - Type of the optional dismissal data.
   * @return {Promise<IToastEventDetail<T>>} The dismissal detail.
   */
  onWillDismiss<T = unknown>(): Promise<IToastEventDetail<T>>;
  /**
   * @description Resolves after the next dismissal completes.
   * @template T - Type of the optional dismissal data.
   * @return {Promise<IToastEventDetail<T>>} The dismissal detail.
   */
  onDidDismiss<T = unknown>(): Promise<IToastEventDetail<T>>;
}

/**
 * @description Public props accepted by {@link DecafToast}.
 * @summary Keeps the for-angular toast input names, defaults and unions; Angular lifecycle
 * outputs become callback props and the imperative API is exposed through the React 19 `ref` prop.
 * @memberOf module:for-react
 */
export interface DecafToastProps {
  /** @description Consumer theme override merged one level deep over {@link toastTheme}. */
  theme?: ThemeOverride<IToastTheme>;
  /** @description Replaces the default surface base classes; default `""`. */
  baseClassName?: string;
  /** @description Colors the surface border with the active semantic color; default `false`. */
  borders?: boolean;
  /** @description Extra classes appended to the toast surface; default `""`. */
  className?: string;
  /** @description Whether the enter/exit transitions run; default `true`. */
  animated?: boolean;
  /** @description Action buttons rendered at the start or end edge. */
  buttons?: (IToastButton | string)[] | undefined;
  /** @description Semantic color driving the palette and default status icon. */
  color?: ToastColor | undefined;
  /** @description Auto-dismiss duration in milliseconds; `0` keeps the toast open; default `2000`. */
  duration?: number;
  /** @description Optional toast header. */
  header?: string | undefined;
  /** @description Icon overriding the color-derived one. */
  icon?: string | undefined;
  /** @description Controlled open state: true presents and false dismisses; default `false`. */
  isOpen?: boolean;
  /** @description Whether presentation requests keyboard dismissal; default `false`. */
  keyboardClose?: boolean;
  /** @description Content arrangement; default `baseline`. */
  layout?: ToastLayout;
  /** @description Message text displayed in the toast body. */
  message?: string | undefined;
  /** @description Screen anchor; default `bottom`. */
  position?: ToastPosition;
  /** @description Translucent surface treatment; default `false`. */
  translucent?: boolean;
  /** @description Whether the component follows the active dark palette; default `true`. */
  enableDarkMode?: boolean;
  /** @description Optional locale identifier. */
  locale?: string;
  /** @description Optional generated unique id. */
  uid?: string;
  /** @description Projected content rendered inside the content container. */
  children?: React.ReactNode;
  /** @description React 19 ref exposing the imperative {@link DecafToastHandle}. */
  ref?: React.Ref<DecafToastHandle>;
  /** @description Called before the toast presents. */
  onWillPresent?: () => void;
  /** @description Called after the toast presents. */
  onPresent?: () => void;
  /** @description Called before the toast dismisses with the dismissal detail. */
  onWillDismiss?: (detail: IToastEventDetail) => void;
  /** @description Called after the toast dismisses with the dismissal detail. */
  onDidDismiss?: (detail: IToastEventDetail) => void;
  /** @description Called whenever presentation writes the open state. */
  onIsOpenChange?: (isOpen: boolean) => void;
}

/**
 * @description Pending dismissal detail deferred.
 * @interface ToastDeferred
 * @memberOf module:for-react
 */
interface ToastDeferred {
  promise: Promise<IToastEventDetail>;
  resolve: (detail: IToastEventDetail) => void;
}

/**
 * @description Creates a deferred toast detail promise.
 * @return {ToastDeferred} The promise and its resolver.
 * @function createDeferred
 * @memberOf module:for-react
 */
function createDeferred(): ToastDeferred {
  let resolve!: (detail: IToastEventDetail) => void;
  const promise = new Promise<IToastEventDetail>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

/**
 * @description Normalizes a button entry to an {@link IToastButton}.
 * @param {IToastButton | string} btn - Button object or text shorthand.
 * @return {IToastButton} The normalized button.
 * @function normalizeToastButton
 * @memberOf module:for-react
 */
function normalizeToastButton(btn: IToastButton | string): IToastButton {
  return typeof btn === "string" ? { text: btn } : btn;
}

/**
 * @description Resolves the contextual status icon name for a toast.
 * @param {ToastColor | undefined} icon - Caller icon override.
 * @param {ToastColor | undefined} color - Active toast color.
 * @return {string} The icon name.
 * @function resolveToastIconName
 * @memberOf module:for-react
 */
function resolveToastIconName(
  icon: string | undefined,
  color: ToastColor | undefined
): string {
  if (icon) return icon;
  switch (color) {
    case "success":
      return "check";
    case "danger":
      return "x";
    case "warning":
      return "alert-triangle";
    default:
      return "info-circle";
  }
}

/**
 * @description Resolves the button fill treatment.
 * @param {IToastButton | string} btn - Button entry.
 * @return {ElementFill} The fill treatment.
 * @function resolveToastButtonFill
 * @memberOf module:for-react
 */
function resolveToastButtonFill(btn: IToastButton | string): ElementFill {
  return typeof btn === "object" && btn.fill ? btn.fill : "clear";
}

/**
 * @description Resolves the button semantic color.
 * @param {IToastButton | string} btn - Button entry.
 * @param {ToastColor | undefined} color - Active toast color.
 * @return {ElementColor} The semantic button color.
 * @function resolveToastButtonColor
 * @memberOf module:for-react
 */
function resolveToastButtonColor(
  btn: IToastButton | string,
  color: ToastColor | undefined
): ElementColor {
  if (typeof btn === "object") {
    if (btn.color) return btn.color;
    if (btn.role === "cancel") return "medium";
  }
  if (
    color &&
    [
      "primary",
      "secondary",
      "tertiary",
      "success",
      "warning",
      "danger",
      "light",
      "medium",
      "dark",
    ].includes(color as string)
  ) {
    return color as ElementColor;
  }
  return "primary";
}

/**
 * @description Resolves the custom classes of a button.
 * @param {IToastButton | string} btn - Button entry.
 * @return {string} Space-separated custom classes.
 * @function resolveToastButtonClasses
 * @memberOf module:for-react
 */
function resolveToastButtonClasses(btn: IToastButton | string): string {
  if (typeof btn === "string") return "";
  const className = btn.className ?? btn.htmlAttributes?.["class"];
  if (Array.isArray(className)) return className.join(" ");
  return typeof className === "string" ? className : "";
}

/**
 * @description Imperative toast component with Flowbite styling and Ionic-compatible lifecycle events.
 * @summary Renders nothing while closed. Open renders the positioned container and the toast
 * surface with optional icon badge, header, message, projected content, action buttons or the
 * close control. Presents through `present()` or `isOpen`, dismisses through
 * `dismiss(data, role)` or the close control and auto-dismisses with the `timeout` role after
 * a positive `duration`.
 * @param {DecafToastProps} props - Toast content, styling, lifecycle and imperative handle props.
 * @returns {React.ReactElement | null} The rendered toast or `null` while closed.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafToast isOpen color="success" message="Saved" />
 * ```
 */
export function DecafToast(props: DecafToastProps): React.ReactElement | null {
  const {
    theme,
    baseClassName = "",
    borders = false,
    className = "",
    animated = true,
    buttons,
    color,
    header,
    icon,
    isOpen = false,
    layout = "baseline",
    message,
    position = "bottom",
    translucent = false,
    enableDarkMode = true,
    children,
    ref,
  } = props;

  const translate = useTranslate();
  const { isDarkMode } = useRgxBase({ enableDarkMode });
  const resolvedTheme = mergeTheme<IToastTheme>(toastTheme, theme);

  const propsRef = useRef<DecafToastProps>(props);
  propsRef.current = props;

  const [rendered, setRendered] = useState(false);
  const [animActive, setAnimActive] = useState(false);
  const [hiding, setHiding] = useState(false);
  const renderedRef = useRef(false);
  const presentedRef = useRef(false);
  const transitioningRef = useRef(false);
  const dismissingRef = useRef(false);
  const durationTimeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined
  );
  const willDismissRef = useRef<ToastDeferred | undefined>(undefined);
  const didDismissRef = useRef<ToastDeferred | undefined>(undefined);
  const lastDismissDetailRef = useRef<IToastEventDetail | undefined>(undefined);
  const dismissRef = useRef<
    ((data?: unknown, role?: string) => Promise<boolean>) | undefined
  >(undefined);
  if (!willDismissRef.current) willDismissRef.current = createDeferred();
  if (!didDismissRef.current) didDismissRef.current = createDeferred();

  const clearDurationTimeout = useCallback((): void => {
    if (durationTimeoutRef.current !== undefined) {
      clearTimeout(durationTimeoutRef.current);
      durationTimeoutRef.current = undefined;
    }
  }, []);

  const present = useCallback(async (): Promise<void> => {
    if (presentedRef.current || transitioningRef.current) return;
    transitioningRef.current = true;
    clearDurationTimeout();
    const current = propsRef.current;

    current.onWillPresent?.();

    renderedRef.current = true;
    setRendered(true);
    setHiding(false);

    if (current.animated !== false) {
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            setAnimActive(true);
            setTimeout(resolve, ENTER_ANIMATION_MS);
          });
        });
      });
    } else {
      setAnimActive(true);
    }

    presentedRef.current = true;
    transitioningRef.current = false;
    current.onIsOpenChange?.(true);
    current.onPresent?.();

    const configuredDuration = current.duration ?? 2000;
    if (configuredDuration > 0) {
      durationTimeoutRef.current = setTimeout(() => {
        void dismissRef.current?.(undefined, "timeout");
      }, configuredDuration);
    }
  }, [clearDurationTimeout]);

  const dismiss = useCallback(
    async (data?: unknown, role?: string): Promise<boolean> => {
      if (!renderedRef.current || dismissingRef.current) return false;
      dismissingRef.current = true;
      clearDurationTimeout();

      const detail: IToastEventDetail = { data, role };
      lastDismissDetailRef.current = detail;

      propsRef.current.onWillDismiss?.(detail);
      willDismissRef.current?.resolve(detail);

      if (propsRef.current.animated !== false) {
        setHiding(true);
        setAnimActive(false);
        await new Promise<void>((resolve) =>
          setTimeout(resolve, EXIT_ANIMATION_MS)
        );
      }

      renderedRef.current = false;
      setRendered(false);
      setHiding(false);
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

  const onWillDismiss = useCallback(
    <T = unknown,>(): Promise<IToastEventDetail<T>> => {
      if (!presentedRef.current && !renderedRef.current && lastDismissDetailRef.current) {
        return Promise.resolve(
          lastDismissDetailRef.current as IToastEventDetail<T>
        );
      }
      return willDismissRef.current!.promise as Promise<IToastEventDetail<T>>;
    },
    []
  );

  const onDidDismiss = useCallback(
    <T = unknown,>(): Promise<IToastEventDetail<T>> => {
      if (!presentedRef.current && !renderedRef.current && lastDismissDetailRef.current) {
        return Promise.resolve(
          lastDismissDetailRef.current as IToastEventDetail<T>
        );
      }
      return didDismissRef.current!.promise as Promise<IToastEventDetail<T>>;
    },
    []
  );

  useImperativeHandle(
    ref,
    () => ({ present, dismiss, onWillDismiss, onDidDismiss }),
    [present, dismiss, onWillDismiss, onDidDismiss]
  );

  useEffect(() => {
    if (isOpen && !presentedRef.current && !transitioningRef.current) {
      void present();
    } else if (
      !isOpen &&
      renderedRef.current &&
      !transitioningRef.current &&
      !dismissingRef.current
    ) {
      void dismiss();
    }
  }, [isOpen, present, dismiss]);

  useEffect(() => () => clearDurationTimeout(), [clearDurationTimeout]);

  if (!rendered) return null;

  const contextualIcon =
    color &&
    ["success", "danger", "warning", "primary", "info", "secondary", "tertiary"].includes(
      color as string
    )
      ? color
      : undefined;
  const showIcon = !!icon || !!contextualIcon;
  const iconName = resolveToastIconName(icon, color);
  const iconBadgeClasses =
    resolvedTheme.icon[color ?? "default"] ?? resolvedTheme.icon["default"];
  const border = borders
    ? resolvedTheme.border[color ?? "default"] ?? resolvedTheme.border["default"]
    : resolvedTheme.border["neutral"];
  const surfaceClass = [
    baseClassName || resolvedTheme.base,
    border,
    className,
    animActive ? "toast-visible" : "",
    hiding ? "toast-hiding" : "",
    animated === false ? "no-anim" : "",
    translucent ? "translucent" : "",
    `layout-${layout}`,
    layout === "stacked" ? "relative" : "",
  ]
    .filter(Boolean)
    .join(" ")
    .trim();
  const contentClasses =
    layout === "stacked"
      ? resolvedTheme.content.stacked
      : showIcon
        ? resolvedTheme.content.divider
        : resolvedTheme.content.plain;
  const normalizedButtons = (buttons ?? []).map(normalizeToastButton);
  const startButtons = normalizedButtons.filter((btn) => btn.side === "start");
  const endButtons = normalizedButtons.filter((btn) => btn.side !== "start");

  const handleButtonClick = async (
    btn: IToastButton | string
  ): Promise<void> => {
    const buttonObj = normalizeToastButton(btn);
    if (buttonObj.handler) {
      const shouldDismiss = await buttonObj.handler();
      if (shouldDismiss === false) return;
    }
    await dismiss(undefined, buttonObj.role ?? "cancel");
  };

  const renderButton = (btn: IToastButton, index: number): React.ReactElement => (
    <DecafButton
      key={index}
      size="small"
      fill={resolveToastButtonFill(btn)}
      color={resolveToastButtonColor(btn, color)}
      className={resolveToastButtonClasses(btn)}
      onClick={() => void handleButtonClick(btn)}
    >
      {btn.icon ? <DecafIcon name={btn.icon} size={16} /> : null}
      {btn.text ?? ""}
    </DecafButton>
  );

  return (
    <div
      className={[
        "dcf-toast-container",
        `position-${position}`,
        isDarkMode ? ReactEngineKeys.DARK_PALETTE_CLASS : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className={surfaceClass} role="status" aria-live="polite">
        {startButtons.length > 0 ? (
          <div
            className={`toast-button-group toast-button-group-start flex items-center gap-2${
              layout === "stacked" ? " mb-2" : ""
            }`}
          >
            {startButtons.map(renderButton)}
          </div>
        ) : null}

        {showIcon ? (
          <div
            className={`toast-icon-container inline-flex items-center justify-center shrink-0 w-8 h-8 rounded-lg ${iconBadgeClasses}${
              layout === "stacked" ? " mb-2" : ""
            }`}
            aria-hidden="true"
          >
            <DecafIcon name={iconName} size={20} />
          </div>
        ) : null}

        <div className={contentClasses}>
          {header ? (
            <div className="toast-header font-semibold text-gray-900 dark:text-white">
              {header}
            </div>
          ) : null}
          {message ? (
            <div className="toast-message text-gray-500 dark:text-gray-400">
              {message}
            </div>
          ) : null}
          {children}
        </div>

        {endButtons.length > 0 ? (
          <div
            className={[
              "toast-button-group toast-button-group-end flex items-center gap-2",
              layout === "baseline" ? "ms-auto" : "",
              layout === "stacked" ? "mt-3" : "",
            ]
              .filter(Boolean)
              .join(" ")}
          >
            {endButtons.map(renderButton)}
          </div>
        ) : (
          <DecafButton
            fill="clear"
            size="small"
            color="medium"
            className={resolvedTheme.close[layout]}
            onClick={() => void dismiss(undefined, "cancel")}
          >
            <span className="sr-only">{translate("component.toast.close")}</span>
            <DecafIcon name="x" size={24} />
          </DecafButton>
        )}
      </div>
    </div>
  );
}
