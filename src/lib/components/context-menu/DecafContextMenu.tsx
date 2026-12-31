/**
 * @module lib/components/context-menu
 * @description Context menu library component.
 * @summary Exposes {@link DecafContextMenu}, a `ngx-decaf-context-menu` menu that opens at a
 * right click on its projected area (right click, Shift+F10, ContextMenu key or touch long press),
 * or at a caller-given `point`, `anchor` or `open` state. Rows are data
 * ({@link IContextMenuItem}) and may change while the menu is open; a submenu opens in a second
 * box beside its row with the first still open, and the row drawing may be projected through an
 * optional `rowTemplate` render prop. The first box reuses {@link DecafDropdown} (top layer, flip,
 * clamp) and the submenu boxes reuse the same fixed placement as the popover top layer.
 */
import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { ReactEngineKeys } from "../../engine/constants.js";
import { useRgxBase } from "../../hooks/useRgxBase.js";
import { useTranslate } from "../../services/RgxContext.js";
import {
  generateRandomValue,
  mergeTheme,
  type ThemeOverride,
} from "../../utils/helpers.js";
import { DecafDropdown } from "../dropdown/DecafDropdown.js";
import { DecafIcon } from "../icon/DecafIcon.js";
import type {
  ContextMenuPlacement,
  IContextMenuItem,
  IContextMenuPoint,
  IContextMenuRowState,
  IContextMenuTheme,
} from "./theme.js";
import { CONTEXT_MENU_NATIVE_ATTRIBUTE, contextMenuTheme } from "./theme.js";

/** Internal attribute on every context-menu root, so a nested area finds its owner. */
const ROOT_ATTRIBUTE = "data-dcf-context-menu";

/** How long the pointer may cross other rows on its way to an open box, in milliseconds. */
const LEAVE_MS = 250;

/** Space kept to the edges of the window, in pixels. */
const EDGE = 4;

/** How long a touch must stay pressed on the area to open the menu, in milliseconds. */
const LONG_PRESS_MS = 500;

/** How far a touch may move before the long press is cancelled, in pixels. */
const LONG_PRESS_TOLERANCE = 8;

/** Size of a positioned place of the first box. */
interface IContextMenuPlace {
  readonly key: string;
  readonly style: React.CSSProperties;
  readonly side: string;
}

/** Box opened beside the first one. */
interface IContextMenuBox {
  readonly parent: IContextMenuItem;
  readonly items: readonly IContextMenuItem[];
  readonly level: number;
}

/**
 * @description Where a context menu opens from a keyboard event.
 * @summary The pointer of a `contextmenu` event, or the target element (`left + 8`, bottom) for
 * Shift+F10 and the ContextMenu key.
 * @param {MouseEvent | KeyboardEvent} event - Event the menu belongs to.
 * @return {IContextMenuPoint | null} The point, or `null` for any other key.
 * @function contextMenuPoint
 * @memberOf module:for-react
 */
export function contextMenuPoint(
  event: MouseEvent | KeyboardEvent
): IContextMenuPoint | null {
  if (!("key" in event)) return { x: event.clientX, y: event.clientY };
  if (event.key !== "ContextMenu" && !(event.shiftKey && event.key === "F10"))
    return null;
  const source = (
    event.target instanceof HTMLElement
      ? event.target
      : event.currentTarget instanceof HTMLElement
        ? event.currentTarget
        : null
  ) as HTMLElement | null;
  if (!source) return null;
  const rect = source.getBoundingClientRect();
  return { x: rect.left + 8, y: rect.bottom };
}

/**
 * @description Public props accepted by {@link DecafContextMenu}.
 * @summary Keeps the for-angular context-menu input names, defaults and unions. Angular outputs
 * become callback props (`selectEvent` -> `onSelect`, `actionEvent` -> `onAction`, `closeEvent` ->
 * `onClose`), the projected area becomes `children` and the projected `#row` template becomes the
 * `rowTemplate` render prop.
 * @memberOf module:for-react
 */
