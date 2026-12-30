/**
 * @module lib/components/structure/header/DecafHeader
 * @description Sticky application header component.
 * @summary Renders the built-in header order (menu toggle, back button, `start` content, page
 * title, `end` content and the right-side control group with search, theme toggle and language
 * toggle) without importing any Ionic element. The menu toggle delegates to
 * {@link RgxMenuService.toggle} and the back button supports a function link, a route string
 * and the browser history.
 */
import React from "react";
import { useRgxBase } from "../../../hooks/useRgxBase.js";
import { useRgxMenuService } from "../../../services/RgxContext.js";
import { mergeTheme, type ThemeOverride } from "../../../utils/helpers.js";
import { DecafButton } from "../../button/DecafButton.js";
import { DecafIcon } from "../../icon/DecafIcon.js";
import { DecafSearchbar } from "../../searchbar/DecafSearchbar.js";
import { DecafLangToggleButton } from "../../utils/lang-toggle/DecafLangToggleButton.js";
import { DecafThemeToggleButton } from "../../utils/theme-toggle/DecafThemeToggleButton.js";
import type { IHeaderTheme } from "./theme.js";
import { headerTheme } from "./theme.js";

/**
 * @description Public props accepted by {@link DecafHeader}.
 * @summary Keeps the for-angular input names, defaults and unions; projected Angular slots
 * become `start` and `end` React nodes and the built-in order follows door 9.
 * @interface DecafHeaderProps
 * @memberOf module:for-react
 */
export interface DecafHeaderProps {
  /** @description Consumer theme override merged one level deep over {@link headerTheme}. */
  theme?: ThemeOverride<IHeaderTheme>;
  /** @description Classes appended to the header root. */
  className?: string;
  /** @description Optional generated unique id applied to the header root. */
  uid?: string;
  /** @description Page title rendered in the `<h1>` between the `start` and `end` slots. */
  title?: string;
  /** @description Whether the menu toggle renders; default `true`. */
  showMenuButton?: boolean;
  /** @description Whether the back button renders; default `false`. */
  showBackButton?: boolean;
  /** @description Whether the theme toggle renders; default `true`. */
  showThemeButton?: boolean;
  /** @description Language toggle mode: `false` hides it, `'icon'` or `'full'` renders it; default `'icon'`. */
  showLangButton?: false | "icon" | "full";
  /** @description Whether the search box renders; default `true`. */
  showSearch?: boolean;
  /** @description Search box visibility breakpoint; default `'xl'`. */
  searchBreakpoint?: "always" | "lg" | "xl";
  /** @description Menu id passed to `RgxMenuService.toggle`; omitted toggles the sole menu. */
  menuId?: string;
  /** @description Back-navigation override: function invoked as-is, string navigated through the router, unset restores history back. */
  backButtonLink?: string | (() => void);
  /** @description Content rendered after the back button and before the title. */
  start?: React.ReactNode;
  /** @description Content rendered after the title and before the control group. */
  end?: React.ReactNode;
  /** @description Optional locale identifier. */
  locale?: string;
}

/**
 * @description Sticky application header registered as `ngx-decaf-header`.
 * @summary Renders the fixed DOM order menu toggle, back button, `start`, title `<h1>`, `end`
 * and controls (search bar with shortcut badge, theme toggle and language toggle). The menu
 * toggle calls `RgxMenuService.toggle(menuId)`; the back button invokes a function link,
 * navigates a string link through the shared router or restores the previous history entry.
 * Uses no Ionic element.
 * @param {DecafHeaderProps} props - Header configuration, content slots and callbacks.
 * @returns {React.ReactElement} The rendered header.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafHeader title="Dashboard" showBackButton backButtonLink="/home" />
 * ```
 */
export function DecafHeader({
  theme,
  className = "",
  uid = "",
  title,
  showMenuButton = true,
  showBackButton = false,
  showThemeButton = true,
  showLangButton = "icon",
  showSearch = true,
  searchBreakpoint = "xl",
  menuId,
  backButtonLink,
  start,
  end,
  locale,
}: DecafHeaderProps): React.ReactElement {
  const menuService = useRgxMenuService();
  const { router } = useRgxBase({ locale });
  const resolvedTheme = mergeTheme<IHeaderTheme>(headerTheme, theme);

  const searchClass = (() => {
    const width = "w-full xl:w-[430px]";
    switch (searchBreakpoint) {
      case "always":
        return `dcf-header-search block ${width}`;
      case "lg":
        return `dcf-header-search hidden lg:block ${width}`;
      default:
        return `dcf-header-search hidden xl:block ${width}`;
    }
  })();

  const handleMenuToggle = (): void => {
    menuService.toggle(menuId);
  };

  const handleNavigationBack = (): void => {
    if (typeof backButtonLink === "function") {
      backButtonLink();
      return;
    }
    if (typeof backButtonLink === "string") {
      void router.navigate(backButtonLink);
      return;
    }
    router.backToLastPage();
  };

  const iconButtonClasses =
    "text-gray-500 hover:bg-gray-100 hover:text-gray-700 dark:text-gray-400 dark:hover:bg-white/[0.03] dark:hover:text-gray-300";

  return (
    <header
      id={uid || undefined}
      className={`${resolvedTheme.header} ngx-decaf-header ${className}`.trim()}
    >
      {showMenuButton ? (
        <DecafButton
          className={`${resolvedTheme.menuToggle} ${iconButtonClasses}`.trim()}
          fill="clear"
          shape="round"
          ariaLabel="menu.collapse"
          onClick={handleMenuToggle}
        >
          <DecafIcon name="menu-deep" />
        </DecafButton>
      ) : null}
      {showBackButton ? (
        <DecafButton
          className={`${resolvedTheme.backButton} ${iconButtonClasses}`.trim()}
          fill="clear"
          shape="round"
          ariaLabel="component.crud_form.back"
          onClick={handleNavigationBack}
        >
          <DecafIcon name="chevron-left" />
        </DecafButton>
      ) : null}
      {start}
      {title ? <h1 className={resolvedTheme.title}>{title}</h1> : null}
      {end}
      <div className={resolvedTheme.controls}>
        {showSearch ? (
          <DecafSearchbar className={searchClass} showShortcutBadge />
        ) : null}
        {showThemeButton ? (
          <DecafThemeToggleButton className={resolvedTheme.themeToggle} />
        ) : null}
        {showLangButton ? (
          <DecafLangToggleButton
            className={resolvedTheme.themeToggle}
            mode={showLangButton === "full" ? "full" : "icon"}
          />
        ) : null}
      </div>
    </header>
  );
}
