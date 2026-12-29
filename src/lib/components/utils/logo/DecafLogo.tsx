/**
 * @module lib/components/utils/logo
 * @description Standalone brand/logo block component.
 * @summary Renders the brand block used in the lateral menu header (`menuHeader` slot) and
 * potentially the app header, following the app-sidebar reference structure: the icon logo
 * and the full logo share the same stage, one over the other, and are exclusive in every
 * settled state. While the menu is collapsed only the square icon is visible; when the menu
 * expands — or while the collapsed rail is hover/focus expanded — the icon fades out while
 * the full logo (light/dark source swap) and the optional title/subtitle text fade in and are
 * revealed left to right (clip-path), in step with the menu width. Hidden layers leave the
 * accessibility tree through `visibility`.
 */
import React from "react";
import { BrowserEnvKey } from "@decaf-ts/logging";
import { useRgxBase } from "../../../hooks/useRgxBase.js";
import { ReactEngineKeys } from "../../../engine/constants.js";
import { mergeTheme, type ThemeOverride } from "../../../utils/helpers.js";
import { safeImageSrc } from "../../../pipes/safe-html.js";
import { logoTheme } from "./theme.js";
import type { ILogoTheme, LogoDimension } from "./theme.js";

const BUILTIN_ICON_SRC = "assets/images/decaf-logo-icon.svg";
const BUILTIN_LOGO_SRC = "assets/images/decaf-logo.svg";
const BUILTIN_LOGO_DARK_SRC = "assets/images/decaf-logo-white.svg";

/**
 * @description Keeps a value read from the environment only when it is a non-empty string.
 * @summary The environment object may hold anything under `logo`; only non-empty strings are
 * accepted as image paths.
 * @param {unknown} value - Value read from the environment.
 * @return {string | undefined} The string, or `undefined` for anything else.
 * @function environmentPath
 * @memberOf module:for-react
 */
function environmentPath(value: unknown): string | undefined {
  return typeof value === "string" && value ? value : undefined;
}

/**
 * @description Reads the `logo` entry from `window.ENV`.
 * @summary Returns the plain object stored under the browser environment key, or `undefined`
 * on the server or when absent.
 * @return {Record<string, unknown> | undefined} The environment logo object.
 * @function readEnvironmentLogo
 * @memberOf module:for-react
 */
function readEnvironmentLogo(): Record<string, unknown> | undefined {
  if (typeof window === "undefined") return undefined;
  const win = window as unknown as Record<string, unknown>;
  const env = win[BrowserEnvKey] as Record<string, unknown> | undefined;
  const logo = env?.["logo"];
  return logo && typeof logo === "object"
    ? (logo as Record<string, unknown>)
    : undefined;
}

/**
 * @description Public props accepted by {@link DecafLogo}.
 * @summary Keeps the for-angular logo input names, defaults and unions.
 * @memberOf module:for-react
 */
export interface DecafLogoProps {
  /** @description Whether the host menu is collapsed; default `false`. */
  collapsed?: boolean;
  /** @description Brand title rendered in the text block and used as the alt fallback. */
  title?: string;
  /** @description Optional image alternative text, independent of the visible title. */
  alt?: string;
  /** @description Optional muted subtitle rendered under the title. */
  subtitle?: string;
  /** @description Source of the square icon logo shown while collapsed. */
  iconSrc?: string;
  /** @description Source of the full logo image shown in light color schemes. */
  logoSrc?: string;
  /** @description Source of the full logo image shown in dark color schemes. */
  logoSrcDark?: string;
  /** @description Optional width for both full-logo images; number is pixels, string is CSS. */
  logoWidth?: LogoDimension;
  /** @description Optional height for both full-logo images; number is pixels, string is CSS. */
  logoHeight?: LogoDimension;
  /** @description Optional square width and height for the collapsed icon. */
  iconSize?: LogoDimension;
  /** @description Additional CSS classes appended to the root. */
  className?: string;
  /** @description Optional locale identifier. */
  locale?: string;
  /** @description Optional generated unique id. */
  uid?: string;
  /** @description Consumer theme override merged one level deep over {@link logoTheme}. */
  theme?: ThemeOverride<ILogoTheme>;
}

/**
 * @description Resolves a dimension input into a CSS length.
 * @param {LogoDimension | undefined} dimension - CSS length or pixel number.
 * @return {string | undefined} CSS length, or `undefined` to keep the utility-class fallback.
 * @function resolveDimension
 * @memberOf module:for-react
 */
function resolveDimension(
  dimension: LogoDimension | undefined
): string | undefined {
  if (dimension === undefined) return undefined;
  return typeof dimension === "number" ? `${dimension}px` : dimension;
}

