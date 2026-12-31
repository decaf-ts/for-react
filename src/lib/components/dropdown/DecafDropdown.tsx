/**
 * @module lib/components/dropdown
 * @description Standalone dropdown menu panel.
 * @summary Exposes {@link DecafDropdown}, a conditional `role="menu"` panel lifted into the
 * top layer through {@link useRgxOverlayPanel}, with outside-mousedown closing, focus capture
 * and return, and the menu-button keyboard pattern.
 */
import React, { useCallback, useEffect, useRef, useState } from "react";
import { ReactEngineKeys } from "../../engine/constants.js";
import { useRgxBase } from "../../hooks/useRgxBase.js";
import { useRgxOverlayPanel } from "../../hooks/useRgxOverlayPanel.js";
import { mergeTheme, type ThemeOverride } from "../../utils/helpers.js";
import type { IDropdownTheme } from "./theme.js";
import { dropdownTheme } from "./theme.js";

const MENU_ITEM_SELECTOR = '[role="menuitem"], [role="menuitemradio"]';
const DISABLED_ITEM_SELECTOR = '[role="menuitem"]:disabled, [role="menuitemradio"]:disabled';

/**
 * @description Assigns a React ref value to either a callback or an object ref.
 * @param {React.Ref<T> | undefined} ref - Ref slot to update.
 * @param {T | null} value - Element value to store or forward.
 * @return {void}
 * @function assignRef
 * @memberOf module:for-react
 */
function assignRef<T>(ref: React.Ref<T> | undefined, value: T | null): void {
  if (!ref) return;
  if (typeof ref === "function") {
    ref(value);
    return;
  }
  (ref as React.MutableRefObject<T | null>).current = value;
}

/**
 * @description Resolves an element or ref object to its current element.
 * @param {HTMLElement | { current: HTMLElement | null } | null} anchor - Explicit anchor input.
 * @return {HTMLElement | null} The resolved anchor element or `null`.
 * @function resolveAnchor
 * @memberOf module:for-react
 */
function resolveAnchor(
  anchor: HTMLElement | { current: HTMLElement | null } | null
): HTMLElement | null {
  if (!anchor) return null;
  if (typeof anchor === "object" && "current" in anchor) {
    return (anchor as { current: HTMLElement | null }).current;
  }
  return anchor as HTMLElement;
}

/**
 * @description Checks whether an element's `aria-controls` list contains the panel id.
 * @param {Element} element - Element to inspect.
 * @param {string} panelId - Panel id the trigger must control.
 * @return {boolean} `true` when the element controls the panel.
 * @function controlsPanel
 * @memberOf module:for-react
 */
function controlsPanel(element: Element, panelId: string): boolean {
  return (element.getAttribute("aria-controls") ?? "")
    .split(/\s+/)
    .filter(Boolean)
    .includes(panelId);
}

/**
 * @description Resolves the toggle element for a click or focus target.
 * @summary Prefers the trigger whose `aria-controls` references the panel `id`; falls back to
 * the legacy `.dropdown-toggle` class for consumers that have not adopted `aria-controls`.
 * @param {EventTarget | null} target - Event target or focus element.
 * @param {string | undefined} panelId - Panel id rendered on the menu root.
 * @return {Element | null} The toggle element, or `null` when none matches.
 * @function findToggle
 * @memberOf module:for-react
 */
function findToggle(
  target: EventTarget | null,
  panelId: string | undefined
): Element | null {
  const element = target instanceof Element ? target : null;
  if (!element) return null;
  if (panelId) {
    for (let node: Element | null = element; node; node = node.parentElement) {
      if (controlsPanel(node, panelId)) return node;
    }
  }
  return element.closest(".dropdown-toggle");
}

/**
 * @description Lists the enabled menu items inside the panel.
 * @param {HTMLElement | null} panel - Menu panel element.
 * @return {HTMLButtonElement[]} Enabled menu item buttons.
 * @function getEnabledItems
 * @memberOf module:for-react
 */
