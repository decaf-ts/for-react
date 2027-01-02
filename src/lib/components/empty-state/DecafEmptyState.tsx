/**
 * @module lib/components/empty-state
 * @description Card-backed empty-state component with a refresh spinner.
 * @summary Exposes {@link DecafEmptyState}, which composes {@link DecafCard},
 * {@link DecafCardTitle}, {@link DecafCardSubtitle}, {@link DecafIcon}, {@link DecafButton} and
 * {@link DecafSkeleton} into an empty-state feedback block with a persistent status region.
 */
import React from "react";
import { OperationKeys, type CrudOperations } from "@decaf-ts/db-decorators";
import { useRgxBase } from "../../hooks/useRgxBase.js";
import { useTranslate } from "../../services/RgxContext.js";
import { safeHref, sanitizeHtmlContent } from "../../pipes/safe-html.js";
import { escapeHtml, mergeTheme, type ThemeOverride } from "../../utils/helpers.js";
import type { ElementColor, ElementFill } from "../../shared/types.js";
import type { ButtonSize } from "../button/theme.js";
import { DecafButton } from "../button/DecafButton.js";
import { DecafCard } from "../card/DecafCard.js";
import { DecafCardSubtitle } from "../card/DecafCardSubtitle.js";
import { DecafCardTitle } from "../card/DecafCardTitle.js";
import { DecafIcon } from "../icon/DecafIcon.js";
import { DecafSkeleton } from "../skeleton/DecafSkeleton.js";
import type { IEmptyStateTheme } from "./theme.js";
import { emptyStateTheme } from "./theme.js";

/**
 * @description Public props accepted by {@link DecafEmptyState}.
 * @summary Keeps the for-angular empty-state input names, defaults and unions; `buttonEvent`
 * becomes the `onButton` callback and the React 19 `ref` prop attaches to the always-mounted
 * status wrapper.
 * @memberOf module:for-react
 */
export interface DecafEmptyStateProps {
  /** @description Consumer theme override merged one level deep over {@link emptyStateTheme}. */
  theme?: ThemeOverride<IEmptyStateTheme>;
  /** @description Additional classes appended to the empty-state card. */
  className?: string;
  /** @description Card title; translated by default when `translatable` is true. */
  title?: string;
  /** @description Card subtitle; translated with `{0}` interpolation and sanitized HTML. */
  subtitle?: string;
  /** @description Tabler icon name rendered above the title; default `folder-open`. */
  icon?: string;
  /** @description Whether the icon block renders; default `true`. */
  showIcon?: boolean;
  /** @description Action button label; its presence alone shows the button. */
  buttonText?: string;
  /** @description Optional `dcf-color-*` token appended to the title classes. */
  titleColor?: ElementColor | string;
  /** @description Optional `dcf-color-*` token appended to the subtitle classes. */
  subtitleColor?: ElementColor | string;
  /** @description Icon size preset; default `large`. */
  iconSize?: "large" | "small";
  /** @description Icon color token; default `medium`. */
  iconColor?: ElementColor | string;
  /** @description Action target: a string route (passes `safeHref`) or a callback function. */
  buttonLink?: string | (() => void);
  /** @description Button fill treatment; default `solid`. */
  fill?: ElementFill;
  /** @description Button color token; default `primary`. */
  color?: ElementColor;
  /** @description Button size preset; default `default`. */
  size?: ButtonSize;
  /** @description Value interpolated into the translated subtitle as `{0}`. */
  searchValue?: string;
  /** @description Shows the skeleton instead of the card while `true`; default `false`. */
  refreshing?: boolean;
  /** @description Whether title, subtitle and button text are dictionary keys; default `true`. */
  translatable?: boolean;
  /** @description Whether the card follows the active dark palette; default `true`. */
  enableDarkMode?: boolean;
  /** @description Optional model bound by the engine; enables the create-route action. */
  model?: unknown;
  /** @description Route segment used for the create-route action. */
  route?: string;
  /** @description Granted CRUD operations; default `[OperationKeys.READ]`. */
  operations?: CrudOperations[];
  /** @description Engine identity of the component; default `EmptyStateComponent`. */
  name?: string;
  /** @description Optional locale identifier. */
  locale?: string;
  /** @description Optional generated unique id. */
  uid?: string;
  /** @description React 19 ref attached to the always-mounted status wrapper. */
  ref?: React.Ref<Element>;
  /** @description Emits once on every action-button click path. */
  onButton?: () => void;
}

