/**
 * @module lib/components/alert
 * @description Standalone alert component: the toast content rendered as a persistent block in the page flow.
 * @summary Exposes {@link DecafAlert}. Shows the same message, header, icon, color variants, buttons and
 * layouts as the toast, but as a normal `div` (no overlay, no timer). The close button hides the block
 * through a local visibility/animation state and emits `onVisibleChange` and `onClose`.
 */
import React, { useEffect, useState } from "react";
import { useRgxBase } from "../../hooks/useRgxBase.js";
import { useTranslate } from "../../services/RgxContext.js";
import { ReactEngineKeys } from "../../engine/constants.js";
import { mergeTheme, type ThemeOverride } from "../../utils/helpers.js";
import type {
  ElementColor,
  ElementFill,
  IToastButton,
  IToastEventDetail,
  ToastColor,
  ToastLayout,
} from "../../shared/types.js";
import { DecafButton } from "../button/DecafButton.js";
import { DecafIcon } from "../icon/DecafIcon.js";
import type { IAlertTheme } from "./theme.js";
import { ALERT_ASSERTIVE_COLORS, alertTheme } from "./theme.js";

/** Colors that resolve a contextual status icon when no explicit icon is set. */
const CONTEXTUAL_ICON_COLORS = [
  "success",
  "danger",
  "warning",
  "primary",
  "info",
  "secondary",
  "tertiary",
];

/** Palette colors allowed as the inherited action-button color. */
const BUTTON_PALETTE_COLORS: ElementColor[] = [
  "primary",
  "secondary",
  "tertiary",
  "success",
  "warning",
  "danger",
  "light",
  "medium",
  "dark",
];

/** Visibility phase of the alert block. */
type AlertPhase = "shown" | "leaving" | "hidden";

/**
 * @description Public props accepted by {@link DecafAlert}.
 * @summary Keeps the for-angular alert input names, defaults and unions; the two-way `visible` model
 * becomes `visible` + `onVisibleChange`, `closeEvent` becomes `onClose`, and the React 19 `ref` prop
 * attaches to the root block.
 * @memberOf module:for-react
 */
export interface DecafAlertProps {
  /** @description Consumer theme override merged one level deep over {@link alertTheme}. */
  theme?: ThemeOverride<IAlertTheme>;
  /** @description Additional classes appended to the computed classes. */
  className?: string;
  /** @description Base surface classes; defaults to `alertTheme.base`. */
  baseClassName?: string;
  /** @description Takes the border color from the active color instead of the neutral gray; default `false`. */
  borders?: boolean;
  /** @description Optional actions; strings are shorthand for `{ text }`. */
  buttons?: (IToastButton | string)[];
  /** @description Color variant (`primary`, `success`, `danger`, ...). */
  color?: ToastColor;
  /** @description Shows the close button; default `true`. */
  closable?: boolean;
  /** @description Runs the enter/leave animations; default `true`. */
  animated?: boolean;
  /** @description Header text above the message. */
  header?: string;
  /** @description Icon name that replaces the color-derived status icon. */
  icon?: string;
  /** @description `baseline` (single row) or `stacked` (column); default `baseline`. */
  layout?: ToastLayout;
  /** @description Message text of the alert body. */
  message?: string;
  /** @description Visibility flag; `false` renders nothing; default `true`. */
  visible?: boolean;
  /** @description Whether `header` and `message` are dictionary keys to translate; default `true`. */
  translatable?: boolean;
  /** @description Whether the root follows the active dark palette; default `true`. */
  enableDarkMode?: boolean;
  /** @description Optional locale identifier. */
  locale?: string;
  /** @description Optional generated unique id. */
  uid?: string;
  /** @description React 19 ref attached to the rendered root block. */
  ref?: React.Ref<Element>;
  /** @description Projected content rendered next to the message. */
  children?: React.ReactNode;
  /** @description Emits the next visibility value when the alert hides. */
  onVisibleChange?: (visible: boolean) => void;
  /** @description Emits when the alert is hidden by the close button or an action button. */
  onClose?: (detail: IToastEventDetail) => void;
}

/**
 * @description Resolves the action-button label.
 * @param {IToastButton | string} btn - Button entry.
 * @return {string} The button label, empty when missing.
 * @function getButtonText
 * @memberOf module:for-react
 */
