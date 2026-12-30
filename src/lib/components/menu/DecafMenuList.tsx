/**
 * @module lib/components/menu/DecafMenuList
 * @description Recursive renderer of the navigation menu item tree registered as `ngx-decaf-menu-list`.
 * @summary Renders leaves, dropdowns and separators for one nesting level of a menu tree and
 * reuses itself for child groups. All interaction state (expansion sets, active route
 * tracking, element ids) lives on the owning menu controller passed through `menu`, so the
 * classic menu and the ionic imenu variant share a single tree renderer. An item without an
 * icon falls back to {@link MENU_FALLBACK_ICON} (`ti-file`) only in the collapsed rail.
 */
import React from "react";
import { Link, useInRouterContext } from "react-router-dom";
import { useTranslate } from "../../services/RgxContext.js";
import { DecafIcon } from "../icon/DecafIcon.js";
import type { IDcfMenuItem } from "./menu.builder.js";
import type { IMenuTheme } from "./theme.js";
import { MENU_FALLBACK_ICON } from "./theme.js";

/**
 * @description Interaction surface the menu list reads from its owning menu controller.
 * @summary Decouples the recursive renderer from the concrete menu implementation so
 * `DecafMenu` and `DecafIMenu` share the same markup.
 * @interface DecafMenuController
 * @memberOf module:for-react
 */
export interface DecafMenuController {
  /** @description Resolved theme map applied to every rendered slot. */
  resolvedTheme: IMenuTheme;
  /** @description Whether the menu is in the collapsed icon rail mode. */
  collapsed: boolean;
  /** @description Whether the menu is pinned open. */
  fixed: boolean;
  /** @description Whether the viewport matches the configured breakpoint. */
  isMatchingBreakpoint: boolean;
  /** @description Set of expanded group element ids. */
  openGroupIds: Set<string>;
  /** @description Leaf item matching the active route, if any. */
  activeLeaf: IDcfMenuItem | null;
  /** @description Dropdown items containing the active leaf. */
  ancestorDropdowns: Set<IDcfMenuItem>;
  /** @description Checks whether a group item is expanded. */
  isItemExpanded(item: IDcfMenuItem): boolean;
  /** @description Checks whether a leaf item is the active route. */
  isLeafActive(item: IDcfMenuItem): boolean;
  /** @description Checks whether a dropdown item contains the active leaf. */
  isDropdownActive(item: IDcfMenuItem): boolean;
  /** @description Returns the stable group element id of an item. */
  getGroupId(item: IDcfMenuItem): string;
  /** @description Toggles the expanded state of a separator or dropdown item. */
  toggleItem(item: IDcfMenuItem): void;
  /** @description Handles a leaf click (emits navigation and closes drawers). */
  onLeafClick(item: IDcfMenuItem): void;
}

/**
 * @description Public props accepted by {@link DecafMenuList}.
 * @summary Internal component; not exported from the components barrel.
 * @interface DecafMenuListProps
 * @memberOf module:for-react
 */
export interface DecafMenuListProps {
  /** @description Owning menu controller holding expansion and active-route state. */
  menu: DecafMenuController;
  /** @description Menu items rendered at this nesting level. */
  items: IDcfMenuItem[];
  /** @description Zero-based nesting depth of this level; default `0`. */
  depth?: number;
}

/**
 * @description Joins truthy class fragments.
 * @param {...(string | false | null | undefined)} parts - Class fragments.
 * @return {string} Space-delimited class string.
 * @function classNames
 * @memberOf module:for-react
 */
function classNames(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ").trim();
}

/**
 * @description State palette classes appended to an icon slot.
 * @param {string} state - Active or inactive palette entry.
 * @return {string} Space-delimited classes.
 * @function iconPalette
 * @memberOf module:for-react
 */
function iconPalette(state: string): string {
  return state;
}

/**
 * @description Renders one nesting level of the menu item tree.
 * @summary Stateless view fragment of a menu: reads expansion and active-route state from the
 * owning controller and delegates every interaction back to it. Leaves render as React Router
 * `Link` anchors when inside a router and plain anchors otherwise; dropdowns and separators
 * toggle their own child groups independently.
 * @param {DecafMenuListProps} props - Controller, items and nesting depth.
 * @returns {React.ReactElement} The rendered list.
 * @memberOf module:for-react
 */
