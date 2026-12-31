/**
 * @module tests/unit/directives/virtual-for.spec
 * @description Unit specs for the virtual list helpers and `DecafVirtualFor`.
 * @summary Proves the window calculation, row height and offset helpers, the ResizeObserver
 * wrapper, windowed rendering, spacer heights, measured height replacement, scroll updates,
 * focus retention, `scrollTo` by key, explicit scroller discovery and list reuse by key.
 */
import React, { createRef, useState } from "react";
import { act, fireEvent, render } from "@testing-library/react";
import {
  DecafVirtualFor,
  type DecafVirtualForHandle,
} from "../../../src/lib/directives/virtual-for/DecafVirtualFor";
import {
  VIRTUAL_FOR_DEFAULT_ESTIMATE,
  VIRTUAL_FOR_DEFAULT_OVERSCAN,
  VIRTUAL_FOR_FALLBACK_VIEWPORT,
} from "../../../src/lib/directives/virtual-for/config";
import {
  VirtualRowObserver,
  rowHeight,
  rowOffset,
  windowRange,
} from "../../../src/lib/directives/virtual-for/virtual-list";

const keys = (count: number): string[] =>
  Array.from({ length: count }, (_value, index) => `row${index}`);

class FakeResizeObserver {
  static last: FakeResizeObserver | null = null;
  readonly observed = new Set<Element>();
  constructor(private readonly callback: ResizeObserverCallback) {
    FakeResizeObserver.last = this;
  }
  observe(target: Element): void {
    this.observed.add(target);
  }
  unobserve(target: Element): void {
    this.observed.delete(target);
  }
  disconnect(): void {
    this.observed.clear();
  }
  emit(target: Element, height: number): void {
    this.callback(
      [
        {
          target,
          borderBoxSize: [{ blockSize: height }],
        } as unknown as ResizeObserverEntry,
      ],
      this as unknown as ResizeObserver
    );
  }
}

const originalResizeObserver = globalThis.ResizeObserver;

