/**
 * @module lib/components/utils/theme-toggle
 * @description Theme toggle button component.
 * @summary Exposes {@link DecafThemeToggleButton}, which composes {@link DecafButton} and
 * {@link DecafIcon} around the shared media service to toggle between light and dark themes.
 */
import React from "react";
import { useRgxBase } from "../../../hooks/useRgxBase.js";
import { mergeTheme, type ThemeOverride } from "../../../utils/helpers.js";
import type { ElementFill, ElementShape } from "../../../shared/types.js";
import { DecafButton } from "../../button/DecafButton.js";
import type { ButtonSize } from "../../button/theme.js";
import { DecafIcon } from "../../icon/DecafIcon.js";
import type { IThemeToggleTheme } from "./theme.js";
import { themeToggleTheme } from "./theme.js";

/**
 * @description Public props accepted by {@link DecafThemeToggleButton}.
 * @summary Keeps the for-angular inputs, defaults and unions; the control is self-contained.
 * @interface DecafThemeToggleButtonProps
 * @memberOf module:for-react
 */
export interface DecafThemeToggleButtonProps {
  /** @description Consumer theme override merged one level deep over {@link themeToggleTheme}. */
  theme?: ThemeOverride<IThemeToggleTheme>;
  /** @description Whether to apply a border to the toggle button; default `false`. */
  borders?: boolean;
  /** @description Button fill; when unset defaults to `outline` with a border and `clear` without one. */
  fill?: ElementFill;
  /** @description Size preset for the button; default `default`. */
  size?: ButtonSize;
  /** @description Custom CSS classes to append. */
  className?: string;
  /** @description Button shape preset; default `round`. */
  shape?: ElementShape;
  /** @description Registered icon name shown while the light theme is active; default `sun`. */
  lightIcon?: string;
  /** @description Registered icon name shown while the dark theme is active; default `moon`. */
  darkIcon?: string;
  /** @description Optional locale identifier. */
  locale?: string;
  /** @description Optional generated unique id. */
  uid?: string;
}

/**
 * @description Reusable theme toggle button.
 * @summary Integrates with the shared media service to toggle dark/light color schemes. Reads
 * the reactive dark state, renders `darkIcon` while dark and `lightIcon` otherwise at size 20,
 * sets the translated `component.theme_toggle.to_light` / `to_dark` accessible name and calls
 * `toggleDarkMode` on click. Color is fixed to `dark`; `fill` wins over the border-driven
 * default.
 * @param {DecafThemeToggleButtonProps} props - Theme, border, fill, shape and icon props.
 * @returns {React.ReactElement} The rendered theme toggle button.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafThemeToggleButton borders />
 * ```
 */
export function DecafThemeToggleButton({
  theme,
  borders = false,
  fill,
  size = "default",
  className = "",
  shape = "round",
  lightIcon = "sun",
  darkIcon = "moon",
  locale,
}: DecafThemeToggleButtonProps): React.ReactElement {
  const { isDarkMode, media } = useRgxBase({ locale });
  const resolvedTheme = mergeTheme<IThemeToggleTheme>(themeToggleTheme, theme);
  const resolvedFill: ElementFill = fill ?? (borders ? "outline" : "clear");
  const borderClass = borders ? resolvedTheme.border : "";
  const elementClass = `${resolvedTheme.base} ${borderClass} ${className}`.trim();

  return (
    <DecafButton
      fill={resolvedFill}
      shape={shape}
      color="dark"
      size={size}
      className={elementClass}
      ariaLabel={
        isDarkMode
          ? "component.theme_toggle.to_light"
          : "component.theme_toggle.to_dark"
      }
      onClick={() => media.toggleDarkMode()}
    >
      <DecafIcon name={isDarkMode ? darkIcon : lightIcon} size={20} />
    </DecafButton>
  );
}
