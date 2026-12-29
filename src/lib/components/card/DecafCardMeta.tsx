/**
 * @module lib/components/card/DecafCardMeta
 * @description Meta line companion of the card surface.
 * @summary Exposes {@link DecafCardMeta}, a compact text block rendered inside a card body.
 */
import React from "react";
import { mergeTheme, type ThemeOverride } from "../../utils/helpers.js";
import type { ICardMetaTheme } from "./theme.js";
import { cardMetaTheme } from "./theme.js";

/**
 * @description Public props accepted by {@link DecafCardMeta}.
 * @summary Keeps the for-angular companion input names; projected content becomes `children`.
 * @memberOf module:for-react
 */
export interface DecafCardMetaProps {
  /** @description Consumer theme override merged one level deep over {@link cardMetaTheme}. */
  theme?: ThemeOverride<ICardMetaTheme>;
  /** @description Additional classes appended to the meta text. */
  className?: string;
  /** @description Optional locale identifier. */
  locale?: string;
  /** @description Optional generated unique id. */
  uid?: string;
  /** @description Meta content. */
  children?: React.ReactNode;
}

/**
 * @description Heading line rendered inside the card body.
 * @summary Renders one `<span>` carrying `cardMetaTheme.base + className` and its children.
 * @param {DecafCardMetaProps} props - Theme, class and content props.
 * @returns {React.ReactElement} The rendered meta span.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafCardMeta>Task</DecafCardMeta>
 * ```
 */
export function DecafCardMeta({
  theme,
  className = "",
  children,
}: DecafCardMetaProps): React.ReactElement {
  const resolvedTheme = mergeTheme<ICardMetaTheme>(cardMetaTheme, theme);
  return <span className={resolvedTheme.base + className}>{children}</span>;
}