/**
 * @description Standalone brand/logo block component.
 * @summary Crossfades between the square icon logo (collapsed rail) and the full logo with
 * text block (expanded menu, or collapsed rail under group hover/focus), following the
 * app-sidebar reference where the two logos are exclusive in every settled state. Optional
 * dimensions override the current size fallbacks, and `alt` can name the images independently
 * from the visible title. Each image path resolves on its own: prop, then the `logo` entry of
 * `window.ENV`, then the built-in Decaf asset; every resolved path passes `safeImageSrc` and
 * falls back to the built-in asset when rejected.
 * @param {DecafLogoProps} props - Logo state, text, image sources, dimensions and theme props.
 * @returns {React.ReactElement} The rendered brand block.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafLogo
 *   collapsed={collapsed}
 *   title="Decaf App"
 *   subtitle="v1.0.0"
 *   logoWidth={150}
 *   logoHeight={69}
 *   alt="Decaf company logo"
 * />
 * ```
 */
export function DecafLogo({
  collapsed = false,
  title = "",
  alt,
  subtitle = "",
  iconSrc,
  logoSrc,
  logoSrcDark,
  logoWidth,
  logoHeight,
  iconSize,
  className = "",
  theme,
}: DecafLogoProps): React.ReactElement {
  const { isDarkMode } = useRgxBase();
  const resolvedTheme = mergeTheme<ILogoTheme>(logoTheme, theme);
  const environmentLogo = readEnvironmentLogo();

  const resolveSource = (
    candidate: string,
    fallback: string
  ): string => safeImageSrc(candidate) ?? safeImageSrc(fallback) ?? fallback;

  const resolvedIconSrc = resolveSource(
    iconSrc ??
      environmentPath(environmentLogo?.["icon"]) ??
      BUILTIN_ICON_SRC,
    BUILTIN_ICON_SRC
  );
  const resolvedLogoSrc = resolveSource(
    logoSrc ?? environmentPath(environmentLogo?.["src"]) ?? BUILTIN_LOGO_SRC,
    BUILTIN_LOGO_SRC
  );
  const resolvedLogoSrcDark = resolveSource(
    logoSrcDark ??
      environmentPath(environmentLogo?.["srcDark"]) ??
      environmentPath(environmentLogo?.["src"]) ??
      BUILTIN_LOGO_DARK_SRC,
    BUILTIN_LOGO_DARK_SRC
  );

  const iconDimension = resolveDimension(iconSize);
  const logoDimensionWidth = resolveDimension(logoWidth);
  const logoDimensionHeight = resolveDimension(logoHeight);
  const iconWidth = iconDimension ?? "calc(var(--dcf-control-height) * 2 / 3)";
  const logoWidthValue =
    logoDimensionWidth ?? "calc(var(--dcf-control-height) * 7 / 3)";

  const rootStyle = {
    "--dcf-logo-icon-w": iconWidth,
    "--dcf-logo-logo-w": logoWidthValue,
  } as React.CSSProperties;
  const iconStyle: React.CSSProperties | undefined = iconDimension
    ? { width: iconDimension, height: iconDimension }
    : undefined;
  const logoStyle: React.CSSProperties | undefined =
    logoDimensionWidth || logoDimensionHeight
      ? { width: logoDimensionWidth, height: logoDimensionHeight }
      : undefined;

  const resolveLogoClass = (dark: boolean): string => {
    const hasCustomSize =
      logoWidth !== undefined || logoHeight !== undefined;
    if (dark) {
      return hasCustomSize
        ? resolvedTheme.logoDarkSized
        : resolvedTheme.logoDark;
    }
    return hasCustomSize ? resolvedTheme.logoLightSized : resolvedTheme.logoLight;
  };

  const resolveAlt = (): string => alt ?? (title || "Logo");

  const elementClass = [
    resolvedTheme.root,
    isDarkMode ? ReactEngineKeys.DARK_PALETTE_CLASS : "",
    className,
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  return (
    <div className={elementClass} style={rootStyle}>
      <img
        className={
          collapsed ? resolvedTheme.iconCollapsed : resolvedTheme.iconExpanded
        }
        style={iconStyle}
        src={resolvedIconSrc}
        alt={resolveAlt()}
      />
      <div
        className={
          collapsed
            ? resolvedTheme.stackCollapsed
            : resolvedTheme.stackExpanded
        }
      >
        <div
          className={
            collapsed ? resolvedTheme.fullCollapsed : resolvedTheme.fullExpanded
          }
        >
          <img
            className={resolveLogoClass(false)}
            style={logoStyle}
            src={resolvedLogoSrc}
            alt={resolveAlt()}
          />
          <img
            className={resolveLogoClass(true)}
            style={logoStyle}
            src={resolvedLogoSrcDark}
            alt={resolveAlt()}
          />
        </div>
      </div>
      <div
        className={
          collapsed ? resolvedTheme.textCollapsed : resolvedTheme.textExpanded
        }
      >
        {title ? <span className={resolvedTheme.title}>{title}</span> : null}
        {subtitle ? (
          <span className={resolvedTheme.subtitle}>{subtitle}</span>
        ) : null}
      </div>
    </div>
  );
}