/**
 * @description Card-backed empty-state block.
 * @summary Keeps a `role="status"` region mounted above the card, renders a {@link DecafSkeleton}
 * only while `refreshing` and otherwise renders a {@link DecafCard} with the
 * ordered icon, title, translated subtitle and optional action button. The subtitle interpolates
 * the HTML-escaped `searchValue` into `{0}` and binds the result through `sanitizeHtmlContent`.
 * Action clicks route string `buttonLink` targets through `useRgxBase().router` after
 * `safeHref`, invoke function links and navigate to `/<route>/create` when `model` and `route`
 * are set.
 * @param {DecafEmptyStateProps} props - Empty-state content, styling, permission, theme and event props.
 * @returns {React.ReactElement} The status region and, while not refreshing, the empty-state card.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafEmptyState
 *   title="No invoices"
 *   subtitle="Nothing for {0}"
 *   searchValue="abc"
 *   buttonText="Create invoice"
 *   buttonLink="/invoices/create"
 * />
 * ```
 */
export function DecafEmptyState({
  theme,
  className = "",
  title = "",
  subtitle = "",
  icon = "folder-open",
  showIcon = true,
  buttonText = "",
  titleColor = "",
  subtitleColor = "",
  iconSize = "large",
  iconColor = "medium",
  buttonLink,
  fill = "solid",
  color = "primary",
  size = "default",
  searchValue = "",
  refreshing = false,
  translatable = true,
  enableDarkMode = true,
  model,
  route = "",
  operations = [OperationKeys.READ],
  name = "EmptyStateComponent",
  locale,
  ref,
  onButton,
}: DecafEmptyStateProps): React.ReactElement {
  const translate = useTranslate();
  const { router, isAllowed } = useRgxBase({
    name,
    locale,
    enableDarkMode,
    operations,
    route,
  });
  const resolvedTheme = mergeTheme<IEmptyStateTheme>(
    emptyStateTheme,
    theme
  );

  const loadingKey = "component.loading.loading";
  const translatedLabel = translate(loadingKey);
  const loadingLabel =
    translatedLabel && translatedLabel.trim() && translatedLabel !== loadingKey
      ? translatedLabel
      : "Loading";

  const showActionButton =
    !!buttonText ||
    !!buttonLink ||
    !!(model && route && isAllowed(OperationKeys.CREATE, operations));

  const handleButtonClick = (): void => {
    const link = buttonLink;
    if (typeof link === "string" && link) {
      const href = safeHref(link);
      if (href) void router.navigate(href);
    } else if (typeof link === "function") {
      link();
    } else if (model && route) {
      void router.navigate(`/${route}/create`);
    }
    onButton?.();
  };

  const cardClassName = `${className} dcf-empty-state text-center`.trim();
  const resolvedSubtitle = subtitle
    ? translatable
      ? translate(subtitle, { "0": escapeHtml(searchValue) })
      : subtitle
    : "";
  const showSubtitle = resolvedSubtitle.trim().length > 0;

  return (
    <>
      <div
        className={resolvedTheme.spinnerContainer}
        role="status"
        aria-busy={refreshing}
        aria-label={loadingLabel}
        ref={ref as React.Ref<HTMLDivElement>}
      >
        {refreshing ? (
          <DecafSkeleton
            className="w-full max-w-xs"
            lines={2}
            aria-hidden="true"
          />
        ) : null}
      </div>
      {refreshing ? null : (
        <DecafCard
          title=""
          description=""
          className={cardClassName}
          enableDarkMode={enableDarkMode}
        >
          {showIcon && icon ? (
            <DecafIcon
              name={icon}
              size={iconSize}
              color={iconColor}
              ariaLabel=""
              className="mb-4 opacity-75"
            />
          ) : null}
          {title ? (
            <DecafCardTitle
              className={titleColor ? ` dcf-color-${titleColor}` : ""}
            >
              {translatable ? translate(title) : title}
            </DecafCardTitle>
          ) : null}
          {showSubtitle ? (
            <DecafCardSubtitle
              className={subtitleColor ? `dcf-color-${subtitleColor}` : ""}
            >
              {translatable ? (
                <span
                  dangerouslySetInnerHTML={{
                    __html: sanitizeHtmlContent(resolvedSubtitle),
                  }}
                />
              ) : (
                resolvedSubtitle
              )}
            </DecafCardSubtitle>
          ) : null}
          {showActionButton ? (
            <div className="dcf-empty-state-action">
              <DecafButton
                type="button"
                fill={fill}
                color={color}
                size={size}
                className={resolvedTheme.actionButton[size]}
                onClick={handleButtonClick}
              >
                {buttonText
                  ? translatable
                    ? translate(buttonText)
                    : buttonText
                  : translate("component.empty_state.button_create")}
              </DecafButton>
            </div>
          ) : null}
        </DecafCard>
      )}
    </>
  );
}
