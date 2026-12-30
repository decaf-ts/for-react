/**
 * @module lib/components/menu/DecafMenu
 * @description Route-driven navigation menu component.
 * @summary Renders hierarchical navigation menus derived from route tables, supporting
 * collapsible separators, dropdowns, leaf links, active route highlighting, a collapsed
 * icon-only rail, segmented header/top/main/footer content places and ARIA keyboard
 * navigation. The shared {@link useDecafMenuController} hook powers both `DecafMenu` and the
 * Ionic-native `DecafIMenu` variant.
 */
import React, {
  useCallback,
  useContext,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { UNSAFE_LocationContext } from "react-router-dom";
import { getLogger } from "../../for-react-common.js";
import { useRgxMenuService, useTranslate } from "../../services/RgxContext.js";
import {
  mergeTheme,
  windowEventEmitter,
  type ThemeOverride,
} from "../../utils/helpers.js";
import { DecafIcon } from "../icon/DecafIcon.js";
import { DecafMenuList } from "./DecafMenuList.js";
import type { DecafMenuController } from "./DecafMenuList.js";
import {
  builMenu,
  filterRoutes,
  type IDcfMenuItem,
  type IDcfRouteOptions,
  type MenuBuildHandler,
  type MenuFilterHandler,
  type MenuRefreshHandler,
} from "./menu.builder.js";
import type { IMenuTheme } from "./theme.js";
import { menuTheme } from "./theme.js";

/** @description Lightweight location shape read from the React Router context. */
interface IRouterLocationLike {
  pathname: string;
  search?: string;
  hash?: string;
}

/**
 * @description Options consumed by {@link useDecafMenuController}.
 * @summary Shared by `DecafMenu` and `DecafIMenu`; the Ionic variant adds the
 * `hoverable` two-state mode and the drawer callbacks.
 * @interface IDecafMenuControllerOptions
 * @memberOf module:for-react
 */
export interface IDecafMenuControllerOptions {
  /** @description Consumer theme override merged one level deep over {@link menuTheme}. */
  theme?: ThemeOverride<IMenuTheme>;
  /** @description Additional CSS classes applied to the panel. */
  className?: string;
  /** @description Stable unique identifier for the component instance. */
  uid?: string;
  /** @description Explicit route table used to build items when `items` is unset. */
  routes?: IDcfRouteOptions[];
  /** @description Explicit items bypassing the route pipeline. */
  items?: IDcfMenuItem[];
  /** @description Optional route filter; no filter keeps every route. */
  filterHandler?: MenuFilterHandler;
  /** @description Optional custom menu build handler; defaults to `builMenu`. */
  buildHandler?: MenuBuildHandler;
  /** @description Optional refresh subscription handler. */
  refreshHandler?: MenuRefreshHandler;
  /** @description Whether the collapse control is available; default `true`. */
  collapsible?: boolean;
  /** @description Keeps the menu pinned open on matching viewports and hides the pin button. */
  fixedOnly?: boolean;
  /** @description Viewport width in pixels at which rail collapse mode becomes available; default `1200`. */
  breakpoint?: number;
  /** @description Controlled collapsed state; internal state is used when omitted. */
  collapsed?: boolean;
  /** @description Emits the new collapsed state. */
  onCollapsedChange?: (collapsed: boolean) => void;
  /** @description Controlled pinned state; internal state is used when omitted. */
  fixed?: boolean;
  /** @description Emits the new pinned state. */
  onFixedChange?: (fixed: boolean) => void;
  /** @description Controlled refreshing state; internal state is used when omitted. */
  refreshing?: boolean;
  /** @description Emits the new refreshing state. */
  onRefreshingChange?: (refreshing: boolean) => void;
  /** @description Whether hovering or focusing the collapsed rail expands the menu; default `true`. */
  hoverable?: boolean;
  /** @description Explicit menu id for Ionic drawer control; defaults to the instance id. */
  menuId?: string;
  /** @description Emits the activated leaf item. */
  onNavigate?: (item: IDcfMenuItem) => void;
  /** @description Overrides the header-toggle expand/collapse behavior (used by the Ionic variant). */
  toggleExpandedHandler?: () => void;
  /** @description Runs after a leaf item was activated (used by the Ionic variant to close drawers). */
  afterLeafClick?: (item: IDcfMenuItem) => void;
  /** @description Runs after a completed navigation away from the previous location. */
  afterNavigationEnd?: () => void;
}

/**
 * @description Full controller surface exposed by {@link useDecafMenuController}.
 * @summary Extends the list renderer contract with the state values, refs and handlers the
 * menu variants render.
 * @interface DecafMenuControllerApi
 * @memberOf module:for-react
 */
export interface DecafMenuControllerApi extends DecafMenuController {
  /** @description Composed root container classes. */
  elementClass: string;
  /** @description Composed sidebar panel classes (theme panel plus element classes). */
  panelClasses: string;
  /** @description Stable instance identifier. */
  instanceId: string;
  /** @description Effective menu id for Ionic drawer control. */
  menuId: string;
  /** @description Current menu item tree. */
  menuTree: IDcfMenuItem[];
  /** @description Main menu items after footer extraction. */
  mainItems: IDcfMenuItem[];
  /** @description Footer items extracted from the tree. */
  footerItems: IDcfMenuItem[];
  /** @description Available CRUD operations list placeholder (unused). */
  refreshing: boolean;
  /** @description Body element ref wrapping nav and footer. */
  bodyRef: React.MutableRefObject<HTMLDivElement | null>;
  /** @description Navigation element ref. */
  navRef: React.MutableRefObject<HTMLElement | null>;
  /** @description Re-runs the build pipeline and refreshes the tree. */
  refresh(): Promise<void>;
  /** @description Re-evaluates the active route against the current tree. */
  applyActiveRoute(): void;
  /** @description Expands/collapses the menu without touching the pinned state. */
  toggleExpanded: () => void;
  /** @description Runs the 3-state pin/collapse cycle. */
  toggleCollapse: () => void;
  /** @description Base expand/collapse behavior for the Ionic variant. */
  toggleExpandedBase: () => void;
  /** @description Base 3-state cycle behavior for the Ionic variant. */
  toggleCollapseBase: () => void;
  /** @description Writes the collapsed state. */
  setCollapsed(next: boolean): void;
  /** @description Writes the pinned state. */
  setFixed(next: boolean): void;
  /** @description Current collapsed value from the latest ref. */
  collapsedValue(): boolean;
  /** @description Current pinned value from the latest ref. */
  fixedValue(): boolean;
  /** @description Current breakpoint match from the latest ref. */
  matchingValue(): boolean;
  /** @description Handles ARIA disclosure keyboard navigation. */
  handleKeyDown(event: React.KeyboardEvent<HTMLElement>): void;
}

/** @description Splits a menu tree into main and footer items, lifting nested footer items. */
function splitMenuTree(tree: IDcfMenuItem[]): {
  main: IDcfMenuItem[];
  footer: IDcfMenuItem[];
} {
  const footer: IDcfMenuItem[] = [];
  const extract = (list: IDcfMenuItem[]): IDcfMenuItem[] => {
    const kept: IDcfMenuItem[] = [];
    for (const item of list) {
      if (item.footer) {
        footer.push(item);
        continue;
      }
      if (item.children && item.children.length > 0) {
        const nextChildren = extract(item.children);
        if (nextChildren.length === 0) {
          continue;
        }
        if (
          nextChildren.length === item.children.length &&
          nextChildren.every((child, idx) => child === item.children![idx])
        ) {
          kept.push(item);
        } else {
          kept.push({ ...item, children: nextChildren });
        }
      } else {
        kept.push(item);
      }
    }
    return kept;
  };
  return { main: extract(tree), footer };
}

let nextMenuInstance = 0;

/**
 * @description Shared menu state and pipeline hook.
 * @summary Owns the route-filter/build pipeline with sequence guards, explicit item handling,
 * media breakpoint tracking, collapse/pin state with persistence on explicit toggles, active
 * route tracking, menu-service registration, `SidebarToggle` events and ARIA keyboard
 * navigation. Safe to call during server rendering where `window` is absent.
 * @param {IDecafMenuControllerOptions} options - Menu configuration and callbacks.
 * @return {DecafMenuControllerApi} The menu controller surface.
 * @memberOf module:for-react
 */
export function useDecafMenuController(
  options: IDecafMenuControllerOptions = {}
): DecafMenuControllerApi {
  const {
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
    menuId = "",
  } = options;
  const menuService = useRgxMenuService();

  const optionsRef = useRef(options);
  optionsRef.current = options;
  const menuServiceRef = useRef(menuService);
  menuServiceRef.current = menuService;

  const autoIdRef = useRef<string>("");
  if (!autoIdRef.current) {
    autoIdRef.current = `dcf-menu-${++nextMenuInstance}`;
  }
  const instanceId = uid || autoIdRef.current;
  const menuIdValue = menuId || instanceId;

  const resolvedTheme = mergeTheme<IMenuTheme>(menuTheme, theme);
  const elementClass = `ngx-decaf-menu ${className}`.trim();
  const panelClasses = `${resolvedTheme.panel} ${elementClass}`.trim();

  const [collapsedState, setCollapsedState] = useState<boolean>(
    collapsedProp ?? false
  );
  const [fixedState, setFixedState] = useState<boolean>(fixedProp ?? false);
  const [refreshingState, setRefreshingState] = useState<boolean>(
    refreshingProp ?? false
  );
  const collapsedRef = useRef(collapsedState);
  const fixedRef = useRef(fixedState);
  const [menuTree, setMenuTree] = useState<IDcfMenuItem[]>(items ?? []);
  const menuTreeRef = useRef<IDcfMenuItem[]>(items ?? []);
  const [isMatching, setIsMatching] = useState(false);
  const matchingRef = useRef(false);
  const [activeLeaf, setActiveLeaf] = useState<IDcfMenuItem | null>(null);
  const [ancestorDropdowns, setAncestorDropdowns] = useState<
    Set<IDcfMenuItem>
  >(new Set());
  const [openGroupIds, setOpenGroupIds] = useState<Set<string>>(new Set());
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const navRef = useRef<HTMLElement | null>(null);
  const destroyedRef = useRef(false);
  const buildSeqRef = useRef(0);
  const itemIdsRef = useRef(new WeakMap<IDcfMenuItem, string>());
  const itemIdCounterRef = useRef(0);

  const itemIds = itemIdsRef.current;

  const setCollapsedValue = useCallback((next: boolean): void => {
    if (collapsedRef.current === next) return;
    collapsedRef.current = next;
    setCollapsedState(next);
    optionsRef.current.onCollapsedChange?.(next);
  }, []);
  const setFixedValue = useCallback((next: boolean): void => {
    if (fixedRef.current === next) return;
    fixedRef.current = next;
    setFixedState(next);
    optionsRef.current.onFixedChange?.(next);
  }, []);
  const setRefreshingValue = useCallback((next: boolean): void => {
    setRefreshingState((current) => {
      if (current === next) return current;
      optionsRef.current.onRefreshingChange?.(next);
      return next;
    });
  }, []);

  // Keep controlled props in sync with the internal state.
  useEffect(() => {
    if (collapsedProp !== undefined) setCollapsedValue(collapsedProp);
  }, [collapsedProp, setCollapsedValue]);
  useEffect(() => {
    if (fixedProp !== undefined) setFixedValue(fixedProp);
  }, [fixedProp, setFixedValue]);
  useEffect(() => {
    if (refreshingProp !== undefined) {
      setRefreshingState(refreshingProp);
    }
  }, [refreshingProp]);

  // Location tracking through React Router (or the browser location outside a router).
  const locationContext = useContext(
    UNSAFE_LocationContext as unknown as React.Context<{
      location?: IRouterLocationLike;
    } | null>
  );
  const routerLocation = locationContext?.location;
  const windowLocation = typeof window !== "undefined" ? window.location : undefined;
  const locationStr = routerLocation
    ? `${routerLocation.pathname}${routerLocation.search ?? ""}${routerLocation.hash ?? ""}`
    : windowLocation
      ? `${windowLocation.pathname}${windowLocation.search}${windowLocation.hash}`
      : "";
  const locationStrRef = useRef(locationStr);
  locationStrRef.current = locationStr;

  const splitTree = useMemo(() => splitMenuTree(menuTree), [menuTree]);

  const getGroupId = useCallback(
    (item: IDcfMenuItem): string => {
      let id = itemIds.get(item);
      if (!id) {
        id = `${instanceId}-group-${++itemIdCounterRef.current}`;
        itemIds.set(item, id);
      }
      return id;
    },
    [itemIds, instanceId]
  );

  const initializeOpenStates = useCallback(
    (tree: IDcfMenuItem[]): void => {
      const split = splitMenuTree(tree);
      setOpenGroupIds((previous) => {
        const next = new Set(previous);
        const scan = (list: IDcfMenuItem[]): void => {
          for (const item of list) {
            const id = getGroupId(item);
            if (item.expanded !== undefined) {
              if (item.expanded) next.add(id);
              else next.delete(id);
            } else if (item.separator) {
              next.add(id);
            } else if (item.children && item.children.length > 0) {
              next.delete(id);
            }
            if (item.children && item.children.length > 0) {
              scan(item.children);
            }
          }
        };
        scan([...split.main, ...split.footer]);
        return next;
      });
    },
    [getGroupId]
  );

  const applyActiveRouteFor = useCallback(
    (tree: IDcfMenuItem[]): void => {
      const split = splitMenuTree(tree);
      const currentUrl = locationStrRef.current.split(/[?#]/)[0];
      const firstSegment = currentUrl.split("/").filter(Boolean)[0] || "";

      let matchedLeaf: IDcfMenuItem | null = null;
      const ancestors = new Set<IDcfMenuItem>();

      const findExactMatch = (
        list: IDcfMenuItem[],
        parentChain: IDcfMenuItem[]
      ): boolean => {
        for (const item of list) {
          const hasChildren = !!item.children && item.children.length > 0;
          if (!hasChildren) {
            if (item.url === currentUrl) {
              matchedLeaf = item;
              for (const parent of parentChain) ancestors.add(parent);
              return true;
            }
          } else if (
            findExactMatch(item.children!, [...parentChain, item])
          ) {
            return true;
          }
        }
        return false;
      };

      const findPrefixMatch = (
        list: IDcfMenuItem[],
        parentChain: IDcfMenuItem[]
      ): boolean => {
        for (const item of list) {
          const hasChildren = !!item.children && item.children.length > 0;
          if (!hasChildren) {
            if (
              item.activeWhen &&
              item.activeWhen.includes(firstSegment)
            ) {
              matchedLeaf = item;
              for (const parent of parentChain) ancestors.add(parent);
              return true;
            }
          } else if (
            findPrefixMatch(item.children!, [...parentChain, item])
          ) {
            return true;
          }
        }
        return false;
      };

      const roots = [...split.main, ...split.footer];
      const hasMatch = findExactMatch(roots, []) || findPrefixMatch(roots, []);
      if (hasMatch) {
        setActiveLeaf(matchedLeaf);
        setAncestorDropdowns(ancestors);
        setOpenGroupIds((openSet) => {
          const next = new Set(openSet);
          for (const ancestor of ancestors) next.add(getGroupId(ancestor));
          return next;
        });
      } else {
        setActiveLeaf(null);
        setAncestorDropdowns(new Set());
      }
    },
    [getGroupId]
  );

  const applyActiveRoute = useCallback((): void => {
    applyActiveRouteFor(menuTreeRef.current);
  }, [applyActiveRouteFor]);

  const refresh = useCallback(async (): Promise<void> => {
    const opts = optionsRef.current;
    if (opts.items !== undefined) return;
    const builder: MenuBuildHandler = opts.buildHandler ?? builMenu;
    const filterFn: MenuFilterHandler =
      opts.filterHandler ?? (() => true);
    const sourceRoutes = opts.routes ?? [];
    const currentSeq = ++buildSeqRef.current;
    try {
      setRefreshingValue(true);
      const filtered = await filterRoutes(sourceRoutes, filterFn);
      if (destroyedRef.current || currentSeq !== buildSeqRef.current) return;
      const newItems = await Promise.resolve(builder(filtered));
      if (destroyedRef.current || currentSeq !== buildSeqRef.current) return;
      menuTreeRef.current = newItems;
      setMenuTree(newItems);
      initializeOpenStates(newItems);
      applyActiveRouteFor(newItems);
    } catch (error) {
      if (!destroyedRef.current && currentSeq === buildSeqRef.current) {
        getLogger("DecafMenu").error(error as Error | string);
      }
    } finally {
      if (!destroyedRef.current && currentSeq === buildSeqRef.current) {
        setRefreshingValue(false);
      }
    }
  }, [applyActiveRouteFor, initializeOpenStates, setRefreshingValue]);

  const handleMediaChange = useCallback(
    (matches: boolean): void => {
      matchingRef.current = matches;
      setIsMatching(matches);
      if (!matches) {
        setCollapsedValue(false);
        setFixedValue(false);
      } else if (!fixedRef.current) {
        setCollapsedValue(true);
      }
    },
    [setCollapsedValue, setFixedValue]
  );

  const toggleCollapseBase = useCallback((): void => {
    let nextCollapsed = collapsedRef.current;
    let nextFixed = fixedRef.current;
    if (collapsedRef.current) {
      nextCollapsed = false;
      nextFixed = false;
    } else if (fixedRef.current) {
      nextFixed = false;
      nextCollapsed = true;
    } else {
      nextFixed = true;
    }
    setCollapsedValue(nextCollapsed);
    setFixedValue(nextFixed);
    menuServiceRef.current.persistMenuState(nextCollapsed, nextFixed);
  }, [setCollapsedValue, setFixedValue]);

  const toggleExpandedBase = useCallback((): void => {
    if (!matchingRef.current) return;
    if (collapsedRef.current) {
      setCollapsedValue(false);
    } else {
      setFixedValue(false);
      setCollapsedValue(true);
    }
  }, [setCollapsedValue, setFixedValue]);

  const toggleItem = useCallback(
    (item: IDcfMenuItem): void => {
      const id = getGroupId(item);
      setOpenGroupIds((previous) => {
        const next = new Set(previous);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
      });
    },
    [getGroupId]
  );

  const onLeafClick = useCallback((item: IDcfMenuItem): void => {
    optionsRef.current.onNavigate?.(item);
    optionsRef.current.afterLeafClick?.(item);
  }, []);

  const closeGroupById = useCallback((groupId: string): void => {
    setOpenGroupIds((previous) => {
      if (!previous.has(groupId)) return previous;
      const next = new Set(previous);
      next.delete(groupId);
      return next;
    });
  }, []);

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLElement>): void => {
      const body = bodyRef.current;
      const nav = navRef.current;
      if (!body) return;
      const visibleItems = Array.from(
        body.querySelectorAll<HTMLElement>(
          ".dcf-menu-main-items button, .dcf-menu-main-items a[href], .dcf-menu-footer-items button, .dcf-menu-footer-items a[href]"
        )
      ).filter((el) => !el.closest(".dcf-group-closed") && !el.closest("[hidden]"));
      if (visibleItems.length === 0) return;

      const current =
        typeof document !== "undefined"
          ? (document.activeElement as HTMLElement | null)
          : null;
      const currentIndex = current ? visibleItems.indexOf(current) : -1;
      if (currentIndex === -1 || !current) return;

      const target = event.target as HTMLElement | null;
      const targetItem =
        target?.closest<HTMLElement>("button, a[href]") ?? null;
      if (
        target &&
        target !== nav &&
        target !== body &&
        (!targetItem || !visibleItems.includes(targetItem))
      ) {
        return;
      }

      switch (event.key) {
        case "ArrowDown": {
          event.preventDefault();
          if (currentIndex < visibleItems.length - 1) {
            visibleItems[currentIndex + 1].focus();
          }
          break;
        }
        case "ArrowUp": {
          event.preventDefault();
          if (currentIndex > 0) {
            visibleItems[currentIndex - 1].focus();
          }
          break;
        }
        case "Home": {
          event.preventDefault();
          visibleItems[0]?.focus();
          break;
        }
        case "End": {
          event.preventDefault();
          visibleItems[visibleItems.length - 1]?.focus();
          break;
        }
        case "ArrowRight": {
          const isExpanded = current.getAttribute("aria-expanded");
          if (isExpanded === "false") {
            event.preventDefault();
            current.click();
          } else if (isExpanded === "true") {
            event.preventDefault();
            const targetId = current.getAttribute("aria-controls");
            if (targetId) {
              const groupEl = body.querySelector<HTMLElement>(
                `#${targetId}`
              );
              const firstChild = groupEl?.querySelector<HTMLElement>(
                "button, a[href]"
              );
              firstChild?.focus();
            }
          }
          break;
        }
        case "ArrowLeft": {
          const isExpanded = current.getAttribute("aria-expanded");
          if (isExpanded === "true") {
            event.preventDefault();
            current.click();
          } else {
            const parentGroup =
              current.closest<HTMLElement>(".dcf-menu-child-group");
            if (parentGroup) {
              const toggleBtn = body.querySelector<HTMLElement>(
                `[aria-controls="${parentGroup.id}"]`
              );
              if (toggleBtn) {
                event.preventDefault();
                toggleBtn.focus();
              }
            }
          }
          break;
        }
        case "Escape": {
          const isExpanded = current.getAttribute("aria-expanded");
          if (isExpanded === "true") {
            event.preventDefault();
            current.click();
          } else {
            const parentGroup =
              current.closest<HTMLElement>(".dcf-menu-child-group");
            if (parentGroup) {
              const toggleBtn = body.querySelector<HTMLElement>(
                `[aria-controls="${parentGroup.id}"]`
              );
              if (toggleBtn) {
                event.preventDefault();
                closeGroupById(parentGroup.id);
                toggleBtn.focus();
              }
            }
          }
          break;
        }
        default:
          break;
      }
    },
    [closeGroupById]
  );

  // Register in the menu service for external header toggles.
  useEffect(() => {
    destroyedRef.current = false;
    const service = menuServiceRef.current;
    service.register(instanceId, {
      toggle: () => {
        const override = optionsRef.current.toggleExpandedHandler;
        if (override) override();
        else toggleExpandedBase();
      },
    });
    if (optionsRef.current.items === undefined) {
      void refresh();
    }
    return () => {
      destroyedRef.current = true;
      service.unregister(instanceId);
    };
  }, [instanceId, refresh, toggleExpandedBase]);

  // Explicit items bypass the pipeline; removing them rebuilds from routes.
  const explicitItemsRef = useRef<IDcfMenuItem[] | undefined>(items);
  useEffect(() => {
    if (items !== undefined) {
      explicitItemsRef.current = items;
      menuTreeRef.current = items;
      setMenuTree(items);
      initializeOpenStates(items);
      applyActiveRouteFor(items);
    } else if (explicitItemsRef.current !== undefined) {
      explicitItemsRef.current = undefined;
      void refresh();
    }
  }, [items, initializeOpenStates, applyActiveRouteFor, refresh]);

  // Handler changes after initialization rebuild the menu while items are unset.
  const prevBuildRef = useRef(buildHandler);
  const prevFilterRef = useRef(filterHandler);
  const prevRoutesRef = useRef(routes);
  useEffect(() => {
    if (
      buildHandler === prevBuildRef.current &&
      filterHandler === prevFilterRef.current &&
      routes === prevRoutesRef.current
    ) {
      return;
    }
    prevBuildRef.current = buildHandler;
    prevFilterRef.current = filterHandler;
    prevRoutesRef.current = routes;
    if (optionsRef.current.items === undefined) {
      void refresh();
    }
  }, [buildHandler, filterHandler, routes, refresh]);

  // Refresh handler subscription with teardown on unmount or handler change.
  useEffect(() => {
    if (!refreshHandler) return;
    let teardown: unknown;
    try {
      teardown = refreshHandler(() => refresh());
    } catch (error) {
      getLogger("DecafMenu").error(error as Error | string);
    }
    return () => {
      if (typeof teardown === "function") {
        try {
          teardown();
        } catch (error) {
          getLogger("DecafMenu").error(error as Error | string);
        }
      }
    };
  }, [refreshHandler, refresh]);

  // Media query handling.
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const query = `(min-width: ${breakpoint}px)`;
    const mql = window.matchMedia(query);
    const listener = (event: MediaQueryListEvent | MediaQueryList): void => {
      handleMediaChange(event.matches);
    };
    if (mql.addEventListener) {
      mql.addEventListener("change", listener);
    } else {
      mql.addListener(listener);
    }
    handleMediaChange(mql.matches);
    return () => {
      if (mql.removeEventListener) {
        mql.removeEventListener("change", listener);
      } else {
        mql.removeListener(listener);
      }
    };
  }, [breakpoint, handleMediaChange]);

  // fixedOnly: whatever hover, navigation or a toggle does, the rail never collapses.
  useEffect(() => {
    if (!fixedOnly || !isMatching || (fixedState && !collapsedState)) return;
    setFixedValue(true);
    setCollapsedValue(false);
  }, [
    fixedOnly,
    isMatching,
    fixedState,
    collapsedState,
    setFixedValue,
    setCollapsedValue,
  ]);

  // hoverable: false starts open and restores the saved explicit choice after a reload.
  useEffect(() => {
    if (hoverable || fixedOnly || !isMatching) return;
    setCollapsedValue(false);
    setFixedValue(true);
    const chosen = menuServiceRef.current.applyChosenMenuState();
    if (chosen) {
      setCollapsedValue(chosen.collapsed);
      setFixedValue(chosen.fixed);
    }
  }, [hoverable, fixedOnly, isMatching, setCollapsedValue, setFixedValue]);

  // hoverable: false removes the open-unpinned state, converting it to pinned.
  useEffect(() => {
    if (hoverable || !isMatching || collapsedState || fixedState) return;
    setFixedValue(true);
  }, [hoverable, isMatching, collapsedState, fixedState, setFixedValue]);

  // Emit one SidebarToggle window event for every collapsed change.
  const prevCollapsedRef = useRef<boolean | undefined>(undefined);
  useEffect(() => {
    const isCollapsed = collapsedState;
    const previous = prevCollapsedRef.current;
    if (previous !== undefined && previous !== isCollapsed) {
      if (typeof window !== "undefined") {
        windowEventEmitter("SidebarToggle", { collapsed: isCollapsed });
      }
    }
    prevCollapsedRef.current = isCollapsed;
  }, [collapsedState]);

  // Active route tracking.
  useEffect(() => {
    applyActiveRouteFor(menuTree);
  }, [locationStr, menuTree, applyActiveRouteFor]);

  // Navigation auto-collapse and completed-navigation hooks.
  const prevLocationRef = useRef<string | undefined>(undefined);
  useEffect(() => {
    const previous = prevLocationRef.current;
    prevLocationRef.current = locationStr;
    if (previous === undefined || previous === locationStr) return;
    if (
      collapsible &&
      matchingRef.current &&
      !fixedRef.current &&
      !collapsedRef.current
    ) {
      setCollapsedValue(true);
    }
    optionsRef.current.afterNavigationEnd?.();
  }, [locationStr, collapsible, setCollapsedValue]);

  const isItemExpanded = useCallback(
    (item: IDcfMenuItem): boolean => openGroupIds.has(getGroupId(item)),
    [openGroupIds, getGroupId]
  );
  const isLeafActive = useCallback(
    (item: IDcfMenuItem): boolean => activeLeaf === item,
    [activeLeaf]
  );
  const isDropdownActive = useCallback(
    (item: IDcfMenuItem): boolean => ancestorDropdowns.has(item),
    [ancestorDropdowns]
  );

  return {
    resolvedTheme,
    elementClass,
    panelClasses,
    instanceId,
    menuId: menuIdValue,
    menuTree,
    mainItems: splitTree.main,
    footerItems: splitTree.footer,
    collapsed: collapsedState,
    fixed: fixedState,
    refreshing: refreshingState,
    isMatchingBreakpoint: isMatching,
    activeLeaf,
    ancestorDropdowns,
    openGroupIds,
    bodyRef,
    navRef,
    isItemExpanded,
    isLeafActive,
    isDropdownActive,
    getGroupId,
    toggleItem,
    onLeafClick,
    refresh,
    applyActiveRoute,
    toggleExpanded: toggleExpandedBase,
    toggleCollapse: toggleCollapseBase,
    toggleExpandedBase,
    toggleCollapseBase,
    setCollapsed: setCollapsedValue,
    setFixed: setFixedValue,
    collapsedValue: () => collapsedRef.current,
    fixedValue: () => fixedRef.current,
    matchingValue: () => matchingRef.current,
    handleKeyDown,
  };
}

