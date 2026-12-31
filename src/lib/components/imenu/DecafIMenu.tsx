/**
 * @module lib/components/imenu/DecafIMenu
 * @description Ionic-native variant of the navigation menu component.
 * @summary Reuses {@link useDecafMenuController} and wraps the sidebar panel in an `IonMenu`, so
 * the menu keeps the full feature set (route-driven tree, dropdowns, rail collapsing, keyboard
 * navigation) while gaining Ionic native menu capabilities: swipe gestures, overlay/reveal/push
 * transitions, side placement, split-pane integration and `menuController` control. The variant
 * adds the ion-menu shell props, the opt-in auto-close on leaf navigation, the desktop
 * collapse-button position, the two-state `hoverable: false` mode and the horizontal `borders`
 * selection.
 */
import React, { useCallback, useEffect, useRef } from "react";
import { IonMenu, menuController } from "@ionic/react";
import { useTranslate } from "../../services/RgxContext.js";
import { mergeTheme, type ThemeOverride } from "../../utils/helpers.js";
import { DecafIcon } from "../icon/DecafIcon.js";
import { DecafMenuList } from "../menu/DecafMenuList.js";
import {
  useDecafMenuController,
  type DecafMenuControllerApi,
  type IDecafMenuControllerOptions,
} from "../menu/DecafMenu.js";
import type { IMenuTheme } from "../menu/theme.js";
import { menuTheme } from "../menu/theme.js";
import {
  IMENU_HOVER_CLOSE_DELAY,
  IMENU_HOVER_OPEN_DELAY,
  type CollapseButtonPosition,
  type MenuBorders,
} from "./theme.js";

/**
 * @description Public props accepted by {@link DecafIMenu}.
 * @summary Extends the shared menu controller options with the Ionic shell props, the
 * auto-close flag, the collapse-button position, the hoverable switch and the horizontal
 * border selection.
 * @interface DecafIMenuProps
 * @memberOf module:for-react
 */
export interface DecafIMenuProps
  extends Omit<
    IDecafMenuControllerOptions,
    "toggleExpandedHandler" | "afterLeafClick" | "afterNavigationEnd"
  > {
  /** @description Identifier of the main content element the menu targets. */
  contentId: string;
  /** @description Explicit ion-menu identifier for the menu controller; defaults to the instance id. */
  menuId?: string;
  /** @description Native ion-menu transition type; default `'overlay'`. */
  type?: "overlay" | "reveal" | "push";
  /** @description Native ion-menu side placement; default `'start'`. */
  side?: "start" | "end";
  /** @description Whether the native swipe gesture can open and close the menu; default `true`. */
  swipeGesture?: boolean;
  /** @description Whether the ion-menu is disabled; default `false`. */
  disabled?: boolean;
  /** @description Whether leaf navigation closes the below-breakpoint drawer; default `true`. */
  autoCloseOnNavigate?: boolean;
  /** @description Placement of the desktop collapse button; default `'inline'`. */
  collapseButtonPosition?: CollapseButtonPosition;
  /** @description Whether hovering or focusing the collapsed rail expands the menu; default `true`. */
  hoverable?: boolean;
  /** @description Horizontal separator lines rendered by the menu; default `'all'`. */
  borders?: MenuBorders;
  /** @description Renders the sidebar with a frosted-glass background; default `false`. */
  glassEffect?: boolean;
  /** @description Header row content rendered before the collapse control. */
  header?: React.ReactNode;
  /** @description Content rendered above the item list inside the nav. */
  top?: React.ReactNode;
  /** @description Content replacing the item list inside the nav. */
  main?: React.ReactNode;
  /** @description Content replacing fallback footer items in the sticky footer area. */
  footer?: React.ReactNode;
  /** @description Optional locale identifier. */
  locale?: string;
}

/** @description Props read by the debounced hover/focus handlers and Ionic callbacks. */
interface IIMenuBehaviorProps {
  autoCloseOnNavigate: boolean;
  hoverable: boolean;
  menuId: string;
  contentId: string;
  uid: string;
}

