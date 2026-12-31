/**
 * @module lib/components/tab
 * @description Accessible standalone tab component.
 * @summary Exposes {@link DecafTab}, an item-driven tab widget combining the ARIA
 * tablist/tab/panel contract, roving tabindex, keyboard navigation, both panel modes (render
 * prop and projected children) and the for-angular theme slots.
 */
import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { ReactEngineKeys } from "../../engine/constants.js";
import { useRgxBase } from "../../hooks/useRgxBase.js";
import { useTranslate } from "../../services/RgxContext.js";
import { mergeTheme, type ThemeOverride } from "../../utils/helpers.js";
import { DecafIcon } from "../icon/DecafIcon.js";
import type { ITabItem, ITabTheme, TabMode, TabPosition } from "./theme.js";
import { tabTheme } from "./theme.js";

/**
 * @description Public props accepted by {@link DecafTab}.
 * @summary Keeps the for-angular tab input names, defaults and unions; the two-way
 * `activeIndex` model becomes `activeIndex` + `onActiveIndexChange`, `tabChangeEvent` becomes
 * `onTabChange` and the projected panel template becomes the `renderPanel` render prop.
 * @memberOf module:for-react
 */
export interface DecafTabProps {
  /** @description Consumer theme override merged one level deep over {@link tabTheme}. */
  theme?: ThemeOverride<ITabTheme>;
  /** @description Additional classes appended to the component root. */
  className?: string;
  /** @description Unique identifier prefix for tab and panel relationships; defaults to a stable `useId` prefix. */
  uid?: string;
  /** @description Tab entries rendered in the tab list; default `[]`. */
  items?: ITabItem[];
  /** @description Selected tab index; default `0`. */
  activeIndex?: number;
  /** @description Called with the newly selected index when an enabled tab is activated. */
  onActiveIndexChange?: (index: number) => void;
  /** @description Placement of the tab list relative to its panel; default `top`. */
  position?: TabPosition;
  /** @description Visual treatment applied to the tab list and buttons; default `default`. */
  mode?: TabMode;
  /** @description Optional callback invoked after selection and `onTabChange`. */
  handler?: (index: number, item: ITabItem) => void;
  /** @description Called once per selection change with the activated index and item. */
  onTabChange?: (event: { index: number; item: ITabItem }) => void;
  /** @description Optional accessible name for the tab list, translated like tab titles; omitted renders no `aria-label`. */
  ariaLabel?: string;
  /** @description Renders one panel per item when given; otherwise projected children stay mounted. */
  renderPanel?: (item: ITabItem, index: number) => React.ReactNode;
  /** @description Optional locale identifier. */
  locale?: string;
  /** @description Projected panel content shown in the default panel mode. */
  children?: React.ReactNode;
}

/**
 * @description Accessible item-driven tab widget.
 * @summary Renders a root carrying `tabTheme.root(position)` plus caller classes and the dark
 * palette class, a `role="tablist"` with one `role="tab"` button per item, roving tabindex and
 * the WAI-ARIA tabs keyboard interaction pattern, and the panel body with either one panel per
 * item (`renderPanel`) or the mounted projected panel plus hidden panel associations.
 * @param {DecafTabProps} props - Tab items, selection, styling and content props.
 * @returns {React.ReactElement} The rendered tab widget.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafTab
 *   items={[{ title: "Overview" }, { title: "Details" }]}
 *   activeIndex={active}
 *   onActiveIndexChange={setActive}
 *   renderPanel={(item, index) => <p>{index}: {item.title}</p>}
 * />
 * ```
 */