/**
 * @description Imperative handle exposed by {@link DecafMenu} through its React 19 `ref`.
 * @interface DecafMenuHandle
 * @memberOf module:for-react
 */
export interface DecafMenuHandle {
  /** @description Re-runs the menu build pipeline. */
  refresh(): Promise<void>;
  /** @description Re-evaluates the active route. */
  applyActiveRoute(): void;
  /** @description Runs the 3-state collapse/pin cycle. */
  toggleCollapse(): void;
  /** @description Expands/collapses without pinning. */
  toggleExpanded(): void;
}

/**
 * @description Public props accepted by {@link DecafMenu}.
 * @summary Keeps the for-angular input names, defaults and unions; Angular content projection
 * becomes one named `ReactNode` prop per region (`header`, `top`, `main`, `footer`) and the
 * `navigateEvent` output becomes `onNavigate`.
 * @interface DecafMenuProps
 * @memberOf module:for-react
 */
export interface DecafMenuProps extends IDecafMenuControllerOptions {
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
  /** @description React 19 ref exposing the imperative handle. */
  ref?: React.Ref<DecafMenuHandle>;
}

/**
 * @description Route-driven navigation menu registered as `ngx-decaf-menu`.
 * @summary Renders the sidebar panel from explicit `items` or the `routes` build pipeline,
 * tracks the active route, collapses to an icon rail, pins open through the three-state cycle,
 * emits `SidebarToggle` events, registers in `RgxMenuService` and supports ARIA disclosure
 * keyboard navigation. Renders without Ionic elements.
 * @param {DecafMenuProps} props - Menu configuration, content places and callbacks.
 * @returns {React.ReactElement} The rendered menu.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafMenu routes={routes} fixed header={<Brand />} />
 * ```
 */
