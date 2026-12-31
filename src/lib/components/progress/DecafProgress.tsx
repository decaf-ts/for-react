/**
 * @module lib/components/progress
 * @description Accessible standalone progress indicator.
 * @summary Exposes {@link DecafProgress}, a determinate or indeterminate progressbar with
 * optional percent labels, selectable track heights, an opt-in gradient fill and value-driven
 * palette colours.
 */
import React from "react";
import { useRgxBase } from "../../hooks/useRgxBase.js";
import { ReactEngineKeys } from "../../engine/constants.js";
import { mergeTheme, type ThemeOverride } from "../../utils/helpers.js";
import { progressSizes, progressTheme } from "./theme.js";
import type {
  IProgressPaletteEntry,
  IProgressTheme,
  ProgressLabelPosition,
  ProgressSize,
} from "./theme.js";

/** Matches the hex colours that are applied inline, including the alpha form. */
const HEX_COLOR_PATTERN = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;

/** Matches `rule` values such as `< 50` or `>= 80.5`. */
const PALETTE_RULE_PATTERN = /^\s*(<=|>=|<|>)\s*(-?\d+(?:\.\d+)?)\s*$/;

/**
 * @description Parsed palette rule ready for comparison.
 * @property {string} operator - One of `<`, `<=`, `>`, `>=`.
 * @property {number} threshold - Numeric threshold on the 0-100 percent scale.
 * @interface IParsedPaletteRule
 * @memberOf module:for-react
 */
interface IParsedPaletteRule {
  readonly operator: "<" | "<=" | ">" | ">=";
  readonly threshold: number;
}

/**
 * @description Colour resolved for the determinate fill.
 * @property {string} [hex] - Hex colour applied as an inline background.
 * @property {string} [classes] - Class tokens applied to the fill.
 * @interface IResolvedPaletteColor
 * @memberOf module:for-react
 */
interface IResolvedPaletteColor {
  readonly hex?: string;
  readonly classes?: string;
}

/**
 * @description Parses a palette rule into its operator and threshold.
 * @summary Returns `undefined` for anything that is not `<`, `<=`, `>` or `>=` followed by a
 * decimal threshold, so an invalid rule is skipped instead of throwing.
 * @param {string} rule - Rule text from a palette entry.
 * @returns {IParsedPaletteRule | undefined} The parsed rule, or `undefined` when unparsable.
 * @function parsePaletteRule
 * @memberOf module:for-react
 */
function parsePaletteRule(rule: string): IParsedPaletteRule | undefined {
  if (typeof rule !== "string") return undefined;
  const match = PALETTE_RULE_PATTERN.exec(rule);
  if (!match) return undefined;
  return {
    operator: match[1] as IParsedPaletteRule["operator"],
    threshold: Number(match[2]),
  };
}

/**
 * @description Compares the displayed percent against a parsed rule.
 * @param {number} percent - Rounded percent displayed by the label.
 * @param {IParsedPaletteRule} rule - Parsed rule to evaluate.
 * @returns {boolean} Whether the percent satisfies the rule.
 * @function matchesPaletteRule
 * @memberOf module:for-react
 */
function matchesPaletteRule(
  percent: number,
  rule: IParsedPaletteRule
): boolean {
  switch (rule.operator) {
    case "<":
      return percent < rule.threshold;
    case "<=":
      return percent <= rule.threshold;
    case ">":
      return percent > rule.threshold;
    case ">=":
      return percent >= rule.threshold;
    default:
      return false;
  }
}

/**
 * @description Public props accepted by {@link DecafProgress}.
 * @summary Keeps the for-angular progress input names, defaults and unions.
 * @memberOf module:for-react
 */
export interface DecafProgressProps {
  /** @description Progress value within the range; invalid values resolve to zero. */
  value?: number;
  /** @description Upper bound for the progress value; default `100`. */
  max?: number;
  /** @description Whether progress is unknown and displayed as indeterminate; default `false`. */
  indeterminate?: boolean;
  /** @description Optional visible label rendered above the progressbar. */
  label?: string;
  /** @description Whether the determinate fill renders as the two-tone primary gradient. */
  gradient?: boolean;
  /** @description Ordered colour rules compared against the rounded displayed percent. */
  palette?: IProgressPaletteEntry[];
  /** @description Placement of the rendered percent label; default `above`. */
  labelPosition?: ProgressLabelPosition;
  /** @description Track height; default `default` (`h-2`). */
  size?: ProgressSize;
  /** @description Accessible name for the progressbar. */
  ariaLabel?: string;
  /** @description ID of an external element that names the progressbar. */
  ariaLabelledBy?: string;
  /** @description Additional classes appended to the wrapper classes. */
  className?: string;
  /** @description Whether the component follows the active dark palette; default `true`. */
  enableDarkMode?: boolean;
  /** @description Optional generated unique id. */
  uid?: string;
  /** @description Optional locale identifier. */
  locale?: string;
  /** @description Contract-only model input kept for for-angular parity; the reference template does not render it. */
  refreshing?: boolean;
  /** @description Consumer theme override merged one level deep over {@link progressTheme}. */
  theme?: ThemeOverride<IProgressTheme>;
}

