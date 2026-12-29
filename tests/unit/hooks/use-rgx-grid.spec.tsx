/**
 * @module tests/unit/hooks/use-rgx-grid.spec
 * @description Proves `getRows` and the `useRgxGrid` hook: row grouping over metric stubs,
 * base class addition, row class toggling (LTR and RTL), skip guard both sides, observer
 * teardown, missing observers, disconnected hosts and server rendering without `window`.
 */
import React from "react";
import { act, renderHook } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  FIRST_COLUMN_CLASS,
  GRID_CLASS,
  GRID_MARGIN_CLASS,
  GRID_SKIP_SELECTORS,
  getRows,
  useRgxGrid,
  type IGridRowItem,
} from "../../../src/lib/hooks/useRgxGrid";

function stub(
  top: number,
  left: number,
  height: number,
  width = 10,
  parent: object | null = null
): IGridRowItem {
  return {
    offsetTop: top,
    offsetLeft: left,
    offsetHeight: height,
    offsetWidth: width,
    offsetParent: parent,
  };
}

let rafId = 0;
const rafCallbacks = new Map<number, FrameRequestCallback>();

function installRaf(): void {
  rafId = 0;
  rafCallbacks.clear();
  Object.defineProperty(globalThis, "requestAnimationFrame", {
    configurable: true,
    writable: true,
    value: (callback: FrameRequestCallback): number => {
      rafId += 1;
      rafCallbacks.set(rafId, callback);
      return rafId;
    },
  });
  Object.defineProperty(globalThis, "cancelAnimationFrame", {
    configurable: true,
    writable: true,
    value: (id: number): void => {
      rafCallbacks.delete(id);
    },
  });
}

function flushFrames(): void {
  const pending = Array.from(rafCallbacks.values());
  rafCallbacks.clear();
  for (const callback of pending) callback(0);
}

function createHost(cells = 2): {
  host: HTMLElement;
  children: HTMLElement[];
} {
  const host = document.createElement("div");
  host.setAttribute("dcf-grid", "");
  document.body.appendChild(host);
  const children: HTMLElement[] = [];
  for (let index = 0; index < cells; index += 1) {
    const cell = document.createElement("div");
    host.appendChild(cell);
    children.push(cell);
  }
  return { host, children };
}

function place(
  element: HTMLElement,
  top: number,
  left: number,
  height = 10,
  width = 10
): void {
  Object.defineProperty(element, "offsetTop", { configurable: true, get: () => top });
  Object.defineProperty(element, "offsetLeft", { configurable: true, get: () => left });
  Object.defineProperty(element, "offsetHeight", { configurable: true, get: () => height });
  Object.defineProperty(element, "offsetWidth", { configurable: true, get: () => width });
}

function GridServerProbe(): React.ReactElement {
  const ref = useRgxGrid();
  return <div data-testid="grid" ref={ref} />;
}

describe("getRows", () => {
  it("groups visible children into rows with a 1px tolerance", () => {
    const a = stub(0, 0, 50);
    const below = stub(60, 0, 50);
    const touching = stub(49, 0, 50);
    const overlapping = stub(48, 100, 50);
    expect(getRows([a, below])).toEqual([[a], [below]]);
    expect(getRows([a, touching])).toEqual([[a], [touching]]);
    expect(getRows([a, overlapping])).toEqual([[a, overlapping]]);
  });

  it("sorts each row left to right and omits invisible children", () => {
    const b = stub(0, 100, 10);
    const c = stub(0, 200, 10);
    const a = stub(0, 0, 10);
    const hidden = stub(50, 0, 0, 0);
    const d = stub(50, 100, 10);
    expect(getRows([b, c, a])).toEqual([[a, b, c]]);
    expect(getRows([a, hidden, d])).toEqual([[a], [d]]);
  });

  it("normalizes offsets through the offsetParent chain when siblings differ", () => {
    const wrapper = stub(30, 20, 10);
    const a = stub(35, 0, 10, 10, null);
    const b = stub(5, 80, 10, 10, wrapper);
    // b's absolute offset is [5 + 30, 80 + 20] = [35, 100]: same row as a, sorted after it.
    expect(getRows([a, b])).toEqual([[a, b]]);
  });

  it("always returns at least one row", () => {
    expect(getRows([])).toEqual([[]]);
    expect(getRows([stub(0, 0, 0, 0)])).toEqual([[]]);
  });
});

