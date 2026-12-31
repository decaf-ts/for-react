/**
 * @module lib/components/spinner
 * @description First-party spinner primitive with an `ion-spinner`-compatible API.
 * @summary Renders pure SVG/CSS loading indicators in three designs (`crescent`, `dots`,
 * `pulse`), mirroring the `ion-spinner` inputs (`name`, `color`, `duration`, `paused`) while
 * improving on it with the Flowbite accessibility contract: a `role="status"` wrapper, a
 * decorative (`aria-hidden`) svg and an `sr-only` loading announcement resolved from the
 * `label` prop or the `component.spinner.loading` catalog key.
 */
import React from "react";
import { useTranslate } from "../../services/RgxContext.js";
import { useRgxBase } from "../../hooks/useRgxBase.js";
import { ReactEngineKeys } from "../../engine/constants.js";
import { mergeTheme, type ThemeOverride } from "../../utils/helpers.js";
import type { ElementColor } from "../../shared/types.js";
import type { ISpinnerTheme, SpinnerName, SpinnerSize } from "./theme.js";
import { spinnerLoadingKey, spinnerTheme } from "./theme.js";

/**
 * @description Public props accepted by {@link DecafSpinner}.
 * @summary Keeps the for-angular spinner input names, defaults and unions: `name` selects the
 * design, `color` the semantic palette, `duration` the animation length in milliseconds,
 * `paused` the play state and `size` the wrapper box.
 * @memberOf module:for-react
 */
export interface DecafSpinnerProps {
  /** @description Additional classes appended to the status wrapper; default `""`. */
  className?: string;
  /** @description Whether the component follows the active dark palette; default `true`. */
  enableDarkMode?: boolean;
  /** @description Semantic palette color applied to the wrapper; default `primary`. */
  color?: ElementColor;
  /** @description Animation duration in milliseconds; unset keeps the design default. */
  duration?: number;
  /** @description Spinner design to render; unknown names fall back to `crescent`. */
  name?: SpinnerName;
  /** @description Whether the animation is paused; default `false`. */
  paused?: boolean;
  /** @description Screen-reader loading text; defaults to the translated catalog value. */
  label?: string;
  /** @description Named size preset or explicit pixel size of the wrapper box. */
  size?: SpinnerSize | number;
  /** @description Stroke weight of the crescent and dots radius; default `2`. */
  stroke?: number;
  /** @description Optional locale identifier. */
  locale?: string;
  /** @description Optional generated unique id. */
  uid?: string;
  /** @description Consumer theme override merged one level deep over {@link spinnerTheme}. */
  theme?: ThemeOverride<ISpinnerTheme>;
}

/**
 * @description Spinner component rendering animated loading indicators with the `ion-spinner` API.
 * @summary `name` selects the design (`crescent` by default, `dots` or `pulse`), `color` the
 * semantic palette applied to the wrapper through `currentColor` classes, `duration` the
 * animation length in milliseconds and `paused` the play state. The wrapper carries
 * `role="status"` and an `sr-only` announcement: the `label` prop when set, otherwise the
 * translated `component.spinner.loading` catalog value.
 * @param {DecafSpinnerProps} props - Spinner design, color, size, stroke and accessibility props.
 * @returns {React.ReactElement} The rendered status wrapper.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafSpinner color="primary" />
 * <DecafSpinner name="dots" color="success" />
 * <DecafSpinner name="pulse" duration={2000} paused />
 * <DecafSpinner label="Fetching records..." color="info" className="h-8 w-8" />
 * ```
 */
export function DecafSpinner({
  className = "",
  enableDarkMode = true,
  color = "primary",
  duration,
  name = "crescent",
  paused = false,
  label,
  size,
  stroke = 2,
  theme,
}: DecafSpinnerProps): React.ReactElement {
  const translate = useTranslate();
  const { isDarkMode } = useRgxBase({ enableDarkMode });
  const resolvedTheme = mergeTheme<ISpinnerTheme>(spinnerTheme, theme);

  const resolvedName: SpinnerName = Object.prototype.hasOwnProperty.call(
    resolvedTheme.variants,
    name
  )
    ? name
    : "crescent";
  const resolvedLabel = label ?? translate(spinnerLoadingKey);
  const isNumericSize = typeof size === "number";
  const sizeClasses = isNumericSize
    ? ""
    : (resolvedTheme.size[size as SpinnerSize] ?? resolvedTheme.size.default);
  const pixelSize = isNumericSize ? (size as number) : undefined;
  const wrapperStyle: React.CSSProperties | undefined = isNumericSize
    ? { width: pixelSize, height: pixelSize }
    : undefined;
  const elementClass = [
    "dcf-spinner",
    resolvedTheme.base,
    resolvedTheme.color[color],
    sizeClasses,
    isDarkMode ? ReactEngineKeys.DARK_PALETTE_CLASS : "",
    className,
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  const crescentRadius = 12 - stroke / 2 - 0.5;
  const crescentArcPath = `M 12 ${12 - crescentRadius} a ${crescentRadius} ${crescentRadius} 0 0 1 ${crescentRadius} ${crescentRadius}`;
  const playState = paused ? "paused" : "running";
  const animationStyle: React.CSSProperties = {
    animationDuration: duration !== undefined ? `${duration}ms` : undefined,
    animationPlayState: playState,
  };
  const svgClasses = `dcf-spinner-svg ${resolvedTheme.svg}${
    resolvedName === "crescent" ? ` ${resolvedTheme.variants.crescent}` : ""
  }`;

  let indicator: React.ReactElement;
  if (resolvedName === "crescent") {
    indicator = (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className={svgClasses}
        style={animationStyle}
        aria-hidden="true"
      >
        <circle
          className={`dcf-spinner-crescent-track ${resolvedTheme.crescentTrack}`}
          cx="12"
          cy="12"
          r={crescentRadius}
          stroke="currentColor"
          strokeWidth={stroke}
        />
        <path
          d={crescentArcPath}
          stroke="currentColor"
          strokeWidth={stroke}
          strokeLinecap="round"
          style={animationStyle}
        />
      </svg>
    );
  } else if (resolvedName === "dots") {
    indicator = (
      <svg viewBox="0 0 24 24" fill="none" className={svgClasses} aria-hidden="true">
        {[6, 12, 18].map((cx, index) => (
          <circle
            key={cx}
            className={`dcf-spinner-dot ${resolvedTheme.variants.dots}`}
            cx={cx}
            cy="13"
            r={stroke}
            fill="currentColor"
            style={{ ...animationStyle, animationDelay: `${index * 150}ms` }}
          />
        ))}
      </svg>
    );
  } else {
    indicator = (
      <svg viewBox="0 0 24 24" fill="none" className={svgClasses} aria-hidden="true">
        <circle
          cx="12"
          cy="12"
          r="10"
          fill="currentColor"
          className={resolvedTheme.variants.pulse}
          style={animationStyle}
        />
      </svg>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className={elementClass}
      style={wrapperStyle}
    >
      {indicator}
      <span className="sr-only">{resolvedLabel}</span>
    </div>
  );
}
