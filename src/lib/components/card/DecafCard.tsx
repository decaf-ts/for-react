/**
 * @module lib/components/card
 * @description Standalone card component with an ion-card compatible attribute set.
 * @summary Exposes {@link DecafCard}, a Tailwind-styled card surface that renders as a static
 * surface, a clickable button or an anchor, plus the {@link DecafCardTitle},
 * {@link DecafCardSubtitle}, {@link DecafCardDescription} and {@link DecafCardMeta} content
 * companions.
 */
import React from "react";
import { useRgxBase } from "../../hooks/useRgxBase.js";
import { useTranslate } from "../../services/RgxContext.js";
import { ReactEngineKeys } from "../../engine/constants.js";
import { safeHref, safeImageSrc } from "../../pipes/safe-html.js";
import { mergeTheme, type ThemeOverride } from "../../utils/helpers.js";
import type { ElementBoxShadow, ElementColor } from "../../shared/types.js";
import type { ButtonTarget, ButtonType } from "../button/theme.js";
import type { CardRouterDirection, CardSize, ICardTheme } from "./theme.js";
import {
  CARD_BORDER_SHADES,
  CARD_COLOR_CLASSES,
  cardTheme,
} from "./theme.js";

/**
 * @description Public props accepted by {@link DecafCard}.
 * @summary Keeps the for-angular card input names, defaults and unions; `children` replaces the
 * projected content, `clickEvent` becomes the `onClick` callback and the React 19 `ref` prop
 * attaches to the rendered root element.
 * @memberOf module:for-react
 */