/**
 * @description Ionic navigation menu variant registered as `ngx-decaf-imenu`.
 * @summary Renders the shared sidebar panel inside an `IonMenu` bound to `contentId`, `menuId`,
 * `type`, `side`, `swipeGesture` and `disabled`. At or above the breakpoint the desktop pane
 * opens in place and leaf clicks never close it; below the breakpoint the menu is a drawer
 * controlled through Ionic's `menuController` (toggle via the header button, close on leaf click
 * and completed navigation when `autoCloseOnNavigate` is enabled). Hovering and keyboard focus
 * debounce-expand the collapsed rail and collapse it when focus or the pointer leaves.
 * @param {DecafIMenuProps} props - Menu configuration, Ionic shell props and content places.
 * @returns {React.ReactElement} The rendered Ionic menu.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafIMenu contentId="main-content" type="overlay" collapsed={false} items={items} />
 * ```
 */
export function DecafIMenu({
  theme,
  className = "",
  uid = "",
  routes = [],
  items,
  filterHandler,
  buildHandler,
  refreshHandler,
  collapsible = true,
  fixedOnly = false,
  breakpoint = 1200,
  collapsed: collapsedProp,
  fixed: fixedProp,
  refreshing: refreshingProp,
  hoverable = true,
  menuId: menuIdProp = "",
  onCollapsedChange,
  onFixedChange,
  onRefreshingChange,
  onNavigate,
  contentId,
  type = "overlay",
  side = "start",
  swipeGesture = true,
  disabled = false,
  autoCloseOnNavigate = true,
  collapseButtonPosition = "inline",
  borders = "all",
  glassEffect = false,
  header,
  top,
  main,
  footer,
}: DecafIMenuProps): React.ReactElement {
  const translate = useTranslate();
  const apiRef = useRef<DecafMenuControllerApi | null>(null);
  const propsRef = useRef<IIMenuBehaviorProps>({
    autoCloseOnNavigate,
    hoverable,
    menuId: menuIdProp,
    contentId,
    uid,
  });
  propsRef.current = {
    autoCloseOnNavigate,
    hoverable,
    menuId: menuIdProp,
    contentId,
    uid,
  };
  const menuElementRef = useRef<
    (HTMLElement & { open?: (animated?: boolean) => Promise<boolean> }) | null
  >(null);
  const panelRef = useRef<HTMLElement | null>(null);
  const destroyedRef = useRef(false);
  const hoverOpenTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined
  );
  const hoverCloseTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined
  );
  const pointerInteractingRef = useRef(false);
  const pointerCleanupRef = useRef<(() => void) | undefined>(undefined);

  const resolvedTheme = mergeTheme<IMenuTheme>(menuTheme, theme as ThemeOverride<IMenuTheme> | undefined);
  const resolvedBorders = (() => {
    if (borders === "all" && collapseButtonPosition === "inline") {
      return { top: false, bottom: true };
    }
    return {
      top: borders === "top" || borders === "all",
      bottom: borders === "bottom" || borders === "all",
    };
  })();

  const clearPointerInteraction = useCallback((): void => {
    pointerInteractingRef.current = false;
    pointerCleanupRef.current?.();
    pointerCleanupRef.current = undefined;
  }, []);

  const handleCollapseToggle = useCallback((): void => {
    const api = apiRef.current;
    if (!api) return;
    const props = propsRef.current;
    clearPointerInteraction();
    const id = props.menuId || api.instanceId;
    if (!api.matchingValue()) {
      void menuController.toggle(id);
      return;
    }
    api.toggleCollapseBase();
    // Without hover there is no open-unpinned step: go straight on to pinned.
    if (!props.hoverable && !api.collapsedValue() && !api.fixedValue()) {
      api.toggleCollapseBase();
    }
  }, [clearPointerInteraction]);

  const handleHeaderToggle = useCallback((): void => {
    const api = apiRef.current;
    if (!api) return;
    const props = propsRef.current;
    const id = props.menuId || api.instanceId;
    if (!api.matchingValue()) {
      void menuController.toggle(id);
      return;
    }
    if (!props.hoverable) {
      handleCollapseToggle();
      return;
    }
    api.toggleExpandedBase();
  }, [handleCollapseToggle]);

  const handleLeafClick = useCallback((): void => {
    clearPointerInteraction();
    const api = apiRef.current;
    if (!api) return;
    const props = propsRef.current;
    if (!api.matchingValue() && props.autoCloseOnNavigate) {
      void menuController.close(props.menuId || api.instanceId);
    }
  }, [clearPointerInteraction]);

  const handleNavigationEnd = useCallback((): void => {
    const api = apiRef.current;
    if (!api) return;
    const props = propsRef.current;
    if (!api.matchingValue() && props.autoCloseOnNavigate) {
      void menuController.close(props.menuId || api.instanceId);
    }
  }, []);

  const controller = useDecafMenuController({
    theme,
    className,
    uid,
    routes,
    items,
    filterHandler,
    buildHandler,
    refreshHandler,
    collapsible,
    fixedOnly,
    breakpoint,
    collapsed: collapsedProp,
    fixed: fixedProp,
    refreshing: refreshingProp,
    hoverable,
    menuId: menuIdProp,
    onCollapsedChange,
    onFixedChange,
    onRefreshingChange,
    onNavigate,
    toggleExpandedHandler: handleHeaderToggle,
    afterLeafClick: handleLeafClick,
    afterNavigationEnd: handleNavigationEnd,
  });
  apiRef.current = controller;

  const {
    collapsed,
    fixed,
    isMatchingBreakpoint,
    mainItems,
    footerItems,
    panelClasses,
    bodyRef,
    navRef,
    handleKeyDown,
  } = controller;

  // Mount/unmount guards for the hover timers and pointer listeners.
  useEffect(() => {
    destroyedRef.current = false;
    return () => {
      destroyedRef.current = true;
      clearTimeout(hoverOpenTimerRef.current);
      clearTimeout(hoverCloseTimerRef.current);
      clearPointerInteraction();
    };
  }, [clearPointerInteraction]);

  // Mobile drawer backdrop: Ionic's shadow backdrop retargets clicks to the host and
  // ignores taps while the drawer transition is still running, so listen at the document
  // in the capture phase over the composed path and close the drawer explicitly.
  useEffect(() => {
    const handleBackdropClick = (event: MouseEvent): void => {
      const path = event.composedPath();
      const isBackdrop = path.some(
        (node) =>
          node instanceof HTMLElement &&
          node.tagName === "ION-BACKDROP" &&
          node.classList.contains("menu-backdrop")
      );
      if (!isBackdrop) return;
      const api = apiRef.current;
      if (!api || api.matchingValue()) return;
      void menuController.close(propsRef.current.menuId || api.instanceId);
    };
    document.addEventListener("click", handleBackdropClick, true);
    return () => document.removeEventListener("click", handleBackdropClick, true);
  }, []);

  // Desktop pane mode: open in place at/above the breakpoint, close below it.
  useEffect(() => {
    const id = propsRef.current.menuId || controller.instanceId;
    if (isMatchingBreakpoint) {
      const element = menuElementRef.current;
      if (element && typeof element.open === "function") {
        // In-place open (animate=false): a desktop pane must never slide from the closed park.
        void element.open(false);
      } else {
        void menuController.open(id);
      }
    } else {
      void menuController.close(id);
    }
  }, [isMatchingBreakpoint, controller.instanceId]);

  const focusHoldsPanel = (): boolean => {
    const panel = panelRef.current;
    const active =
      typeof document !== "undefined" ? document.activeElement : null;
    if (!panel || !active || active === panel) return false;
    if (!panel.contains(active)) return false;
    try {
      return active.matches(":focus-visible");
    } catch {
      return false;
    }
  };

  const scheduleHoverClose = (): void => {
    clearTimeout(hoverCloseTimerRef.current);
    hoverCloseTimerRef.current = setTimeout(() => {
      const api = apiRef.current;
      if (destroyedRef.current || !api || api.fixedValue()) return;
      if (focusHoldsPanel()) return;
      api.setCollapsed(true);
    }, IMENU_HOVER_CLOSE_DELAY);
  };

  const handlePanelMouseEnter = (): void => {
    clearTimeout(hoverCloseTimerRef.current);
    const api = apiRef.current;
    if (
      !api ||
      !propsRef.current.hoverable ||
      !api.matchingValue() ||
      api.fixedValue() ||
      !api.collapsedValue()
    ) {
      return;
    }
    hoverOpenTimerRef.current = setTimeout(() => {
      const current = apiRef.current;
      if (
        !destroyedRef.current &&
        current &&
        !current.fixedValue() &&
        current.collapsedValue()
      ) {
        current.setCollapsed(false);
      }
    }, IMENU_HOVER_OPEN_DELAY);
  };

  const handlePanelMouseLeave = (relatedTarget: EventTarget | null): void => {
    clearTimeout(hoverOpenTimerRef.current);
    const api = apiRef.current;
    if (!api) return;
    if (!api.matchingValue() || api.fixedValue() || api.collapsedValue()) {
      return;
    }
    if (!relatedTarget) return;
    if (typeof window !== "undefined" && relatedTarget === (window as unknown as EventTarget)) {
      return;
    }
    scheduleHoverClose();
  };

  const handlePanelPointerDown = (): void => {
    pointerCleanupRef.current?.();
    pointerInteractingRef.current = true;
    if (typeof window === "undefined") return;
    const reset = (): void => {
      clearPointerInteraction();
    };
    window.addEventListener("pointerup", reset, { once: true });
    window.addEventListener("pointercancel", reset, { once: true });
    pointerCleanupRef.current = () => {
      window.removeEventListener("pointerup", reset);
      window.removeEventListener("pointercancel", reset);
    };
  };

  const handlePanelFocusIn = (): void => {
    clearTimeout(hoverCloseTimerRef.current);
    const api = apiRef.current;
    if (
      !api ||
      !propsRef.current.hoverable ||
      !api.matchingValue() ||
      api.fixedValue() ||
      !api.collapsedValue() ||
      pointerInteractingRef.current
    ) {
      return;
    }
    api.setCollapsed(false);
  };

  const handlePanelFocusOut = (event: React.FocusEvent<HTMLElement>): void => {
    const api = apiRef.current;
    if (!api) return;
    if (!api.matchingValue() || api.fixedValue() || api.collapsedValue()) {
      return;
    }
    const panel = panelRef.current;
    const relatedTarget = event.relatedTarget as Node | null;
    if (panel && relatedTarget && panel.contains(relatedTarget)) {
      return;
    }
    try {
      if (panel?.matches(":hover")) return;
    } catch {
      // Ignore selectors unsupported by the environment.
    }
    if (relatedTarget !== null) {
      api.setCollapsed(true);
      return;
    }
    const target = event.target as Node | null;
    setTimeout(() => {
      const current = apiRef.current;
      if (destroyedRef.current || !current || current.fixedValue() || current.collapsedValue()) {
        return;
      }
      if (target?.isConnected) {
        let hovered = false;
        try {
          hovered = !!panel?.matches(":hover");
        } catch {
          hovered = false;
        }
        if (
          (panel && panel.contains(document.activeElement)) ||
          hovered
        ) {
          return;
        }
        current.setCollapsed(true);
      } else {
        scheduleHoverClose();
      }
    }, 0);
  };

  const hasProjectedFooter =
    footer !== undefined && footer !== null && footer !== false;
  const hasProjectedMain =
    main !== undefined && main !== null && main !== false;
  const hasFooterContent = hasProjectedFooter || footerItems.length > 0;
  const itemsInsetClass = !collapsed || fixed ? resolvedTheme.itemsInset : "";
  const collapseLabel = translate(
    fixed ? "menu.collapse" : hoverable ? "menu.fixed" : "menu.expand"
  );
  const ionClasses = [
    "dcf-imenu",
    glassEffect ? "dcf-imenu-glass" : "",
    collapsible && !fixed ? "dcf-collapsable" : "",
    collapsed && !fixed ? "dcf-collapsed" : "",
    fixed ? "dcf-fixed" : "",
    !hoverable ? "dcf-imenu-no-hover" : "",
  ]
    .filter(Boolean)
    .join(" ");
  const panelWidthClass =
    collapsed && !fixed
      ? "w-[var(--dcf-sidebar-width)]"
      : "w-[var(--dcf-sidebar-width-expanded)]";
  const headerClass = [
    resolvedTheme.header,
    collapseButtonPosition === "inline" ? "dcf-menu-header-inline" : "",
    !resolvedBorders.top ? "dcf-imenu-no-top-border" : "",
  ]
    .filter(Boolean)
    .join(" ");
  const footerClass = [
    hasFooterContent ? resolvedTheme.footer : "",
    !resolvedBorders.bottom ? "dcf-imenu-no-bottom-border" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <IonMenu
      ref={menuElementRef as React.Ref<never>}
      menuId={controller.menuId}
      contentId={uid || contentId}
      type={type}
      side={side}
      swipeGesture={swipeGesture}
      disabled={disabled}
      className={ionClasses}
    >
      <div className="h-full">
        <aside
          ref={panelRef as React.RefObject<HTMLElement>}
          className={`${panelClasses} ${panelWidthClass}`.trim()}
          onMouseEnter={handlePanelMouseEnter}
          onMouseLeave={(event) => {
            const native = event.nativeEvent as MouseEvent | undefined;
            handlePanelMouseLeave(
              native && "relatedTarget" in native
                ? native.relatedTarget
                : event.relatedTarget
            );
          }}
          onPointerDown={handlePanelPointerDown}
          onFocus={handlePanelFocusIn}
          onBlur={handlePanelFocusOut}
        >
          <div className={headerClass}>
            <div
              className={`${resolvedTheme.headerBrand} ${
                !collapsed || fixed ? "justify-start" : ""
              }`.trim()}
            >
              {header}
            </div>
            {isMatchingBreakpoint && collapsible && !fixedOnly ? (
              <button
                type="button"
                className={resolvedTheme.collapseButton}
                aria-pressed={fixed}
                title={collapseLabel}
                aria-label={collapseLabel}
                onClick={handleCollapseToggle}
              >
                <DecafIcon
                  name="ti-layout-sidebar-left-collapse"
                  className={resolvedTheme.topIcon}
                  size="1em"
                />
                <span className={resolvedTheme.collapseLabel}>
                  {collapseLabel}
                </span>
              </button>
            ) : null}
          </div>

          <div
            ref={bodyRef}
            tabIndex={-1}
            className="flex-1 min-h-0 flex flex-col"
            onKeyDown={handleKeyDown}
          >
            <nav
              ref={navRef as React.RefObject<HTMLElement>}
              aria-label={translate("component.menu.main_navigation")}
              tabIndex={-1}
              className={resolvedTheme.nav}
            >
              <div data-menu-top className={resolvedTheme.top}>
                {top}
              </div>
              {hasProjectedMain ? (
                main
              ) : mainItems.length > 0 ? (
                <div
                  className={`dcf-menu-main-items ${itemsInsetClass}`.trim()}
                >
                  <DecafMenuList menu={controller} items={mainItems} depth={0} />
                </div>
              ) : null}
            </nav>

            <div className={footerClass} hidden={!hasFooterContent}>
              {hasProjectedFooter ? footer : null}
              {!hasProjectedFooter && footerItems.length > 0 ? (
                <div
                  className={`dcf-menu-footer-items ${itemsInsetClass}`.trim()}
                >
                  <DecafMenuList menu={controller} items={footerItems} depth={0} />
                </div>
              ) : null}
            </div>
          </div>
        </aside>
      </div>
    </IonMenu>
  );
}
