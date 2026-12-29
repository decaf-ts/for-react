/**
 * @module tests/unit/hooks/useRgxParent.spec
 * @description Parent container hook: defaults, page resolution and timer cleanup.
 */
import { act, renderHook } from "@testing-library/react";
import { UIMediaBreakPoints } from "@decaf-ts/ui-decorators";
import {
  useRgxParent,
  type IRgxParentOptions,
} from "../../../src/lib/hooks/useRgxParent";

describe("useRgxParent", () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it("applies the parent directive input defaults", () => {
    const { result, rerender } = renderHook(
      (options: IRgxParentOptions) => useRgxParent(options),
      { initialProps: {} }
    );
    expect(result.current.page).toBe(1);
    expect(result.current.pages).toBe(1);
    expect(result.current.parentForm).toBeUndefined();
    expect(result.current.children).toEqual([]);
    expect(result.current.cols).toBe(1);
    expect(result.current.rows).toBe(1);
    expect(result.current.cardBody).toBe("default");
    expect(result.current.cardType).toBe("clear");
    expect(result.current.breakpoint).toBe(UIMediaBreakPoints.MEDIUM);
    expect(result.current.match).toBe(false);
    expect(result.current.activeIndex).toBe(1);
    expect(result.current.preloadCards).toHaveLength(1);
    expect(result.current.activePage).toBeUndefined();

    const children = [{ name: "step0" }, { name: "step1" }];
    rerender({ page: 2, pages: 3, cols: 2, rows: 2, match: true, children });
    expect(result.current.page).toBe(2);
    expect(result.current.pages).toBe(3);
    expect(result.current.cols).toBe(2);
    expect(result.current.rows).toBe(2);
    expect(result.current.match).toBe(true);
    expect(result.current.children).toBe(children);
  });

  it("returns the requested page content immediately and updates activeIndex", () => {
    const children = [{ name: "step0" }, { name: "step1" }];
    const { result } = renderHook(() => useRgxParent({ children }));
    let pageContent: unknown;
    act(() => {
      pageContent = result.current.getActivePage(0, true);
    });
    expect(pageContent).toEqual(children[0]);
    expect(result.current.activeIndex).toBe(0);
    expect(result.current.activePage).toBeUndefined();
  });

  it("resolves the active page after the timer and keeps the active page on a repeated click", () => {
    jest.useFakeTimers();
    const children = [{ name: "step0" }, { name: "step1" }];
    const { result } = renderHook(() => useRgxParent({ children }));

    act(() => {
      const pageContent = result.current.getActivePage(1, true);
      expect(pageContent).toEqual(children[1]);
    });
    expect(result.current.activePage).toBeUndefined();
    expect(result.current.activeIndex).toBe(1);

    act(() => {
      jest.advanceTimersByTime(25);
    });
    expect(result.current.activePage).toEqual(children[1]);
    expect(result.current.activePage).not.toBe(children[1]);
    const cached = result.current.activePage;

    act(() => {
      const repeated = result.current.getActivePage(1, false);
      expect(repeated).toBe(cached);
    });
    expect(result.current.activePage).toBe(cached);
  });

  it("clears the page timer on unmount", () => {
    jest.useFakeTimers();
    const clearSpy = jest.spyOn(global, "clearTimeout");
    const children = [{ name: "step0" }, { name: "step1" }];
    const { result, unmount } = renderHook(() => useRgxParent({ children }));
    act(() => {
      result.current.getActivePage(1, true);
    });
    unmount();
    expect(clearSpy).toHaveBeenCalled();
    act(() => {
      jest.advanceTimersByTime(30);
    });
    clearSpy.mockRestore();
  });
});
