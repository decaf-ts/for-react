/**
 * @module lib/directives/virtual-for
 * @description Virtual list component that draws only the rows around the viewport of a scroll
 * container.
 * @summary React counterpart of the for-angular `*dcfVirtualFor` structural directive. The
 * consumer keeps the row markup through a render function; the component renders its window
 * inside the scroll container, with spacer elements above, below and between non-contiguous rows
 * so scrolling stays stable once rows are measured. Heights start from the estimate and are
 * replaced by the measured height of each key (by {@link VirtualRowObserver}). The scroll
 * container is found automatically (nearest scrollable ancestor, including `ion-content`, whose
 * real scroller is its `getScrollElement()` or its shadow `.inner-scroll`) and can be overridden
 * through `scroller`. Rows are keyed, so a filter or sort keeps the DOM node and measured height
 * of every surviving key; the row holding keyboard focus stays rendered while the window moves
 * away. `scrollTo(key)` scrolls the container to a row by key.
 */
import React, {
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  VIRTUAL_FOR_DEFAULT_ESTIMATE,
  VIRTUAL_FOR_DEFAULT_OVERSCAN,
  VIRTUAL_FOR_FALLBACK_VIEWPORT,
} from "./config.js";
import type {
  IVirtualForContext,
  IVirtualForRow,
  IVirtualForSpacerGap,
  VirtualKeyFn,
} from "./config.js";
import { VirtualRowObserver, rowHeight, rowOffset, windowRange } from "./virtual-list.js";
import type { IVirtualWindow, VirtualEstimate } from "./virtual-list.js";

/**
 * @description Imperative handle exposed by {@link DecafVirtualFor}.
 * @interface DecafVirtualForHandle
 * @memberOf module:lib/directives/virtual-for
 */
export interface DecafVirtualForHandle {
  /**
   * @description Scrolls the container so the row with the given key starts at its top.
   * @summary Computes the row offset from the measured heights and the estimate, sets the
   * container `scrollTop` and re-renders the window around it. An unknown key leaves the scroll
   * untouched.
   * @param {string} key - Key of the row to reveal.
   * @return {boolean} `true` when the key exists and a scroll container is resolved.
   */
  scrollTo(key: string): boolean;
}

/**
 * @description Public props accepted by {@link DecafVirtualFor}.
 * @summary Keeps the for-angular directive inputs (`items`, `keyOf`, `estimate`, `overscan`,
 * `scroller`); the embedded row template becomes the `children` render function receiving the
 * rendered row and its context (`$implicit`, `index`, `key`).
 * @template T - Row item type.
 * @interface DecafVirtualForProps
 * @memberOf module:lib/directives/virtual-for
 */
export interface DecafVirtualForProps<T> {
  /** @description Rows to render, in order. */
  items?: readonly T[] | null | undefined;
  /** @description Key of one row; keys must be unique. Defaults to the row position. */
  keyOf?: VirtualKeyFn<T>;
  /** @description Height assumed for a row not measured yet (px or function); default `40`. */
  estimate?: VirtualEstimate;
  /** @description Pixels kept rendered above and below the viewport; default `160`. */
  overscan?: number;
  /** @description Scroll container override. When absent the nearest scrollable ancestor is used. */
  scroller?: HTMLElement | null;
  /** @description Row render function; the returned element receives the row measurement ref. */
  children: (
    row: IVirtualForRow<T>,
    context: IVirtualForContext<T>
  ) => React.ReactElement;
  /** @description React 19 ref exposing {@link DecafVirtualForHandle}. */
  ref?: React.Ref<DecafVirtualForHandle>;
}

interface IVirtualFocusElement {
  element: HTMLElement;
  key: string;
}

interface IVirtualForApi {
  syncScroll(): void;
  refreshViewport(): void;
  updateFocus(): void;
  reportHeight(key: string, height: number): void;
  scheduleSlotsOffset(): void;
}

function isDocumentScroller(scroller: HTMLElement): boolean {
  const doc = scroller.ownerDocument;
  return !!doc && (scroller === doc.scrollingElement || scroller === doc.documentElement);
}

function innerScroller(element: HTMLElement): HTMLElement {
  return (
    element.shadowRoot?.querySelector<HTMLElement>(".inner-scroll") ?? element
  );
}

function parentElementOf(element: HTMLElement): HTMLElement | null {
  if (element.parentElement) return element.parentElement;
  const root = element.getRootNode?.();
  if (root && root !== element.ownerDocument && "host" in root)
    return (root as ShadowRoot).host as HTMLElement;
  return null;
}