beforeEach(() => {
  FakeResizeObserver.last = null;
  (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver =
    FakeResizeObserver;
});

afterEach(() => {
  (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver =
    originalResizeObserver;
  document.body.innerHTML = "";
});

describe("virtual-list helpers", () => {
  it("keeps every row of a short list and empties an empty list", () => {
    expect(windowRange(keys(3), new Map(), 30, 0, 600)).toEqual({
      start: 0,
      end: 3,
      top: 0,
      bottom: 0,
      total: 90,
    });
    expect(windowRange([], new Map(), 30, 0, 600)).toEqual({
      start: 0,
      end: 0,
      top: 0,
      bottom: 0,
      total: 0,
    });
  });

  it("draws only the rows around the viewport of a long list", () => {
    const window = windowRange(keys(2000), new Map(), 30, 30_000, 600, 0);
    expect(window.start).toBe(1000);
    expect(window.end).toBe(1020);
    expect(window.top).toBe(30_000);
    expect(window.bottom).toBe(29_400);
    expect(window.total).toBe(60_000);
  });

  it("keeps overscan rows above and below the viewport", () => {
    const window = windowRange(keys(100), new Map(), 10, 500, 100, 20);
    expect(window.start).toBe(48);
    expect(window.end).toBe(62);
  });

  it("uses measured heights over the estimate and supports estimate functions", () => {
    const rows = keys(10);
    const measured = new Map([["row0", 200]]);
    const estimate = (key: string): number => (key.startsWith("row") ? 10 : 0);
    const window = windowRange(rows, measured, estimate, 0, 100, 0);
    expect(window.total).toBe(290);
    expect(window.end).toBe(1);
    expect(window.bottom).toBe(90);
    expect(rowOffset(rows, measured, estimate, 2)).toBe(210);
    const other = new Map([["row1", 25]]);
    expect(rowHeight("row1", 1, other, 10)).toBe(25);
    expect(rowHeight("row2", 2, other, 10)).toBe(10);
    expect(rowHeight("row2", 2, other, (_key, index) => index * 3)).toBe(6);
  });

  it("clamps to the last rows when scrolled past the end", () => {
    const window = windowRange(keys(100), new Map(), 10, 5000, 100, 0);
    expect(window.start).toBe(90);
    expect(window.end).toBe(100);
    expect(window.bottom).toBe(0);
  });
});

describe("VirtualRowObserver", () => {
  it("reports the container viewport and summed row heights and ignores zero heights", () => {
    const viewport = jest.fn();
    const height = jest.fn();
    const observer = new VirtualRowObserver({ viewport, height });
    const container = document.createElement("div");
    const first = document.createElement("span");
    const second = document.createElement("span");
    observer.sync(container, [
      [first, "a"],
      [second, "a"],
    ]);
    const fake = FakeResizeObserver.last!;
    fake.emit(container, 240);
    fake.emit(first, 0);
    expect(viewport).toHaveBeenCalledWith(240);
    expect(height).not.toHaveBeenCalled();
    fake.emit(first, 20);
    expect(height).toHaveBeenLastCalledWith("a", 20);
    fake.emit(second, 30);
    expect(height).toHaveBeenLastCalledWith("a", 50);
    observer.sync(container, [[second, "a"]]);
    expect(fake.observed.has(first)).toBe(false);
    observer.disconnect();
    expect(fake.observed.size).toBe(0);
  });

  it("does nothing where ResizeObserver does not exist", () => {
    (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver =
      undefined;
    const sink = { viewport: jest.fn(), height: jest.fn() };
    const observer = new VirtualRowObserver(sink);
    expect(() =>
      observer.sync(document.createElement("div"), [
        [document.createElement("div"), "a"],
      ])
    ).not.toThrow();
    expect(() => observer.disconnect()).not.toThrow();
    expect(sink.height).not.toHaveBeenCalled();
  });
});

interface IRow {
  id: string;
  height: number;
}

function makeRows(count: number, height = 40): IRow[] {
  return Array.from({ length: count }, (_value, index) => ({
    id: `row-${index}`,
    height,
  }));
}

function List({
  rows,
  scroller,
  listRef,
  renderButton,
}: {
  rows: readonly IRow[];
  scroller?: HTMLElement | null;
  listRef?: React.Ref<DecafVirtualForHandle>;
  renderButton?: boolean;
}) {
  return (
    <div
      data-testid="scroller"
      style={{ height: 200, overflowY: "auto" }}
    >
      <DecafVirtualFor
        ref={listRef}
        items={rows}
        keyOf={(row) => row.id}
        estimate={40}
        overscan={0}
        scroller={scroller}
      >
        {(row) => (
          <div data-row={row.key} style={{ height: row.item.height }}>
            {renderButton ? (
              <button type="button">{row.key}</button>
            ) : (
              row.key
            )}
          </div>
        )}
      </DecafVirtualFor>
    </div>
  );
}

function externalScroller(): HTMLDivElement {
  const scroller = document.createElement("div");
  Object.defineProperty(scroller, "clientHeight", {
    value: 200,
    configurable: true,
  });
  scroller.scrollTop = 0;
  document.body.appendChild(scroller);
  return scroller;
}

describe("DecafVirtualFor", () => {
  it("has the ported default constants", () => {
    expect(VIRTUAL_FOR_DEFAULT_ESTIMATE).toBe(40);
    expect(VIRTUAL_FOR_DEFAULT_OVERSCAN).toBe(160);
    expect(VIRTUAL_FOR_FALLBACK_VIEWPORT).toBe(800);
  });

  it("windows rows with leading and trailing spacers and updates on scroll", () => {
    const scroller = externalScroller();
    const { container, unmount } = render(
      <List rows={makeRows(100)} scroller={scroller} />
    );
    const rendered = () =>
      Array.from(container.querySelectorAll("[data-row]")).map((element) =>
        element.getAttribute("data-row")
      );
    expect(rendered().length).toBeGreaterThan(0);
    expect(rendered().length).toBeLessThan(100);
    expect(
      container.querySelectorAll("[data-dcf-virtual-spacer]").length
    ).toBeGreaterThanOrEqual(2);
    const trailing = container.querySelectorAll("[data-dcf-virtual-spacer]");
    expect(
      (trailing[trailing.length - 1] as HTMLElement).style.height
    ).not.toBe("0px");
    const firstBefore = rendered()[0];
    act(() => {
      scroller.scrollTop = 40 * 50;
      fireEvent.scroll(scroller);
    });
    const after = rendered();
    expect(after[0]).not.toBe(firstBefore);
    expect(after).toContain("row-50");
    unmount();
  });

  it("replaces the estimate with the measured height of a row", () => {
    const scroller = externalScroller();
    const { container, unmount } = render(
      <List rows={makeRows(100)} scroller={scroller} />
    );
    const firstRow = container.querySelector(
      '[data-row="row-0"]'
    ) as HTMLElement;
    act(() => {
      FakeResizeObserver.last!.emit(firstRow, 100);
    });
    const spacers = Array.from(
      container.querySelectorAll<HTMLElement>("[data-dcf-virtual-spacer]")
    );
    const trailing = spacers[spacers.length - 1];
    expect(trailing.style.height).toBe(`${100 + 99 * 40 - 220}px`);
    unmount();
  });

  it("scrolls to a key through the handle and rejects unknown keys", () => {
    const scroller = externalScroller();
    const ref = createRef<DecafVirtualForHandle>();
    const { container, unmount } = render(
      <List rows={makeRows(100)} scroller={scroller} listRef={ref} />
    );
    let result: boolean | undefined;
    act(() => {
      result = ref.current?.scrollTo("row-80");
    });
    expect(result).toBe(true);
    expect(scroller.scrollTop).toBe(80 * 40);
    expect(
      container.querySelector('[data-row="row-80"]')
    ).toBeTruthy();
    expect(ref.current?.scrollTo("missing")).toBe(false);
    unmount();
  });

  it("keeps the focused row rendered while the window scrolls away", () => {
    const scroller = externalScroller();
    const { container, unmount } = render(
      <List rows={makeRows(100)} scroller={scroller} renderButton />
    );
    const button = container.querySelector(
      '[data-row="row-0"] button'
    ) as HTMLButtonElement;
    act(() => {
      button.focus();
    });
    act(() => {
      scroller.scrollTop = 40 * 90;
      fireEvent.scroll(scroller);
    });
    expect(container.querySelector('[data-row="row-0"]')).toBeTruthy();
    expect(container.querySelector('[data-row="row-90"]')).toBeTruthy();
    unmount();
  });

  it("reuses the DOM node of a surviving key across a filtered list", () => {
    const scroller = externalScroller();
    const rows = makeRows(100);
    const { container, rerender, unmount } = render(
      <List rows={rows} scroller={scroller} />
    );
    const node = container.querySelector('[data-row="row-0"]');
    expect(node).toBeTruthy();
    const filtered = rows.filter((_row, index) => index !== 1);
    rerender(<List rows={filtered} scroller={scroller} />);
    expect(container.querySelector('[data-row="row-0"]')).toBe(node);
    unmount();
  });

  it("resolves the nearest scrollable ancestor when no scroller prop is set", () => {
    const rows = makeRows(100);
    const { container, unmount } = render(
      <div style={{ height: 200, overflowY: "auto" }}>
        <DecafVirtualFor items={rows} keyOf={(row) => row.id} estimate={40}>
          {(row) => (
            <div data-row={row.key} style={{ height: row.item.height }}>
              {row.key}
            </div>
          )}
        </DecafVirtualFor>
      </div>
    );
    expect(container.querySelectorAll("[data-row]").length).toBeGreaterThan(0);
    expect(container.querySelectorAll("[data-row]").length).toBeLessThan(100);
    unmount();
  });

  it("renders nothing for an empty list and recovers when items arrive", () => {
    function Toggle() {
      const [rows, setRows] = useState<IRow[]>([]);
      return (
        <div>
          <button type="button" onClick={() => setRows(makeRows(20))}>
            load
          </button>
          <List rows={rows} scroller={externalScroller()} />
        </div>
      );
    }
    const { container, unmount } = render(<Toggle />);
    expect(container.querySelectorAll("[data-row]").length).toBe(0);
    fireEvent.click(container.querySelector("button") as HTMLButtonElement);
    expect(container.querySelectorAll("[data-row]").length).toBeGreaterThan(0);
    unmount();
  });
});