describe("useRgxGrid", () => {
  beforeEach(() => {
    installRaf();
  });

  afterEach(() => {
    document.dir = "";
    document.body.innerHTML = "";
    jest.restoreAllMocks();
  });

  it("adds the base class to a host that is not skipped", () => {
    const { host } = createHost();
    const { result } = renderHook(() => useRgxGrid());
    act(() => {
      result.current(host);
    });
    expect(host.classList.contains(GRID_CLASS)).toBe(true);
    act(() => {
      result.current(host);
    });
    expect(
      host.className.split(/\s+/).filter((name) => name === GRID_CLASS)
    ).toHaveLength(1);
  });

  it("toggles the margin class on later rows and the first-column class per row", () => {
    const { host, children } = createHost(4);
    place(children[0], 0, 0);
    place(children[1], 0, 100);
    place(children[2], 50, 0);
    place(children[3], 50, 100);
    const mutationSpy = jest.spyOn(MutationObserver.prototype, "observe");
    const resizeSpy = jest.spyOn(ResizeObserver.prototype, "observe");
    const { result } = renderHook(() => useRgxGrid());
    act(() => {
      result.current(host);
    });
    act(() => {
      flushFrames();
    });
    expect(children[0].classList.contains(FIRST_COLUMN_CLASS)).toBe(true);
    expect(children[1].classList.contains(FIRST_COLUMN_CLASS)).toBe(false);
    expect(children[2].classList.contains(GRID_MARGIN_CLASS)).toBe(true);
    expect(children[3].classList.contains(GRID_MARGIN_CLASS)).toBe(true);
    expect(children[2].classList.contains(FIRST_COLUMN_CLASS)).toBe(true);
    expect(children[3].classList.contains(FIRST_COLUMN_CLASS)).toBe(false);
    expect(mutationSpy).toHaveBeenCalledWith(host, {
      childList: true,
      subtree: false,
    });
    expect(resizeSpy).toHaveBeenCalledWith(host);
    expect(resizeSpy).toHaveBeenCalledWith(children[0]);
  });

  it("toggles the last child of each row as first when document dir is rtl", () => {
    document.dir = "rtl";
    const { host, children } = createHost(2);
    place(children[0], 0, 0);
    place(children[1], 0, 100);
    const { result } = renderHook(() => useRgxGrid());
    act(() => {
      result.current(host);
    });
    act(() => {
      flushFrames();
    });
    expect(children[0].classList.contains(FIRST_COLUMN_CLASS)).toBe(false);
    expect(children[1].classList.contains(FIRST_COLUMN_CLASS)).toBe(true);
  });

  it("skips hosts matching the grid skip selectors", () => {
    const host = document.createElement("ngx-decaf-grid");
    const child = document.createElement("div");
    host.appendChild(child);
    document.body.appendChild(host);
    place(child, 0, 0);
    const mutationSpy = jest.spyOn(MutationObserver.prototype, "observe");
    const resizeSpy = jest.spyOn(ResizeObserver.prototype, "observe");
    expect(GRID_SKIP_SELECTORS.some((selector) => host.matches(selector))).toBe(true);
    const { result } = renderHook(() => useRgxGrid());
    act(() => {
      result.current(host);
    });
    act(() => {
      flushFrames();
    });
    expect(host.classList.contains(GRID_CLASS)).toBe(false);
    expect(child.classList.contains(FIRST_COLUMN_CLASS)).toBe(false);
    expect(mutationSpy).not.toHaveBeenCalled();
    expect(resizeSpy).not.toHaveBeenCalled();
  });

  it("skips missing observer implementations", () => {
    const originalMutation = globalThis.MutationObserver;
    const originalResize = globalThis.ResizeObserver;
    Object.defineProperty(globalThis, "MutationObserver", {
      configurable: true,
      writable: true,
      value: undefined,
    });
    Object.defineProperty(globalThis, "ResizeObserver", {
      configurable: true,
      writable: true,
      value: undefined,
    });
    try {
      const { host, children } = createHost(1);
      place(children[0], 0, 0);
      const { result } = renderHook(() => useRgxGrid());
      act(() => {
        result.current(host);
      });
      act(() => {
        flushFrames();
      });
      expect(host.classList.contains(GRID_CLASS)).toBe(true);
      expect(children[0].classList.contains(FIRST_COLUMN_CLASS)).toBe(true);
    } finally {
      Object.defineProperty(globalThis, "MutationObserver", {
        configurable: true,
        writable: true,
        value: originalMutation,
      });
      Object.defineProperty(globalThis, "ResizeObserver", {
        configurable: true,
        writable: true,
        value: originalResize,
      });
    }
  });

  it("bails out when the host is disconnected", () => {
    const host = document.createElement("div");
    const child = document.createElement("div");
    host.appendChild(child);
    place(child, 0, 0);
    const { result } = renderHook(() => useRgxGrid());
    act(() => {
      result.current(host);
    });
    act(() => {
      flushFrames();
    });
    expect(host.isConnected).toBe(false);
    expect(child.classList.contains(FIRST_COLUMN_CLASS)).toBe(false);
  });

  it("disconnects observers and cancels the pending frame on unmount", () => {
    const { host } = createHost();
    const mutationDisconnect = jest.spyOn(MutationObserver.prototype, "disconnect");
    const resizeDisconnect = jest.spyOn(ResizeObserver.prototype, "disconnect");
    const { result, unmount } = renderHook(() => useRgxGrid());
    act(() => {
      result.current(host);
    });
    expect(rafCallbacks.size).toBe(1);
    unmount();
    expect(mutationDisconnect).toHaveBeenCalled();
    expect(resizeDisconnect).toHaveBeenCalled();
    expect(rafCallbacks.size).toBe(0);
  });

  it("renders on the server without window", () => {
    const win = (globalThis as unknown as { window?: unknown }).window;
    const doc = (globalThis as unknown as { document?: unknown }).document;
    delete (globalThis as unknown as { window?: unknown }).window;
    delete (globalThis as unknown as { document?: unknown }).document;
    try {
      const html = renderToStaticMarkup(<GridServerProbe />);
      expect(html).toContain('data-testid="grid"');
    } finally {
      (globalThis as unknown as { window?: unknown }).window = win;
      (globalThis as unknown as { document?: unknown }).document = doc;
    }
  });
});