function getButtonText(btn: IToastButton | string): string {
  return typeof btn === "string" ? btn : btn.text ?? "";
}

/**
 * @description Resolves the action-button icon name.
 * @param {IToastButton | string} btn - Button entry.
 * @return {string | undefined} The icon name, or undefined for string entries.
 * @function getButtonIcon
 * @memberOf module:for-react
 */
function getButtonIcon(btn: IToastButton | string): string | undefined {
  return typeof btn === "string" ? undefined : btn.icon;
}

/**
 * @description Resolves the custom action-button classes.
 * @summary Reads `className` or the `class` attribute, string or array.
 * @param {IToastButton | string} btn - Button entry.
 * @return {string} The joined class string, empty when missing.
 * @function getButtonClasses
 * @memberOf module:for-react
 */
function getButtonClasses(btn: IToastButton | string): string {
  if (typeof btn === "string") return "";
  const className = btn.className ?? btn.htmlAttributes?.["class"];
  if (Array.isArray(className)) return className.join(" ");
  return typeof className === "string" ? className : "";
}

/**
 * @description Resolves the action-button fill.
 * @param {IToastButton | string} btn - Button entry.
 * @return {ElementFill} The explicit fill or `clear`.
 * @function getButtonFill
 * @memberOf module:for-react
 */
function getButtonFill(btn: IToastButton | string): ElementFill {
  return typeof btn === "object" && btn.fill ? btn.fill : "clear";
}

/**
 * @description Resolves the action-button color.
 * @summary Explicit color, `medium` for cancel buttons, else the alert color when it is a palette
 * color, else `primary`.
 * @param {IToastButton | string} btn - Button entry.
 * @param {ToastColor | undefined} color - Alert color.
 * @return {ElementColor} The resolved button color.
 * @function getButtonColor
 * @memberOf module:for-react
 */
function getButtonColor(
  btn: IToastButton | string,
  color: ToastColor | undefined
): ElementColor {
  if (typeof btn === "object") {
    if (btn.color) return btn.color;
    if (btn.role === "cancel") return "medium";
  }
  return color && BUTTON_PALETTE_COLORS.includes(color as ElementColor)
    ? (color as ElementColor)
    : "primary";
}

/**
 * @description Persistent in-flow alert block with the toast content model.
 * @summary Renders a translated header and message, a contextual or custom icon badge, start and
 * end action buttons composed from {@link DecafButton} and {@link DecafIcon}, and a closable
 * block whose enter/leave animation classes come from {@link alertTheme}. The live-region role is
 * `alert` for assertive colors (`danger`, `warning`) and `status` otherwise.
 * @param {DecafAlertProps} props - Alert content, variant, layout, visibility, theme and event props.
 * @returns {React.ReactElement | null} The rendered alert block, or `null` while hidden.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafAlert
 *   color="warning"
 *   header="Storage"
 *   message="Your storage limit is nearing capacity."
 *   onClose={(detail) => console.log(detail.role)}
 * />
 * ```
 */