/**
 * @description Accessible progress indicator.
 * @summary Renders a labeled progressbar over the range zero to `max`. Values are clamped to the
 * range; indeterminate progress omits `aria-valuenow` and animates the fill. The determinate fill
 * resolves exactly one colour source: the first matching `palette` entry, then the opt-in
 * gradient, then the default primary colour.
 * @param {DecafProgressProps} props - Progress value, labels, sizing, palette and accessibility props.
 * @returns {React.ReactElement} The rendered progress wrapper.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafProgress value={completed} max={total} label="Import progress" />
 * <DecafProgress value={7} max={10} labelPosition="outside" />
 * <DecafProgress value={40} gradient labelPosition="inside" size="large" />
 * <DecafProgress value={15} palette={[{ rule: "< 25", color: "bg-error-500" }]} />
 * ```
 */
export function DecafProgress({
  value = 0,
  max = 100,
  indeterminate = false,
  label,
  gradient = false,
  palette = [],
  labelPosition = "above",
  size = "default",
  ariaLabel,
  ariaLabelledBy,
  className = "",
  enableDarkMode = true,
  theme,
}: DecafProgressProps): React.ReactElement {
  const { isDarkMode } = useRgxBase({ enableDarkMode });
  const resolvedTheme = mergeTheme<IProgressTheme>(progressTheme, theme);

  const resolvedMax =
    typeof max === "number" && Number.isFinite(max) && max > 0 ? max : 100;
  const normalizedValue =
    typeof value === "number" && Number.isFinite(value)
      ? Math.min(resolvedMax, Math.max(0, value))
      : 0;
  const progressPercent = (normalizedValue / resolvedMax) * 100;
  const displayedPercent = Math.round(progressPercent);
  const percentText = `${displayedPercent}%`;
  const trackClasses = `${resolvedTheme.track} ${
    progressSizes[size] ?? progressSizes.default
  }`;

  let resolvedPaletteColor: IResolvedPaletteColor | undefined;
  if (!indeterminate) {
    for (const entry of palette) {
      if (!entry || typeof entry.color !== "string" || entry.color.trim() === "")
        continue;
      const rule = parsePaletteRule(entry.rule);
      if (!rule || !matchesPaletteRule(displayedPercent, rule)) continue;
      const color = entry.color.trim();
      resolvedPaletteColor = HEX_COLOR_PATTERN.test(color)
        ? { hex: color }
        : { classes: color };
      break;
    }
  }

  let fillClasses: string;
  if (indeterminate) {
    fillClasses = resolvedTheme.indeterminate;
  } else if (resolvedPaletteColor?.hex) {
    fillClasses = resolvedTheme.fill;
  } else if (resolvedPaletteColor?.classes) {
    fillClasses = `${resolvedTheme.fill} ${resolvedPaletteColor.classes}`;
  } else {
    fillClasses = `${resolvedTheme.fill} ${
      gradient ? resolvedTheme.gradient : resolvedTheme.fillColor
    }`;
  }
  const fillBackgroundColor = indeterminate
    ? undefined
    : resolvedPaletteColor?.hex;
  const showOutsideLabel = !indeterminate && labelPosition === "outside";
  const showInnerLabel = !indeterminate && labelPosition === "inside";
  const elementClass = [
    resolvedTheme.base,
    isDarkMode ? ReactEngineKeys.DARK_PALETTE_CLASS : "",
    className,
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  return (
    <div className={elementClass}>
      {label ? <span className={resolvedTheme.label}>{label}</span> : null}
      <div className={resolvedTheme.row}>
        <div
          className={trackClasses}
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={resolvedMax}
          aria-valuenow={indeterminate ? undefined : normalizedValue}
          aria-valuetext={indeterminate ? undefined : percentText}
          aria-label={
            ariaLabel ?? (ariaLabelledBy ? undefined : (label ?? undefined))
          }
          aria-labelledby={ariaLabelledBy || undefined}
        >
          <div
            className={fillClasses}
            style={{
              width: indeterminate ? undefined : `${progressPercent}%`,
              backgroundColor: fillBackgroundColor,
            }}
            aria-hidden="true"
          >
            {showInnerLabel ? (
              <span className={resolvedTheme.innerLabel}>{percentText}</span>
            ) : null}
          </div>
        </div>
        {showOutsideLabel ? (
          <span className={resolvedTheme.percentLabel}>{percentText}</span>
        ) : null}
      </div>
    </div>
  );
}