function isScrollable(element: HTMLElement): boolean {
  const view = element.ownerDocument?.defaultView;
  const overflow = view?.getComputedStyle?.(element)?.overflowY ?? "";
  return overflow === "auto" || overflow === "scroll" || overflow === "overlay";
}

function borderTop(element: HTMLElement): number {
  const style = element.ownerDocument?.defaultView?.getComputedStyle?.(element);
  return parseFloat(style?.borderTopWidth ?? "") || 0;
}

function gapsFor(
  rows: readonly IVirtualForRow<unknown>[],
  total: number
): IVirtualForSpacerGap[] {
  if (!rows.length) return [];
  const gaps: IVirtualForSpacerGap[] = [
    { at: 0, height: Math.max(0, rows[0].top) },
  ];
  for (let index = 1; index < rows.length; index += 1) {
    const previous = rows[index - 1];
    const height = rows[index].top - (previous.top + previous.height);
    if (height > 0) gaps.push({ at: index, height });
  }
  const last = rows[rows.length - 1];
  gaps.push({
    at: rows.length,
    height: Math.max(0, total - (last.top + last.height)),
  });
  return gaps;
}

/**
 * @description Renders only the rows that sit around the viewport of a scroll container.
 * @summary Used instead of a plain list map for long lists of variable-height rows. The
 * consumer renders each visible row through `children`; the returned element is measured and
 * must forward its ref to its root DOM element (intrinsic elements do). Spacer elements carry
 * `data-dcf-virtual-spacer` and `aria-hidden="true"`; rows keep their identity by key. The
 * focused row is kept rendered even when the scroll moves its window away; `scrollTo(key)`
 * moves the container to a row by key through the exposed handle.
 * @template T - Row item type.
 * @param {DecafVirtualForProps<T>} props - Rows, key function, sizing and row render props.
 * @returns {React.ReactElement} The windowed rows and spacers as a fragment.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <div className="h-72 overflow-y-auto">
 *   <DecafVirtualFor
 *     items={rows}
 *     keyOf={(row) => row.id}
 *     estimate={48}
 *   >
 *     {(row) => (
 *       <div style={{ height: row.item.height }}>{row.item.label}</div>
 *     )}
 *   </DecafVirtualFor>
 * </div>
 * ```
 */