export interface DecafContextMenuProps {
  /** @description Overrides of the class map, one level deep. */
  theme?: ThemeOverride<IContextMenuTheme>;
  /** @description Whether the menu is shown; the caller closes it on `onClose`. */
  open?: boolean;
  /** @description Rows of the menu; the list may change while the menu is open. */
  items: readonly IContextMenuItem[];
  /** @description Translation key of the name of the menu; also the search placeholder when given. */
  label?: string;
  /** @description Values of the translation of `label` (and of the search placeholder). */
  labelParams?: Readonly<Record<string, string>>;
  /** @description Opens here (right click). */
  point?: IContextMenuPoint | null;
  /** @description Opens under this trigger when there is no `point`. */
  anchor?: HTMLElement | null;
  /** @description Preferred side of the first box; default `"bottom"`. Ignored with `point` and `beside`. */
  placement?: ContextMenuPlacement;
  /** @description Opens the first box beside `anchor`, without taking focus. */
  beside?: boolean;
  /** @description A field on top filters the rows: combobox over a listbox. */
  searchable?: boolean;
  /** @description Disables the area handling: the browser menu opens and the menu never opens by itself. */
  disabled?: boolean;
  /** @description Classes of the caller, on the first box. */
  className?: string;
  /** @description Id of the first box: what the trigger names in `aria-controls`. */
  uid?: string;
  /** @description Fields of `IDecafComponent`; the menu reads neither. */
  locale?: string;
  /** @description Fields of `IDecafComponent`; the menu reads neither. */
  refreshing?: boolean;
  /** @description Whether the host takes the dark palette class; default `true`. */
  enableDarkMode?: boolean;
  /** @description The row chosen; the menu asks to close first. */
  onSelect?: (item: IContextMenuItem) => void;
  /** @description The second action of a row; the menu stays open. */
  onAction?: (item: IContextMenuItem) => void;
  /** @description The menu asks to close. */
  onClose?: () => void;
  /** @description Optional projected row content; receives the item and its row state. */
  rowTemplate?: (
    item: IContextMenuItem,
    state: IContextMenuRowState
  ) => ReactNode;
  /** @description The projected area: a right click inside it opens the menu. */
  children?: ReactNode;
}

/**
 * @description Context menu with data-driven rows (`ngx-decaf-context-menu`).
 * @summary Opens on a right click on its projected area, on Shift+F10 or the ContextMenu key over
 * the focused element, and on a touch long press; without an area the caller opens it through
 * `open`, `point` or `anchor`. Rows may change while open. A row with `children` opens a box beside
 * it while the first box stays; search turns the first box into a filter field over a listbox;
 * shortcut keys, danger rows, dividers, a secondary row action and an optional `rowTemplate` are
 * supported.
 * @param {DecafContextMenuProps} props - Rows, placement, search and activity props.
 * @returns {React.ReactElement} The rendered menu and its area.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafContextMenu items={items} onSelect={(item) => run(item)}>
 *   <div>Right click here</div>
 * </DecafContextMenu>
 * ```
 */
