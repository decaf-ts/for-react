/**
 * @module lib/components/form-elements/label
 * @description Standalone form field label component.
 * @summary Exposes {@link DecafLabel}, a label presentation element supporting translated
 * text, projected content, the `for` control link and the required field marker.
 */
import React from "react";
import { useRgxBase } from "../../../hooks/useRgxBase.js";
import { ReactEngineKeys } from "../../../engine/constants.js";
import { useTranslate } from "../../../services/RgxContext.js";
import { mergeTheme, type ThemeOverride } from "../../../utils/helpers.js";
import type { ILabelTheme } from "./theme.js";
import { labelTheme } from "./theme.js";

/**
 * @description Public props accepted by {@link DecafLabel}.
 * @summary Keeps the for-angular label input names, defaults and unions; projected content
 * becomes `children`.
 * @interface DecafLabelProps
 * @memberOf module:for-react
 */
export interface DecafLabelProps {
  /** @description Consumer theme override merged one level deep over {@link labelTheme}. */
  theme?: ThemeOverride<ILabelTheme>;
  /** @description Additional classes appended to the label element; default `""`. */
  className?: string;
  /** @description Stable instance identifier; optional. */
  uid?: string;
  /** @description Optional DOM id set on the label element (used for group labels). */
  id?: string;
  /** @description HTML `for` attribute linking the label to a control; omitted when empty. */
  for?: string;
  /** @description Label text or translation key rendered inside the label; default `""`. */
  label?: string;
  /** @description Fallback label text used when `label` is empty; default `""`. */
  text?: string;
  /** @description Renders the required marker while true; default `false`. */
  required?: boolean;
  /** @description Whether the label follows the dark palette; default `true`. */
  enableDarkMode?: boolean;
  /** @description Optional locale identifier. */
  locale?: string;
  /** @description Projected content rendered beside the label text. */
  children?: React.ReactNode;
}

/**
 * @description Renders the label element base classes.
 * @summary Constant class string copied from the for-angular label component; the caller
 * `className` and the dark palette class are appended beside it.
 * @const LABEL_BASE_CLASS
 * @memberOf module:for-react
 */
const LABEL_BASE_CLASS =
  "mb-1.5 flex items-center text-sm font-medium text-gray-700 dark:text-gray-400";

/**
 * @description Standalone form field label component.
 * @summary Renders a native `<label>` with the translated `label || text` span, projected
 * `children`, the `for` attribute when non-empty, and the required asterisk (`aria-hidden`)
 * while `required` is true. The text stays a text node, never markup.
 * @param {DecafLabelProps} props - Label text, control link, required marker and theme props.
 * @returns {React.ReactElement} The rendered label element.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafLabel for="username" label="form.username" required />
 * ```
 */
export function DecafLabel({
  theme,
  className = "",
  id,
  for: forId = "",
  label = "",
  text = "",
  required = false,
  enableDarkMode = true,
  children,
}: DecafLabelProps): React.ReactElement {
  const translate = useTranslate();
  const { isDarkMode } = useRgxBase({ enableDarkMode });
  const resolvedTheme = mergeTheme<ILabelTheme>(labelTheme, theme);
  const displayLabel = label || text || "";
  const darkClass = isDarkMode ? ReactEngineKeys.DARK_PALETTE_CLASS : "";
  const elementClass = [LABEL_BASE_CLASS, darkClass, className]
    .filter(Boolean)
    .join(" ")
    .trim();

  return (
    <label id={id || undefined} htmlFor={forId || undefined} className={elementClass}>
      {displayLabel ? <span>{translate(displayLabel)}</span> : null}
      {children}
      {required ? (
        <span className={resolvedTheme.requiredMark} aria-hidden="true">
          *
        </span>
      ) : null}
    </label>
  );
}
