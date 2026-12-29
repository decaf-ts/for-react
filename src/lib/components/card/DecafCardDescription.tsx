/**
 * @module lib/components/card/DecafCardDescription
 * @description Description paragraph companion of the card surface.
 * @summary Exposes {@link DecafCardDescription}, a muted body-text paragraph that renders
 * sanitized HTML content lines or the projected children.
 */
import React from "react";
import { useTranslate } from "../../services/RgxContext.js";
import { sanitizeHtmlContent } from "../../pipes/safe-html.js";
import { mergeTheme, type ThemeOverride } from "../../utils/helpers.js";
import type { ICardDescriptionTheme } from "./theme.js";
import { cardDescriptionTheme } from "./theme.js";

/**
 * @description Public props accepted by {@link DecafCardDescription}.
 * @summary Keeps the for-angular companion input names; projected content becomes `children`.
 * @memberOf module:for-react
 */
export interface DecafCardDescriptionProps {
  /** @description Consumer theme override merged one level deep over {@link cardDescriptionTheme}. */
  theme?: ThemeOverride<ICardDescriptionTheme>;
  /** @description Additional classes appended to the description. */
  className?: string;
  /** @description Description text as an input, one block line per item. */
  content?: string | readonly string[];
  /** @description Whether every `content` item is a dictionary key to translate; default `false`. */
  translatable?: boolean;
  /** @description Optional locale identifier. */
  locale?: string;
  /** @description Optional generated unique id. */
  uid?: string;
  /** @description Projected content rendered when `content` has no non-empty item. */
  children?: React.ReactNode;
}

/**
 * @description Description paragraph rendered inside the card body.
 * @summary When `content` has non-empty items, renders one `<p>` carrying
 * `cardDescriptionTheme.base + className` with one `<span class="block">` per item whose HTML is
 * `sanitizeHtmlContent(translatable ? translate(item) : item)` in order, skipping blank items.
 * Otherwise renders `<p>` with its children.
 * @param {DecafCardDescriptionProps} props - Theme, class, content and translation props.
 * @returns {React.ReactElement} The rendered description paragraph.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafCardDescription content={["First line", "Second <b>line</b>"]} />
 * ```
 */
export function DecafCardDescription({
  theme,
  className = "",
  content = "",
  translatable = false,
  children,
}: DecafCardDescriptionProps): React.ReactElement {
  const translate = useTranslate();
  const resolvedTheme = mergeTheme<ICardDescriptionTheme>(
    cardDescriptionTheme,
    theme
  );
  const items = typeof content === "string" ? [content] : content;
  const lines = items.filter((line) => !!line?.trim());
  const classes = resolvedTheme.base + className;
  return lines.length ? (
    <p className={classes}>
      {lines.map((line, index) => (
        <span
          key={index}
          className="block"
          dangerouslySetInnerHTML={{
            __html: sanitizeHtmlContent(
              translatable ? translate(line) : line
            ),
          }}
        />
      ))}
    </p>
  ) : (
    <p className={classes}>{children}</p>
  );
}