export function DecafVirtualFor<T = unknown>({
  items: inputItems,
  keyOf,
  estimate = VIRTUAL_FOR_DEFAULT_ESTIMATE,
  overscan = VIRTUAL_FOR_DEFAULT_OVERSCAN,
  scroller: scrollerProp,
  children,
  ref,
}: DecafVirtualForProps<T>): React.ReactElement {
  const items = useMemo<readonly T[]>(
    () => inputItems ?? [],
    [inputItems]
  );
  const keys = useMemo<string[]>(
    () =>
      items.map((item, index) =>
        String(keyOf ? keyOf(item, index) : index)
      ),
    [items, keyOf]
  );

  const [scrollTop, setScrollTop] = useState(0);
  const [viewport, setViewport] = useState(0);
  const [measured, setMeasured] = useState<ReadonlyMap<string, number>>(
    () => new Map()
  );
  const [focusedKey, setFocusedKey] = useState<string | null>(null);
  const [leadingSpacer, setLeadingSpacer] = useState<HTMLDivElement | null>(
    null
  );

  const propsRef = useRef({
    keys,
    estimate,
    scroller: scrollerProp,
    measured,
    focusedKey,
  });
  propsRef.current = {
    keys,
    estimate,
    scroller: scrollerProp,
    measured,
    focusedKey,
  };

  const scrollerRef = useRef<HTMLElement | null>(null);
  const slotsOffsetRef = useRef(0);
  const slotsOffsetPendingRef = useRef(false);
  const aliveRef = useRef(false);
  const pendingContentRef = useRef<HTMLElement | null>(null);
  const scrollTargetRef = useRef<EventTarget | null>(null);
  const scrollListenerRef = useRef<(() => void) | null>(null);
  const resizeListenerRef = useRef<(() => void) | null>(null);
  const rowElementsRef = useRef(new Map<string, Element>());
  const rowRefCallbacksRef = useRef(new Map<string, (el: Element | null) => void>());
  const focusedElementRef = useRef<IVirtualFocusElement | null>(null);

  const windowBox = useMemo<IVirtualWindow>(
    () =>
      windowRange(
        keys,
        measured,
        estimate,
        scrollTop,
        viewport || VIRTUAL_FOR_FALLBACK_VIEWPORT,
        overscan
      ),
    [keys, measured, estimate, scrollTop, viewport, overscan]
  );

  const rows = useMemo<IVirtualForRow<T>[]>(() => {
    const indices = new Set<number>();
    for (let index = windowBox.start; index < windowBox.end; index += 1)
      indices.add(index);
    if (focusedKey !== null) {
      const at = keys.indexOf(focusedKey);
      if (at >= 0) indices.add(at);
    }
    return Array.from(indices)
      .sort((left, right) => left - right)
      .map((index) => {
        const key = keys[index];
        return {
          index,
          key,
          item: items[index],
          top: rowOffset(keys, measured, estimate, index),
          height: rowHeight(key, index, measured, estimate),
        };
      });
  }, [keys, items, windowBox, focusedKey, measured, estimate]);

  const gaps = useMemo(
    () => gapsFor(rows, windowBox.total),
    [rows, windowBox.total]
  );

  const apiRef = useRef<IVirtualForApi>({
    syncScroll: () => undefined,
    refreshViewport: () => undefined,
    updateFocus: () => undefined,
    reportHeight: () => undefined,
    scheduleSlotsOffset: () => undefined,
  });

  const reportHeight = (key: string, height: number): void => {
    setMeasured((current) => {
      if (current.get(key) === height) return current;
      return new Map(current).set(key, height);
    });
  };

  const refreshViewport = (): void => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const doc = scroller.ownerDocument;
    const height = isDocumentScroller(scroller)
      ? (doc?.defaultView?.innerHeight ?? 0)
      : scroller.clientHeight;
    if (height && height !== viewport)
      setViewport((current) => (height !== current ? height : current));
  };

  const measureSlotsOffset = (scroller: HTMLElement): void => {
    const slot = leadingSpacer;
    if (!slot || !slot.parentNode || slot.isConnected === false) return;
    const slotRect = slot.getBoundingClientRect?.();
    if (!slotRect) return;
    if (!slotRect.width && !slotRect.height && !slotRect.left && !slotRect.top)
      return;
    const documentScroller = isDocumentScroller(scroller);
    const scrollerTop = documentScroller
      ? 0
      : (scroller.getBoundingClientRect?.().top ?? 0) + borderTop(scroller);
    const offset = slotRect.top - scrollerTop + scroller.scrollTop;
    if (!Number.isFinite(offset)) return;
    slotsOffsetRef.current = offset;
  };

  const syncScroll = (): void => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const top = Math.max(0, scroller.scrollTop - slotsOffsetRef.current);
    setScrollTop((current) => (top !== current ? top : current));
    apiRef.current.scheduleSlotsOffset();
  };

  const scheduleSlotsOffset = (): void => {
    if (slotsOffsetPendingRef.current) return;
    slotsOffsetPendingRef.current = true;
    const view = leadingSpacer?.ownerDocument?.defaultView;
    const refresh = () => {
      slotsOffsetPendingRef.current = false;
      if (!aliveRef.current) return;
      const scroller = scrollerRef.current;
      if (!scroller) return;
      const before = slotsOffsetRef.current;
      measureSlotsOffset(scroller);
      if (before !== slotsOffsetRef.current) {
        const top = Math.max(
          0,
          scroller.scrollTop - slotsOffsetRef.current
        );
        setScrollTop((current) => (top !== current ? top : current));
      }
    };
    if (view?.requestAnimationFrame && view.setTimeout)
      view.requestAnimationFrame(() => view.setTimeout(refresh, 0));
    else setTimeout(refresh, 0);
  };

  const updateFocus = (): void => {
    const doc = leadingSpacer?.ownerDocument ?? document;
    const active = (doc?.activeElement as HTMLElement | null) ?? null;
    let key: string | null = null;
    if (active) {
      for (const [rowKey, element] of rowElementsRef.current) {
        if (element === active || element.contains(active)) {
          key = rowKey;
          focusedElementRef.current = { element: active, key: rowKey };
          break;
        }
      }
    }
    if (!key) focusedElementRef.current = null;
    setFocusedKey((current) => (key !== current ? key : current));
  };

  apiRef.current = {
    syncScroll,
    refreshViewport,
    updateFocus,
    reportHeight,
    scheduleSlotsOffset,
  };

  const detachScroller = (): void => {
    const scrollListener = scrollListenerRef.current;
    if (scrollListener && scrollTargetRef.current)
      scrollTargetRef.current.removeEventListener("scroll", scrollListener);
    const resizeListener = resizeListenerRef.current;
    if (resizeListener) {
      const view = scrollerRef.current?.ownerDocument?.defaultView ?? window;
      view?.removeEventListener("resize", resizeListener);
    }
    scrollListenerRef.current = null;
    resizeListenerRef.current = null;
    scrollTargetRef.current = null;
  };

  const selectScroller = (scroller: HTMLElement | null): void => {
    pendingContentRef.current = null;
    if (scrollerRef.current === scroller) {
      apiRef.current.syncScroll();
      return;
    }
    detachScroller();
    scrollerRef.current = scroller;
    if (!scroller) return;
    const doc = scroller.ownerDocument;
    const view = doc?.defaultView ?? null;
    const documentScroller = isDocumentScroller(scroller);
    const onScroll = () => apiRef.current.syncScroll();
    scrollListenerRef.current = onScroll;
    scrollTargetRef.current = documentScroller && view ? view : scroller;
    scrollTargetRef.current.addEventListener("scroll", onScroll, {
      passive: true,
    });
    const onResize = () => {
      apiRef.current.refreshViewport();
      apiRef.current.syncScroll();
    };
    resizeListenerRef.current = onResize;
    view?.addEventListener("resize", onResize, { passive: true });
    apiRef.current.refreshViewport();
    apiRef.current.syncScroll();
  };

  const resolveContentScroller = (element: HTMLElement): boolean => {
    const get = (
      element as HTMLElement & { getScrollElement?: () => unknown }
    ).getScrollElement;
    const inner = innerScroller(element);
    const isContent =
      element.tagName === "ION-CONTENT" ||
      typeof get === "function" ||
      inner !== element;
    if (!isContent) return false;
    if (typeof get === "function") {
      let result: unknown;
      try {
        result = get.call(element);
      } catch {
        selectScroller(inner);
        return true;
      }
      if (result && typeof (result as PromiseLike<unknown>).then === "function") {
        pendingContentRef.current = element;
        const pending = element;
        void Promise.resolve(result as PromiseLike<unknown>).then(
          (resolved) => {
            if (!aliveRef.current || pendingContentRef.current !== pending)
              return;
            selectScroller(
              (resolved as HTMLElement | null | undefined) ??
                innerScroller(pending)
            );
          },
          () => {
            if (!aliveRef.current || pendingContentRef.current !== pending)
              return;
            selectScroller(innerScroller(pending));
          }
        );
        return true;
      }
      selectScroller((result as HTMLElement | null | undefined) ?? inner);
      return true;
    }
    selectScroller(inner);
    return true;
  };

  const resolveScroller = (anchor: HTMLElement): void => {
    const explicit = propsRef.current.scroller;
    if (explicit) {
      selectScroller(explicit);
      return;
    }
    let current: HTMLElement | null = anchor.parentElement;
    while (current) {
      if (resolveContentScroller(current)) return;
      if (isScrollable(current)) {
        selectScroller(current);
        return;
      }
      current = parentElementOf(current);
    }
    const doc = anchor.ownerDocument;
    selectScroller(
      (doc?.scrollingElement as HTMLElement | null) ??
        doc?.documentElement ??
        null
    );
  };

  const observerRef = useRef<VirtualRowObserver | null>(null);
  if (!observerRef.current) {
    observerRef.current = new VirtualRowObserver({
      height: (key, height) => apiRef.current.reportHeight(key, height),
      viewport: () => apiRef.current.refreshViewport(),
    });
  }

  const registerRowElement = (key: string, element: Element | null): void => {
    const current = rowElementsRef.current.get(key);
    if (element) {
      rowElementsRef.current.set(key, element);
    } else if (current && !current.isConnected) {
      rowElementsRef.current.delete(key);
    } else if (current === undefined) {
      rowElementsRef.current.delete(key);
    }
  };

  const rowRefFor = (key: string): ((el: Element | null) => void) => {
    let callback = rowRefCallbacksRef.current.get(key);
    if (!callback) {
      callback = (el: Element | null) => registerRowElement(key, el);
      rowRefCallbacksRef.current.set(key, callback);
    }
    return callback;
  };

  const scrollTo = (key: string): boolean => {
    const current = propsRef.current;
    const index = current.keys.indexOf(key);
    const scroller = scrollerRef.current;
    if (index < 0 || !scroller) return false;
    measureSlotsOffset(scroller);
    scroller.scrollTop =
      slotsOffsetRef.current +
      rowOffset(
        current.keys,
        current.measured,
        current.estimate,
        index
      );
    apiRef.current.syncScroll();
    return true;
  };

  useImperativeHandle(ref, () => ({ scrollTo }));

  useEffect(() => {
    aliveRef.current = true;
    const doc = leadingSpacer?.ownerDocument ?? document;
    const focusIn = () => apiRef.current.updateFocus();
    const focusOut = () =>
      queueMicrotask(() => {
        if (aliveRef.current) apiRef.current.updateFocus();
      });
    doc?.addEventListener("focusin", focusIn);
    doc?.addEventListener("focusout", focusOut);
    return () => {
      aliveRef.current = false;
      pendingContentRef.current = null;
      detachScroller();
      observerRef.current?.disconnect();
      doc?.removeEventListener("focusin", focusIn);
      doc?.removeEventListener("focusout", focusOut);
      rowElementsRef.current.clear();
      rowRefCallbacksRef.current.clear();
    };
  }, []);

  useEffect(() => {
    if (scrollerProp) selectScroller(scrollerProp);
    else if (leadingSpacer) resolveScroller(leadingSpacer);
  }, [scrollerProp, leadingSpacer]);

  useEffect(() => {
    const allowed = new Set(keys);
    let stale = false;
    for (const key of measured.keys()) {
      if (!allowed.has(key)) {
        stale = true;
        break;
      }
    }
    if (!stale) return;
    const next = new Map<string, number>();
    for (const [key, height] of measured)
      if (allowed.has(key)) next.set(key, height);
    setMeasured(next);
  }, [keys]);

  useLayoutEffect(() => {
    const renderedKeys = new Set(rows.map((row) => row.key));
    for (const key of Array.from(rowElementsRef.current.keys())) {
      if (!renderedKeys.has(key)) rowElementsRef.current.delete(key);
    }
    for (const key of Array.from(rowRefCallbacksRef.current.keys())) {
      if (!renderedKeys.has(key)) rowRefCallbacksRef.current.delete(key);
    }
    const scroller = scrollerRef.current;
    const documentScroller =
      !!scroller && isDocumentScroller(scroller);
    observerRef.current?.sync(
      documentScroller ? undefined : (scroller ?? undefined),
      Array.from(rowElementsRef.current.entries()).map(
        ([key, element]) => [element, key] as const
      )
    );
    apiRef.current.scheduleSlotsOffset();
    const focused = focusedElementRef.current;
    if (
      focused &&
      focused.element.isConnected &&
      focused.element.ownerDocument?.activeElement !== focused.element
    ) {
      focused.element.focus({ preventScroll: true });
    }
  });

  const gapByAt = new Map(gaps.map((gap) => [gap.at, gap]));
  const nodes: React.ReactNode[] = [];
  rows.forEach((row, index) => {
    const leading = gapByAt.get(index);
    if (leading) {
      nodes.push(
        <div
          key={`spacer-${index}`}
          aria-hidden="true"
          data-dcf-virtual-spacer=""
          ref={index === 0 ? setLeadingSpacer : undefined}
          style={{ height: `${leading.height}px` }}
        />
      );
    }
    const content = children(row, {
      $implicit: row.item,
      index: row.index,
      key: row.key,
    });
    const originalRef = (
      content as unknown as { props?: { ref?: React.Ref<Element> } }
    ).props?.ref;
    const rowCallback = rowRefFor(row.key);
    const mergedRef = (element: Element | null): void => {
      rowCallback(element);
      if (typeof originalRef === "function")
        originalRef(element as Element & never);
      else if (originalRef && typeof originalRef === "object")
        (originalRef as React.MutableRefObject<Element | null>).current =
          element;
    };
    nodes.push(
      <React.Fragment key={`row-${row.key}`}>
        {React.cloneElement(content, { ref: mergedRef } as never)}
      </React.Fragment>
    );
  });
  const trailing = gapByAt.get(rows.length);
  if (trailing) {
    nodes.push(
      <div
        key={`spacer-${rows.length}`}
        aria-hidden="true"
        data-dcf-virtual-spacer=""
        style={{ height: `${trailing.height}px` }}
      />
    );
  }
  return <>{nodes}</>;
}
