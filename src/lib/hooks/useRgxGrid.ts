/**
 * @module hooks/useRgxGrid
 * @description React hook port of UIKit's `Margin` grid behaviour.
 * @summary Returns a ref callback that groups the host's direct children into visual rows and
 * toggles the classes consumed by `grid.css`: `dcf-grid-margin` on every child not in the first
 * row and `dcf-first-column` on the first child of each row (the last child when `document.dir`
 * is `rtl`). An attribute-form host also receives the base `dcf-grid` class.
 */
import { useCallback, useEffect, useRef } from "react";
import {
  FIRST_COLUMN_CLASS,
  GRID_CLASS,
  GRID_MARGIN_CLASS,
  GRID_SKIP_SELECTORS,
} from "../directives/grid/constants.js";
import { getRows } from "../directives/grid/helpers.js";

export { FIRST_COLUMN_CLASS, GRID_CLASS, GRID_MARGIN_CLASS, GRID_SKIP_SELECTORS } from "../directives/grid/constants.js";
export { getRows } from "../directives/grid/helpers.js";
export type { IGridOffset, IGridRowItem } from "../directives/grid/interfaces.js";

/**
 * @description Applies UIKit's grid `Margin` behaviour to a host element through a ref callback.
 * @summary When the host does not match any {@link GRID_SKIP_SELECTORS} selector it adds
 * {@link GRID_CLASS}, observes `childList` mutations (`childList: true`, `subtree: false`) and
 * resizes of the host and its direct children, batches reclassification into one
 * `requestAnimationFrame` and toggles the row classes per batch. A host matching a skip selector
 * receives no class and no observers. Missing `MutationObserver` or `ResizeObserver`
 * implementations are skipped; detach or unmount disconnects the observers and cancels the
 * pending frame. On the server without `window` nothing runs during render.
 * @return {(host: HTMLElement | null) => void | (() => void)} Ref callback for the grid host.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * const gridRef = useRgxGrid();
 * return <div ref={gridRef}>...</div>;
 * ```
 */
export function useRgxGrid(): (host: HTMLElement | null) => void | (() => void) {
  const cleanupRef = useRef<(() => void) | null>(null);

  const detach = useCallback((): void => {
    cleanupRef.current?.();
    cleanupRef.current = null;
  }, []);

  useEffect(() => detach, [detach]);

  return useCallback(
    (host: HTMLElement | null): void | (() => void) => {
      detach();
      if (!host || typeof window === "undefined" || typeof document === "undefined") {
        return;
      }
      if (GRID_SKIP_SELECTORS.some((selector) => host.matches(selector))) {
        return;
      }
      host.classList.add(GRID_CLASS);

      let frame: number | null = null;
      let mutationObserver: MutationObserver | undefined;
      let resizeObserver: ResizeObserver | undefined;

      const update = (): void => {
        if (!host.isConnected) return;
        const rows = getRows(
          Array.from(host.children) as unknown as Array<{
            offsetTop: number;
            offsetLeft: number;
            offsetHeight: number;
            offsetWidth: number;
            offsetParent: object | null;
            classList: DOMTokenList;
            isConnected?: boolean;
          }>
        ) as unknown as HTMLElement[][];
        const rtl = document.dir === "rtl";
        for (const [index, row] of rows.entries()) {
          const first = row[rtl ? row.length - 1 : 0];
          for (const el of row) {
            el.classList.toggle(GRID_MARGIN_CLASS, index > 0);
            el.classList.toggle(FIRST_COLUMN_CLASS, el === first);
          }
        }
      };

      const scheduleUpdate = (): void => {
        if (frame !== null) return;
        frame = requestAnimationFrame(() => {
          frame = null;
          update();
        });
      };

      const retargetResizeObserver = (): void => {
        if (typeof ResizeObserver !== "function") return;
        resizeObserver ??= new ResizeObserver(() => scheduleUpdate());
        resizeObserver.disconnect();
        resizeObserver.observe(host);
        for (const child of Array.from(host.children)) {
          resizeObserver.observe(child);
        }
      };

      if (typeof MutationObserver === "function") {
        mutationObserver = new MutationObserver(() => {
          retargetResizeObserver();
          scheduleUpdate();
        });
        mutationObserver.observe(host, { childList: true, subtree: false });
      }
      retargetResizeObserver();
      scheduleUpdate();

      const cleanup = (): void => {
        mutationObserver?.disconnect();
        resizeObserver?.disconnect();
        if (frame !== null) {
          cancelAnimationFrame(frame);
          frame = null;
        }
      };
      cleanupRef.current = cleanup;
      return cleanup;
    },
    [detach]
  );
}
