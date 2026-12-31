/**
 * @module lib/components/skeleton
 * @description Standalone loading-placeholder primitive.
 * @summary Renders pulsing placeholder shapes (`text`, `rect`, `circle`) with the shared
 * accessibility contract: a `role="status"` wrapper with `aria-busy` and an `sr-only` loading
 * announcement resolved from the `label` prop or the `component.skeleton.loading` catalog key.
 * Pure Tailwind animation, no Ionic dependency.
 */
import React from "react";
import { useTranslate } from "../../services/RgxContext.js";
import { useRgxBase } from "../../hooks/useRgxBase.js";
import { ReactEngineKeys } from "../../engine/constants.js";
import { mergeTheme, type ThemeOverride } from "../../utils/helpers.js";
import type { ISkeletonTheme, SkeletonShape } from "./theme.js";
import { skeletonLoadingKey, skeletonTheme } from "./theme.js";

/**
 * @description Public props accepted by {@link DecafSkeleton}.
 * @summary Keeps the for-angular skeleton input names, defaults and unions.
 * @memberOf module:for-react
 */
export interface DecafSkeletonProps {
  /** @description Consumer theme override merged one level deep over {@link skeletonTheme}. */
  theme?: ThemeOverride<ISkeletonTheme>;
  /** @description Additional classes appended to the status wrapper. */
  className?: string;
  /** @description Whether the component follows the active dark palette; default `true`. */
  enableDarkMode?: boolean;
  /** @description Placeholder shape; default `text`. Unknown values fall back to `text`. */
  shape?: SkeletonShape;
  /** @description Number of text lines; default `1`. Only applies to the `text` shape. */
  lines?: number;
  /** @description Width of every shape: a CSS length (`'60%'`) or a pixel number. */
  width?: string | number;
  /** @description Height of every shape: a CSS length (`'120px'`) or a pixel number. */
  height?: string | number;
  /** @description Whether the pulse animation runs; default `true`. */
  animated?: boolean;
  /** @description Screen-reader loading text; defaults to the translated catalog value. */
  label?: string;
  /** @description Forwarded to the status wrapper so a host live region can hide the skeleton. */
  "aria-hidden"?: boolean | "true" | "false";
  /** @description Optional locale identifier. */
  locale?: string;
  /** @description Optional generated unique id. */
  uid?: string;
}

/**
 * @description Normalizes a width/height prop into a CSS length.
 * @param {string | number | undefined} value - Dimension prop value.
 * @return {string | undefined} CSS length, or `undefined` when unset/blank.
 * @function cssLength
 * @memberOf module:for-react
 */
function cssLength(value: string | number | undefined): string | undefined {
  if (typeof value === "number") {
    return Number.isFinite(value) ? `${value}px` : undefined;
  }
  const trimmed = (value ?? "").trim();
  return trimmed ? trimmed : undefined;
}

/**
 * @description Skeleton component rendering animated loading placeholders with Tailwind utilities.
 * @summary `shape` selects `text` (one bar per `lines` entry), `rect` or `circle`; `width`/`height`
 * accept a CSS length or a pixel number and override the shape default box; `animated` toggles the
 * pulse. The wrapper carries `role="status"`, `aria-live="polite"`, `aria-busy="true"` and an
 * `sr-only` announcement, while every shape is `aria-hidden`.
 * @param {DecafSkeletonProps} props - Shape, line count, dimensions, animation and label props.
 * @returns {React.ReactElement} The rendered status wrapper.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafSkeleton />
 * <DecafSkeleton lines={3} />
 * <DecafSkeleton shape="circle" width={48} height={48} />
 * <DecafSkeleton shape="rect" width="100%" height="120px" animated={false} />
 * ```
 */
export function DecafSkeleton({
  theme,
  className = "",
  enableDarkMode = true,
  shape = "text",
  lines = 1,
  width,
  height,
  animated = true,
  label,
  "aria-hidden": ariaHidden,
}: DecafSkeletonProps): React.ReactElement {
  const translate = useTranslate();
  const { isDarkMode } = useRgxBase({ enableDarkMode });
  const resolvedTheme = mergeTheme<ISkeletonTheme>(skeletonTheme, theme);
  const resolvedShape: SkeletonShape = Object.prototype.hasOwnProperty.call(
    resolvedTheme.shape,
    shape
  )
    ? shape
    : "text";
  const requested = Number.isFinite(lines) ? Math.floor(lines) : 1;
  const count = resolvedShape === "text" ? Math.max(1, requested) : 1;
  const shapeClasses = [
    resolvedTheme.shape[resolvedShape],
    resolvedTheme.fill,
    animated ? resolvedTheme.animated : "",
  ]
    .filter(Boolean)
    .join(" ");
  const shapeStyle: React.CSSProperties = {
    width: cssLength(width),
    height: cssLength(height),
  };
  const elementClass = [
    resolvedTheme.wrapper,
    isDarkMode ? ReactEngineKeys.DARK_PALETTE_CLASS : "",
    className,
  ]
    .filter(Boolean)
    .join(" ")
    .trim();
  const resolvedLabel = label ?? translate(skeletonLoadingKey);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-hidden={ariaHidden}
      className={elementClass}
    >
      {Array.from({ length: count }, (_, index) => (
        <span
          key={index}
          aria-hidden="true"
          className={shapeClasses}
          style={shapeStyle}
        />
      ))}
      <span className="sr-only">{resolvedLabel}</span>
    </div>
  );
}