export function DecafMenuList({
  menu,
  items,
  depth = 0,
}: DecafMenuListProps): React.ReactElement {
  const translate = useTranslate();
  const inRouter = useInRouterContext();
  const theme = menu.resolvedTheme;

  return (
    <ul
      className={classNames(
        theme.list,
        menu.collapsed ? "gap-1" : "",
        depth > 0 && !menu.collapsed ? theme.nestedList : "",
        depth > 0 && !menu.collapsed ? "ml-4" : ""
      )}
    >
      {items.map((item) => {
        const translatedLabel = translate(item.label);
        const expanded = menu.isItemExpanded(item);
        const groupId = menu.getGroupId(item);
        const leafActive = menu.isLeafActive(item);
        const dropdownActive = menu.isDropdownActive(item);
        const icon = item.icon || (menu.collapsed ? MENU_FALLBACK_ICON : "");

        if (item.children && item.children.length > 0) {
          const sectionClass = item.separator
            ? theme.separatorSection
            : theme.dropdownSection;
          return (
            <li key={groupId}>
              <div className={sectionClass}>
                {menu.collapsed && depth === 0 ? (
                  <div
                    className={theme.separatorCollapsedMarker}
                    title={translatedLabel}
                  >
                    <DecafIcon
                      name="ti-dots"
                      className={theme.railIcon}
                      size="1em"
                    />
                  </div>
                ) : null}
                {item.separator ? (
                  <button
                    type="button"
                    className={classNames(
                      theme.separatorButton,
                      menu.collapsed
                        ? "hidden group-hover:flex group-focus-within:flex"
                        : ""
                    )}
                    aria-expanded={expanded}
                    aria-controls={groupId}
                    title={menu.collapsed ? translatedLabel : undefined}
                    aria-label={menu.collapsed ? translatedLabel : undefined}
                    onClick={() => menu.toggleItem(item)}
                  >
                    <DecafIcon
                      name="chevron-down"
                      className={classNames(
                        theme.separatorChevron,
                        !expanded ? "rotate-180" : ""
                      )}
                      size="1em"
                    />
                    <span className={theme.separatorLabel}>
                      {translatedLabel}
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    className={classNames(
                      theme.dropdownButton,
                      menu.collapsed ? theme.railItem : "",
                      dropdownActive && depth === 0 ? "menu-item-active" : "",
                      dropdownActive && depth > 0
                        ? "menu-item-child-active"
                        : "",
                      !dropdownActive && depth === 0 ? "menu-item-inactive" : "",
                      !dropdownActive && depth > 0
                        ? "menu-item-child-inactive"
                        : "",
                      menu.collapsed ? "justify-center" : "",
                      menu.collapsed
                        ? "group-hover:justify-start group-focus-within:justify-start"
                        : "",
                      menu.collapsed && depth === 0
                        ? "hidden group-hover:flex group-focus-within:flex"
                        : ""
                    )}
                    aria-expanded={expanded}
                    aria-controls={groupId}
                    title={menu.collapsed ? translatedLabel : undefined}
                    aria-label={menu.collapsed ? translatedLabel : undefined}
                    onClick={() => menu.toggleItem(item)}
                  >
                    {icon ? (
                      <DecafIcon
                        name={icon}
                        className={classNames(
                          menu.collapsed ? theme.railIcon : theme.itemIcon,
                          iconPalette(
                            dropdownActive
                              ? theme.iconState.active
                              : theme.iconState.inactive
                          )
                        )}
                        size="1em"
                      />
                    ) : null}
                    <span
                      className={classNames(
                        theme.dropdownLabel,
                        menu.collapsed
                          ? "hidden group-hover:inline group-focus-within:inline"
                          : ""
                      )}
                    >
                      {translatedLabel}
                    </span>
                    <DecafIcon
                      name="chevron-down"
                      className={classNames(
                        theme.chevron,
                        expanded ? "rotate-180" : "",
                        iconPalette(
                          expanded
                            ? theme.chevronState.active
                            : theme.chevronState.inactive
                        ),
                        menu.collapsed
                          ? "hidden hidden! group-hover:inline-block group-hover:inline-block! group-focus-within:inline-block group-focus-within:inline-block!"
                          : ""
                      )}
                      size="1em"
                    />
                  </button>
                )}
                <div
                  id={groupId}
                  inert={!expanded && !menu.collapsed ? true : undefined}
                  className={classNames(
                    theme.childGroup,
                    !expanded ? "dcf-group-closed" : "",
                    expanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
                    menu.collapsed
                      ? "hidden group-hover:grid group-focus-within:grid"
                      : ""
                  )}
                >
                  <div className="overflow-hidden">
                    <DecafMenuList
                      menu={menu}
                      items={item.children}
                      depth={depth + 1}
                    />
                  </div>
                </div>
              </div>
            </li>
          );
        }

        if (item.separator) {
          return (
            <li key={groupId}>
              <div className={theme.separatorSection}>
                <div
                  className={classNames(
                    theme.separatorHeading,
                    menu.collapsed
                      ? "hidden group-hover:block group-focus-within:block"
                      : ""
                  )}
                >
                  {translatedLabel}
                </div>
              </div>
            </li>
          );
        }

        const leafClass = classNames(
          theme.leafLink,
          menu.collapsed ? theme.railItem : "",
          leafActive && depth === 0 ? "menu-item-active" : "",
          leafActive && depth > 0 ? "menu-item-child-active" : "",
          !leafActive && depth === 0 ? "menu-item-inactive" : "",
          !leafActive && depth > 0 ? "menu-item-child-inactive" : "",
          menu.collapsed ? "justify-center" : "",
          menu.collapsed
            ? "group-hover:justify-start group-focus-within:justify-start"
            : ""
        );
        const labelClass = classNames(
          theme.leafLabel,
          menu.collapsed
            ? "hidden group-hover:inline group-focus-within:inline"
            : ""
        );
        const leafContent = (
          <>
            {icon ? (
              <DecafIcon
                name={icon}
                className={classNames(
                  menu.collapsed ? theme.railIcon : theme.itemIcon,
                  iconPalette(
                    leafActive
                      ? theme.iconState.active
                      : theme.iconState.inactive
                  )
                )}
                size="1em"
              />
            ) : null}
            <span className={labelClass}>{translatedLabel}</span>
          </>
        );
        const sharedProps = {
          className: leafClass,
          "aria-current": leafActive ? ("page" as const) : undefined,
          title: menu.collapsed ? translatedLabel : undefined,
          "aria-label": menu.collapsed ? translatedLabel : undefined,
          onClick: () => menu.onLeafClick(item),
        };

        return (
          <li key={groupId}>
            {inRouter ? (
              <Link to={item.url ?? ""} {...sharedProps}>
                {leafContent}
              </Link>
            ) : (
              <a href={item.url} {...sharedProps}>
                {leafContent}
              </a>
            )}
          </li>
        );
      })}
    </ul>
  );
}
