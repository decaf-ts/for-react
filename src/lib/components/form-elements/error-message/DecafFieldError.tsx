/**
 * @module lib/components/form-elements/error-message
 * @description Form field validation error message display component.
 * @summary Exposes {@link DecafFieldError}, a standalone error presentation element rendering
 * `role="alert"` feedback when an error message is present.
 */
import React from "react";
import { useRgxBase } from "../../../hooks/useRgxBase.js";
import { ReactEngineKeys } from "../../../engine/constants.js";
import { mergeTheme, type ThemeOverride } from "../../../utils/helpers.js";
import type { IErrorMessageTheme } from "./theme.js";
import { errorMessageTheme } from "./theme.js";

/**
 * @description Public props accepted by {@link DecafFieldError}.
 * @summary Keeps the for-angular field error input names, defaults and unions.
 * @interface DecafFieldErrorProps
 * @memberOf module:for-react
 */
export interface DecafFieldErrorProps {
  /** @description Consumer theme override merged one level deep over {@link errorMessageTheme}. */
  theme?: ThemeOverride<IErrorMessageTheme>;
  /** @description Additional classes appended to the alert wrapper; default `""`. */
  className?: string;
  /** @description Stable instance identifier; optional. */
  uid?: string;
  /** @description Whether the error follows the dark palette; default `true`. */
  enableDarkMode?: boolean;
  /** @description Optional locale identifier. */
  locale?: string;
  /** @description Error message text; the component renders nothing while empty. */
  error?: string;
  /** @description DOM id of the alert element; omitted when empty. */
  errorId?: string;
}

/**
 * @description Standalone form field error message component.
 * @summary Renders nothing while `error` is empty; otherwise a `role="alert"` wrapper with
 * the theme wrapper and `dcf-error-message` classes (plus the dark palette class while in
 * dark mode and the caller `className`) holding a `<p>` with the error string as text.
 * @param {DecafFieldErrorProps} props - Error text, id, classes and theme props.
 * @returns {React.ReactElement | null} The alert block, or `null` while the error is empty.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafFieldError error="This field is required" errorId="email-error" />
 * ```
 */
export function DecafFieldError({
  theme,
  className = "",
  enableDarkMode = true,
  error = "",
  errorId = "",
}: DecafFieldErrorProps): React.ReactElement | null {
  const { isDarkMode } = useRgxBase({ enableDarkMode });
  const resolvedTheme = mergeTheme<IErrorMessageTheme>(
    errorMessageTheme,
    theme
  );
  if (!error) return null;
  const darkClass = isDarkMode ? ReactEngineKeys.DARK_PALETTE_CLASS : "";
  const wrapperClass = [
    resolvedTheme.wrapper,
    "dcf-error-message",
    darkClass,
    className,
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  return (
    <div role="alert" id={errorId || undefined} className={wrapperClass}>
      <p className={resolvedTheme.text}>{error}</p>
    </div>
  );
}