export function DecafTab({
  theme,
  className = "",
  uid,
  items = [],
  activeIndex = 0,
  onActiveIndexChange,
  position = "top",
  mode = "default",
  handler,
  onTabChange,
  ariaLabel,
  renderPanel,
  locale,
  children,
}: DecafTabProps): React.ReactElement {
  const generatedUid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const resolvedUid = uid ?? `decaf-tab-${generatedUid}`;
  const resolvedTheme = mergeTheme<ITabTheme>(tabTheme, theme);
  const translate = useTranslate();
  const { isDarkMode } = useRgxBase({ locale });
  const tabsRef = useRef<Array<HTMLButtonElement | null>>([]);

  const activeItem = items[activeIndex];
  const selectedIndex =
    activeIndex >= 0 && activeIndex < items.length && activeItem?.disabled !== true
      ? activeIndex
      : items.findIndex((item) => item.disabled !== true);
  const [focusedIndex, setFocusedIndex] = useState(selectedIndex);

  useEffect(() => {
    setFocusedIndex(selectedIndex);
  }, [selectedIndex]);

  const tabId = useCallback(
    (index: number): string => `${resolvedUid}-tab-${index}`,
    [resolvedUid]
  );
  const panelId = useCallback(
    (index: number): string => `${resolvedUid}-panel-${index}`,
    [resolvedUid]
  );

  const rovingTabIndex = (index: number): number =>
    index === (focusedIndex < 0 ? selectedIndex : focusedIndex) ? 0 : -1;

  const tabClasses = (item: ITabItem, index: number): string => {
    const state = item.disabled
      ? resolvedTheme.disabled
      : index === selectedIndex
        ? resolvedTheme.active(position, mode)
        : resolvedTheme.inactive(position, mode);
    return `${resolvedTheme.tab(position, mode)} ${state}`;
  };

  const handleClick = (index: number): void => {
    const item = items[index];
    if (!item || item.disabled || index === selectedIndex) return;
    setFocusedIndex(index);
    tabsRef.current[index]?.focus();
    onActiveIndexChange?.(index);
    onTabChange?.({ index, item });
    handler?.(index, item);
  };

  const handleKeydown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    currentIndex: number
  ): void => {
    const forwardKey = position === "left" ? "ArrowDown" : "ArrowRight";
    const backwardKey = position === "left" ? "ArrowUp" : "ArrowLeft";
    let targetIndex = -1;
    if (event.key === forwardKey || event.key === backwardKey) {
      const direction = event.key === forwardKey ? 1 : -1;
      for (let offset = 1; offset <= items.length; offset += 1) {
        const candidate = (currentIndex + direction * offset + items.length) % items.length;
        if (items[candidate]?.disabled !== true) {
          targetIndex = candidate;
          break;
        }
      }
    } else if (event.key === "Home") {
      targetIndex = items.findIndex((item) => item.disabled !== true);
    } else if (event.key === "End") {
      for (let index = items.length - 1; index >= 0; index -= 1) {
        if (items[index]?.disabled !== true) {
          targetIndex = index;
          break;
        }
      }
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      handleClick(currentIndex);
      return;
    }
    if (targetIndex < 0) return;
    event.preventDefault();
    setFocusedIndex(targetIndex);
    tabsRef.current[targetIndex]?.focus();
  };

  const rootClass = [
    resolvedTheme.root(position),
    className,
    isDarkMode ? ReactEngineKeys.DARK_PALETTE_CLASS : "",
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  const hasActivePanel = selectedIndex >= 0;

  return (
    <div className={rootClass}>
      <div
        className={resolvedTheme.tabList(position, mode)}
        role="tablist"
        aria-label={ariaLabel ? translate(ariaLabel) : undefined}
        aria-orientation={position === "left" ? "vertical" : "horizontal"}
      >
        {items.map((item, index) => (
          <button
            key={index}
            ref={(element) => {
              tabsRef.current[index] = element;
            }}
            type="button"
            role="tab"
            id={tabId(index)}
            aria-controls={panelId(index)}
            aria-selected={index === selectedIndex}
            aria-disabled={item.disabled ? "true" : undefined}
            tabIndex={rovingTabIndex(index)}
            disabled={item.disabled === true}
            className={tabClasses(item, index)}
            onClick={() => handleClick(index)}
            onFocus={() => setFocusedIndex(index)}
            onKeyDown={(event) => handleKeydown(event, index)}
          >
            {item.icon ? <DecafIcon name={item.icon} /> : null}
            <span>{translate(item.title)}</span>
          </button>
        ))}
      </div>

      <div className="min-w-0 flex-1">
        {renderPanel ? (
          items.map((item, index) => (
            <section
              key={index}
              role="tabpanel"
              id={panelId(index)}
              aria-labelledby={tabId(index)}
              tabIndex={0}
              hidden={index !== selectedIndex}
              className={resolvedTheme.panel}
            >
              {renderPanel(item, index)}
            </section>
          ))
        ) : (
          <>
            <section
              role={hasActivePanel ? "tabpanel" : undefined}
              id={hasActivePanel ? panelId(selectedIndex) : undefined}
              aria-labelledby={hasActivePanel ? tabId(selectedIndex) : undefined}
              tabIndex={hasActivePanel ? 0 : undefined}
              hidden={!hasActivePanel}
              className={resolvedTheme.panel}
            >
              {children}
            </section>
            {items.map((_, index) =>
              index !== selectedIndex ? (
                <section
                  key={index}
                  role="tabpanel"
                  id={panelId(index)}
                  aria-labelledby={tabId(index)}
                  tabIndex={-1}
                  hidden
                  className={resolvedTheme.panel}
                />
              ) : null
            )}
          </>
        )}
      </div>
    </div>
  );
}
