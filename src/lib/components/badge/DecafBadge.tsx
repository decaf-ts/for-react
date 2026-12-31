/**
 * @module lib/components/badge
 * @description Standalone badge component.
 * @summary Exposes {@link DecafBadge}, which renders compact semantic labels with optional icons.
 */
import React from "react";
import type { UIFunctionLike } from "@decaf-ts/ui-decorators";
import { sanitizeHtmlContent } from "../../pipes/safe-html.js";
import { mergeTheme, type ThemeOverride } from "../../utils/helpers.js";
import type { ElementFill } from "../../shared/types.js";
import { DecafIcon } from "../icon/DecafIcon.js";
import type {
  BadgeAriaLive,
  BadgeColor,
  BadgeShape,
  BadgeSize,
  IBadgeTheme,
} from "./theme.js";
import { badgeTheme } from "./theme.js";

/**
 * @description Render view for a badge icon slot.
 * @summary Exactly one field is defined: `inline` carries raw SVG markup (sanitizer branch) and
 * `name` carries a registered Tabler icon name (sprite branch).
 * @interface IconSlotView
 * @memberOf module:for-react
 */
interface IconSlotView {
  inline: string | undefined;
  name: string | undefined;
}

/**
 * @description Resolves a badge icon slot value into its render view.
 * @summary A registered Tabler icon name renders through {@link DecafIcon}; inline `<svg` markup
 * renders through the sanitizer. The two forms are told apart by testing the value for an `<svg` tag.
 * @param {string | undefined} value - Raw `startIcon`/`endIcon` prop value.
 * @return {IconSlotView} Which branch renders and with what value.
 * @function resolveIconSlot
 * @memberOf module:for-react
 */
function resolveIconSlot(value: string | undefined): IconSlotView {
  if (!value) {
    return { inline: undefined, name: undefined };
  }
  if (/<svg/i.test(value)) {
    return { inline: value, name: undefined };
  }
  return { inline: undefined, name: value.replace(/^ti-/, "") };
}

/**
 * @description Public props accepted by {@link DecafBadge}.
 * @summary Selects the badge fill, shape, size and semantic color and accepts optional icon
 * slots, a live-region value, content and a theme override.
 * @memberOf module:for-react
 */
export interface DecafBadgeProps {
  /** @description Visual fill treatment; default `light`. */
  fill?: ElementFill;
  /** @description Corner shape; default `circled`. */
  shape?: BadgeShape;
  /** @description Label scale; default `default`. */
  size?: BadgeSize;
  /** @description Semantic palette; default `primary`. */
  color?: BadgeColor;
  /** @description Optional text label replacing `children`. */
  content?: string;
  /** @description Optional leading icon: Tabler icon name or inline SVG markup. */
  startIcon?: string;
  /** @description Optional trailing icon: Tabler icon name or inline SVG markup. */
  endIcon?: string;
  /** @description Additional classes appended to the badge classes. */
  className?: string;
  /** @description Optional live-region behavior applied to the badge label. */
  ariaLive?: BadgeAriaLive;
  /** @description Contract-only handlers registry written by the rendering engine; not rendered. */
  handlers?: Record<string, UIFunctionLike>;
  /** @description Contract-only events registry written by the rendering engine; not rendered. */
  events?: Record<string, UIFunctionLike>;
  /** @description Optional locale identifier. */
  locale?: string;
  /** @description Optional generated unique id. */
  uid?: string;
  /** @description Consumer theme override merged one level deep over {@link badgeTheme}. */
  theme?: ThemeOverride<IBadgeTheme>;
  /** @description Badge label rendered when `content` is not set. */
  children?: React.ReactNode;
}

/**
 * @description Compact label component for status, category and other short pieces of semantic information.
 * @summary Renders optional leading and trailing icons together with the selected semantic color,
 * visual variant and size.
 * @param {DecafBadgeProps} props - Badge styling, content, icon and accessibility props.
 * @returns {React.ReactElement} The rendered badge span.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafBadge color="success" fill="solid">Active</DecafBadge>
 * ```
 */
export function DecafBadge({
  fill = "light",
  shape = "circled",
  size = "default",
  color = "primary",
  content,
  startIcon,
  endIcon,
  className = "",
  ariaLive,
  theme,
  children,
}: DecafBadgeProps): React.ReactElement {
  const resolvedTheme = mergeTheme<IBadgeTheme>(badgeTheme, theme);
  const startIconView = resolveIconSlot(startIcon);
  const endIconView = resolveIconSlot(endIcon);
  const elementClass = [
    resolvedTheme.base,
    resolvedTheme.shape[shape],
    resolvedTheme.size[size],
    resolvedTheme.color[fill][color],
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  return (
    <div className={className}>
      <span className={elementClass} aria-live={ariaLive}>
        {startIconView.inline ? (
          <span
            className="mr-1"
            dangerouslySetInnerHTML={{
              __html: sanitizeHtmlContent(startIconView.inline),
            }}
          />
        ) : startIconView.name ? (
          <DecafIcon name={startIconView.name} size="small" className="mr-1" />
        ) : null}
        {content ? content : children}
        {endIconView.inline ? (
          <span
            className="ml-1"
            dangerouslySetInnerHTML={{
              __html: sanitizeHtmlContent(endIconView.inline),
            }}
          />
        ) : endIconView.name ? (
          <DecafIcon name={endIconView.name} size="small" className="ml-1" />
        ) : null}
      </span>
    </div>
  );
}