export function DecafAlert({
  theme,
  className = "",
  baseClassName = alertTheme.base,
  borders = false,
  buttons,
  color,
  closable = true,
  animated = true,
  header,
  icon,
  layout = "baseline",
  message,
  visible = true,
  translatable = true,
  enableDarkMode = true,
  ref,
  children,
  onVisibleChange,
  onClose,
}: DecafAlertProps): React.ReactElement | null {
  const translate = useTranslate();
  const { isDarkMode } = useRgxBase({ enableDarkMode });
  const resolvedTheme = mergeTheme<IAlertTheme>(alertTheme, theme);
  const [phase, setPhase] = useState<AlertPhase>(
    visible ? "shown" : "hidden"
  );

  useEffect(() => {
    setPhase(visible ? "shown" : "hidden");
  }, [visible]);

  useEffect(() => {
    if (phase !== "leaving") return;
    const timer = setTimeout(() => setPhase("hidden"), 200);
    return () => clearTimeout(timer);
  }, [phase]);

  if (phase === "hidden") return null;

  const contextualIcon = CONTEXTUAL_ICON_COLORS.includes(color as string)
    ? color
    : undefined;
  const iconName = icon
    ? icon
    : color === "success"
      ? "check"
      : color === "danger"
        ? "x"
        : color === "warning"
          ? "alert-triangle"
          : "info-circle";
  const iconBadgeClasses =
    resolvedTheme.icon[color ?? "default"] ?? resolvedTheme.icon["default"];
  const role = ALERT_ASSERTIVE_COLORS.includes(color as string)
    ? "alert"
    : "status";

  const normalizedButtons = (buttons ?? []).map((btn) =>
    typeof btn === "string" ? ({ text: btn } as IToastButton) : btn
  );
  const startButtons = normalizedButtons.filter((btn) => btn.side === "start");
  const endButtons = normalizedButtons.filter((btn) => btn.side !== "start");

  const borderClasses = borders
    ? resolvedTheme.border[color ?? "default"] ?? resolvedTheme.border["default"]
    : resolvedTheme.border["neutral"];
  const base =
    baseClassName === alertTheme.base ? resolvedTheme.base : baseClassName;
  const animationClass =
    animated && phase === "shown"
      ? resolvedTheme.animation.enter
      : animated && phase === "leaving"
        ? resolvedTheme.animation.leave
        : "";
  const darkClass = isDarkMode ? ReactEngineKeys.DARK_PALETTE_CLASS : "";
  const elementClass =
    `${base} ${resolvedTheme.layout[layout]} ${borderClasses} ${animationClass} ${darkClass} ${className}`.trim();

  const contentClasses =
    layout === "stacked"
      ? resolvedTheme.content.stacked
      : (icon || contextualIcon) && layout === "baseline"
        ? resolvedTheme.content.divider
        : resolvedTheme.content.plain;

  const close = (closeRole = "cancel"): void => {
    if (phase !== "shown") return;
    onVisibleChange?.(false);
    onClose?.({ data: undefined, role: closeRole });
    setPhase(animated ? "leaving" : "hidden");
  };

  const handleButtonClick = async (btn: IToastButton | string): Promise<void> => {
    const button: IToastButton = typeof btn === "string" ? { text: btn } : btn;
    if (button.handler && (await button.handler()) === false) return;
    close(button.role ?? "cancel");
  };

  const handleAnimationEnd = (event: React.AnimationEvent<HTMLDivElement>): void => {
    if (event.target !== event.currentTarget) return;
    if (phase === "leaving") setPhase("hidden");
  };

  const renderButton = (btn: IToastButton | string, index: number) => {
    const buttonIcon = getButtonIcon(btn);
    return (
      <DecafButton
        key={index}
        fill={getButtonFill(btn)}
        size="small"
        color={getButtonColor(btn, color)}
        className={getButtonClasses(btn)}
        onClick={() => {
          void handleButtonClick(btn);
        }}
      >
        {buttonIcon ? <DecafIcon name={buttonIcon} size={16} /> : null}
        {getButtonText(btn)}
      </DecafButton>
    );
  };

  return (
    <div
      className={elementClass}
      role={role}
      ref={ref as React.Ref<HTMLDivElement>}
      onAnimationEnd={handleAnimationEnd}
    >
      {startButtons.length > 0 ? (
        <div className={resolvedTheme.buttonsStart[layout]}>
          {startButtons.map(renderButton)}
        </div>
      ) : null}

      {icon || contextualIcon ? (
        <div
          className={`${resolvedTheme.iconBox[layout]} ${iconBadgeClasses}`}
          aria-hidden="true"
        >
          <DecafIcon name={iconName} size={20} />
        </div>
      ) : null}

      <div className={contentClasses}>
        {header ? (
          <div className={resolvedTheme.header}>
            {translatable ? translate(header) : header}
          </div>
        ) : null}
        {message ? (
          <div className={resolvedTheme.message}>
            {translatable ? translate(message) : message}
          </div>
        ) : null}
        {children}
      </div>

      {endButtons.length > 0 ? (
        <div className={resolvedTheme.buttonsEnd[layout]}>
          {endButtons.map(renderButton)}
        </div>
      ) : null}

      {closable ? (
        <DecafButton
          fill="clear"
          size="small"
          color="medium"
          className={resolvedTheme.close[layout]}
          onClick={() => close()}
        >
          <span className="sr-only">{translate("component.alert.close")}</span>
          <DecafIcon name="x" size={24} />
        </DecafButton>
      ) : null}
    </div>
  );
}
