/**
 * @module lib/components/button
 * @description Standalone button component.
 * @summary Exposes {@link DecafButton}, a native-button or anchor control with semantic styling,
 * sanitized icon slots, translated label and ARIA forwarding.
 */
import React from "react";
import { useTranslate } from "../../services/RgxContext.js";
import type { IRgxNode } from "../../engine/interfaces.js";
import { safeHref, sanitizeHtmlContent } from "../../pipes/safe-html.js";
import { mergeTheme, type ThemeOverride } from "../../utils/helpers.js";
import type {
  ElementColor,
  ElementFill,
  ElementShape,
} from "../../shared/types.js";
import type {
  ButtonExpand,
  ButtonFlex,
  ButtonHasPopup,
  ButtonSize,
  ButtonTarget,
  ButtonType,
  IButtonTheme,
} from "./theme.js";
import { buttonTheme } from "./theme.js";

/**
 * @description Public props accepted by {@link DecafButton}.
 * @summary Keeps the for-angular button input names, defaults and unions; Angular outputs become
 * callback props and projected content becomes `children`.
 * @memberOf module:for-react
 */
export interface DecafButtonProps {
  /** @description Semantic color applied to the button; default `primary`. */
  color?: ElementColor;
  /** @description Visual fill treatment; default `solid`. */
  fill?: ElementFill;
  /** @description Button size preset; default `default`. Ignored by a `round` button. */
  size?: ButtonSize;
  /** @description Shape preset for the button corners; default `""`. */
  shape?: ElementShape;
  /** @description Width expansion mode; default `default`. */
  expand?: ButtonExpand;
  /** @description Flex alignment for the button content; default `none`. */
  flex?: ButtonFlex;
  /** @description Whether to use bold text; default `false`. */
  strong?: boolean;
  /** @description Prevents interaction and applies disabled styling; default `false`. */
  disabled?: boolean;
  /** @description Whether the native button should receive autofocus; default `false`. */
  autofocus?: boolean;
  /** @description Native button type; default `button`. Unsupported values normalize to `button`. */
  type?: ButtonType;
  /** @description Associated form identifier for the native button branch. */
  form?: string;
  /** @description Optional URL that switches rendering to an anchor. */
  href?: string;
  /** @description Anchor target when `href` is provided. */
  target?: ButtonTarget;
  /** @description Anchor relationship value; `target="_blank"` always appends `noopener noreferrer`. */
  rel?: string;
  /** @description Optional download filename or boolean flag for the anchor branch. */
  download?: string | boolean;
  /** @description Additional classes appended to the computed button classes. */
  className?: string;
  /** @description Optional `data-testid` forwarded to the rendered native control. */
  "data-testid"?: string;
  /** @description Optional translated label that replaces `children` and names the control. */
  label?: string;
  /** @description Sanitized icon markup rendered before the button content. */
  startIcon?: string;
  /** @description Sanitized icon markup rendered after the button content. */
  endIcon?: string;
  /** @description Explicit accessible name mirrored onto the rendered native element. */
  ariaLabel?: string;
  /** @description Native `aria-label` alias of `ariaLabel`. */
  "aria-label"?: string;
  /** @description IDs of elements describing the rendered native control. */
  ariaDescribedBy?: string;
  /** @description Expanded state mirrored onto the rendered native element. */
  ariaExpanded?: boolean;
  /** @description Native `aria-expanded` alias of `ariaExpanded`. */
  "aria-expanded"?: boolean;
  /** @description Popup kind mirrored onto the rendered native element as `aria-haspopup`. */
  ariaHasPopup?: ButtonHasPopup;
  /** @description Native `aria-haspopup` alias of `ariaHasPopup`. */
  "aria-haspopup"?: ButtonHasPopup;
  /** @description IDs of elements controlled by the rendered native control. */
  ariaControls?: string;
  /** @description Pressed state mirrored onto the rendered native button. */
  ariaPressed?: boolean | "true" | "false" | "mixed";
  /** @description Optional tab order forwarded to the rendered native control. */
  tabIndex?: number;
  /** @description Whether caller classes replace the component's presentation classes; default `false`. */
  unstyled?: boolean;
  /** @description Optional locale identifier. */
  locale?: string;
  /** @description Optional generated unique id. */
  uid?: string;
  /** @description Consumer theme override merged one level deep over {@link buttonTheme}. */
  theme?: ThemeOverride<IButtonTheme>;
  /** @description Button content rendered when `label` is not set. */
  children?: React.ReactNode;
  /** @description Optional engine node handle that receives the `handleClick` event and `clickEvent` output. */
  node?: IRgxNode;
  /** @description Emits native click events from enabled buttons. */
  onClick?: (
    event: React.MouseEvent<HTMLButtonElement | HTMLAnchorElement>
  ) => void;
}

/**
 * @description Resolves the anchor `rel` attribute tokens.
 * @summary Adds `noopener` and `noreferrer` when `target` is `_blank`, keeping caller tokens
 * without duplicates; returns `undefined` when no token remains.
 * @param {string | undefined} rel - Caller-supplied relationship tokens.
 * @param {string | undefined} target - Anchor target.
 * @return {string | undefined} The normalized rel tokens or `undefined`.
 * @function resolveRel
 * @memberOf module:for-react
 */
function resolveRel(
  rel: string | undefined,
  target: string | undefined
): string | undefined {
  const tokens = (rel ?? "").split(/\s+/).filter(Boolean);
  if (target === "_blank") {
    for (const required of ["noopener", "noreferrer"]) {
      if (!tokens.includes(required)) tokens.push(required);
    }
  }
  return tokens.length ? tokens.join(" ") : undefined;
}

