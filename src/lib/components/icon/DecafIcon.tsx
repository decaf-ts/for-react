/**
 * @module lib/components/icon
 * @description Tabler icon primitive with an `ion-icon`-compatible API.
 * @summary Renders a Tabler icon through the SVG sprite, mirroring the `ion-icon` inputs
 * (`name`, `color`, `size`, `flipRtl`) so both can be swapped in JSX, with the `fill`/`shape`
 * props adding an optional themed container around the glyph.
 */
import React from "react";
import { safeHref } from "../../pipes/safe-html.js";
import { mergeTheme, type ThemeOverride } from "../../utils/helpers.js";
import type { ElementColor, ElementFill } from "../../shared/types.js";
import type { IIconTheme, IconShape, IconSize } from "./theme.js";
import { iconTheme } from "./theme.js";

/**
 * @description Public props accepted by {@link DecafIcon}.
 * @summary Keeps the for-angular icon input names, defaults and unions; the button output becomes
 * the `onClick` callback prop.
 * @memberOf module:for-react
 */
export interface DecafIconProps {
  /** @description Whether to render the icon as an interactive button; default `false`. */
  button?: boolean;
  /** @description Prevents interaction when `button` is true; default `false`. */
  disabled?: boolean;
  /** @description Button type attribute when rendered as a button; default `button`. */
  type?: string;
  /** @description Emits click events when `button` is true and control is enabled. */
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void;
  /** @description Whether to draw a border around the icon; alias for `fill="outline"` when no `fill` is set. */
  borders?: boolean;
  /** @description Name of a Tabler icon, e.g. `home` or `ti-home`; default `""`. */
  name?: string;
  /** @description Path to the SVG sprite containing Tabler icons; default `assets/icons-sprites.svg`. */
  spritePath?: string;
  /** @description Decaf palette color name or any CSS color. */
  color?: ElementColor | string;
  /** @description Visual fill treatment drawn around the icon; defaults to no fill box. */
  fill?: ElementFill;
  /** @description Corner shape of the fill container; only meaningful together with `fill`. */
  shape?: IconShape;
  /** @description `small` (18), `large` (32), a pixel value, a numeric string or a CSS length such as `1em`; default 24. */
  size?: IconSize;
  /** @description Stroke width for outline icons; default `1.5`. */
  stroke?: number;
  /** @description Mirrors the icon horizontally for right-to-left layouts; default `false`. */
  flipRtl?: boolean;
  /** @description Accessible label; when empty the icon is hidden from assistive technology. */
  ariaLabel?: string;
  /** @description Additional classes applied to the wrapper or button. */
  className?: string;
  /** @description Optional locale identifier. */
  locale?: string;
  /** @description Optional generated unique id. */
  uid?: string;
  /** @description Consumer theme override merged one level deep over {@link iconTheme}. */
  theme?: ThemeOverride<IIconTheme>;
}

/**
 * @description Resolves the SVG size from the `size` prop.
 * @summary Maps `small` to 18 and `large` to 32, passes numbers and numeric strings through as
 * numbers, forwards a non-numeric CSS length string (for example `1em`) unchanged so the icon
 * follows the font size, and defaults to 24 for an empty value.
 * @param {IconSize | undefined} size - Requested icon size.
 * @return {number | string} The SVG width and height value in pixels or the raw CSS length.
 * @function resolveSvgSize
 * @memberOf module:for-react
 */
function resolveSvgSize(size: IconSize | undefined): number | string {
  if (typeof size === "number") return size;
  if (size === "small") return 18;
  if (size === "large") return 32;
  if (typeof size === "string" && `${size}`.trim() !== "") {
    const parsed = Number(size);
    return Number.isNaN(parsed) ? size : parsed;
  }
  return 24;
}

