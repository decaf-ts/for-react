/**
 * @module lib/components/dialog-section
 * @description Content block of the shared dialog.
 * @summary Exposes {@link DecafDialogSection}, a wrapping content block that scrolls only
 * vertically inside {@link DecafDialog}'s body.
 */
import React from "react";
import { useRgxBase } from "../../hooks/useRgxBase.js";
import { ReactEngineKeys } from "../../engine/constants.js";
import { mergeTheme, type ThemeOverride } from "../../utils/helpers.js";
import type { IDialogSectionTheme } from "./theme.js";
import { dialogSectionTheme } from "./theme.js";

/**
 * @description Public props accepted by {@link DecafDialogSection}.
 * @summary Keeps the for-angular dialog-section input names and defaults.
 * @memberOf module:for-react
 */
export interface DecafDialogSectionProps {
  /** @description Consumer theme override merged one level deep over {@link dialogSectionTheme}. */
  theme?: ThemeOverride<IDialogSectionTheme>;
  /** @description Extra classes for the content block. */
  className?: string;
  /** @description Whether the component follows the active dark palette; default `true`. */
  enableDarkMode?: boolean;
  /** @description Optional locale identifier. */
  locale?: string;
  /** @description Content of the section. */
  children?: React.ReactNode;
}

/**
 * @description Content block of the shared dialog registered as `ngx-decaf-dialog-section`.
 * @summary Wraps long lines and scrolls only vertically, so its content never widens the dialog.
 * Carries `data-dialog-scroll`, so the dialog's focus trap counts a scrolling block without
 * controls as a Tab stop.
 * @param {DecafDialogSectionProps} props - Content, classes and theme props.
 * @returns {React.ReactElement} The rendered content block.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafDialogSection className="max-h-60">...</DecafDialogSection>
 * ```
 */
export function DecafDialogSection({
  theme,
  className = "",
  enableDarkMode = true,
  children,
}: DecafDialogSectionProps): React.ReactElement {
  const { isDarkMode } = useRgxBase({ enableDarkMode });
  const resolvedTheme = mergeTheme<IDialogSectionTheme>(
    dialogSectionTheme,
    theme
  );
  const classes = [
    resolvedTheme.section,
    className,
    isDarkMode ? ReactEngineKeys.DARK_PALETTE_CLASS : "",
  ]
    .filter(Boolean)
    .join(" ")
    .trim();
  return (
    <div
      className={classes}
      data-dialog-scroll
      data-testid="dialog-section"
    >
      {children}
    </div>
  );
}