/**
 * @description Resolves the effective native button type.
 * @summary Keeps `button` and `submit`; any other value normalizes to `button`.
 * @param {ButtonType} type - Requested native type.
 * @return {"button" | "submit"} The normalized native button type.
 * @function resolveButtonType
 * @memberOf module:for-react
 */
function resolveButtonType(type: ButtonType): "button" | "submit" {
  return type === "submit" ? "submit" : "button";
}

/**
 * @description Configurable standalone action button.
 * @summary Renders either a native button or an anchor based on `href`, applies the requested
 * color, fill, size and layout classes, sanitizes inline icon markup and emits clicks that are
 * not disabled.
 * @param {DecafButtonProps} props - Button content, styling, accessibility and event props.
 * @returns {React.ReactElement} The rendered button or anchor.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafButton color="primary" onClick={() => save()}>Save</DecafButton>
 * ```
 */
export function DecafButton({
  color = "primary",
  fill = "solid",
  size = "default",
  shape = "",
  expand = "default",
  flex = "none",
  strong = false,
  disabled = false,
  autofocus = false,
  type = "button",
  form,
  href,
  target,
  rel,
  download,
  className = "",
  "data-testid": dataTestId,
  label,
  startIcon,
  endIcon,
  ariaLabel,
  "aria-label": ariaLabelAttribute,
  ariaDescribedBy,
  ariaExpanded,
  "aria-expanded": ariaExpandedAttribute,
  ariaHasPopup,
  "aria-haspopup": ariaHasPopupAttribute,
  ariaControls,
  ariaPressed,
  tabIndex,
  unstyled = false,
  theme,
  children,
  node,
  onClick,
}: DecafButtonProps): React.ReactElement {
  const translate = useTranslate();
  const resolvedTheme = mergeTheme<IButtonTheme>(buttonTheme, theme);
  const isAnchor = !!href;
  const resolvedRel = resolveRel(rel, target);
  const resolvedAriaLabel = ariaLabel ?? ariaLabelAttribute;
  const resolvedAriaExpanded = ariaExpanded ?? ariaExpandedAttribute;
  const resolvedAriaHasPopup = ariaHasPopup ?? ariaHasPopupAttribute;
  const resolvedLabel = label ? translate(label) : undefined;
  const accessibleLabel =
    resolvedAriaLabel !== undefined
      ? translate(resolvedAriaLabel) || resolvedAriaLabel
      : label
        ? resolvedLabel || label
        : undefined;

  const elementClass = ((): string => {
    if (unstyled) return className.trim();
    // A round button is always the default square; the shape slot carries its whole box.
    const sizeClass = shape === "round" ? "" : resolvedTheme.size[size];
    const shapeClass =
      resolvedTheme.shape[shape === "round" ? "round" : "default"];
    const expandClass = resolvedTheme.expand[expand];
    const flexClass = resolvedTheme.flex[flex];
    const weightClass = resolvedTheme.weight[strong ? "bold" : "regular"];
    const variant = resolvedTheme.color[color][fill];
    const interaction =
      resolvedTheme.interaction[disabled ? "disabled" : "enabled"];
    return `${resolvedTheme.base} ${expandClass} ${flexClass} ${shapeClass} ${weightClass} ${sizeClass} ${variant} ${interaction} ${className}`.trim();
  })();

  const handleClick = (
    event: React.MouseEvent<HTMLButtonElement | HTMLAnchorElement>
  ): void => {
    if (disabled) {
      event.preventDefault();
      return;
    }
    if (node?.handleClick) {
      void node.handleClick(event);
    } else {
      node?.emit("clickEvent", event);
    }
    onClick?.(event);
  };

  const content = (
    <>
      {startIcon ? (
        <span
          className="flex items-center"
          dangerouslySetInnerHTML={{ __html: sanitizeHtmlContent(startIcon) }}
        />
      ) : null}
      {label ? <span>{resolvedLabel}</span> : children}
      {endIcon ? (
        <span
          className="flex items-center"
          dangerouslySetInnerHTML={{ __html: sanitizeHtmlContent(endIcon) }}
        />
      ) : null}
    </>
  );

  if (isAnchor) {
    const safeTarget = disabled ? undefined : (safeHref(href) ?? undefined);
    return (
      <a
        className={elementClass}
        data-testid={dataTestId}
        href={safeTarget}
        target={target}
        rel={resolvedRel}
        download={download}
        aria-disabled={disabled ? "true" : undefined}
        aria-label={accessibleLabel}
        aria-describedby={ariaDescribedBy}
        aria-expanded={resolvedAriaExpanded}
        aria-controls={ariaControls}
        aria-haspopup={resolvedAriaHasPopup}
        tabIndex={disabled ? -1 : tabIndex}
        autoFocus={autofocus || undefined}
        onClick={handleClick}
      >
        {content}
      </a>
    );
  }

  return (
    <button
      className={elementClass}
      data-testid={dataTestId}
      type={resolveButtonType(type)}
      disabled={disabled}
      form={form}
      aria-label={accessibleLabel}
      aria-describedby={ariaDescribedBy}
      aria-expanded={resolvedAriaExpanded}
      aria-controls={ariaControls}
      aria-haspopup={resolvedAriaHasPopup}
      aria-pressed={ariaPressed}
      tabIndex={tabIndex}
      autoFocus={autofocus || undefined}
      onClick={handleClick}
    >
      {content}
    </button>
  );
}