export function DecafContextMenu({
  theme,
  open = false,
  items,
  label = "",
  labelParams,
  point = null,
  anchor = null,
  placement = "bottom",
  beside = false,
  searchable = false,
  disabled = false,
  className = "",
  uid,
  enableDarkMode = true,
  onSelect,
  onAction,
  onClose,
  rowTemplate,
  children,
}: DecafContextMenuProps): React.ReactElement {
  const resolvedTheme = mergeTheme<IContextMenuTheme>(
    contextMenuTheme,
    theme
  );
  const translate = useTranslate();
  const { isDarkMode } = useRgxBase({ enableDarkMode });
  const autoUid = useRef(`dcf-context-menu-${generateRandomValue()}`);
  const id = uid || autoUid.current;

  const rootRef = useRef<HTMLDivElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);
  const sideRef = useRef<HTMLDivElement | null>(null);
  const boxRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const shownRef = useRef<HTMLElement | null>(null);
  const returnToRef = useRef<HTMLElement | null>(null);
  const leavingRef = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined
  );
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined
  );
  const longPressPointRef = useRef<IContextMenuPoint | null>(null);
  const focusTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined
  );
  const aliveRef = useRef(true);
  const openedKeyRef = useRef<string | null>(null);
  const onCloseRef = useRef(onClose);
  const onSelectRef = useRef(onSelect);
  const onActionRef = useRef(onAction);
  onCloseRef.current = onClose;
  onSelectRef.current = onSelect;
  onActionRef.current = onAction;

  const [areaOpen, setAreaOpen] = useState(false);
  const [areaPoint, setAreaPoint] = useState<IContextMenuPoint | null>(null);
  const [path, setPath] = useState<readonly string[]>([]);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const activeRef = useRef(active);
  activeRef.current = active;
  const [place, setPlace] = useState<IContextMenuPlace | null>(null);
  const [markEl, setMarkEl] = useState<HTMLSpanElement | null>(null);
  const [sideEl, setSideEl] = useState<HTMLDivElement | null>(null);
  const setSideElement = useCallback((element: HTMLDivElement | null): void => {
    sideRef.current = element;
    setSideEl(element);
  }, []);

  const isOpen = open || areaOpen;
  const effectivePoint = areaPoint ?? point;
  const menuLabel = label || "component.context_menu.label";
  const searchPlaceholder = label || "component.context_menu.search";

  const labelOf = useCallback(
    (item: IContextMenuItem): string =>
      item.literal ? item.label : translate(item.label),
    [translate]
  );

  const rows = (() => {
    const term = query.trim().toLowerCase();
    if (!term) return items;
    return items.filter((item) =>
      labelOf(item).toLowerCase().includes(term)
    );
  })();

  const submenus: IContextMenuBox[] = [];
  {
    let list = items;
    for (let index = 0; index < path.length; index += 1) {
      const parent = list.find((item) => item.id === path[index]);
      if (!parent?.children) break;
      list = parent.children;
      submenus.push({ parent, items: list, level: index + 1 });
    }
  }

  const panelClass =
    placement === "top" && !effectivePoint
      ? resolvedTheme.panelTop
      : resolvedTheme.panel;

  const owns = useCallback((target: EventTarget | null): boolean => {
    if (!(target instanceof Element)) return false;
    const nested = target.closest(`[${ROOT_ATTRIBUTE}]`);
    return nested !== null && nested === rootRef.current;
  }, []);

  const isNativeContextMenu = (target: EventTarget | null): boolean => {
    if (!(target instanceof Element)) return false;
    return target.closest(`[${CONTEXT_MENU_NATIVE_ATTRIBUTE}]`) !== null;
  };

  const buttons = (level: number): HTMLButtonElement[] => {
    const root = rootRef.current;
    if (!root) return [];
    return Array.from(
      root.querySelectorAll<HTMLButtonElement>(
        `button[data-level="${level}"]:not(:disabled)`
      )
    ).filter((button) => button.closest(`[${ROOT_ATTRIBUTE}]`) === root);
  };

  const scrollActiveIntoView = (index: number): void => {
    const root = rootRef.current;
    if (!root) return;
    const option = Array.from(
      root.querySelectorAll<HTMLElement>("[data-context-menu-option]")
    ).find((element) => element.id === `${id}-option-${index}`);
    option?.scrollIntoView?.({ block: "nearest" });
  };

  const scheduleFocus = useCallback((action: () => void): void => {
    if (focusTimerRef.current !== undefined)
      clearTimeout(focusTimerRef.current);
    focusTimerRef.current = setTimeout(() => {
      focusTimerRef.current = undefined;
      if (aliveRef.current) action();
    }, 0);
  }, []);

  const clearLongPress = useCallback((): void => {
    if (longPressTimerRef.current !== undefined)
      clearTimeout(longPressTimerRef.current);
    longPressTimerRef.current = undefined;
    longPressPointRef.current = null;
  }, []);

  const close = useCallback((): void => {
    if (leavingRef.current !== undefined) clearTimeout(leavingRef.current);
    leavingRef.current = undefined;
    returnToRef.current?.focus();
    setAreaOpen(false);
    setAreaPoint(null);
    onCloseRef.current?.();
  }, []);

  const closeBox = (level: number): void => {
    const parent = path[level - 1];
    setPath(path.slice(0, level - 1));
    const row = buttons(level - 1).find(
      (button) => button.dataset.row === parent
    );
    (level === 1 && searchable ? searchRef.current : row)?.focus();
  };

  const openBox = (item: IContextMenuItem, level: number, focus: boolean): void => {
    if (leavingRef.current !== undefined) clearTimeout(leavingRef.current);
    leavingRef.current = undefined;
    setPath([...path.slice(0, level), item.id]);
    if (focus) scheduleFocus(() => buttons(level + 1)[0]?.focus());
  };

  const handleSelect = (
    item: IContextMenuItem,
    level: number,
    event: { stopPropagation: () => void; type?: string; detail?: number }
  ): void => {
    event.stopPropagation();
    if (item.disabled) return;
    if (item.children) {
      const keyboard =
        event.type === "keydown" || (event.detail ?? 1) === 0;
      openBox(item, level, keyboard);
      return;
    }
    close();
    onSelectRef.current?.(item);
  };

  const handleAction = (
    item: IContextMenuItem,
    event: React.MouseEvent
  ): void => {
    event.stopPropagation();
    onActionRef.current?.(item);
  };

  const handleHover = (
    item: IContextMenuItem,
    level: number,
    event: React.PointerEvent
  ): void => {
    if (event.pointerType === "touch") return;
    if (leavingRef.current !== undefined) clearTimeout(leavingRef.current);
    leavingRef.current = undefined;
    const next = [
      ...path.slice(0, level),
      ...(item.children && !item.disabled ? [item.id] : []),
    ];
    if (path.length <= level) setPath(next);
    else {
      leavingRef.current = setTimeout(() => {
        leavingRef.current = undefined;
        setPath(next);
      }, LEAVE_MS);
    }
  };

  const handleBoxEnter = (): void => {
    if (leavingRef.current !== undefined) clearTimeout(leavingRef.current);
    leavingRef.current = undefined;
  };

  const levelItems = (level: number): readonly IContextMenuItem[] => {
    if (level === 0) return items;
    return submenus.find((box) => box.level === level)?.items ?? [];
  };

  const handleLetterKey = (
    event: React.KeyboardEvent,
    level: number
  ): void => {
    if (searchable || event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.key.length !== 1 || !/^[a-zA-Z]$/.test(event.key)) return;
    const key = event.key.toLowerCase();
    const item = levelItems(level).find(
      (candidate) => !candidate.disabled && candidate.key?.toLowerCase() === key
    );
    if (!item) return;
    event.preventDefault();
    event.stopPropagation();
    handleSelect(item, level, {
      stopPropagation: () => undefined,
      type: "keydown",
      detail: 0,
    });
  };

  const handleKeydown = (
    event: React.KeyboardEvent,
    item: IContextMenuItem,
    level: number
  ): void => {
    const target = event.target as HTMLElement;
    const onAction = target.hasAttribute("data-context-menu-action");
    const levelButtons = buttons(level);
    const index = levelButtons.findIndex(
      (row) => row.dataset.row === item.id
    );
    switch (event.key) {
      case "ArrowDown":
        levelButtons[(index + 1) % levelButtons.length]?.focus();
        break;
      case "ArrowUp":
        levelButtons[
          (index - 1 + levelButtons.length) % levelButtons.length
        ]?.focus();
        break;
      case "Home":
        levelButtons[0]?.focus();
        break;
      case "End":
        levelButtons[levelButtons.length - 1]?.focus();
        break;
      case "ArrowRight":
        if (item.children && !onAction) openBox(item, level, true);
        else
          target.parentElement
            ?.querySelector<HTMLElement>("[data-context-menu-action]")
            ?.focus();
        break;
      case "ArrowLeft":
        if (onAction) levelButtons[index]?.focus();
        else if (level > 0) closeBox(level);
        else if (beside) close();
        break;
      case "Escape":
        if (level > 0) closeBox(level);
        else close();
        break;
      case "Enter":
      case " ":
        event.stopPropagation();
        return;
      default:
        handleLetterKey(event, level);
        return;
    }
    event.preventDefault();
    event.stopPropagation();
  };

  const handleSearch = (event: React.ChangeEvent<HTMLInputElement>): void => {
    setQuery(event.target.value);
    setActive(0);
    activeRef.current = 0;
    setPath([]);
  };

  const handleSearchKeydown = (
    event: React.KeyboardEvent<HTMLInputElement>
  ): void => {
    const item = rows[active];
    const field = event.currentTarget;
    let nextActive = active;
    switch (event.key) {
      case "ArrowDown":
        nextActive = rows.length ? (active + 1) % rows.length : 0;
        setActive(nextActive);
        activeRef.current = nextActive;
        break;
      case "ArrowUp":
        nextActive = rows.length
          ? (active - 1 + rows.length) % rows.length
          : 0;
        setActive(nextActive);
        activeRef.current = nextActive;
        break;
      case "Home":
        nextActive = 0;
        setActive(0);
        activeRef.current = 0;
        break;
      case "End":
        nextActive = Math.max(rows.length - 1, 0);
        setActive(nextActive);
        activeRef.current = nextActive;
        break;
      case "ArrowRight":
        if (!item?.children || field.selectionStart !== field.value.length)
          return;
        openBox(item, 0, true);
        break;
      case "Enter":
        if (item && !item.disabled) {
          if (item.children) openBox(item, 0, true);
          else {
            close();
            onSelectRef.current?.(item);
          }
        }
        break;
      case "Escape":
        close();
        break;
      default:
        return;
    }
    event.preventDefault();
    event.stopPropagation();
    scrollActiveIntoView(nextActive);
  };

  const fixedOrigin = (
    root: HTMLElement
  ): {
    x: number;
    y: number;
    scaleX: number;
    scaleY: number;
    width: number;
    height: number;
  } => {
    const probe = root.ownerDocument.createElement("span");
    probe.style.cssText =
      "position:fixed;left:0;top:0;width:0;height:0;margin:0;padding:0;border:0;visibility:hidden;pointer-events:none;";
    root.appendChild(probe);
    const zero = probe.getBoundingClientRect();
    probe.style.left = "1000px";
    probe.style.top = "1000px";
    const unit = probe.getBoundingClientRect();
    const scaleX = Math.abs(unit.left - zero.left) / 1000 || 1;
    const scaleY = Math.abs(unit.top - zero.top) / 1000 || 1;
    probe.style.left = "0px";
    probe.style.top = "0px";
    probe.style.right = "0px";
    probe.style.bottom = "0px";
    probe.style.width = "auto";
    probe.style.height = "auto";
    const block = probe.getBoundingClientRect();
    probe.remove();
    return {
      x: zero.left,
      y: zero.top,
      scaleX,
      scaleY,
      width: block.width > 0 ? block.width / scaleX : window.innerWidth,
      height: block.height > 0 ? block.height / scaleY : window.innerHeight,
    };
  };

  const placeBox = (box: HTMLElement, row: HTMLElement): void => {
    const rect = row.getBoundingClientRect();
    const origin = fixedOrigin(box);
    const left = (rect.left - origin.x) / origin.scaleX;
    const right = (rect.right - origin.x) / origin.scaleX;
    const top = (rect.top - origin.y) / origin.scaleY;
    const bottom = (rect.bottom - origin.y) / origin.scaleY;
    const { offsetWidth: width, offsetHeight: height } = box;
    const gap = 8;
    const after = right + gap;
    const before = left - gap - width;
    const besideBox =
      after + width <= origin.width - EDGE || before >= EDGE;
    const x =
      after + width <= origin.width - EDGE
        ? after
        : before >= EDGE
          ? before
          : left + 16;
    let y = besideBox ? top - 6 : bottom + 2;
    if (!besideBox && y + height > origin.height - EDGE)
      y = top - 2 - height;
    box.style.left = `${Math.max(
      EDGE,
      Math.min(x, origin.width - width - EDGE)
    )}px`;
    box.style.top = `${Math.max(
      EDGE,
      Math.min(y, origin.height - height - EDGE)
    )}px`;
  };

  const fitTop = (y: number): number => {
    const height =
      items.length * 34 +
      items.filter((item) => item.separatorBefore).length * 11 +
      (searchable ? 36 : 0) +
      20;
    const viewportHeight =
      typeof window === "undefined" ? 0 : window.innerHeight;
    return Math.max(EDGE, Math.min(y, viewportHeight - height));
  };

  const openAt = (nextPoint: IContextMenuPoint): void => {
    setAreaOpen(true);
    setAreaPoint(nextPoint);
  };

  useLayoutEffect(() => {
    if (!isOpen) {
      setPlace(null);
      return;
    }
    if (typeof window === "undefined") return;
    const root = rootRef.current;
    if (!root) return;
    const rect = effectivePoint
      ? {
          left: effectivePoint.x,
          top: fitTop(effectivePoint.y),
          width: 0,
          height: 0,
        }
      : anchor
        ? anchor.getBoundingClientRect()
        : { left: 0, top: 0, width: 0, height: 0 };
    const origin = fixedOrigin(root);
    const left = (rect.left - origin.x) / origin.scaleX;
    const top = (rect.top - origin.y) / origin.scaleY;
    const width = rect.width / origin.scaleX;
    const height = rect.height / origin.scaleY;
    const side =
      !effectivePoint &&
      rect.left + rect.width / 2 > window.innerWidth / 2
        ? "right-0"
        : "left-0";
    const next: IContextMenuPlace = {
      key: `${left}:${top}:${width}:${height}:${side}`,
      style: {
        left: `${left}px`,
        top: `${top}px`,
        width: `${width}px`,
        height: `${height}px`,
      },
      side,
    };
    setPlace((previous) =>
      previous && previous.key === next.key ? previous : next
    );
  }, [isOpen, effectivePoint, anchor, items, searchable]);

  useEffect(() => {
    if (!isOpen) {
      openedKeyRef.current = null;
      return;
    }
    if (!place) return;
    if (openedKeyRef.current === place.key) return;
    openedKeyRef.current = place.key;
    setPath([]);
    setQuery("");
    const checked = searchable
      ? items.findIndex((item) => item.checked)
      : -1;
    const nextActive = checked >= 0 ? checked : 0;
    setActive(nextActive);
    activeRef.current = nextActive;
    returnToRef.current = anchor
      ? (anchor.querySelector<HTMLElement>("button") ?? anchor)
      : document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    if (beside) return;
    scheduleFocus(() => {
      (searchRef.current ?? buttons(0)[0])?.focus();
      scrollActiveIntoView(activeRef.current);
    });
  }, [isOpen, place, searchable, items, beside, anchor, scheduleFocus]);

  useEffect(() => {
    if (!beside || !isOpen) return;
    const root = rootRef.current;
    if (!root) return;
    const outside = (event: Event): void => {
      const target = event.target as Node | null;
      if (!target) return;
      if (root.contains(target) || anchor?.contains(target)) return;
      close();
    };
    document.addEventListener("pointerdown", outside, true);
    return () => document.removeEventListener("pointerdown", outside, true);
  }, [beside, isOpen, anchor, close]);

  useEffect(() => {
    if (!isOpen) return;
    if (beside && sideEl && anchor) {
      if (shownRef.current !== sideEl) {
        shownRef.current = sideEl;
        (
          sideEl as HTMLElement & { showPopover?: () => void }
        ).showPopover?.();
      }
      placeBox(sideEl, anchor);
    }
    submenus.forEach((box) => {
      const element = boxRefs.current.get(box.parent.id);
      if (!element) return;
      const row = buttons(box.level - 1).find(
        (button) => button.dataset.row === box.parent.id
      );
      if (row?.parentElement) placeBox(element, row.parentElement);
    });
  });

  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
      if (leavingRef.current !== undefined)
        clearTimeout(leavingRef.current);
      if (focusTimerRef.current !== undefined)
        clearTimeout(focusTimerRef.current);
      clearLongPress();
    };
  }, [clearLongPress]);

  const handleAreaContextmenu = (event: React.MouseEvent): void => {
    if (!owns(event.target)) return;
    if (disabled || isNativeContextMenu(event.target)) return;
    event.preventDefault();
    event.stopPropagation();
    openAt({ x: event.clientX, y: event.clientY });
  };

  const handleAreaKeydown = (event: React.KeyboardEvent): void => {
    if (!owns(event.target) || disabled) return;
    const pointFromKey = contextMenuPoint(event.nativeEvent);
    if (
      !pointFromKey ||
      event.nativeEvent.defaultPrevented ||
      isNativeContextMenu(event.target)
    )
      return;
    event.preventDefault();
    event.stopPropagation();
    openAt(pointFromKey);
  };

  const handleAreaPointerDown = (event: React.PointerEvent): void => {
    if (event.pointerType !== "touch" || !owns(event.target)) return;
    if (disabled || isNativeContextMenu(event.target)) return;
    clearLongPress();
    const point = { x: event.clientX, y: event.clientY };
    longPressPointRef.current = point;
    longPressTimerRef.current = setTimeout(() => {
      longPressTimerRef.current = undefined;
      longPressPointRef.current = null;
      if (aliveRef.current && !disabled) openAt(point);
    }, LONG_PRESS_MS);
  };

  const handleAreaPointerMove = (event: React.PointerEvent): void => {
    const start = longPressPointRef.current;
    if (longPressTimerRef.current === undefined || !start) return;
    const distance = Math.hypot(
      event.clientX - start.x,
      event.clientY - start.y
    );
    if (distance > LONG_PRESS_TOLERANCE) clearLongPress();
  };

  const isImage = (icon: string): boolean =>
    /^(data:|blob:|https?:|\/)/.test(icon);

  const hasAction = (list: readonly IContextMenuItem[]): boolean =>
    list.some((item) => !!item.action);

  const isOpenBox = (item: IContextMenuItem, level: number): boolean =>
    path[level] === item.id;

  const rowRole = (item: IContextMenuItem, level: number): string => {
    if (searchable && level === 0) return "option";
    if (item.checked === undefined) return "menuitem";
    return item.radio ? "menuitemradio" : "menuitemcheckbox";
  };

  const renderRows = (
    list: readonly IContextMenuItem[],
    level: number
  ): ReactNode =>
    list.map((item, index) => {
      const listed = searchable && level === 0;
      const activeRow = listed && active === index;
      const state: IContextMenuRowState = {
        active: activeRow || isOpenBox(item, level),
        disabled: !!item.disabled,
        checked: item.checked,
        hasChildren: !!item.children,
        level,
      };
      return (
        <React.Fragment key={item.id}>
          {item.separatorBefore && !(listed && query) ? (
            <div
              className={resolvedTheme.divider}
              role={listed ? undefined : "separator"}
              aria-hidden={listed ? "true" : undefined}
            />
          ) : null}
          <div className={resolvedTheme.row} role="none">
            <button
              type="button"
              tabIndex={-1}
              className={`${resolvedTheme.item} ${
                item.danger ? resolvedTheme.danger : resolvedTheme.text
              } ${activeRow ? resolvedTheme.active : resolvedTheme.idle}`}
              role={rowRole(item, level)}
              id={listed ? `${id}-option-${index}` : undefined}
              data-context-menu-option={listed ? "" : undefined}
              aria-selected={listed ? !!item.checked : undefined}
              aria-checked={
                !listed && item.checked !== undefined
                  ? item.checked
                  : undefined
              }
              aria-haspopup={item.children ? "menu" : undefined}
              aria-expanded={
                item.children ? isOpenBox(item, level) : undefined
              }
              aria-keyshortcuts={item.key ?? undefined}
              data-level={level}
              data-row={item.id}
              disabled={!!item.disabled}
              onClick={(event) => handleSelect(item, level, event)}
              onKeyDown={(event) => handleKeydown(event, item, level)}
              onPointerEnter={(event) => handleHover(item, level, event)}
            >
              {rowTemplate ? (
                rowTemplate(item, state)
              ) : (
                <>
                  <span className={resolvedTheme.icon} aria-hidden="true">
                    {item.icon && isImage(item.icon) ? (
                      <img
                        className={resolvedTheme.image}
                        src={item.icon}
                        alt=""
                      />
                    ) : item.icon ? (
                      <DecafIcon name={item.icon} size="1em" />
                    ) : item.checked ? (
                      <DecafIcon name="check" size="1em" />
                    ) : null}
                  </span>
                  <span
                    className={resolvedTheme.label}
                    title={
                      item.title ??
                      (item.literal ? item.label : undefined)
                    }
                  >
                    {labelOf(item)}
                  </span>
                  {item.icon && item.checked ? (
                    <span className={resolvedTheme.trail} aria-hidden="true">
                      <DecafIcon name="check" size="1em" />
                    </span>
                  ) : null}
                  {item.key ? (
                    <span className={resolvedTheme.key} aria-hidden="true">
                      {item.key}
                    </span>
                  ) : null}
                  {item.children ? (
                    <span className={resolvedTheme.trail} aria-hidden="true">
                      <DecafIcon name="chevron-right" size="1em" />
                    </span>
                  ) : null}
                </>
              )}
            </button>
            {item.action ? (
              <button
                type="button"
                tabIndex={-1}
                data-context-menu-action=""
                className={resolvedTheme.action}
                role={
                  listed
                    ? "option"
                    : item.action.pressed === undefined
                      ? "menuitem"
                      : "menuitemcheckbox"
                }
                aria-selected={listed ? false : undefined}
                aria-checked={
                  !listed && item.action.pressed !== undefined
                    ? item.action.pressed
                    : undefined
                }
                aria-label={translate(
                  item.action.label,
                  item.action.params ?? {}
                )}
                onClick={(event) => handleAction(item, event)}
                onKeyDown={(event) => handleKeydown(event, item, level)}
              >
                <DecafIcon name={item.action.icon} size="1em" />
              </button>
            ) : hasAction(list) ? (
              <span
                className={resolvedTheme.actionSpace}
                aria-hidden="true"
              />
            ) : null}
          </div>
        </React.Fragment>
      );
    });

  const renderBoxes = (): ReactNode => (
    <div role="none" className="contents">
      {submenus.map((box) => (
        <div
          key={box.parent.id}
          ref={(element) => {
            if (element) boxRefs.current.set(box.parent.id, element);
            else boxRefs.current.delete(box.parent.id);
          }}
          className={resolvedTheme.submenu}
          role="menu"
          aria-label={
            box.parent.literal
              ? box.parent.label
              : translate(box.parent.label)
          }
          onPointerEnter={handleBoxEnter}
          onContextMenu={(event) => event.preventDefault()}
        >
          {renderRows(box.items, box.level)}
        </div>
      ))}
    </div>
  );

  const menuContent = (
    <>
      {searchable ? (
        <>
          <div className={resolvedTheme.searchWrap}>
            <span
              className={resolvedTheme.searchGlyph}
              aria-hidden="true"
            >
              <DecafIcon name="search" size="1em" />
            </span>
            <input
              ref={searchRef}
              type="text"
              role="combobox"
              spellCheck={false}
              autoComplete="off"
              aria-expanded={true}
              className={resolvedTheme.search}
              value={query}
              placeholder={translate(searchPlaceholder, labelParams ?? {})}
              aria-label={translate(searchPlaceholder, labelParams ?? {})}
              aria-controls={`${id}-list`}
              aria-activedescendant={
                rows[active] ? `${id}-option-${active}` : undefined
              }
              onChange={handleSearch}
              onKeyDown={handleSearchKeydown}
            />
          </div>
          <div
            className={resolvedTheme.list}
            role="listbox"
            id={`${id}-list`}
            aria-label={translate(menuLabel, labelParams ?? {})}
          >
            {renderRows(rows, 0)}
          </div>
          {!rows.length ? (
            <p className={resolvedTheme.empty} role="status">
              {translate("component.context_menu.empty")}
            </p>
          ) : null}
        </>
      ) : (
        renderRows(rows, 0)
      )}
      {renderBoxes()}
    </>
  );

  return (
    <div
      ref={rootRef}
      data-dcf-context-menu=""
      className={`contents${
        isDarkMode ? ` ${ReactEngineKeys.DARK_PALETTE_CLASS}` : ""
      }`}
    >
      <div
        className="contents"
        onContextMenu={handleAreaContextmenu}
        onKeyDown={handleAreaKeydown}
        onPointerDown={handleAreaPointerDown}
        onPointerUp={clearLongPress}
        onPointerCancel={clearLongPress}
        onPointerMove={handleAreaPointerMove}
      >
        {children}
      </div>
      {isOpen && beside ? (
        <div
          ref={setSideElement}
          popover="manual"
          className={`${resolvedTheme.submenu} ${resolvedTheme.side} ${className}`.trim()}
          role="menu"
          id={id}
          aria-label={translate(menuLabel, labelParams ?? {})}
          onContextMenu={(event) => event.preventDefault()}
        >
          {renderRows(rows, 0)}
          {renderBoxes()}
        </div>
      ) : null}
      {isOpen && !beside ? (
        <span
          ref={setMarkEl}
          className={resolvedTheme.mark}
          style={place?.style}
        >
          {place ? (
            <DecafDropdown
              isOpen={isOpen}
              id={id}
              role={searchable ? "dialog" : "menu"}
              ariaLabel={translate(menuLabel, labelParams ?? {})}
              anchor={markEl}
              baseClassName={`${panelClass} ${place.side}`}
              className={className}
              enableDarkMode={enableDarkMode}
              onClose={close}
            >
              {menuContent}
            </DecafDropdown>
          ) : null}
        </span>
      ) : null}
    </div>
  );
}
