import { useCallback, useEffect, useRef, useState } from "react";
import {
  UIMediaBreakPoints,
  type UIMediaBreakPointsType,
} from "@decaf-ts/ui-decorators";
import type { RgxFormParent } from "../engine/form-controls.js";

/**
 * @description Options accepted by {@link useRgxParent}.
 * @summary Carries pagination, layout, child metadata and parent form context
 * for container components.
 * @interface IRgxParentOptions
 * @memberOf module:for-react
 */
export interface IRgxParentOptions {
  page?: number;
  pages?: number | unknown[];
  parentForm?: RgxFormParent;
  children?: unknown[];
  cols?: number | string[];
  rows?: number | string[] | Record<string, unknown>[];
  cardBody?: "default" | "small" | "blank";
  cardType?: "clear" | "shadow";
  breakpoint?: UIMediaBreakPointsType | string;
  match?: boolean;
}

/**
 * @description Result returned by {@link useRgxParent}.
 * @summary Exposes the normalised inputs plus the active page resolution
 * state and the page transition helper.
 * @interface IRgxParent
 * @memberOf module:for-react
 */
export interface IRgxParent {
  page: number;
  pages: number | unknown[];
  parentForm?: RgxFormParent;
  children: unknown[];
  cols: number | string[];
  rows: number | string[] | Record<string, unknown>[];
  cardBody: "default" | "small" | "blank";
  cardType: "clear" | "shadow";
  breakpoint: UIMediaBreakPointsType | string;
  match: boolean;
  activePage: unknown;
  activeIndex: number;
  preloadCards: unknown[];
  getActivePage(page: number, firstClick?: boolean): unknown;
}

/**
 * @description React hook replacing the for-angular parent-component directive.
 * @summary Exposes pagination, layout and parent-form inputs with their
 * defaults, and resolves the active page content: `getActivePage` returns the
 * child immediately, copies it into `activePage` after 25 ms and updates
 * `activeIndex`; a repeated request for the same page returns the cached
 * `activePage`, and the pending timer is cleared on unmount.
 * @param {IRgxParentOptions} [options={}] - Parent container options.
 * @return {IRgxParent} The parent hook surface.
 * @memberOf module:for-react
 */
export function useRgxParent(options: IRgxParentOptions = {}): IRgxParent {
  const {
    page = 1,
    pages = 1,
    parentForm,
    children = [],
    cols = 1,
    rows = 1,
    cardBody = "default",
    cardType = "clear",
    breakpoint = UIMediaBreakPoints.MEDIUM,
    match = false,
  } = options;
  const [activePage, setActivePage] = useState<unknown>(undefined);
  const [activeIndex, setActiveIndex] = useState<number>(1);
  const [preloadCards, setPreloadCards] = useState<unknown[]>(
    () => new Array(1)
  );
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeIndexRef = useRef<number>(activeIndex);
  const activePageRef = useRef<unknown>(activePage);
  activePageRef.current = activePage;

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearTimer();
  }, [clearTimer]);

  const getActivePage = useCallback(
    (pageIndex: number, firstClick: boolean = true): unknown => {
      const childrenList = (children ?? []) as unknown[];
      if (firstClick || activeIndexRef.current !== pageIndex) {
        const content = childrenList[pageIndex];
        setActivePage(undefined);
        activePageRef.current = undefined;
        setPreloadCards([...new Array(1)]);
        clearTimer();
        timerRef.current = setTimeout(() => {
          timerRef.current = null;
          const next = {
            ...(childrenList[pageIndex] as Record<string, unknown>),
          };
          activePageRef.current = next;
          setActivePage(next);
        }, 25);
        activeIndexRef.current = pageIndex;
        setActiveIndex(pageIndex);
        if (content) return content;
        return undefined;
      }
      return activePageRef.current;
    },
    [children, clearTimer]
  );

  return {
    page,
    pages,
    parentForm,
    children,
    cols,
    rows,
    cardBody,
    cardType,
    breakpoint,
    match,
    activePage,
    activeIndex,
    preloadCards,
    getActivePage,
  };
}