function getEnabledItems(panel: HTMLElement | null): HTMLButtonElement[] {
  return Array.from(
    panel?.querySelectorAll<HTMLButtonElement>(MENU_ITEM_SELECTOR) ?? []
  ).filter((item) => !item.disabled);
}

/**
 * @description Applies the roving tabindex to the enabled items and disables the rest.
 * @param {HTMLElement | null} panel - Menu panel element.
 * @param {HTMLButtonElement[]} items - Enabled items.
 * @param {number} activeIndex - Index of the item that keeps `tabindex="0"`.
 * @return {void}
 * @function setRovingTabindex
 * @memberOf module:for-react
 */
function setRovingTabindex(
  panel: HTMLElement | null,
  items: HTMLButtonElement[],
  activeIndex: number
): void {
  items.forEach((item, index) =>
    item.setAttribute("tabindex", index === activeIndex ? "0" : "-1")
  );
  panel
    ?.querySelectorAll<HTMLButtonElement>(DISABLED_ITEM_SELECTOR)
    .forEach((item) => item.setAttribute("tabindex", "-1"));
}

/**
 * @description Public props accepted by {@link DecafDropdown}.
 * @summary Keeps the for-angular dropdown input names, defaults and unions; `closeEvent`
 * becomes `onClose`, projected content becomes `children` and the React 19 `ref` prop attaches
 * to the panel root.
 * @memberOf module:for-react
 */
export interface DecafDropdownProps {
  /** @description Consumer theme override merged one level deep over {@link dropdownTheme}. */
  theme?: ThemeOverride<IDropdownTheme>;
  /** @description Additional classes appended to the panel classes. */
  className?: string;
  /** @description Replaces the theme base slot when set. */
  baseClassName?: string;
  /** @description Renders the panel only while true; default `false`. */
  isOpen?: boolean;
  /** @description Optional id rendered on the `role="menu"` panel for `aria-controls` references. */
  id?: string;
  /** @description ARIA role of the panel root; default `menu`, `dialog` for a searchable menu. */
  role?: "menu" | "dialog";
  /** @description Optional accessible name for the menu panel. */
  ariaLabel?: string;
  /** @description Optional id of the element naming the menu panel. */
  ariaLabelledBy?: string;
  /** @description Trigger the panel is positioned against; falls back to the previous element sibling, else the parent element. */
  anchor?: HTMLElement | { current: HTMLElement | null } | null;
  /** @description Whether the root follows the active dark palette; default `true`. */
  enableDarkMode?: boolean;
  /** @description Optional locale identifier. */
  locale?: string;
  /** @description Optional generated unique id. */
  uid?: string;
  /** @description React 19 ref attached to the panel root. */
  ref?: React.Ref<HTMLDivElement>;
  /** @description Menu items rendered inside the panel. */
  children?: React.ReactNode;
  /** @description Called when the menu should close (outside mousedown, Escape, Tab or item choice). */
  onClose?: () => void;
}

/**
 * @description Positioned dropdown menu panel.
 * @summary Renders nothing while `isOpen` is false. While open it renders one
 * `div[role="menu"][tabindex="-1"]` with the merged theme classes, optional `id` and accessible
 * name, the dark palette class, top-layer positioning through {@link useRgxOverlayPanel},
 * outside-mousedown closing against the trigger lookups, focus capture and return and the
 * menu-button keyboard pattern.
 * @param {DecafDropdownProps} props - Panel styling, positioning, accessibility and content props.
 * @returns {React.ReactElement | null} The rendered menu panel or `null`.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <button id="menu-trigger" className="dropdown-toggle" onClick={() => setOpen(true)}>Open</button>
 * <DecafDropdown isOpen={open} id="account-menu" ariaLabel="Account" onClose={() => setOpen(false)}>
 *   <DecafDropdownItem>Profile</DecafDropdownItem>
 * </DecafDropdown>
 * ```
 */