export function DecafMenu({
  header,
  top,
  main,
  footer,
  ref,
  ...controllerOptions
}: DecafMenuProps): React.ReactElement {
  const translate = useTranslate();
  const controller = useDecafMenuController(controllerOptions);
  const {
    resolvedTheme,
    panelClasses,
    collapsed,
    fixed,
    isMatchingBreakpoint,
    mainItems,
    footerItems,
    bodyRef,
    navRef,
    handleKeyDown,
  } = controller;
  const collapsible = controllerOptions.collapsible ?? true;
  const fixedOnly = controllerOptions.fixedOnly ?? false;
  const hasProjectedFooter =
    footer !== undefined && footer !== null && footer !== false;
  const hasProjectedMain =
    main !== undefined && main !== null && main !== false;
  const hasFooterContent = hasProjectedFooter || footerItems.length > 0;
  const fixedLabel = translate("menu.fixed");

  useImperativeHandle(
    ref,
    () => ({
      refresh: controller.refresh,
      applyActiveRoute: controller.applyActiveRoute,
      toggleCollapse: controller.toggleCollapse,
      toggleExpanded: controller.toggleExpanded,
    }),
    [controller]
  );

  const widthClass =
    !collapsed || fixed
      ? "w-[var(--dcf-sidebar-width-expanded)]"
      : "w-[90px] group-hover:w-[var(--dcf-sidebar-width-expanded)] group-focus-within:w-[var(--dcf-sidebar-width-expanded)] group-hover:delay-200 group-focus-within:delay-200";

  return (
    <div className="group h-full">
      <aside className={`${panelClasses} ${widthClass}`.trim()}>
        <div className={resolvedTheme.header}>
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
              title={fixedLabel}
              aria-label={fixedLabel}
              onClick={controller.toggleCollapse}
            >
              <DecafIcon
                name="ti-layout-sidebar-left-collapse"
                className={resolvedTheme.topIcon}
                size="1em"
              />
              <span
                className={`${resolvedTheme.collapseLabel} ${
                  collapsed
                    ? "hidden group-hover:inline group-focus-within:inline"
                    : ""
                }`.trim()}
              >
                {fixedLabel}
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
                className={`dcf-menu-main-items ${resolvedTheme.itemsInset}`.trim()}
              >
                <DecafMenuList menu={controller} items={mainItems} depth={0} />
              </div>
            ) : null}
          </nav>

          <div
            className={hasFooterContent ? resolvedTheme.footer : ""}
            hidden={!hasFooterContent}
          >
            {hasProjectedFooter ? footer : null}
            {!hasProjectedFooter && footerItems.length > 0 ? (
              <div
                className={`dcf-menu-footer-items ${resolvedTheme.itemsInset}`.trim()}
              >
                <DecafMenuList menu={controller} items={footerItems} depth={0} />
              </div>
            ) : null}
          </div>
        </div>
      </aside>
    </div>
  );
}