/**
 * @description Tabler icon component rendering through an SVG sprite with an `ion-icon`-like API.
 * @summary String names resolve through the SVG sprite. `color` accepts a palette color or any
 * CSS color resolved through `var(--dcf-color-<color>, <color>)`. The icon is decorative
 * (`aria-hidden`) unless `ariaLabel` is set. Legacy `ti-` prefixes are stripped.
 * @param {DecafIconProps} props - Icon name, sizing, color, fill, accessibility and button props.
 * @returns {React.ReactElement} The rendered icon wrapper or button.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafIcon name="home" color="primary" size="large" />
 * <DecafIcon name="ti-home" ariaLabel="Home" />
 * <DecafIcon name="home" button onClick={(event) => onClick(event)} />
 * ```
 */
export function DecafIcon({
  button = false,
  disabled = false,
  type = "button",
  onClick,
  borders = false,
  name = "",
  spritePath = "assets/icons-sprites.svg",
  color,
  fill,
  shape,
  size,
  stroke = 1.5,
  flipRtl = false,
  ariaLabel = "",
  className = "",
  theme,
}: DecafIconProps): React.ReactElement {
  const resolvedTheme = mergeTheme<IIconTheme>(iconTheme, theme);
  const cleanName = (name ?? "").replace(/^ti-/, "");
  const spriteHref = cleanName ? `${spritePath}#tabler-${cleanName}` : "";
  const safeSpriteHref = spriteHref ? safeHref(spriteHref) ?? undefined : undefined;
  const effectiveFill = fill ?? (borders ? "outline" : undefined);
  const resolvedColor = effectiveFill
    ? undefined
    : color
      ? `var(--dcf-color-${color}, ${color})`
      : undefined;

  let fillClasses: string | undefined;
  if (effectiveFill) {
    const palette = resolvedTheme.fill[effectiveFill] as Readonly<
      Record<string, string>
    >;
    const paletteColor = palette[color ?? ""] ?? palette["primary"];
    const shapeClasses = shape ? resolvedTheme.shape[shape] : "";
    fillClasses = `${resolvedTheme.fillBase} ${paletteColor} ${shapeClasses}`.trim();
  }

  const focus = resolvedTheme.buttonFocus;
  const buttonClasses = fillClasses
    ? `${fillClasses} m-0 cursor-pointer ${focus}`
    : `bg-transparent border-none p-0 m-0 cursor-pointer ${focus}`;

  const svgSize = resolveSvgSize(size);
  const svgDimension =
    typeof svgSize === "number" ? `${svgSize}px` : `${svgSize}`;

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>): void => {
    if (disabled) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    onClick?.(event);
  };

  const svg = (
    <div
      className={`icon-border inline-flex${borders ? " border" : ""}`}
    >
      <svg
        viewBox="0 0 24 24"
        width={svgSize}
        height={svgSize}
        style={{ width: svgDimension, height: svgDimension, color: resolvedColor }}
        fill="none"
        strokeWidth={stroke}
        stroke={resolvedColor}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden={ariaLabel ? undefined : true}
        aria-label={ariaLabel || undefined}
        role={ariaLabel ? "img" : undefined}
        className={`tabler-icon ti tabler-icon-${cleanName} ti-${cleanName}`}
      >
        <use href={safeSpriteHref} />
      </svg>
    </div>
  );

  if (button) {
    const classes = [
      "dcf-icon-root inline-flex items-center justify-center",
      className,
      buttonClasses,
      flipRtl ? "flip-rtl" : "",
    ]
      .filter(Boolean)
      .join(" ");
    return (
      <button
        type={type as React.ButtonHTMLAttributes<HTMLButtonElement>["type"]}
        disabled={disabled}
        className={classes}
        aria-label={ariaLabel || undefined}
        onClick={handleClick}
      >
        {svg}
      </button>
    );
  }

  const classes = [
    "dcf-icon-root inline-flex items-center justify-center",
    className,
    fillClasses,
    flipRtl ? "flip-rtl" : "",
  ]
    .filter(Boolean)
    .join(" ");
  return <span className={classes}>{svg}</span>;
}