export function DecafDropdown({
  theme,
  className = "",
  baseClassName = "",
  isOpen = false,
  id,
  role = "menu",
  ariaLabel,
  ariaLabelledBy,
  anchor = null,
  enableDarkMode = true,
  locale,
  ref,
  children,
  onClose,
}: DecafDropdownProps): React.ReactElement | null {
  const resolvedTheme = mergeTheme<IDropdownTheme>(dropdownTheme, theme);
  const { isDarkMode } = useRgxBase({ locale, enableDarkMode });
  const [panel, setPanel] = useState<HTMLDivElement | null>(null);
  const panelElementRef = useRef<HTMLDivElement | null>(null);
  const focusReturnRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const idRef = useRef(id);
  idRef.current = id;
  const externalRef = useRef(ref);
  externalRef.current = ref;
  panelElementRef.current = panel;

  const explicitAnchor = resolveAnchor(anchor);
  const resolvedAnchor: HTMLElement | null =
    explicitAnchor ??
    ((panel?.previousElementSibling as HTMLElement | null) ??
      panel?.parentElement ??
      null);

  const overlayRef = useRgxOverlayPanel({
    open: isOpen,
    anchor: resolvedAnchor,
    align: "auto",
    placement: "auto",
    matchWidth: false,
  });

  const setRootRef = useCallback(
    (element: HTMLDivElement | null): void => {
      setPanel(element);
      overlayRef(element);
      assignRef(externalRef.current, element);
    },
    [overlayRef]
  );

  const handleClose = useCallback((returnFocus: boolean): void => {
    onCloseRef.current?.();
    if (returnFocus) focusReturnRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!isOpen || !panel) return;
    focusReturnRef.current =
      typeof document !== "undefined" && document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const items = getEnabledItems(panel);
    if (!items.length) {
      panel.focus();
      return;
    }
    setRovingTabindex(panel, items, 0);
    items[0].focus();
  }, [isOpen, panel]);

  useEffect(() => {
    if (!isOpen) return;
    if (typeof document === "undefined") return;
    const onMouseDown = (event: MouseEvent): void => {
      const panelElement = panelElementRef.current;
      if (!panelElement) return;
      const clickedToggle = findToggle(event.target, idRef.current);
      const ownToggle = focusReturnRef.current
        ? findToggle(focusReturnRef.current, idRef.current)
        : (panelElement.previousElementSibling as HTMLElement | null);
      if (
        !panelElement.contains(event.target as Node) &&
        (clickedToggle === null || clickedToggle !== ownToggle)
      ) {
        handleClose(true);
      }
    };
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        event.preventDefault();
        handleClose(true);
      } else if (event.key === "Tab") {
        handleClose(false);
      }
    };
    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen, handleClose]);

  if (!isOpen) return null;

  const elementClass = [
    baseClassName || resolvedTheme.base,
    className,
    isDarkMode ? ReactEngineKeys.DARK_PALETTE_CLASS : "",
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  const handleMenuKeydown = (event: React.KeyboardEvent<HTMLDivElement>): void => {
    const items = getEnabledItems(panel);
    if (!items.length) return;
    const current = items.indexOf(document.activeElement as HTMLButtonElement);
    let next = current;
    switch (event.key) {
      case "ArrowDown":
        next = (current + 1 + items.length) % items.length;
        break;
      case "ArrowUp":
        next = current < 0 ? items.length - 1 : (current - 1 + items.length) % items.length;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = items.length - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    setRovingTabindex(panel, items, next);
    items[next].focus();
  };

  const handleMenuClick = (event: React.MouseEvent<HTMLDivElement>): void => {
    const item = (event.target as HTMLElement).closest<HTMLButtonElement>(
      MENU_ITEM_SELECTOR
    );
    if (item && !item.disabled) handleClose(true);
  };

  return (
    <div
      ref={setRootRef}
      id={id || undefined}
      role={role}
      tabIndex={-1}
      aria-label={ariaLabel || undefined}
      aria-labelledby={ariaLabelledBy || undefined}
      className={elementClass}
      onKeyDown={handleMenuKeydown}
      onClick={handleMenuClick}
    >
      {children}
    </div>
  );
}
