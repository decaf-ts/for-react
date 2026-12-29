/**
 * @module lib/components/card/DecafCardTitle
 * @description Title line companion of the card surface.
 * @summary Exposes {@link DecafCardTitle}, an ARIA heading whose level defaults to 1 and whose
 * `content` can be translated through the active language.
 */
import React from "react";
import { useTranslate } from "../../services/RgxContext.js";
import { mergeTheme, type ThemeOverride } from "../../utils/helpers.js";
import type { ICardTitleTheme } from "./theme.js";
import { cardTitleTheme } from "./theme.js";

/**
 * @description Public props accepted by {@link DecafCardTitle}.
 * @summary Keeps the for-angular companion input names; projected content becomes `children`.
 * @memberOf module:for-react
 */
export interface DecafCardTitleProps {
  /** @description Consumer theme override merged one level deep over {@link cardTitleTheme}. */
  theme?: ThemeOverride<ICardTitleTheme>;
  /** @description Additional classes appended to the title. */
  className?: string;
  /** @description ARIA heading level applied to the title; default `'1'`. */
  ariaLevel?: string;
  /** @description Projected title text rendered inside the card heading. */
  content?: string;
  /** @description Whether `content` is a dictionary key to translate; default `false`. */
  translatable?: boolean;
  /** @description Optional locale identifier. */
  locale?: string;
  /** @description Optional generated unique id. */
  uid?: string;
  /** @description Additional content rendered after the heading text. */
  children?: React.ReactNode;
}

/**
 * @description Title line rendered inside the card body.
 * @summary Renders one `<div role="heading" aria-level={ariaLevel}>` carrying
 * `cardTitleTheme.base + className`, the translated `content` when `translatable` is true
 * (following language changes), the verbatim `content` when false, followed by its children.
 * @param {DecafCardTitleProps} props - Theme, class, heading and content props.
 * @returns {React.ReactElement} The rendered title heading.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafCardTitle ariaLevel="2" content="Weekly report" />
 * ```
 */
export function DecafCardTitle({
  theme,
  className = "",
  ariaLevel = "1",
  content,
  translatable = false,
  children,
}: DecafCardTitleProps): React.ReactElement {
  const translate = useTranslate();
  const resolvedTheme = mergeTheme<ICardTitleTheme>(cardTitleTheme, theme);
  const level = Number(ariaLevel);
  return (
    <div
      role="heading"
      aria-level={Number.isNaN(level) ? undefined : level}
      className={resolvedTheme.base + className}
    >
      {content ? (translatable ? translate(content) : content) : null}
      {children}
    </div>
  );
}