export interface DecafCardProps {
  /** @description Consumer theme override merged one level deep over {@link cardTheme}. */
  theme?: ThemeOverride<ICardTheme>;
  /** @description Additional classes appended to the computed classes. */
  className?: string;
  /** @description Card title; translated by default when `translatable` is true. */
  title?: string;
  /** @description Whether `title` is a dictionary key to translate; default `true`. */
  translatable?: boolean;
  /** @description Muted paragraph rendered under the title; never translated. */
  description?: string;
  /** @description Whether the divider line below the header is rendered; default `true`. */
  divider?: boolean;
  /** @description Body padding scale; default `default`. */
  size?: CardSize;
  /** @description Optional image source displayed at the configured position. */
  image?: string;
  /** @description Alternative text for the card image. */
  imageAlt?: string;
  /** @description Position of the card image; default `top`. */
  imagePosition?: "top" | "bottom" | "left" | "right";
  /** @description Whether the card behaves as a clickable button; default `false`. */
  button?: boolean;
  /** @description Semantic color applied to the card surface. */
  color?: ElementColor;
  /** @description Outer border toggle; `undefined` follows the surface. */
  borders?: boolean | undefined;
  /** @description Prevents interaction and applies disabled styling; default `false`. */
  disabled?: boolean;
  /** @description Optional download filename or boolean flag for the anchor branch. */
  download?: string | boolean;
  /** @description Optional URL that switches rendering to an anchor. */
  href?: string;
  /** @description Anchor relationship value; `target="_blank"` merges `noopener noreferrer`. */
  rel?: string;
  /** @description Transition animation for internal route navigation; accepted and unused (API parity). */
  routerAnimation?: unknown;
  /** @description Direction recorded when the card navigates an internal route; default `forward`. */
  routerDirection?: CardRouterDirection;
  /** @description Anchor target when `href` is provided. */
  target?: ButtonTarget;
  /** @description Native button type used on the button branch; default `button`. */
  type?: ButtonType;
  /** @description Elevation of the card surface; default `default`. */
  boxShadow?: ElementBoxShadow;
  /** @description Whether the root follows the active dark palette; default `true`. */
  enableDarkMode?: boolean;
  /** @description Optional locale identifier. */
  locale?: string;
  /** @description Optional generated unique id. */
  uid?: string;
  /** @description React 19 ref attached to the rendered root element. */
  ref?: React.Ref<Element>;
  /** @description Projected body content rendered inside the body wrapper. */
  children?: React.ReactNode;
  /** @description Emits native click events from enabled interactive cards. */
  onClick?: (event: React.MouseEvent<HTMLElement>) => void;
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
 * @description Determines whether an `href` points at an internal application route.
 * @summary Root-relative paths are routed through the router; protocol-relative and external
 * URLs stay native anchors.
 * @param {string} href - Destination supplied by the caller.
 * @return {boolean} True when the destination is an internal route.
 * @function isInternalHref
 * @memberOf module:for-react
 */
function isInternalHref(href: string): boolean {
  return href.startsWith("/") && !href.startsWith("//");
}

/**
 * @description Configurable standalone card surface.
 * @summary Renders a static surface, a clickable button or an anchor depending on `button` and
 * `href`, applies the ion-card compatible attributes, resolves the branch classes from
 * {@link cardTheme}, sanitizes the image source through `safeImageSrc`, routes internal `href`
 * values through `useRgxBase().router` and follows the dark palette class.
 * @param {DecafCardProps} props - Card content, presentation, navigation, theme and event props.
 * @returns {React.ReactElement} The rendered card root.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafCard title="Invoice" description="Summary" button onClick={() => open()}>
 *   Body content
 * </DecafCard>
 * ```
 */
export function DecafCard({
  theme,
  className = "",
  title = "",
  translatable = true,
  description = "",
  divider = true,
  size = "default",
  image = "",
  imageAlt = "",
  imagePosition = "top",
  button = false,
  color,
  borders,
  disabled = false,
  download,
  href,
  rel,
  routerDirection = "forward",
  target,
  type = "button",
  boxShadow = "default",
  enableDarkMode = true,
  ref,
  children,
  onClick,
}: DecafCardProps): React.ReactElement {
  const translate = useTranslate();
  const { isDarkMode, router } = useRgxBase({ enableDarkMode });
  const resolvedTheme = mergeTheme<ICardTheme>(cardTheme, theme);
  const isAnchor = !!href;
  const isInteractive = button || isAnchor;

  const hasBorder = (): boolean => {
    if (size === "blank" && !borders) return false;
    return borders ?? (!color || color === "default" || color === "light");
  };
  const showDivider = divider && hasBorder();

  const surface =
    size === "blank"
      ? CARD_COLOR_CLASSES["transparent"]
      : color
        ? CARD_COLOR_CLASSES[color]
        : "border-gray-100 bg-white dark:border-gray-700 dark:bg-white/[0.03]";
  const shadow = size === "blank" ? "none" : boxShadow;
  const border = hasBorder() ? "border" : "";
  const pos = imagePosition;
  const layout =
    image && (pos === "left" || pos === "right")
      ? "flex flex-row items-stretch"
      : "flex flex-col";
  const interaction = disabled
    ? "cursor-not-allowed opacity-50"
    : isInteractive
      ? "cursor-pointer transition hover:shadow-theme-sm"
      : "";
  const darkClass = isDarkMode ? ReactEngineKeys.DARK_PALETTE_CLASS : "";
  const elementClass =
    `dcf-card overflow-hidden rounded-lg ${border} ${surface} ${resolvedTheme.shadow[shadow]} ${layout} ${interaction} ${darkClass} ${className}`.trim();

  const contentClasses =
    image && (pos === "left" || pos === "right") ? "flex flex-col flex-1" : "";
  const titleClasses =
    size === "blank" || !color || color === "light"
      ? "mb-2 text-2xl font-bold tracking-tight text-gray-900 dark:text-white"
      : "mb-2 text-2xl font-bold tracking-tight text-white dark:text-white";
  const descriptionClasses =
    size === "blank" || !color || color === "light"
      ? "mb-3 font-normal text-gray-500 dark:text-gray-400"
      : "mb-3 font-normal text-white/80";
  const dividerClasses =
    !color || color === "default" || color === "transparent"
      ? "border-gray-100 dark:border-gray-700"
      : color === "light"
        ? "border-gray-200 dark:border-gray-700"
        : CARD_BORDER_SHADES[color];

  const handleClick = (event: React.MouseEvent<HTMLElement>): void => {
    if (disabled) {
      event.preventDefault();
      return;
    }
    if (href && !target && isInternalHref(href)) {
      event.preventDefault();
      void router.navigate(href, undefined, {
        state: { navigationDirection: routerDirection },
      });
    }
    onClick?.(event);
  };

  const renderImage = (position: "top" | "bottom" | "left" | "right") => {
    if (!image || imagePosition !== position) return null;
    const safeSrc = safeImageSrc(image);
    if (!safeSrc) return null;
    const imageClasses =
      position === "left" || position === "right"
        ? resolvedTheme.imageSide
        : resolvedTheme.imageFull;
    return <img src={safeSrc} alt={imageAlt} className={imageClasses} />;
  };

  const content = (
    <>
      {renderImage("top")}
      {renderImage("left")}
      <div className={contentClasses}>
        {title ? (
          <div
            className={
              resolvedTheme.titleWrap +
              (showDivider
                ? " " + resolvedTheme.titleDivider + " " + dividerClasses
                : "")
            }
          >
            <h3 className={titleClasses}>
              {translatable ? translate(title) : title}
            </h3>
            {description ? (
              <p className={descriptionClasses}>{description}</p>
            ) : null}
          </div>
        ) : null}
        <div className={resolvedTheme.bodyWrap(size)}>
          <div className={resolvedTheme.bodyContent}>{children}</div>
        </div>
      </div>
      {renderImage("right")}
      {renderImage("bottom")}
    </>
  );

  if (isAnchor) {
    const safeTarget = disabled ? undefined : safeHref(href) ?? undefined;
    return (
      <a
        className={elementClass}
        href={safeTarget}
        target={target}
        rel={resolveRel(rel, target)}
        download={download}
        aria-disabled={disabled ? "true" : undefined}
        tabIndex={disabled ? -1 : undefined}
        ref={ref as React.Ref<HTMLAnchorElement>}
        onClick={handleClick}
      >
        {content}
      </a>
    );
  }

  if (button) {
    return (
      <button
        className={elementClass}
        type={type}
        disabled={disabled}
        aria-disabled={disabled ? "true" : undefined}
        ref={ref as React.Ref<HTMLButtonElement>}
        onClick={handleClick}
      >
        {content}
      </button>
    );
  }

  return (
    <div
      className={elementClass}
      ref={ref as React.Ref<HTMLDivElement>}
    >
      {content}
    </div>
  );
}
