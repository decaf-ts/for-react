/**
 * @module lib/link
 * @description Standalone link component.
 * @summary Exposes {@link DecafLink}, rendering either a native styled anchor (`text`),
 * a bare accessible anchor (`none`) or a `DecafButton` anchor (`button`).
 */
import React from "react";
import { useRgxBase } from "../hooks/useRgxBase.js";
import { ReactEngineKeys } from "../engine/constants.js";
import { mergeTheme, type ThemeOverride } from "../utils/helpers.js";
import { safeHref } from "../pipes/safe-html.js";
import { DecafButton } from "../components/button/DecafButton.js";
import type { ButtonSize } from "../components/button/theme.js";
import type { TextSize } from "../text/theme.js";
import type { ILinkTheme, LinkColor, LinkMode } from "./theme.js";
import { linkTheme } from "./theme.js";

/**
 * @description Public props accepted by {@link DecafLink}.
 * @summary Keeps the for-angular link input names, defaults and unions.
 * @memberOf module:for-react
 */
export interface DecafLinkProps {
  /** @description Semantic link color; defaults to `primary`. */
  color?: LinkColor;
  /** @description Text size preset; defaults to `none` (no size class). */
  size?: TextSize;
  /** @description Rendering mode; defaults to `text`. */
  mode?: LinkMode;
  /** @description Destination URL; passed through `safeHref` on both anchor modes. */
  href?: string;
  /** @description Anchor target; `_blank` adds `noopener noreferrer` to `rel`. */
  target?: string;
  /** @description Caller relationship tokens merged without duplicates. */
  rel?: string;
  /** @description Prevents navigation and applies disabled semantics; default `false`. */
  disabled?: boolean;
  /** @description Additional caller CSS classes. */
  className?: string;
  /** @description Optional locale identifier. */
  locale?: string;
  /** @description Optional generated unique id. */
  uid?: string;
  /** @description Consumer theme override merged one level deep over {@link linkTheme}. */
  theme?: ThemeOverride<ILinkTheme>;
  /** @description Link content. */
  children?: React.ReactNode;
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
 * @description Accessible link with text, bare and button modes.
 * @summary In `text` and `none` modes renders a native anchor with {@link linkTheme} classes; in
 * `button` mode delegates to {@link DecafButton}. Disabled links drop `href`, set
 * `aria-disabled="true"` and `tabindex="-1"` and prevent navigation and Enter activation.
 * @param {DecafLinkProps} props - Link destination, mode, styling and accessibility props.
 * @returns {React.ReactElement} The rendered anchor or button.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafLink href="/docs" mode="text" color="primary" size="medium">Docs</DecafLink>
 * ```
 */
export function DecafLink({
  color = "primary",
  size = "none",
  mode = "text",
  href,
  target,
  rel,
  disabled = false,
  className = "",
  theme,
  children,
}: DecafLinkProps): React.ReactElement {
  const { isDarkMode } = useRgxBase();
  const resolvedTheme = mergeTheme<ILinkTheme>(linkTheme, theme);
  const resolvedRel = resolveRel(rel, target);
  const buttonSize: ButtonSize =
    size === "small" || size === "large" ? size : "default";
  const darkClass = isDarkMode ? ReactEngineKeys.DARK_PALETTE_CLASS : "";

  if (mode === "button") {
    return (
      <DecafButton
        color={color}
        size={buttonSize}
        href={href}
        target={target}
        rel={resolvedRel}
        disabled={disabled}
        className={darkClass}
      >
        {children}
      </DecafButton>
    );
  }

  const state = disabled
    ? resolvedTheme.state.disabled
    : resolvedTheme.state.enabled;
  const elementClass = (
    mode === "text"
      ? [
          resolvedTheme.base,
          resolvedTheme.mode.text,
          resolvedTheme.color[color],
          resolvedTheme.size[size],
          state,
          darkClass,
          className,
        ]
      : [
          resolvedTheme.base,
          resolvedTheme.mode.none,
          state,
          darkClass,
          className,
        ]
  )
    .filter(Boolean)
    .join(" ")
    .trim();

  return (
    <a
      className={elementClass}
      href={disabled ? undefined : (safeHref(href) ?? undefined)}
      target={target}
      rel={resolvedRel}
      aria-disabled={disabled ? "true" : undefined}
      tabIndex={disabled ? -1 : undefined}
      onClick={(event) => {
        if (disabled) event.preventDefault();
      }}
      onKeyDown={(event) => {
        if (disabled && event.key === "Enter") event.preventDefault();
      }}
    >
      {children}
    </a>
  );
}
